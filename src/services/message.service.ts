import { saveAudioGuestMessage, saveGuestMessage } from "./supabase.service.js";
import type { AudioMessageInput, StoredMessage, TextMessageInput } from "../types/message.js";
import { sanitizeTextMessage } from "../utils/sanitize.js";

export async function submitTextMessage(input: TextMessageInput): Promise<StoredMessage> {
  const sanitizedInput = sanitizeTextMessage(input);
  
  const initialAiResult = {
    allowed: false,
    category: "neutral" as const,
    cleanMessage: sanitizedInput.message,
    reason: "Pending AI moderation",
    reply: null,
  };

  return saveGuestMessage(sanitizedInput, initialAiResult, "pending");
}

export async function submitAudioMessage(input: AudioMessageInput): Promise<StoredMessage> {
  const sanitizedText = sanitizeTextMessage({
    guestId: input.guestId,
    name: input.name,
    message: input.message,
  });

  const sanitizedInput: AudioMessageInput = {
    ...input,
    name: sanitizedText.name,
    message: sanitizedText.message,
  };

  const initialAiResult = {
    allowed: false,
    category: "neutral" as const,
    cleanMessage: sanitizedInput.message,
    reason: "Pending AI moderation",
    reply: null,
  };

  return saveAudioGuestMessage(sanitizedInput, initialAiResult, "pending");
}
