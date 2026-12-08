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
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", u.getId());
        dto.put("displayName", u.getDisplayName());
        if (includePrivate) {
            dto.put("email", u.getEmail());
        }
        dto.put("riotId", u.getRiotId());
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
        dto.put("rankTier", u.getRankTier());
        dto.put("rankScore", u.getRankScore());
        dto.put("roleName", u.getRoleName());
        dto.put("avatarAgent", u.getAvatarAgent());
        dto.put("topAgentsIcons", readList(u.getTopAgentsIconsJson(), new TypeReference<List<String>>() {}));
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
        dto.put("trackerSource", u.getTrackerSource());
        dto.put("trackerSyncedAt", u.getTrackerSyncedAt().toString());
        String srcLower = u.getTrackerSource() != null ? u.getTrackerSource().toLowerCase() : "";
        boolean statsVerified = Boolean.TRUE.equals(u.getRiotVerified())
                && !srcLower.isBlank()
                && !srcLower.contains("declarado")
                && !srcLower.contains("não verificado")
                && !srcLower.contains("nao verificado");
        dto.put("statsVerified", statsVerified);
        dto.put("kdRatio", u.getKdRatio());
        dto.put("winRate", u.getWinRate());
        dto.put("wins", u.getWins());
        dto.put("losses", u.getLosses());
        dto.put("adr", u.getAdr());
        dto.put("hsPct", u.getHsPct());
        dto.put("topAgents", readList(u.getTopAgentsJson(), new TypeReference<List<Map<String, Object>>>() {}));
        dto.put("reputationScore", u.getReputationScore());
        dto.put("reviewCount", u.getReviewCount());
        dto.put("reputationTags", readList(u.getReputationTagsJson(), new TypeReference<List<String>>() {}));
        dto.put("penaltyPoints", u.getPenaltyPoints());
        return dto;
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
