import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  api,
  type Medicine,
  type SaleCartItem,
  type SaleReceipt,
  type ValidatedCart,
} from "../../api";
import { errorMessage, formatCurrency } from "../../format";

export default function CashierPanel({ token }: { token: string }) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [medicineId, setMedicineId] = useState("");
  const [qty, setQty] = useState(1);
  const [cart, setCart] = useState<SaleCartItem[]>([]);
  const [preview, setPreview] = useState<ValidatedCart | null>(null);
  const [receipt, setReceipt] = useState<SaleReceipt | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    api
      .listMedicines(token)
      .then((result) => {
        if (isCurrent) {
          setMedicines(result.items.filter((medicine) => medicine.isActive));
        }
      })
      .catch((loadError: unknown) => {
        if (isCurrent) {
          setError(errorMessage(loadError));
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [token]);

  function invalidatePreview() {
    setPreview(null);
    setReceipt(null);
    setSuccess("");
    idempotencyKeyRef.current = null;
  }

  function addToCart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const currentQty = cart.find((item) => item.medicineId === medicineId)?.qty ?? 0;
    if (currentQty + qty > 100) {
      setError("Jumlah obat yang sama tidak boleh lebih dari 100 unit per transaksi.");
      return;
    }

    setCart((current) => {
      const existing = current.find((item) => item.medicineId === medicineId);
      if (existing) {
        return current.map((item) =>
          item.medicineId === medicineId ? { ...item, qty: item.qty + qty } : item,
        );
      }
      return [...current, { medicineId, qty }];
    });
    invalidatePreview();
    setQty(1);
  }

  function updateQty(id: string, nextQty: number) {
    if (!Number.isInteger(nextQty) || nextQty < 1 || nextQty > 100) {
      return;
    }
    setCart((current) =>
      current.map((item) => (item.medicineId === id ? { ...item, qty: nextQty } : item)),
    );
    invalidatePreview();
  }

  function removeFromCart(id: string) {
    setCart((current) => current.filter((item) => item.medicineId !== id));
    invalidatePreview();
  }

  async function validateCart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      setPreview(await api.validateSale(token, cart));
    } catch (validationError) {
      setPreview(null);
      setError(errorMessage(validationError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitSale() {
    if (!preview || cart.length === 0) {
      return;
    }
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    idempotencyKeyRef.current ??= crypto.randomUUID();
    try {
      const createdReceipt = await api.createSale(token, idempotencyKeyRef.current, cart);
      setReceipt(createdReceipt);
      setCart([]);
      setPreview(null);
      idempotencyKeyRef.current = null;
      setSuccess("Transaksi berhasil disimpan dan stok diperbarui.");
    } catch (saleError) {
      setError(errorMessage(saleError));
    } finally {
      setIsSubmitting(false);
    }
  }

  const medicineById = new Map(medicines.map((medicine) => [medicine.id, medicine]));

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-semibold text-emerald-700">Kasir</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">Transaksi penjualan</h2>
        <p className="mt-2 text-sm text-slate-600">
          Harga dihitung backend; stok dikurangi dengan FEFO saat transaksi disimpan.
        </p>
      </div>
      {error ? (
        <p className="notice-error mb-4" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="notice-success mb-4" role="status">
          {success}
        </p>
      ) : null}
      {isLoading ? <p className="mb-4 text-sm text-slate-500">Memuat katalog obat...</p> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <div className="panel">
          <h3 className="panel-title">Keranjang</h3>
          <form
            className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_auto]"
            onSubmit={addToCart}
          >
            <label className="field-label">
              Obat
              <select
                className="field"
                onChange={(event) => setMedicineId(event.target.value)}
                required
                value={medicineId}
              >
                <option value="">Pilih obat</option>
                {medicines.map((medicine) => (
                  <option key={medicine.id} value={medicine.id}>
                    {medicine.name} — {formatCurrency(medicine.sellingPrice)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Jumlah
              <input
                className="field"
                max="100"
                min="1"
                onChange={(event) => setQty(Number(event.target.value))}
                required
                type="number"
                value={qty}
              />
            </label>
            <button className="button-secondary self-end" disabled={!medicineId} type="submit">
              Tambah
            </button>
          </form>

          <div className="mt-6 overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Obat</th>
                  <th>Jumlah</th>
                  <th>Harga</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {cart.map((item) => {
                  const medicine = medicineById.get(item.medicineId);
                  return (
                    <tr key={item.medicineId}>
                      <td className="font-semibold">{medicine?.name ?? "Obat tidak ditemukan"}</td>
                      <td>
                        <input
                          aria-label={`Jumlah ${medicine?.name ?? "obat"}`}
                          className="field w-20"
                          max="100"
                          min="1"
                          onChange={(event) =>
                            updateQty(item.medicineId, Number(event.target.value))
                          }
                          type="number"
                          value={item.qty}
                        />
                      </td>
                      <td>{formatCurrency(medicine?.sellingPrice ?? 0)}</td>
                      <td className="text-right">
                        <button
                          aria-label={`Hapus ${medicine?.name ?? "obat"} dari keranjang`}
                          className="text-sm font-semibold text-rose-700 hover:text-rose-900"
                          onClick={() => removeFromCart(item.medicineId)}
                          type="button"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {cart.length === 0 ? (
                  <tr>
                    <td className="py-6 text-center text-slate-500" colSpan={4}>
                      Keranjang masih kosong.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <p className="text-sm text-slate-600">
              {cart.length} jenis obat · total final dihitung backend
            </p>
            <form onSubmit={validateCart}>
              <button
                className="button-primary"
                disabled={cart.length === 0 || isSubmitting}
                type="submit"
              >
                {isSubmitting ? "Memvalidasi..." : "Validasi keranjang"}
              </button>
            </form>
          </div>
        </div>

        <aside className="space-y-5">
          {preview ? (
            <section className="panel">
              <h3 className="panel-title">Ringkasan validasi</h3>
              <ul className="mt-4 space-y-3">
                {preview.items.map((item) => (
                  <li className="flex justify-between gap-3 text-sm" key={item.medicineId}>
                    <span>
                      {medicineById.get(item.medicineId)?.name ?? "Obat"} × {item.qty}
                    </span>
                    <span className="font-semibold">{formatCurrency(item.subtotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-slate-200 pt-4">
                <span className="font-semibold">Total</span>
                <span className="text-lg font-bold">{formatCurrency(preview.total)}</span>
              </div>
              <button
                className="button-primary mt-5 w-full"
                disabled={isSubmitting}
                onClick={submitSale}
                type="button"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan penjualan"}
              </button>
              <p className="mt-3 text-xs leading-5 text-slate-500">
                Jika request gagal karena koneksi, coba lagi tanpa mengubah keranjang agar
                Idempotency-Key tetap sama.
              </p>
            </section>
          ) : null}

          {receipt ? (
            <section className="panel border-emerald-200">
              <p className="text-sm font-semibold text-emerald-700">Transaksi tersimpan</p>
              <h3 className="mt-1 panel-title">Struk penjualan</h3>
              <p className="mt-3 text-sm text-slate-600">No. {receipt.invoiceNo}</p>
              <p className="mt-4 text-2xl font-bold">{formatCurrency(receipt.total)}</p>
            </section>
          ) : null}
        </aside>
      </div>
    </section>
  );
}
