import type { Request, Response } from "express";
import { AppError } from "../errors/app-error.js";
import { submitTextMessage } from "../services/message.service.js";
import { validateTextMessage } from "../utils/validation.js";

export async function submitTextMessageController(req: Request, res: Response) {
  const payload = validateTextMessage(req.body);
  const message = await submitTextMessage(payload);

  res.status(201).json({
    success: true,
    data: {
      id: message.id,
      category: message.category,
      allowed: message.allowed,
    },
  });
}

export async function submitAudioMessageController(_req: Request, _res: Response) {
  throw new AppError("Audio processing is not implemented in MVP.", 501, "AUDIO_NOT_IMPLEMENTED", true);
}
