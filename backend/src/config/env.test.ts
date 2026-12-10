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
      jwtSecret: "0123456789abcdef0123456789abcdef",
      nodeEnv: "development",
      port: 4000,
      serviceApiToken: "",
    });
  });

  it("fails clearly when required configuration is missing", () => {
    expect(() => loadConfig({})).toThrow("Invalid environment configuration");
  });
});
