package br.edu.ifsul.tryhardhub.repository;

import br.edu.ifsul.tryhardhub.model.SessionToken;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SessionTokenRepository extends JpaRepository<SessionToken, String> {
    void deleteByUserId(Long userId);
}
