import { ApiError, type ApiErrorDetail } from "../errors/api-error.js";
import { minorUnitsToNumber, parseMoneyToMinorUnits } from "./money.js";
import type {
  SaleBatch,
  SaleBatchAllocation,
  SalesValidationRepository,
  SaleCartItem,
  ValidatedCart,
} from "./types.js";

export async function validateCart(
  items: SaleCartItem[],
  repository: SalesValidationRepository,
): Promise<ValidatedCart> {
  assertUniqueMedicineIds(items);

  const medicines = await repository.findMedicines(items.map(({ medicineId }) => medicineId));
  const medicinesById = new Map(medicines.map((medicine) => [medicine.id, medicine]));
  const invalidMedicineDetails: ApiErrorDetail[] = [];

  items.forEach((item, index) => {
    const medicine = medicinesById.get(item.medicineId);
    if (!medicine || !medicine.isActive) {
      invalidMedicineDetails.push({
        field: `items.${index}.medicineId`,
        issue: "Obat tidak ditemukan atau tidak aktif",
      });
    }
  });

  if (invalidMedicineDetails.length > 0) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Satu atau beberapa item tidak valid",
      invalidMedicineDetails,
    );
  }

  let totalMinorUnits = 0n;
  const validatedItems = items.map((item) => {
    const medicine = medicinesById.get(item.medicineId);
    if (!medicine) {
      throw new Error("Validated medicine is missing from the repository result");
    }

    const unitPriceMinorUnits = parseMoneyToMinorUnits(medicine.sellingPrice);
    const subtotalMinorUnits = unitPriceMinorUnits * BigInt(item.qty);
    totalMinorUnits += subtotalMinorUnits;

    return {
      ...item,
      unitPrice: minorUnitsToNumber(unitPriceMinorUnits),
      subtotal: minorUnitsToNumber(subtotalMinorUnits),
    };
  });

  return {
    valid: true,
    items: validatedItems,
    total: minorUnitsToNumber(totalMinorUnits),
  };
}

export function assertUniqueMedicineIds(items: SaleCartItem[]): void {
  const seenMedicineIds = new Set<string>();
  const duplicateDetails: ApiErrorDetail[] = [];

  items.forEach((item, index) => {
    if (seenMedicineIds.has(item.medicineId)) {
      duplicateDetails.push({
        field: `items.${index}.medicineId`,
        issue: "Obat yang sama tidak boleh muncul lebih dari satu kali",
      });
    }
    seenMedicineIds.add(item.medicineId);
  });

  if (duplicateDetails.length > 0) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Keranjang berisi item obat duplikat",
      duplicateDetails,
    );
  }
}

export function allocateFefo(
  requestedQty: number,
  batches: SaleBatch[],
  today: string,
  medicineId: string,
): SaleBatchAllocation[] {
  let remainingQty = requestedQty;
  const allocations: SaleBatchAllocation[] = [];

  const eligibleBatches = batches
    .filter((batch) => batch.medicineId === medicineId && batch.expiresOn >= today)
    .filter((batch) => batch.qtyOnHand > 0)
    .sort(
      (left, right) =>
        left.expiresOn.localeCompare(right.expiresOn) || left.id.localeCompare(right.id),
    );

  for (const batch of eligibleBatches) {
    if (remainingQty === 0) {
      break;
    }

    const allocatedQty = Math.min(batch.qtyOnHand, remainingQty);
    allocations.push({
      batchId: batch.id,
      medicineId,
      qty: allocatedQty,
      unitCost: batch.unitCost,
    });
    remainingQty -= allocatedQty;
  }

  if (remainingQty > 0) {
    throw new ApiError(
      409,
      "CONFLICT",
      "Stok tidak mencukupi atau batch yang tersedia sudah kedaluwarsa",
    );
  }

  return allocations;
}
