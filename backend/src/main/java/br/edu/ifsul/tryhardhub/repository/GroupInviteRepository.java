package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.GroupInvite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GroupInviteRepository extends JpaRepository<GroupInvite, Long> {
    List<GroupInvite> findByInviteeIdAndStatusOrderByIdDesc(Long inviteeId, String status);
    List<GroupInvite> findByGroupIdAndStatusOrderByIdDesc(Long groupId, String status);
    Optional<GroupInvite> findByGroupIdAndInviteeIdAndStatus(Long groupId, Long inviteeId, String status);
    void deleteByInviterId(Long inviterId);
    void deleteByInviteeId(Long inviteeId);
    void deleteByGroupOwnerId(Long ownerId);
}
