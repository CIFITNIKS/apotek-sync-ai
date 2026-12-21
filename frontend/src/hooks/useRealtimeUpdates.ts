import { useEffect, useRef, useState } from "react";
import { connectRealtimeEvents, notifyUnauthorized } from "../api";

export const DATA_UPDATED_EVENT = "apotek-sync:data-updated";

type ConnectionStatus = "connected" | "reconnecting";
type RefreshCallback = () => void | Promise<void>;

export function useRealtimeUpdates(token: string): ConnectionStatus {
  const [status, setStatus] = useState<ConnectionStatus>("reconnecting");

  useEffect(() => {
    let active = true;
    let retryTimer: number | undefined;
    let resumeRetry: (() => void) | undefined;
    let retryDelayMs = 1_000;
    let controller: AbortController | undefined;

    async function connect() {
      while (active) {
        controller = new AbortController();
        try {
          const response = await connectRealtimeEvents(token, controller.signal);
          if (response.status === 401) {
            notifyUnauthorized();
            return;
          }
          if (!response.ok || !response.body) {
            throw new Error(`Realtime connection failed (HTTP ${response.status})`);
          }

          setStatus("connected");
          window.dispatchEvent(new Event(DATA_UPDATED_EVENT));
          retryDelayMs = 1_000;

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (active) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            let separator = /\r?\n\r?\n/.exec(buffer);
            while (separator) {
              const frame = buffer.slice(0, separator.index);
              buffer = buffer.slice(separator.index + separator[0].length);
              if (frame.split(/\r?\n/).includes("event: data-updated")) {
                window.dispatchEvent(new Event(DATA_UPDATED_EVENT));
              }
              separator = /\r?\n\r?\n/.exec(buffer);
            }
          }
        } catch {
          if (!active) break;
        }

        if (!active) break;
        setStatus("reconnecting");
        await new Promise<void>((resolve) => {
          resumeRetry = resolve;
          retryTimer = window.setTimeout(resolve, retryDelayMs);
        });
        retryDelayMs = Math.min(retryDelayMs * 2, 15_000);
      }
    }

    void connect();
    return () => {
      active = false;
      controller?.abort();
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      resumeRetry?.();
    };
  }, [token]);

  return status;
}

export function useRealtimeRefresh(refresh: RefreshCallback): void {
  const refreshRef = useRef(refresh);
  const lastRefreshAt = useRef(0);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    function refreshWhenVisible() {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastRefreshAt.current < 300) return;
      lastRefreshAt.current = now;
      void (async () => {
        try {
          await refreshRef.current();
        } catch (error: unknown) {
          console.error("Failed to refresh live data", error);
        }
      })();
    }

    window.addEventListener(DATA_UPDATED_EVENT, refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener(DATA_UPDATED_EVENT, refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);
}
