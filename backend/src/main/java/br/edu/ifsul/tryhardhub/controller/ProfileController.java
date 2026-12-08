package br.edu.ifsul.tryhardhub.controller;

import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.UserRepository;
import br.edu.ifsul.tryhardhub.service.AuthService;
import br.edu.ifsul.tryhardhub.service.CompatibilityService;
import br.edu.ifsul.tryhardhub.service.RiotVerificationService;
import br.edu.ifsul.tryhardhub.service.TrackerIntegrationService;
import br.edu.ifsul.tryhardhub.service.UserMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api")
public class ProfileController {

    private final UserRepository userRepo;
    private final AuthService authService;
    private final CompatibilityService compatibilityService;
    private final TrackerIntegrationService trackerService;
    private final RiotVerificationService riotVerificationService;
    private final UserMapper userMapper;

    public ProfileController(
            UserRepository userRepo,
            AuthService authService,
            CompatibilityService compatibilityService,
            TrackerIntegrationService trackerService,
            RiotVerificationService riotVerificationService,
            UserMapper userMapper
    ) {
        this.userRepo = userRepo;
        this.authService = authService;
        this.compatibilityService = compatibilityService;
        this.trackerService = trackerService;
        this.riotVerificationService = riotVerificationService;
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
        if (body.get("objective") instanceof String s) u.setObjective(s);
        if (body.get("targetRankMin") instanceof Number n) u.setTargetRankMin(n.intValue());
        if (body.get("targetRankMax") instanceof Number n) u.setTargetRankMax(n.intValue());
        if (body.get("schedule") instanceof String s) u.setSchedule(s);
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
        u.setLastActiveAt(Instant.now());

        u = userRepo.save(u);
        return Map.of("user", userMapper.toDto(u, true));
    }

    @PatchMapping("/profile/availability")
    public Map<String, Object> toggleAvailability(
            HttpServletRequest request,
            @RequestBody Map<String, Object> body
    ) {
        User u = authService.requireUser(request);
        boolean available = Boolean.TRUE.equals(body.get("available"));
        u.setAvailabilityStatus(available);
        u.setLastActiveAt(Instant.now());
        u = userRepo.save(u);
        return Map.of("user", userMapper.toDto(u, true));
    }

    @PostMapping("/tracker/sync")
    public Map<String, Object> syncTracker(HttpServletRequest request) {
        User u = authService.requireUser(request);
        TrackerIntegrationService.SyncOutcome outcome = trackerService.syncUserStats(u);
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
