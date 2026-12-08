package br.edu.ifsul.tryhardhub.service;

import br.edu.ifsul.tryhardhub.model.User;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.*;

/**
 * Motor de compatibilidade baseado em KNN (K-Nearest Neighbors)
 * com distância euclidiana ponderada sobre vetor de características normalizado [0..1].
 */
@Service
public class CompatibilityService {

    public static final List<String> RANK_ORDER = List.of(
        "Ferro I", "Ferro II", "Ferro III",
        "Bronze I", "Bronze II", "Bronze III",
        "Prata I", "Prata II", "Prata III",
        "Ouro I", "Ouro II", "Ouro III",
        "Platina I", "Platina II", "Platina III",
        "Diamante I", "Diamante II", "Diamante III",
        "Ascendente I", "Ascendente II", "Ascendente III",
        "Imortal I", "Imortal II", "Imortal III",
        "Radiante"
    );

    // Pesos das 21 dimensões do vetor KNN alinhados aos requisitos do documento (DP04 / F02 / F03 / F04 / NF02):
    // Objetivos (5.2) + Convivência (4.4) + Comunicação (2.8) + Classificação/Perf (3.8) + Horário & Frequência (3.4) + Modo F02 (1.6) + Reputação (1.5) + Confiabilidade (0.5)
    private static final double[] WEIGHTS = {
        1.5, // 0: objRankClimb
        1.3, // 1: objImprove
        1.3, // 2: objFun
        1.1, // 3: objCompetitive
        1.7, // 4: styleCalm
        1.9, // 5: styleNoToxic
        0.8, // 6: styleFocused
        1.3, // 7: commDiscord
        1.5, // 8: commMic
        2.4, // 9: rankNorm
        0.5, // 10: kdNorm
        0.5, // 11: winRateNorm
        0.4, // 12: adrNorm
        0.6, // 13: schedule Manhã
        0.6, // 14: schedule Tarde
        0.6, // 15: schedule Noite
        0.6, // 16: schedule Madrugada
        1.6, // 17: partyModeNorm (F02: solo/duo/grupo)
        1.5, // 18: reputationNorm (DP06)
        0.5, // 19: verifiedNorm
        1.0  // 20: playFrequencyNorm (F04)
    };

    public record KnnMatchResult(
        User candidate,
        int compatibility,
        double knnDistance,
        Map<String, Integer> breakdown,
        List<String> matchReasons,
        List<String> matchMismatches
    ) {}

    public int rankTierToScore(String tier) {
        if (tier == null || tier.isBlank()) return 15;
        int idx = RANK_ORDER.indexOf(tier.trim());
        if (idx >= 0) return 3 + idx;
        String lower = Normalizer.normalize(tier, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase();

        // CS2 Premier CS Rating (ex.: "15.000", "20.000+", "CS Rating 12.500", "10k")
        if (lower.contains("rating") || lower.contains("premier") || lower.matches(".*\\d[\\d.,]*k.*") || lower.matches("^\\d{4,6}\\+?$")) {
            String digits = lower.replaceAll("[^0-9]", "");
            if (!digits.isBlank()) {
                int val = Integer.parseInt(digits);
                if (lower.contains("k") && val < 100) val *= 1000;
                if (val >= 25000) return 27;
                if (val >= 20000) return 25;
                if (val >= 15000) return 21;
                if (val >= 10000) return 18;
                if (val >= 5000) return 14;
                return 9;
            }
        }

        // CS2 Patentes Competitivo e LoL completo
        if (lower.contains("radiante") || lower.contains("radiant") || lower.contains("global") || lower.contains("desafiante") || lower.contains("challenger")) return 27;
        if (lower.contains("grao-mestre") || lower.contains("grao mestre") || lower.contains("grandmaster")) return 25;
        if (lower.contains("imortal") || lower.contains("immortal") || lower.contains("supremo") || lower.contains("supreme")) return 24;
        if (lower.contains("aguia ii") || lower.contains("aguia i") || lower.contains("aguia") || lower.contains("eagle") || lower.contains("mestre") || lower.contains("master")) {
            if (!lower.contains("guardiao") && !lower.contains("ouro")) return 22;
        }
        if (lower.contains("ascendente") || lower.contains("ascendant")) return 21;
        if (lower.contains("diamante") || lower.contains("diamond") || lower.contains("xerife")) return 19;
        if (lower.contains("esmeralda") || lower.contains("emerald") || lower.contains("ak cruzada")) return 17;
        if (lower.contains("platina") || lower.contains("platinum") || lower.contains("ak") || lower.contains("guardiao")) return 15;
        if (lower.contains("ouro") || lower.contains("gold") || lower.contains("nova")) return 12;
        if (lower.contains("prata") || lower.contains("silver")) return 9;
        if (lower.contains("bronze")) return 6;
        if (lower.contains("ferro") || lower.contains("iron")) return 4;
        return 15;
    }

    public double[] extractFeatureVector(User u) {
        double[] objVec = encodeObjectiveVector(u.getObjective());

        double styleCalm = Boolean.TRUE.equals(u.getStyleCalm()) ? 1.0 : 0.0;
        double styleNoToxic = Boolean.TRUE.equals(u.getStyleNoToxic()) ? 1.0 : 0.0;
        double styleFocused = Boolean.TRUE.equals(u.getStyleFocused()) ? 1.0 : 0.0;

        double commDiscord = Boolean.TRUE.equals(u.getCommDiscord()) ? 1.0 : 0.0;
        double commMic = Boolean.TRUE.equals(u.getCommMic()) ? 1.0 : 0.0;

        double rankScore = u.getRankScore() != null ? u.getRankScore() : 15.0;
        double rankNorm = clamp((rankScore - 3.0) / 24.0, 0.0, 1.0);

        double kd = u.getKdRatio() != null && u.getKdRatio() > 0 ? u.getKdRatio() : 1.0;
        double wr = u.getWinRate() != null && u.getWinRate() > 0 ? u.getWinRate() : 50.0;
        double adr = u.getAdr() != null && u.getAdr() > 0 ? u.getAdr() : 135.0;

        double kdNorm = clamp(kd / 2.0, 0.0, 1.0);
        double wrNorm = clamp(wr / 100.0, 0.0, 1.0);
        double adrNorm = clamp(adr / 220.0, 0.0, 1.0);

        double[] schedVec = encodeScheduleVector(u.getSchedule());

        double partyNorm = switch (u.getPartyMode() != null ? u.getPartyMode().toLowerCase() : "grupo") {
            case "solo" -> 0.0;
            case "duo" -> 0.5;
            default -> 1.0;
        };

        double rep = u.getReputationScore() != null ? u.getReputationScore() : 5.0;
        double penalty = u.getPenaltyPoints() != null ? u.getPenaltyPoints() : 0.0;
        double repNorm = clamp((rep - penalty) / 5.0, 0.0, 1.0);

        double verifiedNorm = Boolean.TRUE.equals(u.getRiotVerified())
                ? 1.0
                : (u.getTrackerSource() != null && !u.getTrackerSource().toLowerCase().contains("declarado") ? 0.7 : 0.4);

        double freqNorm = encodeFrequency(u.getPlayFrequency());

        return new double[]{
            objVec[0], objVec[1], objVec[2], objVec[3],
            styleCalm, styleNoToxic, styleFocused,
            commDiscord, commMic,
            rankNorm, kdNorm, wrNorm, adrNorm,
            schedVec[0], schedVec[1], schedVec[2], schedVec[3],
            partyNorm,
            repNorm,
            verifiedNorm,
            freqNorm
        };
    }

    public KnnMatchResult evaluate(User viewer, User candidate) {
        if (viewer == null || candidate == null) {
            return new KnnMatchResult(candidate, 50, 0.5, Map.of(), List.of(), List.of());
        }

        double[] a = extractFeatureVector(viewer);
        double[] b = extractFeatureVector(candidate);

        double weightedSqSum = 0.0;
        double totalWeight = 0.0;
        for (int i = 0; i < WEIGHTS.length; i++) {
            double diff = a[i] - b[i];
            weightedSqSum += WEIGHTS[i] * diff * diff;
            totalWeight += WEIGHTS[i];
        }

        double distance = Math.sqrt(weightedSqSum / totalWeight);
        int baseCompatibility = (int) Math.round(clamp((1.0 - distance) * 100.0, 1.0, 99.0));

        boolean roleSynergy = isComplementaryRole(viewer.getRoleName(), candidate.getRoleName());
        int compatibility = (int) clamp(baseCompatibility + (roleSynergy ? 2 : 0), 1.0, 99.0);
        double roundedDist = Math.round(distance * 10000.0) / 10000.0;

        Map<String, Integer> breakdown = new LinkedHashMap<>();
        breakdown.put("objetivo", subScoreIndices(a, b, 0, 1, 2, 3));
        breakdown.put("convivencia", subScoreIndices(a, b, 4, 5, 6, 18));
        breakdown.put("comunicacao", subScoreIndices(a, b, 7, 8));
        breakdown.put("elo", subScoreIndices(a, b, 9, 10, 11, 12));
        breakdown.put("horario", subScoreIndices(a, b, 13, 14, 15, 16, 20));
        breakdown.put("modoJogo", subScoreIndices(a, b, 17));

        List<String> reasons = buildReasons(viewer, candidate, a, b, breakdown, roleSynergy);
        List<String> mismatches = buildMismatches(viewer, candidate, breakdown);

        return new KnnMatchResult(candidate, compatibility, roundedDist, breakdown, reasons, mismatches);
    }

    public int calculateCompatibility(User viewer, User candidate) {
        return evaluate(viewer, candidate).compatibility();
    }

    public List<KnnMatchResult> findKNearest(User viewer, List<User> pool, int k) {
        if (pool == null || pool.isEmpty() || k <= 0) {
            return List.of();
        }
        return pool.stream()
                .map(c -> evaluate(viewer, c))
                .sorted(Comparator
                        .comparingDouble(KnnMatchResult::knnDistance)
                        .thenComparing(Comparator.comparingInt(KnnMatchResult::compatibility).reversed()))
                .limit(k)
                .toList();
    }

    private int subScoreIndices(double[] a, double[] b, int... indices) {
        double sq = 0.0;
        double w = 0.0;
        for (int i : indices) {
            double d = a[i] - b[i];
            sq += WEIGHTS[i] * d * d;
            w += WEIGHTS[i];
        }
        double dist = Math.sqrt(sq / Math.max(0.0001, w));
        return (int) Math.round(clamp((1.0 - dist) * 100.0, 0.0, 100.0));
    }

    private List<String> buildReasons(
            User viewer,
            User candidate,
            double[] a,
            double[] b,
            Map<String, Integer> breakdown,
            boolean roleSynergy
    ) {
        List<String> reasons = new ArrayList<>();
        String vObj = normalize(viewer.getObjective());
        String cObj = normalize(candidate.getObjective());
        String candObjRaw = candidate.getObjective() != null ? candidate.getObjective() : "Objetivo alinhado";

        if (!vObj.isBlank() && vObj.equals(cObj)) {
            reasons.add("Mesmo objetivo: " + candObjRaw);
        } else if (breakdown.getOrDefault("objetivo", 0) >= 75) {
            reasons.add("Objetivos compatíveis: " + candObjRaw);
        }

        if (breakdown.getOrDefault("convivencia", 0) >= 80) {
            List<String> traits = new ArrayList<>();
            if (Boolean.TRUE.equals(viewer.getStyleCalm()) && Boolean.TRUE.equals(candidate.getStyleCalm())) {
                traits.add("Calmo");
            }
            if (Boolean.TRUE.equals(viewer.getStyleNoToxic()) && Boolean.TRUE.equals(candidate.getStyleNoToxic())) {
                traits.add("Sem Toxicidade");
            }
            if (Boolean.TRUE.equals(viewer.getStyleFocused()) && Boolean.TRUE.equals(candidate.getStyleFocused())) {
                traits.add("Focado");
            }
            String label = traits.isEmpty() ? "Mentalidade semelhante" : String.join(" • ", traits);
            reasons.add("Convivência alinhada (" + label + ")");
        }

        if (Boolean.TRUE.equals(viewer.getCommDiscord()) && Boolean.TRUE.equals(candidate.getCommDiscord())
                && Boolean.TRUE.equals(viewer.getCommMic()) && Boolean.TRUE.equals(candidate.getCommMic())) {
            reasons.add("Comunicação via Discord + Mic");
        } else if (Boolean.TRUE.equals(viewer.getCommDiscord()) && Boolean.TRUE.equals(candidate.getCommDiscord())) {
            reasons.add("Comunicação via Discord");
        }

        if (breakdown.getOrDefault("horario", 0) >= 75) {
            String sched = candidate.getSchedule() != null && !candidate.getSchedule().isBlank()
                    ? candidate.getSchedule()
                    : "Mesmo turno";
            reasons.add("Mesmo horário: " + sched);
        }

        int r1 = viewer.getRankScore() != null ? viewer.getRankScore() : 15;
        int r2 = candidate.getRankScore() != null ? candidate.getRankScore() : 15;
        if (Math.abs(r1 - r2) <= 3) {
            reasons.add("Elo próximo (" + viewer.getRankTier() + " ↔ " + candidate.getRankTier() + ")");
        }

        if (a[17] == b[17]) {
            reasons.add("Mesmo formato: " + labelPartyMode(candidate.getPartyMode()));
        }

        if (Math.abs(a[20] - b[20]) < 0.01) {
            reasons.add("Mesma frequência: " + (candidate.getPlayFrequency() != null ? candidate.getPlayFrequency() : "Alinhada"));
        }

        if (roleSynergy) {
            reasons.add("Sinergia de funções (" + safeRole(viewer.getRoleName()) + " + " + safeRole(candidate.getRoleName()) + ")");
        }

        if (Boolean.TRUE.equals(candidate.getRiotVerified())) {
            reasons.add("Riot ID verificado");
        }

        return reasons.size() > 4 ? List.copyOf(reasons.subList(0, 4)) : List.copyOf(reasons);
    }

    private List<String> buildMismatches(User viewer, User candidate, Map<String, Integer> breakdown) {
        List<String> mismatches = new ArrayList<>();
        if (breakdown.getOrDefault("objetivo", 100) < 60) {
            String vObj = viewer.getObjective() != null ? viewer.getObjective() : "Seu objetivo";
            String cObj = candidate.getObjective() != null ? candidate.getObjective() : "Outro";
            mismatches.add("Objetivos diferentes (" + vObj + " ↔ " + cObj + ")");
        }
        if (breakdown.getOrDefault("horario", 100) < 50) {
            String cSched = candidate.getSchedule() != null ? candidate.getSchedule() : "Outro turno";
            mismatches.add("Horários diferentes (" + cSched + ")");
        }
        int r1 = viewer.getRankScore() != null ? viewer.getRankScore() : 15;
        int r2 = candidate.getRankScore() != null ? candidate.getRankScore() : 15;
        if (Math.abs(r1 - r2) >= 7) {
            mismatches.add("Diferença de elo elevada");
        }
        if (breakdown.getOrDefault("convivencia", 100) < 55) {
            mismatches.add("Estilo de convivência distinto");
        }
        return mismatches.size() > 2 ? List.copyOf(mismatches.subList(0, 2)) : List.copyOf(mismatches);
    }

    private boolean isComplementaryRole(String roleA, String roleB) {
        String r1 = safeRole(roleA);
        String r2 = safeRole(roleB);
        if (r1.isBlank() || r2.isBlank()) return false;
        return "Flex".equalsIgnoreCase(r1)
                || "Flex".equalsIgnoreCase(r2)
                || !r1.equalsIgnoreCase(r2);
    }

    private String safeRole(String role) {
        return role == null || role.isBlank() ? "Flex" : role.trim();
    }

    private String labelPartyMode(String partyMode) {
        if (partyMode == null) return "Em Grupo";
        return switch (partyMode.toLowerCase()) {
            case "solo" -> "Sozinho";
            case "duo" -> "Em Dupla";
            default -> "Em Grupo";
        };
    }

    private double[] encodeObjectiveVector(String obj) {
        String lower = normalize(obj);
        if (lower.contains("scrim") || lower.contains("camp")) {
            return new double[]{0.95, 1.0, 0.15, 1.0};
        }
        if (lower.contains("evolu") || lower.contains("melhor")) {
            return new double[]{0.7, 1.0, 0.55, 0.4};
        }
        if (lower.contains("tryhard") || lower.contains("subir") || (lower.contains("elo") && !lower.contains("casual"))) {
            return new double[]{1.0, 0.9, 0.25, 0.6};
        }
        if (lower.contains("comp") && lower.contains("casual")) {
            return new double[]{0.5, 0.7, 0.85, 0.2};
        }
        if (lower.contains("divers") || lower.contains("press")) {
            return new double[]{0.1, 0.35, 1.0, 0.05};
        }
        return new double[]{0.6, 0.7, 0.6, 0.3};
    }

    private double[] encodeScheduleVector(String schedule) {
        String sched = normalize(schedule);
        if (sched.contains("flex") || sched.contains("semana")) {
            return new double[]{0.65, 0.65, 0.65, 0.5};
        }
        double sManha = sched.contains("manh") ? 1.0 : 0.0;
        double sTarde = sched.contains("tarde") ? 1.0 : 0.0;
        double sNoite = sched.contains("noite") ? 1.0 : 0.0;
        double sMadrugada = sched.contains("madrugada") ? 1.0 : 0.0;
        if (sManha + sTarde + sNoite + sMadrugada == 0.0) {
            sNoite = 1.0;
        }
        return new double[]{sManha, sTarde, sNoite, sMadrugada};
    }

    private String normalize(String text) {
        if (text == null) return "";
        return Normalizer.normalize(text, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase()
                .trim();
    }

    private double encodeFrequency(String freq) {
        String lower = normalize(freq);
        if (lower.contains("todo") || lower.contains("diario")) return 1.0;
        if (lower.contains("3") || lower.contains("semana")) return 0.7;
        if (lower.contains("fim") || lower.contains("fds")) return 0.4;
        if (lower.contains("espor")) return 0.15;
        return 0.7;
    }

    private double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}
