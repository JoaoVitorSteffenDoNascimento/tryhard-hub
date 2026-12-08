package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.MatchHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MatchHistoryRepository extends JpaRepository<MatchHistory, Long> {
    List<MatchHistory> findTop12ByUserIdOrderByIdDesc(Long userId);
    void deleteByUserId(Long userId);
}
