package br.edu.ifsul.tryhardhub.controller;

import br.edu.ifsul.tryhardhub.model.AvailabilityNotification;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.AvailabilityNotificationRepository;
import br.edu.ifsul.tryhardhub.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final AvailabilityNotificationRepository notifRepo;
    private final AuthService authService;

    public NotificationController(
            AvailabilityNotificationRepository notifRepo,
            AuthService authService
    ) {
        this.notifRepo = notifRepo;
        this.authService = authService;
    }

    @GetMapping
    public Map<String, Object> listNotifications(HttpServletRequest request) {
        User u = authService.requireUser(request);
        List<Map<String, Object>> list = notifRepo.findTop10ByUserIdOrderByIdDesc(u.getId())
                .stream()
                .map(n -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", n.getId());
                    m.put("type", n.getType());
                    m.put("message", n.getMessage());
                    m.put("relatedUserId", n.getRelatedUserId());
                    m.put("isRead", Boolean.TRUE.equals(n.getIsRead()));
                    m.put("createdAt", n.getCreatedAt().toString());
                    return m;
                })
                .toList();
        return Map.of("notifications", list);
    }

    @PostMapping("/read-all")
    @Transactional
    public Map<String, Object> markAllRead(HttpServletRequest request) {
        User u = authService.requireUser(request);
        List<AvailabilityNotification> unread = notifRepo.findByUserIdAndIsReadFalse(u.getId());
        for (AvailabilityNotification n : unread) {
            n.setIsRead(true);
        }
        notifRepo.saveAll(unread);
        return Map.of("ok", true);
    }
}
