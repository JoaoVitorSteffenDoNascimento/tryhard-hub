package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.BehaviorReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BehaviorReportRepository extends JpaRepository<BehaviorReport, Long> {
    List<BehaviorReport> findAllByOrderByIdDesc();
    List<BehaviorReport> findByReporterIdOrderByIdDesc(Long reporterId);
    void deleteByReporterId(Long reporterId);
    void deleteByTargetUserId(Long targetUserId);
}
