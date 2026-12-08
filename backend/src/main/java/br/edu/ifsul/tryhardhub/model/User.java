package br.edu.ifsul.tryhardhub.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "users",
    indexes = {
        @Index(
            name = "idx_users_search_attrs",
            columnList = "game, rank_score, availability_status, objective, schedule"
        ),
        @Index(name = "idx_users_discord_id", columnList = "discord_id"),
        @Index(name = "idx_users_riot_id", columnList = "riot_id")
    }
)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "display_name", nullable = false, length = 80)
    private String displayName;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(name = "password_hash", nullable = false, columnDefinition = "TEXT")
    private String passwordHash;

    @Column(name = "riot_id", length = 80)
    private String riotId;

    @Column(name = "riot_puuid", unique = true, length = 80)
    private String riotPuuid;

    @Column(name = "riot_verified")
    private Boolean riotVerified = false;

    @Column(name = "riot_verification_method", length = 40)
    private String riotVerificationMethod;

    @Column(name = "riot_verified_at")
    private Instant riotVerifiedAt;

    @Column(name = "discord_id", unique = true, length = 64)
    private String discordId;

    @Column(name = "discord_handle", length = 80)
    private String discordHandle;

    @Column(name = "discord_avatar_url", columnDefinition = "TEXT")
    private String discordAvatarUrl;

    @Column(nullable = false, length = 30)
    private String game = "VALORANT";

    @Column(name = "rank_tier", nullable = false, length = 40)
    private String rankTier = "Platina I";

    @Column(name = "rank_score", nullable = false)
    private Integer rankScore = 15;

    @Column(name = "role_name", nullable = false, length = 40)
    private String roleName = "Flex";

    @Column(name = "avatar_agent", nullable = false, length = 40)
    private String avatarAgent = "omen";

    @Column(name = "top_agents_icons_json", nullable = false, columnDefinition = "TEXT")
    private String topAgentsIconsJson = "[\"omen\"]";

    @Column(nullable = false, length = 80)
    private String objective = "Subir de Elo / Tryhard";

    @Column(name = "target_rank_min", nullable = false)
    private Integer targetRankMin = 12;

    @Column(name = "target_rank_max", nullable = false)
    private Integer targetRankMax = 24;

    @Column(nullable = false, length = 60)
    private String schedule = "Noite (19h – 23h)";

    @Column(name = "party_mode", nullable = false, length = 20)
    private String partyMode = "grupo";

    @Column(name = "comm_discord", nullable = false)
    private Boolean commDiscord = true;

    @Column(name = "comm_mic", nullable = false)
    private Boolean commMic = true;

    @Column(name = "style_calm", nullable = false)
    private Boolean styleCalm = true;

    @Column(name = "style_no_toxic", nullable = false)
    private Boolean styleNoToxic = true;

    @Column(name = "style_focused", nullable = false)
    private Boolean styleFocused = false;

    @Column(name = "tags_json", nullable = false, columnDefinition = "TEXT")
    private String tagsJson = "[]";

    @Column(name = "short_note", nullable = false, length = 80)
    private String shortNote = "Tranquilo • Mic";

    @Column(name = "availability_status", nullable = false)
    private Boolean availabilityStatus = true;

    @Column(name = "privacy_show_discord", nullable = false)
    private Boolean privacyShowDiscord = true;

    @Column(name = "tracker_source", nullable = false, length = 80)
    private String trackerSource = "Declarado pelo usuário";

    @Column(name = "tracker_synced_at", nullable = false)
    private Instant trackerSyncedAt = Instant.now();

    @Column(name = "kd_ratio", nullable = false)
    private Double kdRatio = 0.0;

    @Column(name = "win_rate", nullable = false)
    private Double winRate = 0.0;

    @Column(nullable = false)
    private Integer wins = 0;

    @Column(nullable = false)
    private Integer losses = 0;

    @Column(nullable = false)
    private Double adr = 0.0;

    @Column(name = "hs_pct", nullable = false)
    private Double hsPct = 0.0;

    @Column(name = "top_agents_json", nullable = false, columnDefinition = "TEXT")
    private String topAgentsJson = "[]";

    @Column(name = "reputation_score", nullable = false)
    private Double reputationScore = 5.0;

    @Column(name = "review_count", nullable = false)
    private Integer reviewCount = 0;

    @Column(name = "reputation_tags_json", nullable = false, columnDefinition = "TEXT")
    private String reputationTagsJson = "[]";

    @Column(name = "penalty_points", nullable = false)
    private Double penaltyPoints = 0.0;

    @Column(name = "last_active_at", nullable = false)
    private Instant lastActiveAt = Instant.now();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "play_frequency", length = 40)
    private String playFrequency = "3 a 5x por semana";

    @Column(name = "games_json", columnDefinition = "TEXT")
    private String gamesJson = "[\"VALORANT\"]";

    @Column(name = "is_moderator")
    private Boolean isModerator = false;

    @Column(name = "restricted_until")
    private Instant restrictedUntil;

    @Column(name = "steam_id", length = 120)
    private String steamId;

    @Column(name = "game_profiles_json", columnDefinition = "TEXT")
    private String gameProfilesJson = "{}";

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getRiotId() { return riotId; }
    public void setRiotId(String riotId) { this.riotId = riotId; }
    public String getRiotPuuid() { return riotPuuid; }
    public void setRiotPuuid(String riotPuuid) { this.riotPuuid = riotPuuid; }
    public Boolean getRiotVerified() { return riotVerified; }
    public void setRiotVerified(Boolean riotVerified) { this.riotVerified = riotVerified; }
    public String getRiotVerificationMethod() { return riotVerificationMethod; }
    public void setRiotVerificationMethod(String riotVerificationMethod) { this.riotVerificationMethod = riotVerificationMethod; }
    public Instant getRiotVerifiedAt() { return riotVerifiedAt; }
    public void setRiotVerifiedAt(Instant riotVerifiedAt) { this.riotVerifiedAt = riotVerifiedAt; }
    public String getDiscordId() { return discordId; }
    public void setDiscordId(String discordId) { this.discordId = discordId; }
    public String getDiscordHandle() { return discordHandle; }
    public void setDiscordHandle(String discordHandle) { this.discordHandle = discordHandle; }
    public String getDiscordAvatarUrl() { return discordAvatarUrl; }
    public void setDiscordAvatarUrl(String discordAvatarUrl) { this.discordAvatarUrl = discordAvatarUrl; }
    public String getGame() { return game; }
    public void setGame(String game) { this.game = game; }
    public String getRankTier() { return rankTier; }
    public void setRankTier(String rankTier) { this.rankTier = rankTier; }
    public Integer getRankScore() { return rankScore; }
    public void setRankScore(Integer rankScore) { this.rankScore = rankScore; }
    public String getRoleName() { return roleName; }
    public void setRoleName(String roleName) { this.roleName = roleName; }
    public String getAvatarAgent() { return avatarAgent; }
    public void setAvatarAgent(String avatarAgent) { this.avatarAgent = avatarAgent; }
    public String getTopAgentsIconsJson() { return topAgentsIconsJson; }
    public void setTopAgentsIconsJson(String topAgentsIconsJson) { this.topAgentsIconsJson = topAgentsIconsJson; }
    public String getObjective() { return objective; }
    public void setObjective(String objective) { this.objective = objective; }
    public Integer getTargetRankMin() { return targetRankMin; }
    public void setTargetRankMin(Integer targetRankMin) { this.targetRankMin = targetRankMin; }
    public Integer getTargetRankMax() { return targetRankMax; }
    public void setTargetRankMax(Integer targetRankMax) { this.targetRankMax = targetRankMax; }
    public String getSchedule() { return schedule; }
    public void setSchedule(String schedule) { this.schedule = schedule; }
    public String getPartyMode() { return partyMode; }
    public void setPartyMode(String partyMode) { this.partyMode = partyMode; }
    public Boolean getCommDiscord() { return commDiscord; }
    public void setCommDiscord(Boolean commDiscord) { this.commDiscord = commDiscord; }
    public Boolean getCommMic() { return commMic; }
    public void setCommMic(Boolean commMic) { this.commMic = commMic; }
    public Boolean getStyleCalm() { return styleCalm; }
    public void setStyleCalm(Boolean styleCalm) { this.styleCalm = styleCalm; }
    public Boolean getStyleNoToxic() { return styleNoToxic; }
    public void setStyleNoToxic(Boolean styleNoToxic) { this.styleNoToxic = styleNoToxic; }
    public Boolean getStyleFocused() { return styleFocused; }
    public void setStyleFocused(Boolean styleFocused) { this.styleFocused = styleFocused; }
    public String getTagsJson() { return tagsJson; }
    public void setTagsJson(String tagsJson) { this.tagsJson = tagsJson; }
    public String getShortNote() { return shortNote; }
    public void setShortNote(String shortNote) { this.shortNote = shortNote; }
    public Boolean getAvailabilityStatus() { return availabilityStatus; }
    public void setAvailabilityStatus(Boolean availabilityStatus) { this.availabilityStatus = availabilityStatus; }
    public Boolean getPrivacyShowDiscord() { return privacyShowDiscord; }
    public void setPrivacyShowDiscord(Boolean privacyShowDiscord) { this.privacyShowDiscord = privacyShowDiscord; }
    public String getTrackerSource() { return trackerSource; }
    public void setTrackerSource(String trackerSource) { this.trackerSource = trackerSource; }
    public Instant getTrackerSyncedAt() { return trackerSyncedAt; }
    public void setTrackerSyncedAt(Instant trackerSyncedAt) { this.trackerSyncedAt = trackerSyncedAt; }
    public Double getKdRatio() { return kdRatio; }
    public void setKdRatio(Double kdRatio) { this.kdRatio = kdRatio; }
    public Double getWinRate() { return winRate; }
    public void setWinRate(Double winRate) { this.winRate = winRate; }
    public Integer getWins() { return wins; }
    public void setWins(Integer wins) { this.wins = wins; }
    public Integer getLosses() { return losses; }
    public void setLosses(Integer losses) { this.losses = losses; }
    public Double getAdr() { return adr; }
    public void setAdr(Double adr) { this.adr = adr; }
    public Double getHsPct() { return hsPct; }
    public void setHsPct(Double hsPct) { this.hsPct = hsPct; }
    public String getTopAgentsJson() { return topAgentsJson; }
    public void setTopAgentsJson(String topAgentsJson) { this.topAgentsJson = topAgentsJson; }
    public Double getReputationScore() { return reputationScore; }
    public void setReputationScore(Double reputationScore) { this.reputationScore = reputationScore; }
    public Integer getReviewCount() { return reviewCount; }
    public void setReviewCount(Integer reviewCount) { this.reviewCount = reviewCount; }
    public String getReputationTagsJson() { return reputationTagsJson; }
    public void setReputationTagsJson(String reputationTagsJson) { this.reputationTagsJson = reputationTagsJson; }
    public Double getPenaltyPoints() { return penaltyPoints; }
    public void setPenaltyPoints(Double penaltyPoints) { this.penaltyPoints = penaltyPoints; }
    public Instant getLastActiveAt() { return lastActiveAt; }
    public void setLastActiveAt(Instant lastActiveAt) { this.lastActiveAt = lastActiveAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public String getPlayFrequency() { return playFrequency != null ? playFrequency : "3 a 5x por semana"; }
    public void setPlayFrequency(String playFrequency) { this.playFrequency = playFrequency; }
    public String getGamesJson() { return gamesJson; }
    public void setGamesJson(String gamesJson) { this.gamesJson = gamesJson; }
    public Boolean getIsModerator() { return Boolean.TRUE.equals(isModerator); }
    public void setIsModerator(Boolean isModerator) { this.isModerator = isModerator; }
    public Instant getRestrictedUntil() { return restrictedUntil; }
    public void setRestrictedUntil(Instant restrictedUntil) { this.restrictedUntil = restrictedUntil; }
    public String getSteamId() { return steamId; }
    public void setSteamId(String steamId) { this.steamId = steamId; }
    public String getGameProfilesJson() { return gameProfilesJson; }
    public void setGameProfilesJson(String gameProfilesJson) { this.gameProfilesJson = gameProfilesJson; }
}
