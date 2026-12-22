import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "../atoms/Icon";
import { ChatPanel } from "./ChatPanel";
import { useAiChat } from "../../hooks/useAiChat";

export function ChatBubble({ token }: { token: string }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const chat = useAiChat(token);

  return (
    <div className="chat-float no-print fixed bottom-[calc(7rem_+_env(safe-area-inset-bottom))] right-4 z-50 md:bottom-6 md:right-6">
      <AnimatePresence>
        {open ? (
          <motion.div
            key="panel"
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="mb-3 flex h-[min(34rem,calc(100dvh_-_13rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-light-outline-variant/60 bg-light-surface-container-lowest shadow-[0_20px_50px_rgba(0,73,65,0.18)]"
          >
            <div className="flex items-center gap-3 border-b border-light-outline-variant/50 bg-light-surface-container-low px-4 py-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-light-primary text-light-on-primary">
                <Icon name="ai" className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-light-on-surface">Asisten AI</p>
                <p className="text-[11px] text-light-on-surface-variant">
                  Tanya stok, omzet, atau saran
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex size-8 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container-high"
                aria-label="Tutup chat"
              >
                <Icon name="close" className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 p-3">
              <ChatPanel {...chat} compact />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={reduce ? undefined : { scale: 1.04 }}
        whileTap={reduce ? undefined : { scale: 0.96 }}
        className="relative ml-auto flex size-14 items-center justify-center rounded-full bg-light-primary text-light-on-primary shadow-[0_12px_28px_rgba(0,73,65,0.32)]"
        aria-label={open ? "Tutup asisten AI" : "Buka asisten AI"}
        aria-expanded={open}
      >
        {!open ? (
          <span
            className="absolute inset-0 rounded-full bg-light-primary"
            style={{ animation: "pulse-ring 2.2s ease-out infinite" }}
          />
        ) : null}
        <Icon name={open ? "close" : "ai"} className="relative size-6" />
      </motion.button>
    </div>
  );
}
