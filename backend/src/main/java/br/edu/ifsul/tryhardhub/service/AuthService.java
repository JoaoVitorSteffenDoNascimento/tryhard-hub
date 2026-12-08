package br.edu.ifsul.tryhardhub.service;

import br.edu.ifsul.tryhardhub.model.SessionToken;
import br.edu.ifsul.tryhardhub.model.User;
import br.edu.ifsul.tryhardhub.repository.SessionTokenRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;

@Service
public class AuthService {

    private final SessionTokenRepository sessionRepo;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final SecureRandom random = new SecureRandom();

    public AuthService(SessionTokenRepository sessionRepo) {
        this.sessionRepo = sessionRepo;
    }

    public String hashPassword(String rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }

    public boolean verifyPassword(String rawPassword, String encodedHash) {
        return rawPassword != null && encodedHash != null && passwordEncoder.matches(rawPassword, encodedHash);
    }

    public String createSession(User user) {
        byte[] bytes = new byte[24];
        random.nextBytes(bytes);
        String token = HexFormat.of().formatHex(bytes);
        sessionRepo.save(new SessionToken(token, user));
        return token;
    }

    public void deleteSession(String token) {
        if (token != null && !token.isBlank()) {
            sessionRepo.deleteById(token);
        }
    }

    public String extractBearerToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            return header.substring(7).trim();
        }
        return null;
    }

    public User requireUser(HttpServletRequest request) {
        String token = extractBearerToken(request);
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão inválida ou expirada. Faça login novamente.");
        }
        SessionToken st = sessionRepo.findById(token)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão inválida ou expirada. Faça login novamente."));
        if (st.getExpiresAt() != null && st.getExpiresAt().isBefore(Instant.now())) {
            sessionRepo.deleteById(token);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão expirada por segurança (7 dias). Faça login novamente.");
        }
        return st.getUser();
    }
}
