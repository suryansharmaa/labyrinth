package com.projects.labyrinth.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(
    name = "players",
    uniqueConstraints = @UniqueConstraint(columnNames = {"gameRoomId", "userName"})
)
public class Player {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 24)
    private String userName;

    @Column(nullable = false)
    private Integer score = 0;

    @Column(nullable = false, unique = true, length = 64)
    private String playerToken;

    @Column(nullable = false)
    private boolean host = false;

    @ManyToOne
    @JoinColumn(name = "gameRoomId", nullable = false)
    private GameRoom gameRoom;
}
