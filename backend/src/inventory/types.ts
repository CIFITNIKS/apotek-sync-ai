export interface Category {
  id: string;
  name: string;
}

export interface Supplier {
  id: string;
  name: string;
  isActive: boolean;
}

export interface UpdateSupplierInput {
  name?: string;
  isActive?: boolean;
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

export interface CreateMedicineInput {
  categoryId: string;
  name: string;
  unit: string;
  sellingPrice: number;
  isSynthetic: boolean;
}

export interface UpdateMedicineInput {
  categoryId?: string;
  name?: string;
  unit?: string;
  sellingPrice?: number;
  isActive?: boolean;
  reason?: string;
}

export interface GoodsReceiptItemInput {
  medicineId: string;
  batchNumber: string;
  qty: number;
  unitCost: number;
  expiresOn: string;
}

export interface CreateGoodsReceiptInput {
  supplierId: string;
  invoiceNo: string;
  isSynthetic: boolean;
  items: GoodsReceiptItemInput[];
}

export interface GoodsReceiptResult {
  id: string;
  invoiceNo: string;
  items: Array<{
    medicineId: string;
    batchId: string;
    batchNumber: string;
    qty: number;
    unitCost: number;
    expiresOn: string;
  }>;
}

export interface ExpiringBatch {
  id: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  qtyOnHand: number;
  expiresOn: string;
  isExpired: boolean;
  isSynthetic: boolean;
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

export interface PriceHistoryEntry {
  id: string;
  oldPrice: number | null;
  newPrice: number;
  reason: string | null;
  actorId: string;
  createdAt: string;
}

export interface PriceHistoryResult {
  items: PriceHistoryEntry[];
  page: number;
  limit: number;
  total: number;
}

export interface MedicineListQuery {
  search?: string;
  page: number;
  limit: number;
}

export interface MedicineListResult {
  items: Medicine[];
  page: number;
  limit: number;
  total: number;
}

export interface StockListResult {
  items: MedicineStock[];
  page: number;
  limit: number;
  total: number;
}

export interface InventoryRepository {
  listCategories(): Promise<Category[]>;
  createCategory(name: string): Promise<Category>;
  updateCategory(id: string, name: string): Promise<Category | null>;
  listSuppliers(): Promise<Supplier[]>;
  createSupplier(name: string, isSynthetic: boolean): Promise<Supplier>;
  updateSupplier(id: string, input: UpdateSupplierInput): Promise<Supplier | null>;
  listMedicines(query: MedicineListQuery): Promise<MedicineListResult>;
  listStock(query: MedicineListQuery): Promise<StockListResult>;
  createMedicine(input: CreateMedicineInput): Promise<Medicine>;
  updateMedicine(id: string, input: UpdateMedicineInput, actorId: string): Promise<Medicine | null>;
  listPriceHistory(
    medicineId: string,
    page: number,
    limit: number,
  ): Promise<PriceHistoryResult | null>;
  createGoodsReceipt(input: CreateGoodsReceiptInput, actorId: string): Promise<GoodsReceiptResult>;
  listExpiringBatches(withinDays: number): Promise<ExpiringBatch[]>;
}
