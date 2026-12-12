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
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const debouncedCatalogSearch = useDebouncedValue(catalogSearchInput, 250);
  const firstCatalog = useRef(true);

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    api
      .listMedicines(token, catalogSearch, catalogPage, { activeOnly: true })
      .then((result) => {
        if (isCurrent) {
          setMedicines(result.items);
          setKnownMedicines((current) => {
            const next = new Map(current);
            result.items.forEach((medicine) => next.set(medicine.id, medicine));
            return next;
          });
          setCatalogLimit(result.limit);
          setCatalogTotal(result.total);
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
  }, [catalogPage, catalogSearch, token]);

  useEffect(() => {
    if (firstCatalog.current) {
      firstCatalog.current = false;
      return;
    }
    setMedicineId("");
    setCatalogPage(1);
    setCatalogSearch(debouncedCatalogSearch.trim());
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          catalogLimit={catalogLimit}
          catalogPage={catalogPage}
          catalogSearchInput={catalogSearchInput}
          catalogTotal={catalogTotal}
          isSubmitting={isSubmitting}
          isLoading={isLoading}
          knownMedicines={knownMedicines}
          medicineId={medicineId}
          medicines={medicines}
          onAddToCart={addToCart}
          onCatalogPageChange={changeCatalogPage}
          onCatalogSearchInputChange={setCatalogSearchInput}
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
