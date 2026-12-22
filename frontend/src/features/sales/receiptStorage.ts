import type { SaleReceipt } from "../../api";

const RECEIPT_KEY_PREFIX = "apoteksync.lastReceipt.";

function getReceiptStorageKey(userId: string): string {
  return `${RECEIPT_KEY_PREFIX}${userId}`;
}

export function readStoredReceipt(userId: string): SaleReceipt | null {
  try {
    const raw = window.sessionStorage.getItem(getReceiptStorageKey(userId));
    if (!raw) return null;
    const receipt = JSON.parse(raw) as Partial<SaleReceipt> | null;
    if (
      !receipt ||
      typeof receipt.id !== "string" ||
      typeof receipt.invoiceNo !== "string" ||
      typeof receipt.createdAt !== "string" ||
      typeof receipt.total !== "number" ||
      !Array.isArray(receipt.items)
    ) {
      window.sessionStorage.removeItem(getReceiptStorageKey(userId));
      return null;
    }
    return receipt as SaleReceipt;
  } catch {
    return null;
  }
}

export function storeReceipt(userId: string, receipt: SaleReceipt | null): void {
  try {
    const key = getReceiptStorageKey(userId);
    if (receipt) {
      window.sessionStorage.setItem(key, JSON.stringify(receipt));
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Session storage can be unavailable in private mode; receipt state still works in memory.
  }
}
