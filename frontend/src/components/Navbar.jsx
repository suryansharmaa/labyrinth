import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

/**
 * Refined Matte-Carbon Dynamic Island Navigation Capsule
 */
export default function Navbar({
  roomCode,
  connectionStatus,
  userName,
  lockBrand = false,
  onLeave,
  isLeaving = false,
}) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full flex justify-center px-4 pt-5 pb-2 pointer-events-none">
      <motion.nav
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-auto inline-flex items-center gap-3.5 px-3 py-1.5 rounded-full border border-white/[0.09] bg-[#111115]/85 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_16px_40px_rgba(0,0,0,0.65)]"
      >
        {/* Brand emblem matching the favicon */}
        <button
          type="button"
          onClick={() => {
            if (onLeave) {
              onLeave();
            } else if (!lockBrand) {
              navigate("/");
            }
          }}
          disabled={lockBrand && !onLeave}
          title={onLeave ? "Leave room and return home" : "Return home"}
          className={`flex items-center gap-2.5 pl-0.5 pr-1 bg-transparent border-0 ${
            lockBrand && !onLeave ? "cursor-default" : "cursor-pointer"
          }`}
        >
          <span className="w-6 h-6 rounded-full bg-[#0c0a1d] border border-[#d4ff00]/60 flex items-center justify-center shrink-0">
            <svg width="13" height="13" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path
                d="M7 10V7h18v18H7v-7h5v3h8V11H11v4h5v2"
                stroke="#ccff00"
                strokeWidth="2.6"
                strokeLinecap="square"
              />
              <circle cx="16" cy="16" r="2.5" fill="#ff2e93" />
            </svg>
          </span>
          <span className="font-display font-bold text-xs tracking-[0.1em] uppercase text-[#fafafa]">
            Labyrinth
          </span>
        </button>

        <span className="w-px h-3.5 bg-white/[0.1]" aria-hidden="true" />

        {/* Home default telemetry */}
        {!roomCode && (
          <div className="flex items-center gap-2 pr-1.5 text-[11px] font-mono-code text-[#8f929c]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#d4ff00]" />
            <span className="text-[#e4e4e7]">25 CS ROUNDS</span>
          </div>
        )}

        {/* Active Room Telemetry */}
        {roomCode && (
          <div className="flex items-center gap-2 pr-0.5">
            {connectionStatus && (
              <span
                title={
                  connectionStatus === "connected"
                    ? "Live sync connected"
                    : "Reconnecting..."
                }
                className={`w-1.5 h-1.5 rounded-full ${
                  connectionStatus === "connected"
                    ? "bg-[#34d399]"
                    : "bg-[#fbbf24] animate-pulse"
                }`}
              />
            )}

            <button
              type="button"
              onClick={handleCopyCode}
              title="Click to copy room code"
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-colors cursor-pointer text-[11px] font-mono-code"
            >
              <span className="font-semibold tracking-[0.18em] text-[#fafafa]">
                {roomCode}
              </span>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full transition-colors ${
                  copied
                    ? "bg-[#d4ff00] text-[#09090b]"
                    : "text-[#8f929c]"
                }`}
              >
                {copied ? "Copied" : "Copy"}
              </span>
            </button>

            {userName && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.06] text-[11px] font-medium text-[#d4d4d8]">
                {userName}
              </span>
            )}

            {onLeave && (
              <button
                type="button"
                onClick={onLeave}
                disabled={isLeaving}
                title="Leave room"
                className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#ff4d94]/10 hover:bg-[#ff4d94]/20 border border-[#ff4d94]/30 text-[11px] font-mono-code font-semibold text-[#ff85b3] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isLeaving ? "Leaving..." : "Leave"}
              </button>
            )}
          </div>
        )}
      </motion.nav>
    </header>
  );
}
