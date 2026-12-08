package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.PartnerReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PartnerReviewRepository extends JpaRepository<PartnerReview, Long> {
    List<PartnerReview> findByMatchIdAndReviewerId(Long matchId, Long reviewerId);
    List<PartnerReview> findTop20ByTargetUserIdOrderByIdDesc(Long targetUserId);
    boolean existsByMatchIdAndReviewerIdAndTargetUserId(Long matchId, Long reviewerId, Long targetUserId);
    void deleteByReviewerId(Long reviewerId);
    void deleteByTargetUserId(Long targetUserId);
    void deleteByMatchUserId(Long userId);
}
