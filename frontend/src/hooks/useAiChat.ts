
import { useCallback, useState } from "react";
import { api, type AiChatResponse } from "../api";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  tone?: "normal" | "warning" | "muted";
};

const quickPrompts = [
  "Halo, apa kabar?",
  "Ringkas penjualan hari ini",
  "Ringkas tren penjualan bulanan",
  "Produk apa yang paling laris?",
  "Obat apa yang perlu dipesan?",
];

function friendly(
  response: AiChatResponse,
): { text: string; tone: ChatMessage["tone"] } {
  if (response.status === "success") {
    return {
      text: response.answer ?? "Pertanyaan berhasil diproses.",
      tone: "normal",
    };
  }

  switch (response.status) {
    case "unsupported":
    case "out_of_scope":
      return {
        text:
          response.answer ??
          response.message ??
          "Maaf, saya hanya membantu pertanyaan operasional apotek, bukan diagnosis atau dosis obat.",
        tone: "warning",
      };

    case "clarification":
    case "low_confidence":
      return {
        text:
          response.answer ??
          response.message ??
          "Saya kurang yakin. Coba pertanyaan yang lebih spesifik ya.",
        tone: "warning",
      };

    case "not_implemented":
      return {
        text:
          response.answer ??
          response.message ??
          "Fitur untuk pertanyaan tersebut belum tersedia.",
        tone: "muted",
      };

    case "service_unavailable":
      return {
        text:
          response.message ??
          "Layanan asisten AI sedang tidak dapat dihubungi. Coba lagi nanti.",
        tone: "muted",
      };

    case "timeout":
      return {
        text:
          response.message ??
          "Layanan analisis sedang sibuk, coba lagi sebentar.",
        tone: "muted",
      };

    case "empty_data":
      return {
        text:
          response.answer ??
          response.message ??
          "Data yang dibutuhkan belum tersedia.",
        tone: "muted",
      };

    case "error":
      return {
        text:
          response.answer ??
          response.message ??
          "Terjadi kesalahan saat memproses pertanyaan.",
        tone: "muted",
      };

    default:
      return {
        text: "Maaf, terjadi kendala saat memproses pertanyaan.",
        tone: "muted",
      };
  }
}

export function useAiChat(token: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Halo! Saya asisten analitik ApotekSync. Tanyakan tren penjualan, produk terlaris, atau rekomendasi pengadaan berdasarkan data historis.",
      tone: "normal",
    },
  ]);

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  const send = useCallback(
    async (questionRaw?: string) => {
      const question = (questionRaw ?? input).trim();

      if (!question || isSending) return;

      setInput("");

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        text: question,
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);

      try {
        const res = await api.askAi(token, question);
        const out = friendly(res);

        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text: out.text,
            tone: out.tone,
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text:
              err instanceof Error
                ? err.message
                : "Gagal menghubungi asisten AI.",
            tone: "warning",
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [input, isSending, token],
  );

  return {
    messages,
    input,
    setInput,
    isSending,
    send,
    quickPrompts,
  };
}
