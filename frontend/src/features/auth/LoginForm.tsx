import { useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { api, type Session } from "../../api";
import { errorMessage } from "../../format";
import { Button } from "../../components/atoms/Button";
import { TextField } from "../../components/atoms/Field";
import { Icon } from "../../components/atoms/Icon";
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
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const reduce = useReducedMotion();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      onLogin(await api.login(username.trim(), password));
    } catch (loginError) {
      setError(errorMessage(loginError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
        className="w-full"
      >
        <AuthCard
          subtitle="Masuk dengan akun apotek untuk melanjutkan pekerjaan sesuai peran Anda."
          title="Selamat datang kembali"
        >
          <form className="space-y-4" onSubmit={submit}>
            {notice ? <Notice tone="warning">{notice}</Notice> : null}
            <TextField
              autoComplete="username"
              autoFocus
              label="Username"
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Masukkan username"
              required
              value={username}
            />
            <label className="field-label" htmlFor="login-password">
              <span className="flex items-center justify-between gap-3">
                <span>Password</span>
                <span className="text-[11px] font-medium normal-case text-light-on-surface-variant">
                  Wajib diisi
                </span>
              </span>
              <span className="relative block">
                <input
                  autoComplete="current-password"
                  className="field pr-12"
                  id="login-password"
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan password"
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                />
                <button
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-light-on-surface-variant transition hover:bg-light-surface-container-high hover:text-light-primary"
                  onClick={() => setShowPassword((current) => !current)}
                  type="button"
                >
                  <Icon className="size-[18px]" name={showPassword ? "eyeOff" : "eye"} />
                </button>
              </span>
            </label>
            {error ? <Notice tone="error">{error}</Notice> : null}
            <Button className="mt-2 py-3" disabled={isSubmitting} fullWidth type="submit">
              {isSubmitting ? (
                <>
                  <Icon className="size-4 animate-spin" name="loader" />
                  Memeriksa...
                </>
              ) : (
                <>
                  Masuk ke dashboard
                  <Icon className="size-4" name="arrowRight" />
                </>
              )}
            </Button>
          </form>
          <p className="mt-6 text-center text-xs leading-5 text-light-on-surface-variant">
            Hubungi pemilik atau admin jika Anda belum memiliki akses.
          </p>
        </AuthCard>
      </motion.div>
    </AuthLayout>
  );
}
