import OpenAI from "openai";
import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";
import {
  MESSAGE_CATEGORIES,
  type AiMessageResult,
  type MessageCategory,
  type SanitizedTextMessage,
} from "../types/message.js";

const openai = env.OPENAI_API_KEY ? new OpenAI({ apiKey: env.OPENAI_API_KEY }) : null;

function isMessageCategory(value: unknown): value is MessageCategory {
  return typeof value === "string" && MESSAGE_CATEGORIES.includes(value as MessageCategory);
}

function fallbackProcessMessage(input: SanitizedTextMessage): AiMessageResult {
  const lowerMessage = input.message.toLowerCase();
  const category: MessageCategory = lowerMessage.includes("wkwk") || lowerMessage.includes("haha")
    ? "humor"
    : lowerMessage.includes("semoga") || lowerMessage.includes("doa")
      ? "prayer"
      : lowerMessage.includes("selamat") || lowerMessage.includes("happy wedding")
        ? "congratulation"
        : lowerMessage.includes("semangat") || lowerMessage.includes("kuat")
          ? "support"
          : "neutral";

  return {
    allowed: true,
    category,
    cleanMessage: input.message,
    reason: "",
  };
}

function normalizeAiResult(value: unknown, fallbackMessage: string): AiMessageResult {
  if (!value || typeof value !== "object") {
    throw new AppError("AI response is invalid.", 502, "AI_RESPONSE_ERROR");
  }

  const data = value as Record<string, unknown>;
  const allowed = typeof data.allowed === "boolean" ? data.allowed : true;
  const category = isMessageCategory(data.category) ? data.category : "other";
  const cleanMessage = typeof data.cleanMessage === "string" && data.cleanMessage.trim()
    ? data.cleanMessage.trim()
    : fallbackMessage;
  const reason = typeof data.reason === "string" ? data.reason : "";

  return {
    allowed,
    category,
    cleanMessage,
    reason,
  };
}

export async function processMessageWithAi(input: SanitizedTextMessage): Promise<AiMessageResult> {
  if (!openai) {
    return fallbackProcessMessage(input);
  }

  const completion = await openai.chat.completions.create({
    model: env.OPENAI_MODEL,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You moderate and lightly clean Indonesian wedding guest messages. Return only JSON with allowed, category, cleanMessage, and reason. Category must be one of congratulation, prayer, support, humor, neutral, other. Do not change the message meaning.",
      },
      {
        role: "user",
        content: JSON.stringify({
          guestId: input.guestId,
          name: input.name,
          message: input.message,
        }),
      },
    ],
  });

  const content = completion.choices[0]?.message.content;
  if (!content) {
    throw new AppError("AI response is empty.", 502, "AI_RESPONSE_ERROR");
  }

  return normalizeAiResult(JSON.parse(content) as unknown, input.message);
}
