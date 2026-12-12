import { Icon } from "../../components/atoms/Icon";
import { ChatPanel } from "../../components/organisms/ChatPanel";
import { useAiChat } from "../../hooks/useAiChat";

export function AiAssistantCard({ token }: { token: string }) {
  const chat = useAiChat(token);
  return (
    <section className="panel flex h-full min-h-[28rem] flex-col">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-light-primary/10 text-light-primary">
          <Icon name="ai" />
        </span>
        <div>
          <h3 className="panel-title">Tanya Asisten AI</h3>
          <p className="mt-1 text-sm text-light-on-surface-variant">
            Tanyakan omzet, stok, atau saran restock. Jawaban berdasarkan data apotek.
          </p>
        </div>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container px-2.5 py-1 text-[11px] font-semibold text-light-primary">
          <span className="size-1.5 rounded-full bg-success" />
          Online
        </span>
      </div>
      <div className="min-h-0 flex-1">
        <ChatPanel
          compact
          input={chat.input}
          isSending={chat.isSending}
          messages={chat.messages}
          quickPrompts={chat.quickPrompts}
          send={chat.send}
          setInput={chat.setInput}
        />
      </div>
    </section>
  );
}
