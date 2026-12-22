import bcrypt from "bcryptjs";
import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { apiErrorHandler } from "../errors/api-error-handler.js";
import { AuthService } from "../auth/service.js";
import type { AuthRepository, UserRole } from "../auth/types.js";
import { createAuditRouter } from "./routes.js";
import { writeAudit } from "./write.js";
import type { AuditRepository } from "./types.js";

const jwtSecret = "0123456789abcdef0123456789abcdef";
const actorId = "c371b03c-01cb-4d18-83ec-3189812e9dd9";
const entityId = "00000000-0000-4000-8000-000000000301";

async function createAuditFixture(role: UserRole = "admin") {
  const account = {
    id: actorId,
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
    recordLoginSuccess: vi.fn(async () => undefined),
  };
  const auditRepository: AuditRepository = {
    list: vi.fn(async (query) => ({ items: [], page: query.page, limit: query.limit, total: 0 })),
    recent: vi.fn(async () => []),
  };
  const authService = new AuthService(authRepository, jwtSecret);
  const accessToken = (await authService.login(account.username, "correct-password")).accessToken;
  const app = express();
  app.use(express.json());
  app.use("/api/v1", createAuditRouter(authService, auditRepository));
  app.use(apiErrorHandler);

  return { accessToken, app, auditRepository };
}

describe("audit endpoints", () => {
  it("restricts audit log access to owner and admin", async () => {
    const admin = await createAuditFixture("admin");
    const allowed = await request(admin.app)
      .get("/api/v1/audit/logs?page=2&limit=5&action=SALE_CREATED&entityType=sale")
      .set("Authorization", `Bearer ${admin.accessToken}`);

    expect(allowed.status).toBe(200);
    expect(admin.auditRepository.list).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2, limit: 5, action: "SALE_CREATED", entityType: "sale" }),
    );

    const cashier = await createAuditFixture("kasir");
    const forbidden = await request(cashier.app)
      .get("/api/v1/audit/logs")
      .set("Authorization", `Bearer ${cashier.accessToken}`);

    expect(forbidden.status).toBe(403);
    expect(cashier.auditRepository.list).not.toHaveBeenCalled();
  });

  it("validates date ranges before querying audit logs", async () => {
    const { accessToken, app, auditRepository } = await createAuditFixture("pemilik");

    const response = await request(app)
      .get("/api/v1/audit/logs?from=2026-12-05&to=2026-12-04")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(auditRepository.list).not.toHaveBeenCalled();
  });

  it("rejects impossible calendar dates before querying audit logs", async () => {
    const { accessToken, app, auditRepository } = await createAuditFixture("pemilik");

    const response = await request(app)
      .get("/api/v1/audit/logs?from=2026-99-99")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(auditRepository.list).not.toHaveBeenCalled();
  });

  it("returns recent activity with the requested limit", async () => {
    const { accessToken, app, auditRepository } = await createAuditFixture("admin");

    const response = await request(app)
      .get("/api/v1/audit/activity?limit=3")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ items: [] });
    expect(auditRepository.recent).toHaveBeenCalledWith(3);
  });
});

describe("writeAudit", () => {
  it("writes reason and metadata as a JSONB parameter", async () => {
    const query = vi.fn(async () => ({ rows: [] }));
    const db = { query } as never;

    await writeAudit(db, {
      actorId,
      action: "SALE_CREATED",
      entityType: "sale",
      entityId,
      reason: "Transaksi uji",
      metadata: { total: 100 },
    });

    expect(query).toHaveBeenCalledWith(expect.stringContaining("INSERT INTO audit_logs"), [
      actorId,
      "SALE_CREATED",
      "sale",
      entityId,
      "Transaksi uji",
      JSON.stringify({ total: 100 }),
    ]);
  });
});
