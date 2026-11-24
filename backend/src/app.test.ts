import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "./app.js";
import type { AuthRepository } from "./auth/types.js";
import type { SalesValidationRepository } from "./sales/types.js";

const authRepository: AuthRepository = {
  findById: vi.fn(async () => null),
  findByUsername: vi.fn(async () => null),
  recordFailedLogin: vi.fn(async () => undefined),
};
const salesValidationRepository: SalesValidationRepository = {
  findMedicines: vi.fn(async () => []),
};

function createTestApp(checkDatabase: () => Promise<void>) {
  return createApp({
    authRepository,
    checkDatabase,
    frontendOrigin: "http://localhost:5173",
    jwtSecret: "0123456789abcdef0123456789abcdef",
    salesValidationRepository,
  });
}

describe("system endpoints", () => {
  it("serves liveness without depending on the database", async () => {
    const checkDatabase = vi.fn<() => Promise<void>>();
    const response = await request(createTestApp(checkDatabase)).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
    expect(checkDatabase).not.toHaveBeenCalled();
  });

  it("reports readiness only when the database check succeeds", async () => {
    const checkDatabase = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    const app = createTestApp(checkDatabase);

    await expect(request(app).get("/api/v1/ready")).resolves.toMatchObject({
      status: 200,
      body: { status: "ready" },
    });

    checkDatabase.mockRejectedValueOnce(new Error("database unavailable"));
    await expect(request(app).get("/api/v1/ready")).resolves.toMatchObject({
      status: 503,
      body: { status: "not_ready" },
    });
  });

  it("returns a validation error for malformed JSON", async () => {
    const response = await request(createTestApp(async () => undefined))
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .send("{");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
