import type { Request, Response } from "express";
import { AppError } from "../errors/app-error.js";
import { submitAudioMessage, submitTextMessage } from "../services/message.service.js";
import { validateAudioMessage, validateTextMessage } from "../utils/validation.js";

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

export async function submitAudioMessageController(req: Request, res: Response) {
  const payload = validateAudioMessage(req.body);
  const message = await submitAudioMessage(payload);

  res.status(201).json({
    success: true,
    data: {
      id: message.id,
      category: message.category,
      allowed: message.allowed,
    },
  });
}

export async function getMessagesController(_req: Request, res: Response) {
  const { getActiveMessages } = await import("../services/supabase.service.js");
  const messages = await getActiveMessages();
  res.status(200).json({
    success: true,
    data: messages,
  });
}

export async function reactMessageController(req: Request, res: Response) {
  const { id } = req.params;
  const { reaction } = req.body;

  if (reaction !== "love" && reaction !== "pray" && reaction !== "celebrate") {
    throw new AppError("Invalid reaction type. Must be 'love', 'pray', or 'celebrate'.", 400, "VALIDATION_ERROR", true);
  }

  const { updateMessageReaction } = await import("../services/supabase.service.js");
  const updatedMessage = await updateMessageReaction(id as string, reaction as "love" | "pray" | "celebrate");

  res.status(200).json({
    success: true,
    data: {
      id: updatedMessage.id,
      reactions: updatedMessage.reactions,
    },
  });
}
