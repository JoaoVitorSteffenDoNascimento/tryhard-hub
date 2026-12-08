package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.GroupMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GroupMemberRepository extends JpaRepository<GroupMember, Long> {
    List<GroupMember> findByGroupIdOrderBySlotIndexAsc(Long groupId);
    List<GroupMember> findByUserId(Long userId);
    Optional<GroupMember> findByGroupIdAndUserId(Long groupId, Long userId);
    void deleteByGroupIdAndUserId(Long groupId, Long userId);
    void deleteByGroupIdAndSlotIndexGreaterThan(Long groupId, Integer slotIndex);
    void deleteByUserId(Long userId);
    void deleteByGroupOwnerId(Long ownerId);
}
