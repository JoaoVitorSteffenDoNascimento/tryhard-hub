package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.PlatformFeedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface PlatformFeedbackRepository extends JpaRepository<PlatformFeedback, Long> {
    Optional<PlatformFeedback> findTopByUserIdOrderByIdDesc(Long userId);

    @Query("SELECT AVG(f.rating) FROM PlatformFeedback f")
    Double findAverageRating();

    void deleteByUserId(Long userId);
}
