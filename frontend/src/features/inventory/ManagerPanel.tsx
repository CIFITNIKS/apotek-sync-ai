import { useEffect, useRef, useState, type FormEvent } from "react";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import {
  api,
  type Category,
  type ExpiringBatch,
  type Medicine,
  type PriceHistoryEntry,
  type SalesListResult,
  type StockListResult,
  type Supplier,
  type UpdateMedicineInput,
} from "../../api";
import { errorMessage } from "../../format";
import OwnerDashboard from "../dashboard/OwnerDashboard";
import AdminDashboard from "../dashboard/AdminDashboard";
import { MasterView } from "./views/MasterView";
import { ReceiptView } from "./views/ReceiptView";
import { SalesHistoryView } from "./views/SalesHistoryView";
import { StockBatchView } from "./views/StockBatchView";
import { AuditLogView } from "./views/AuditLogView";
import { StockMovementView } from "./views/StockMovementView";
import { useRealtimeRefresh } from "../../hooks/useRealtimeUpdates";

export type ManagerTab = "dashboard" | "sales" | "master" | "receipt" | "stock" | "audit";

function StatusNotice({ error, success }: { error: string; success: string }) {
  return (
    <>
      {error ? (
        <p className="notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="notice-success" role="status">
          {success}
        </p>
      ) : null}
    </>
  );
}

export default function ManagerPanel({
  role,
  token,
  activeTab,
}: {
  role: "pemilik" | "admin";
  token: string;
  activeTab: ManagerTab;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [medicinePage, setMedicinePage] = useState(1);
  const [medicineLimit, setMedicineLimit] = useState(100);
  const [medicineTotal, setMedicineTotal] = useState(0);
  const [stockResult, setStockResult] = useState<StockListResult | null>(null);
  const [stockSearch, setStockSearch] = useState("");
  const [stockPage, setStockPage] = useState(1);
  const [salesResult, setSalesResult] = useState<SalesListResult | null>(null);
  const [salesPage, setSalesPage] = useState(1);
  const [expiringBatches, setExpiringBatches] = useState<ExpiringBatch[]>([]);
  const [editingPriceFor, setEditingPriceFor] = useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null);
  const [editingMedicineId, setEditingMedicineId] = useState<string | null>(null);
  const [priceHistoryMedicineId, setPriceHistoryMedicineId] = useState<string | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>([]);
  const [search, setSearch] = useState("");
  const [withinDays, setWithinDays] = useState(30);
  const [showOpname, setShowOpname] = useState(false);
  const [opnameBatchId, setOpnameBatchId] = useState("");
  const [opnameQty, setOpnameQty] = useState<number>(0);
  const [opnameReason, setOpnameReason] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const debouncedSearch = useDebouncedValue(search, 250);
  const debouncedStockSearch = useDebouncedValue(stockSearch, 250);
  const medReq = useRef(0);
  const stockReq = useRef(0);
  const firstMed = useRef(true);
  const firstStock = useRef(true);

  useRealtimeRefresh(async () => {
    try {
      if (activeTab === "sales") {
        const result = await api.listSales(token, salesPage);
        setSalesResult(result);
        setSalesPage(result.page);
      } else if (activeTab === "stock") {
        const [stock, expiry] = await Promise.all([
          api.listInventoryStock(token, debouncedStockSearch, stockPage),
          api.listExpiringBatches(token, withinDays),
        ]);
        setStockResult(stock);
        setStockPage(stock.page);
        setExpiringBatches(expiry.items);
      } else if (activeTab === "master" || activeTab === "receipt") {
        const [categoryResult, supplierResult, medicineResult] = await Promise.all([
          api.listCategories(token),
          api.listSuppliers(token),
          api.listMedicines(
            token,
            activeTab === "master" ? debouncedSearch : "",
            activeTab === "master" ? medicinePage : 1,
          ),
        ]);
        setCategories(categoryResult.items);
        setSuppliers(supplierResult.items);
        setMedicines(medicineResult.items);
        setMedicinePage(medicineResult.page);
        setMedicineLimit(medicineResult.limit);
        setMedicineTotal(medicineResult.total);
        if (priceHistoryMedicineId) {
          const history = await api.listPriceHistory(token, priceHistoryMedicineId);
          setPriceHistory(history.items);
        }
      }
    } catch (refreshError: unknown) {
      setError(errorMessage(refreshError));
    }
  });

  useEffect(() => {
    setError("");
    setSuccess("");
  }, [activeTab]);

  // refresh data when switching tabs for audit transparency
  useEffect(() => {
    if (activeTab === "sales") void loadSales(salesPage);
    if (activeTab === "stock") {
      void loadStock(stockSearch, stockPage);
      void refreshExpiry(withinDays);
    }
    if (activeTab === "master") {
      void loadMedicines(search, medicinePage);
    }
  }, [activeTab]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([
      api.listCategories(token),
      api.listSuppliers(token),
      api.listMedicines(token),
      api.listExpiringBatches(token, 30),
      api.listInventoryStock(token),
      api.listSales(token),
    ])
      .then(
        ([
          categoryResult,
          supplierResult,
          medicineResult,
          expiryResult,
          stockResult,
          salesResult,
        ]) => {
          if (!isCurrent) {
            return;
          }
          setCategories(categoryResult.items);
          setSuppliers(supplierResult.items);
          setMedicines(medicineResult.items);
          setMedicinePage(medicineResult.page);
          setMedicineLimit(medicineResult.limit);
          setMedicineTotal(medicineResult.total);
          setExpiringBatches(expiryResult.items);
          setStockResult(stockResult);
          setSalesResult(salesResult);
        },
      )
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

  async function loadStock(searchTerm = stockSearch, page = 1) {
    const req = ++stockReq.current;
    setError("");
    setIsLoading(true);
    try {
      const result = await api.listInventoryStock(token, searchTerm, page);
      if (req !== stockReq.current) return;
      setStockResult(result);
      setStockPage(page);
    } catch (stockError) {
      if (req === stockReq.current) setError(errorMessage(stockError));
    } finally {
      if (req === stockReq.current) setIsLoading(false);
    }
  }

  async function loadSales(page = 1) {
    setError("");
    setIsLoading(true);
    try {
      const result = await api.listSales(token, page);
      setSalesResult(result);
      setSalesPage(page);
    } catch (salesError) {
      setError(errorMessage(salesError));
    } finally {
      setIsLoading(false);
    }
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name") ?? "").trim();
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const category = await api.createCategory(token, name);
      setCategories((current) =>
        [...current, category].sort((a, b) => a.name.localeCompare(b.name)),
      );
      form.reset();
      setSuccess("Kategori berhasil ditambahkan.");
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitCategoryUpdate(event: FormEvent<HTMLFormElement>, categoryId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name") ?? "").trim();
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const updatedCategory = await api.updateCategory(token, categoryId, name);
      setCategories((current) =>
        current
          .map((category) => (category.id === categoryId ? updatedCategory : category))
          .sort((left, right) => left.name.localeCompare(right.name)),
      );
      setMedicines((current) =>
        current.map((medicine) =>
          medicine.categoryId === categoryId
            ? { ...medicine, categoryName: updatedCategory.name }
            : medicine,
        ),
      );
      setEditingCategoryId(null);
      setSuccess("Kategori berhasil diperbarui.");
    } catch (updateError) {
      setError(errorMessage(updateError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitSupplier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const supplier = await api.createSupplier(
        token,
        String(data.get("name") ?? "").trim(),
        false,
      );
      setSuppliers((current) =>
        [...current, supplier].sort((a, b) => a.name.localeCompare(b.name)),
      );
      form.reset();
      setSuccess("Pemasok berhasil ditambahkan.");
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitSupplierUpdate(event: FormEvent<HTMLFormElement>, supplierId: string) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const updatedSupplier = await api.updateSupplier(token, supplierId, {
        name: String(data.get("name") ?? "").trim(),
        isActive: data.get("isActive") === "on",
      });
      setSuppliers((current) =>
        current
          .map((supplier) => (supplier.id === supplierId ? updatedSupplier : supplier))
          .sort((left, right) => left.name.localeCompare(right.name)),
      );
      setEditingSupplierId(null);
      setSuccess("Pemasok berhasil diperbarui.");
    } catch (updateError) {
      setError(errorMessage(updateError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitMedicine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      await api.createMedicine(token, {
        categoryId: String(data.get("categoryId") ?? ""),
        name: String(data.get("name") ?? "").trim(),
        unit: String(data.get("unit") ?? "").trim(),
        sellingPrice: Number(data.get("sellingPrice")),
        isSynthetic: false,
      });
      form.reset();
      setSuccess("Obat berhasil ditambahkan.");
      await loadMedicines(search, 1);
      try {
        setStockResult(await api.listInventoryStock(token, stockSearch, 1));
        setStockPage(1);
      } catch (stockError) {
        setError(
          `Obat tersimpan, tetapi ringkasan stok gagal diperbarui: ${errorMessage(stockError)}`,
        );
      }
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitMedicineUpdate(event: FormEvent<HTMLFormElement>, medicine: Medicine) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const sellingPrice = Number(data.get("sellingPrice"));
    const input: UpdateMedicineInput = {
      name: String(data.get("name") ?? "").trim(),
      categoryId: String(data.get("categoryId") ?? ""),
      unit: String(data.get("unit") ?? "").trim(),
      isActive: data.get("isActive") === "on",
    };
    if (sellingPrice !== medicine.sellingPrice) {
      const reason = String(data.get("reason") ?? "").trim();
      if (!reason) {
        setError("Alasan wajib diisi saat mengubah harga jual.");
        return;
      }
      input.sellingPrice = sellingPrice;
      input.reason = reason;
    }

    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const updatedMedicine = await api.updateMedicine(token, medicine.id, input);
      setMedicines((current) =>
        current.map((item) => (item.id === medicine.id ? updatedMedicine : item)),
      );
      setEditingMedicineId(null);
      setSuccess(input.sellingPrice !== undefined ? "Data obat dan harga berhasil diperbarui." : "Data obat berhasil diperbarui.");
      if (input.sellingPrice !== undefined && priceHistoryMedicineId === medicine.id) {
        try {
          const history = await api.listPriceHistory(token, medicine.id);
          setPriceHistory(history.items);
        } catch (historyError) {
          setError(
            `Data obat tersimpan, tetapi riwayat harga gagal dimuat: ${errorMessage(historyError)}`,
          );
        }
      }
    } catch (updateError) {
      setError(errorMessage(updateError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitReceipt(payload: { supplierId: string; invoiceNo: string; items: { medicineId: string; batchNumber: string; qty: number; unitCost: number; expiresOn: string }[] }): Promise<boolean> {
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      await api.createReceipt(token, {
        supplierId: payload.supplierId,
        invoiceNo: payload.invoiceNo,
        isSynthetic: false,
        items: payload.items,
      });
      setSuccess("Penerimaan dan pergerakan stok berhasil dicatat.");
      const [expiryRefresh, stockRefresh] = await Promise.allSettled([
        api.listExpiringBatches(token, withinDays),
        api.listInventoryStock(token, stockSearch, 1),
      ]);
      if (expiryRefresh.status === "fulfilled") setExpiringBatches(expiryRefresh.value.items);
      if (stockRefresh.status === "fulfilled") { setStockResult(stockRefresh.value); setStockPage(1); }
      const refreshErrors = [expiryRefresh, stockRefresh]
        .filter((result) => result.status === "rejected")
        .map((result) => (result.status === "rejected" ? errorMessage(result.reason) : ""));
      if (refreshErrors.length > 0) {
        setError(`Penerimaan tersimpan, tetapi data tampilan gagal diperbarui: ${refreshErrors.join("; ")}`);
      }
      return true;
    } catch (submitError) {
      setError(errorMessage(submitError));
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function loadMedicines(searchTerm = search, page = 1) {
    const req = ++medReq.current;
    setError("");
    setIsLoading(true);
    try {
      const result = await api.listMedicines(token, searchTerm, page);
      if (req !== medReq.current) return;
      setMedicines(result.items);
      setMedicinePage(result.page);
      setMedicineLimit(result.limit);
      setMedicineTotal(result.total);
    } catch (searchError) {
      if (req === medReq.current) setError(errorMessage(searchError));
    } finally {
      if (req === medReq.current) setIsLoading(false);
    }
  }

  async function searchMedicines(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadMedicines(search, 1);
  }

  useEffect(() => {
    if (firstMed.current) {
      firstMed.current = false;
      return;
    }
    void loadMedicines(debouncedSearch, 1);
  }, [debouncedSearch]);

  useEffect(() => {
    if (firstStock.current) {
      firstStock.current = false;
      return;
    }
    void loadStock(debouncedStockSearch, 1);
  }, [debouncedStockSearch]);

  async function submitPriceUpdate(event: FormEvent<HTMLFormElement>, medicineId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const updatedMedicine = await api.updateMedicinePrice(
        token,
        medicineId,
        Number(data.get("sellingPrice")),
        String(data.get("reason") ?? "").trim(),
      );
      setMedicines((current) =>
        current.map((medicine) => (medicine.id === medicineId ? updatedMedicine : medicine)),
      );
      setEditingPriceFor(null);
      setSuccess("Harga berhasil diperbarui.");
      if (priceHistoryMedicineId === medicineId) {
        try {
          const history = await api.listPriceHistory(token, medicineId);
          setPriceHistory(history.items);
        } catch (historyError) {
          setError(`Harga tersimpan, tetapi riwayat gagal dimuat: ${errorMessage(historyError)}`);
        }
      }
    } catch (updateError) {
      setError(errorMessage(updateError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function togglePriceHistory(medicineId: string) {
    setError("");
    if (priceHistoryMedicineId === medicineId) {
      setPriceHistoryMedicineId(null);
      setPriceHistory([]);
      return;
    }
    setIsLoading(true);
    try {
      const history = await api.listPriceHistory(token, medicineId);
      setPriceHistoryMedicineId(medicineId);
      setPriceHistory(history.items);
    } catch (historyError) {
      setError(errorMessage(historyError));
    } finally {
      setIsLoading(false);
    }
  }

  async function refreshExpiry(days = withinDays) {
    const safe = Math.max(0, Math.min(365, Number.isFinite(days) ? Math.trunc(days) : 30));
    setWithinDays(safe);
    setError("");
    setIsLoading(true);
    try {
      const result = await api.listExpiringBatches(token, safe);
      setExpiringBatches(result.items);
    } catch (expiryError) {
      setError(errorMessage(expiryError));
    } finally {
      setIsLoading(false);
    }
  }

  async function submitExpiryUpdate(batchId: string, expiresOn: string, reason: string) {
    setError("");
    setSuccess("");
    setIsLoading(true);
    try {
      const result = await api.updateBatchExpiry(token, batchId, { expiresOn, reason });
      setSuccess(`Expiry batch ${result.batchNumber} diperbarui menjadi ${result.expiresOnAfter}.`);
      await Promise.all([loadStock(stockSearch, stockPage), refreshExpiry(withinDays)]);
    } catch (expiryUpdateError) {
      setError(errorMessage(expiryUpdateError));
    } finally {
      setIsLoading(false);
    }
  }

  async function submitOpname(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!opnameBatchId || !opnameReason.trim()) { setError("Pilih batch dan isi alasan opname."); return; }
    setError(""); setSuccess(""); setIsSubmitting(true);
    try {
      const r = await api.createStockAdjustment(token, { batchId: opnameBatchId, qtyPhysical: opnameQty, reason: opnameReason.trim() });
      setSuccess(`Opname tersimpan. Stok ${r.batchNumber}: ${r.qtyBefore} → ${r.qtyAfter} (delta ${r.delta}).`);
      setShowOpname(false); setOpnameReason(""); setOpnameQty(0); setOpnameBatchId("");
      await loadStock(stockSearch, stockPage);
    } catch (e) { setError(errorMessage(e)); } finally { setIsSubmitting(false); }
  }

  const allBatches = (stockResult?.items ?? []).flatMap((m) => m.batches.map((b) => ({ ...b, medicineName: m.medicineName, unit: m.unit })));

  return (
    <section>
      <StatusNotice error={error} success={success} />
      {isLoading ? (
        <p className="my-4 text-sm text-light-on-surface-variant">Memuat data...</p>
      ) : null}

      {activeTab === "dashboard" ? (
        role === "pemilik" ? (
          <OwnerDashboard token={token} />
        ) : (
          <AdminDashboard token={token} />
        )
      ) : null}

      {activeTab === "sales" ? (
        <SalesHistoryView
          token={token}
          isLoading={isLoading}
          onLoadPage={(page) => void loadSales(page)}
          salesPage={salesPage}
          salesResult={salesResult}
        />
      ) : null}

      {activeTab === "audit" ? <AuditLogView token={token} /> : null}

      {activeTab === "stock" ? (
        <div className="space-y-6">
          {showOpname ? (
            <form className="panel max-w-2xl space-y-4" onSubmit={submitOpname}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="panel-title">Catat opname / penyesuaian stok</h3>
                  <p className="mt-1 text-sm text-light-on-surface-variant">Masukkan jumlah fisik aktual. Selisih akan dicatat sebagai movement & audit (alasan wajib).</p>
                </div>
                <button className="button-secondary" type="button" onClick={()=>setShowOpname(false)}>Tutup</button>
              </div>
              <label className="field-label">Batch
                <select className="field" value={opnameBatchId} onChange={(e)=>setOpnameBatchId(e.target.value)} required>
                  <option value="">Pilih batch</option>
                  {allBatches.map((b)=>(<option key={b.id} value={b.id}>{b.medicineName} · {b.batchNumber} (sistem: {b.qtyOnHand})</option>))}
                </select>
              </label>
              <label className="field-label">Jumlah fisik (qty sebenarnya)
                <input className="field" type="number" min="0" value={opnameQty} onChange={(e)=>setOpnameQty(Number(e.target.value))} required />
              </label>
              <label className="field-label">Alasan (wajib)
                <input className="field" value={opnameReason} onChange={(e)=>setOpnameReason(e.target.value)} maxLength={500} placeholder="Contoh: selisih hitung fisik rak A" required />
              </label>
              <button className="button-primary" type="submit" disabled={isSubmitting}>{isSubmitting?"Menyimpan...":"Simpan opname"}</button>
            </form>
          ) : null}
          <StockMovementView token={token} onOpenOpname={()=>setShowOpname(true)} />
        <StockBatchView
          expiringBatches={expiringBatches}
          isLoading={isLoading}
          onLoadStockPage={(page) => void loadStock(stockSearch, page)}
          onExpiryRefresh={() => void refreshExpiry()}
          onStockRefresh={() => void loadStock(stockSearch, stockPage)}
          onStockSearchChange={setStockSearch}
          onStockSearchSubmit={() => void loadStock(stockSearch, 1)}
          onUpdateExpiry={(batchId, expiresOn, reason) => submitExpiryUpdate(batchId, expiresOn, reason)}
          onWithinDaysChange={setWithinDays}
          stockPage={stockPage}
          stockResult={stockResult}
          stockSearch={stockSearch}
          withinDays={withinDays}
        />
        </div>
      ) : null}

      {activeTab === "master" ? (
        <MasterView
          categories={categories}
          editingCategoryId={editingCategoryId}
          editingMedicineId={editingMedicineId}
          editingPriceFor={editingPriceFor}
          editingSupplierId={editingSupplierId}
          isLoading={isLoading}
          isSubmitting={isSubmitting}
          medicineLimit={medicineLimit}
          medicinePage={medicinePage}
          medicines={medicines}
          medicineTotal={medicineTotal}
          onCancelEditMedicine={() => setEditingMedicineId(null)}
          onCancelEditSupplier={() => setEditingSupplierId(null)}
          onLoadPage={(page) => void loadMedicines(search, page)}
          onEditCategory={setEditingCategoryId}
          onEditSupplier={setEditingSupplierId}
          onSearchChange={setSearch}
          onSearchSubmit={searchMedicines}
          onSubmitCategory={submitCategory}
          onSubmitCategoryUpdate={submitCategoryUpdate}
          onSubmitMedicine={submitMedicine}
          onSubmitMedicineUpdate={submitMedicineUpdate}
          onSubmitPriceUpdate={submitPriceUpdate}
          onSubmitSupplier={submitSupplier}
          onSubmitSupplierUpdate={submitSupplierUpdate}
          onToggleEditMedicine={(id) =>
            setEditingMedicineId((current) => (current === id ? null : id))
          }
          onToggleEditPrice={(id) => setEditingPriceFor((current) => (current === id ? null : id))}
          onTogglePriceHistory={togglePriceHistory}
          priceHistory={priceHistory}
          priceHistoryMedicineId={priceHistoryMedicineId}
          search={search}
          suppliers={suppliers}
        />
      ) : null}

      {activeTab === "receipt" ? (
        <ReceiptView
          token={token}
          isSubmitting={isSubmitting}
          medicines={medicines}
          onSubmit={submitReceipt}
          suppliers={suppliers}
        />
      ) : null}
    </section>
  );
}
