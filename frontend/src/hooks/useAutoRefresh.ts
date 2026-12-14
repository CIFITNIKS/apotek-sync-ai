import { useEffect, useRef } from "react";
import { useRealtimeRefresh } from "./useRealtimeUpdates";

export const AUTO_REFRESH_INTERVAL_MS = 5_000;

type RefreshCallback = () => void | Promise<void>;

export function useAutoRefresh(
  refresh: RefreshCallback,
  intervalMs = AUTO_REFRESH_INTERVAL_MS,
): void {
  const refreshRef = useRef(refresh);
  const isRefreshing = useRef(false);
  const isMounted = useRef(false);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  async function refreshIfVisible() {
    if (!isMounted.current || document.visibilityState !== "visible" || isRefreshing.current) {
      return;
    }

    isRefreshing.current = true;
    try {
      await refreshRef.current();
    } catch (error: unknown) {
      console.error("Automatic refresh failed", error);
    } finally {
      isRefreshing.current = false;
    }
  }

  useRealtimeRefresh(refreshIfVisible);

  useEffect(() => {
    const timer = window.setInterval(() => void refreshIfVisible(), intervalMs);
    const refreshOnVisible = () => void refreshIfVisible();

    document.addEventListener("visibilitychange", refreshOnVisible);
    window.addEventListener("focus", refreshOnVisible);
    window.addEventListener("online", refreshOnVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshOnVisible);
      window.removeEventListener("focus", refreshOnVisible);
      window.removeEventListener("online", refreshOnVisible);
    };
  }, [intervalMs]);
}
