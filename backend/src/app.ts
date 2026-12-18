import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { createAiContextRouter } from "./ai/context-routes.js";
import { createAiRouter } from "./ai/routes.js";
import { createAuditRouter } from "./audit/routes.js";
import { createPgAuditRepository } from "./audit/repository.js";
import type { AiServiceConfig } from "./ai/types.js";
import { createAuthRouter } from "./auth/routes.js";
import { authenticate } from "./auth/middleware.js";
import { AuthService } from "./auth/service.js";
import type { AuthRepository } from "./auth/types.js";
import { apiErrorHandler } from "./errors/api-error-handler.js";
import { createInventoryRouter } from "./inventory/routes.js";
import type { InventoryRepository } from "./inventory/types.js";
import { createInsightsRouter } from "./insights/routes.js";
import type { InsightsRepository } from "./insights/types.js";
import { RealtimeHub } from "./realtime/hub.js";
import { createSalesRouter } from "./sales/routes.js";
import type { SalesRepository } from "./sales/types.js";

const apiPrefix = "/api/v1";

export interface AppDependencies {
  aiService: AiServiceConfig;
  authRepository: AuthRepository;
  checkDatabase: () => Promise<void>;
  frontendOrigin: string;
  insightsRepository: InsightsRepository;
  inventoryRepository: InventoryRepository;
  jwtSecret: string;
  salesRepository: SalesRepository;
  realtimeHub?: RealtimeHub;
  pool?: import("pg").Pool;
}

export function createApp({
  aiService,
  authRepository,
  checkDatabase,
  frontendOrigin,
  insightsRepository,
  inventoryRepository,
  jwtSecret,
  salesRepository,
  realtimeHub = new RealtimeHub(),
  pool,
}: AppDependencies): Express {
  const app = express();
  const authService = new AuthService(authRepository, jwtSecret);

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: frontendOrigin }));
  app.use(express.json({ limit: "100kb" }));

  app.get(`${apiPrefix}/events`, authenticate(authService), (_request, response) =>
    realtimeHub.connect(response),
  );

  app.use((request, response, next) => {
    const path = request.path.slice(apiPrefix.length);
    const isDataChange =
      (request.method === "POST" &&
        [
          "/auth/login",
          "/sales",
          "/categories",
          "/suppliers",
          "/medicines",
          "/receipts",
          "/stock-adjustments",
        ].includes(path)) ||
      (request.method === "PATCH" && /^\/(categories|suppliers|medicines)\/[^/]+$/.test(path)) ||
      (request.method === "GET" && ["/export/pembukuan", "/export/pembukuan.csv"].includes(path));

    if (isDataChange) {
      response.once("finish", () => {
        if (response.statusCode >= 200 && response.statusCode < 300) {
          realtimeHub.publish();
        }
      });
    }
    next();
  });

  app.use(`${apiPrefix}/auth`, createAuthRouter(authService));
  if (pool) {
    app.use(apiPrefix, createAiContextRouter(pool, aiService.serviceToken));
  }
  app.use(apiPrefix, createAiRouter(authService, aiService));
  app.use(`${apiPrefix}/sales`, createSalesRouter(authService, salesRepository));
  app.use(apiPrefix, createInventoryRouter(authService, inventoryRepository));
  app.use(apiPrefix, createInsightsRouter(authService, insightsRepository, pool));
  if (pool) {
    app.use(apiPrefix, createAuditRouter(authService, createPgAuditRepository(pool)));
  }

  app.get(`${apiPrefix}/health`, (_request, response) => {
    response.status(200).json({ status: "ok" });
  });

  app.get(`${apiPrefix}/ready`, async (_request, response) => {
    try {
      await checkDatabase();
      response.status(200).json({ status: "ready" });
    } catch (error) {
      console.error(
        "Database readiness check failed",
        error instanceof Error ? error.name : "UnknownError",
      );
      response.status(503).json({ status: "not_ready" });
    }
  });

  app.use((_request, response) => {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Resource tidak ditemukan",
      },
    });
  });

  app.use(apiErrorHandler);

  return app;
}