package com.projects.labyrinth.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.projects.labyrinth.entity.GameRoom;

import jakarta.persistence.LockModeType;

@Repository
public interface GameRoomRepository extends JpaRepository<GameRoom, Long> {
    Optional<GameRoom> findByRoomCode(String roomCode);

    boolean existsByRoomCode(String roomCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT g FROM GameRoom g WHERE g.roomCode = :roomCode")
    Optional<GameRoom> findByRoomCodeForUpdate(@Param("roomCode") String roomCode);
}
