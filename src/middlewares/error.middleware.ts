import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/app-error.js";
import { env } from "../config/env.js";

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  const appError = error instanceof AppError
    ? error
    : new AppError("Internal server error.", 500, "INTERNAL_ERROR");

  if (env.NODE_ENV !== "test") {
    console.error({
      code: appError.code,
      message: appError.message,
      stack: env.NODE_ENV === "development" ? appError.stack : undefined,
    });
  }

  res.status(appError.statusCode).json({
    success: false,
    message: appError.expose ? appError.message : "Internal server error.",
    code: appError.code,
  });
};
