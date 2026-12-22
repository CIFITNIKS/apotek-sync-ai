export const MAX_SALE_QTY_PER_ITEM = 100;
export const MAX_SALE_ITEMS = 100;
export const PAYMENT_METHODS = ["tunai", "qris", "debit", "transfer"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface SaleCartItem {
  medicineId: string;
  qty: number;
}

export interface SaleMedicine {
  id: string;
  name: string;
  unit: string;
  sellingPrice: string;
  isActive: boolean;
}

export interface SalesValidationRepository {
  findMedicines(ids: string[]): Promise<SaleMedicine[]>;
}

export interface SaleReceiptItem {
  medicineId: string;
  medicineName: string;
  unit: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

export interface SaleReceipt {
  id: string;
  invoiceNo: string;
  createdAt: string;
  status: "selesai";
  total: number;
  isSynthetic: boolean;
  paymentMethod?: PaymentMethod;
  items: SaleReceiptItem[];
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
  items: Array<SaleReceiptItem & { batchId: string }>;
}

export interface SalesListQuery {
  page: number;
  limit: number;
  cashierId: string | null;
}

export interface SalesListResult {
  items: SaleSummary[];
  page: number;
  limit: number;
  total: number;
}

export interface SalesSummaryQuery {
  from: string;
  to: string;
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

export interface StockMovement {
  id: string;
  batchId: string;
  medicineId: string;
  movementType: string;
  qtyDelta: number;
  reason: string | null;
  refType: string | null;
  refId: string | null;
  actorId: string;
  createdAt: string;
}

export interface StockMovementListQuery {
  page: number;
  limit: number;
  batchId?: string;
  medicineId?: string;
  from?: string;
  to?: string;
}

export interface StockMovementListResult {
  items: StockMovement[];
  page: number;
  limit: number;
  total: number;
}

export interface CreateSaleInput {
  cashierId: string;
  idempotencyKey: string;
  paymentMethod?: PaymentMethod;
  items: SaleCartItem[];
}

export interface SaleBatch {
  id: string;
  medicineId: string;
  qtyOnHand: number;
  unitCost: string;
  expiresOn: string;
  isSynthetic: boolean;
}

export interface SaleBatchAllocation {
  batchId: string;
  medicineId: string;
  qty: number;
  unitCost: string;
}

export interface SalesRepository extends SalesValidationRepository {
  createSale(input: CreateSaleInput): Promise<SaleReceipt>;
  listSales(query: SalesListQuery): Promise<SalesListResult>;
  getSalesSummary(query: SalesSummaryQuery): Promise<SalesSummary>;
  findSaleById(id: string, cashierId: string | null): Promise<SaleDetail | null>;
  listStockMovements(query: StockMovementListQuery): Promise<StockMovementListResult>;
}

export interface ValidatedSaleItem extends SaleCartItem {
  unitPrice: number;
  subtotal: number;
}

export interface ValidatedCart {
  valid: true;
  items: ValidatedSaleItem[];
  total: number;
}
