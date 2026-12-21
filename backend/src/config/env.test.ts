import { describe, expect, it } from "vitest";
import { loadConfig } from "./env.js";

describe("loadConfig", () => {
  it("uses defaults and returns typed configuration", () => {
    expect(
      loadConfig({
        DATABASE_URL: "postgres://user:password@localhost:5432/apotek_sync",
        JWT_SECRET: "0123456789abcdef0123456789abcdef",
        FRONTEND_ORIGIN: "http://localhost:5173",
      }),
    ).toEqual({
      aiServiceUrl: "",
      databaseUrl: "postgres://user:password@localhost:5432/apotek_sync",
      frontendOrigin: "http://localhost:5173",
      jwtAccessTtlSeconds: 28800,
      jwtSecret: "0123456789abcdef0123456789abcdef",
      nodeEnv: "development",
      port: 4000,
      serviceApiToken: "",
    });
  });

  it("appends the chat path to a bare AI service URL", () => {
    expect(
      loadConfig({
        AI_SERVICE_URL: "http://ai-service:8000",
        DATABASE_URL: "postgres://user:password@localhost:5432/apotek_sync",
        JWT_SECRET: "0123456789abcdef0123456789abcdef",
        FRONTEND_ORIGIN: "http://localhost:5173",
      }).aiServiceUrl,
    ).toBe("http://ai-service:8000/chat");
  });

  it("accepts a configured JWT access TTL", () => {
    expect(
      loadConfig({
        DATABASE_URL: "postgres://user:password@localhost:5432/apotek_sync",
        JWT_SECRET: "0123456789abcdef0123456789abcdef",
        JWT_ACCESS_TTL_SECONDS: "3600",
        FRONTEND_ORIGIN: "http://localhost:5173",
      }).jwtAccessTtlSeconds,
    ).toBe(3600);
  });

  it("fails clearly when required configuration is missing", () => {
    expect(() => loadConfig({})).toThrow("Invalid environment configuration");
  });
});
