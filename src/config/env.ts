import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4.1-mini"),
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
});

const parsedEnv = envSchema.parse(process.env);

export const env = {
  ...parsedEnv,
  allowedOrigins: parsedEnv.CORS_ORIGIN?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  firebaseConfigured: Boolean(
    parsedEnv.FIREBASE_PROJECT_ID &&
      parsedEnv.FIREBASE_CLIENT_EMAIL &&
      parsedEnv.FIREBASE_PRIVATE_KEY,
  ),
};
