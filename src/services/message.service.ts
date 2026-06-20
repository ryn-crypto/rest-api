import { processMessageWithAi } from "./ai.service.js";
import { saveGuestMessage } from "./firebase.service.js";
import type { StoredMessage, TextMessageInput } from "../types/message.js";
import { sanitizeTextMessage } from "../utils/sanitize.js";

export async function submitTextMessage(input: TextMessageInput): Promise<StoredMessage> {
  const sanitizedInput = sanitizeTextMessage(input);
  const aiResult = await processMessageWithAi(sanitizedInput);

  return saveGuestMessage(sanitizedInput, aiResult);
}
