package br.edu.ifsul.tryhardhub.service;

import br.edu.ifsul.tryhardhub.model.FixedGroup;
import br.edu.ifsul.tryhardhub.model.GroupInvite;
import br.edu.ifsul.tryhardhub.model.GroupMember;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.FixedGroupRepository;
import br.edu.ifsul.tryhardhub.repository.GroupInviteRepository;
import br.edu.ifsul.tryhardhub.repository.GroupMemberRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;

@Service
public class GroupService {

    private final FixedGroupRepository groupRepo;
    private final GroupMemberRepository memberRepo;
    private final GroupInviteRepository inviteRepo;
    private final CompatibilityService compatibilityService;
    private final UserMapper userMapper;

    public GroupService(
            FixedGroupRepository groupRepo,
            GroupMemberRepository memberRepo,
            GroupInviteRepository inviteRepo,
            CompatibilityService compatibilityService,
            UserMapper userMapper
    ) {
        this.groupRepo = groupRepo;
        this.memberRepo = memberRepo;
        this.inviteRepo = inviteRepo;
        this.compatibilityService = compatibilityService;
        this.userMapper = userMapper;
    }

    public List<Map<String, Object>> hydrateGroups(User viewer) {
        LinkedHashMap<Long, FixedGroup> uniqueGroups = new LinkedHashMap<>();
        for (FixedGroup g : groupRepo.findByOwnerIdOrderByIsActiveDescIdAsc(viewer.getId())) {
            uniqueGroups.put(g.getId(), g);
        }
        for (GroupMember membership : memberRepo.findByUserId(viewer.getId())) {
            uniqueGroups.putIfAbsent(membership.getGroup().getId(), membership.getGroup());
        }

        List<Map<String, Object>> result = new ArrayList<>();

        for (FixedGroup g : uniqueGroups.values()) {
            List<GroupMember> membersRows = memberRepo.findByGroupIdOrderBySlotIndexAsc(g.getId());
            List<Map<String, Object>> members = new ArrayList<>();
            int sumCompat = 0;
            int nonViewerCount = 0;

            for (GroupMember m : membersRows) {
                boolean isOwner = m.getUser().getId().equals(g.getOwner().getId());
                boolean isViewer = m.getUser().getId().equals(viewer.getId());
                int compat = isViewer ? 100 : compatibilityService.calculateCompatibility(viewer, m.getUser());
                if (!isViewer) {
                    sumCompat += compat;
                    nonViewerCount++;
                }

                Map<String, Object> mDto = new LinkedHashMap<>();
                mDto.put("slotIndex", m.getSlotIndex());
                mDto.put("roleLabel", m.getRoleLabel());
                mDto.put("status", m.getStatus());
                mDto.put("isOwner", isOwner);
                mDto.put("compatibility", compat);
                mDto.put("user", userMapper.toDto(m.getUser(), isViewer));
                members.add(mDto);
            }

            int avgSynergy = nonViewerCount > 0
                    ? Math.round((float) sumCompat / nonViewerCount)
                    : 100;

            Map<String, Object> filters = new LinkedHashMap<>();
            filters.put("objective", g.getFilterObjective());
            filters.put("eloLabel", g.getFilterEloLabel());
            filters.put("convivencia", g.getFilterConvivencia());
            filters.put("schedule", g.getFilterSchedule());
            filters.put("minCompat", g.getFilterMinCompat());

            List<Map<String, Object>> pendingInvites = new ArrayList<>();
            for (GroupInvite inv : inviteRepo.findByGroupIdAndStatusOrderByIdDesc(g.getId(), "PENDING")) {
                Map<String, Object> pInv = new LinkedHashMap<>();
                pInv.put("inviteId", inv.getId());
                pInv.put("userId", inv.getInvitee().getId());
                pInv.put("displayName", inv.getInvitee().getDisplayName());
                pInv.put("rankTier", inv.getInvitee().getRankTier());
                pInv.put("compatibilityScore", inv.getCompatibilityScore());
                pInv.put("createdAt", inv.getCreatedAt().toString());
                pendingInvites.add(pInv);
            }

            boolean voiceActive = g.getVoiceChannelId() != null
                    && g.getVoiceExpiresAt() != null
                    && g.getVoiceExpiresAt().isAfter(Instant.now());

            Map<String, Object> gDto = new LinkedHashMap<>();
            gDto.put("id", g.getId());
            gDto.put("name", g.getName());
            gDto.put("ownerId", g.getOwner().getId());
            gDto.put("game", g.getGame());
            gDto.put("maxSize", g.getMaxSize());
            gDto.put("scheduleLabel", g.getScheduleLabel());
            gDto.put("synergy", avgSynergy);
            gDto.put("isActive", Boolean.TRUE.equals(g.getIsActive()));
            gDto.put("filters", filters);
            gDto.put("members", members);
            gDto.put("pendingInvites", pendingInvites);
            gDto.put("voiceChannelId", voiceActive ? g.getVoiceChannelId() : null);
            gDto.put("voiceChannelName", voiceActive ? g.getVoiceChannelName() : null);
            gDto.put("voiceInviteUrl", voiceActive ? g.getVoiceInviteUrl() : null);
            gDto.put("voiceExpiresAt", voiceActive ? g.getVoiceExpiresAt().toString() : null);
            gDto.put("customDiscordUrl", g.getCustomDiscordUrl());
            gDto.put("jitsiUrl", "https://meet.jit.si/TryhardHub-Squad-" + g.getId());
            result.add(gDto);
        }

        return result;
    }

    public boolean isMemberOrOwner(FixedGroup group, Long userId) {
        if (group.getOwner().getId().equals(userId)) return true;
        return memberRepo.findByGroupIdAndUserId(group.getId(), userId).isPresent();
    }
}
