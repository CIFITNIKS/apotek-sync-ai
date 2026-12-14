import { useEffect, useState } from "react";
import { api, type SalesListResult } from "../../api";
import { errorMessage } from "../../format";
import { SalesHistoryView } from "../inventory/views/SalesHistoryView";

export default function CashierHistoryPanel({ token }: { token: string }) {
  const [salesResult, setSalesResult] = useState<SalesListResult | null>(null);
  const [salesPage, setSalesPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function load(page = 1) {
    setIsLoading(true); setError("");
    try {
      const r = await api.listSales(token, page);
      setSalesResult(r); setSalesPage(page);
    } catch (e) { setError(errorMessage(e)); }
    finally { setIsLoading(false); }
  }

  useEffect(() => { void load(1); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-3">
      {error ? <p className="notice-error" role="alert">{error}</p> : null}
      <SalesHistoryView token={token} isLoading={isLoading} onLoadPage={(p) => void load(p)} salesPage={salesPage} salesResult={salesResult} />
    </div>
  );
}
