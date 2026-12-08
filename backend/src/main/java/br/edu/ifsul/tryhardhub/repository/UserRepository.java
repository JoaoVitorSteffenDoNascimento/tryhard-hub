package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByDiscordId(String discordId);
    Optional<User> findByRiotIdIgnoreCase(String riotId);
    Optional<User> findByRiotPuuid(String riotPuuid);
    boolean existsByEmailIgnoreCase(String email);
    long countByAvailabilityStatusTrue();
    List<User> findByIdNotAndGameIgnoreCase(Long id, String game);
    List<User> findByIdNotAndGameIgnoreCaseAndAvailabilityStatusTrue(Long id, String game);
}
