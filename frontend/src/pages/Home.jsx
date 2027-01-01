import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  createRoom,
  getFriendlyErrorMessage,
  joinRoom,
  saveRoomSession,
} from "../api/gameApi";
import LabyrinthCanvas from "../components/LabyrinthCanvas";
import Navbar from "../components/Navbar";

const RANDOM_HANDLES = [
  "BigO",
  "NullPtr",
  "ByteNinja",
  "HeapHero",
  "StackBoss",
  "HashWiz",
  "KernelX",
  "SyncLord",
  "TrieFox",
  "PacketAce",
];

const HERO_PHRASES = [
  {
    text: "your friends.",
    color: "text-[#d4ff00]",
    rule: "border-[#d4ff00]/35",
  },
  {
    text: "the clock.",
    color: "text-[#ff4d94]",
    rule: "border-[#ff4d94]/40",
  },
  {
    text: "the room.",
    color: "text-[#7dd3fc]",
    rule: "border-[#7dd3fc]/40",
  },
];

const CS_TRACKS = [
  { label: "DSA", count: "10", accent: "text-[#d4ff00]" },
  { label: "OS", count: "06", accent: "text-[#ff4d94]" },
  { label: "NETWORKS", count: "05", accent: "text-[#7dd3fc]" },
  { label: "DBMS", count: "02", accent: "text-[#fbbf24]" },
  { label: "COMPILERS", count: "02", accent: "text-[#c084fc]" },
];

export default function Home() {
  const [searchParams] = useSearchParams();
  const initialRoom = (searchParams.get("room") || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);

  const [mode, setMode] = useState(initialRoom ? "join" : "create");
  const [userName, setUserName] = useState("");
  const [roomCode, setRoomCode] = useState(initialRoom);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [shuffleSpin, setShuffleSpin] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Labyrinth — Real-Time CS Quiz Arena";
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setPhraseIdx((prev) => (prev + 1) % HERO_PHRASES.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const currentPhrase = HERO_PHRASES[phraseIdx];

  const handleRandomName = () => {
    const pick =
      RANDOM_HANDLES[Math.floor(Math.random() * RANDOM_HANDLES.length)];
    const suffix = Math.floor(10 + Math.random() * 89);
    setUserName(`${pick}${suffix}`);
    setShuffleSpin((s) => s + 180);
    setError("");
  };

  const handleCreate = async () => {
    const trimmedName = userName.trim();
    if (!trimmedName) {
      setError("Enter a nickname to create a room.");
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      const data = await createRoom(trimmedName);
      const generatedCode = typeof data === "string" ? data : data.roomCode;
      const session = {
        roomCode: generatedCode,
        userName: typeof data === "string" ? trimmedName : data.userName,
        playerToken: typeof data === "string" ? null : data.playerToken,
        host: true,
      };
      saveRoomSession(session);
      navigate(`/room/${generatedCode}`, { state: session });
    } catch (err) {
      setError(
        getFriendlyErrorMessage(
          err,
          "Unable to create a room right now. Please try again."
        )
      );
      setIsLoading(false);
    }
  };

  const handleJoin = async () => {
    const trimmedName = userName.trim();
    const cleanedCode = roomCode.trim().toUpperCase();
    if (!trimmedName) {
      setError("Enter your nickname before joining.");
      return;
    }
    if (cleanedCode.length < 4) {
      setError("Enter the 6-character room code shared by your host.");
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      const data = await joinRoom(cleanedCode, trimmedName);
      const session = {
        roomCode: cleanedCode,
        userName:
          typeof data === "object" && data?.userName
            ? data.userName
            : trimmedName,
        playerToken: typeof data === "object" ? data?.playerToken : null,
        host: false,
      };
      saveRoomSession(session);
      navigate(`/room/${cleanedCode}`, { state: session });
    } catch (err) {
      setError(
        getFriendlyErrorMessage(
          err,
          "Couldn't join that room. Double-check the code or try another nickname."
        )
      );
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (mode === "join") {
      handleJoin();
    } else {
      handleCreate();
    }
  };

  return (
    <div className="min-h-dvh relative flex flex-col justify-between overflow-hidden">
      <LabyrinthCanvas intensity="full" />
      <Navbar />

      {/* ─────────── SINGLE-VIEWPORT EDITORIAL STAGE ─────────── */}
      <main className="relative z-10 flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-col items-center justify-center gap-7 sm:gap-8">
        <section className="w-full text-center flex flex-col items-center gap-3.5">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 font-mono-code text-[11px] tracking-[0.22em] uppercase text-[#8f929c]"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#d4ff00]" />
            <span>Multiplayer CS Arena</span>
          </motion.div>

          <div className="flex flex-col items-center gap-0.5 select-none">
            <div className="overflow-hidden pt-1">
              <motion.h1
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                className="m-0 flex flex-wrap items-baseline justify-center gap-x-3 sm:gap-x-4 leading-[0.95]"
              >
                <span className="font-serif-editorial text-[clamp(2.75rem,5.9vw,4.85rem)] text-[#b4b7c2] tracking-[-0.02em]">
                  Enter the
                </span>
                <span className="font-display text-[clamp(2.9rem,6.2vw,5.15rem)] font-extrabold tracking-[-0.045em] text-[#fafafa]">
                  Labyrinth
                  <span className="text-[#ff4d94]">.</span>
                </span>
              </motion.h1>
            </div>

            <div className="overflow-hidden pb-1.5">
              <motion.div
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: 0.55,
                  delay: 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex flex-wrap items-baseline justify-center gap-x-3 sm:gap-x-3.5 leading-[1.06]"
              >
                <span className="font-display text-[clamp(2.25rem,4.8vw,3.95rem)] font-medium tracking-[-0.035em] text-[#d4d4dc]">
                  Outsmart
                </span>
                <span className="relative inline-flex items-baseline min-w-[195px] sm:min-w-[290px]">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={currentPhrase.text}
                      initial={{ y: 16, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -16, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                      className={`font-serif-editorial text-[clamp(2.45rem,5.2vw,4.3rem)] tracking-[-0.02em] leading-none pb-1 border-b ${currentPhrase.color} ${currentPhrase.rule}`}
                    >
                      {currentPhrase.text}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </motion.div>
            </div>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.12 }}
            className="text-sm sm:text-[15px] text-[#9ca0ab] max-w-md leading-relaxed m-0"
          >
            Everyone gets the same computer science prompt at once. First right
            answer claims{" "}
            <span className="font-mono-code text-[13px] font-semibold text-[#d4ff00]">
              +10 pts
            </span>{" "}
            and fires the next round.
          </motion.p>
        </section>

        {/* ─────────── SUBTLE MATTE-CARBON ACTION CARD ─────────── */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[436px] mx-auto"
        >
          <div className="surface-card p-5 sm:p-6 overflow-hidden">
            {/* Whisper-thin mode-aware top hairline accent */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px transition-all duration-300"
              style={{
                background:
                  mode === "create"
                    ? "linear-gradient(90deg, transparent, rgba(212,255,0,0.65), transparent)"
                    : "linear-gradient(90deg, transparent, rgba(125,211,252,0.7), transparent)",
              }}
            />

            {/* Subtle Segmented Mode Switcher */}
            <div
              role="tablist"
              aria-label="Room mode"
              className="grid grid-cols-2 p-1 rounded-xl bg-[#09090c]/90 border border-white/[0.06] mb-5"
            >
              {[
                { id: "create", label: "Host a Room", dot: "bg-[#d4ff00]" },
                { id: "join", label: "Join with Code", dot: "bg-[#7dd3fc]" },
              ].map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    disabled={isLoading}
                    onClick={() => {
                      setMode(tab.id);
                      setError("");
                    }}
                    className={`relative py-2 text-xs sm:text-[13px] font-medium rounded-lg border-0 bg-transparent transition-colors cursor-pointer ${
                      active
                        ? "text-[#fafafa]"
                        : "text-[#71717a] hover:text-[#b4b6c0]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-mode-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-lg bg-[#1a1a22] border border-white/[0.09] shadow-sm"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center justify-center gap-2">
                      <span
                        className={`w-1.5 h-1.5 rounded-full transition-opacity ${
                          tab.dot
                        } ${active ? "opacity-100" : "opacity-25"}`}
                      />
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
              {/* Nickname Field */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="nickname"
                  className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-[#71717a]"
                >
                  Player Handle
                </label>
                <div className="relative flex items-center">
                  <input
                    id="nickname"
                    type="text"
                    maxLength={18}
                    autoComplete="off"
                    placeholder="e.g. BigO, NullPtr"
                    value={userName}
                    onChange={(e) => {
                      setUserName(e.target.value);
                      if (error) setError("");
                    }}
                    disabled={isLoading}
                    className="field-input pl-3.5 pr-11 py-3 text-sm sm:text-[15px] font-medium"
                  />
                  <motion.button
                    type="button"
                    onClick={handleRandomName}
                    disabled={isLoading}
                    animate={{ rotate: shuffleSpin }}
                    transition={{ type: "spring", stiffness: 260, damping: 18 }}
                    title="Randomize nickname"
                    aria-label="Randomize nickname"
                    className="absolute right-2 w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] text-[#8f929c] hover:text-[#d4ff00] border-0 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
                      <path d="m18 2 4 4-4 4" />
                      <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
                      <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
                      <path d="m18 14 4 4-4 4" />
                    </svg>
                  </motion.button>
                </div>
              </div>

              {/* Room Code Field (only in Join mode) */}
              <AnimatePresence initial={false}>
                {mode === "join" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-col gap-1.5 pt-0.5">
                      <label
                        htmlFor="roomcode"
                        className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-[#71717a]"
                      >
                        Room Code
                      </label>
                      <input
                        id="roomcode"
                        type="text"
                        maxLength={6}
                        autoComplete="off"
                        placeholder="6-CHAR CODE"
                        value={roomCode}
                        onChange={(e) => {
                          setRoomCode(
                            e.target.value
                              .toUpperCase()
                              .replace(/[^A-Z0-9]/g, "")
                          );
                          if (error) setError("");
                        }}
                        disabled={isLoading}
                        className="field-input field-input-indigo px-3.5 py-3 font-mono-code text-sm font-semibold tracking-[0.26em] uppercase"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Inline Error */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs font-medium text-red-300"
                  >
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Primary Action CTA */}
              <button
                type="submit"
                disabled={
                  isLoading ||
                  (mode === "join" && roomCode.trim().length < 4)
                }
                className={`${
                  mode === "create" ? "btn-primary-volt" : "btn-primary-indigo"
                } w-full py-3.5 text-sm tracking-tight flex items-center justify-center gap-2 mt-0.5`}
              >
                <span>
                  {isLoading
                    ? mode === "create"
                      ? "Creating room..."
                      : "Joining room..."
                    : mode === "create"
                      ? "Launch Match Room"
                      : "Join Match Room"}
                </span>
                <span aria-hidden="true">→</span>
              </button>
            </form>

            {/* Subtle Card Spec Footer */}
            <div className="mt-4 pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono-code text-[#71717a]">
              <span>25 CS ROUNDS</span>
              <span>UP TO 20 PLAYERS</span>
              <span>LIVE SYNC</span>
            </div>
          </div>
        </motion.section>
      </main>

      {/* ─────────── ARCHITECTURAL 5-TRACK SPEC STRIP ─────────── */}
      <footer className="relative z-10 w-full max-w-2xl mx-auto px-4 sm:px-6 pb-6 pt-2">
        <div className="grid grid-cols-5 border-t border-white/[0.08] pt-3.5">
          {CS_TRACKS.map((track, idx) => (
            <div
              key={track.label}
              className={`flex flex-col items-center gap-0.5 px-2 ${
                idx > 0 ? "border-l border-white/[0.07]" : ""
              }`}
            >
              <span className="font-mono-code text-[10px] tracking-[0.18em] text-[#71717a]">
                {track.label}
              </span>
              <span
                className={`font-mono-code text-xs sm:text-[13px] font-semibold ${track.accent}`}
              >
                {track.count}
              </span>
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
}
