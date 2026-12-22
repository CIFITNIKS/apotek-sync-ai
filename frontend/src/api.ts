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
  actorName?: string | null;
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

export type PaymentMethod = "tunai" | "qris" | "debit" | "transfer";

export interface SaleReceipt {
  id: string;
  invoiceNo: string;
  createdAt: string;
  status: "selesai";
  total: number;
  isSynthetic: boolean;
  paymentMethod?: PaymentMethod;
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
  cashierName?: string | null;
  paymentMethod?: PaymentMethod;
}

export interface SaleDetail extends SaleSummary {
  items: Array<{
    medicineId: string;
    batchId: string;
    medicineName: string;
    unit: string;
    qty: number;
    unitPrice: number;
    subtotal: number;
  }>;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  reason: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}
export interface AuditListResult {
  items: AuditLog[];
  page: number;
  limit: number;
  total: number;
}

export interface ReceiptListItem {
  id: string;
  invoiceNo: string;
  supplierId: string;
  supplierName: string;
  receivedBy: string;
  receivedByName: string | null;
  createdAt: string;
  itemCount: number;
  totalQty: number;
}
export interface ReceiptListResult {
  items: ReceiptListItem[];
  page: number;
  limit: number;
  total: number;
}
export interface ReceiptDetail extends ReceiptListItem {
  items: Array<{
    medicineId: string;
    medicineName: string;
    unit: string;
    batchId: string;
    batchNumber: string;
    qty: number;
    unitCost: number;
    expiresOn: string;
  }>;
}
export interface StockAdjustmentResult {
  batchId: string;
  medicineId: string;
  batchNumber: string;
  qtyBefore: number;
  qtyAfter: number;
  delta: number;
}
export interface BatchExpiryUpdateResult {
  batchId: string;
  medicineId: string;
  batchNumber: string;
  expiresOnBefore: string;
  expiresOnAfter: string;
  changed: boolean;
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

export interface PembukuanRow {
  tanggal: string;
  namaObat: string;
  terjual: number;
  sisaStok: number;
  pemasukan: number;
}

export interface PembukuanResult {
  from: string;
  to: string;
  items: PembukuanRow[];
}

export interface RestockItem {
  medicineId: string;
  medicineName: string;
  avgDailySales30d: number;
  availableStock: number;
  daysOfCover: number | null;
  suggestedQty: number;
  isAssumption: boolean;
  reason: string;
}

export type RestockResult =
  | { available: false; generatedAt: null; items: [] }
  | {
      available: true;
      generatedAt: string;
      leadTimeDays: null;
      leadTimeAssumption: string;
      items: RestockItem[];
    };

export interface AiChatResponse {
  status:
    | "success"
    | "unsupported"
    | "not_implemented"
    | "clarification"
    | "error"
    | "service_unavailable"
    | "timeout"
    | "low_confidence"
    | "out_of_scope"
    | "empty_data";

  intent?: string;
  confidence?: number;
  answer?: string;
  data?: Record<string, unknown> | null;
  error_code?: string | null;
  message?: string;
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

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api/v1";

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export class ApiRequestError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }
}

export function notifyUnauthorized(): void {
  onUnauthorized?.();
}

export function connectRealtimeEvents(token: string, signal: AbortSignal): Promise<Response> {
  return fetch(`${apiBaseUrl}/events`, {
    headers: {
      Accept: "text/event-stream",
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
    signal,
  });
}

async function request<T>(
  path: string,
  token?: string,
  body?: unknown,
  method?: "GET" | "POST" | "PATCH",
  extraHeaders?: Record<string, string>,
  cache?: RequestCache,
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
    cache,
  });
  const responseText = await response.text();
  let payload: unknown;
  try {
    payload = responseText ? JSON.parse(responseText) : null;
  } catch {
    throw new ApiRequestError(
      `Backend mengirim respons yang tidak valid (HTTP ${response.status})`,
      response.status,
    );
  }

  if (!response.ok) {
    const errorPayload = payload as { error?: { message?: string; code?: string } } | null;
    const message = errorPayload?.error?.message ?? `Permintaan gagal (HTTP ${response.status})`;
    const code = errorPayload?.error?.code;
    if (response.status === 401 && token) {
      onUnauthorized?.();
    }
    throw new ApiRequestError(message, response.status, code);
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
    opts?: { activeOnly?: boolean; limit?: number },
  ): Promise<{ items: Medicine[]; page: number; limit: number; total: number }> {
    const params = new URLSearchParams({ page: String(page), limit: String(opts?.limit ?? 100) });
    if (search.trim()) {
      params.set("search", search.trim());
    }
    if (opts?.activeOnly) {
      params.set("activeOnly", "true");
    }
    return request(
      `/medicines?${params.toString()}`,
      token,
      undefined,
      "GET",
      undefined,
      "no-store",
    );
  },
  async downloadPembukuanCsv(token: string, from: string, to: string): Promise<string> {
    const params = new URLSearchParams({ from, to });
    const response = await fetch(`${apiBaseUrl}/export/pembukuan.csv?${params.toString()}`, {
      headers: { Accept: "text/csv", Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const text = await response.text();
      let message = `Permintaan gagal (HTTP ${response.status})`;
      let code: string | undefined;
      try {
        const payload = JSON.parse(text) as { error?: { message?: string; code?: string } };
        message = payload.error?.message ?? message;
        code = payload.error?.code;
      } catch {
        /* ignore */
      }
      if (response.status === 401) notifyUnauthorized();
      throw new ApiRequestError(message, response.status, code);
    }
    return response.text();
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
    return request("/receipts", token, { ...input, isSynthetic: false });
  },
  listReceipts(token: string, page = 1, limit = 20): Promise<ReceiptListResult> {
    return request(`/receipts?page=${page}&limit=${limit}`, token);
  },
  getReceipt(token: string, id: string): Promise<ReceiptDetail> {
    return request(`/receipts/${id}`, token);
  },
  createStockAdjustment(
    token: string,
    input: { batchId: string; qtyPhysical: number; reason: string },
  ): Promise<StockAdjustmentResult> {
    return request("/stock-adjustments", token, input);
  },
  updateBatchExpiry(
    token: string,
    batchId: string,
    input: { expiresOn: string; reason: string },
  ): Promise<BatchExpiryUpdateResult> {
    return request(`/batches/${batchId}/expiry`, token, input, "PATCH");
  },
  listAuditLogs(
    token: string,
    params: Record<string, string | number | undefined> = {},
  ): Promise<AuditListResult> {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") q.set(k, String(v));
    });
    const qs = q.toString();
    return request(`/audit/logs${qs ? `?${qs}` : ""}`, token);
  },
  getAuditActivity(token: string, limit = 15): Promise<{ items: AuditLog[] }> {
    return request(`/audit/activity?limit=${limit}`, token);
  },
  getSale(token: string, id: string): Promise<SaleDetail> {
    return request(`/sales/${id}`, token);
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
  getPembukuan(token: string, from: string, to: string): Promise<PembukuanResult> {
    const params = new URLSearchParams({ from, to });
    return request(`/export/pembukuan?${params.toString()}`, token);
  },
  getRestockRecommendations(token: string): Promise<RestockResult> {
    return request("/insights/restock-recommendations", token);
  },
  async askAi(token: string, question: string): Promise<AiChatResponse> {
    const response = await fetch(`${apiBaseUrl}/ai/chat`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question }),
    });
    const text = await response.text();
    let payload: unknown;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      if (response.status === 401) notifyUnauthorized();
      throw new ApiRequestError(
        `Backend mengirim respons yang tidak valid (HTTP ${response.status})`,
        response.status,
      );
    }
    const obj = payload as {
      status?: string;
      message?: string;
      error?: { message?: string; code?: string };
    } | null;
    if (response.ok) return payload as AiChatResponse;
    if (response.status === 401) notifyUnauthorized();
    if (obj && typeof obj.status === "string" && obj.status !== "ok") {
      return obj as AiChatResponse;
    }
    throw new ApiRequestError(
      obj?.error?.message ?? `Permintaan gagal (HTTP ${response.status})`,
      response.status,
      obj?.error?.code,
    );
  },
  async listStockMovements(
    token: string,
    page = 1,
    limit = 20,
  ): Promise<{
    items: Array<{
      id: string;
      medicineName: string;
      batchNumber: string | null;
      movementType: string;
      qtyDelta: number;
      reason: string | null;
      refType: string | null;
      actorName: string | null;
      createdAt: string;
    }>;
    page: number;
    limit: number;
    total: number;
  }> {
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    return request(`/stock-movements?${q.toString()}`, token);
  },
  validateSale(token: string, items: SaleCartItem[]): Promise<ValidatedCart> {
    return request("/sales/validate", token, { items });
  },
  createSale(
    token: string,
    idempotencyKey: string,
    items: SaleCartItem[],
    paymentMethod: PaymentMethod = "tunai",
  ): Promise<SaleReceipt> {
    return request("/sales", token, { items, paymentMethod }, "POST", {
      "Idempotency-Key": idempotencyKey,
    });
  },
  listSales(token: string, page = 1): Promise<SalesListResult> {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    return request(`/sales?${params.toString()}`, token);
  },
};
