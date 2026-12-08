package br.edu.ifsul.tryhardhub.service;

import br.edu.ifsul.tryhardhub.model.AvailabilityNotification;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.AvailabilityNotificationRepository;
import br.edu.ifsul.tryhardhub.repository.UserRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Comprova posse real da conta Riot/Valorant usando o Desafio de Cartão de Jogador
 * via HenrikDev API + garantia de PUUID único no PostgreSQL.
 */
@Service
public class RiotVerificationService {

    public static final String DEFAULT_CARD_UUID = "9fb348bc-41a0-91ad-8a3e-818035c4e561";
    public static final String DEFAULT_CARD_NAME = "Card de VALORANT";
    public static final String DEFAULT_CARD_ART =
            "https://media.valorant-api.com/playercards/9fb348bc-41a0-91ad-8a3e-818035c4e561/smallart.png";

    private record ChallengeState(
        String riotId,
        String puuid,
        String challengeMode,
        String previousCardId,
        String targetCardId,
        String targetCardName,
        String targetCardArt,
        Instant expiresAt
    ) {}

    @Value("${tryhard.henrikdev.api-key:}")
    private String henrikDevApiKey;

    private final UserRepository userRepo;
    private final AvailabilityNotificationRepository notifRepo;
    private final TrackerIntegrationService trackerService;
    private final UserMapper userMapper;
    private final ObjectMapper objectMapper;

    private final Map<Long, ChallengeState> activeChallenges = new ConcurrentHashMap<>();
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(12))
            .build();

    public RiotVerificationService(
            UserRepository userRepo,
            AvailabilityNotificationRepository notifRepo,
            TrackerIntegrationService trackerService,
            UserMapper userMapper,
            ObjectMapper objectMapper
    ) {
        this.userRepo = userRepo;
        this.notifRepo = notifRepo;
        this.trackerService = trackerService;
        this.userMapper = userMapper;
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> startChallenge(User user, String rawRiotId) {
        if (henrikDevApiKey == null || henrikDevApiKey.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "HENRIKDEV_API_KEY não configurada no servidor para validar o cartão do Valorant."
            );
        }
        String riotId = rawRiotId != null ? rawRiotId.trim() : "";
        if (!riotId.contains("#")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe seu Riot ID completo no formato Nome#TAG.");
        }
        String[] parts = riotId.split("#", 2);
        String name = parts[0].trim();
        String tag = parts[1].trim();
        if (name.isBlank() || tag.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Riot ID inválido. Use Nome#TAG.");
        }

        Map<String, Object> acc = fetchHenrikAccount(name, tag);
        String puuid = str(acc.get("puuid"));
        String canonicalRiotId = str(acc.get("name")) + "#" + str(acc.get("tag"));
        if (puuid.isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Conta Riot " + riotId + " não encontrada.");
        }

        Optional<User> ownerOpt = userRepo.findByRiotPuuid(puuid);
        if (ownerOpt.isPresent() && !ownerOpt.get().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Esta conta Riot (" + canonicalRiotId + ") já está verificada por outro usuário no Tryhard Hub."
            );
        }

        Map<?, ?> card = acc.get("card") instanceof Map<?, ?> m ? m : Map.of();
        String currentCardId = str(card.get("id"));
        String currentCardArt = str(card.get("small"));

        boolean alreadyDefault = DEFAULT_CARD_UUID.equalsIgnoreCase(currentCardId);
        String mode = alreadyDefault ? "CHANGE_FROM_CURRENT" : "EXACT_CARD";
        String targetCardId = alreadyDefault ? "" : DEFAULT_CARD_UUID;
        String targetCardName = alreadyDefault
                ? "Qualquer outro cartão diferente do atual"
                : DEFAULT_CARD_NAME;
        String targetCardArt = alreadyDefault ? currentCardArt : DEFAULT_CARD_ART;
        String instruction = alreadyDefault
                ? "Você já está usando o Card de VALORANT. Abra o Valorant, equipe QUALQUER outro cartão de jogador e clique em Confirmar Posse."
                : "Abra o Valorant, equipe o cartão padrão \"" + DEFAULT_CARD_NAME + "\" (ícone V vermelho/preto gratuito em todas as contas) e clique em Confirmar Posse.";

        Instant expiresAt = Instant.now().plusSeconds(600);
        ChallengeState state = new ChallengeState(
            canonicalRiotId,
            puuid,
            mode,
            currentCardId,
            targetCardId,
            targetCardName,
            targetCardArt,
            expiresAt
        );
        activeChallenges.put(user.getId(), state);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("challengeMode", mode);
        resp.put("riotId", canonicalRiotId);
        resp.put("targetCardId", targetCardId);
        resp.put("targetCardName", targetCardName);
        resp.put("targetCardArt", targetCardArt);
        resp.put("currentCardArt", currentCardArt);
        resp.put("instruction", instruction);
        resp.put("expiresAt", expiresAt.toString());
        return resp;
    }

    @Transactional
    public Map<String, Object> confirmChallenge(User user) {
        ChallengeState state = activeChallenges.get(user.getId());
        if (state == null || state.expiresAt().isBefore(Instant.now())) {
            activeChallenges.remove(user.getId());
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Nenhum desafio ativo ou tempo expirado. Inicie a verificação novamente."
            );
        }

        String[] parts = state.riotId().split("#", 2);
        Map<String, Object> acc = fetchHenrikAccount(parts[0], parts[1]);
        String puuid = str(acc.get("puuid"));
        if (!state.puuid().equals(puuid)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "PUUID da conta divergiu durante a verificação.");
        }

        Optional<User> ownerOpt = userRepo.findByRiotPuuid(puuid);
        if (ownerOpt.isPresent() && !ownerOpt.get().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Esta conta Riot já está vinculada a outro usuário.");
        }

        Map<?, ?> card = acc.get("card") instanceof Map<?, ?> m ? m : Map.of();
        String currentCardId = str(card.get("id"));

        boolean matched = "EXACT_CARD".equals(state.challengeMode())
                ? state.targetCardId().equalsIgnoreCase(currentCardId)
                : !currentCardId.isBlank() && !state.previousCardId().equalsIgnoreCase(currentCardId);

        if (!matched) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cartão ainda não atualizado na Riot. Troque seu cartão dentro do Valorant, aguarde ~20 segundos e clique em Confirmar novamente."
            );
        }

        activeChallenges.remove(user.getId());

        user.setRiotId(state.riotId());
        user.setRiotPuuid(puuid);
        user.setRiotVerified(true);
        user.setRiotVerificationMethod("Player Card Challenge");
        user.setRiotVerifiedAt(Instant.now());
        user = userRepo.save(user);

        TrackerIntegrationService.SyncOutcome sync = trackerService.syncUserStats(user);
        user = sync.user();

        AvailabilityNotification notif = new AvailabilityNotification();
        notif.setUser(user);
        notif.setType("riot_verified");
        notif.setMessage("Riot ID " + state.riotId() + " verificado com sucesso via Cartão do Valorant!");
        notifRepo.save(notif);

        return Map.of(
            "verified", true,
            "method", "Player Card Challenge",
            "syncMessage", sync.message(),
            "user", userMapper.toDto(user, true)
        );
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> fetchHenrikAccount(String name, String tag) {
        try {
            String encName = URLEncoder.encode(name, StandardCharsets.UTF_8).replace("+", "%20");
            String encTag = URLEncoder.encode(tag, StandardCharsets.UTF_8).replace("+", "%20");
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.henrikdev.xyz/valorant/v1/account/" + encName + "/" + encTag + "?force=true"))
                    .header("Authorization", henrikDevApiKey.trim())
                    .GET()
                    .timeout(Duration.ofSeconds(15))
                    .build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 404) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Conta Riot " + name + "#" + tag + " não encontrada.");
            }
            if (res.statusCode() < 200 || res.statusCode() >= 300) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Falha ao consultar API Riot/HenrikDev (HTTP " + res.statusCode() + ").");
            }
            Map<String, Object> root = objectMapper.readValue(res.body(), new TypeReference<>() {});
            Object dataObj = root.get("data");
            if (!(dataObj instanceof Map<?, ?> m)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Dados da conta não retornados pela API.");
            }
            return (Map<String, Object>) m;
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Erro de comunicação ao verificar conta: " + e.getMessage());
        }
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
