import bcrypt from "bcryptjs";
import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { apiErrorHandler } from "../errors/api-error-handler.js";
import { authenticate, requireRoles } from "./middleware.js";
import { AuthService } from "./service.js";
import type { SalesValidationRepository } from "../sales/types.js";
import type { AuthRepository, UserAccount } from "./types.js";

const jwtSecret = "0123456789abcdef0123456789abcdef";

async function createAuthFixture() {
  const account: UserAccount = {
    id: "c371b03c-01cb-4d18-83ec-3189812e9dd9",
    name: "Kasir Uji",
    username: "kasir_uji",
    passwordHash: await bcrypt.hash("correct-password", 4),
    role: "kasir",
    isActive: true,
  };
  const repository: AuthRepository = {
    findById: vi.fn(async (id) =>
      id === account.id && account.isActive
        ? { id: account.id, name: account.name, role: account.role }
        : null,
    ),
    findByUsername: vi.fn(async (username) => (username === account.username ? account : null)),
    recordFailedLogin: vi.fn(async () => undefined),
  };
  const authService = new AuthService(repository, jwtSecret);
  const salesValidationRepository: SalesValidationRepository = {
    findMedicines: vi.fn(async () => []),
  };

  const app = createApp({
    authRepository: repository,
    checkDatabase: async () => undefined,
    frontendOrigin: "http://localhost:5173",
    jwtSecret,
    salesValidationRepository,
  });

  return { app, authService, repository };
}

describe("authentication", () => {
  it("issues a short-lived access token and returns the current user", async () => {
    const { app, repository } = await createAuthFixture();

    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({ username: "kasir_uji", password: "correct-password" });

    expect(login.status).toBe(200);
    expect(login.body.expiresIn).toBe(900);
    expect(login.body.user).toEqual({
      id: "c371b03c-01cb-4d18-83ec-3189812e9dd9",
      name: "Kasir Uji",
      role: "kasir",
    });

    const me = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${login.body.accessToken}`);

    expect(me.status).toBe(200);
    expect(me.body).toEqual(login.body.user);
    expect(repository.findById).toHaveBeenCalledWith(login.body.user.id);
  });

  it("uses a generic login failure and records it without credential data", async () => {
    const { authService, repository } = await createAuthFixture();

    await expect(authService.login("unknown", "wrong-password")).rejects.toMatchObject({
      statusCode: 401,
      code: "UNAUTHENTICATED",
      message: "Username atau password tidak valid",
    });
    expect(repository.recordFailedLogin).toHaveBeenCalledOnce();
  });

  it("rejects malformed or expired access tokens", async () => {
    const { app } = await createAuthFixture();
    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("enforces role checks after authentication", async () => {
    const { authService } = await createAuthFixture();
    const token = (await authService.login("kasir_uji", "correct-password")).accessToken;
    const app = express();
    app.get(
      "/owner-only",
      authenticate(authService),
      requireRoles("pemilik"),
      (_request, response) => response.sendStatus(200),
    );
    app.use(apiErrorHandler);

    const response = await request(app).get("/owner-only").set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("rate-limits repeated invalid login requests", async () => {
    const { app } = await createAuthFixture();

    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await request(app).post("/api/v1/auth/login").send({});
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    }

    const response = await request(app).post("/api/v1/auth/login").send({});
    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe("RATE_LIMITED");
  });
});
