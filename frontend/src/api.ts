export interface AuthUser {
  id: string;
  name: string;
  role: "pemilik" | "admin" | "kasir";
}

export interface Session {
  accessToken: string;
  user: AuthUser;
}

export interface Category {
  id: string;
  name: string;
}

export interface Supplier {
  id: string;
  name: string;
  isActive: boolean;
}

export interface Medicine {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  unit: string;
  sellingPrice: number;
  isActive: boolean;
  isSynthetic: boolean;
}

export interface ExpiringBatch {
  id: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  qtyOnHand: number;
  expiresOn: string;
  isExpired: boolean;
}

export interface StockBatch {
  id: string;
  batchNumber: string;
  qtyOnHand: number;
  expiresOn: string;
  isExpired: boolean;
  isSynthetic: boolean;
}

export interface MedicineStock {
  medicineId: string;
  categoryId: string;
  categoryName: string;
  medicineName: string;
  unit: string;
  isActive: boolean;
  isSynthetic: boolean;
  stockTotal: number;
  batches: StockBatch[];
}

export interface StockListResult {
  items: MedicineStock[];
  page: number;
  limit: number;
  total: number;
}

export interface PriceHistoryEntry {
  id: string;
  oldPrice: number | null;
  newPrice: number;
  reason: string | null;
  actorId: string;
  createdAt: string;
}

export interface SaleCartItem {
  medicineId: string;
  qty: number;
}

export interface ValidatedCart {
  valid: true;
  items: Array<SaleCartItem & { unitPrice: number; subtotal: number }>;
  total: number;
}

export interface SaleReceipt {
  id: string;
  invoiceNo: string;
  createdAt: string;
  status: "selesai";
  total: number;
  isSynthetic: boolean;
  items: Array<{
    medicineId: string;
    medicineName: string;
    unit: string;
    qty: number;
    unitPrice: number;
    subtotal: number;
  }>;
}

export interface MonthlySalesSummary {
  month: string;
  transactionCount: number;
  unitsSold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMargin: number | null;
}

export interface SalesSummary {
  from: string;
  to: string;
  currency: "IDR";
  transactionCount: number;
  unitsSold: number;
  dataSource: "synthetic" | "operational" | "mixed" | "empty";
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMargin: number | null;
  monthlyBreakdown: MonthlySalesSummary[];
}

export interface SaleSummary {
  id: string;
  invoiceNo: string;
  status: "selesai" | "dibatalkan";
  total: number;
  isSynthetic: boolean;
  createdAt: string;
}

export interface SalesListResult {
  items: SaleSummary[];
  page: number;
  limit: number;
  total: number;
}

export interface UpdateMedicineInput {
  categoryId?: string;
  name?: string;
  unit?: string;
  sellingPrice?: number;
  isActive?: boolean;
  reason?: string;
}

export interface SalesSummary {
  from: string;
  to: string;
  currency: "IDR";
  transactionCount: number;
  unitsSold: number;
  dataSource: "synthetic" | "operational" | "mixed" | "empty";
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMargin: number | null;
}

export interface ReceiptInput {
  supplierId: string;
  invoiceNo: string;
  isSynthetic: boolean;
  items: Array<{
    medicineId: string;
    batchNumber: string;
    qty: number;
    unitCost: number;
    expiresOn: string;
  }>;
}

const apiBaseUrl =
  (import.meta as ImportMeta & { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL ??
  "http://localhost:4000/api/v1";

async function request<T>(
  path: string,
  token?: string,
  body?: unknown,
  method?: "GET" | "POST" | "PATCH",
  extraHeaders?: Record<string, string>,
): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  for (const [name, value] of Object.entries(extraHeaders ?? {})) {
    headers.set(name, value);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const responseText = await response.text();
  let payload: unknown;
  try {
    payload = responseText ? JSON.parse(responseText) : null;
  } catch {
    throw new Error(`Backend mengirim respons yang tidak valid (HTTP ${response.status})`);
  }

  if (!response.ok) {
    const errorPayload = payload as { error?: { message?: string } } | null;
    throw new Error(errorPayload?.error?.message ?? `Permintaan gagal (HTTP ${response.status})`);
  }
  return payload as T;
}

export const api = {
  login(username: string, password: string): Promise<Session> {
    return request("/auth/login", undefined, { username, password });
  },
  listCategories(token: string): Promise<{ items: Category[] }> {
    return request("/categories", token);
  },
  createCategory(token: string, name: string): Promise<Category> {
    return request("/categories", token, { name });
  },
  updateCategory(token: string, categoryId: string, name: string): Promise<Category> {
    return request(`/categories/${categoryId}`, token, { name }, "PATCH");
  },
  listSuppliers(token: string): Promise<{ items: Supplier[] }> {
    return request("/suppliers", token);
  },
  createSupplier(token: string, name: string, isSynthetic: boolean): Promise<Supplier> {
    return request("/suppliers", token, { name, isSynthetic });
  },
  updateSupplier(
    token: string,
    supplierId: string,
    input: { name?: string; isActive?: boolean },
  ): Promise<Supplier> {
    return request(`/suppliers/${supplierId}`, token, input, "PATCH");
  },
  listMedicines(
    token: string,
    search = "",
    page = 1,
  ): Promise<{ items: Medicine[]; page: number; limit: number; total: number }> {
    const params = new URLSearchParams({ page: String(page), limit: "100" });
    if (search.trim()) {
      params.set("search", search.trim());
    }
    return request(`/medicines?${params.toString()}`, token);
  },
  listInventoryStock(token: string, search = "", page = 1): Promise<StockListResult> {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search.trim()) {
      params.set("search", search.trim());
    }
    return request(`/inventory/stock?${params.toString()}`, token);
  },
  createMedicine(
    token: string,
    input: {
      categoryId: string;
      name: string;
      unit: string;
      sellingPrice: number;
      isSynthetic: boolean;
    },
  ): Promise<Medicine> {
    return request("/medicines", token, input);
  },
  updateMedicinePrice(
    token: string,
    medicineId: string,
    sellingPrice: number,
    reason: string,
  ): Promise<Medicine> {
    return request(`/medicines/${medicineId}`, token, { sellingPrice, reason }, "PATCH");
  },
  updateMedicine(token: string, medicineId: string, input: UpdateMedicineInput): Promise<Medicine> {
    return request(`/medicines/${medicineId}`, token, input, "PATCH");
  },
  listPriceHistory(
    token: string,
    medicineId: string,
  ): Promise<{ items: PriceHistoryEntry[]; page: number; limit: number; total: number }> {
    return request(`/medicines/${medicineId}/price-history?page=1&limit=20`, token);
  },
  createReceipt(token: string, input: ReceiptInput): Promise<unknown> {
    return request("/receipts", token, input);
  },
  listExpiringBatches(
    token: string,
    withinDays: number,
  ): Promise<{ items: ExpiringBatch[]; withinDays: number }> {
    return request(`/expiry?withinDays=${withinDays}`, token);
  },
  getSalesSummary(token: string, from: string, to: string): Promise<SalesSummary> {
    const params = new URLSearchParams({ from, to });
    return request(`/sales/summary?${params.toString()}`, token);
  },
  validateSale(token: string, items: SaleCartItem[]): Promise<ValidatedCart> {
    return request("/sales/validate", token, { items });
  },
  createSale(token: string, idempotencyKey: string, items: SaleCartItem[]): Promise<SaleReceipt> {
    return request("/sales", token, { items }, "POST", { "Idempotency-Key": idempotencyKey });
  },
  getSalesSummary(token: string, from: string, to: string): Promise<SalesSummary> {
    const params = new URLSearchParams({ from, to });
    return request(`/sales/summary?${params.toString()}`, token);
  },
  listSales(token: string, page = 1): Promise<SalesListResult> {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    return request(`/sales?${params.toString()}`, token);
  },
};
