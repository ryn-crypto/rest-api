import { z } from "zod";
import { AppError } from "../errors/app-error.js";
import type { AudioMessageInput, TextMessageInput } from "../types/message.js";

const textMessageSchema = z.object({
  guestId: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(120),
  message: z.string().trim().min(2).max(1000),
});

export function validateTextMessage(body: unknown): TextMessageInput {
  const result = textMessageSchema.safeParse(body);

  if (!result.success) {
    throw new AppError("Validation failed.", 400, "VALIDATION_ERROR", true);
  }

  return result.data;
}

const audioMessageSchema = z.object({
  guestId: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(120),
  message: z.string().trim().min(2).max(1000),
  audioUrl: z.string().trim().url(),
});

export function validateAudioMessage(body: unknown): AudioMessageInput {
  const result = audioMessageSchema.safeParse(body);

  if (!result.success) {
    throw new AppError("Validation failed.", 400, "VALIDATION_ERROR", true);
  }

  return result.data;
}
