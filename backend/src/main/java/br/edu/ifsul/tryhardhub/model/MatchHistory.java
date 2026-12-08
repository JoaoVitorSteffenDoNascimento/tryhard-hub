package br.edu.ifsul.tryhardhub.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "matches")
public class MatchHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 30)
    private String game = "VALORANT";

    @Column(nullable = false, length = 20)
    private String result;

    @Column(nullable = false, length = 24)
    private String score;

    @Column(nullable = false, length = 40)
    private String agent;

    @Column(name = "rr_delta", nullable = false)
    private Integer rrDelta = 0;

    @Column(name = "played_at", nullable = false)
    private Instant playedAt = Instant.now();

    @Column(name = "teammates_json", nullable = false, columnDefinition = "TEXT")
    private String teammatesJson = "[]";

    @Column(length = 20)
    private String status = "ENCERRADA";

    @Column(name = "ended_at")
    private Instant endedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getGame() { return game; }
    public void setGame(String game) { this.game = game; }
    public String getResult() { return result; }
    public void setResult(String result) { this.result = result; }
    public String getScore() { return score; }
    public void setScore(String score) { this.score = score; }
    public String getAgent() { return agent; }
    public void setAgent(String agent) { this.agent = agent; }
    public Integer getRrDelta() { return rrDelta; }
    public void setRrDelta(Integer rrDelta) { this.rrDelta = rrDelta; }
    public Instant getPlayedAt() { return playedAt; }
    public void setPlayedAt(Instant playedAt) { this.playedAt = playedAt; }
    public String getTeammatesJson() { return teammatesJson; }
    public void setTeammatesJson(String teammatesJson) { this.teammatesJson = teammatesJson; }
    public String getStatus() { return status != null ? status : "ENCERRADA"; }
    public void setStatus(String status) { this.status = status; }
    public Instant getEndedAt() { return endedAt; }
    public void setEndedAt(Instant endedAt) { this.endedAt = endedAt; }
}
