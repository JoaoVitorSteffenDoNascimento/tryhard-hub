package br.edu.ifsul.tryhardhub.service;

import br.edu.ifsul.tryhardhub.model.User;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class UserMapper {

    private final ObjectMapper objectMapper;

    public UserMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> toDto(User u, boolean includePrivate) {
        return toDtoForGame(u, includePrivate, null);
    }

    public Map<String, Object> toDtoForGame(User u, boolean includePrivate, String targetGame) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", u.getId());
        dto.put("displayName", u.getDisplayName());
        if (includePrivate) {
            dto.put("email", u.getEmail());
        }
        dto.put("riotId", u.getRiotId());
        dto.put("steamId", u.getSteamId());
        dto.put("riotVerified", Boolean.TRUE.equals(u.getRiotVerified()));
        dto.put("riotVerificationMethod", u.getRiotVerificationMethod());
        dto.put("riotVerifiedAt", u.getRiotVerifiedAt() != null ? u.getRiotVerifiedAt().toString() : null);
        boolean showDiscord = includePrivate || Boolean.TRUE.equals(u.getPrivacyShowDiscord());
        dto.put("discordConnected", u.getDiscordId() != null && !u.getDiscordId().isBlank());
        dto.put("discordHandle", showDiscord ? u.getDiscordHandle() : "Oculto pelo jogador");
        dto.put("discordAvatarUrl", u.getDiscordAvatarUrl());
        dto.put("game", u.getGame());
        List<String> games = readList(u.getGamesJson(), new TypeReference<List<String>>() {});
        if (games.isEmpty() && u.getGame() != null && !u.getGame().isBlank()) {
            games = List.of(u.getGame());
        }
        dto.put("games", games);

        Map<String, Map<String, Object>> gameProfiles = readGameProfiles(u);
        dto.put("gameProfiles", gameProfiles);

        String activeGame = targetGame != null && !targetGame.isBlank()
                ? targetGame.trim().toUpperCase()
                : (u.getGame() != null ? u.getGame().trim().toUpperCase() : "VALORANT");
        Map<String, Object> gp = gameProfiles.get(activeGame);

        String rankTier = gp != null && gp.get("rankTier") != null ? String.valueOf(gp.get("rankTier")) : u.getRankTier();
        int rankScore = gp != null && gp.get("rankScore") instanceof Number n ? n.intValue() : (u.getRankScore() != null ? u.getRankScore() : 15);
        String roleName = gp != null && gp.get("roleName") != null ? String.valueOf(gp.get("roleName")) : u.getRoleName();
        String avatarAgent = gp != null && gp.get("avatarItem") != null ? String.valueOf(gp.get("avatarItem")) : u.getAvatarAgent();
        String trackerSource = gp != null && gp.get("trackerSource") != null ? String.valueOf(gp.get("trackerSource")) : u.getTrackerSource();
        String trackerSyncedAt = gp != null && gp.get("trackerSyncedAt") != null
                ? String.valueOf(gp.get("trackerSyncedAt"))
                : (u.getTrackerSyncedAt() != null ? u.getTrackerSyncedAt().toString() : java.time.Instant.now().toString());

        dto.put("rankTier", rankTier);
        dto.put("rankScore", rankScore);
        dto.put("roleName", roleName);
        dto.put("avatarAgent", avatarAgent);
        List<String> icons = readList(u.getTopAgentsIconsJson(), new TypeReference<List<String>>() {});
        if (gp != null && gp.get("topIcons") instanceof List<?> ti && !ti.isEmpty()) {
            icons = ti.stream().map(String::valueOf).toList();
        }
        dto.put("topAgentsIcons", icons);
        dto.put("objective", u.getObjective());
        dto.put("targetRankMin", u.getTargetRankMin());
        dto.put("targetRankMax", u.getTargetRankMax());
        dto.put("schedule", u.getSchedule());
        dto.put("playFrequency", u.getPlayFrequency());
        dto.put("partyMode", u.getPartyMode());
        dto.put("isModerator", Boolean.TRUE.equals(u.getIsModerator()));
        dto.put("restrictedUntil", u.getRestrictedUntil() != null ? u.getRestrictedUntil().toString() : null);
        dto.put("commDiscord", Boolean.TRUE.equals(u.getCommDiscord()));
        dto.put("commMic", Boolean.TRUE.equals(u.getCommMic()));
        dto.put("styleCalm", Boolean.TRUE.equals(u.getStyleCalm()));
        dto.put("styleNoToxic", Boolean.TRUE.equals(u.getStyleNoToxic()));
        dto.put("styleFocused", Boolean.TRUE.equals(u.getStyleFocused()));
        dto.put("tags", readList(u.getTagsJson(), new TypeReference<List<String>>() {}));
        dto.put("shortNote", u.getShortNote());
        dto.put("availabilityStatus", Boolean.TRUE.equals(u.getAvailabilityStatus()));
        dto.put("privacyShowDiscord", Boolean.TRUE.equals(u.getPrivacyShowDiscord()));
        dto.put("trackerSource", trackerSource);
        dto.put("trackerSyncedAt", trackerSyncedAt);
        String srcLower = trackerSource != null ? trackerSource.toLowerCase() : "";
        boolean statsVerified = gp != null && gp.get("statsVerified") instanceof Boolean b
                ? b
                : (Boolean.TRUE.equals(u.getRiotVerified())
                    && !srcLower.isBlank()
                    && !srcLower.contains("declarado")
                    && !srcLower.contains("não verificado")
                    && !srcLower.contains("nao verificado"));
        dto.put("statsVerified", statsVerified);
        dto.put("kdRatio", gp != null && gp.get("kdRatio") instanceof Number n ? n.doubleValue() : u.getKdRatio());
        dto.put("winRate", gp != null && gp.get("winRate") instanceof Number n ? n.doubleValue() : u.getWinRate());
        dto.put("wins", gp != null && gp.get("wins") instanceof Number n ? n.intValue() : u.getWins());
        dto.put("losses", gp != null && gp.get("losses") instanceof Number n ? n.intValue() : u.getLosses());
        dto.put("adr", gp != null && gp.get("adr") instanceof Number n ? n.doubleValue() : u.getAdr());
        dto.put("hsPct", gp != null && gp.get("hsPct") instanceof Number n ? n.doubleValue() : u.getHsPct());
        Object topItemsObj = gp != null && gp.get("topItems") instanceof List<?> ? gp.get("topItems") : readList(u.getTopAgentsJson(), new TypeReference<List<Map<String, Object>>>() {});
        dto.put("topAgents", topItemsObj);
        dto.put("reputationScore", u.getReputationScore());
        dto.put("reviewCount", u.getReviewCount());
        dto.put("reputationTags", readList(u.getReputationTagsJson(), new TypeReference<List<String>>() {}));
        dto.put("penaltyPoints", u.getPenaltyPoints());
        return dto;
    }

    public Map<String, Map<String, Object>> readGameProfiles(User u) {
        Map<String, Map<String, Object>> profiles = new LinkedHashMap<>();
        if (u.getGameProfilesJson() != null && !u.getGameProfilesJson().isBlank()) {
            try {
                Map<String, Map<String, Object>> parsed = objectMapper.readValue(
                    u.getGameProfilesJson(),
                    new TypeReference<Map<String, Map<String, Object>>>() {}
                );
                if (parsed != null) {
                    profiles.putAll(parsed);
                }
            } catch (Exception ignored) {}
        }
        String primary = u.getGame() != null ? u.getGame().trim().toUpperCase() : "VALORANT";
        if (!profiles.containsKey(primary)) {
            Map<String, Object> legacy = new LinkedHashMap<>();
            legacy.put("rankTier", u.getRankTier());
            legacy.put("rankScore", u.getRankScore());
            legacy.put("roleName", u.getRoleName());
            legacy.put("avatarItem", u.getAvatarAgent());
            legacy.put("kdRatio", u.getKdRatio());
            legacy.put("winRate", u.getWinRate());
            legacy.put("wins", u.getWins());
            legacy.put("losses", u.getLosses());
            legacy.put("adr", u.getAdr());
            legacy.put("hsPct", u.getHsPct());
            legacy.put("topItems", readList(u.getTopAgentsJson(), new TypeReference<List<Map<String, Object>>>() {}));
            legacy.put("topIcons", readList(u.getTopAgentsIconsJson(), new TypeReference<List<String>>() {}));
            String srcLower = u.getTrackerSource() != null ? u.getTrackerSource().toLowerCase() : "";
            boolean sv = Boolean.TRUE.equals(u.getRiotVerified())
                    && !srcLower.isBlank()
                    && !srcLower.contains("declarado")
                    && !srcLower.contains("não verificado")
                    && !srcLower.contains("nao verificado");
            legacy.put("statsVerified", sv);
            legacy.put("trackerSource", u.getTrackerSource());
            legacy.put("trackerSyncedAt", u.getTrackerSyncedAt() != null ? u.getTrackerSyncedAt().toString() : java.time.Instant.now().toString());
            profiles.put(primary, legacy);
        }
        return profiles;
    }

    public <T> List<T> readList(String json, TypeReference<List<T>> typeRef) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, typeRef);
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    public String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            return "[]";
        }
    }
}
