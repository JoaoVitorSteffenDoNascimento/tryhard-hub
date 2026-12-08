package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    @Query("""
        SELECT u FROM User u
        WHERE u.id <> :viewerId
          AND (UPPER(u.game) = UPPER(:game)
               OR UPPER(COALESCE(u.gamesJson, '')) LIKE CONCAT('%', UPPER(:game), '%'))
          AND COALESCE(u.rankScore, 15) BETWEEN :minRank AND :maxRank
          AND (:discord = false OR u.commDiscord = true)
          AND (:mic = false OR u.commMic = true)
          AND (:calm = false OR u.styleCalm = true)
          AND (:noToxic = false OR u.styleNoToxic = true)
          AND (:focused = false OR u.styleFocused = true)
          AND (:partyMode = '' OR LOWER(COALESCE(u.partyMode, 'grupo')) = LOWER(:partyMode))
          AND (:playFrequency = '' OR LOWER(COALESCE(u.playFrequency, '')) = LOWER(:playFrequency))
    """)
    List<User> searchFilteredCandidates(
        @Param("viewerId") Long viewerId,
        @Param("game") String game,
        @Param("minRank") int minRank,
        @Param("maxRank") int maxRank,
        @Param("discord") boolean discord,
        @Param("mic") boolean mic,
        @Param("calm") boolean calm,
        @Param("noToxic") boolean noToxic,
        @Param("focused") boolean focused,
        @Param("partyMode") String partyMode,
        @Param("playFrequency") String playFrequency
    );
}
