export const MAX_SALE_QTY_PER_ITEM = 100;

export interface SaleCartItem {
  medicineId: string;
  qty: number;
}

export interface SaleMedicine {
  id: string;
  sellingPrice: string;
  isActive: boolean;
}

export interface SalesValidationRepository {
  findMedicines(ids: string[]): Promise<SaleMedicine[]>;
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
