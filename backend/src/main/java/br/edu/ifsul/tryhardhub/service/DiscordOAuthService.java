package br.edu.ifsul.tryhardhub.service;

import br.edu.ifsul.tryhardhub.model.AvailabilityNotification;
import br.edu.ifsul.tryhardhub.model.FixedGroup;
import br.edu.ifsul.tryhardhub.model.GroupMember;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.AvailabilityNotificationRepository;
import br.edu.ifsul.tryhardhub.repository.FixedGroupRepository;
import br.edu.ifsul.tryhardhub.repository.GroupMemberRepository;
import br.edu.ifsul.tryhardhub.repository.UserRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class DiscordOAuthService {

    private record OAuthState(Long linkUserId, String originUrl, Instant expiresAt) {}

    @Value("${tryhard.discord.client-id:}")
    private String clientId;

    @Value("${tryhard.discord.client-secret:}")
    private String clientSecret;

    @Value("${tryhard.discord.redirect-uri:}")
    private String configuredRedirectUri;

    @Value("${tryhard.app.public-url:}")
    private String appPublicUrl;

    @Value("${tryhard.render.external-url:}")
    private String renderExternalUrl;

    @Value("${tryhard.admin.emails:joaovitorsteffendonascimento@gmail.com}")
    private String adminEmails;

    private final UserRepository userRepo;
    private final FixedGroupRepository groupRepo;
    private final GroupMemberRepository memberRepo;
    private final AvailabilityNotificationRepository notifRepo;
    private final AuthService authService;
    private final UserMapper userMapper;
    private final TrackerIntegrationService trackerService;
    private final ObjectMapper objectMapper;

    private final Map<String, OAuthState> pendingStates = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public DiscordOAuthService(
            UserRepository userRepo,
            FixedGroupRepository groupRepo,
            GroupMemberRepository memberRepo,
            AvailabilityNotificationRepository notifRepo,
            AuthService authService,
            UserMapper userMapper,
            TrackerIntegrationService trackerService,
            ObjectMapper objectMapper
    ) {
        this.userRepo = userRepo;
        this.groupRepo = groupRepo;
        this.memberRepo = memberRepo;
        this.notifRepo = notifRepo;
        this.authService = authService;
        this.userMapper = userMapper;
        this.trackerService = trackerService;
        this.objectMapper = objectMapper;
    }

    public boolean isConfigured() {
        return clientId != null && !clientId.isBlank()
                && clientSecret != null && !clientSecret.isBlank();
    }

    public String resolvePublicUrl(HttpServletRequest request) {
        if (appPublicUrl != null && !appPublicUrl.isBlank()) {
            return appPublicUrl.replaceAll("/+$", "");
        }
        if (renderExternalUrl != null && !renderExternalUrl.isBlank()) {
            return renderExternalUrl.replaceAll("/+$", "");
        }
        String origin = request.getHeader("Origin");
        if (origin != null && !origin.isBlank()) {
            return origin.replaceAll("/+$", "");
        }
        String scheme = request.getHeader("X-Forwarded-Proto");
        if (scheme == null || scheme.isBlank()) scheme = request.getScheme();
        String host = request.getHeader("X-Forwarded-Host");
        if (host == null || host.isBlank()) host = request.getHeader("Host");
        if (host == null || host.isBlank()) host = "localhost:5173";
        return scheme + "://" + host;
    }

    public String resolveRedirectUri(HttpServletRequest request) {
        if (configuredRedirectUri != null && !configuredRedirectUri.isBlank()) {
            return configuredRedirectUri.trim();
        }
        if (renderExternalUrl != null && !renderExternalUrl.isBlank()) {
            return renderExternalUrl.replaceAll("/+$", "") + "/api/auth/discord/callback";
        }
        return resolvePublicUrl(request) + "/api/auth/discord/callback";
    }

    public Map<String, Object> buildAuthorizationUrl(HttpServletRequest request, Long linkUserId) {
        if (!isConfigured()) {
            return Map.of(
                "configured", false,
                "error", "Integração Discord OAuth2 ainda não configurada. Defina DISCORD_CLIENT_ID e DISCORD_CLIENT_SECRET nas variáveis de ambiente."
            );
        }

        byte[] raw = new byte[18];
        random.nextBytes(raw);
        String state = HexFormat.of().formatHex(raw);
        String origin = resolvePublicUrl(request);
        pendingStates.put(state, new OAuthState(linkUserId, origin, Instant.now().plusSeconds(600)));

        String redirectUri = resolveRedirectUri(request);
        String url = "https://discord.com/oauth2/authorize"
                + "?client_id=" + enc(clientId.trim())
                + "&response_type=code"
                + "&redirect_uri=" + enc(redirectUri)
                + "&scope=" + enc("identify email connections")
                + "&state=" + enc(state);

        return Map.of("configured", true, "url", url, "redirectUri", redirectUri);
    }

    @Transactional
    public String handleCallback(HttpServletRequest request, String code, String state) throws Exception {
        OAuthState st = state != null ? pendingStates.remove(state) : null;
        String baseFrontUrl = st != null ? st.originUrl() : resolvePublicUrl(request);

        if (st == null || st.expiresAt().isBefore(Instant.now())) {
            return baseFrontUrl + "/login?oauth_error=" + enc("Estado OAuth inválido ou expirado.");
        }
        if (code == null || code.isBlank() || !isConfigured()) {
            return baseFrontUrl + "/login?oauth_error=" + enc("Autorização do Discord cancelada ou não configurada.");
        }

        String redirectUri = resolveRedirectUri(request);
        String form = "client_id=" + enc(clientId.trim())
                + "&client_secret=" + enc(clientSecret.trim())
                + "&grant_type=authorization_code"
                + "&code=" + enc(code.trim())
                + "&redirect_uri=" + enc(redirectUri);

        HttpRequest tokenReq = HttpRequest.newBuilder()
                .uri(URI.create("https://discord.com/api/oauth2/token"))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .timeout(Duration.ofSeconds(12))
                .build();

        HttpResponse<String> tokenRes = http.send(tokenReq, HttpResponse.BodyHandlers.ofString());
        if (tokenRes.statusCode() < 200 || tokenRes.statusCode() >= 300) {
            return baseFrontUrl + "/login?oauth_error=" + enc("Falha ao validar token do Discord (" + tokenRes.statusCode() + ").");
        }

        Map<String, Object> tokenJson = objectMapper.readValue(tokenRes.body(), new TypeReference<>() {});
        String accessToken = String.valueOf(tokenJson.get("access_token"));

        HttpRequest userReq = HttpRequest.newBuilder()
                .uri(URI.create("https://discord.com/api/users/@me"))
                .header("Authorization", "Bearer " + accessToken)
                .GET()
                .timeout(Duration.ofSeconds(12))
                .build();

        HttpResponse<String> userRes = http.send(userReq, HttpResponse.BodyHandlers.ofString());
        if (userRes.statusCode() < 200 || userRes.statusCode() >= 300) {
            return baseFrontUrl + "/login?oauth_error=" + enc("Não foi possível ler seu perfil no Discord.");
        }

        Map<String, Object> dcUser = objectMapper.readValue(userRes.body(), new TypeReference<>() {});
        String discordId = String.valueOf(dcUser.get("id"));
        String username = dcUser.get("username") != null ? String.valueOf(dcUser.get("username")) : "discord_user";
        String globalName = dcUser.get("global_name") != null ? String.valueOf(dcUser.get("global_name")) : username;
        String email = dcUser.get("email") != null ? String.valueOf(dcUser.get("email")) : (discordId + "@discord.tryhardhub.local");
        String avatarHash = dcUser.get("avatar") != null ? String.valueOf(dcUser.get("avatar")) : null;
        String avatarUrl = avatarHash != null
                ? "https://cdn.discordapp.com/avatars/" + discordId + "/" + avatarHash + ".png"
                : null;

        User user = null;
        if (st.linkUserId() != null) {
            user = userRepo.findById(st.linkUserId()).orElse(null);
        }
        if (user == null) {
            user = userRepo.findByDiscordId(discordId)
                    .or(() -> userRepo.findByEmailIgnoreCase(email))
                    .orElse(null);
        }

        if (user == null) {
            boolean isFirstOrAdmin = userRepo.count() == 0 || isAdminEmail(email);
            user = new User();
            user.setDisplayName(globalName);
            user.setEmail(email.toLowerCase());
            user.setPasswordHash(authService.hashPassword(UUID.randomUUID().toString()));
            user.setDiscordId(discordId);
            user.setDiscordHandle(username);
            user.setDiscordAvatarUrl(avatarUrl);
            user.setGame("VALORANT");
            user.setGamesJson("[\"VALORANT\"]");
            user.setIsModerator(isFirstOrAdmin);
            user.setRankTier("Platina I");
            user.setRankScore(15);
            user.setRoleName("Flex");
            user.setAvatarAgent("omen");
            user.setTopAgentsIconsJson(userMapper.toJson(List.of("omen")));
            user.setTagsJson(userMapper.toJson(List.of("Tryhard", "Noite (19h-23h)", "Discord", "Calmo")));
            user.setShortNote("Discord Conectado • Mic");
            user.setTrackerSource("Declarado pelo usuário");
            user = userRepo.save(user);

            FixedGroup g = new FixedGroup();
            g.setName("Meu Squad Principal");
            g.setOwner(user);
            g.setGame("VALORANT");
            g.setMaxSize(5);
            g.setScheduleLabel(user.getSchedule());
            g.setSynergyOverride(null);
            g.setIsActive(true);
            g = groupRepo.save(g);

            GroupMember gm = new GroupMember();
            gm.setGroup(g);
            gm.setUser(user);
            gm.setSlotIndex(1);
            gm.setRoleLabel("FLEX");
            gm.setStatus("accepted");
            memberRepo.save(gm);

            AvailabilityNotification notif = new AvailabilityNotification();
            notif.setUser(user);
            notif.setType("discord_linked");
            notif.setMessage("Conta Discord @" + username + " conectada com sucesso!");
            notifRepo.save(notif);
        } else {
            user.setDiscordId(discordId);
            user.setDiscordHandle(username);
            if (avatarUrl != null) user.setDiscordAvatarUrl(avatarUrl);
            if (isAdminEmail(user.getEmail())) user.setIsModerator(true);
            user.setLastActiveAt(Instant.now());
            user = userRepo.save(user);
        }

        // Mecanismo 1: tenta verificar Riot ID automaticamente via Discord Connections
        tryApplyVerifiedRiotConnection(user, accessToken);

        String sessionToken = authService.createSession(user);
        return baseFrontUrl + "/lobby?oauth_token=" + enc(sessionToken);
    }

    private void tryApplyVerifiedRiotConnection(User user, String accessToken) {
        try {
            HttpRequest connReq = HttpRequest.newBuilder()
                    .uri(URI.create("https://discord.com/api/users/@me/connections"))
                    .header("Authorization", "Bearer " + accessToken)
                    .GET()
                    .timeout(Duration.ofSeconds(10))
                    .build();
            HttpResponse<String> connRes = http.send(connReq, HttpResponse.BodyHandlers.ofString());
            if (connRes.statusCode() < 200 || connRes.statusCode() >= 300) return;

            List<Map<String, Object>> conns = objectMapper.readValue(connRes.body(), new TypeReference<>() {});
            for (Map<String, Object> c : conns) {
                String type = c.get("type") != null ? String.valueOf(c.get("type")) : "";
                boolean verified = Boolean.TRUE.equals(c.get("verified"));
                String name = c.get("name") != null ? String.valueOf(c.get("name")).trim() : "";
                if (("riotgames".equalsIgnoreCase(type) || "leagueoflegends".equalsIgnoreCase(type))
                        && verified && name.contains("#")) {
                    user.setRiotId(name);
                    user.setRiotVerified(true);
                    user.setRiotVerificationMethod("Discord Connections");
                    user.setRiotVerifiedAt(Instant.now());
                    user = userRepo.save(user);

                    if (trackerService.isHenrikDevConfigured() || trackerService.isParseBotConfigured()) {
                        trackerService.syncUserStats(user);
                    }
                    break;
                }
            }
        } catch (Exception ignored) {
            // Se falhar ou usuário não tiver conexão Riot no Discord, segue normalmente para o Desafio de Cartão
        }
    }

    private boolean isAdminEmail(String email) {
        if (email == null || adminEmails == null) return false;
        String norm = email.trim().toLowerCase();
        for (String item : adminEmails.split(",")) {
            if (item.trim().equalsIgnoreCase(norm)) return true;
        }
        return false;
    }

    private String enc(String val) {
        return URLEncoder.encode(val == null ? "" : val, StandardCharsets.UTF_8);
    }
}
