import { Router } from "express";
import Joi from "joi";
import { authenticate, requireRoles } from "../auth/middleware.js";
import type { AuthService } from "../auth/service.js";
import { ApiError } from "../errors/api-error.js";
import type { AuditRepository } from "./types.js";

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

const isoDateSchema = Joi.string().custom((value: string, helpers) =>
  isIsoDate(value) ? value : helpers.error("string.pattern.base"),
);

const listSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  action: Joi.string().trim().max(64).optional(),
  entityType: Joi.string().trim().max(64).optional(),
  entityId: Joi.string().uuid().optional(),
  actorId: Joi.string().uuid().optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
})
  .unknown(false)
  .custom((v, helpers) => {
    if (v.from && v.to && v.from > v.to) return helpers.error("any.invalid");
    return v;
  });

const recentSchema = Joi.object({
  limit: Joi.number().integer().min(1).max(50).default(15),
}).unknown(false);

export function createAuditRouter(authService: AuthService, repository: AuditRepository): Router {
  const router = Router();
  const authed = authenticate(authService);

  router.get(
    "/audit/logs",
    authed,
    requireRoles("pemilik", "admin"),
    async (request, response, next) => {
      const { error, value } = listSchema.validate(request.query, {
        abortEarly: false,
        convert: true,
      });
      if (error) {
        return next(new ApiError(400, "VALIDATION_ERROR", "Parameter audit tidak valid"));
      }
      try {
        response.json(await repository.list(value));
      } catch (err) {
        next(err);
      }
    },
  );

  router.get(
    "/audit/activity",
    authed,
    requireRoles("pemilik", "admin"),
    async (request, response, next) => {
      const { error, value } = recentSchema.validate(request.query, {
        abortEarly: false,
        convert: true,
      });
      if (error) {
        return next(new ApiError(400, "VALIDATION_ERROR", "Parameter audit tidak valid"));
      }
      try {
        response.json({ items: await repository.recent(value.limit) });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
