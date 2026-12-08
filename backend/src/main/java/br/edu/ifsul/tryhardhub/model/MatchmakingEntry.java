package br.edu.ifsul.tryhardhub.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "matchmaking_queue")
public class MatchmakingEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private FixedGroup group;

    @Column(nullable = false, length = 30)
    private String game = "VALORANT";

    @Column(nullable = false, length = 20)
    private String status = "SEARCHING";

    @Column(name = "min_compatibility", nullable = false)
    private Integer minCompatibility = 75;

    @Column(name = "entered_at", nullable = false)
    private Instant enteredAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public FixedGroup getGroup() { return group; }
    public void setGroup(FixedGroup group) { this.group = group; }
    public String getGame() { return game; }
    public void setGame(String game) { this.game = game; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Integer getMinCompatibility() { return minCompatibility; }
    public void setMinCompatibility(Integer minCompatibility) { this.minCompatibility = minCompatibility; }
    public Instant getEnteredAt() { return enteredAt; }
    public void setEnteredAt(Instant enteredAt) { this.enteredAt = enteredAt; }
}
