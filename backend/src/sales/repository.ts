import type { Pool } from "pg";
import type { SaleMedicine, SalesValidationRepository } from "./types.js";

interface MedicineRow {
  id: string;
  sellingPrice: string;
  isActive: boolean;
}

export function createPgSalesValidationRepository(pool: Pool): SalesValidationRepository {
  return {
    async findMedicines(ids): Promise<SaleMedicine[]> {
      const result = await pool.query<MedicineRow>(
        `SELECT
           id::text,
           selling_price::text AS "sellingPrice",
           is_active AS "isActive"
         FROM medicines
         WHERE id = ANY($1::uuid[])`,
        [ids],
      );
      return result.rows;
    },
  };
}
