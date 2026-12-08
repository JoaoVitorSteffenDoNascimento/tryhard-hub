package br.edu.ifsul.tryhardhub.controller;

import br.edu.ifsul.tryhardhub.model.MatchHistory;
import br.edu.ifsul.tryhardhub.model.PartnerReview;
import br.edu.ifsul.tryhardhub.model.PlatformFeedback;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.MatchHistoryRepository;
import br.edu.ifsul.tryhardhub.repository.PartnerReviewRepository;
import br.edu.ifsul.tryhardhub.repository.PlatformFeedbackRepository;
import br.edu.ifsul.tryhardhub.repository.UserRepository;
import br.edu.ifsul.tryhardhub.service.AuthService;
import br.edu.ifsul.tryhardhub.service.UserMapper;
import com.fasterxml.jackson.core.type.TypeReference;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api")
public class MatchReviewController {

    private final MatchHistoryRepository matchRepo;
    private final PartnerReviewRepository reviewRepo;
    private final UserRepository userRepo;
    private final PlatformFeedbackRepository feedbackRepo;
    private final AuthService authService;
    private final UserMapper userMapper;

    public MatchReviewController(
            MatchHistoryRepository matchRepo,
            PartnerReviewRepository reviewRepo,
            UserRepository userRepo,
            PlatformFeedbackRepository feedbackRepo,
            AuthService authService,
            UserMapper userMapper
    ) {
        this.matchRepo = matchRepo;
        this.reviewRepo = reviewRepo;
        this.userRepo = userRepo;
        this.feedbackRepo = feedbackRepo;
        this.authService = authService;
        this.userMapper = userMapper;
    }

    @GetMapping("/matches")
    public Map<String, Object> listMatches(HttpServletRequest request) {
        User u = authService.requireUser(request);
        List<MatchHistory> rows = matchRepo.findTop12ByUserIdOrderByIdDesc(u.getId());

        List<Map<String, Object>> matches = new ArrayList<>();
        for (MatchHistory m : rows) {
            List<Long> reviewedIds = reviewRepo.findByMatchIdAndReviewerId(m.getId(), u.getId())
                    .stream()
                    .map(r -> r.getTargetUser().getId())
                    .toList();

            Map<String, Object> dto = new LinkedHashMap<>();
            dto.put("id", m.getId());
            dto.put("game", m.getGame());
            dto.put("result", m.getResult());
            dto.put("score", m.getScore());
            dto.put("agent", m.getAgent());
            dto.put("rrDelta", m.getRrDelta());
            dto.put("playedAt", m.getPlayedAt().toString());
            dto.put("status", m.getStatus());
            dto.put("endedAt", m.getEndedAt() != null ? m.getEndedAt().toString() : null);
            dto.put("teammates", userMapper.readList(m.getTeammatesJson(), new TypeReference<List<Map<String, Object>>>() {}));
            dto.put("reviewedUserIds", reviewedIds);
            matches.add(dto);
        }

        return Map.of("matches", matches);
    }

    @PostMapping("/matches")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createMatch(
            HttpServletRequest request,
            @RequestBody Map<String, Object> body
    ) {
        User u = authService.requireUser(request);
        String status = body.get("status") != null ? String.valueOf(body.get("status")).toUpperCase() : "ENCERRADA";
        if (!"EM_ANDAMENTO".equals(status)) {
            status = "ENCERRADA";
        }
        MatchHistory m = new MatchHistory();
        m.setUser(u);
        m.setGame(body.get("game") != null ? String.valueOf(body.get("game")).toUpperCase() : u.getGame());
        m.setResult(body.get("result") != null ? String.valueOf(body.get("result")) : "VITÓRIA");
        m.setScore(body.get("score") != null ? String.valueOf(body.get("score")) : "13 - 9");
        m.setAgent(body.get("agent") != null ? String.valueOf(body.get("agent")) : u.getAvatarAgent());
        m.setRrDelta(body.get("rrDelta") instanceof Number n ? n.intValue() : 17);
        m.setStatus(status);
        if ("ENCERRADA".equals(status)) {
            m.setEndedAt(Instant.now());
        }
        m.setTeammatesJson(userMapper.toJson(body.getOrDefault("teammates", List.of())));
        m = matchRepo.save(m);
        return Map.of("id", m.getId(), "status", m.getStatus());
    }

    @PatchMapping("/matches/{id}/finish")
    @Transactional
    public Map<String, Object> finishMatch(
            HttpServletRequest request,
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        User u = authService.requireUser(request);
        MatchHistory m = matchRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Partida não encontrada."));
        if (!m.getUser().getId().equals(u.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas quem registrou a partida pode encerrá-la.");
        }
        if (body != null) {
            if (body.get("result") instanceof String s && !s.isBlank()) m.setResult(s);
            if (body.get("score") instanceof String s && !s.isBlank()) m.setScore(s);
            if (body.get("rrDelta") instanceof Number n) m.setRrDelta(n.intValue());
        }
        m.setStatus("ENCERRADA");
        m.setEndedAt(Instant.now());
        m = matchRepo.save(m);
        return Map.of("ok", true, "status", m.getStatus(), "endedAt", m.getEndedAt().toString());
    }

    @GetMapping("/users/{id}/reviews")
    public Map<String, Object> listUserReviews(HttpServletRequest request, @PathVariable Long id) {
        authService.requireUser(request);
        List<Map<String, Object>> list = reviewRepo.findTop20ByTargetUserIdOrderByIdDesc(id)
                .stream()
                .map(r -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", r.getId());
                    item.put("rating", r.getRating());
                    item.put("tags", userMapper.readList(r.getTagsJson(), new TypeReference<List<String>>() {}));
                    item.put("comment", r.getComment() != null ? r.getComment() : "");
                    item.put("reviewerName", r.getReviewer().getDisplayName());
                    item.put("game", r.getMatch().getGame());
                    item.put("createdAt", r.getCreatedAt().toString());
                    return item;
                })
                .toList();
        return Map.of("reviews", list);
    }

    @GetMapping("/feedback/summary")
    public Map<String, Object> feedbackSummary(HttpServletRequest request) {
        User u = authService.requireUser(request);
        Double avgRaw = feedbackRepo.findAverageRating();
        long count = feedbackRepo.count();
        double avg = avgRaw != null ? Math.round(avgRaw * 100.0) / 100.0 : 0.0;
        Optional<PlatformFeedback> mine = feedbackRepo.findTopByUserIdOrderByIdDesc(u.getId());
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("averageRating", avg);
        resp.put("totalCount", count);
        resp.put("goal", 2.9);
        resp.put("baseline", 2.86);
        resp.put("goalMet", count > 0 && avg > 2.9);
        resp.put("userRating", mine.map(PlatformFeedback::getRating).orElse(null));
        resp.put("userComment", mine.map(PlatformFeedback::getComment).orElse(""));
        return resp;
    }

    @PostMapping("/feedback")
    @Transactional
    public Map<String, Object> submitFeedback(
            HttpServletRequest request,
            @RequestBody Map<String, Object> body
    ) {
        User u = authService.requireUser(request);
        Integer rating = body.get("rating") instanceof Number n ? n.intValue() : null;
        if (rating == null || rating < 1 || rating > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe uma nota de 1 a 5 estrelas.");
        }
        String comment = body.get("comment") != null ? String.valueOf(body.get("comment")).trim() : "";

        PlatformFeedback fb = feedbackRepo.findTopByUserIdOrderByIdDesc(u.getId())
                .orElseGet(PlatformFeedback::new);
        fb.setUser(u);
        fb.setRating(rating);
        fb.setComment(comment);
        fb.setCreatedAt(Instant.now());
        feedbackRepo.save(fb);

        return feedbackSummary(request);
    }

    @PostMapping("/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createReview(
            HttpServletRequest request,
            @RequestBody Map<String, Object> body
    ) {
        User reviewer = authService.requireUser(request);
        Long matchId = body.get("matchId") instanceof Number n ? n.longValue() : null;
        Long targetUserId = body.get("targetUserId") instanceof Number n ? n.longValue() : null;
        Integer rating = body.get("rating") instanceof Number n ? n.intValue() : null;

        if (matchId == null || targetUserId == null || rating == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dados da avaliação incompletos.");
        }

        MatchHistory match = matchRepo.findById(matchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Partida não encontrada."));
        User target = userRepo.findById(targetUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Parceiro não encontrado."));

        if (reviewRepo.existsByMatchIdAndReviewerIdAndTargetUserId(matchId, reviewer.getId(), targetUserId)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Você já avaliou este parceiro nesta partida (limite: 1 avaliação por partida conforme F05)."
            );
        }

        @SuppressWarnings("unchecked")
        List<String> tags = body.get("tags") instanceof List<?> list
                ? list.stream().map(String::valueOf).toList()
                : List.of();
        String comment = body.get("comment") != null ? String.valueOf(body.get("comment")) : "";

        PartnerReview review = new PartnerReview();
        review.setMatch(match);
        review.setReviewer(reviewer);
        review.setTargetUser(target);
        review.setRating(rating);
        review.setTagsJson(userMapper.toJson(tags));
        review.setComment(comment);
        reviewRepo.save(review);

        // Média ponderada (DP06)
        int oldCount = target.getReviewCount() != null ? target.getReviewCount() : 1;
        double oldTotal = (target.getReputationScore() != null ? target.getReputationScore() : 4.8) * oldCount;
        int newCount = oldCount + 1;
        double penalty = target.getPenaltyPoints() != null ? target.getPenaltyPoints() : 0.0;
        double weighted = Math.max(1.0, Math.min(5.0, Math.round(((oldTotal + rating) / newCount - penalty) * 100.0) / 100.0));

        List<String> existingTags = userMapper.readList(target.getReputationTagsJson(), new TypeReference<List<String>>() {});
        LinkedHashSet<String> merged = new LinkedHashSet<>(existingTags);
        merged.addAll(tags);
        List<String> finalTags = merged.stream().limit(4).toList();

        target.setReputationScore(weighted);
        target.setReviewCount(newCount);
        target.setReputationTagsJson(userMapper.toJson(finalTags));
        userRepo.save(target);

        return Map.of("reputationScore", weighted, "reviewCount", newCount);
    }
}
