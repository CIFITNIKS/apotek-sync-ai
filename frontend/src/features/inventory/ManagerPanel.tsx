import { useEffect, useState, type FormEvent } from "react";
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
import { MasterView } from "./views/MasterView";
import { ReceiptView } from "./views/ReceiptView";
import { SalesHistoryView } from "./views/SalesHistoryView";
import { StockBatchView } from "./views/StockBatchView";

export type ManagerTab = "dashboard" | "sales" | "master" | "receipt" | "stock";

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
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setError("");
    setSuccess("");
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
    setError("");
    setIsLoading(true);
    try {
      const result = await api.listInventoryStock(token, searchTerm, page);
      setStockResult(result);
      setStockPage(page);
    } catch (stockError) {
      setError(errorMessage(stockError));
    } finally {
      setIsLoading(false);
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
        data.get("isSynthetic") === "on",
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
      const medicine = await api.createMedicine(token, {
        categoryId: String(data.get("categoryId") ?? ""),
        name: String(data.get("name") ?? "").trim(),
        unit: String(data.get("unit") ?? "").trim(),
        sellingPrice: Number(data.get("sellingPrice")),
        isSynthetic: data.get("isSynthetic") === "on",
      });
      setMedicines((current) =>
        [...current, medicine].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setMedicineTotal((total) => total + 1);
      form.reset();
      setSuccess("Obat berhasil ditambahkan.");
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
      setSuccess("Data obat berhasil diperbarui.");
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

  async function submitReceipt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      await api.createReceipt(token, {
        supplierId: String(data.get("supplierId") ?? ""),
        invoiceNo: String(data.get("invoiceNo") ?? "").trim(),
        isSynthetic: data.get("isSynthetic") === "on",
        items: [
          {
            medicineId: String(data.get("medicineId") ?? ""),
            batchNumber: String(data.get("batchNumber") ?? "").trim(),
            qty: Number(data.get("qty")),
            unitCost: Number(data.get("unitCost")),
            expiresOn: String(data.get("expiresOn") ?? ""),
          },
        ],
      });
      form.reset();
      setSuccess("Penerimaan dan pergerakan stok berhasil dicatat.");
      const [expiryRefresh, stockRefresh] = await Promise.allSettled([
        api.listExpiringBatches(token, withinDays),
        api.listInventoryStock(token, stockSearch, 1),
      ]);
      if (expiryRefresh.status === "fulfilled") {
        setExpiringBatches(expiryRefresh.value.items);
      }
      if (stockRefresh.status === "fulfilled") {
        setStockResult(stockRefresh.value);
        setStockPage(1);
      }
      const refreshErrors = [expiryRefresh, stockRefresh]
        .filter((result) => result.status === "rejected")
        .map((result) => (result.status === "rejected" ? errorMessage(result.reason) : ""));
      if (refreshErrors.length > 0) {
        setError(
          `Penerimaan tersimpan, tetapi data tampilan gagal diperbarui: ${refreshErrors.join("; ")}`,
        );
      }
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function loadMedicines(searchTerm = search, page = 1) {
    setError("");
    setIsLoading(true);
    try {
      const result = await api.listMedicines(token, searchTerm, page);
      setMedicines(result.items);
      setMedicinePage(result.page);
      setMedicineLimit(result.limit);
      setMedicineTotal(result.total);
    } catch (searchError) {
      setError(errorMessage(searchError));
    } finally {
      setIsLoading(false);
    }
  }

  async function searchMedicines(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadMedicines(search, 1);
  }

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
      setSuccess("Harga berhasil diperbarui dan riwayat perubahan dicatat.");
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

  async function refreshExpiry() {
    setError("");
    setIsLoading(true);
    try {
      const result = await api.listExpiringBatches(token, withinDays);
      setExpiringBatches(result.items);
    } catch (expiryError) {
      setError(errorMessage(expiryError));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section>
      <StatusNotice error={error} success={success} />
      {isLoading ? (
        <p className="my-4 text-sm text-light-on-surface-variant">Memuat data...</p>
      ) : null}

      {activeTab === "dashboard" && role === "pemilik" ? <OwnerDashboard token={token} /> : null}

      {activeTab === "sales" ? (
        <SalesHistoryView
          isLoading={isLoading}
          onLoadPage={(page) => void loadSales(page)}
          salesPage={salesPage}
          salesResult={salesResult}
        />
      ) : null}

      {activeTab === "stock" ? (
        <StockBatchView
          expiringBatches={expiringBatches}
          isLoading={isLoading}
          onLoadStockPage={(page) => void loadStock(stockSearch, page)}
          onExpiryRefresh={() => void refreshExpiry()}
          onStockRefresh={() => void loadStock(stockSearch, stockPage)}
          onStockSearchChange={setStockSearch}
          onStockSearchSubmit={() => void loadStock(stockSearch, 1)}
          onWithinDaysChange={setWithinDays}
          stockPage={stockPage}
          stockResult={stockResult}
          stockSearch={stockSearch}
          withinDays={withinDays}
        />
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
          isSubmitting={isSubmitting}
          medicines={medicines}
          onSubmit={submitReceipt}
          suppliers={suppliers}
        />
      ) : null}
    </section>
  );
}
