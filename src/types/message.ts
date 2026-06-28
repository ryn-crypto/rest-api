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

export type AudioMessageInput = {
  guestId: string;
  name: string;
  message: string;
  audioUrl: string;
};

export type AiMessageResult = {
  allowed: boolean;
  category: MessageCategory;
  cleanMessage: string;
  reason: string;
  reply: string | null;
};

export type MessageType = "text" | "audio";

export type StoredMessage = {
  id: string;
  type: MessageType;
  guestId: string;
  name: string;
  originalMessage: string | null;
  cleanMessage: string | null;
  audioUrl: string | null;
  category: MessageCategory;
  allowed: boolean;
  reason: string;
  reactions: {
    love: number;
    pray: number;
    celebrate: number;
  };
  reply: string | null;
  aiStatus: "pending" | "processed" | "failed";
  retryCount: number;
};
