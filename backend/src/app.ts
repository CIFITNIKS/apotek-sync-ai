import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { createAuthRouter } from "./auth/routes.js";
import { AuthService } from "./auth/service.js";
import type { AuthRepository } from "./auth/types.js";
import { apiErrorHandler } from "./errors/api-error-handler.js";
import { createSalesValidationRouter } from "./sales/routes.js";
import type { SalesValidationRepository } from "./sales/types.js";

const apiPrefix = "/api/v1";

export interface AppDependencies {
  authRepository: AuthRepository;
  checkDatabase: () => Promise<void>;
  frontendOrigin: string;
  jwtSecret: string;
  salesValidationRepository: SalesValidationRepository;
}

export function createApp({
  authRepository,
  checkDatabase,
  frontendOrigin,
  jwtSecret,
  salesValidationRepository,
}: AppDependencies): Express {
  const app = express();
  const authService = new AuthService(authRepository, jwtSecret);

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: frontendOrigin }));
  app.use(express.json({ limit: "100kb" }));
  app.use(`${apiPrefix}/auth`, createAuthRouter(authService));
  app.use(
    `${apiPrefix}/sales`,
    createSalesValidationRouter(authService, salesValidationRepository),
  );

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
