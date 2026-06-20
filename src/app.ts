import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { AppError } from "./errors/app-error.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { healthRouter } from "./routes/health.routes.js";
import { messageRouter } from "./routes/message.routes.js";

export const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || !env.allowedOrigins?.length || env.allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new AppError("Origin is not allowed.", 403, "ORIGIN_NOT_ALLOWED", true));
    },
  }),
);

app.use(express.json({ limit: "1mb" }));

app.use("/api", healthRouter);
app.use("/api", messageRouter);

app.use((_req, _res, next) => {
  next(new AppError("Route not found.", 404, "NOT_FOUND", true));
});

app.use(errorMiddleware);

export default app;
