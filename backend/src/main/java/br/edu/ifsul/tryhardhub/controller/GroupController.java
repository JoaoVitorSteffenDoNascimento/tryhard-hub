package br.edu.ifsul.tryhardhub.controller;

import br.edu.ifsul.tryhardhub.model.*;
import br.edu.ifsul.tryhardhub.repository.*;
import br.edu.ifsul.tryhardhub.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/groups")
public class GroupController {

    private final FixedGroupRepository groupRepo;
    private final GroupMemberRepository memberRepo;
    private final GroupInviteRepository inviteRepo;
    private final UserRepository userRepo;
    private final AvailabilityNotificationRepository notifRepo;
    private final AuthService authService;
    private final GroupService groupService;
    private final CompatibilityService compatibilityService;
    private final RealtimeEventService realtimeService;
    private final DiscordBotService discordBotService;

    public GroupController(
            FixedGroupRepository groupRepo,
            GroupMemberRepository memberRepo,
            GroupInviteRepository inviteRepo,
            UserRepository userRepo,
            AvailabilityNotificationRepository notifRepo,
            AuthService authService,
            GroupService groupService,
            CompatibilityService compatibilityService,
            RealtimeEventService realtimeService,
            DiscordBotService discordBotService
    ) {
        this.groupRepo = groupRepo;
        this.memberRepo = memberRepo;
        this.inviteRepo = inviteRepo;
        this.userRepo = userRepo;
        this.notifRepo = notifRepo;
        this.authService = authService;
        this.groupService = groupService;
        this.compatibilityService = compatibilityService;
        this.realtimeService = realtimeService;
        this.discordBotService = discordBotService;
    }

    @GetMapping
    public Map<String, Object> listGroups(HttpServletRequest request) {
        User owner = authService.requireUser(request);
        return Map.of("groups", groupService.hydrateGroups(owner));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createGroup(
            HttpServletRequest request,
            @RequestBody Map<String, Object> body
    ) {
        User owner = authService.requireUser(request);
        String name = body.get("name") != null ? String.valueOf(body.get("name")).trim() : "";
        if (name.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um nome para o grupo.");
        }
        String game = body.get("game") != null ? String.valueOf(body.get("game")).toUpperCase() : "VALORANT";
        int maxSize = body.get("maxSize") instanceof Number n ? n.intValue() : 5;
        String scheduleLabel = body.get("scheduleLabel") != null
                ? String.valueOf(body.get("scheduleLabel"))
                : owner.getSchedule();

        FixedGroup g = new FixedGroup();
        g.setName(name);
        g.setOwner(owner);
        g.setGame(game);
        g.setMaxSize(maxSize);
        g.setScheduleLabel(scheduleLabel);
        g.setSynergyOverride(null);
        g.setIsActive(false);
        g = groupRepo.save(g);

        GroupMember gm = new GroupMember();
        gm.setGroup(g);
        gm.setUser(owner);
        gm.setSlotIndex(1);
        gm.setRoleLabel((owner.getRoleName() != null ? owner.getRoleName() : "FLEX").toUpperCase());
        gm.setStatus("accepted");
        memberRepo.save(gm);

        return Map.of("groups", groupService.hydrateGroups(owner));
    }

    @PostMapping("/{id}/activate")
    @Transactional
    public Map<String, Object> activateGroup(HttpServletRequest request, @PathVariable Long id) {
        User user = authService.requireUser(request);
        FixedGroup target = groupRepo.findById(id)
                .filter(g -> groupService.isMemberOrOwner(g, user.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Grupo não encontrado."));

        List<FixedGroup> owned = groupRepo.findByOwnerIdOrderByIsActiveDescIdAsc(user.getId());
        for (FixedGroup g : owned) {
            g.setIsActive(g.getId().equals(target.getId()));
        }
        groupRepo.saveAll(owned);
        return Map.of("groups", groupService.hydrateGroups(user));
    }

    @PutMapping("/{id}/filters")
    @Transactional
    public Map<String, Object> updateFilters(
            HttpServletRequest request,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        User owner = authService.requireUser(request);
        FixedGroup g = groupRepo.findByIdAndOwnerId(id, owner.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Apenas o dono pode editar os filtros do grupo."));

        if (body.get("objective") instanceof String s) g.setFilterObjective(s);
        if (body.get("eloLabel") instanceof String s) g.setFilterEloLabel(s);
        if (body.get("convivencia") instanceof String s) g.setFilterConvivencia(s);
        if (body.get("schedule") instanceof String s) g.setFilterSchedule(s);
        if (body.get("minCompat") instanceof Number n) g.setFilterMinCompat(n.intValue());
        groupRepo.save(g);

        return Map.of("groups", groupService.hydrateGroups(owner));
    }

    /**
     * Envia um convite REAL (PENDING) ao jogador, sem forçá-lo a entrar sem aceitar.
     */
    @PostMapping("/{id}/invite")
    @Transactional
    public Map<String, Object> invitePlayer(
            HttpServletRequest request,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        User inviter = authService.requireUser(request);
        if (inviter.getRestrictedUntil() != null && inviter.getRestrictedUntil().isAfter(Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Sua conta está com restrição temporária até " + inviter.getRestrictedUntil() + " por denúncia confirmada pela moderação."
            );
        }
        FixedGroup g = groupRepo.findByIdAndOwnerId(id, inviter.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Grupo não encontrado."));

        Long userId = body.get("userId") instanceof Number n ? n.longValue() : null;
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o jogador para convidar.");
        }
        if (userId.equals(inviter.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Você já está neste grupo.");
        }
        User candidate = userRepo.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Jogador não encontrado."));

        if (memberRepo.findByGroupIdAndUserId(g.getId(), candidate.getId()).isPresent()) {
            return Map.of("alreadyMember", true, "inviteSent", false, "groups", groupService.hydrateGroups(inviter));
        }

        List<GroupMember> members = memberRepo.findByGroupIdOrderBySlotIndexAsc(g.getId());
        if (members.size() >= g.getMaxSize()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Este grupo já está com todas as vagas preenchidas.");
        }

        if (inviteRepo.findByGroupIdAndInviteeIdAndStatus(g.getId(), candidate.getId(), "PENDING").isPresent()) {
            return Map.of("alreadyInvited", true, "inviteSent", true, "groups", groupService.hydrateGroups(inviter));
        }

        int compat = compatibilityService.calculateCompatibility(inviter, candidate);
        String roleLabel = body.get("roleLabel") instanceof String s && !s.isBlank()
                ? s.toUpperCase()
                : (candidate.getRoleName() != null ? candidate.getRoleName().toUpperCase() : "FLEX");

        GroupInvite invite = new GroupInvite();
        invite.setGroup(g);
        invite.setInviter(inviter);
        invite.setInvitee(candidate);
        invite.setRoleLabel(roleLabel);
        invite.setCompatibilityScore(compat);
        invite.setStatus("PENDING");
        invite = inviteRepo.save(invite);

        AvailabilityNotification notif = new AvailabilityNotification();
        notif.setUser(candidate);
        notif.setType("group_invite");
        notif.setMessage(inviter.getDisplayName() + " convidou você para o grupo " + g.getName() + " (Compatibilidade: " + compat + "%).");
        notif.setRelatedUserId(inviter.getId());
        notifRepo.save(notif);

        realtimeService.sendToUser(candidate.getId(), "invite_received", Map.of(
            "inviteId", invite.getId(),
            "groupName", g.getName(),
            "inviterName", inviter.getDisplayName(),
            "compatibility", compat
        ));

        return Map.of("inviteSent", true, "inviteId", invite.getId(), "groups", groupService.hydrateGroups(inviter));
    }

    @DeleteMapping("/{id}/members/{userId}")
    @Transactional
    public Map<String, Object> removeMember(
            HttpServletRequest request,
            @PathVariable Long id,
            @PathVariable Long userId
    ) {
        User requester = authService.requireUser(request);
        FixedGroup g = groupRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Grupo não encontrado."));
        if (!g.getOwner().getId().equals(requester.getId()) && !requester.getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Sem permissão para remover este membro.");
        }
        if (userId.equals(g.getOwner().getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O dono do grupo não pode ser removido deste slot.");
        }
        memberRepo.deleteByGroupIdAndUserId(g.getId(), userId);
        realtimeService.sendToUser(userId, "group_updated", Map.of("groupId", g.getId()));
        return Map.of("groups", groupService.hydrateGroups(requester));
    }

    @PostMapping("/{id}/leave")
    @Transactional
    public Map<String, Object> leaveGroup(HttpServletRequest request, @PathVariable Long id) {
        User requester = authService.requireUser(request);
        FixedGroup g = groupRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Grupo não encontrado."));
        if (g.getOwner().getId().equals(requester.getId())) {
            memberRepo.deleteByGroupIdAndSlotIndexGreaterThan(g.getId(), 1);
        } else {
            memberRepo.deleteByGroupIdAndUserId(g.getId(), requester.getId());
        }
        return Map.of("groups", groupService.hydrateGroups(requester));
    }

    @PostMapping("/{id}/voice-room")
    @Transactional
    public Map<String, Object> provisionVoiceRoom(
            HttpServletRequest request,
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        User requester = authService.requireUser(request);
        FixedGroup g = groupRepo.findById(id)
                .filter(grp -> groupService.isMemberOrOwner(grp, requester.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Grupo não encontrado."));

        if (body != null && body.get("customDiscordUrl") instanceof String customUrl) {
            String clean = customUrl.trim();
            g.setCustomDiscordUrl(clean.isBlank() ? null : clean);
            g = groupRepo.save(g);
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("created", true);
            out.put("voiceInviteUrl", clean.isBlank() ? g.getVoiceInviteUrl() : clean);
            out.put("jitsiUrl", discordBotService.buildJitsiUrl(g));
            out.put("groups", groupService.hydrateGroups(requester));
            return out;
        }

        Map<String, Object> res = new LinkedHashMap<>(discordBotService.provisionVoiceRoom(g, List.of()));
        res.put("groups", groupService.hydrateGroups(requester));
        return res;
    }

    @DeleteMapping("/{id}/voice-room")
    @Transactional
    public Map<String, Object> closeVoiceRoom(HttpServletRequest request, @PathVariable Long id) {
        User requester = authService.requireUser(request);
        FixedGroup g = groupRepo.findById(id)
                .filter(grp -> groupService.isMemberOrOwner(grp, requester.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Grupo não encontrado."));
        discordBotService.closeVoiceRoom(g);
        return Map.of("closed", true, "groups", groupService.hydrateGroups(requester));
    }
}
