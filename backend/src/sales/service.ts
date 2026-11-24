import { ApiError, type ApiErrorDetail } from "../errors/api-error.js";
import type { SalesValidationRepository, SaleCartItem, ValidatedCart } from "./types.js";

function toMinorUnits(value: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) {
    throw new Error("Database returned an invalid medicine price");
  }

  const wholeUnits = BigInt(match[1]);
  const fraction = BigInt((match[2] ?? "").padEnd(2, "0"));
  return wholeUnits * 100n + fraction;
}

function toCurrencyNumber(minorUnits: bigint): number {
  const safeInteger = Number(minorUnits);
  if (!Number.isSafeInteger(safeInteger)) {
    throw new Error("Sale amount exceeds safe numeric precision");
  }
  return safeInteger / 100;
}

export async function validateCart(
  items: SaleCartItem[],
  repository: SalesValidationRepository,
): Promise<ValidatedCart> {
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

    const unitPriceMinorUnits = toMinorUnits(medicine.sellingPrice);
    const subtotalMinorUnits = unitPriceMinorUnits * BigInt(item.qty);
    totalMinorUnits += subtotalMinorUnits;

    return {
      ...item,
      unitPrice: toCurrencyNumber(unitPriceMinorUnits),
      subtotal: toCurrencyNumber(subtotalMinorUnits),
    };
  });

  return {
    valid: true,
    items: validatedItems,
    total: toCurrencyNumber(totalMinorUnits),
  };
}
