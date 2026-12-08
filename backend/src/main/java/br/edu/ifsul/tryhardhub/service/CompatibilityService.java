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

    // Pesos das 15 dimensões do vetor KNN
    private static final double[] WEIGHTS = {
        3.0, // 0: rankNorm
        1.0, // 1: kdNorm
        0.8, // 2: winRateNorm
        0.8, // 3: adrNorm
        2.6, // 4: objectiveNorm
        0.5, // 5: schedule Manhã
        0.5, // 6: schedule Tarde
        0.5, // 7: schedule Noite
        0.5, // 8: schedule Madrugada
        1.4, // 9: partyModeNorm (F02: solo/duo/grupo)
        1.2, // 10: commDiscord
        1.3, // 11: commMic
        1.6, // 12: styleCalm
        1.8, // 13: styleNoToxic
        1.0, // 14: styleFocused
        1.5  // 15: reputationNorm (DP06)
    };

    public record KnnMatchResult(
        User candidate,
        int compatibility,
        double knnDistance,
        Map<String, Integer> breakdown
    ) {}

    public int rankTierToScore(String tier) {
        if (tier == null || tier.isBlank()) return 15;
        int idx = RANK_ORDER.indexOf(tier.trim());
        if (idx >= 0) return 3 + idx;
        String lower = Normalizer.normalize(tier, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase();
        if (lower.contains("radiante") || lower.contains("radiant")) return 27;
        if (lower.contains("imortal") || lower.contains("immortal")) return 25;
        if (lower.contains("ascendente") || lower.contains("ascendant")) return 21;
        if (lower.contains("diamante") || lower.contains("diamond")) return 19;
        if (lower.contains("platina") || lower.contains("platinum")) return 16;
        if (lower.contains("ouro") || lower.contains("gold")) return 13;
        if (lower.contains("prata") || lower.contains("silver")) return 10;
        if (lower.contains("bronze")) return 7;
        if (lower.contains("ferro") || lower.contains("iron")) return 4;
        return 15;
    }

    public double[] extractFeatureVector(User u) {
        double rankScore = u.getRankScore() != null ? u.getRankScore() : 15.0;
        double rankNorm = clamp((rankScore - 3.0) / 24.0, 0.0, 1.0);

        double kd = u.getKdRatio() != null && u.getKdRatio() > 0 ? u.getKdRatio() : 1.0;
        double wr = u.getWinRate() != null && u.getWinRate() > 0 ? u.getWinRate() : 50.0;
        double adr = u.getAdr() != null && u.getAdr() > 0 ? u.getAdr() : 135.0;

        double kdNorm = clamp(kd / 2.0, 0.0, 1.0);
        double wrNorm = clamp(wr / 100.0, 0.0, 1.0);
        double adrNorm = clamp(adr / 220.0, 0.0, 1.0);

        double objNorm = encodeObjective(u.getObjective());

        String sched = u.getSchedule() != null ? u.getSchedule().toLowerCase() : "";
        double sManha = sched.contains("manh") ? 1.0 : 0.0;
        double sTarde = sched.contains("tarde") ? 1.0 : 0.0;
        double sNoite = sched.contains("noite") ? 1.0 : 0.0;
        double sMadrugada = sched.contains("madrugada") ? 1.0 : 0.0;
        if (sManha + sTarde + sNoite + sMadrugada == 0.0) {
            sNoite = 1.0;
        }

        double partyNorm = switch (u.getPartyMode() != null ? u.getPartyMode().toLowerCase() : "grupo") {
            case "solo" -> 0.0;
            case "duo" -> 0.5;
            default -> 1.0;
        };

        double commDiscord = Boolean.TRUE.equals(u.getCommDiscord()) ? 1.0 : 0.0;
        double commMic = Boolean.TRUE.equals(u.getCommMic()) ? 1.0 : 0.0;
        double styleCalm = Boolean.TRUE.equals(u.getStyleCalm()) ? 1.0 : 0.0;
        double styleNoToxic = Boolean.TRUE.equals(u.getStyleNoToxic()) ? 1.0 : 0.0;
        double styleFocused = Boolean.TRUE.equals(u.getStyleFocused()) ? 1.0 : 0.0;

        double rep = u.getReputationScore() != null ? u.getReputationScore() : 5.0;
        double penalty = u.getPenaltyPoints() != null ? u.getPenaltyPoints() : 0.0;
        double repNorm = clamp((rep - penalty) / 5.0, 0.0, 1.0);

        return new double[]{
            rankNorm,
            kdNorm,
            wrNorm,
            adrNorm,
            objNorm,
            sManha,
            sTarde,
            sNoite,
            sMadrugada,
            partyNorm,
            commDiscord,
            commMic,
            styleCalm,
            styleNoToxic,
            styleFocused,
            repNorm
        };
    }

    public KnnMatchResult evaluate(User viewer, User candidate) {
        if (viewer == null || candidate == null) {
            return new KnnMatchResult(candidate, 50, 0.5, Map.of());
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
        int compatibility = (int) Math.round(clamp((1.0 - distance) * 100.0, 1.0, 99.0));
        double roundedDist = Math.round(distance * 10000.0) / 10000.0;

        Map<String, Integer> breakdown = new LinkedHashMap<>();
        breakdown.put("elo", subScore(a, b, 0, 0));
        breakdown.put("desempenho", subScore(a, b, 1, 3));
        breakdown.put("objetivo", subScore(a, b, 4, 4));
        breakdown.put("horario", subScore(a, b, 5, 8));
        breakdown.put("estilo", subScore(a, b, 9, 15));

        return new KnnMatchResult(candidate, compatibility, roundedDist, breakdown);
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

    private int subScore(double[] a, double[] b, int fromIdx, int toIdx) {
        double sq = 0.0;
        double w = 0.0;
        for (int i = fromIdx; i <= toIdx; i++) {
            double d = a[i] - b[i];
            sq += WEIGHTS[i] * d * d;
            w += WEIGHTS[i];
        }
        double dist = Math.sqrt(sq / Math.max(0.0001, w));
        return (int) Math.round(clamp((1.0 - dist) * 100.0, 0.0, 100.0));
    }

    private double encodeObjective(String obj) {
        if (obj == null) return 0.5;
        String lower = obj.toLowerCase();
        if (lower.contains("scrim") || lower.contains("camp")) return 1.0;
        if (lower.contains("tryhard") || lower.contains("elo")) return 0.85;
        if (lower.contains("casual") && lower.contains("comp")) return 0.45;
        return 0.1;
    }

    private double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}
