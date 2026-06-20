import { FieldValue } from "firebase-admin/firestore";
import { env } from "../config/env.js";
import { getDb } from "../config/firebase.js";
import { AppError } from "../errors/app-error.js";
import type { AiMessageResult, SanitizedTextMessage, StoredMessage } from "../types/message.js";

const localMessages = new Map<string, StoredMessage>();

export async function saveGuestMessage(
  input: SanitizedTextMessage,
  aiResult: AiMessageResult,
): Promise<StoredMessage> {
  const db = getDb();

  if (!db) {
    if (env.NODE_ENV !== "production") {
      const id = `local_${Date.now().toString(36)}`;
      const message: StoredMessage = {
        id,
        guestId: input.guestId,
        name: input.name,
        originalMessage: input.message,
        cleanMessage: aiResult.cleanMessage,
        category: aiResult.category,
        allowed: aiResult.allowed,
        reason: aiResult.reason,
      };

      localMessages.set(id, message);
      return message;
    }

    throw new AppError("Firebase is not configured.", 503, "FIREBASE_NOT_CONFIGURED", true);
  }

  const docRef = db.collection("guestMessages").doc();

  await docRef.set({
    guestId: input.guestId,
    name: input.name,
    originalMessage: input.message,
    cleanMessage: aiResult.cleanMessage,
    category: aiResult.category,
    allowed: aiResult.allowed,
    reason: aiResult.reason,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return {
    id: docRef.id,
    guestId: input.guestId,
    name: input.name,
    originalMessage: input.message,
    cleanMessage: aiResult.cleanMessage,
    category: aiResult.category,
    allowed: aiResult.allowed,
    reason: aiResult.reason,
  };
}
