import { useEffect, useState } from "react";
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
  startGame,
  WS_URL,
} from "../api/gameApi";
import LabyrinthCanvas from "../components/LabyrinthCanvas";
import Navbar from "../components/Navbar";
import { getInitials, getPlayerColor } from "../components/playerColors";

export default function Lobby() {
  const { roomCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stored = loadRoomSession(roomCode);
  const userName = location.state?.userName || stored.userName;
  const playerToken = location.state?.playerToken || stored.playerToken;
  const storedIsHost = location.state?.host ?? stored.isHost;

  const [roomState, setRoomState] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [isStarting, setIsStarting] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [error, setError] = useState("");
  const [copiedType, setCopiedType] = useState(null);

  useEffect(() => {
    document.title = `Lobby · ${roomCode} — Labyrinth`;
  }, [roomCode]);

  useEffect(() => {
    if (!userName) {
      navigate(`/?room=${encodeURIComponent(roomCode || "")}`);
      return;
    }

    const fetchState = async () => {
      try {
        const state = await getRoomState(roomCode);
        setRoomState(state);

        if (state.status === "IN_PROGRESS" || state.status === "FINISHED") {
          navigate(`/game/${roomCode}`, {
            state: { userName, playerToken, host: storedIsHost },
          });
        }
      } catch (err) {
        setError(
          getFriendlyErrorMessage(
            err,
            "Couldn't load this room. Verify the code and try again."
          )
        );
      }
    };

    fetchState();

    const stompClient = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      onConnect: () => {
        setConnectionStatus("connected");
        stompClient.subscribe(`/topic/room/${roomCode}`, (message) => {
          const updatedState = JSON.parse(message.body);
          setRoomState(updatedState);

          if (
            updatedState.status === "IN_PROGRESS" ||
            updatedState.status === "FINISHED"
          ) {
            navigate(`/game/${roomCode}`, {
              state: { userName, playerToken, host: storedIsHost },
            });
          }
        });
      },
      onDisconnect: () => setConnectionStatus("connecting"),
      onWebSocketClose: () => setConnectionStatus("connecting"),
      onStompError: () => setConnectionStatus("connecting"),
    });

    stompClient.activate();
    return () => stompClient.deactivate();
  }, [roomCode, userName, playerToken, storedIsHost, navigate]);

  const handleStartGame = async () => {
    if (isStarting) return;
    setError("");
    setIsStarting(true);
    try {
      await startGame(roomCode, playerToken);
      navigate(`/game/${roomCode}`, {
        state: { userName, playerToken, host: storedIsHost },
      });
    } catch (err) {
      setError(
        getFriendlyErrorMessage(
          err,
          "Couldn't start the match. Please try again."
        )
      );
      setIsStarting(false);
    }
  };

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

  const handleCopy = async (type) => {
    const text =
      type === "link"
        ? `${window.location.origin}/?room=${encodeURIComponent(roomCode)}`
        : roomCode;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!roomState && !error) {
    return (
      <div className="min-h-dvh relative flex flex-col">
        <LabyrinthCanvas intensity="subtle" />
        <Navbar
          roomCode={roomCode}
          connectionStatus={connectionStatus}
          userName={userName}
        />
        <main className="relative z-10 flex-1 flex items-center justify-center p-6">
          <div className="surface-card px-6 py-4 flex items-center gap-3 text-sm font-medium text-[#9ca0ab]">
            <span className="w-2 h-2 rounded-full bg-[#d4ff00] animate-ping" />
            Connecting to room {roomCode}...
          </div>
        </main>
      </div>
    );
  }

  const playerList = roomState?.players || roomState?.leaderBoard || [];
  const selfPlayer = playerList.find(
    (p) => (p.userName || p.username) === userName
  );
  const isHost =
    selfPlayer?.host ??
    (storedIsHost ||
      (playerList.length > 0 &&
        (playerList[0].userName === userName ||
          playerList[0].username === userName)));
  const codeChars = (roomCode || "").toUpperCase().split("");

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

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 5 cols: Invite Pass & Match Format */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 surface-card p-6 sm:p-7 flex flex-col justify-between gap-6 overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(212,255,0,0.6), transparent)",
              }}
            />

            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <span className="font-mono-code text-[10px] uppercase tracking-[0.22em] text-[#8f929c]">
                  Room Code
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-[0.16em] text-[#9ca0ab]">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      connectionStatus === "connected"
                        ? "bg-[#34d399]"
                        : "bg-[#fbbf24] animate-pulse"
                    }`}
                  />
                  {connectionStatus === "connected" ? "Live" : "Syncing"}
                </span>
              </div>

              {/* Machined individual code tiles */}
              <div
                className="grid grid-cols-6 gap-1.5 sm:gap-2 select-all"
                aria-label={`Room code ${roomCode}`}
              >
                {codeChars.map((ch, idx) => (
                  <span
                    key={`${ch}-${idx}`}
                    className="h-12 sm:h-14 rounded-xl bg-[#09090c] border border-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex items-center justify-center font-mono-code text-xl sm:text-2xl font-bold text-[#fafafa]"
                  >
                    {ch}
                  </span>
                ))}
              </div>

              {/* Clean invite actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy("code")}
                  className="btn-ghost-dark py-2.5 px-3 text-xs sm:text-[13px]"
                >
                  {copiedType === "code" ? "Copied ✓" : "Copy code"}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy("link")}
                  className="btn-primary-indigo py-2.5 px-3 text-xs sm:text-[13px]"
                >
                  {copiedType === "link" ? "Link copied ✓" : "Copy invite link"}
                </button>
              </div>
            </div>

            {/* Subtle Match Spec Breakdown */}
            <div className="pt-5 border-t border-white/[0.07] flex flex-col gap-2.5">
              <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#5b5e68]">
                Match Format
              </span>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[#0a0a0e] border border-white/[0.06] px-3 py-2.5">
                  <div className="font-mono-code text-sm font-semibold text-[#d4ff00]">
                    25
                  </div>
                  <div className="text-[11px] text-[#71717a] mt-0.5">
                    CS prompts
                  </div>
                </div>
                <div className="rounded-xl bg-[#0a0a0e] border border-white/[0.06] px-3 py-2.5">
                  <div className="font-mono-code text-sm font-semibold text-[#7dd3fc]">
                    +10
                  </div>
                  <div className="text-[11px] text-[#71717a] mt-0.5">
                    First right
                  </div>
                </div>
                <div className="rounded-xl bg-[#0a0a0e] border border-white/[0.06] px-3 py-2.5">
                  <div className="font-mono-code text-sm font-semibold text-[#ff4d94]">
                    1-word
                  </div>
                  <div className="text-[11px] text-[#71717a] mt-0.5">
                    Answers
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Right 7 cols: Live Players & Launch Controls */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 surface-card p-6 sm:p-7 flex flex-col justify-between gap-5"
          >
            <div className="flex flex-col gap-5">
              <div className="flex items-end justify-between gap-3 border-b border-white/[0.07] pb-4">
                <div>
                  <h1 className="m-0 flex flex-wrap items-baseline gap-x-2 leading-none">
                    <span className="font-display text-2xl sm:text-[26px] font-bold tracking-[-0.03em] text-[#fafafa]">
                      Waiting for
                    </span>
                    <span className="font-serif-editorial text-3xl sm:text-[32px] text-[#d4ff00] leading-none">
                      players.
                    </span>
                  </h1>
                  <p className="text-sm text-[#8f929c] mt-1.5 mb-0">
                    {isHost
                      ? "Share the code and start whenever everyone is ready."
                      : "You're in. Waiting for the host to start the match."}
                  </p>
                </div>

                <span className="font-mono-code text-xs text-[#9ca0ab] px-2.5 py-1 rounded-lg bg-[#09090c] border border-white/[0.07] shrink-0">
                  <span className="text-[#fafafa] font-semibold">
                    {playerList.length}
                  </span>{" "}
                  / 20
                </span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs font-medium text-red-300"
                >
                  {error}
                </div>
              )}

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 m-0 p-0 list-none max-h-[290px] overflow-y-auto pr-1">
                <AnimatePresence initial={false}>
                  {playerList.map((player, index) => {
                    const name = player.userName || player.username;
                    const isSelf = name === userName;
                    const color = getPlayerColor(name);
                    return (
                      <motion.li
                        key={player.id ?? `${name}-${index}`}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{
                          type: "spring",
                          stiffness: 280,
                          damping: 24,
                        }}
                        className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border transition-colors ${
                          isSelf
                            ? "bg-white/[0.045] border-[#d4ff00]/35"
                            : "bg-[#0b0b0f] border-white/[0.06]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-9 h-9 rounded-lg font-display font-bold text-xs flex items-center justify-center shrink-0 border"
                            style={{
                              backgroundColor: color.bg,
                              color: color.fg,
                              borderColor: color.border,
                            }}
                          >
                            {getInitials(name)}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[#fafafa] truncate">
                              {name}
                            </div>
                            <div className="font-mono-code text-[10px] text-[#71717a]">
                              Ready
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 font-mono-code text-[10px] uppercase tracking-wider">
                          {isSelf && (
                            <span className="px-2 py-0.5 rounded-md bg-[#d4ff00]/12 border border-[#d4ff00]/30 text-[#d4ff00] font-semibold">
                              You
                            </span>
                          )}
                          {(player.host ?? index === 0) && (
                            <span className="px-2 py-0.5 rounded-md bg-[#ff4d94]/12 border border-[#ff4d94]/30 text-[#ff4d94] font-semibold">
                              Host
                            </span>
                          )}
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>

                {/* Inviting open slot hint when host is waiting alone */}
                {playerList.length === 1 && (
                  <li className="flex items-center gap-3 px-3.5 py-3 rounded-xl border border-dashed border-white/[0.1] bg-white/[0.015] text-[#5b5e68]">
                    <span className="w-9 h-9 rounded-lg border border-dashed border-white/[0.12] flex items-center justify-center font-mono-code text-xs">
                      +
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#71717a]">
                        Open slot
                      </div>
                      <div className="font-mono-code text-[10px] text-[#5b5e68] truncate">
                        Share {roomCode} to invite
                      </div>
                    </div>
                  </li>
                )}
              </ul>
            </div>

            {/* Action Footer */}
            <div className="pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleLeaveRoom}
                disabled={isLeaving}
                className="btn-ghost-dark py-2.5 px-4 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span aria-hidden="true">←</span>
                <span>{isLeaving ? "Leaving..." : "Leave room"}</span>
              </button>

              {isHost ? (
                <button
                  type="button"
                  onClick={handleStartGame}
                  disabled={isStarting || playerList.length === 0}
                  className="btn-primary-volt py-3 px-7 text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>{isStarting ? "Starting..." : "Start Match"}</span>
                  <span aria-hidden="true">→</span>
                </button>
              ) : (
                <div className="inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#09090c] border border-white/[0.07] text-xs font-mono-code text-[#9ca0ab]">
                  <span
                    className="flex items-end gap-0.5 h-3"
                    aria-hidden="true"
                  >
                    {[0, 0.16, 0.32].map((delay) => (
                      <motion.span
                        key={delay}
                        animate={{ height: ["30%", "100%", "30%"] }}
                        transition={{
                          duration: 0.9,
                          repeat: Infinity,
                          delay,
                          ease: "easeInOut",
                        }}
                        className="w-0.5 rounded-full bg-[#d4ff00]"
                      />
                    ))}
                  </span>
                  <span>Waiting for host...</span>
                </div>
              )}
            </div>
          </motion.section>
        </div>
      </main>

      <footer className="relative z-10 w-full flex justify-center pb-5 pt-2">
        <span className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-[#5b5e68]">
          DSA · OS · NETWORKS · DBMS · COMPILERS
        </span>
      </footer>
    </div>
  );
}
