package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.MatchmakingEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MatchmakingEntryRepository extends JpaRepository<MatchmakingEntry, Long> {
    Optional<MatchmakingEntry> findFirstByUserIdAndStatusOrderByIdDesc(Long userId, String status);
    List<MatchmakingEntry> findByGameIgnoreCaseAndStatusAndUserIdNotOrderByEnteredAtAsc(String game, String status, Long userId);
    long countByStatus(String status);
    void deleteByUserIdAndStatus(Long userId, String status);
    void deleteByUserId(Long userId);
    void deleteByGroupOwnerId(Long ownerId);
}
