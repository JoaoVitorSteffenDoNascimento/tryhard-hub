package br.edu.ifsul.tryhardhub.controller;

import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.UserRepository;
import br.edu.ifsul.tryhardhub.service.AuthService;
import br.edu.ifsul.tryhardhub.service.CompatibilityService;
import br.edu.ifsul.tryhardhub.service.UserMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/players")
public class PlayerController {

    private static final Map<String, int[]> RANGE_BOUNDS = Map.ofEntries(
        Map.entry("platina3-ascendente1", new int[]{17, 21}),
        Map.entry("ouro1-platina2", new int[]{12, 16}),
        Map.entry("diamante1-imortal1", new int[]{18, 24}),
        Map.entry("cs-prata-ouro", new int[]{8, 13}),
        Map.entry("cs-ak-xerife", new int[]{14, 19}),
        Map.entry("cs-aguia-global", new int[]{20, 27}),
        Map.entry("cs-premier-0-10k", new int[]{3, 18}),
        Map.entry("cs-premier-10k-20k", new int[]{18, 25}),
        Map.entry("cs-premier-20k+", new int[]{25, 27}),
        Map.entry("lol-ferro-prata", new int[]{3, 10}),
        Map.entry("lol-ouro-platina", new int[]{11, 16}),
        Map.entry("lol-esmeralda-diamante", new int[]{17, 21}),
        Map.entry("lol-mestre-desafiante", new int[]{22, 27}),
        Map.entry("todos", new int[]{0, 99})
    );

    private final UserRepository userRepo;
    private final AuthService authService;
    private final CompatibilityService compatibilityService;
    private final UserMapper userMapper;

    public PlayerController(
            UserRepository userRepo,
            AuthService authService,
            CompatibilityService compatibilityService,
            UserMapper userMapper
    ) {
        this.userRepo = userRepo;
        this.authService = authService;
        this.compatibilityService = compatibilityService;
        this.userMapper = userMapper;
    }

    @GetMapping
    public Map<String, Object> searchPlayers(
            HttpServletRequest request,
            @RequestParam(defaultValue = "VALORANT") String game,
            @RequestParam(defaultValue = "") String objective,
            @RequestParam(defaultValue = "todos") String eloRange,
            @RequestParam(defaultValue = "") String schedule,
            @RequestParam(defaultValue = "") String partyMode,
            @RequestParam(defaultValue = "") String playFrequency,
            @RequestParam(defaultValue = "") String role,
            @RequestParam(defaultValue = "false") boolean discord,
            @RequestParam(defaultValue = "false") boolean mic,
            @RequestParam(defaultValue = "false") boolean calm,
            @RequestParam(defaultValue = "false") boolean noToxic,
            @RequestParam(defaultValue = "false") boolean focused,
            @RequestParam(defaultValue = "50") int k
    ) {
        User viewer = authService.requireUser(request);
        int[] bounds = RANGE_BOUNDS.getOrDefault(eloRange, new int[]{0, 99});
        int minRank = bounds[0];
        int maxRank = bounds[1];

        String objNorm = normText(objective);
        String objToken = switch (objNorm) {
            case "" -> "";
            default -> {
                if (objNorm.contains("todos")) yield "";
                if (objNorm.contains("scrim") || objNorm.contains("camp")) yield "scrim";
                if (objNorm.contains("evolu") || objNorm.contains("melhor")) yield "evolu";
                if (objNorm.contains("tryhard") || objNorm.contains("subir")) yield "tryhard";
                if (objNorm.contains("casual")) yield "casual";
                if (objNorm.contains("divers")) yield "divers";
                yield objNorm.split(" ")[0];
            }
        };
        String partyNorm = "todos".equalsIgnoreCase(partyMode) ? "" : partyMode.trim();
        String freqParam = ("todos".equalsIgnoreCase(playFrequency) || "todas".equalsIgnoreCase(playFrequency))
                ? ""
                : playFrequency.trim();

        // DP05: filtragem direta por consulta parametrizada no PostgreSQL aproveitando índices
        List<User> candidates = userRepo.searchFilteredCandidates(
                viewer.getId(),
                game.toUpperCase(),
                minRank,
                maxRank,
                discord,
                mic,
                calm,
                noToxic,
                focused,
                partyNorm,
                freqParam
        );

        List<Map<String, Object>> filtered = candidates.stream()
                .filter(p -> {
                    if (!objToken.isBlank()) {
                        String pObj = normText(p.getObjective());
                        boolean matchesObj = pObj.contains(objToken)
                                || ("tryhard".equals(objToken) && (pObj.contains("subir") || pObj.contains("elo")))
                                || ("evolu".equals(objToken) && pObj.contains("melhor"))
                                || ("scrim".equals(objToken) && pObj.contains("camp"));
                        if (!matchesObj) return false;
                    }
                    if (schedule != null && !schedule.isBlank() && !"Todos".equalsIgnoreCase(schedule)) {
                        String schedFilter = normText(schedule).split(" ")[0];
                        String pSched = normText(p.getSchedule());
                        if (!pSched.contains(schedFilter) && !pSched.contains("flex")) return false;
                    }
                    return true;
                })
                .map(p -> {
                    CompatibilityService.KnnMatchResult knn = compatibilityService.evaluate(viewer, p);
                    Map<String, Object> dto = userMapper.toDtoForGame(p, false, game);
                    dto.put("compatibility", knn.compatibility());
                    dto.put("knnDistance", knn.knnDistance());
                    dto.put("knnBreakdown", knn.breakdown());
                    dto.put("matchReasons", knn.matchReasons());
                    dto.put("matchMismatches", knn.matchMismatches());
                    return dto;
                })
                .filter(dto -> {
                    if (role != null && !role.isBlank() && !"Todas".equalsIgnoreCase(role) && !"Todos".equalsIgnoreCase(role)) {
                        String rFilter = normText(role);
                        String pRole = normText(String.valueOf(dto.getOrDefault("roleName", "")));
                        return pRole.contains(rFilter) || "flex".equals(pRole);
                    }
                    return true;
                })
                .sorted(Comparator
                        .comparingInt((Map<String, Object> m) -> (Integer) m.get("compatibility")).reversed()
                        .thenComparingDouble(m -> (Double) m.get("knnDistance")))
                .limit(Math.max(1, k))
                .toList();

        long totalOnline = filtered.stream()
                .filter(m -> Boolean.TRUE.equals(m.get("availabilityStatus")))
                .count();

        return Map.of("totalOnline", totalOnline, "algorithm", "KNN", "players", filtered);
    }

    @GetMapping("/{id}")
    public Map<String, Object> getPlayer(HttpServletRequest request, @PathVariable Long id) {
        User viewer = authService.requireUser(request);
        User p = userRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Jogador não encontrado."));
        CompatibilityService.KnnMatchResult knn = compatibilityService.evaluate(viewer, p);
        Map<String, Object> dto = userMapper.toDto(p, p.getId().equals(viewer.getId()));
        dto.put("compatibility", knn.compatibility());
        dto.put("knnDistance", knn.knnDistance());
        dto.put("knnBreakdown", knn.breakdown());
        dto.put("matchReasons", knn.matchReasons());
        dto.put("matchMismatches", knn.matchMismatches());
        return Map.of("player", dto);
    }

    private String normText(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase()
                .trim();
    }
}
