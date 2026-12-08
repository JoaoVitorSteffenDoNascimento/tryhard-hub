package br.edu.ifsul.tryhardhub.controller;

import br.edu.ifsul.tryhardhub.model.BehaviorReport;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.BehaviorReportRepository;
import br.edu.ifsul.tryhardhub.repository.UserRepository;
import br.edu.ifsul.tryhardhub.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ModerationController {

    private final BehaviorReportRepository reportRepo;
    private final UserRepository userRepo;
    private final AuthService authService;

    public ModerationController(
            BehaviorReportRepository reportRepo,
            UserRepository userRepo,
            AuthService authService
    ) {
        this.reportRepo = reportRepo;
        this.userRepo = userRepo;
        this.authService = authService;
    }

    @GetMapping
    public Map<String, Object> listReports(HttpServletRequest request) {
        User requester = authService.requireUser(request);
        boolean isMod = Boolean.TRUE.equals(requester.getIsModerator());
        List<BehaviorReport> rows = isMod
                ? reportRepo.findAllByOrderByIdDesc()
                : reportRepo.findByReporterIdOrderByIdDesc(requester.getId());
        List<Map<String, Object>> reports = rows.stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("reporter_id", r.getReporter().getId());
            m.put("target_user_id", r.getTargetUser().getId());
            m.put("reporter_name", r.getReporter().getDisplayName());
            m.put("target_name", r.getTargetUser().getDisplayName());
            m.put("reason", r.getReason());
            m.put("description", r.getDescription());
            m.put("status", r.getStatus());
            m.put("assigned_moderator", r.getAssignedModerator());
            m.put("deadline_at", r.getDeadlineAt().toString());
            m.put("created_at", r.getCreatedAt().toString());
            m.put("resolved_at", r.getResolvedAt() != null ? r.getResolvedAt().toString() : null);
            return m;
        }).toList();
        return Map.of("reports", reports, "isModerator", isMod);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createReport(
            HttpServletRequest request,
            @RequestBody Map<String, Object> body
    ) {
        User reporter = authService.requireUser(request);
        Long targetUserId = body.get("targetUserId") instanceof Number n ? n.longValue() : null;
        String reason = body.get("reason") != null ? String.valueOf(body.get("reason")).trim() : "";
        String description = body.get("description") != null ? String.valueOf(body.get("description")).trim() : "";

        if (targetUserId == null || reason.isBlank() || description.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o motivo e a descrição da denúncia.");
        }
        User target = userRepo.findById(targetUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Jogador não encontrado."));

        Instant deadline = Instant.now().plus(48, ChronoUnit.HOURS);
        BehaviorReport r = new BehaviorReport();
        r.setReporter(reporter);
        r.setTargetUser(target);
        r.setReason(reason);
        r.setDescription(description);
        r.setStatus("PENDENTE");
        r.setAssignedModerator("Moderação Tryhard Hub");
        r.setDeadlineAt(deadline);
        r = reportRepo.save(r);

        return Map.of("id", r.getId(), "deadlineAt", deadline.toString());
    }

    @PatchMapping("/{id}")
    @Transactional
    public Map<String, Object> resolveReport(
            HttpServletRequest request,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        User moderator = authService.requireUser(request);
        if (!Boolean.TRUE.equals(moderator.getIsModerator())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Apenas moderadores autorizados podem julgar denúncias (DP07)."
            );
        }
        String status = body.get("status") != null ? String.valueOf(body.get("status")) : "";
        if (!"PROCEDENTE".equals(status) && !"ARQUIVADA".equals(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status deve ser PROCEDENTE ou ARQUIVADA.");
        }
        BehaviorReport report = reportRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Denúncia não encontrada."));

        Instant now = Instant.now();
        report.setStatus(status);
        report.setAssignedModerator(moderator.getDisplayName());
        report.setResolvedAt(now);
        reportRepo.save(report);

        // DP06 / F06: Apenas denúncias procedentes penalizam a reputação e podem restringir o usuário
        if ("PROCEDENTE".equals(status)) {
            User target = report.getTargetUser();
            double penalty = Math.round(((target.getPenaltyPoints() != null ? target.getPenaltyPoints() : 0.0) + 0.35) * 100.0) / 100.0;
            double rep = Math.max(1.0, Math.round(((target.getReputationScore() != null ? target.getReputationScore() : 4.8) - 0.35) * 100.0) / 100.0);
            target.setPenaltyPoints(penalty);
            target.setReputationScore(rep);

            int restrictHours = body.get("restrictHours") instanceof Number n ? n.intValue() : (penalty >= 1.0 ? 24 : 0);
            if (restrictHours > 0) {
                target.setRestrictedUntil(now.plus(restrictHours, ChronoUnit.HOURS));
            }
            userRepo.save(target);
        }

        return Map.of("ok", true, "status", status, "resolvedAt", now.toString());
    }
}
