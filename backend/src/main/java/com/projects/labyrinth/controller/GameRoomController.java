package com.projects.labyrinth.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.projects.labyrinth.dto.AnswerResultDto;
import com.projects.labyrinth.dto.CreateGameRoomDto;
import com.projects.labyrinth.dto.GameRoomStateDto;
import com.projects.labyrinth.dto.JoinGameRoomDto;
import com.projects.labyrinth.dto.RoomSessionDto;
import com.projects.labyrinth.dto.SubmitAnswerDto;
import com.projects.labyrinth.service.GameRoomService;

import lombok.AllArgsConstructor;

@RestController
@RequestMapping("/api/rooms")
@AllArgsConstructor
public class GameRoomController {
    private static final String PLAYER_TOKEN_HEADER = "X-Player-Token";

    private final GameRoomService gameRoomService;
    private final SimpMessagingTemplate messagingTemplate;

    @PostMapping
    public ResponseEntity<RoomSessionDto> createRoom(@RequestBody CreateGameRoomDto createGameRoomDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(gameRoomService.createRoom(createGameRoomDto));
    }

    @PostMapping("/{roomCode}/join")
    public ResponseEntity<RoomSessionDto> joinRoom(
            @PathVariable String roomCode,
            @RequestBody JoinGameRoomDto joinGameRoomDto
    ) {
        RoomSessionDto session = gameRoomService.joinRoom(roomCode, joinGameRoomDto);
        GameRoomStateDto updatedState = gameRoomService.getRoomState(session.getRoomCode());
        messagingTemplate.convertAndSend("/topic/room/" + session.getRoomCode(), updatedState);
        return ResponseEntity.status(HttpStatus.OK).body(session);
    }

    @GetMapping("/{roomCode}")
    public ResponseEntity<GameRoomStateDto> getRoomState(@PathVariable String roomCode) {
        return ResponseEntity.status(HttpStatus.OK).body(gameRoomService.getRoomState(roomCode));
    }

    @PostMapping("/{roomCode}/start")
    public ResponseEntity<String> startGame(
            @PathVariable String roomCode,
            @RequestHeader(value = PLAYER_TOKEN_HEADER, required = false) String playerToken
    ) {
        gameRoomService.startGame(roomCode, playerToken);
        GameRoomStateDto updatedState = gameRoomService.getRoomState(roomCode);
        messagingTemplate.convertAndSend("/topic/room/" + updatedState.getRoomCode(), updatedState);
        return ResponseEntity.status(HttpStatus.OK).body("Match started.");
    }

    @PostMapping("/{roomCode}/submit")
    public ResponseEntity<AnswerResultDto> submitAnswer(
            @PathVariable String roomCode,
            @RequestHeader(value = PLAYER_TOKEN_HEADER, required = false) String playerToken,
            @RequestBody SubmitAnswerDto submitAnswerDto
    ) {
        AnswerResultDto result = gameRoomService.submitAnswer(roomCode, playerToken, submitAnswerDto);
        GameRoomStateDto updatedState = gameRoomService.getRoomState(roomCode);
        messagingTemplate.convertAndSend("/topic/room/" + updatedState.getRoomCode(), updatedState);
        return ResponseEntity.status(HttpStatus.OK).body(result);
    }

    @PostMapping("/{roomCode}/leave")
    public ResponseEntity<String> leaveRoom(
            @PathVariable String roomCode,
            @RequestHeader(value = PLAYER_TOKEN_HEADER, required = false) String playerToken
    ) {
        String normalizedCode = gameRoomService.leaveRoom(roomCode, playerToken);
        GameRoomStateDto updatedState = gameRoomService.getRoomState(normalizedCode);
        messagingTemplate.convertAndSend("/topic/room/" + normalizedCode, updatedState);
        return ResponseEntity.status(HttpStatus.OK).body("Left room.");
    }
}
