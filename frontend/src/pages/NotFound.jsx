import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import LabyrinthCanvas from "../components/LabyrinthCanvas";
import Navbar from "../components/Navbar";

export default function NotFound() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "404 — Labyrinth";
  }, []);

  return (
    <div className="min-h-dvh relative flex flex-col justify-between overflow-hidden">
      <LabyrinthCanvas intensity="subtle" />
      <Navbar />

      <main className="relative z-10 flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="surface-card p-8 sm:p-10 max-w-md w-full text-center flex flex-col items-center gap-4 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(255,77,148,0.6), transparent)",
            }}
          />

          <span className="font-mono-code text-[11px] tracking-[0.22em] uppercase text-[#ff4d94]">
            404 · Not Found
          </span>

          <h1 className="m-0 flex flex-wrap items-baseline justify-center gap-x-2.5 leading-[1.0]">
            <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#fafafa] tracking-[-0.04em]">
              Page
            </span>
            <span className="font-serif-editorial text-4xl sm:text-[42px] text-[#d4ff00] leading-none">
              not found.
            </span>
          </h1>

          <p className="text-sm text-[#9ca0ab] leading-relaxed m-0 max-w-xs">
            That room code or link doesn&apos;t exist. Head back home to create
            or join a match.
          </p>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="btn-primary-volt py-3 px-6 text-sm mt-2 inline-flex items-center gap-2"
          >
            <span>Back to Home</span>
            <span aria-hidden="true">→</span>
          </button>
        </motion.div>
      </main>

      <footer className="relative z-10 w-full flex justify-center pb-6">
        <span className="font-mono-code text-[10px] tracking-[0.2em] uppercase text-[#5b5e68]">
          LABYRINTH · REAL-TIME CS ARENA
        </span>
      </footer>
    </div>
  );
}
