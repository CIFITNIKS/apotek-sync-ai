import { useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { api, type Session } from "../../api";
import { errorMessage } from "../../format";
import { Button } from "../../components/atoms/Button";
import { TextField } from "../../components/atoms/Field";
import { Notice } from "../../components/molecules/Notice";
import { AuthLayout } from "../../components/layouts/AuthLayout";
import { AuthCard } from "../../components/organisms/AuthCard";

export function LoginForm({
  onLogin,
  notice,
}: {
  onLogin: (session: Session) => void;
  notice?: string;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const reduce = useReducedMotion();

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
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
        className="w-full px-4 flex justify-center"
      >
        <AuthCard
          subtitle="Kelola penjualan, stok, dan laporan apotek dalam satu tempat."
          title="Masuk"
        >
          <form className="space-y-5" onSubmit={submit}>
            {notice ? <Notice tone="warning">{notice}</Notice> : null}
            <TextField
              autoComplete="username"
              label="Username"
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Masukkan username"
              required
              value={username}
            />
            <TextField
              autoComplete="current-password"
              label="Password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Masukkan password"
              required
              type="password"
              value={password}
            />
            {error ? <Notice tone="error">{error}</Notice> : null}
            <Button disabled={isSubmitting} fullWidth type="submit">
              {isSubmitting ? "Memeriksa..." : "Masuk"}
            </Button>
          </form>
        </AuthCard>
      </motion.div>
    </AuthLayout>
  );
}
