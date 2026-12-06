import type { ErrorRequestHandler } from "express";
import { ApiError } from "./api-error.js";

function hasErrorType(error: unknown, type: string): boolean {
  return typeof error === "object" && error !== null && "type" in error && error.type === type;
}

export const apiErrorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (hasErrorType(error, "entity.parse.failed")) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Format JSON tidak valid",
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

  console.error("Unhandled API error", error instanceof Error ? error.name : "UnknownError");
  response.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Terjadi kesalahan internal",
    },
  });
};
