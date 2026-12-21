import { useEffect, useState } from "react";
import type { Session } from "./api";
import { setUnauthorizedHandler } from "./api";
import { AppShell } from "./app/AppShell";
import { LoginForm } from "./features/auth/LoginForm";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionNotice, setSessionNotice] = useState("");

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null);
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
          setSession(nextSession);
        }}
      />
    );
  }

  return (
    <AppShell
      session={session}
      onLogout={() => {
        setSessionNotice("");
        setSession(null);
      }}
    />
  );
}
