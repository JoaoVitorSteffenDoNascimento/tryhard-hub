package br.edu.ifsul.tryhardhub.service;

import br.edu.ifsul.tryhardhub.model.MatchHistory;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.MatchHistoryRepository;
import br.edu.ifsul.tryhardhub.repository.UserRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class TrackerIntegrationService {

    private static final Logger log = LoggerFactory.getLogger(TrackerIntegrationService.class);

    @Value("${tryhard.parsebot.api-key:}")
    private String parseBotApiKey;

    @Value("${tryhard.parsebot.endpoint:}")
    private String parseBotEndpoint;

    @Value("${tryhard.henrikdev.api-key:}")
    private String henrikDevApiKey;

    @Value("${tryhard.valorant.default-region:br}")
    private String defaultRegion;

    private final UserRepository userRepo;
    private final MatchHistoryRepository matchRepo;
    private final CompatibilityService compatibilityService;
    private final UserMapper userMapper;
    private final ObjectMapper objectMapper;

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(12))
            .build();

    public record SyncOutcome(
        boolean synced,
        String source,
        String message,
        User user
    ) {}

    public TrackerIntegrationService(
            UserRepository userRepo,
            MatchHistoryRepository matchRepo,
            CompatibilityService compatibilityService,
            UserMapper userMapper,
            ObjectMapper objectMapper
    ) {
        this.userRepo = userRepo;
        this.matchRepo = matchRepo;
        this.compatibilityService = compatibilityService;
        this.userMapper = userMapper;
        this.objectMapper = objectMapper;
    }

    public boolean isParseBotConfigured() {
        return parseBotApiKey != null && !parseBotApiKey.isBlank()
                && parseBotEndpoint != null && !parseBotEndpoint.isBlank();
    }

    public boolean isHenrikDevConfigured() {
        return henrikDevApiKey != null && !henrikDevApiKey.isBlank();
    }

    @Transactional
    public SyncOutcome syncUserStats(User user) {
        return syncUserStats(user, user.getGame());
    }

    @Transactional
    public SyncOutcome syncUserStats(User user, String targetGame) {
        String game = targetGame != null && !targetGame.isBlank()
                ? targetGame.trim().toUpperCase()
                : (user.getGame() != null ? user.getGame().trim().toUpperCase() : "VALORANT");

        if ("CS2".equals(game)) {
            return syncCs2Stats(user);
        }
        if ("LOL".equals(game)) {
            return syncLolStats(user);
        }

        String riotId = user.getRiotId();
        if (riotId == null || !riotId.contains("#")) {
            return new SyncOutcome(
                false,
                user.getTrackerSource(),
                "Informe um Riot ID válido no formato Nome#TAG para atualizar.",
                user
            );
        }

        String[] parts = riotId.trim().split("#", 2);
        String name = parts[0].trim();
        String tag = parts[1].trim();
        if (name.isBlank() || tag.isBlank()) {
            return new SyncOutcome(false, user.getTrackerSource(), "Riot ID incompleto (Nome#TAG).", user);
        }

        // 1. Tenta ParseBot -> Tracker.gg se configurado
        if (isParseBotConfigured()) {
            try {
                SyncOutcome pb = syncViaParseBot(user, riotId, name, tag);
                if (pb.synced()) return pb;
            } catch (Exception ex) {
                log.warn("ParseBot falhou para {}: {}", riotId, ex.getMessage());
            }
        }

        // 2. Tenta HenrikDev Valorant API se configurada
        if (isHenrikDevConfigured()) {
            try {
                return syncViaHenrikDev(user, name, tag);
            } catch (Exception ex) {
                log.warn("HenrikDev API falhou para {}: {}", riotId, ex.getMessage());
                return new SyncOutcome(
                    false,
                    user.getTrackerSource(),
                    "Não foi possível consultar a conta " + riotId + " no momento.",
                    user
                );
            }
        }

        // 3. Fallback transparente (mantém classificação declarada pelo jogador)
        user.setTrackerSource("Declarado pelo usuário");
        user.setTrackerSyncedAt(Instant.now());
        user = userRepo.save(user);
        return new SyncOutcome(
            false,
            "Declarado pelo usuário",
            "Atualização automática indisponível no momento. Mantendo os dados informados no perfil.",
            user
        );
    }

    private SyncOutcome syncCs2Stats(User user) {
        String rawSteam = user.getSteamId();
        if (rawSteam == null || rawSteam.isBlank()) {
            return new SyncOutcome(
                false,
                "Declarado pelo usuário",
                "Informe seu Steam ID ou link do perfil Steam para buscar seus dados no CS2.",
                user
            );
        }
        String steamSlug = extractSteamIdentifier(rawSteam);
        if (isParseBotConfigured()) {
            try {
                String trackerUrl = "https://tracker.gg/cs2/profile/steam/"
                        + URLEncoder.encode(steamSlug, StandardCharsets.UTF_8) + "/overview";
                Map<String, Object> body = callParseBot(Map.of(
                    "game", "CS2",
                    "steamId", steamSlug,
                    "url", trackerUrl
                ));
                Map<String, Object> data = body.get("data") instanceof Map<?, ?> m ? castMap(m) : body;
                Map<String, Map<String, Object>> profiles = userMapper.readGameProfiles(user);
                Map<String, Object> gp = new LinkedHashMap<>(profiles.getOrDefault("CS2", new LinkedHashMap<>()));

                String csRank = str(data.get("csRating"));
                if (csRank.isBlank()) csRank = str(data.get("rank"));
                if (!csRank.isBlank()) {
                    gp.put("rankTier", csRank);
                    gp.put("rankScore", compatibilityService.rankTierToScore(csRank));
                    gp.put("csRating", csRank);
                }
                if (data.get("kd") instanceof Number n) gp.put("kdRatio", round2(n.doubleValue()));
                if (data.get("winRate") instanceof Number n) gp.put("winRate", round1(n.doubleValue()));
                if (data.get("adr") instanceof Number n) gp.put("adr", round1(n.doubleValue()));
                if (data.get("hsPct") instanceof Number n) gp.put("hsPct", round1(n.doubleValue()));
                if (data.get("rating") instanceof Number n) gp.put("rating", round2(n.doubleValue()));
                if (data.get("wins") instanceof Number n) gp.put("wins", n.intValue());
                if (data.get("losses") instanceof Number n) gp.put("losses", n.intValue());
                Object mapsObj = data.get("topMaps") instanceof List<?> ? data.get("topMaps") : data.get("topAgents");
                if (mapsObj instanceof List<?> list && !list.isEmpty()) {
                    gp.put("topItems", list);
                }
                gp.put("statsVerified", true);
                gp.put("trackerSource", "Perfil CS2 sincronizado");
                gp.put("trackerSyncedAt", Instant.now().toString());
                profiles.put("CS2", gp);
                user.setGameProfilesJson(userMapper.toJson(profiles));
                user = userRepo.save(user);
                return new SyncOutcome(true, "Perfil CS2 sincronizado", "Estatísticas de CS2 atualizadas com sucesso.", user);
            } catch (Exception ex) {
                log.warn("ParseBot CS2 falhou para {}: {}", steamSlug, ex.getMessage());
            }
        }
        return new SyncOutcome(
            false,
            "Declarado pelo usuário",
            "Consulta automática de CS2 indisponível no momento. Você pode preencher seu CS Rating, mapas e stats manualmente.",
            user
        );
    }

    private SyncOutcome syncLolStats(User user) {
        String riotId = user.getRiotId();
        if (riotId == null || !riotId.contains("#")) {
            return new SyncOutcome(
                false,
                "Declarado pelo usuário",
                "Informe seu Riot ID (Nome#TAG) para buscar seus dados no League of Legends.",
                user
            );
        }
        if (isParseBotConfigured()) {
            try {
                String cleanTag = riotId.trim().replace("#", "-");
                String trackerUrl = "https://tracker.gg/lol/profile/riot/BR/"
                        + URLEncoder.encode(cleanTag, StandardCharsets.UTF_8) + "/overview";
                Map<String, Object> body = callParseBot(Map.of(
                    "game", "LOL",
                    "riotId", riotId.trim(),
                    "url", trackerUrl
                ));
                Map<String, Object> data = body.get("data") instanceof Map<?, ?> m ? castMap(m) : body;
                Map<String, Map<String, Object>> profiles = userMapper.readGameProfiles(user);
                Map<String, Object> gp = new LinkedHashMap<>(profiles.getOrDefault("LOL", new LinkedHashMap<>()));

                String rank = str(data.get("rank"));
                if (!rank.isBlank()) {
                    String ptRank = translateRankToPt(rank);
                    gp.put("rankTier", ptRank);
                    gp.put("rankScore", compatibilityService.rankTierToScore(ptRank));
                }
                if (data.get("kda") instanceof Number n) {
                    gp.put("kda", round2(n.doubleValue()));
                    gp.put("kdRatio", round2(n.doubleValue()));
                } else if (data.get("kd") instanceof Number n) {
                    gp.put("kda", round2(n.doubleValue()));
                    gp.put("kdRatio", round2(n.doubleValue()));
                }
                if (data.get("winRate") instanceof Number n) gp.put("winRate", round1(n.doubleValue()));
                if (data.get("csPerMin") instanceof Number n) gp.put("csPerMin", round1(n.doubleValue()));
                if (data.get("kpPct") instanceof Number n) gp.put("kpPct", round1(n.doubleValue()));
                if (data.get("visionPerMin") instanceof Number n) gp.put("visionPerMin", round1(n.doubleValue()));
                if (data.get("wins") instanceof Number n) gp.put("wins", n.intValue());
                if (data.get("losses") instanceof Number n) gp.put("losses", n.intValue());
                Object champsObj = data.get("topChampions") instanceof List<?> ? data.get("topChampions") : data.get("topAgents");
                if (champsObj instanceof List<?> list && !list.isEmpty()) {
                    gp.put("topItems", list);
                }
                gp.put("statsVerified", true);
                gp.put("trackerSource", "Perfil LoL sincronizado");
                gp.put("trackerSyncedAt", Instant.now().toString());
                profiles.put("LOL", gp);
                user.setGameProfilesJson(userMapper.toJson(profiles));
                user = userRepo.save(user);
                return new SyncOutcome(true, "Perfil LoL sincronizado", "Estatísticas de League of Legends atualizadas com sucesso.", user);
            } catch (Exception ex) {
                log.warn("ParseBot LoL falhou para {}: {}", riotId, ex.getMessage());
            }
        }
        return new SyncOutcome(
            false,
            "Declarado pelo usuário",
            "Consulta automática de LoL indisponível no momento. Você pode preencher seu elo, rota e campeões manualmente.",
            user
        );
    }

    private Map<String, Object> callParseBot(Map<String, Object> payloadMap) throws Exception {
        String payload = objectMapper.writeValueAsString(payloadMap);
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(parseBotEndpoint.trim()))
                .header("X-API-Key", parseBotApiKey.trim())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .timeout(Duration.ofSeconds(18))
                .build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("HTTP " + res.statusCode());
        }
        return objectMapper.readValue(res.body(), new TypeReference<>() {});
    }

    private String extractSteamIdentifier(String raw) {
        String s = raw.trim();
        if (s.contains("steamcommunity.com/profiles/")) {
            s = s.substring(s.indexOf("/profiles/") + 10);
        } else if (s.contains("steamcommunity.com/id/")) {
            s = s.substring(s.indexOf("/id/") + 4);
        }
        int slash = s.indexOf('/');
        if (slash > 0) s = s.substring(0, slash);
        return s.trim();
    }

    private SyncOutcome syncViaParseBot(User user, String riotId, String name, String tag) throws Exception {
        String trackerUrl = "https://tracker.gg/valorant/profile/riot/"
                + URLEncoder.encode(riotId, StandardCharsets.UTF_8) + "/overview";

        String payload = objectMapper.writeValueAsString(Map.of(
            "riotId", riotId,
            "name", name,
            "tag", tag,
            "url", trackerUrl
        ));

        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(parseBotEndpoint.trim()))
                .header("X-API-Key", parseBotApiKey.trim())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .timeout(Duration.ofSeconds(18))
                .build();

        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("HTTP " + res.statusCode());
        }

        Map<String, Object> body = objectMapper.readValue(res.body(), new TypeReference<>() {});
        Map<String, Object> data = body.get("data") instanceof Map<?, ?> m
                ? castMap(m)
                : body;

        String rank = str(data.get("rank"));
        if (!rank.isBlank()) {
            String ptRank = translateRankToPt(rank);
            user.setRankTier(ptRank);
            user.setRankScore(compatibilityService.rankTierToScore(ptRank));
        }
        if (data.get("kd") instanceof Number n) user.setKdRatio(round2(n.doubleValue()));
        if (data.get("winRate") instanceof Number n) user.setWinRate(round1(n.doubleValue()));
        if (data.get("adr") instanceof Number n) user.setAdr(round1(n.doubleValue()));
        if (data.get("hsPct") instanceof Number n) user.setHsPct(round1(n.doubleValue()));
        if (data.get("wins") instanceof Number n) user.setWins(n.intValue());
        if (data.get("losses") instanceof Number n) user.setLosses(n.intValue());

        if (data.get("topAgents") instanceof List<?> agentsList && !agentsList.isEmpty()) {
            user.setTopAgentsJson(userMapper.toJson(agentsList));
            List<String> icons = new ArrayList<>();
            for (Object item : agentsList) {
                if (item instanceof Map<?, ?> am && am.get("slug") != null) {
                    icons.add(String.valueOf(am.get("slug")));
                }
            }
            if (!icons.isEmpty()) {
                user.setAvatarAgent(icons.get(0));
                user.setTopAgentsIconsJson(userMapper.toJson(icons));
            }
        }

        user.setTrackerSource("Perfil sincronizado");
        user.setTrackerSyncedAt(Instant.now());
        mirrorValorantProfile(user);
        user = userRepo.save(user);

        return new SyncOutcome(true, "Perfil sincronizado", "Estatísticas atualizadas com sucesso.", user);
    }

    private SyncOutcome syncViaHenrikDev(User user, String name, String tag) throws Exception {
        String encName = URLEncoder.encode(name, StandardCharsets.UTF_8).replace("+", "%20");
        String encTag = URLEncoder.encode(tag, StandardCharsets.UTF_8).replace("+", "%20");

        // 1. Account -> descobre região e PUUID reais
        Map<String, Object> accResp = getHenrikJson("https://api.henrikdev.xyz/valorant/v1/account/" + encName + "/" + encTag);
        Map<String, Object> accData = castMap((Map<?, ?>) accResp.get("data"));
        String region = accData.get("region") != null ? String.valueOf(accData.get("region")) : defaultRegion;
        String puuid = accData.get("puuid") != null ? String.valueOf(accData.get("puuid")) : null;

        if (puuid != null && !puuid.isBlank()) {
            Optional<User> existingOwner = userRepo.findByRiotPuuid(puuid);
            if (existingOwner.isPresent() && !existingOwner.get().getId().equals(user.getId())) {
                if (Boolean.TRUE.equals(user.getRiotVerified())) {
                    user.setRiotVerified(false);
                    user.setRiotVerificationMethod(null);
                    user.setRiotVerifiedAt(null);
                    userRepo.save(user);
                }
                return new SyncOutcome(
                    false,
                    user.getTrackerSource(),
                    "Esta conta Riot já está verificada por outro usuário no Tryhard Hub.",
                    user
                );
            }
            if (Boolean.TRUE.equals(user.getRiotVerified())) {
                user.setRiotPuuid(puuid);
            }
        }

        // 2. MMR -> elo real atual (resiliente caso não tenha ranqueada na temporada atual)
        try {
            Map<String, Object> mmrResp = getHenrikJson("https://api.henrikdev.xyz/valorant/v2/mmr/" + region + "/" + encName + "/" + encTag);
            Map<String, Object> mmrData = mmrResp.get("data") instanceof Map<?, ?> m ? castMap(m) : Map.of();
            Map<String, Object> currentData = mmrData.get("current_data") instanceof Map<?, ?> m ? castMap(m) : Map.of();
            String tierEn = str(currentData.get("currenttierpatched"));
            if (!tierEn.isBlank() && !tierEn.equalsIgnoreCase("Unrated")) {
                String ptRank = translateRankToPt(tierEn);
                user.setRankTier(ptRank);
                user.setRankScore(compatibilityService.rankTierToScore(ptRank));
            }
        } catch (Exception ex) {
            log.info("MMR indisponível para {} ({}), mantendo elo atual: {}", name + "#" + tag, region, ex.getMessage());
        }

        // 3. Últimas partidas competitivas reais (fallback para partidas gerais se não houver competitivas recentes)
        Map<String, Object> matchesResp = getHenrikJson(
            "https://api.henrikdev.xyz/valorant/v3/matches/" + region + "/" + encName + "/" + encTag + "?mode=competitive&size=10"
        );
        List<?> rawMatches = matchesResp.get("data") instanceof List<?> l ? l : List.of();
        if (rawMatches.isEmpty()) {
            matchesResp = getHenrikJson(
                "https://api.henrikdev.xyz/valorant/v3/matches/" + region + "/" + encName + "/" + encTag + "?size=10"
            );
            rawMatches = matchesResp.get("data") instanceof List<?> l2 ? l2 : List.of();
        }

        int totalKills = 0, totalDeaths = 0, totalDamage = 0, totalRounds = 0;
        int totalHead = 0, totalShots = 0, wins = 0, losses = 0;

        Map<String, int[]> agentAgg = new HashMap<>(); // [matches, wins, kills, deaths]
        List<MatchHistory> newMatches = new ArrayList<>();

        for (Object mObj : rawMatches) {
            if (!(mObj instanceof Map<?, ?> mMapRaw)) continue;
            Map<String, Object> mMap = castMap(mMapRaw);
            Map<String, Object> meta = mMap.get("metadata") instanceof Map<?, ?> mm ? castMap(mm) : Map.of();
            int roundsPlayed = meta.get("rounds_played") instanceof Number rn ? rn.intValue() : 1;

            Map<String, Object> playersMap = mMap.get("players") instanceof Map<?, ?> pm ? castMap(pm) : Map.of();
            List<?> allPlayers = playersMap.get("all_players") instanceof List<?> al ? al : List.of();

            Map<String, Object> selfPlayer = null;
            for (Object pObj : allPlayers) {
                if (!(pObj instanceof Map<?, ?> pRaw)) continue;
                Map<String, Object> pMap = castMap(pRaw);
                if (puuid != null && puuid.equals(String.valueOf(pMap.get("puuid")))) {
                    selfPlayer = pMap;
                    break;
                }
                if (name.equalsIgnoreCase(str(pMap.get("name"))) && tag.equalsIgnoreCase(str(pMap.get("tag")))) {
                    selfPlayer = pMap;
                    break;
                }
            }
            if (selfPlayer == null) continue;

            String teamKey = str(selfPlayer.get("team")).toLowerCase();
            Map<String, Object> teamsMap = mMap.get("teams") instanceof Map<?, ?> tm ? castMap(tm) : Map.of();
            Map<String, Object> myTeam = teamsMap.get(teamKey) instanceof Map<?, ?> mt ? castMap(mt) : Map.of();
            boolean won = Boolean.TRUE.equals(myTeam.get("has_won"));
            int rWon = myTeam.get("rounds_won") instanceof Number n ? n.intValue() : 0;
            int rLost = myTeam.get("rounds_lost") instanceof Number n ? n.intValue() : 0;

            if (won) wins++; else losses++;

            Map<String, Object> stats = selfPlayer.get("stats") instanceof Map<?, ?> sm ? castMap(sm) : Map.of();
            int k = intVal(stats.get("kills"));
            int d = intVal(stats.get("deaths"));
            int head = intVal(stats.get("headshots"));
            int body = intVal(stats.get("bodyshots"));
            int leg = intVal(stats.get("legshots"));
            int dmg = intVal(selfPlayer.get("damage_made"));

            totalKills += k;
            totalDeaths += d;
            totalDamage += dmg;
            totalRounds += Math.max(1, roundsPlayed);
            totalHead += head;
            totalShots += (head + body + leg);

            String agentName = str(selfPlayer.get("character"));
            String agentSlug = normalizeAgentSlug(agentName);
            int[] agg = agentAgg.computeIfAbsent(agentSlug, s -> new int[4]);
            agg[0] += 1;
            if (won) agg[1] += 1;
            agg[2] += k;
            agg[3] += d;

            if (newMatches.size() < 5) {
                MatchHistory mh = new MatchHistory();
                mh.setUser(user);
                mh.setGame("VALORANT");
                mh.setResult(won ? "VITÓRIA" : "DERROTA");
                mh.setScore(rWon + " - " + rLost);
                mh.setAgent(agentName.isBlank() ? "Omen" : agentName);
                mh.setRrDelta(won ? 18 : -15);
                mh.setTeammatesJson("[]");
                newMatches.add(mh);
            }
        }

        int totalGames = wins + losses;
        if (totalGames > 0) {
            user.setWins(wins);
            user.setLosses(losses);
            user.setWinRate(round1((wins * 100.0) / totalGames));
            user.setKdRatio(round2(totalKills / (double) Math.max(1, totalDeaths)));
            user.setAdr(round1(totalDamage / (double) Math.max(1, totalRounds)));
            user.setHsPct(totalShots > 0 ? round1((totalHead * 100.0) / totalShots) : 0.0);

            List<Map.Entry<String, int[]>> sortedAgents = agentAgg.entrySet().stream()
                    .sorted((a, b) -> Integer.compare(b.getValue()[0], a.getValue()[0]))
                    .limit(3)
                    .toList();

            List<Map<String, Object>> topAgentsList = new ArrayList<>();
            List<String> icons = new ArrayList<>();
            for (var entry : sortedAgents) {
                String slug = entry.getKey();
                int[] st = entry.getValue();
                icons.add(slug);
                topAgentsList.add(Map.of(
                    "name", Character.toUpperCase(slug.charAt(0)) + slug.substring(1),
                    "slug", slug,
                    "matches", st[0],
                    "winRate", Math.round((st[1] * 100.0) / Math.max(1, st[0])),
                    "kd", round2(st[2] / (double) Math.max(1, st[3]))
                ));
            }
            if (!icons.isEmpty()) {
                user.setAvatarAgent(icons.get(0));
                user.setTopAgentsIconsJson(userMapper.toJson(icons));
                user.setTopAgentsJson(userMapper.toJson(topAgentsList));
            }
            if (!newMatches.isEmpty() && matchRepo.findTop12ByUserIdOrderByIdDesc(user.getId()).isEmpty()) {
                Collections.reverse(newMatches);
                matchRepo.saveAll(newMatches);
            }
        }

        user.setTrackerSource("Perfil Valorant");
        user.setTrackerSyncedAt(Instant.now());
        mirrorValorantProfile(user);
        user = userRepo.save(user);

        return new SyncOutcome(
            true,
            "Perfil Valorant",
            "Perfil e partidas reais atualizados (" + totalGames + " partidas competitivas recentes).",
            user
        );
    }

    private void mirrorValorantProfile(User user) {
        Map<String, Map<String, Object>> profiles = userMapper.readGameProfiles(user);
        Map<String, Object> gp = new LinkedHashMap<>(profiles.getOrDefault("VALORANT", new LinkedHashMap<>()));
        gp.put("rankTier", user.getRankTier());
        gp.put("rankScore", user.getRankScore());
        gp.put("roleName", user.getRoleName());
        gp.put("avatarItem", user.getAvatarAgent());
        gp.put("kdRatio", user.getKdRatio());
        gp.put("winRate", user.getWinRate());
        gp.put("wins", user.getWins());
        gp.put("losses", user.getLosses());
        gp.put("adr", user.getAdr());
        gp.put("hsPct", user.getHsPct());
        gp.put("topItems", userMapper.readList(user.getTopAgentsJson(), new TypeReference<List<Map<String, Object>>>() {}));
        gp.put("topIcons", userMapper.readList(user.getTopAgentsIconsJson(), new TypeReference<List<String>>() {}));
        gp.put("statsVerified", Boolean.TRUE.equals(user.getRiotVerified()));
        gp.put("trackerSource", user.getTrackerSource());
        gp.put("trackerSyncedAt", user.getTrackerSyncedAt().toString());
        profiles.put("VALORANT", gp);
        user.setGameProfilesJson(userMapper.toJson(profiles));
    }

    private Map<String, Object> getHenrikJson(String url) throws Exception {
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Authorization", henrikDevApiKey.trim())
                .GET()
                .timeout(Duration.ofSeconds(15))
                .build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("HTTP " + res.statusCode());
        }
        return objectMapper.readValue(res.body(), new TypeReference<>() {});
    }

    private String translateRankToPt(String tier) {
        String t = tier.trim();
        t = t.replace("Iron", "Ferro")
             .replace("Bronze", "Bronze")
             .replace("Silver", "Prata")
             .replace("Gold", "Ouro")
             .replace("Platinum", "Platina")
             .replace("Diamond", "Diamante")
             .replace("Ascendant", "Ascendente")
             .replace("Immortal", "Imortal")
             .replace("Radiant", "Radiante");
        t = t.replace(" 1", " I").replace(" 2", " II").replace(" 3", " III");
        return t;
    }

    private String normalizeAgentSlug(String raw) {
        if (raw == null || raw.isBlank()) return "omen";
        String clean = raw.toLowerCase().replaceAll("[^a-z0-9]", "");
        if ("kayo".equals(clean) || raw.toLowerCase().contains("kay/o")) return "kayo";
        return clean;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> castMap(Map<?, ?> m) {
        return (Map<String, Object>) m;
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private int intVal(Object o) {
        return o instanceof Number n ? n.intValue() : 0;
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
