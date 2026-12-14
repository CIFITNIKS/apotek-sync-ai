import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  api,
  type Medicine,
  type SaleCartItem,
  type SaleReceipt,
  type ValidatedCart,
} from "../../api";
import { errorMessage } from "../../format";
import { PosView } from "./views/PosView";
import { StrukView } from "./views/StrukView";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { AUTO_REFRESH_INTERVAL_MS } from "../../hooks/useAutoRefresh";
import { DATA_UPDATED_EVENT } from "../../hooks/useRealtimeUpdates";

export default function CashierPanel({
  token,
  view,
  onReceiptReady,
  onNewSale,
}: {
  token: string;
  view: "pos" | "struk";
  onReceiptReady?: () => void;
  onNewSale?: () => void;
}) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [knownMedicines, setKnownMedicines] = useState<Map<string, Medicine>>(() => new Map());
  const [catalogSearchInput, setCatalogSearchInput] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogLimit, setCatalogLimit] = useState(100);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [medicineId, setMedicineId] = useState("");
  const [qty, setQty] = useState(1);
  const [cart, setCart] = useState<SaleCartItem[]>([]);
  const [preview, setPreview] = useState<ValidatedCart | null>(null);
  const [receipt, setReceipt] = useState<SaleReceipt | null>(null);
  const [error, setError] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [catalogUpdatedAt, setCatalogUpdatedAt] = useState<Date | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  const debouncedCatalogSearch = useDebouncedValue(catalogSearchInput, 250);

  useEffect(() => {
    let isCurrent = true;
    let isFetching = false;

    async function refreshCatalog(showLoading: boolean) {
      if (isFetching) {
        return;
      }

      isFetching = true;
      if (showLoading) {
        setIsLoading(true);
        setCatalogError("");
      }
      try {
        const result = await api.listMedicines(token, catalogSearch, catalogPage, {
          activeOnly: true,
        });
        if (!isCurrent) {
          return;
        }
        setMedicines(result.items);
        setKnownMedicines((current) => {
          const next = new Map(current);
          result.items.forEach((medicine) => next.set(medicine.id, medicine));
          return next;
        });
        setCatalogLimit(result.limit);
        setCatalogTotal(result.total);
        setCatalogError("");
        setMedicineId((current) =>
          result.items.some((medicine) => medicine.id === current) ? current : "",
        );
        setCatalogUpdatedAt(new Date());
      } catch (loadError: unknown) {
        if (isCurrent) {
          setCatalogError(errorMessage(loadError));
        }
      } finally {
        isFetching = false;
        if (isCurrent && showLoading) {
          setIsLoading(false);
        }
      }
    }

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") {
        void refreshCatalog(false);
      }
    }

    void refreshCatalog(true);
    const refreshTimer = window.setInterval(refreshWhenVisible, AUTO_REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("focus", refreshWhenVisible);
    window.addEventListener(DATA_UPDATED_EVENT, refreshWhenVisible);

    return () => {
      isCurrent = false;
      window.clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("focus", refreshWhenVisible);
      window.removeEventListener(DATA_UPDATED_EVENT, refreshWhenVisible);
    };
  }, [catalogPage, catalogSearch, token]);

  useEffect(() => {
    setMedicineId("");
    setCatalogPage(1);
    setCatalogSearch(debouncedCatalogSearch.trim());
  }, [debouncedCatalogSearch]);

  function invalidatePreview() {
    setPreview(null);
    setReceipt(null);
    setSuccess("");
    idempotencyKeyRef.current = null;
  }

  function submitCatalogSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMedicineId("");
    setCatalogPage(1);
    setCatalogSearch(catalogSearchInput.trim());
  }

  function changeCatalogSearchInput(value: string) {
    setCatalogSearchInput(value);
    setMedicineId("");
  }

  function changeCatalogPage(page: number) {
    setMedicineId("");
    setCatalogPage(page);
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
      setSuccess("Transaksi berhasil disimpan. Struk siap dicetak.");
      onReceiptReady?.();
      window.setTimeout(() => window.print(), 350);
    } catch (saleError) {
      setError(errorMessage(saleError));
    } finally {
      setIsSubmitting(false);
    }
  }

  function startNewSale() {
    setCart([]);
    setPreview(null);
    setReceipt(null);
    setError("");
    setSuccess("");
    setMedicineId("");
    setQty(1);
    idempotencyKeyRef.current = null;
    onNewSale?.();
  }

  return (
    <section>
      {catalogError ? (
        <p className="notice-error mb-4" role="alert">
          Gagal memperbarui katalog: {catalogError}
        </p>
      ) : null}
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
      {isLoading ? (
        <p className="mb-4 text-sm text-light-on-surface-variant">Memuat katalog obat...</p>
      ) : null}

      {view === "struk" ? (
        <StrukView onNewSale={startNewSale} receipt={receipt} />
      ) : (
        <PosView
          cart={cart}
          catalogSearch={catalogSearch}
          catalogLimit={catalogLimit}
          catalogPage={catalogPage}
          catalogSearchInput={catalogSearchInput}
          catalogTotal={catalogTotal}
          catalogUpdatedAt={catalogUpdatedAt}
          isSubmitting={isSubmitting}
          isLoading={isLoading}
          knownMedicines={knownMedicines}
          medicineId={medicineId}
          medicines={medicines}
          onAddToCart={addToCart}
          onCatalogPageChange={changeCatalogPage}
          onCatalogSearchInputChange={changeCatalogSearchInput}
          onCatalogSearchSubmit={submitCatalogSearch}
          onMedicineChange={setMedicineId}
          onQtyChange={setQty}
          onRemoveFromCart={removeFromCart}
          onUpdateQty={updateQty}
          onValidate={validateCart}
          onSubmitSale={() => void submitSale()}
          preview={preview}
          qty={qty}
        />
      )}
    </section>
  );
}
