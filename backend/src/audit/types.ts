export type AuditAction =
  | "LOGIN_SUCCESS"
  | "LOGIN_FAILED"
  | "CATEGORY_CREATED"
  | "CATEGORY_UPDATED"
  | "SUPPLIER_CREATED"
  | "SUPPLIER_UPDATED"
  | "MEDICINE_CREATED"
  | "MEDICINE_UPDATED"
  | "PRICE_CHANGED"
  | "RECEIPT_CREATED"
  | "SALE_CREATED"
  | "STOCK_ADJUSTED"
  | "REPORT_EXPORTED";

export type AuditLog = {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: AuditAction | string;
  entityType: string | null;
  entityId: string | null;
  reason: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type AuditListQuery = {
  page: number;
  limit: number;
  action?: string;
  entityType?: string;
  entityId?: string;
  actorId?: string;
  from?: string;
  to?: string;
};

export type AuditListResult = { items: AuditLog[]; page: number; limit: number; total: number };

export interface AuditRepository {
  list(query: AuditListQuery): Promise<AuditListResult>;
  recent(limit: number): Promise<AuditLog[]>;
}
