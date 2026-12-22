import { useEffect, useState } from "react";
import { api, type SaleReceipt, type SalesListResult } from "../../api";
import { errorMessage } from "../../format";
import { SalesHistoryView } from "../inventory/views/SalesHistoryView";
import { useRealtimeRefresh } from "../../hooks/useRealtimeUpdates";

export default function CashierHistoryPanel({
  token,
  onShowReceipt,
}: {
  token: string;
  onShowReceipt: (receipt: SaleReceipt) => void;
}) {
  const [salesResult, setSalesResult] = useState<SalesListResult | null>(null);
  const [salesPage, setSalesPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(page = 1) {
    setIsLoading(true);
    setError("");
    try {
      const result = await api.listSales(token, page);
      setSalesResult(result);
      setSalesPage(page);
    } catch (loadError: unknown) {
      setError(errorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }

  useRealtimeRefresh(() => load(salesPage));

  useEffect(() => {
    void load(1);
  }, []);

  return (
    <div className="space-y-3">
      {error ? (
        <p className="notice-error" role="alert">
          {error}
        </p>
      ) : null}
      <SalesHistoryView
        isLoading={isLoading}
        onLoadPage={(page) => void load(page)}
        onShowReceipt={onShowReceipt}
        salesPage={salesPage}
        salesResult={salesResult}
        token={token}
      />
    </div>
  );
}
