package br.edu.ifsul.tryhardhub.controller;

import br.edu.ifsul.tryhardhub.model.AvailabilityNotification;
import br.edu.ifsul.tryhardhub.model.GroupMember;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.*;
import br.edu.ifsul.tryhardhub.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api")
public class ProfileController {

    private final UserRepository userRepo;
    private final SessionTokenRepository sessionRepo;
    private final FixedGroupRepository groupRepo;
    private final GroupMemberRepository memberRepo;
    private final GroupInviteRepository inviteRepo;
    private final MatchmakingEntryRepository queueRepo;
    private final AvailabilityNotificationRepository notifRepo;
    private final MatchHistoryRepository matchRepo;
    private final PartnerReviewRepository reviewRepo;
    private final BehaviorReportRepository reportRepo;
    private final PlatformFeedbackRepository feedbackRepo;
    private final AuthService authService;
    private final CompatibilityService compatibilityService;
    private final TrackerIntegrationService trackerService;
    private final RiotVerificationService riotVerificationService;
    private final RealtimeEventService realtimeService;
    private final UserMapper userMapper;

    public ProfileController(
            UserRepository userRepo,
            SessionTokenRepository sessionRepo,
            FixedGroupRepository groupRepo,
            GroupMemberRepository memberRepo,
            GroupInviteRepository inviteRepo,
            MatchmakingEntryRepository queueRepo,
            AvailabilityNotificationRepository notifRepo,
            MatchHistoryRepository matchRepo,
            PartnerReviewRepository reviewRepo,
            BehaviorReportRepository reportRepo,
            PlatformFeedbackRepository feedbackRepo,
            AuthService authService,
            CompatibilityService compatibilityService,
            TrackerIntegrationService trackerService,
            RiotVerificationService riotVerificationService,
            RealtimeEventService realtimeService,
            UserMapper userMapper
    ) {
        this.userRepo = userRepo;
        this.sessionRepo = sessionRepo;
        this.groupRepo = groupRepo;
        this.memberRepo = memberRepo;
        this.inviteRepo = inviteRepo;
        this.queueRepo = queueRepo;
        this.notifRepo = notifRepo;
        this.matchRepo = matchRepo;
        this.reviewRepo = reviewRepo;
        this.reportRepo = reportRepo;
        this.feedbackRepo = feedbackRepo;
        this.authService = authService;
        this.compatibilityService = compatibilityService;
        this.trackerService = trackerService;
        this.riotVerificationService = riotVerificationService;
        this.realtimeService = realtimeService;
        this.userMapper = userMapper;
    }

    @PutMapping("/profile")
    public Map<String, Object> updateProfile(
            HttpServletRequest request,
            @RequestBody Map<String, Object> body
    ) {
        User u = authService.requireUser(request);

        if (body.get("displayName") instanceof String s && !s.isBlank()) u.setDisplayName(s.trim());
        if (body.get("riotId") instanceof String s) {
            String nextRiotId = s.trim().isBlank() ? null : s.trim();
            if (!Objects.equals(nextRiotId, u.getRiotId())) {
                u.setRiotId(nextRiotId);
                u.setRiotPuuid(null);
                u.setRiotVerified(false);
                u.setRiotVerificationMethod(null);
                u.setRiotVerifiedAt(null);
            }
        }
        if (body.get("steamId") instanceof String s) {
            u.setSteamId(s.trim().isBlank() ? null : s.trim());
        }
        if (body.get("discordHandle") instanceof String s) u.setDiscordHandle(s.trim().isBlank() ? null : s.trim());
        boolean manualCompetitiveChanged = Boolean.TRUE.equals(body.get("manualStats"));
        if (body.get("rankTier") instanceof String s && !s.isBlank()) {
            String nextRank = s.trim();
            if (!nextRank.equals(u.getRankTier())) {
                manualCompetitiveChanged = true;
            }
            u.setRankTier(nextRank);
            u.setRankScore(compatibilityService.rankTierToScore(nextRank));
        }
        if (body.get("kdRatio") instanceof Number n) {
            u.setKdRatio(roundScale(clamp(n.doubleValue(), 0.0, 10.0), 2));
            manualCompetitiveChanged = true;
        }
        if (body.get("winRate") instanceof Number n) {
            u.setWinRate(roundScale(clamp(n.doubleValue(), 0.0, 100.0), 1));
            manualCompetitiveChanged = true;
        }
        if (body.get("wins") instanceof Number n) {
            u.setWins((int) Math.round(clamp(n.doubleValue(), 0.0, 99999.0)));
            manualCompetitiveChanged = true;
        }
        if (body.get("losses") instanceof Number n) {
            u.setLosses((int) Math.round(clamp(n.doubleValue(), 0.0, 99999.0)));
            manualCompetitiveChanged = true;
        }
        if (body.get("adr") instanceof Number n) {
            u.setAdr(roundScale(clamp(n.doubleValue(), 0.0, 500.0), 1));
            manualCompetitiveChanged = true;
        }
        if (body.get("hsPct") instanceof Number n) {
            u.setHsPct(roundScale(clamp(n.doubleValue(), 0.0, 100.0), 1));
            manualCompetitiveChanged = true;
        }
        if (body.get("avatarAgent") instanceof String s && !s.isBlank()) {
            String slug = s.trim().toLowerCase().replaceAll("[^a-z0-9]", "");
            if (!slug.isBlank()) {
                u.setAvatarAgent(slug);
                List<String> icons = new ArrayList<>(u.getTopAgentsIconsJson() != null
                        ? userMapper.readList(u.getTopAgentsIconsJson(), new com.fasterxml.jackson.core.type.TypeReference<List<String>>() {})
                        : List.of());
                if (icons.isEmpty()) {
                    icons.add(slug);
                } else {
                    icons.set(0, slug);
                }
                u.setTopAgentsIconsJson(userMapper.toJson(icons));
            }
        }
        if (manualCompetitiveChanged) {
            u.setTrackerSource("Declarado pelo usuário (Não verificado)");
            u.setTrackerSyncedAt(Instant.now());
        }
        if (body.get("roleName") instanceof String s && !s.isBlank()) u.setRoleName(s.trim());
        if (body.get("game") instanceof String s && !s.isBlank()) u.setGame(s.trim().toUpperCase());
        if (body.get("games") instanceof List<?> gl && !gl.isEmpty()) {
            List<String> cleanGames = gl.stream()
                    .map(x -> String.valueOf(x).trim().toUpperCase())
                    .filter(x -> !x.isBlank())
                    .distinct()
                    .toList();
            if (!cleanGames.isEmpty()) {
                u.setGamesJson(userMapper.toJson(cleanGames));
                if (!cleanGames.contains(u.getGame())) {
                    u.setGame(cleanGames.get(0));
                }
            }
        }
        if (body.get("objective") instanceof String s) u.setObjective(s);
        if (body.get("targetRankMin") instanceof Number n) u.setTargetRankMin(n.intValue());
        if (body.get("targetRankMax") instanceof Number n) u.setTargetRankMax(n.intValue());
        if (body.get("schedule") instanceof String s) u.setSchedule(s);
        if (body.get("playFrequency") instanceof String s && !s.isBlank()) u.setPlayFrequency(s.trim());
        if (body.get("partyMode") instanceof String s) u.setPartyMode(s);
        if (body.get("commDiscord") instanceof Boolean b) u.setCommDiscord(b);
        if (body.get("commMic") instanceof Boolean b) u.setCommMic(b);
        if (body.get("styleCalm") instanceof Boolean b) u.setStyleCalm(b);
        if (body.get("styleNoToxic") instanceof Boolean b) u.setStyleNoToxic(b);
        if (body.get("styleFocused") instanceof Boolean b) u.setStyleFocused(b);
        if (body.get("privacyShowDiscord") instanceof Boolean b) u.setPrivacyShowDiscord(b);

        List<String> tags = new ArrayList<>();
        tags.add(u.getObjective().contains("Tryhard") ? "Tryhard" : "Casual");
        tags.add(u.getSchedule().contains("Noite") ? "Noite (19h-23h)" : u.getSchedule());
        tags.add(Boolean.TRUE.equals(u.getCommDiscord()) ? "Discord" : "Chat");
        if (Boolean.TRUE.equals(u.getStyleCalm())) tags.add("Calmo");
        if (Boolean.TRUE.equals(u.getStyleNoToxic())) tags.add("Sem Toxicidade");
        u.setTagsJson(userMapper.toJson(tags));
        u.setShortNote((Boolean.TRUE.equals(u.getStyleCalm()) ? "Tranquilo" : "Focado")
                + " • " + (Boolean.TRUE.equals(u.getCommMic()) ? "Mic" : "Texto"));
        if (body.get("gameProfile") instanceof Map<?, ?> rawGp) {
            String gpGame = rawGp.get("game") != null
                    ? String.valueOf(rawGp.get("game")).trim().toUpperCase()
                    : u.getGame();
            Map<String, Map<String, Object>> profiles = userMapper.readGameProfiles(u);
            Map<String, Object> gp = new LinkedHashMap<>(profiles.getOrDefault(gpGame, new LinkedHashMap<>()));

            if (rawGp.get("rankTier") instanceof String rt && !rt.isBlank()) {
                gp.put("rankTier", rt.trim());
                gp.put("rankScore", compatibilityService.rankTierToScore(rt.trim()));
            }
            if (rawGp.get("roleName") instanceof String rn && !rn.isBlank()) {
                gp.put("roleName", rn.trim());
            }
            if (rawGp.get("avatarItem") instanceof String ai && !ai.isBlank()) {
                gp.put("avatarItem", ai.trim().toLowerCase());
            }
            if (rawGp.get("kdRatio") instanceof Number n) gp.put("kdRatio", roundScale(clamp(n.doubleValue(), 0.0, 20.0), 2));
            if (rawGp.get("winRate") instanceof Number n) gp.put("winRate", roundScale(clamp(n.doubleValue(), 0.0, 100.0), 1));
            if (rawGp.get("wins") instanceof Number n) gp.put("wins", (int) Math.round(clamp(n.doubleValue(), 0.0, 99999.0)));
            if (rawGp.get("losses") instanceof Number n) gp.put("losses", (int) Math.round(clamp(n.doubleValue(), 0.0, 99999.0)));
            if (rawGp.get("adr") instanceof Number n) gp.put("adr", roundScale(clamp(n.doubleValue(), 0.0, 500.0), 1));
            if (rawGp.get("hsPct") instanceof Number n) gp.put("hsPct", roundScale(clamp(n.doubleValue(), 0.0, 100.0), 1));
            if (rawGp.get("rating") instanceof Number n) gp.put("rating", roundScale(clamp(n.doubleValue(), 0.0, 10.0), 2));
            if (rawGp.get("csRating") instanceof String cs && !cs.isBlank()) gp.put("csRating", cs.trim());
            if (rawGp.get("kda") instanceof Number n) gp.put("kda", roundScale(clamp(n.doubleValue(), 0.0, 30.0), 2));
            if (rawGp.get("csPerMin") instanceof Number n) gp.put("csPerMin", roundScale(clamp(n.doubleValue(), 0.0, 20.0), 1));
            if (rawGp.get("kpPct") instanceof Number n) gp.put("kpPct", roundScale(clamp(n.doubleValue(), 0.0, 100.0), 1));
            if (rawGp.get("visionPerMin") instanceof Number n) gp.put("visionPerMin", roundScale(clamp(n.doubleValue(), 0.0, 10.0), 2));
            if (rawGp.get("topItems") instanceof List<?> ti) gp.put("topItems", ti);
            if (rawGp.get("topIcons") instanceof List<?> tico) gp.put("topIcons", tico);
            if (Boolean.TRUE.equals(rawGp.get("manualStats"))) {
                gp.put("statsVerified", false);
                gp.put("trackerSource", "Declarado pelo usuário (Não verificado)");
                gp.put("trackerSyncedAt", Instant.now().toString());
            }
            profiles.put(gpGame, gp);
            u.setGameProfilesJson(userMapper.toJson(profiles));

            List<String> existingGames = new ArrayList<>(userMapper.readList(
                    u.getGamesJson(),
                    new com.fasterxml.jackson.core.type.TypeReference<List<String>>() {}
            ));
            if (!existingGames.contains(gpGame)) {
                existingGames.add(gpGame);
                u.setGamesJson(userMapper.toJson(existingGames));
            }
        }

        u.setLastActiveAt(Instant.now());

        u = userRepo.save(u);
        return Map.of("user", userMapper.toDto(u, true));
    }

    @PatchMapping("/profile/availability")
    @Transactional
    public Map<String, Object> toggleAvailability(
            HttpServletRequest request,
            @RequestBody Map<String, Object> body
    ) {
        User u = authService.requireUser(request);
        boolean wasAvailable = Boolean.TRUE.equals(u.getAvailabilityStatus());
        boolean available = Boolean.TRUE.equals(body.get("available"));
        u.setAvailabilityStatus(available);
        u.setLastActiveAt(Instant.now());
        u = userRepo.save(u);

        int notifiedCount = 0;
        if (available && !wasAvailable) {
            LinkedHashMap<Long, User> targets = new LinkedHashMap<>();
            // Colegas de grupos fixos + parceiros compatíveis (>= 70% KNN) no mesmo jogo (F10)
            for (GroupMember gm : memberRepo.findByUserId(u.getId())) {
                for (GroupMember mate : memberRepo.findByGroupIdOrderBySlotIndexAsc(gm.getGroup().getId())) {
                    if (!mate.getUser().getId().equals(u.getId())) {
                        targets.put(mate.getUser().getId(), mate.getUser());
                    }
                }
            }
            List<User> sameGame = userRepo.findByIdNotAndGameIgnoreCase(u.getId(), u.getGame());
            for (CompatibilityService.KnnMatchResult match : compatibilityService.findKNearest(u, sameGame, 10)) {
                if (match.compatibility() >= 70) {
                    targets.putIfAbsent(match.candidate().getId(), match.candidate());
                }
            }

            for (User target : targets.values()) {
                int compat = compatibilityService.calculateCompatibility(target, u);
                String msg = u.getDisplayName()
                        + " (" + u.getRankTier() + " • " + compat + "% compatível) está online para jogar!";
                AvailabilityNotification notif = new AvailabilityNotification();
                notif.setUser(target);
                notif.setType("partner_online");
                notif.setMessage(msg);
                notif.setRelatedUserId(u.getId());
                notifRepo.save(notif);

                realtimeService.sendToUser(target.getId(), "partner_online", Map.of(
                    "userId", u.getId(),
                    "displayName", u.getDisplayName(),
                    "rankTier", u.getRankTier(),
                    "compatibility", compat
                ));
                notifiedCount++;
            }
        }

        return Map.of("user", userMapper.toDto(u, true), "notifiedPartners", notifiedCount);
    }

    @GetMapping("/profile/export")
    public Map<String, Object> exportLgpdData(HttpServletRequest request) {
        User u = authService.requireUser(request);
        Map<String, Object> exportData = new LinkedHashMap<>();
        exportData.put("exportedAt", Instant.now().toString());
        exportData.put("lgpdBasis", "Lei Geral de Proteção de Dados (Lei nº 13.709/2018) - Art. 18");
        exportData.put("profile", userMapper.toDto(u, true));
        exportData.put("matchesCount", matchRepo.findTop12ByUserIdOrderByIdDesc(u.getId()).size());
        exportData.put("reviewsReceivedCount", reviewRepo.findTop20ByTargetUserIdOrderByIdDesc(u.getId()).size());
        return exportData;
    }

    @DeleteMapping("/profile")
    @Transactional
    public Map<String, Object> deleteLgpdAccount(HttpServletRequest request) {
        User u = authService.requireUser(request);
        Long uid = u.getId();
        sessionRepo.deleteByUserId(uid);
        feedbackRepo.deleteByUserId(uid);
        reviewRepo.deleteByReviewerId(uid);
        reviewRepo.deleteByTargetUserId(uid);
        reviewRepo.deleteByMatchUserId(uid);
        reportRepo.deleteByReporterId(uid);
        reportRepo.deleteByTargetUserId(uid);
        notifRepo.deleteByUserId(uid);
        notifRepo.deleteByRelatedUserId(uid);
        matchRepo.deleteByUserId(uid);
        queueRepo.deleteByUserId(uid);
        queueRepo.deleteByGroupOwnerId(uid);
        inviteRepo.deleteByInviterId(uid);
        inviteRepo.deleteByInviteeId(uid);
        inviteRepo.deleteByGroupOwnerId(uid);
        memberRepo.deleteByUserId(uid);
        memberRepo.deleteByGroupOwnerId(uid);
        groupRepo.deleteByOwnerId(uid);
        userRepo.deleteById(uid);
        return Map.of("deleted", true);
    }

    @PostMapping("/tracker/sync")
    public Map<String, Object> syncTracker(
            HttpServletRequest request,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        User u = authService.requireUser(request);
        String targetGame = body != null && body.get("game") instanceof String gs && !gs.isBlank()
                ? gs.trim().toUpperCase()
                : u.getGame();
        if (body != null && body.get("steamId") instanceof String st && !st.isBlank()) {
            u.setSteamId(st.trim());
            u = userRepo.save(u);
        }
        if (body != null && body.get("riotId") instanceof String ri && !ri.isBlank()) {
            u.setRiotId(ri.trim());
            u = userRepo.save(u);
        }
        TrackerIntegrationService.SyncOutcome outcome = trackerService.syncUserStats(u, targetGame);
        Instant syncedAt = outcome.user().getTrackerSyncedAt() != null
                ? outcome.user().getTrackerSyncedAt()
                : Instant.now();
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("synced", outcome.synced());
        resp.put("source", outcome.source() != null ? outcome.source() : "Tryhard Hub");
        resp.put("message", outcome.message() != null ? outcome.message() : "");
        resp.put("syncedAt", syncedAt.toString());
        resp.put("user", userMapper.toDto(outcome.user(), true));
        return resp;
    }

    @PostMapping("/riot/verify/start")
    public Map<String, Object> startRiotVerify(
            HttpServletRequest request,
            @RequestBody Map<String, String> body
    ) {
        User u = authService.requireUser(request);
        String riotId = body != null && body.get("riotId") != null ? body.get("riotId") : u.getRiotId();
        return riotVerificationService.startChallenge(u, riotId);
    }

    @PostMapping("/riot/verify/confirm")
    public Map<String, Object> confirmRiotVerify(HttpServletRequest request) {
        User u = authService.requireUser(request);
        return riotVerificationService.confirmChallenge(u);
    }

    private double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    private double roundScale(double v, int scale) {
        double factor = Math.pow(10, scale);
        return Math.round(v * factor) / factor;
    }
}
