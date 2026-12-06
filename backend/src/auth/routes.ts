import { Router } from "express";
import rateLimit from "express-rate-limit";
import Joi from "joi";
import { ApiError } from "../errors/api-error.js";
import { authenticate } from "./middleware.js";
import { AuthService } from "./service.js";

interface LoginInput {
  username: string;
  password: string;
}

const loginSchema = Joi.object<LoginInput>({
  username: Joi.string().trim().min(1).max(128).required(),
  password: Joi.string()
    .min(1)
    .custom((password: string, helpers) =>
      Buffer.byteLength(password, "utf8") <= 72
        ? password
        : helpers.error("string.max", { limit: 72 }),
    )
    .required(),
}).unknown(false);

function createLoginRateLimit() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Terlalu banyak percobaan login. Coba lagi nanti.",
        },
      });
    },
  });
}

export function createAuthRouter(authService: AuthService): Router {
  const router = Router();
  const loginRateLimit = createLoginRateLimit();

  router.post("/login", loginRateLimit, async (request, response) => {
    const { error, value } = loginSchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });

    if (error) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Input tidak valid",
        error.details.map((detail) => ({
          field: detail.path.join("."),
          issue: detail.message,
        })),
      );
    }

    const result = await authService.login(value.username, value.password);
    response.status(200).json(result);
  });

  router.get("/me", authenticate(authService), (request, response) => {
    if (!request.authUser) {
      throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    }
    response.status(200).json(request.authUser);
  });

  return router;
}
