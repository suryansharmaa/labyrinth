package com.projects.labyrinth.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.projects.labyrinth.entity.Player;

@Repository
public interface PlayerRepository extends JpaRepository<Player, Long> {
    List<Player> findByGameRoomIdOrderByScoreDesc(Long gameRoomId);

    List<Player> findByGameRoomIdOrderByIdAsc(Long gameRoomId);

    Optional<Player> findByGameRoomIdAndUserName(Long gameRoomId, String username);

    Optional<Player> findByGameRoomIdAndPlayerToken(Long gameRoomId, String playerToken);

    boolean existsByGameRoomIdAndUserNameIgnoreCase(Long gameRoomId, String userName);

    long countByGameRoomId(Long gameRoomId);
}
