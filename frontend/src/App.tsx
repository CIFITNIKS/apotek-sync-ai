import { useState } from "react";
import type { Session } from "./api";
import { AppShell } from "./app/AppShell";
import { LoginForm } from "./features/auth/LoginForm";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);

  if (!session) {
    return <LoginForm onLogin={setSession} />;
  }

  return <AppShell session={session} onLogout={() => setSession(null)} />;
}
