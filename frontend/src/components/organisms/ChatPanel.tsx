
import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Icon } from "../atoms/Icon";
import type { ChatMessage } from "../../hooks/useAiChat";

type Props = {
  messages: ChatMessage[];
  input: string;
  setInput: (v: string) => void;
  isSending: boolean;
  send: (q?: string) => void;
  quickPrompts: string[];
  compact?: boolean;
};

export function ChatPanel({
  messages,
  input,
  setInput,
  isSending,
  send,
  quickPrompts,
  compact,
}: Props) {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isSending]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={[
          "flex-1 space-y-3 overflow-y-auto pr-1",
          compact ? "max-h-72" : "max-h-[26rem]",
        ].join(" ")}
      >
        {messages.map((m) => {
          const isUser = m.role === "user";

          return (
            <div
              key={m.id}
              className={[
                "flex",
                isUser ? "justify-end" : "justify-start",
              ].join(" ")}
            >
              <div
                className={[
                  "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-6",
                  isUser
                    ? "rounded-br-md bg-light-primary text-light-on-primary"
                    : m.tone === "warning"
                      ? "rounded-bl-md bg-light-error-container text-light-on-error-container"
                      : m.tone === "muted"
                        ? "rounded-bl-md bg-light-surface-container-high text-light-on-surface-variant"
                        : "rounded-bl-md bg-light-surface-container-low text-light-on-surface",
                ].join(" ")}
              >
                {isUser ? (
                  <div className="whitespace-pre-wrap">
                    {m.text}
                  </div>
                ) : (
                  <div className="chat-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {m.text}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isSending ? (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-light-surface-container-low px-4 py-3">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="inline-block size-1.5 rounded-full bg-light-primary/60"
                  style={{
                    animation: `typing-bounce 1s ${i * 0.15}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        ) : null}

        <div ref={endRef} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {quickPrompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => send(p)}
            className="rounded-full border border-light-outline-variant/70 bg-light-surface-container-low px-3 py-1.5 text-[11px] font-semibold text-light-on-surface-variant transition hover:border-light-primary/40 hover:bg-light-secondary-container hover:text-light-primary"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        className="mt-3 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label className="sr-only" htmlFor="ai-chat-input">
          Pertanyaan
        </label>

        <input
          id="ai-chat-input"
          className="field min-w-0 flex-1"
          placeholder="Tanya apa saja... stok, omzet, atau sekadar sapa"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isSending}
        />

        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md bg-light-primary text-light-on-primary shadow-sm transition hover:bg-light-primary-container disabled:opacity-50"
          aria-label="Kirim"
        >
          {isSending ? (
            <Icon name="loader" className="size-5 animate-spin" />
          ) : (
            <Icon name="send" className="size-5" />
          )}
        </button>
      </form>

      <p className="mt-2 text-[11px] leading-4 text-light-on-surface-variant">
        <span className="font-semibold text-light-primary">Catatan:</span>{" "}
        Bisa ngobrol santai, tapi untuk data aku pakai data apotek. Bukan diagnosis/dosis.
      </p>
    </div>
  );
}
