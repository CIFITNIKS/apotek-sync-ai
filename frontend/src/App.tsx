import { useEffect, useState } from "react";
import type { Session } from "./api";
import { setUnauthorizedHandler } from "./api";
import { AppShell } from "./app/AppShell";
import { LoginForm } from "./features/auth/LoginForm";

const SESSION_STORAGE_KEY = "apoteksync.session";

function readStoredSession(): Session | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.accessToken || !parsed?.user?.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState<Session | null>(() => readStoredSession());
  const [sessionNotice, setSessionNotice] = useState("");

  function updateSession(next: Session | null) {
    setSession(next);
    try {
      if (next) {
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
      } else {
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Storage can be unavailable in private mode; the in-memory session still works.
    }
  }

  useEffect(() => {
    setUnauthorizedHandler(() => {
      updateSession(null);
      setSessionNotice("Sesi berakhir. Silakan masuk lagi.");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  if (!session) {
    return (
      <LoginForm
        notice={sessionNotice}
        onLogin={(nextSession) => {
          setSessionNotice("");
          updateSession(nextSession);
        }}
      />
    );
  }

  return (
    <AppShell
      session={session}
      onLogout={() => {
        setSessionNotice("");
        updateSession(null);
      }}
    />
  );
}
