import bcrypt from "bcryptjs";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { AuthService } from "../auth/service.js";
import type { AuthRepository, UserRole } from "../auth/types.js";
import type { SaleMedicine, SalesValidationRepository } from "./types.js";

const jwtSecret = "0123456789abcdef0123456789abcdef";
const firstMedicineId = "00000000-0000-4000-8000-000000000101";
const secondMedicineId = "00000000-0000-4000-8000-000000000102";

async function createSalesFixture(role: UserRole = "kasir", medicines: SaleMedicine[] = []) {
  const account = {
    id: "c371b03c-01cb-4d18-83ec-3189812e9dd9",
    name: "Pengguna Uji",
    username: "user_uji",
    passwordHash: await bcrypt.hash("correct-password", 4),
    role,
    isActive: true,
  } as const;
  const authRepository: AuthRepository = {
    findById: vi.fn(async (id) =>
      id === account.id ? { id: account.id, name: account.name, role: account.role } : null,
    ),
    findByUsername: vi.fn(async (username) => (username === account.username ? account : null)),
    recordFailedLogin: vi.fn(async () => undefined),
  };
  const salesRepository: SalesValidationRepository = {
    findMedicines: vi.fn(async (ids) => medicines.filter((medicine) => ids.includes(medicine.id))),
  };
  const app = createApp({
    authRepository,
    checkDatabase: async () => undefined,
    frontendOrigin: "http://localhost:5173",
    jwtSecret,
    salesValidationRepository: salesRepository,
  });
  const accessToken = (
    await new AuthService(authRepository, jwtSecret).login(account.username, "correct-password")
  ).accessToken;

  return { accessToken, app, salesRepository };
}

describe("POST /api/v1/sales/validate", () => {
  it("calculates subtotals and total using prices from the repository", async () => {
    const medicines: SaleMedicine[] = [
      { id: firstMedicineId, sellingPrice: "1250.00", isActive: true },
      { id: secondMedicineId, sellingPrice: "100.30", isActive: true },
    ];
    const { accessToken, app, salesRepository } = await createSalesFixture("kasir", medicines);

    const response = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        items: [
          { medicineId: firstMedicineId, qty: 2 },
          { medicineId: secondMedicineId, qty: 3 },
        ],
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      valid: true,
      items: [
        { medicineId: firstMedicineId, qty: 2, unitPrice: 1250, subtotal: 2500 },
        { medicineId: secondMedicineId, qty: 3, unitPrice: 100.3, subtotal: 300.9 },
      ],
      total: 2800.9,
    });
    expect(salesRepository.findMedicines).toHaveBeenCalledWith([firstMedicineId, secondMedicineId]);
  });

  it("rejects empty, nonpositive, and over-limit quantities", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture();
    const requests = [
      { items: [] },
      { items: [{ medicineId: firstMedicineId, qty: 0 }] },
      { items: [{ medicineId: firstMedicineId, qty: 101 }] },
    ];

    for (const body of requests) {
      const response = await request(app)
        .post("/api/v1/sales/validate")
        .set("Authorization", `Bearer ${accessToken}`)
        .send(body);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    }
    expect(salesRepository.findMedicines).not.toHaveBeenCalled();
  });

  it("rejects duplicate medicine ids and client-supplied prices", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture();

    const duplicateResponse = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        items: [
          { medicineId: firstMedicineId, qty: 1 },
          { medicineId: firstMedicineId, qty: 2 },
        ],
      });
    expect(duplicateResponse.status).toBe(400);
    expect(duplicateResponse.body.error.code).toBe("VALIDATION_ERROR");

    const clientPriceResponse = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ items: [{ medicineId: firstMedicineId, qty: 1, unitPrice: 1 }] });
    expect(clientPriceResponse.status).toBe(400);
    expect(clientPriceResponse.body.error.code).toBe("VALIDATION_ERROR");
    expect(salesRepository.findMedicines).not.toHaveBeenCalled();
  });

  it("rejects missing or inactive medicines without exposing which condition failed", async () => {
    const medicines: SaleMedicine[] = [
      { id: firstMedicineId, sellingPrice: "1250.00", isActive: false },
    ];
    const { accessToken, app, salesRepository } = await createSalesFixture("kasir", medicines);

    const response = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        items: [
          { medicineId: firstMedicineId, qty: 1 },
          { medicineId: secondMedicineId, qty: 1 },
        ],
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toHaveLength(2);
    expect(salesRepository.findMedicines).toHaveBeenCalledOnce();
  });

  it("allows only cashiers to validate sales", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture("admin");

    const response = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ items: [{ medicineId: firstMedicineId, qty: 1 }] });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
    expect(salesRepository.findMedicines).not.toHaveBeenCalled();
  });
});
