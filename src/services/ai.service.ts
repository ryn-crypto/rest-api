import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";
import {
  MESSAGE_CATEGORIES,
  type AiMessageResult,
  type MessageCategory,
  type SanitizedTextMessage,
} from "../types/message.js";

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

  const fallbackReplies: Record<MessageCategory, string> = {
    congratulation: "Terima kasih banyak atas ucapan selamatnya! Semoga kebahagiaan ini juga menyertai Anda.",
    prayer: "Aamiin Yaa Rabbal 'Aalamiin. Terima kasih banyak atas doa tulusnya yang sangat berarti bagi kami.",
    support: "Terima kasih banyak atas dukungan dan semangat yang diberikan kepada kami!",
    humor: "Hehe, terima kasih banyak ya atas ucapannya yang seru dan menghibur! Sukses selalu!",
    neutral: "Terima kasih banyak atas ucapan dan perhatiannya di hari bahagia kami!",
    other: "Terima kasih banyak atas ucapan dan perhatiannya di hari bahagia kami!",
  };

  return {
    allowed: true,
    category,
    cleanMessage: input.message,
    reason: "",
    reply: fallbackReplies[category] || fallbackReplies.neutral,
  };
}

function normalizeAiResult(value: unknown, fallbackMessage: string): AiMessageResult {
  if (!value || typeof value !== "object") {
    throw new AppError("AI response is invalid.", 502, "AI_RESPONSE_ERROR", true);
  }

  const data = value as Record<string, unknown>;
  const allowed = typeof data.allowed === "boolean" ? data.allowed : true;
  const category = isMessageCategory(data.category) ? data.category : "other";
  const cleanMessage = typeof data.cleanMessage === "string" && data.cleanMessage.trim()
    ? data.cleanMessage.trim()
    : fallbackMessage;
  const reason = typeof data.reason === "string" ? data.reason : "";
  const reply = typeof data.reply === "string" && data.reply.trim()
    ? data.reply.trim()
    : null;

  return {
    allowed,
    category,
    cleanMessage,
    reason,
    reply,
  };
}

export async function processMessageWithAi(input: SanitizedTextMessage): Promise<AiMessageResult> {
  if (!env.GEMINI_API_KEY) {
    return fallbackProcessMessage(input);
  }

  const prompt = `You are an AI assistant that moderates, categorizes, and generates personalized responses for Indonesian wedding guest messages.
  Analyze the message and return a JSON object with the following fields:
  - allowed (boolean): true if the message is appropriate for a wedding guestbook, false if it contains severe insults, hate speech, spam, or vulgar words used aggressively (like "anjing", "goblok", "bangsat").
  - category (string): Must be exactly one of: "congratulation", "prayer", "support", "humor", "neutral", "other".
  - cleanMessage (string): The cleaned message. If the message is allowed but contains friendly mild slang (like "njir", "anjir", "jir"), censor them by replacing the middle character with an asterisk (e.g., "nj*r", "anj*r", "j*r"). Highly vulgar words should be rejected entirely (allowed: false).
  - reason (string): Brief reason for the categorization or moderation decision.
  - reply (string or null): If allowed is true, write a personal, warm, and friendly reply from the wedding couple (the bride & groom, using first-person plural "kami" or "kita"). The reply must be in Indonesian, match the tone and specific content of the guest's message (e.g., say Aamiin to prayers, laugh back/be playful with humor, express gratitude). It must feel natural and conversational, NOT generic or robotic. If allowed is false, set this field to null.

  Categorization rules (in order of priority):
  1. "humor": If the message contains jokes, friendly teasing, or slang laughter (e.g., "laku juga", "akhirnya nikah juga", "wkwk", "haha", "wkwkwk"), classify it as "humor" even if it also contains congratulations.
  2. "prayer": If the message is primarily a blessing, wish, or prayer (e.g., "Semoga", "Sakinah", "Mawaddah", "Warahmah", "Doa kami"), classify it as "prayer".
  3. "congratulation": If the message is a standard wedding congratulation (e.g., "Selamat!", "Happy wedding").
  4. "support": If the message offers encouragement (e.g., "Semangat", "Lancar terus").
  5. "neutral" / "other": If none of the above apply.

  Message to evaluate:
  ${JSON.stringify({
    guestId: input.guestId,
    name: input.name,
    message: input.message,
  })}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new AppError(`Gemini API request failed: ${response.status} - ${errorText}`, 502, "AI_RESPONSE_ERROR", true);
    }

    const resJson = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string;
          }>;
        };
      }>;
    };
    const contentText = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!contentText) {
      throw new AppError("AI response is empty.", 502, "AI_RESPONSE_ERROR", true);
    }

    return normalizeAiResult(JSON.parse(contentText) as unknown, input.message);
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    const errorMessage = err instanceof Error ? err.message : String(err);
    throw new AppError(`Gemini API connection error: ${errorMessage}`, 502, "AI_RESPONSE_ERROR", true);
  }
}
