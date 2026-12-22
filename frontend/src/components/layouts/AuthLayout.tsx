import type { ReactNode } from "react";
import { Icon } from "../atoms/Icon";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-shell flex min-h-screen items-center justify-center px-4 py-6 sm:px-6 lg:px-8">
      <div className="auth-card grid w-full max-w-5xl overflow-hidden rounded-[30px] border border-light-outline-variant/50 bg-light-surface-container-lowest">
        <aside className="auth-hero relative hidden flex-col justify-between overflow-hidden bg-light-primary p-10 text-light-on-primary lg:flex">
          <div
            aria-hidden="true"
            className="auth-orb pointer-events-none absolute -right-24 -top-24 size-72 rounded-full border border-white/15 bg-white/[0.035] shadow-[inset_0_0_60px_rgba(255,255,255,0.08)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-16 size-80 rounded-full bg-white/5"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-12 top-1/2 size-40 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.16),transparent_68%)] blur-2xl"
          />
          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-white/12 text-white ring-1 ring-white/20">
                <Icon className="size-5" name="medication" />
              </span>
              <div>
                <p className="font-display text-lg font-bold leading-none">ApotekSync AI</p>
                <p className="mt-1 text-xs text-white/65">Apotek Gen Z</p>
              </div>
            </div>
            <h1 className="mt-16 max-w-sm font-display text-[34px] font-bold leading-[1.15] tracking-[-0.04em]">
              Operasional apotek, lebih tenang dan terarah.
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/70">
              Pantau stok, catat penjualan, dan baca performa usaha dari satu ruang kerja yang rapi.
            </p>
          </div>
          <ul className="relative mt-12 space-y-3 text-sm text-white/80">
            {[
              ["inventory", "Stok batch dan kedaluwarsa terpantau"],
              ["cart", "Kasir cepat dengan validasi keranjang"],
              ["chart", "Laporan omzet dan laba lebih jelas"],
            ].map(([icon, label]) => (
              <li className="flex items-center gap-3" key={label}>
                <span className="flex size-8 items-center justify-center rounded-xl bg-white/10 text-white">
                  <Icon className="size-4" name={icon} />
                </span>
                {label}
              </li>
            ))}
          </ul>
          <p className="relative mt-10 text-[11px] text-white/45">
            Data operasional apotek · akses sesuai peran pengguna
          </p>
        </aside>
        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
          <div className="w-full max-w-sm">{children}</div>
        </section>
      </div>
    </main>
  );
}
