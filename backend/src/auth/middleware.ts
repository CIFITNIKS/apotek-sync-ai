import type { RequestHandler } from "express";
import { ApiError } from "../errors/api-error.js";
import type { AuthService } from "./service.js";
import type { UserRole } from "./types.js";

export function authenticate(authService: AuthService): RequestHandler {
  return async (request, _response, next) => {
    const match = request.header("authorization")?.match(/^Bearer\s+([^\s]+)$/i);
    if (!match) {
      next(new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan"));
      return;
    }

    request.authUser = await authService.authenticate(match[1]);
    next();
  };
}

export function requireRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.authUser) {
      next(new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan"));
      return;
    }

    if (!allowedRoles.includes(request.authUser.role)) {
      next(new ApiError(403, "FORBIDDEN", "Kamu tidak memiliki izin untuk mengakses resource ini"));
      return;
    }

    next();
  };
}
