package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.AvailabilityNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AvailabilityNotificationRepository extends JpaRepository<AvailabilityNotification, Long> {
    List<AvailabilityNotification> findTop10ByUserIdOrderByIdDesc(Long userId);
    List<AvailabilityNotification> findByUserIdAndIsReadFalse(Long userId);
    void deleteByUserId(Long userId);
    void deleteByRelatedUserId(Long relatedUserId);
}
