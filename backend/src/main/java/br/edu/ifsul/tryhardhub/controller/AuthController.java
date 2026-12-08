package br.edu.ifsul.tryhardhub.controller;

import br.edu.ifsul.tryhardhub.model.*;
import br.edu.ifsul.tryhardhub.repository.*;
import br.edu.ifsul.tryhardhub.service.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final UserRepository userRepo;
    private final FixedGroupRepository groupRepo;
    private final GroupMemberRepository memberRepo;
    private final AvailabilityNotificationRepository notifRepo;
    private final MatchmakingEntryRepository queueRepo;
    private final AuthService authService;
    private final CompatibilityService compatibilityService;
    private final UserMapper userMapper;
    private final DiscordOAuthService discordOAuthService;
    private final DiscordBotService discordBotService;
    private final TrackerIntegrationService trackerService;
    private final JdbcTemplate jdbcTemplate;

    @Value("${tryhard.admin.emails:joaovitorsteffendonascimento@gmail.com}")
    private String adminEmails;

    public AuthController(
            UserRepository userRepo,
            FixedGroupRepository groupRepo,
            GroupMemberRepository memberRepo,
            AvailabilityNotificationRepository notifRepo,
            MatchmakingEntryRepository queueRepo,
            AuthService authService,
            CompatibilityService compatibilityService,
            UserMapper userMapper,
            DiscordOAuthService discordOAuthService,
            DiscordBotService discordBotService,
            TrackerIntegrationService trackerService,
            JdbcTemplate jdbcTemplate
    ) {
        this.userRepo = userRepo;
        this.groupRepo = groupRepo;
        this.memberRepo = memberRepo;
        this.notifRepo = notifRepo;
        this.queueRepo = queueRepo;
        this.authService = authService;
        this.compatibilityService = compatibilityService;
        this.userMapper = userMapper;
        this.discordOAuthService = discordOAuthService;
        this.discordBotService = discordBotService;
        this.trackerService = trackerService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        String pgVersion = jdbcTemplate.queryForObject("SELECT version()", String.class);
        return Map.of(
            "ok", true,
            "service", "tryhard-hub-api",
            "backend", "Java 21 + Spring Boot 3.4.5",
            "database", "PostgreSQL",
            "postgresVersion", pgVersion != null ? pgVersion : "PostgreSQL",
            "version", "1.0.4"
        );
    }

    @GetMapping("/integrations/status")
    public Map<String, Object> integrationStatus(HttpServletRequest request) {
        return Map.of(
            "discordConfigured", discordOAuthService.isConfigured(),
            "discordBotConfigured", discordBotService.isConfigured(),
            "parseBotConfigured", trackerService.isParseBotConfigured(),
            "henrikDevConfigured", trackerService.isHenrikDevConfigured(),
            "publicUrl", discordOAuthService.resolvePublicUrl(request),
            "discordCallbackUri", discordOAuthService.resolveRedirectUri(request)
        );
    }

    @GetMapping("/stats/online")
    public Map<String, Object> onlineStats() {
        long onlineCount = userRepo.countByAvailabilityStatusTrue();
        long queueCount = queueRepo.countByStatus("SEARCHING");
        long totalUsers = userRepo.count();
        return Map.of(
            "onlineCount", onlineCount,
            "queueCount", queueCount,
            "totalUsers", totalUsers
        );
    }

    @GetMapping("/auth/discord/url")
    public Map<String, Object> discordAuthUrl(
            HttpServletRequest request,
            @RequestParam(defaultValue = "false") boolean link
    ) {
        Long linkUserId = null;
        if (link) {
            User current = authService.requireUser(request);
            linkUserId = current.getId();
        }
        return discordOAuthService.buildAuthorizationUrl(request, linkUserId);
    }

    @GetMapping("/auth/discord/callback")
    public void discordCallback(
            HttpServletRequest request,
            HttpServletResponse response,
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state
    ) throws Exception {
        String redirectTarget = discordOAuthService.handleCallback(request, code, state);
        response.sendRedirect(redirectTarget);
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String password = body.get("password");
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe e-mail e senha.");
        }
        User user = userRepo.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos."));
        if (!authService.verifyPassword(password, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos.");
        }
        String token = authService.createSession(user);
        return Map.of("token", token, "user", userMapper.toDto(user, true));
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> register(@RequestBody Map<String, Object> body) {
        String displayName = str(body.get("displayName"));
        String email = str(body.get("email"));
        String password = str(body.get("password"));

        if (displayName.isBlank() || email.isBlank() || password.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nome de exibição, e-mail e senha são obrigatórios.");
        }
        if (userRepo.existsByEmailIgnoreCase(email.trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe uma conta cadastrada com este e-mail.");
        }

        String riotId = str(body.get("riotId"));
        String discord = str(body.get("discordHandle"));
        String game = strOr(body.get("game"), "VALORANT").toUpperCase();
        List<String> games = body.get("games") instanceof List<?> gl && !gl.isEmpty()
                ? gl.stream().map(x -> String.valueOf(x).trim().toUpperCase()).filter(x -> !x.isBlank()).distinct().toList()
                : List.of(game);
        String rankTier = strOr(body.get("rankTier"), "Platina I");
        int rankScore = compatibilityService.rankTierToScore(rankTier);
        String roleName = strOr(body.get("roleName"), "Flex");
        String objective = strOr(body.get("objective"), "Subir de Elo / Tryhard");
        String schedule = strOr(body.get("schedule"), "Noite (19h – 23h)");
        String playFrequency = strOr(body.get("playFrequency"), "3 a 5x por semana");
        String partyMode = strOr(body.get("partyMode"), "grupo");
        boolean commDiscord = boolOr(body.get("commDiscord"), true);
        boolean commMic = boolOr(body.get("commMic"), true);
        boolean styleCalm = boolOr(body.get("styleCalm"), true);
        boolean styleNoToxic = boolOr(body.get("styleNoToxic"), true);
        boolean styleFocused = boolOr(body.get("styleFocused"), false);

        List<String> tags = new ArrayList<>();
        tags.add(objective.contains("Tryhard") ? "Tryhard" : "Casual");
        tags.add(schedule.contains("Noite") ? "Noite (19h-23h)" : schedule);
        tags.add(commDiscord ? "Discord" : "Chat Voz");
        tags.add(styleCalm ? "Calmo" : "Competitivo");
        if (styleNoToxic) tags.add("Sem Toxicidade");

        User u = new User();
        u.setDisplayName(displayName);
        u.setEmail(email.trim().toLowerCase());
        u.setPasswordHash(authService.hashPassword(password));
        u.setRiotId(riotId.isBlank() ? null : riotId);
        String steamId = strOr(body.get("steamId"), "");
        u.setSteamId(steamId.isBlank() ? null : steamId);
        u.setDiscordHandle(discord.isBlank() ? null : discord);
        u.setGame(game);
        u.setGamesJson(userMapper.toJson(games));
        u.setRankTier(rankTier);
        u.setRankScore(rankScore);
        u.setRoleName(roleName);
        u.setAvatarAgent("omen");
        u.setTopAgentsIconsJson(userMapper.toJson(List.of("omen")));
        u.setObjective(objective);
        u.setTargetRankMin(Math.max(3, rankScore - 2));
        u.setTargetRankMax(Math.min(27, rankScore + 2));
        u.setSchedule(schedule);
        u.setPlayFrequency(playFrequency);
        u.setPartyMode(partyMode);
        u.setIsModerator(userRepo.count() == 0 || isAdminEmail(email));
        u.setCommDiscord(commDiscord);
        u.setCommMic(commMic);
        u.setStyleCalm(styleCalm);
        u.setStyleNoToxic(styleNoToxic);
        u.setStyleFocused(styleFocused);
        u.setTagsJson(userMapper.toJson(tags));
        u.setShortNote((styleCalm ? "Tranquilo" : "Focado") + " • " + (commMic ? "Mic" : "Texto"));
        u.setTrackerSource("Declarado pelo usuário");
        u = userRepo.save(u);

        // Sincroniza dados automaticamente se Riot ID ou Steam ID informado
        if (("CS2".equalsIgnoreCase(game) && u.getSteamId() != null && !u.getSteamId().isBlank())
                || (!"CS2".equalsIgnoreCase(game) && u.getRiotId() != null && u.getRiotId().contains("#"))) {
            TrackerIntegrationService.SyncOutcome outcome = trackerService.syncUserStats(u, game);
            u = outcome.user();
        }

        FixedGroup group = new FixedGroup();
        group.setName("Meu Squad Principal");
        group.setOwner(u);
        group.setGame(game);
        group.setMaxSize(5);
        group.setScheduleLabel(schedule);
        group.setSynergyOverride(null);
        group.setIsActive(true);
        group = groupRepo.save(group);

        GroupMember gm = new GroupMember();
        gm.setGroup(group);
        gm.setUser(u);
        gm.setSlotIndex(1);
        gm.setRoleLabel("FLEX");
        gm.setStatus("accepted");
        memberRepo.save(gm);

        AvailabilityNotification notif = new AvailabilityNotification();
        notif.setUser(u);
        notif.setType("welcome");
        notif.setMessage("Conta criada! Use Buscar Parceiros ou a busca no Lobby para encontrar seu time.");
        notifRepo.save(notif);

        String token = authService.createSession(u);
        return Map.of("token", token, "user", userMapper.toDto(u, true));
    }

    @PostMapping("/auth/logout")
    public Map<String, Object> logout(HttpServletRequest request) {
        authService.requireUser(request);
        authService.deleteSession(authService.extractBearerToken(request));
        return Map.of("ok", true);
    }

    @GetMapping("/auth/me")
    public Map<String, Object> me(HttpServletRequest request) {
        User user = authService.requireUser(request);
        return Map.of("user", userMapper.toDto(user, true));
    }

    private String str(Object v) {
        return v == null ? "" : String.valueOf(v).trim();
    }

    private String strOr(Object v, String fallback) {
        String s = str(v);
        return s.isBlank() ? fallback : s;
    }

    private boolean isAdminEmail(String email) {
        if (email == null || adminEmails == null) return false;
        String norm = email.trim().toLowerCase();
        for (String item : adminEmails.split(",")) {
            if (item.trim().equalsIgnoreCase(norm)) return true;
        }
        return false;
    }

    private boolean boolOr(Object v, boolean fallback) {
        return v instanceof Boolean b ? b : fallback;
    }
}
