import type { ErrorRequestHandler } from "express";
import { ApiError } from "./api-error.js";

function parseBodyError(error: unknown): { status: number; message: string } | null {
  if (typeof error !== "object" || error === null) {
    return null;
  }
  const type = "type" in error ? String(error.type) : "";
  const status = "status" in error && typeof error.status === "number" ? error.status : null;
  if (type === "entity.parse.failed") {
    return { status: 400, message: "Format JSON tidak valid" };
  }
  if (type === "entity.too.large" || status === 413) {
    return { status: 413, message: "Permintaan terlalu besar" };
  }
  if (status !== null && type.startsWith("entity.")) {
    return { status, message: "Permintaan tidak valid" };
  }
  return null;
}

export const apiErrorHandler: ErrorRequestHandler = (error, request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const bodyError = parseBodyError(error);
  if (bodyError) {
    response.status(bodyError.status).json({
      error: {
        code: "VALIDATION_ERROR",
        message: bodyError.message,
      },
    });
    return;
  }

  if (error instanceof ApiError) {
    response.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    });
    return;
  }

  console.error("Unhandled API error", {
    method: request.method,
    path: request.path,
    ...(error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { name: "UnknownError", type: typeof error }),
  });
  response.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Terjadi kesalahan internal",
    },
  });
};
