import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import {
  clearRoomSession,
  getFriendlyErrorMessage,
  getRoomState,
  leaveRoom,
  loadRoomSession,
  submitAnswer,
  WS_URL,
} from "../api/gameApi";
import LabyrinthCanvas from "../components/LabyrinthCanvas";
import Navbar from "../components/Navbar";
import { getInitials, getPlayerColor } from "../components/playerColors";

const TOTAL_ROUNDS = 25;

export default function Game() {
  const { roomCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const submitLock = useRef(false);
  const inputRef = useRef(null);

  const stored = loadRoomSession(roomCode);
  const userName = location.state?.userName || stored.userName;
  const playerToken = location.state?.playerToken || stored.playerToken;

  const [roomState, setRoomState] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [answerInput, setAnswerInput] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    document.title =
      roomState?.status === "FINISHED"
        ? `Results · ${roomCode} — Labyrinth`
        : `Match · ${roomCode} — Labyrinth`;
  }, [roomCode, roomState?.status]);

  useEffect(() => {
    if (!userName) {
      navigate(`/?room=${encodeURIComponent(roomCode || "")}`);
      return;
    }

    const fetchState = async () => {
      try {
        const state = await getRoomState(roomCode);
        setRoomState(state);
      } catch {
        setFeedback({
          type: "error",
          text: "Couldn't load the match right now. Please refresh.",
          key: Date.now(),
        });
      }
    };

    fetchState();

    const stompClient = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      onConnect: () => {
        setConnectionStatus("connected");
        stompClient.subscribe(`/topic/room/${roomCode}`, (message) => {
          const nextState = JSON.parse(message.body);
          setRoomState((prev) => {
            if (
              nextState?.currQuestion &&
              nextState.currQuestion !== prev?.currQuestion
            ) {
              setAnswerInput("");
              setFeedback(null);
            }
            return nextState;
          });
        });
      },
      onDisconnect: () => setConnectionStatus("connecting"),
      onWebSocketClose: () => setConnectionStatus("connecting"),
      onStompError: () => setConnectionStatus("connecting"),
    });

    stompClient.activate();
    return () => stompClient.deactivate();
  }, [roomCode, userName, navigate]);

  useEffect(() => {
    if (roomState?.currQuestion) {
      inputRef.current?.focus();
    }
  }, [roomState?.currQuestion]);

  const sortedPlayers = useMemo(() => {
    const raw = roomState?.leaderBoard || roomState?.players || [];
    return [...raw].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  }, [roomState?.leaderBoard, roomState?.players]);

  const solvedCount = useMemo(() => {
    const totalPts = sortedPlayers.reduce((sum, p) => sum + (p.score ?? 0), 0);
    return Math.min(TOTAL_ROUNDS, Math.floor(totalPts / 10));
  }, [sortedPlayers]);

  const currentRound = Math.min(TOTAL_ROUNDS, solvedCount + 1);
  const progressPct = Math.round((solvedCount / TOTAL_ROUNDS) * 100);
  const topScore = Math.max(10, sortedPlayers[0]?.score ?? 0);

  const handleLeaveRoom = async () => {
    if (isLeaving) return;
    setIsLeaving(true);
    try {
      if (playerToken) {
        await leaveRoom(roomCode, playerToken);
      }
    } catch {
      // Always clear local session and exit cleanly
    } finally {
      clearRoomSession(roomCode);
      navigate("/");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLock.current || !answerInput.trim()) return;

    submitLock.current = true;
    setIsSubmitting(true);

    try {
      const response = await submitAnswer(
        roomCode,
        userName,
        answerInput,
        playerToken
      );

      if (response?.correct) {
        setFeedback({
          type: "success",
          text: response.message || "Correct! +10 pts",
          key: Date.now(),
        });
        setAnswerInput("");
      } else {
        setFeedback({
          type: "error",
          text: response?.message || "Not quite — try again.",
          key: Date.now(),
        });
      }
    } catch (error) {
      setFeedback({
        type: "error",
        text: getFriendlyErrorMessage(
          error,
          "Couldn't submit your answer. Please try again."
        ),
        key: Date.now(),
      });
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
      inputRef.current?.focus();
    }
  };

  if (!roomState) {
    return (
      <div className="min-h-dvh relative flex flex-col">
        <LabyrinthCanvas intensity="subtle" />
        <Navbar
          roomCode={roomCode}
          connectionStatus={connectionStatus}
          userName={userName}
          onLeave={handleLeaveRoom}
          isLeaving={isLeaving}
        />
        <main className="relative z-10 flex-1 flex items-center justify-center p-6">
          <div className="surface-card px-6 py-4 flex items-center gap-3 text-sm font-medium text-[#9ca0ab]">
            <span className="w-2 h-2 rounded-full bg-[#d4ff00] animate-ping" />
            Loading match...
          </div>
        </main>
      </div>
    );
  }

  /* ─────────────────────────── FINAL STANDINGS ─────────────────────────── */
  if (roomState.status === "FINISHED") {
    const podiumSlots = [
      {
        player: sortedPlayers[1],
        rank: 2,
        accent: "#7dd3fc",
        height: "sm:min-h-[168px]",
      },
      {
        player: sortedPlayers[0],
        rank: 1,
        accent: "#d4ff00",
        height: "sm:min-h-[212px]",
      },
      {
        player: sortedPlayers[2],
        rank: 3,
        accent: "#ff4d94",
        height: "sm:min-h-[148px]",
      },
    ].filter((slot) => slot.player);

    return (
      <div className="min-h-dvh relative flex flex-col justify-between overflow-hidden">
        <LabyrinthCanvas intensity="full" />
        <Navbar roomCode={roomCode} userName={userName} />

        <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col items-center justify-center gap-7">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="text-center flex flex-col items-center gap-2"
          >
            <span className="inline-flex items-center gap-2 font-mono-code text-[11px] tracking-[0.2em] uppercase text-[#8f929c]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d4ff00]" />
              Match Complete · Room {roomCode}
            </span>

            <h1 className="m-0 flex flex-wrap items-baseline justify-center gap-x-2.5 leading-[0.98]">
              <span className="font-display text-4xl sm:text-5xl font-extrabold tracking-[-0.04em] text-[#fafafa]">
                Final
              </span>
              <span className="font-serif-editorial text-4xl sm:text-[54px] text-[#d4ff00] leading-none">
                standings.
              </span>
            </h1>
          </motion.div>

          {/* 3-Tier Architectural Podium */}
          {podiumSlots.length > 0 && (
            <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
              {podiumSlots.map(({ player, rank, accent, height }, idx) => {
                const name = player.userName || player.username;
                const color = getPlayerColor(name);
                return (
                  <motion.div
                    key={player.id ?? `${name}-${rank}`}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 220,
                      damping: 22,
                      delay: idx * 0.08,
                    }}
                    className={`surface-card p-5 flex flex-col items-center justify-between text-center gap-3 relative overflow-hidden ${height} ${
                      rank === 1 ? "order-first sm:order-none" : ""
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-6 top-0 h-[2px]"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
                      }}
                    />

                    <span
                      className="font-mono-code text-[11px] font-semibold tracking-[0.18em]"
                      style={{ color: accent }}
                    >
                      #{rank}
                    </span>

                    <div
                      className="w-11 h-11 rounded-xl font-display font-bold text-xs flex items-center justify-center border"
                      style={{
                        backgroundColor: color.bg,
                        color: color.fg,
                        borderColor: color.border,
                      }}
                    >
                      {getInitials(name)}
                    </div>

                    <div className="min-w-0 w-full">
                      <div className="font-semibold text-sm text-[#fafafa] truncate">
                        {name}
                      </div>
                      <div
                        className="font-mono-code text-2xl font-bold mt-1"
                        style={{ color: accent }}
                      >
                        {player.score ?? 0}{" "}
                        <span className="text-[11px] font-medium text-[#71717a]">
                          PTS
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Full Scoreboard */}
          <div className="w-full surface-card p-5 sm:p-6 flex flex-col gap-3.5">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h2 className="font-mono-code text-[11px] uppercase tracking-[0.18em] text-[#8f929c] m-0">
                Scoreboard
              </h2>
              <span className="font-mono-code text-[11px] text-[#71717a]">
                {sortedPlayers.length}{" "}
                {sortedPlayers.length === 1 ? "player" : "players"}
              </span>
            </div>

            <ul className="flex flex-col gap-2 m-0 p-0 list-none">
              {sortedPlayers.map((player, index) => {
                const name = player.userName || player.username;
                const isSelf = name === userName;
                const barWidth = Math.max(
                  4,
                  Math.round(((player.score ?? 0) / topScore) * 100)
                );
                return (
                  <li
                    key={player.id ?? `${name}-${index}`}
                    className={`relative overflow-hidden flex items-center justify-between px-4 py-2.5 rounded-xl border ${
                      isSelf
                        ? "bg-white/[0.045] border-[#d4ff00]/35"
                        : "bg-[#0b0b0f] border-white/[0.06]"
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] bg-[#d4ff00]/35"
                      style={{ width: `${barWidth}%` }}
                    />
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-code text-xs font-semibold text-[#71717a] w-6">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="text-sm font-semibold text-[#fafafa] truncate">
                        {name}
                      </span>
                      {isSelf && (
                        <span className="font-mono-code text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#d4ff00]/12 border border-[#d4ff00]/30 text-[#d4ff00]">
                          You
                        </span>
                      )}
                    </div>
                    <span className="font-mono-code text-sm font-semibold text-[#d4ff00]">
                      {player.score ?? 0} pts
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="pt-3 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  clearRoomSession(roomCode);
                  navigate("/");
                }}
                className="btn-primary-volt py-3 px-7 text-sm inline-flex items-center gap-2"
              >
                <span>Play Again</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </main>

        <footer className="relative z-10 w-full flex justify-center pb-5">
          <span className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-[#5b5e68]">
            LABYRINTH · REAL-TIME CS ARENA
          </span>
        </footer>
      </div>
    );
  }

  /* ─────────────────────────── ACTIVE MATCH ─────────────────────────── */
  const currentQuestion =
    roomState.currQuestion || "Preparing the next question...";

  return (
    <div className="min-h-dvh relative flex flex-col justify-between overflow-hidden">
      <LabyrinthCanvas intensity="subtle" />
      <Navbar
        roomCode={roomCode}
        connectionStatus={connectionStatus}
        userName={userName}
        onLeave={handleLeaveRoom}
        isLeaving={isLeaving}
      />

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 flex flex-col justify-center gap-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 cols: Prompt Stage + Answer Console */}
          <section className="lg:col-span-8 flex flex-col gap-4">
            {/* Prompt Stage with live hairline round progress */}
            <div className="surface-card p-6 sm:p-8 flex flex-col gap-6 min-h-[270px] sm:min-h-[320px] justify-between overflow-hidden">
              {/* Hairline progress rail along top edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-white/[0.06]"
              >
                <motion.div
                  className="h-full bg-[#d4ff00]"
                  initial={false}
                  animate={{ width: `${Math.max(4, progressPct)}%` }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#d4ff00]" />
                  <span className="font-mono-code text-[11px] uppercase tracking-[0.18em] text-[#e4e4e7]">
                    Round {String(currentRound).padStart(2, "0")}{" "}
                    <span className="text-[#5b5e68]">/ {TOTAL_ROUNDS}</span>
                  </span>
                </div>
                <span className="font-mono-code text-[11px] font-medium tracking-[0.12em] text-[#7dd3fc]">
                  +10 PTS · FIRST RIGHT
                </span>
              </div>

              <div className="flex-1 flex items-center py-2">
                <AnimatePresence mode="wait">
                  <motion.h1
                    key={currentQuestion}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="font-display text-2xl sm:text-3xl md:text-[34px] font-semibold leading-[1.25] tracking-[-0.025em] text-[#fafafa] m-0"
                  >
                    {currentQuestion}
                  </motion.h1>
                </AnimatePresence>
              </div>
            </div>

            {/* Answer Input Console */}
            <motion.form
              key={feedback?.type === "error" ? feedback.key : "answer-form"}
              animate={
                feedback?.type === "error"
                  ? { x: [-6, 6, -4, 4, -2, 2, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.28 }}
              onSubmit={handleSubmit}
              className="surface-card p-5 sm:p-6 flex flex-col gap-3.5 transition-colors"
              style={{
                borderColor:
                  feedback?.type === "error"
                    ? "rgba(255, 77, 148, 0.45)"
                    : feedback?.type === "success"
                      ? "rgba(212, 255, 0, 0.45)"
                      : undefined,
              }}
            >
              <div className="flex items-center justify-between">
                <label
                  htmlFor="answer-input"
                  className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#8f929c]"
                >
                  Single-word answer
                </label>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#71717a]">
                  <kbd className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-[#18181f] border border-white/[0.1] text-[#a1a1aa]">
                    Enter ↵
                  </kbd>
                  <span>to submit</span>
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1 flex items-center">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 font-mono-code text-sm text-[#d4ff00]"
                  >
                    &gt;
                  </span>
                  <input
                    ref={inputRef}
                    id="answer-input"
                    type="text"
                    maxLength={64}
                    autoComplete="off"
                    autoFocus
                    placeholder="Type your answer..."
                    value={answerInput}
                    onChange={(e) => {
                      setAnswerInput(e.target.value);
                      if (feedback?.type === "error") setFeedback(null);
                    }}
                    disabled={isSubmitting}
                    required
                    className="field-input flex-1 pl-9 pr-4 py-3 text-base font-medium"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting || !answerInput.trim()}
                  className="btn-primary-volt px-6 py-3 text-sm shrink-0 inline-flex items-center justify-center gap-2"
                >
                  <span>{isSubmitting ? "Checking..." : "Submit"}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>

              <AnimatePresence>
                {feedback && (
                  <motion.div
                    key={feedback.key}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="status"
                    aria-live="polite"
                    className={`px-3.5 py-2 rounded-xl border text-xs font-medium text-center ${
                      feedback.type === "success"
                        ? "bg-[#d4ff00]/10 border-[#d4ff00]/30 text-[#d4ff00]"
                        : "bg-[#ff4d94]/10 border-[#ff4d94]/30 text-[#ff85b3]"
                    }`}
                  >
                    {feedback.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.form>
          </section>

          {/* Right 4 cols: Live Standings with relative score bars */}
          <aside className="lg:col-span-4 surface-card p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold tracking-[-0.02em] text-[#fafafa] m-0">
                  Leaderboard
                </h2>
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d94]" />
              </div>
              <span className="font-mono-code text-[11px] text-[#71717a]">
                {sortedPlayers.length}{" "}
                {sortedPlayers.length === 1 ? "player" : "players"}
              </span>
            </div>

            <ul className="flex flex-col gap-2 max-h-[430px] overflow-y-auto pr-1 m-0 p-0 list-none">
              {sortedPlayers.map((player, index) => {
                const name = player.userName || player.username;
                const isSelf = name === userName;
                const color = getPlayerColor(name);
                const rankAccent =
                  index === 0
                    ? "#d4ff00"
                    : index === 1
                      ? "#7dd3fc"
                      : index === 2
                        ? "#ff4d94"
                        : null;
                const barWidth =
                  (player.score ?? 0) > 0
                    ? Math.max(8, Math.round(((player.score ?? 0) / topScore) * 100))
                    : 0;

                return (
                  <motion.li
                    layout
                    transition={{ type: "spring", stiffness: 280, damping: 26 }}
                    key={player.id ?? `${name}-${index}`}
                    className={`relative overflow-hidden flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border ${
                      isSelf
                        ? "bg-white/[0.045] border-[#d4ff00]/35"
                        : "bg-[#0b0b0f] border-white/[0.06]"
                    }`}
                  >
                    {barWidth > 0 && (
                      <motion.div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-0 h-[1.5px]"
                        style={{ backgroundColor: rankAccent || "#5b5e68", opacity: 0.55 }}
                        initial={false}
                        animate={{ width: `${barWidth}%` }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      />
                    )}

                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="font-mono-code text-[11px] font-semibold w-5 text-center shrink-0"
                        style={{ color: rankAccent || "#5b5e68" }}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span
                        className="w-8 h-8 rounded-lg font-display font-bold text-[10px] flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: color.bg,
                          color: color.fg,
                          borderColor: color.border,
                        }}
                      >
                        {getInitials(name)}
                      </span>
                      <span className="text-sm font-medium text-[#fafafa] truncate">
                        {name}
                      </span>
                    </div>

                    <motion.span
                      key={player.score}
                      initial={{ scale: 1.25 }}
                      animate={{ scale: 1 }}
                      className="font-mono-code text-sm font-semibold text-[#d4ff00] shrink-0"
                    >
                      {player.score ?? 0}
                    </motion.span>
                  </motion.li>
                );
              })}
            </ul>
          </aside>
        </div>
      </main>

      <footer className="relative z-10 w-full flex justify-center pb-5 pt-2">
        <span className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-[#5b5e68]">
          ROOM {roomCode} · LIVE SYNC
        </span>
      </footer>
    </div>
  );
}
