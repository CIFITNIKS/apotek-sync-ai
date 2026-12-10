import { useState, type FormEvent } from "react";
import { api, type Session } from "../../api";
import { errorMessage } from "../../format";
import { Button } from "../../components/atoms/Button";
import { TextField } from "../../components/atoms/Field";
import { Notice } from "../../components/molecules/Notice";
import { AuthLayout } from "../../components/layouts/AuthLayout";
import { AuthCard } from "../../components/organisms/AuthCard";

export function LoginForm({ onLogin }: { onLogin: (session: Session) => void }) {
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
    <AuthLayout>
      <AuthCard
        subtitle="Masuk untuk mengelola transaksi dan persediaan apotek."
        title="ApotekSync AI"
      >
        <p className="eyebrow mb-4">A26-CS239 · Apotek Gen Z</p>
        <form className="space-y-5" onSubmit={submit}>
          <TextField
            autoComplete="username"
            label="Username"
            onChange={(event) => setUsername(event.target.value)}
            required
            value={username}
          />
          <TextField
            autoComplete="current-password"
            label="Password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          {error ? <Notice tone="error">{error}</Notice> : null}
          <Button disabled={isSubmitting} fullWidth type="submit">
            {isSubmitting ? "Memeriksa..." : "Masuk"}
          </Button>
        </form>
        <p className="mt-6 text-xs leading-5 text-light-on-surface-variant">
          Token hanya disimpan selama halaman ini terbuka. Akun uji lokal: owner/admin/kasir
          (password 12345).
        </p>
      </AuthCard>
    </AuthLayout>
  );
}
