import { processMessageWithAi } from "./ai.service.js";
import { saveAudioGuestMessage, saveGuestMessage } from "./supabase.service.js";
import type { AudioMessageInput, StoredMessage, TextMessageInput } from "../types/message.js";
import { sanitizeTextMessage } from "../utils/sanitize.js";

export async function submitTextMessage(input: TextMessageInput): Promise<StoredMessage> {
  const sanitizedInput = sanitizeTextMessage(input);
  const aiResult = await processMessageWithAi(sanitizedInput);

  return saveGuestMessage(sanitizedInput, aiResult);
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

  const aiResult = await processMessageWithAi({
    guestId: sanitizedInput.guestId,
    name: sanitizedInput.name,
    message: sanitizedInput.message,
  });

  return saveAudioGuestMessage(sanitizedInput, aiResult);
}
