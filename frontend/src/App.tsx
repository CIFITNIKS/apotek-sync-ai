import { useState, type FormEvent } from "react";
import { api, type Session } from "./api";
import Dashboard from "./features/dashboard/Dashboard";
import CashierPanel from "./features/sales/CashierPanel";
import { errorMessage } from "./format";
import ManagerPanel from "./features/inventory/ManagerPanel";

function LoginForm({ onLogin }: { onLogin: (session: Session) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      onLogin(await api.login(username, password));
    } catch (loginError) {
      setError(errorMessage(loginError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">
          A26-CS239 · Apotek Gen Z
        </p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">ApotekSync AI</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Masuk untuk mengelola transaksi dan persediaan apotek.
        </p>
        <form className="mt-8 space-y-5" onSubmit={submit}>
          <label className="block text-sm font-semibold text-slate-700">
            Username
            <input
              autoComplete="username"
              className="field mt-2"
              onChange={(event) => setUsername(event.target.value)}
              required
              value={username}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Password
            <input
              autoComplete="current-password"
              className="field mt-2"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          {error ? <p className="notice-error">{error}</p> : null}
          <button className="button-primary w-full" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Memeriksa..." : "Masuk"}
          </button>
        </form>
        <p className="mt-6 text-xs leading-5 text-slate-500">
          Token hanya disimpan selama halaman ini terbuka. Akun tidak dibuat oleh seed sintetis.
        </p>
      </section>
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<"dashboard" | "kerja">("dashboard");

  if (!session) {
    return <LoginForm onLogin={setSession} />;
  }

  const isCashier = session.user.role === "kasir";
  const roleName = isCashier ? "Kasir" : session.user.role === "pemilik" ? "Pemilik" : "Admin";

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
              A26-CS239 · Apotek Gen Z
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight">ApotekSync AI</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{session.user.name}</p>
              <p className="text-xs capitalize text-slate-500">{roleName}</p>
            </div>
            {!isCashier && view === "dashboard" ? (
              <button
                className="button-secondary"
                onClick={() => setView("kerja")}
                type="button"
              >
                Kelola operasional
              </button>
            ) : null}
            <button
              className="button-secondary"
              onClick={() => {
                setSession(null);
                setView("dashboard");
              }}
              type="button"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>
      {view === "dashboard" ? (
        <Dashboard
          role={session.user.role}
          token={session.accessToken}
          onNewSale={() => setView("kerja")}
        />
      ) : (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <button
            className="button-secondary mb-6"
            onClick={() => setView("dashboard")}
            type="button"
          >
            Kembali ke dashboard
          </button>
          {isCashier ? (
            <CashierPanel token={session.accessToken} />
          ) : (
            <ManagerPanel token={session.accessToken} />
          )}
        </main>
      )}
      <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs leading-5 text-slate-500 sm:px-6 lg:px-8">
        Data demo yang ditandai SINTETIS bukan data aktual Apotek Gen Z. AI belum terhubung dan
        aplikasi tidak memberikan saran diagnosis, terapi, atau dosis.
      </footer>
    </div>
  );
}
