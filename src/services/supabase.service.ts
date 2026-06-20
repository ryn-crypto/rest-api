import { env } from "../config/env.js";
import { getSupabase } from "../config/supabase.js";
import { AppError } from "../errors/app-error.js";
import type { AiMessageResult, SanitizedTextMessage, StoredMessage } from "../types/message.js";

const localMessages = new Map<string, StoredMessage>();

export async function saveGuestMessage(
  input: SanitizedTextMessage,
  aiResult: AiMessageResult,
): Promise<StoredMessage> {
  const supabase = getSupabase();

  if (!supabase) {
    if (env.NODE_ENV !== "production") {
      const id = `local_${Date.now().toString(36)}`;
      const message: StoredMessage = {
        id,
        type: "text",
        guestId: input.guestId,
        name: input.name,
        originalMessage: input.message,
        cleanMessage: aiResult.cleanMessage,
        audioUrl: null,
        category: aiResult.category,
        allowed: aiResult.allowed,
        reason: aiResult.reason,
        reactions: { love: 0, pray: 0, celebrate: 0 },
      };

      localMessages.set(id, message);
      return message;
    }

    throw new AppError("Supabase is not configured.", 503, "SUPABASE_NOT_CONFIGURED", true);
  }

  const { data, error } = await supabase
    .from("guest_messages")
    .insert({
      guest_id: input.guestId,
      name: input.name,
      original_message: input.message,
      clean_message: aiResult.cleanMessage,
      category: aiResult.category,
      allowed: aiResult.allowed,
      reason: aiResult.reason,
      type: "text",
    })
    .select()
    .single();

  if (error) {
    throw new AppError(`Supabase error: ${error.message}`, 500, "DATABASE_ERROR", true);
  }

  return {
    id: data.id,
    type: data.type,
    guestId: data.guest_id,
    name: data.name,
    originalMessage: data.original_message,
    cleanMessage: data.clean_message,
    audioUrl: data.audio_url,
    category: data.category,
    allowed: data.allowed,
    reason: data.reason,
    reactions: data.reactions,
  };
}

export async function getActiveMessages(): Promise<Partial<StoredMessage>[]> {
  const supabase = getSupabase();

  if (!supabase) {
    if (env.NODE_ENV !== "production") {
      return Array.from(localMessages.values())
        .filter((msg) => msg.allowed)
        .map((msg) => ({
          id: msg.id,
          type: msg.type,
          name: msg.name,
          cleanMessage: msg.cleanMessage,
          audioUrl: msg.audioUrl,
          category: msg.category,
          reactions: msg.reactions,
        }));
    }
    throw new AppError("Supabase is not configured.", 503, "SUPABASE_NOT_CONFIGURED", true);
  }

  const { data, error } = await supabase
    .from("guest_messages")
    .select("id, type, name, clean_message, audio_url, category, reactions, created_at")
    .eq("allowed", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw new AppError(`Supabase error: ${error.message}`, 500, "DATABASE_ERROR", true);
  }

  return data.map((item) => ({
    id: item.id,
    type: item.type,
    name: item.name,
    cleanMessage: item.clean_message,
    audioUrl: item.audio_url,
    category: item.category,
    reactions: item.reactions,
  }));
}

export async function updateMessageReaction(
  id: string,
  reactionType: "love" | "pray" | "celebrate",
): Promise<StoredMessage> {
  const supabase = getSupabase();

  if (!supabase) {
    if (env.NODE_ENV !== "production") {
      const msg = localMessages.get(id);
      if (!msg) {
        throw new AppError("Message not found.", 404, "MESSAGE_NOT_FOUND", true);
      }
      msg.reactions[reactionType] = (msg.reactions[reactionType] || 0) + 1;
      localMessages.set(id, msg);
      return msg;
    }
    throw new AppError("Supabase is not configured.", 503, "SUPABASE_NOT_CONFIGURED", true);
  }

  const { data: currentMsg, error: fetchError } = await supabase
    .from("guest_messages")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchError || !currentMsg) {
    throw new AppError("Message not found or fetch failed.", 404, "MESSAGE_NOT_FOUND", true);
  }

  const currentReactions = currentMsg.reactions || { love: 0, pray: 0, celebrate: 0 };
  const updatedReactions = {
    ...currentReactions,
    [reactionType]: (currentReactions[reactionType] || 0) + 1,
  };

  const { data: updatedMsg, error: updateError } = await supabase
    .from("guest_messages")
    .update({ reactions: updatedReactions })
    .eq("id", id)
    .select()
    .single();

  if (updateError || !updatedMsg) {
    throw new AppError("Failed to update reaction.", 500, "DATABASE_ERROR", true);
  }

  return {
    id: updatedMsg.id,
    type: updatedMsg.type,
    guestId: updatedMsg.guest_id,
    name: updatedMsg.name,
    originalMessage: updatedMsg.original_message,
    cleanMessage: updatedMsg.clean_message,
    audioUrl: updatedMsg.audio_url,
    category: updatedMsg.category,
    allowed: updatedMsg.allowed,
    reason: updatedMsg.reason,
    reactions: updatedMsg.reactions,
  };
}
