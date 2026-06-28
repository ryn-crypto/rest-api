import type { Request, Response } from "express";
import { env } from "../config/env.js";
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

export async function processPendingMessagesController(req: Request, res: Response) {
  if (env.CRON_SECRET) {
    const authHeader = req.headers.authorization;
    if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
      throw new AppError("Unauthorized trigger.", 401, "UNAUTHORIZED_CRON", true);
    }
  }

  const { getPendingMessages, updateProcessedMessage, incrementMessageRetry } = await import(
    "../services/supabase.service.js"
  );
  const { processMessageWithAi } = await import("../services/ai.service.js");

  let messagesToProcess: Array<{
    id: string;
    guestId: string;
    name: string;
    originalMessage: string | null;
  }> = [];

  const recordId = req.body?.record?.id;

  if (recordId) {
    const { getSupabase } = await import("../config/supabase.js");
    const supabase = getSupabase();
    if (supabase) {
      const { data, error } = await supabase
        .from("guest_messages")
        .select("*")
        .eq("id", recordId)
        .single();

      if (!error && data && data.ai_status === "pending") {
        messagesToProcess.push({
          id: data.id,
          guestId: data.guest_id,
          name: data.name,
          originalMessage: data.original_message,
        });
      }
    } else {
      // Local development mock mode
      const pending = await getPendingMessages();
      const match = pending.find((m) => m.id === recordId);
      if (match) {
        messagesToProcess.push(match);
      }
    }
  } else {
    // Cron / manual GET trigger - process all pending messages
    messagesToProcess = await getPendingMessages();
  }

  const results = [];

  for (const message of messagesToProcess) {
    try {
      const aiResult = await processMessageWithAi({
        guestId: message.guestId,
        name: message.name,
        message: message.originalMessage || "",
      });

      await updateProcessedMessage(message.id, aiResult);
      results.push({ id: message.id, status: "success" });
    } catch (err: unknown) {
      await incrementMessageRetry(message.id);
      const errorMessage = err instanceof Error ? err.message : String(err);
      results.push({ id: message.id, status: "failed", error: errorMessage });
    }
  }

  res.status(200).json({
    success: true,
    processedCount: messagesToProcess.length,
    results,
  });
}
