import sanitizeHtml from "sanitize-html";
import type { SanitizedTextMessage, TextMessageInput } from "../types/message.js";

function cleanText(value: string) {
  return sanitizeHtml(value, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function sanitizeTextMessage(input: TextMessageInput): SanitizedTextMessage {
  return {
    guestId: cleanText(input.guestId),
    name: cleanText(input.name),
    message: cleanText(input.message),
  };
}
