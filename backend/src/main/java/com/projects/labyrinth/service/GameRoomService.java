package com.projects.labyrinth.service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.projects.labyrinth.dto.AnswerResultDto;
import com.projects.labyrinth.dto.CreateGameRoomDto;
import com.projects.labyrinth.dto.GameRoomStateDto;
import com.projects.labyrinth.dto.JoinGameRoomDto;
import com.projects.labyrinth.dto.PlayerDto;
import com.projects.labyrinth.dto.RoomSessionDto;
import com.projects.labyrinth.dto.SubmitAnswerDto;
import com.projects.labyrinth.entity.GameRoom;
import com.projects.labyrinth.entity.Player;
import com.projects.labyrinth.entity.Riddle;
import com.projects.labyrinth.exception.ApiException;
import com.projects.labyrinth.repository.GameRoomRepository;
import com.projects.labyrinth.repository.PlayerRepository;
import com.projects.labyrinth.repository.RiddleRepository;

import lombok.AllArgsConstructor;

@Service
@AllArgsConstructor
public class GameRoomService {
    private static final Logger log = LoggerFactory.getLogger(GameRoomService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int ROOM_CODE_LENGTH = 6;
    private static final int MAX_PLAYERS_PER_ROOM = 20;
    private static final int MAX_USERNAME_LENGTH = 18;
    private static final int MAX_ANSWER_LENGTH = 64;

    private final GameRoomRepository gameRoomRepository;
    private final PlayerRepository playerRepository;
    private final RiddleRepository riddleRepository;

    @Transactional
    public RoomSessionDto createRoom(CreateGameRoomDto createGameRoomDto) {
        if (createGameRoomDto == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a nickname to create a room.");
        }
        String cleanHostName = sanitizeUserName(createGameRoomDto.getHostUserName());
        String roomCode = generateUniqueRoomCode();

        GameRoom room = new GameRoom();
        room.setRoomCode(roomCode);
        room.setStatus("WAITING");
        gameRoomRepository.save(room);

        String token = generatePlayerToken();
        Player host = new Player();
        host.setUserName(cleanHostName);
        host.setScore(0);
        host.setPlayerToken(token);
        host.setHost(true);
        host.setGameRoom(room);
        playerRepository.save(host);

        return new RoomSessionDto(roomCode, cleanHostName, token, true);
    }

    @Transactional
    public RoomSessionDto joinRoom(String roomCode, JoinGameRoomDto joinGameRoomDto) {
        if (joinGameRoomDto == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a nickname to join.");
        }
        String normalizedCode = normalizeRoomCode(roomCode);
        String cleanUserName = sanitizeUserName(joinGameRoomDto.getUserName());

        GameRoom room = gameRoomRepository.findByRoomCodeForUpdate(normalizedCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Room not found. Double-check the code."));

        if (!"WAITING".equals(room.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "This match has already started.");
        }

        if (playerRepository.countByGameRoomId(room.getId()) >= MAX_PLAYERS_PER_ROOM) {
            throw new ApiException(HttpStatus.CONFLICT, "This room is full.");
        }

        if (playerRepository.existsByGameRoomIdAndUserNameIgnoreCase(room.getId(), cleanUserName)) {
            throw new ApiException(HttpStatus.CONFLICT, "That nickname is already taken in this room.");
        }

        String token = generatePlayerToken();
        Player player = new Player();
        player.setUserName(cleanUserName);
        player.setScore(0);
        player.setPlayerToken(token);
        player.setHost(false);
        player.setGameRoom(room);
        playerRepository.save(player);

        return new RoomSessionDto(normalizedCode, cleanUserName, token, false);
    }

    @Transactional(readOnly = true)
    public GameRoomStateDto getRoomState(String roomCode) {
        String normalizedCode = normalizeRoomCode(roomCode);
        GameRoom room = gameRoomRepository.findByRoomCode(normalizedCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Room not found."));

        List<Player> players = playerRepository.findByGameRoomIdOrderByScoreDesc(room.getId());

        GameRoomStateDto gameRoomStateDto = new GameRoomStateDto();
        gameRoomStateDto.setRoomCode(room.getRoomCode());
        gameRoomStateDto.setStatus(room.getStatus());

        if (room.getCurrRiddle() != null) {
            gameRoomStateDto.setCurrQuestion(room.getCurrRiddle().getQuestion());
        }

        List<PlayerDto> leaderBoard = players.stream().map(player -> {
            PlayerDto playerDto = new PlayerDto();
            playerDto.setId(player.getId());
            playerDto.setUserName(player.getUserName());
            playerDto.setScore(player.getScore());
            playerDto.setHost(player.isHost());
            return playerDto;
        }).toList();

        gameRoomStateDto.setLeaderBoard(leaderBoard);
        return gameRoomStateDto;
    }

    @Transactional
    public void startGame(String roomCode, String playerToken) {
        String normalizedCode = normalizeRoomCode(roomCode);
        GameRoom room = gameRoomRepository.findByRoomCodeForUpdate(normalizedCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Room not found."));

        Player caller = authenticatePlayer(room.getId(), playerToken);
        if (!caller.isHost()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the room host can start the match.");
        }

        if (!"WAITING".equals(room.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "Match has already started.");
        }

        List<Riddle> riddles = riddleRepository.findAll();
        if (riddles.isEmpty()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "No questions are available right now.");
        }

        Riddle startRiddle = riddles.get(SECURE_RANDOM.nextInt(riddles.size()));
        room.setStatus("IN_PROGRESS");
        room.setStartedAt(Instant.now());
        room.setCurrRiddle(startRiddle);
        gameRoomRepository.save(room);
    }

    @Transactional
    public AnswerResultDto submitAnswer(String roomCode, String playerToken, SubmitAnswerDto submitAnswerDto) {
        if (submitAnswerDto == null || submitAnswerDto.getAnswer() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter an answer.");
        }

        String cleanedAnswer = submitAnswerDto.getAnswer().trim();
        if (cleanedAnswer.isEmpty() || cleanedAnswer.length() > MAX_ANSWER_LENGTH) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Answer must be between 1 and 64 characters.");
        }

        String normalizedCode = normalizeRoomCode(roomCode);

        // Pessimistic write lock prevents simultaneous correct answers from double-scoring
        GameRoom room = gameRoomRepository.findByRoomCodeForUpdate(normalizedCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Room not found."));

        if (!"IN_PROGRESS".equals(room.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "This match is not currently active.");
        }

        Player player = authenticatePlayer(room.getId(), playerToken);

        Riddle currRiddle = room.getCurrRiddle();
        if (currRiddle == null || currRiddle.getAnswer() == null) {
            throw new ApiException(HttpStatus.CONFLICT, "No active question right now.");
        }

        boolean correct = currRiddle.getAnswer().trim().equalsIgnoreCase(cleanedAnswer);

        AnswerResultDto result = new AnswerResultDto();
        result.setCorrect(correct);

        if (correct) {
            player.setScore(player.getScore() + 10);
            playerRepository.save(player);

            room.getAskedRiddleIds().add(currRiddle.getId());
            List<Riddle> availableRiddles = riddleRepository.findAll().stream()
                    .filter(r -> !room.getAskedRiddleIds().contains(r.getId()))
                    .toList();

            log.debug("Room {} solved question; {} remaining", normalizedCode, availableRiddles.size());

            if (availableRiddles.isEmpty()) {
                room.setStatus("FINISHED");
                room.setCurrRiddle(null);
                gameRoomRepository.save(room);
                result.setMessage("Correct! Match complete!");
            } else {
                Riddle nextRiddle = availableRiddles.get(SECURE_RANDOM.nextInt(availableRiddles.size()));
                room.setCurrRiddle(nextRiddle);
                gameRoomRepository.save(room);
                result.setMessage("Correct! +10 pts");
            }
        } else {
            result.setMessage("Not quite — try again.");
        }

        result.setCurrScore(player.getScore());
        return result;
    }

    @Transactional
    public String leaveRoom(String roomCode, String playerToken) {
        String normalizedCode = normalizeRoomCode(roomCode);
        GameRoom room = gameRoomRepository.findByRoomCodeForUpdate(normalizedCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Room not found."));

        Player leavingPlayer = authenticatePlayer(room.getId(), playerToken);
        boolean wasHost = leavingPlayer.isHost();

        playerRepository.delete(leavingPlayer);
        playerRepository.flush();

        List<Player> remaining = playerRepository.findByGameRoomIdOrderByIdAsc(room.getId());
        if (remaining.isEmpty()) {
            if (!"FINISHED".equals(room.getStatus())) {
                room.setStatus("FINISHED");
                room.setCurrRiddle(null);
                gameRoomRepository.save(room);
            }
        } else if (wasHost) {
            Player nextHost = remaining.get(0);
            nextHost.setHost(true);
            playerRepository.save(nextHost);
            log.debug("Room {} promoted {} to host", normalizedCode, nextHost.getUserName());
        }

        return normalizedCode;
    }

    private Player authenticatePlayer(Long roomId, String playerToken) {
        if (playerToken == null || playerToken.isBlank()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Your session expired. Please rejoin the room.");
        }
        return playerRepository.findByGameRoomIdAndPlayerToken(roomId, playerToken.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Invalid player session for this room."));
    }

    private String sanitizeUserName(String raw) {
        if (raw == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a nickname.");
        }
        String trimmed = raw.trim().replaceAll("\\s+", " ");
        if (trimmed.isEmpty() || trimmed.length() > MAX_USERNAME_LENGTH) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Nickname must be between 1 and " + MAX_USERNAME_LENGTH + " characters."
            );
        }
        if (trimmed.chars().anyMatch(Character::isISOControl)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Nickname contains invalid characters.");
        }
        return trimmed;
    }

    private String normalizeRoomCode(String raw) {
        if (raw == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Room code is required.");
        }
        String cleaned = raw.trim().toUpperCase();
        if (!cleaned.matches("^[A-Z0-9]{4,8}$")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid room code format.");
        }
        return cleaned;
    }

    private String generateUniqueRoomCode() {
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder(ROOM_CODE_LENGTH);
            for (int i = 0; i < ROOM_CODE_LENGTH; i++) {
                sb.append(ROOM_CODE_ALPHABET.charAt(SECURE_RANDOM.nextInt(ROOM_CODE_ALPHABET.length())));
            }
            String candidate = sb.toString();
            if (!gameRoomRepository.existsByRoomCode(candidate)) {
                return candidate;
            }
        }
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Could not generate a room code. Please try again.");
    }

    private String generatePlayerToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
