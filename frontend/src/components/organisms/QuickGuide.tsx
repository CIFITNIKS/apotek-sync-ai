import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "../atoms/Icon";

export type GuideRole = "pemilik" | "admin" | "kasir";

type GuideStep = {
  icon: IconName;
  title: string;
  detail: string;
  view?: string;
};

type GuideTab = {
  key: string;
  icon: IconName;
  label: string;
  detail: string;
};

type RoleGuide = {
  title: string;
  summary: string;
  badge: string;
  steps: GuideStep[];
  tabs: GuideTab[];
};

const ROLE_GUIDES: Record<GuideRole, RoleGuide> = {
  pemilik: {
    badge: "Panduan pemilik",
    title: "Baca usaha dan jaga stok dengan tenang",
    summary:
      "Dashboard pemilik merangkum omzet, HPP, laba kotor, dan saran restock. Semua angka utama berasal dari data transaksi yang tersimpan.",
    steps: [
      {
        icon: "chart",
        title: "Atur periode laporan",
        detail:
          "Di Dashboard, pilih satu tahun penuh atau rentang bulan lalu tekan Terapkan filter. Ringkasan, grafik, dan tabel ikut diperbarui.",
        view: "dashboard",
      },
      {
        icon: "receipt",
        title: "Periksa transaksi",
        detail:
          "Menu Penjualan menampilkan seluruh transaksi. Klik satu baris untuk melihat kasir, pembayaran, item, dan total.",
        view: "sales",
      },
      {
        icon: "inventory",
        title: "Awasi stok dan batch",
        detail:
          "Menu Stok & batch menunjukkan stok tersedia, batch FEFO, kedaluwarsa, serta pencatatan opname dengan alasan.",
        view: "stock",
      },
      {
        icon: "ai",
        title: "Tanya asisten AI",
        detail:
          "Tekan tombol AI di kanan bawah untuk bertanya stok, omzet, atau saran restock. Jawaban mengacu pada data API apotek.",
      },
    ],
    tabs: [
      {
        key: "dashboard",
        icon: "dashboard",
        label: "Dashboard",
        detail: "Omzet, laba kotor, margin, grafik bulanan, ekspor, dan saran restock.",
      },
      {
        key: "sales",
        icon: "history",
        label: "Penjualan",
        detail: "Riwayat seluruh transaksi selesai beserta detail item dan pembayaran.",
      },
      {
        key: "master",
        icon: "medication",
        label: "Master obat",
        detail: "Kelola kategori, pemasok, daftar obat, harga jual, dan riwayat harga.",
      },
      {
        key: "receipt",
        icon: "package",
        label: "Penerimaan",
        detail: "Catat faktur masuk, batch, jumlah, harga modal, dan tanggal kedaluwarsa.",
      },
      {
        key: "stock",
        icon: "inventory",
        label: "Stok & batch",
        detail: "Pantau stok per batch, expiry, pergerakan stok, dan penyesuaian opname.",
      },
      {
        key: "audit",
        icon: "shield",
        label: "Aktivitas",
        detail: "Jejak audit tindakan penting beserta pelaku, waktu, dan alasannya.",
      },
    ],
  },
  admin: {
    badge: "Panduan admin",
    title: "Kelola operasional harian tanpa bingung",
    summary:
      "Area admin berfokus pada stok menipis, batch mendekati kedaluwarsa, penerimaan barang, dan rekomendasi pengadaan. Laba dan HPP tetap khusus pemilik.",
    steps: [
      {
        icon: "alert",
        title: "Cek hal yang perlu perhatian",
        detail:
          "Dashboard admin menampilkan omzet bulan berjalan, transaksi, unit terjual, dan batch yang mendekati kedaluwarsa.",
        view: "dashboard",
      },
      {
        icon: "package",
        title: "Catat penerimaan barang",
        detail:
          "Menu Penerimaan menyimpan faktur pemasok beserta batch, jumlah, harga modal, dan expiry dalam satu formulir.",
        view: "receipt",
      },
      {
        icon: "warehouse",
        title: "Jaga akurasi stok",
        detail:
          "Gunakan Stok & batch untuk memeriksa stok per batch dan mencatat opname. Setiap selisih wajib memiliki alasan.",
        view: "stock",
      },
      {
        icon: "medication",
        title: "Rapikan master data",
        detail:
          "Menu Master obat mengelola kategori, pemasok, data obat, harga jual, dan riwayat perubahan harga.",
        view: "master",
      },
    ],
    tabs: [
      {
        key: "dashboard",
        icon: "dashboard",
        label: "Dashboard",
        detail: "Ringkasan operasional bulan ini, batch kedaluwarsa, dan saran restock.",
      },
      {
        key: "sales",
        icon: "history",
        label: "Penjualan",
        detail: "Riwayat transaksi seluruh apotek tanpa menampilkan harga modal/HPP.",
      },
      {
        key: "master",
        icon: "medication",
        label: "Master obat",
        detail: "Kelola kategori, pemasok, daftar obat, harga jual, dan riwayat harga.",
      },
      {
        key: "receipt",
        icon: "package",
        label: "Penerimaan",
        detail: "Catat barang masuk per faktur dan batch agar stok tetap akurat.",
      },
      {
        key: "stock",
        icon: "inventory",
        label: "Stok & batch",
        detail: "Periksa stok tersedia, batch FEFO, expiry, dan lakukan opname.",
      },
      {
        key: "audit",
        icon: "shield",
        label: "Aktivitas",
        detail: "Lihat jejak tindakan penting yang tercatat oleh sistem.",
      },
    ],
  },
  kasir: {
    badge: "Panduan kasir",
    title: "Alur cepat melayani transaksi",
    summary:
      "Tiga langkah utama: pilih obat, validasi keranjang dan pembayaran, lalu simpan dan cetak struk. Keranjang tetap tersimpan saat berpindah tab, dan struk bisa dicetak ulang dari Riwayat.",
    steps: [
      {
        icon: "cart",
        title: "Pilih obat ke keranjang",
        detail:
          "Klik kartu obat untuk menambah satu unit. Jumlah di keranjang bisa diubah dengan tombol minus dan plus.",
        view: "pos",
      },
      {
        icon: "landmark",
        title: "Validasi dan pilih pembayaran",
        detail:
          "Pilih Tunai, QRIS, Debit, atau Transfer. Tekan Validasi keranjang untuk memastikan stok dan total dihitung backend.",
        view: "pos",
      },
      {
        icon: "print",
        title: "Simpan dan cetak struk",
        detail:
          "Periksa ringkasan di panel kanan, lalu tekan Simpan & cetak struk. Struk langsung tampil dan siap dicetak.",
        view: "struk",
      },
      {
        icon: "history",
        title: "Buka riwayat untuk cetak ulang",
        detail:
          "Di menu Riwayat, klik transaksi lalu tekan Tampilkan struk untuk melihat dan mencetak ulang struk transaksi tersebut.",
        view: "history",
      },
    ],
    tabs: [
      {
        key: "pos",
        icon: "cart",
        label: "Transaksi",
        detail: "Pilih obat, atur keranjang, pilih metode pembayaran, lalu validasi.",
      },
      {
        key: "struk",
        icon: "receipt",
        label: "Struk",
        detail: "Struk transaksi terakhir tetap tersimpan selama tab browser masih terbuka.",
      },
      {
        key: "history",
        icon: "history",
        label: "Riwayat",
        detail: "Daftar transaksi milik Anda. Buka detail untuk melihat item dan struk ulang.",
      },
    ],
  },
};

export type QuickGuideProps = {
  open: boolean;
  role: GuideRole;
  activeView: string;
  onClose: () => void;
  onNavigate: (key: string) => void;
};

export function QuickGuide({ open, role, activeView, onClose, onNavigate }: QuickGuideProps) {
  const reduce = useReducedMotion();
  const guide = ROLE_GUIDES[role];

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          animate={{ opacity: 1 }}
          className="no-print fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.18 }}
        >
          <button
            aria-label="Tutup panduan"
            className="absolute inset-0 cursor-default bg-[#071f1c]/45 backdrop-blur-sm"
            onClick={onClose}
            type="button"
          />
          <motion.section
            animate={{ opacity: 1, y: 0, scale: 1 }}
            aria-labelledby="quick-guide-title"
            aria-modal="true"
            className="quick-guide relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-light-outline-variant/60 bg-light-surface-container-lowest p-5 shadow-[0_30px_80px_rgba(7,31,28,0.32)] sm:rounded-3xl sm:p-7"
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
            role="dialog"
            transition={{ duration: reduce ? 0 : 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-light-primary text-light-on-primary shadow-[0_10px_24px_rgba(13,90,80,0.28)]">
                  <Icon name="info" className="size-5" />
                </span>
                <div>
                  <p className="eyebrow">{guide.badge}</p>
                  <h2
                    className="mt-2 font-display text-[24px] font-bold leading-8 tracking-[-0.03em] text-light-on-surface"
                    id="quick-guide-title"
                  >
                    {guide.title}
                  </h2>
                </div>
              </div>
              <button
                aria-label="Tutup panduan"
                autoFocus
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-light-outline-variant/60 bg-light-surface-container-low text-light-on-surface-variant transition hover:bg-light-surface-container-high hover:text-light-on-surface"
                onClick={onClose}
                type="button"
              >
                <Icon className="size-4" name="close" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-6 text-light-on-surface-variant">{guide.summary}</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {guide.steps.map((step, index) => (
                <div className="guide-step" key={step.title}>
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
                      <Icon className="size-4" name={step.icon} />
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-light-outline">
                      Langkah {index + 1}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-light-on-surface">{step.title}</p>
                  <p className="mt-1 text-xs leading-5 text-light-on-surface-variant">
                    {step.detail}
                  </p>
                  {step.view ? (
                    <button
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-light-primary transition hover:gap-2.5"
                      onClick={() => {
                        if (step.view) {
                          onNavigate(step.view);
                          onClose();
                        }
                      }}
                      type="button"
                    >
                      Buka halaman
                      <Icon className="size-3.5" name="arrowRight" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-light-outline-variant/50 pt-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-light-outline">
                Menu di area Anda
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {guide.tabs.map((tab) => {
                  const active = tab.key === activeView;
                  return (
                    <button
                      className={[
                        "flex items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition",
                        active
                          ? "border-light-primary/35 bg-light-secondary-container/70 shadow-[0_8px_20px_rgba(13,90,80,0.08)]"
                          : "border-light-outline-variant/50 bg-light-surface-container-low hover:border-light-primary/30 hover:bg-light-surface-container",
                      ].join(" ")}
                      key={tab.key}
                      onClick={() => {
                        onNavigate(tab.key);
                        onClose();
                      }}
                      type="button"
                    >
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-light-surface-container-lowest text-light-primary shadow-sm">
                        <Icon className="size-4" name={tab.icon} />
                      </span>
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-light-on-surface">
                          {tab.label}
                          {active ? (
                            <span className="rounded-full bg-light-primary px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-light-on-primary">
                              Sedang dibuka
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block text-xs leading-5 text-light-on-surface-variant">
                          {tab.detail}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs leading-5 text-light-on-surface-variant">
                Tekan Esc atau tombol tutup kapan saja untuk kembali bekerja.
              </p>
              <button className="button-primary" onClick={onClose} type="button">
                Mengerti, mulai bekerja
              </button>
            </div>
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
