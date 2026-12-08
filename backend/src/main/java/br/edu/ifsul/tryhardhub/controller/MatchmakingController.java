package br.edu.ifsul.tryhardhub.controller;

import br.edu.ifsul.tryhardhub.model.*;
import br.edu.ifsul.tryhardhub.repository.*;
import br.edu.ifsul.tryhardhub.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api")
public class MatchmakingController {

    private final GroupInviteRepository inviteRepo;
    private final MatchmakingEntryRepository queueRepo;
    private final FixedGroupRepository groupRepo;
    private final GroupMemberRepository memberRepo;
    private final UserRepository userRepo;
    private final AvailabilityNotificationRepository notifRepo;
    private final SessionTokenRepository sessionRepo;
    private final AuthService authService;
    private final CompatibilityService compatibilityService;
    private final GroupService groupService;
    private final RealtimeEventService realtimeService;
    private final DiscordBotService discordBotService;

    public MatchmakingController(
            GroupInviteRepository inviteRepo,
            MatchmakingEntryRepository queueRepo,
            FixedGroupRepository groupRepo,
            GroupMemberRepository memberRepo,
            UserRepository userRepo,
            AvailabilityNotificationRepository notifRepo,
            SessionTokenRepository sessionRepo,
            AuthService authService,
            CompatibilityService compatibilityService,
            GroupService groupService,
            RealtimeEventService realtimeService,
            DiscordBotService discordBotService
    ) {
        this.inviteRepo = inviteRepo;
        this.queueRepo = queueRepo;
        this.groupRepo = groupRepo;
        this.memberRepo = memberRepo;
        this.userRepo = userRepo;
        this.notifRepo = notifRepo;
        this.sessionRepo = sessionRepo;
        this.authService = authService;
        this.compatibilityService = compatibilityService;
        this.groupService = groupService;
        this.realtimeService = realtimeService;
        this.discordBotService = discordBotService;
    }

    @GetMapping(value = "/events/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@RequestParam String token) {
        User user = sessionRepo.findById(token)
                .map(SessionToken::getUser)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão inválida ou expirada."));
        return realtimeService.subscribe(user.getId());
    }

    @GetMapping("/invites")
    public Map<String, Object> listInvites(HttpServletRequest request) {
        User user = authService.requireUser(request);
        if (user.getRestrictedUntil() != null && user.getRestrictedUntil().isAfter(Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Sua conta está com restrição temporária até " + user.getRestrictedUntil() + " por denúncia confirmada pela moderação."
            );
        }
        List<Map<String, Object>> received = inviteRepo.findByInviteeIdAndStatusOrderByIdDesc(user.getId(), "PENDING")
                .stream()
                .map(inv -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", inv.getId());
                    m.put("groupId", inv.getGroup().getId());
                    m.put("groupName", inv.getGroup().getName());
                    m.put("inviterName", inv.getInviter().getDisplayName());
                    m.put("inviterRank", inv.getInviter().getRankTier());
                    m.put("roleLabel", inv.getRoleLabel());
                    m.put("compatibilityScore", inv.getCompatibilityScore());
                    m.put("status", inv.getStatus());
                    m.put("createdAt", inv.getCreatedAt().toString());
                    return m;
                })
                .toList();
        return Map.of("invites", received);
    }

    @PostMapping("/invites/{id}/accept")
    @Transactional
    public Map<String, Object> acceptInvite(HttpServletRequest request, @PathVariable Long id) {
        User user = authService.requireUser(request);
        if (user.getRestrictedUntil() != null && user.getRestrictedUntil().isAfter(Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Sua conta está com restrição temporária até " + user.getRestrictedUntil() + " por denúncia confirmada pela moderação."
            );
        }
        GroupInvite inv = inviteRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Convite não encontrado."));
        if (!inv.getInvitee().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Este convite não pertence a você.");
        }
        if (!"PENDING".equals(inv.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Este convite já foi respondido.");
        }

        FixedGroup g = inv.getGroup();
        List<GroupMember> members = memberRepo.findByGroupIdOrderBySlotIndexAsc(g.getId());
        if (memberRepo.findByGroupIdAndUserId(g.getId(), user.getId()).isEmpty()) {
            Set<Integer> used = new HashSet<>();
            for (GroupMember m : members) used.add(m.getSlotIndex());
            Integer nextSlot = null;
            for (int s = 1; s <= g.getMaxSize(); s++) {
                if (!used.contains(s)) {
                    nextSlot = s;
                    break;
                }
            }
            if (nextSlot == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O grupo já atingiu a lotação máxima.");
            }
            GroupMember gm = new GroupMember();
            gm.setGroup(g);
            gm.setUser(user);
            gm.setSlotIndex(nextSlot);
            gm.setRoleLabel(inv.getRoleLabel());
            gm.setStatus("accepted");
            memberRepo.save(gm);
        }

        inv.setStatus("ACCEPTED");
        inv.setRespondedAt(Instant.now());
        inviteRepo.save(inv);

        // Atualiza eventual entrada na fila de matchmaking
        queueRepo.findFirstByUserIdAndStatusOrderByIdDesc(user.getId(), "SEARCHING").ifPresent(q -> {
            q.setStatus("MATCHED");
            queueRepo.save(q);
        });

        AvailabilityNotification notif = new AvailabilityNotification();
        notif.setUser(inv.getInviter());
        notif.setType("invite_accepted");
        notif.setMessage(user.getDisplayName() + " aceitou o convite e entrou no grupo " + g.getName() + "!");
        notif.setRelatedUserId(user.getId());
        notifRepo.save(notif);

        realtimeService.sendToUser(inv.getInviter().getId(), "group_updated", Map.of(
            "groupId", g.getId(),
            "memberName", user.getDisplayName()
        ));

        Map<String, Object> voiceRoom = discordBotService.isConfigured()
                ? discordBotService.provisionVoiceRoom(g, List.of(user, inv.getInviter()))
                : null;

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("accepted", true);
        resp.put("groups", groupService.hydrateGroups(user));
        resp.put("voiceRoom", voiceRoom);
        return resp;
    }

    @PostMapping("/invites/{id}/decline")
    @Transactional
    public Map<String, Object> declineInvite(HttpServletRequest request, @PathVariable Long id) {
        User user = authService.requireUser(request);
        if (user.getRestrictedUntil() != null && user.getRestrictedUntil().isAfter(Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Sua conta está com restrição temporária até " + user.getRestrictedUntil() + " por denúncia confirmada pela moderação."
            );
        }
        GroupInvite inv = inviteRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Convite não encontrado."));
        if (!inv.getInvitee().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Este convite não pertence a você.");
        }
        inv.setStatus("DECLINED");
        inv.setRespondedAt(Instant.now());
        inviteRepo.save(inv);

        realtimeService.sendToUser(inv.getInviter().getId(), "invite_updated", Map.of(
            "inviteId", inv.getId(),
            "status", "DECLINED"
        ));
        return Map.of("declined", true);
    }

    @GetMapping("/matchmaking/status")
    public Map<String, Object> matchmakingStatus(HttpServletRequest request) {
        User user = authService.requireUser(request);
        if (user.getRestrictedUntil() != null && user.getRestrictedUntil().isAfter(Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Sua conta está com restrição temporária até " + user.getRestrictedUntil() + " por denúncia confirmada pela moderação."
            );
        }
        Optional<MatchmakingEntry> active = queueRepo.findFirstByUserIdAndStatusOrderByIdDesc(user.getId(), "SEARCHING");
        long queueCount = queueRepo.countByStatus("SEARCHING");
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("searching", active.isPresent());
        resp.put("queueCount", queueCount);
        resp.put("groupId", active.map(a -> a.getGroup().getId()).orElse(null));
        return resp;
    }

    @PostMapping("/matchmaking/search")
    @Transactional
    public Map<String, Object> startMatchmaking(
            HttpServletRequest request,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        User user = authService.requireUser(request);
        if (user.getRestrictedUntil() != null && user.getRestrictedUntil().isAfter(Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Sua conta está com restrição temporária até " + user.getRestrictedUntil() + " por denúncia confirmada pela moderação."
            );
        }
        Long groupId = body != null && body.get("groupId") instanceof Number n ? n.longValue() : null;

        FixedGroup group = groupId != null
                ? groupRepo.findByIdAndOwnerId(groupId, user.getId()).orElse(null)
                : null;
        if (group == null) {
            group = groupRepo.findByOwnerIdOrderByIsActiveDescIdAsc(user.getId()).stream().findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Crie ou ative um grupo antes de buscar jogadores."));
        }

        List<GroupMember> members = memberRepo.findByGroupIdOrderBySlotIndexAsc(group.getId());
        int openSlots = Math.max(0, group.getMaxSize() - members.size());
        if (openSlots == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seu grupo já está completo.");
        }

        // Garante entrada ativa na fila
        queueRepo.deleteByUserIdAndStatus(user.getId(), "SEARCHING");
        MatchmakingEntry entry = new MatchmakingEntry();
        entry.setUser(user);
        entry.setGroup(group);
        entry.setGame(group.getGame());
        entry.setMinCompatibility(group.getFilterMinCompat() != null ? group.getFilterMinCompat() : 75);
        entry.setStatus("SEARCHING");
        queueRepo.save(entry);

        Set<Long> alreadyMembers = new HashSet<>();
        for (GroupMember m : members) alreadyMembers.add(m.getUser().getId());

        // Pool real: primeiro quem está buscando na fila, depois usuários reais disponíveis no mesmo jogo
        LinkedHashMap<Long, User> poolMap = new LinkedHashMap<>();
        for (MatchmakingEntry q : queueRepo.findByGameIgnoreCaseAndStatusAndUserIdNotOrderByEnteredAtAsc(group.getGame(), "SEARCHING", user.getId())) {
            if (!alreadyMembers.contains(q.getUser().getId())) {
                poolMap.put(q.getUser().getId(), q.getUser());
            }
        }
        for (User avail : userRepo.findByIdNotAndGameIgnoreCaseAndAvailabilityStatusTrue(user.getId(), group.getGame())) {
            if (!alreadyMembers.contains(avail.getId())) {
                poolMap.putIfAbsent(avail.getId(), avail);
            }
        }

        int minCompat = entry.getMinCompatibility();
        List<CompatibilityService.KnnMatchResult> nearest = compatibilityService
                .findKNearest(user, new ArrayList<>(poolMap.values()), openSlots)
                .stream()
                .filter(r -> r.compatibility() >= minCompat)
                .toList();

        int invitesSent = 0;
        List<Map<String, Object>> matchedList = new ArrayList<>();
        List<User> matchedUsers = new ArrayList<>();
        for (CompatibilityService.KnnMatchResult match : nearest) {
            User candidate = match.candidate();
            if (inviteRepo.findByGroupIdAndInviteeIdAndStatus(group.getId(), candidate.getId(), "PENDING").isPresent()) {
                continue;
            }
            GroupInvite inv = new GroupInvite();
            inv.setGroup(group);
            inv.setInviter(user);
            inv.setInvitee(candidate);
            inv.setRoleLabel((candidate.getRoleName() != null ? candidate.getRoleName() : "FLEX").toUpperCase());
            inv.setCompatibilityScore(match.compatibility());
            inv.setStatus("PENDING");
            inv = inviteRepo.save(inv);

            AvailabilityNotification notif = new AvailabilityNotification();
            notif.setUser(candidate);
            notif.setType("matchmaking_invite");
            notif.setMessage("Busca automática (" + match.compatibility() + "%): " + user.getDisplayName() + " convidou você para " + group.getName() + ".");
            notif.setRelatedUserId(user.getId());
            notifRepo.save(notif);

            realtimeService.sendToUser(candidate.getId(), "invite_received", Map.of(
                "inviteId", inv.getId(),
                "groupName", group.getName(),
                "inviterName", user.getDisplayName(),
                "compatibility", match.compatibility()
            ));

            matchedList.add(Map.of(
                "userId", candidate.getId(),
                "displayName", candidate.getDisplayName(),
                "compatibility", match.compatibility(),
                "knnDistance", match.knnDistance()
            ));
            matchedUsers.add(candidate);
            invitesSent++;
        }

        Map<String, Object> voiceRoom = (invitesSent > 0 && discordBotService.isConfigured())
                ? discordBotService.provisionVoiceRoom(group, matchedUsers)
                : null;

        long queueCount = queueRepo.countByStatus("SEARCHING");
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("searching", true);
        resp.put("algorithm", "KNN");
        resp.put("k", openSlots);
        resp.put("queueCount", queueCount);
        resp.put("invitesSent", invitesSent);
        resp.put("matchesFound", matchedList);
        resp.put("voiceRoom", voiceRoom);
        return resp;
    }

    @DeleteMapping("/matchmaking/cancel")
    @Transactional
    public Map<String, Object> cancelMatchmaking(HttpServletRequest request) {
        User user = authService.requireUser(request);
        if (user.getRestrictedUntil() != null && user.getRestrictedUntil().isAfter(Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Sua conta está com restrição temporária até " + user.getRestrictedUntil() + " por denúncia confirmada pela moderação."
            );
        }
        queueRepo.deleteByUserIdAndStatus(user.getId(), "SEARCHING");
        return Map.of("searching", false, "queueCount", queueRepo.countByStatus("SEARCHING"));
    }
}
