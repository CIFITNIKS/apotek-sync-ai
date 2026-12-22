import { Router } from "express";
import Joi from "joi";
import { authenticate, requireRoles } from "../auth/middleware.js";
import type { AuthService } from "../auth/service.js";
import { ApiError } from "../errors/api-error.js";
import type { AiServiceConfig, ChatPayload } from "./types.js";

const chatBodySchema = Joi.object<{ question: string }>({
  question: Joi.string().trim().min(1).max(500).required(),
}).unknown(false);

function throwValidation(error: Joi.ValidationError, message: string): never {
  throw new ApiError(
    400,
    "VALIDATION_ERROR",
    message,
    error.details.map((detail) => ({
      field: detail.path.join("."),
      issue: detail.message,
    })),
  );
}

function buildChatPayload(question: string, userId: string, userRole: string): ChatPayload {
  return { question, userId, userRole, locale: "id-ID" };
}

export function createAiRouter(authService: AuthService, config: AiServiceConfig): Router {
  const router = Router();
  const authenticated = authenticate(authService);
  const managers = requireRoles("pemilik", "admin");

  router.post("/ai/chat", authenticated, managers, async (request, response) => {
    const { error, value } = chatBodySchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Pertanyaan tidak valid");
    }

    const user = request.authUser;
    if (!user) {
      throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    }

    if (!config.serviceUrl) {
      response.status(503).json({
        status: "service_unavailable",
        message: "Layanan asisten AI belum terpasang.",
      });
      return;
    }

    const payload = buildChatPayload(value.question, user.id, user.role);

    try {
      const upstream = await fetch(config.serviceUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Service-Token": config.serviceToken,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(config.timeoutMs),
      });

      if (!upstream.ok) {
        response.status(503).json({
          status: "service_unavailable",
          message: "Layanan asisten AI sedang tidak dapat dihubungi, coba lagi nanti.",
        });
        return;
      }

      const body: unknown = await upstream.json();
      response.status(200).json(body);
    } catch (cause) {
      const name = cause instanceof Error ? cause.name : "";
      if (name === "TimeoutError" || name === "AbortError") {
        response.status(504).json({
          status: "timeout",
          message: "Layanan analisis sedang sibuk, coba lagi sebentar.",
        });
        return;
      }
      response.status(503).json({
        status: "service_unavailable",
        message: "Layanan asisten AI sedang tidak dapat dihubungi, coba lagi nanti.",
      });
    }
  });

  return router;
}
