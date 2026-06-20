export const MESSAGE_CATEGORIES = [
  "congratulation",
  "prayer",
  "support",
  "humor",
  "neutral",
  "other",
] as const;

export type MessageCategory = (typeof MESSAGE_CATEGORIES)[number];

export type TextMessageInput = {
  guestId: string;
  name: string;
  message: string;
};

export type SanitizedTextMessage = TextMessageInput;

export type AiMessageResult = {
  allowed: boolean;
  category: MessageCategory;
  cleanMessage: string;
  reason: string;
};

export type StoredMessage = {
  id: string;
  guestId: string;
  name: string;
  originalMessage: string;
  cleanMessage: string;
  category: MessageCategory;
  allowed: boolean;
  reason: string;
};
