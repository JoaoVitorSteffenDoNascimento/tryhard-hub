package br.edu.ifsul.tryhardhub.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "groups_fixed")
public class FixedGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = 30)
    private String game = "VALORANT";

    @Column(name = "max_size", nullable = false)
    private Integer maxSize = 5;

    @Column(name = "schedule_label", nullable = false, length = 80)
    private String scheduleLabel = "Seg a Sex 19h–23h";

    @Column(name = "synergy_override")
    private Integer synergyOverride = 92;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = false;

    @Column(name = "filter_objective", nullable = false, length = 80)
    private String filterObjective = "Subir de Elo";

    @Column(name = "filter_elo_label", nullable = false, length = 80)
    private String filterEloLabel = "Platina III – Ascendente I";

    @Column(name = "filter_convivencia", nullable = false, length = 80)
    private String filterConvivencia = "Tranquilo • Boa Com.";

    @Column(name = "filter_schedule", nullable = false, length = 60)
    private String filterSchedule = "Noite (19h – 23h)";

    @Column(name = "filter_min_compat", nullable = false)
    private Integer filterMinCompat = 80;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "voice_channel_id", length = 64)
    private String voiceChannelId;

    @Column(name = "voice_channel_name", length = 100)
    private String voiceChannelName;

    @Column(name = "voice_invite_url", columnDefinition = "TEXT")
    private String voiceInviteUrl;

    @Column(name = "voice_created_at")
    private Instant voiceCreatedAt;

    @Column(name = "voice_expires_at")
    private Instant voiceExpiresAt;

    @Column(name = "custom_discord_url", columnDefinition = "TEXT")
    private String customDiscordUrl;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }
    public String getGame() { return game; }
    public void setGame(String game) { this.game = game; }
    public Integer getMaxSize() { return maxSize; }
    public void setMaxSize(Integer maxSize) { this.maxSize = maxSize; }
    public String getScheduleLabel() { return scheduleLabel; }
    public void setScheduleLabel(String scheduleLabel) { this.scheduleLabel = scheduleLabel; }
    public Integer getSynergyOverride() { return synergyOverride; }
    public void setSynergyOverride(Integer synergyOverride) { this.synergyOverride = synergyOverride; }
    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
    public String getFilterObjective() { return filterObjective; }
    public void setFilterObjective(String filterObjective) { this.filterObjective = filterObjective; }
    public String getFilterEloLabel() { return filterEloLabel; }
    public void setFilterEloLabel(String filterEloLabel) { this.filterEloLabel = filterEloLabel; }
    public String getFilterConvivencia() { return filterConvivencia; }
    public void setFilterConvivencia(String filterConvivencia) { this.filterConvivencia = filterConvivencia; }
    public String getFilterSchedule() { return filterSchedule; }
    public void setFilterSchedule(String filterSchedule) { this.filterSchedule = filterSchedule; }
    public Integer getFilterMinCompat() { return filterMinCompat; }
    public void setFilterMinCompat(Integer filterMinCompat) { this.filterMinCompat = filterMinCompat; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public String getVoiceChannelId() { return voiceChannelId; }
    public void setVoiceChannelId(String voiceChannelId) { this.voiceChannelId = voiceChannelId; }
    public String getVoiceChannelName() { return voiceChannelName; }
    public void setVoiceChannelName(String voiceChannelName) { this.voiceChannelName = voiceChannelName; }
    public String getVoiceInviteUrl() { return voiceInviteUrl; }
    public void setVoiceInviteUrl(String voiceInviteUrl) { this.voiceInviteUrl = voiceInviteUrl; }
    public Instant getVoiceCreatedAt() { return voiceCreatedAt; }
    public void setVoiceCreatedAt(Instant voiceCreatedAt) { this.voiceCreatedAt = voiceCreatedAt; }
    public Instant getVoiceExpiresAt() { return voiceExpiresAt; }
    public void setVoiceExpiresAt(Instant voiceExpiresAt) { this.voiceExpiresAt = voiceExpiresAt; }
    public String getCustomDiscordUrl() { return customDiscordUrl; }
    public void setCustomDiscordUrl(String customDiscordUrl) { this.customDiscordUrl = customDiscordUrl; }
}
