package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.FixedGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface FixedGroupRepository extends JpaRepository<FixedGroup, Long> {
    List<FixedGroup> findByOwnerIdOrderByIsActiveDescIdAsc(Long ownerId);
    Optional<FixedGroup> findByIdAndOwnerId(Long id, Long ownerId);
    List<FixedGroup> findByVoiceChannelIdIsNotNullAndVoiceExpiresAtBefore(Instant now);
    void deleteByOwnerId(Long ownerId);
}
