package br.edu.ifsul.tryhardhub.service;

import br.edu.ifsul.tryhardhub.model.AvailabilityNotification;
import br.edu.ifsul.tryhardhub.model.FixedGroup;
import br.edu.ifsul.tryhardhub.model.GroupMember;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.AvailabilityNotificationRepository;
import br.edu.ifsul.tryhardhub.repository.FixedGroupRepository;
import br.edu.ifsul.tryhardhub.repository.GroupMemberRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Integração do Bot do Discord via REST API v10:
 * cria canal de voz temporário no servidor Tryhard Hub ao encontrar partida/formar squad,
 * move jogadores conectados em voz no Discord, envia convite por DM/SSE e limpa canais expirados.
 */
@Service
public class DiscordBotService {

    private static final Logger log = LoggerFactory.getLogger(DiscordBotService.class);
    private static final String DISCORD_API = "https://discord.com/api/v10";
    private static final String USER_AGENT = "DiscordBot (https://tryhard-hub.vercel.app, 1.0.4)";

    @Value("${tryhard.discord.bot-token:}")
    private String botToken;

    @Value("${tryhard.discord.guild-id:}")
    private String configuredGuildId;

    @Value("${tryhard.discord.voice-category-id:}")
    private String voiceCategoryId;

    private final FixedGroupRepository groupRepo;
    private final GroupMemberRepository memberRepo;
    private final AvailabilityNotificationRepository notifRepo;
    private final RealtimeEventService realtimeService;
    private final ObjectMapper objectMapper;

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public DiscordBotService(
            FixedGroupRepository groupRepo,
            GroupMemberRepository memberRepo,
            AvailabilityNotificationRepository notifRepo,
            RealtimeEventService realtimeService,
            ObjectMapper objectMapper
    ) {
        this.groupRepo = groupRepo;
        this.memberRepo = memberRepo;
        this.notifRepo = notifRepo;
        this.realtimeService = realtimeService;
        this.objectMapper = objectMapper;
    }

    public boolean isConfigured() {
        return botToken != null && !botToken.isBlank();
    }

    public String buildJitsiUrl(FixedGroup group) {
        return "https://meet.jit.si/TryhardHub-Squad-" + group.getId();
    }

    @Transactional
    public Map<String, Object> provisionVoiceRoom(FixedGroup group, List<User> extraParticipants) {
        String jitsiUrl = buildJitsiUrl(group);
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("groupId", group.getId());
        resp.put("botConfigured", isConfigured());
        resp.put("jitsiUrl", jitsiUrl);
        resp.put("customDiscordUrl", group.getCustomDiscordUrl());

        if (!isConfigured()) {
            resp.put("created", false);
            resp.put("voiceInviteUrl", group.getCustomDiscordUrl() != null ? group.getCustomDiscordUrl() : group.getVoiceInviteUrl());
            resp.put("message", "Bot do Discord ainda não configurado no servidor. Use a Sala Interna WebRTC ou cole um link do seu Discord.");
            return resp;
        }

        String guildId = resolveGuildId();
        if (guildId == null || guildId.isBlank()) {
            resp.put("created", false);
            resp.put("message", "Bot conectado, mas ainda não está em nenhum servidor Discord (ou DISCORD_GUILD_ID vazio).");
            return resp;
        }

        try {
            String channelId = group.getVoiceChannelId();
            String channelName = group.getVoiceChannelName();
            String inviteUrl = group.getVoiceInviteUrl();
            boolean reused = false;

            if (channelId != null && !channelId.isBlank()
                    && group.getVoiceExpiresAt() != null
                    && group.getVoiceExpiresAt().isAfter(Instant.now())
                    && channelExists(channelId)) {
                reused = true;
            } else {
                String cleanGroupName = (group.getName() != null ? group.getName() : "Squad")
                        .replaceAll("[\\r\\n]+", " ")
                        .trim();
                if (cleanGroupName.length() > 45) {
                    cleanGroupName = cleanGroupName.substring(0, 45);
                }
                channelName = "🔊 " + cleanGroupName + " • Tryhard";

                Map<String, Object> channelPayload = new LinkedHashMap<>();
                channelPayload.put("name", channelName);
                channelPayload.put("type", 2); // GUILD_VOICE
                channelPayload.put("user_limit", Math.max(2, Math.min(99, group.getMaxSize() != null ? group.getMaxSize() : 5)));
                if (voiceCategoryId != null && !voiceCategoryId.isBlank()) {
                    channelPayload.put("parent_id", voiceCategoryId.trim());
                }

                HttpResponse<String> chRes = sendDiscord("POST", "/guilds/" + guildId + "/channels", channelPayload);
                if (chRes.statusCode() < 200 || chRes.statusCode() >= 300) {
                    log.warn("Falha ao criar canal Discord (HTTP {}): {}", chRes.statusCode(), chRes.body());
                    resp.put("created", false);
                    resp.put("message", "Não foi possível criar canal no Discord (HTTP " + chRes.statusCode() + "). Verifique permissões do Bot.");
                    return resp;
                }
                Map<String, Object> chJson = objectMapper.readValue(chRes.body(), new TypeReference<>() {});
                channelId = String.valueOf(chJson.get("id"));

                Map<String, Object> invPayload = new LinkedHashMap<>();
                invPayload.put("max_age", 7200);
                invPayload.put("max_uses", 20);
                invPayload.put("unique", true);
                HttpResponse<String> invRes = sendDiscord("POST", "/channels/" + channelId + "/invites", invPayload);
                if (invRes.statusCode() >= 200 && invRes.statusCode() < 300) {
                    Map<String, Object> invJson = objectMapper.readValue(invRes.body(), new TypeReference<>() {});
                    if (invJson.get("code") != null) {
                        inviteUrl = "https://discord.gg/" + invJson.get("code");
                    }
                }
            }

            Instant now = Instant.now();
            Instant expiresAt = now.plus(2, ChronoUnit.HOURS);
            group.setVoiceChannelId(channelId);
            group.setVoiceChannelName(channelName);
            group.setVoiceInviteUrl(inviteUrl);
            if (!reused || group.getVoiceCreatedAt() == null) {
                group.setVoiceCreatedAt(now);
            }
            group.setVoiceExpiresAt(expiresAt);
            groupRepo.save(group);

            // Coleta participantes reais do grupo + candidatos convidados
            LinkedHashMap<Long, User> allTargets = new LinkedHashMap<>();
            for (GroupMember gm : memberRepo.findByGroupIdOrderBySlotIndexAsc(group.getId())) {
                allTargets.put(gm.getUser().getId(), gm.getUser());
            }
            if (extraParticipants != null) {
                for (User p : extraParticipants) {
                    if (p != null) {
                        allTargets.put(p.getId(), p);
                    }
                }
            }

            int movedCount = 0;
            for (User u : allTargets.values()) {
                if (u.getDiscordId() != null && !u.getDiscordId().isBlank()) {
                    if (tryMoveMember(guildId, u.getDiscordId(), channelId)) {
                        movedCount++;
                    }
                    if (!reused && inviteUrl != null) {
                        trySendDm(u.getDiscordId(),
                                "🎮 **Tryhard Hub — Sala de Voz Pronta!**\n"
                                        + "Grupo: **" + group.getName() + "** (" + group.getGame() + ")\n"
                                        + "Canal temporário: **" + channelName + "**\n"
                                        + "Entre direto aqui: " + inviteUrl);
                    }
                }

                if (!reused) {
                    AvailabilityNotification notif = new AvailabilityNotification();
                    notif.setUser(u);
                    notif.setType("voice_room_ready");
                    notif.setMessage("Bot Discord criou o canal temporário \"" + channelName + "\" para o grupo " + group.getName() + ".");
                    notifRepo.save(notif);
                }

                Map<String, Object> ssePayload = new LinkedHashMap<>();
                ssePayload.put("groupId", group.getId());
                ssePayload.put("channelName", channelName);
                ssePayload.put("voiceInviteUrl", inviteUrl != null ? inviteUrl : "");
                realtimeService.sendToUser(u.getId(), "voice_room_ready", ssePayload);
            }

            resp.put("created", true);
            resp.put("reused", reused);
            resp.put("voiceChannelId", channelId);
            resp.put("voiceChannelName", channelName);
            resp.put("voiceInviteUrl", inviteUrl);
            resp.put("voiceExpiresAt", expiresAt.toString());
            resp.put("movedCount", movedCount);
            resp.put("message", movedCount > 0
                    ? "Canal temporário \"" + channelName + "\" ativo! " + movedCount + " jogador(es) movido(s) no Discord."
                    : "Canal temporário \"" + channelName + "\" pronto no servidor Tryhard Hub!");
            return resp;
        } catch (Exception e) {
            log.warn("Erro ao provisionar canal Discord: {}", e.getMessage());
            resp.put("created", false);
            resp.put("message", "Erro ao comunicar com Discord Bot: " + e.getMessage());
            return resp;
        }
    }

    @Transactional
    public void closeVoiceRoom(FixedGroup group) {
        String channelId = group.getVoiceChannelId();
        if (isConfigured() && channelId != null && !channelId.isBlank()) {
            try {
                sendDiscord("DELETE", "/channels/" + channelId, null);
            } catch (Exception e) {
                log.warn("Erro ao remover canal Discord {}: {}", channelId, e.getMessage());
            }
        }
        group.setVoiceChannelId(null);
        group.setVoiceChannelName(null);
        group.setVoiceInviteUrl(null);
        group.setVoiceCreatedAt(null);
        group.setVoiceExpiresAt(null);
        groupRepo.save(group);

        for (GroupMember gm : memberRepo.findByGroupIdOrderBySlotIndexAsc(group.getId())) {
            realtimeService.sendToUser(gm.getUser().getId(), "group_updated", Map.of("groupId", group.getId()));
        }
    }

    @Scheduled(fixedDelay = 300_000)
    @Transactional
    public void cleanupExpiredVoiceChannels() {
        List<FixedGroup> expired = groupRepo.findByVoiceChannelIdIsNotNullAndVoiceExpiresAtBefore(Instant.now());
        for (FixedGroup g : expired) {
            closeVoiceRoom(g);
        }
    }

    private String resolveGuildId() {
        if (configuredGuildId != null && !configuredGuildId.isBlank()) {
            return configuredGuildId.trim();
        }
        try {
            HttpResponse<String> res = sendDiscord("GET", "/users/@me/guilds", null);
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                List<Map<String, Object>> guilds = objectMapper.readValue(res.body(), new TypeReference<>() {});
                for (Map<String, Object> g : guilds) {
                    String name = String.valueOf(g.getOrDefault("name", ""));
                    if (name.toLowerCase().contains("tryhard")) {
                        return String.valueOf(g.get("id"));
                    }
                }
                if (!guilds.isEmpty()) {
                    return String.valueOf(guilds.get(0).get("id"));
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    private boolean channelExists(String channelId) {
        try {
            HttpResponse<String> res = sendDiscord("GET", "/channels/" + channelId, null);
            return res.statusCode() >= 200 && res.statusCode() < 300;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean tryMoveMember(String guildId, String discordUserId, String channelId) {
        try {
            HttpResponse<String> res = sendDiscord(
                    "PATCH",
                    "/guilds/" + guildId + "/members/" + discordUserId,
                    Map.of("channel_id", channelId)
            );
            return res.statusCode() >= 200 && res.statusCode() < 300;
        } catch (Exception e) {
            return false;
        }
    }

    private void trySendDm(String discordUserId, String content) {
        try {
            HttpResponse<String> dmRes = sendDiscord(
                    "POST",
                    "/users/@me/channels",
                    Map.of("recipient_id", discordUserId)
            );
            if (dmRes.statusCode() >= 200 && dmRes.statusCode() < 300) {
                Map<String, Object> ch = objectMapper.readValue(dmRes.body(), new TypeReference<>() {});
                String dmChannelId = ch.get("id") != null ? String.valueOf(ch.get("id")) : null;
                if (dmChannelId != null) {
                    sendDiscord("POST", "/channels/" + dmChannelId + "/messages", Map.of("content", content));
                }
            }
        } catch (Exception ignored) {}
    }

    private HttpResponse<String> sendDiscord(String method, String path, Object body) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(DISCORD_API + path))
                .header("Authorization", "Bot " + botToken.trim())
                .header("User-Agent", USER_AGENT)
                .timeout(Duration.ofSeconds(12));

        if (body != null) {
            String json = objectMapper.writeValueAsString(body);
            builder.header("Content-Type", "application/json");
            builder.method(method, HttpRequest.BodyPublishers.ofString(json));
        } else if ("POST".equals(method) || "PATCH".equals(method)) {
            builder.header("Content-Type", "application/json");
            builder.method(method, HttpRequest.BodyPublishers.ofString("{}"));
        } else {
            builder.method(method, HttpRequest.BodyPublishers.noBody());
        }
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }
}
