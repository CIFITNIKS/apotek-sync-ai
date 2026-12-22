import { useCallback, useEffect, useState } from "react";
import { api, type RestockItem } from "../../api";
import { errorMessage } from "../../format";
import { Icon } from "../../components/atoms/Icon";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";

export function RestockCard({ token }: { token: string }) {
  const [items, setItems] = useState<RestockItem[]>([]);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRecommendations = useCallback(
    async (showLoading: boolean) => {
      if (showLoading) {
        setLoading(true);
      }
      try {
        const result = await api.getRestockRecommendations(token);
        setAvailable(result.available);
        setItems(result.items);
        setError("");
      } catch (loadError: unknown) {
        setError(errorMessage(loadError));
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    },
    [token],
  );

  useEffect(() => {
    void loadRecommendations(true);
  }, [loadRecommendations]);

  useAutoRefresh(() => (loading ? undefined : loadRecommendations(false)));

  return (
    <section className="panel">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
          <Icon name="package" />
        </span>
        <div>
          <h3 className="panel-title">Saran restock bulan depan</h3>
          <p className="mt-1 text-sm text-light-on-surface-variant">
            Perkiraan kebutuhan bulan depan berdasarkan rata-rata penjualan 30 hari dan stok
            tersedia.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-10 w-5/6" />
        </div>
      ) : null}
      {error ? (
        <p className="notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {!loading && !error && available === false ? (
        <p className="rounded-xl bg-light-surface-container-low p-4 text-sm text-light-on-surface-variant">
          Belum ada rekomendasi restock (data analitik belum tersedia).
        </p>
      ) : null}
      {!loading && !error && available && items.length === 0 ? (
        <p className="rounded-xl bg-light-surface-container-low p-4 text-sm text-light-on-surface-variant">
          Stok aman. Tidak ada obat yang perlu direstock saat ini.
        </p>
      ) : null}
      {!loading && !error && items.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="data-table min-w-[28rem]">
            <thead>
              <tr>
                <th>Obat</th>
                <th>Stok</th>
                <th>Cukup untuk</th>
                <th>Saran restock</th>
              </tr>
            </thead>
            <tbody>
              {items.slice(0, 8).map((item) => (
                <tr key={item.medicineId}>
                  <td className="font-semibold">{item.medicineName}</td>
                  <td>{item.availableStock}</td>
                  <td>
                    {item.daysOfCover === null ? (
                      <span className="text-light-on-surface-variant">-</span>
                    ) : (
                      <span className={item.daysOfCover <= 7 ? "font-semibold text-warning" : ""}>
                        {new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(
                          item.daysOfCover,
                        )}{" "}
                        hari
                      </span>
                    )}
                  </td>
                  <td>
                    <span className="inline-flex items-center rounded-full bg-light-secondary-container px-2.5 py-1 text-xs font-bold text-light-primary">
                      +{item.suggestedQty}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
