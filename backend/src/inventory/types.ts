export interface Category {
  id: string;
  name: string;
  createdAt?: string;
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

export interface ReceiptDetail {
  id: string;
  invoiceNo: string;
  supplierId: string;
  supplierName: string;
  receivedBy: string;
  receivedByName: string | null;
  createdAt: string;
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

export interface ReceiptListQuery {
  page: number;
  limit: number;
}
export interface ReceiptListResult {
  items: ReceiptListItem[];
  page: number;
  limit: number;
  total: number;
}

export interface StockAdjustmentInput {
  batchId: string;
  qtyPhysical: number;
  reason: string;
}
export interface StockAdjustmentResult {
  batchId: string;
  medicineId: string;
  batchNumber: string;
  qtyBefore: number;
  qtyAfter: number;
  delta: number;
}
export interface BatchExpiryUpdateInput {
  expiresOn: string;
  reason: string;
}
export interface BatchExpiryUpdateResult {
  batchId: string;
  medicineId: string;
  batchNumber: string;
  expiresOnBefore: string;
  expiresOnAfter: string;
  changed: boolean;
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
  actorName: string | null;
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
  activeOnly?: boolean;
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


export interface StockMovement {
  id: string;
  medicineName: string;
  batchNumber: string | null;
  movementType: string;
  qtyDelta: number;
  reason: string | null;
  refType: string | null;
  refId: string | null;
  actorName: string | null;
  createdAt: string;
}
export interface StockMovementListResult {
  items: StockMovement[];
  page: number;
  limit: number;
  total: number;
}
export interface InventoryRepository {
  listCategories(): Promise<Category[]>;
  createCategory(name: string, actorId: string): Promise<Category>;
  updateCategory(id: string, name: string, actorId: string): Promise<Category | null>;
  listSuppliers(): Promise<Supplier[]>;
  createSupplier(name: string, isSynthetic: boolean, actorId: string): Promise<Supplier>;
  updateSupplier(id: string, input: UpdateSupplierInput, actorId: string): Promise<Supplier | null>;
  listMedicines(query: MedicineListQuery): Promise<MedicineListResult>;
  listStock(query: MedicineListQuery): Promise<StockListResult>;
  createMedicine(input: CreateMedicineInput, actorId: string): Promise<Medicine>;
  updateMedicine(id: string, input: UpdateMedicineInput, actorId: string): Promise<Medicine | null>;
  listPriceHistory(
    medicineId: string,
    page: number,
    limit: number,
  ): Promise<PriceHistoryResult | null>;
  createGoodsReceipt(input: CreateGoodsReceiptInput, actorId: string): Promise<GoodsReceiptResult>;
  listReceipts(query: ReceiptListQuery): Promise<ReceiptListResult>;
  findReceiptById(id: string): Promise<ReceiptDetail | null>;
  createStockAdjustment(input: StockAdjustmentInput, actorId: string): Promise<StockAdjustmentResult>;
  updateBatchExpiry(id: string, input: BatchExpiryUpdateInput, actorId: string): Promise<BatchExpiryUpdateResult>;
  listStockMovements(query: { page:number; limit:number }): Promise<StockMovementListResult>;
  listExpiringBatches(withinDays: number): Promise<ExpiringBatch[]>;
}
