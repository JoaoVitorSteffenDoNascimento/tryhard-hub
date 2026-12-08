package br.edu.ifsul.tryhardhub.model;

import jakarta.persistence.*;

@Entity
@Table(
    name = "group_members",
    uniqueConstraints = {
        @UniqueConstraint(columnNames = {"group_id", "user_id"}),
        @UniqueConstraint(columnNames = {"group_id", "slot_index"})
    }
)
public class GroupMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private FixedGroup group;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "slot_index", nullable = false)
    private Integer slotIndex;

    @Column(name = "role_label", nullable = false, length = 40)
    private String roleLabel = "FLEX";

    @Column(nullable = false, length = 20)
    private String status = "accepted";

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public FixedGroup getGroup() { return group; }
    public void setGroup(FixedGroup group) { this.group = group; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Integer getSlotIndex() { return slotIndex; }
    public void setSlotIndex(Integer slotIndex) { this.slotIndex = slotIndex; }
    public String getRoleLabel() { return roleLabel; }
    public void setRoleLabel(String roleLabel) { this.roleLabel = roleLabel; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
