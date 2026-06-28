import { env } from "../config/env.js";
import { getSupabase } from "../config/supabase.js";
import { AppError } from "../errors/app-error.js";
import type { AiMessageResult, AudioMessageInput, SanitizedTextMessage, StoredMessage } from "../types/message.js";

const localMessages = new Map<string, StoredMessage>();

export async function saveGuestMessage(
  input: SanitizedTextMessage,
  aiResult: AiMessageResult,
  aiStatus: "pending" | "processed" | "failed" = "processed",
): Promise<StoredMessage> {
  const supabase = getSupabase();

  const initialReactions = { love: 0, pray: 0, celebrate: 0 };
  if (aiResult.allowed) {
    if (aiResult.category === "prayer") {
      initialReactions.pray = 1;
    } else if (aiResult.category === "congratulation" || aiResult.category === "humor") {
      initialReactions.celebrate = 1;
    } else {
      initialReactions.love = 1;
    }
  }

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
        reactions: initialReactions,
        reply: aiResult.reply,
        aiStatus,
        retryCount: 0,
      };

      localMessages.set(id, message);
      return message;
    }

    throw new AppError("Supabase is not configured.", 503, "SUPABASE_NOT_CONFIGURED", true);
  }

  // Insert the new guest message with the reply and initial reactions directly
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
      reply: aiResult.reply,
      reactions: initialReactions,
      ai_status: aiStatus,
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
    reply: data.reply,
    aiStatus: data.ai_status,
    retryCount: data.retry_count,
  };
}

export async function saveAudioGuestMessage(
  input: AudioMessageInput,
  aiResult: AiMessageResult,
  aiStatus: "pending" | "processed" | "failed" = "processed",
): Promise<StoredMessage> {
  const supabase = getSupabase();

  const initialReactions = { love: 0, pray: 0, celebrate: 0 };
  if (aiResult.allowed) {
    if (aiResult.category === "prayer") {
      initialReactions.pray = 1;
    } else if (aiResult.category === "congratulation" || aiResult.category === "humor") {
      initialReactions.celebrate = 1;
    } else {
      initialReactions.love = 1;
    }
  }

  if (!supabase) {
    if (env.NODE_ENV !== "production") {
      const id = `local_${Date.now().toString(36)}`;
      const message: StoredMessage = {
        id,
        type: "audio",
        guestId: input.guestId,
        name: input.name,
        originalMessage: input.message,
        cleanMessage: aiResult.cleanMessage,
        audioUrl: input.audioUrl,
        category: aiResult.category,
        allowed: aiResult.allowed,
        reason: aiResult.reason,
        reactions: initialReactions,
        reply: aiResult.reply,
        aiStatus,
        retryCount: 0,
      };

      localMessages.set(id, message);
      return message;
    }

    throw new AppError("Supabase is not configured.", 503, "SUPABASE_NOT_CONFIGURED", true);
  }

  // Insert the new guest audio message with the reply and initial reactions directly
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
      type: "audio",
      audio_url: input.audioUrl,
      reply: aiResult.reply,
      reactions: initialReactions,
      ai_status: aiStatus,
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
    reply: data.reply,
    aiStatus: data.ai_status,
    retryCount: data.retry_count,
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
          reply: msg.reply,
        }));
    }
    throw new AppError("Supabase is not configured.", 503, "SUPABASE_NOT_CONFIGURED", true);
  }

  const { data, error } = await supabase
    .from("guest_messages")
    .select(`
      id,
      type,
      name,
      clean_message,
      audio_url,
      category,
      reactions,
      created_at,
      reply
    `)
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
    reply: item.reply,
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
    .select("*")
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
    reply: updatedMsg.reply,
    aiStatus: updatedMsg.ai_status,
    retryCount: updatedMsg.retry_count,
  };
}

export async function getPendingMessages(): Promise<StoredMessage[]> {
  const supabase = getSupabase();

  if (!supabase) {
    if (env.NODE_ENV !== "production") {
      return Array.from(localMessages.values()).filter(
        (msg) => msg.aiStatus === "pending" && msg.retryCount < 3
      );
    }
    throw new AppError("Supabase is not configured.", 503, "SUPABASE_NOT_CONFIGURED", true);
  }

  const { data, error } = await supabase
    .from("guest_messages")
    .select("*")
    .eq("ai_status", "pending")
    .lt("retry_count", 3)
    .order("created_at", { ascending: true })
    .limit(5);

  if (error) {
    throw new AppError(`Supabase error: ${error.message}`, 500, "DATABASE_ERROR", true);
  }

  return data.map((item) => ({
    id: item.id,
    type: item.type,
    guestId: item.guest_id,
    name: item.name,
    originalMessage: item.original_message,
    cleanMessage: item.clean_message,
    audioUrl: item.audio_url,
    category: item.category,
    allowed: item.allowed,
    reason: item.reason,
    reactions: item.reactions,
    reply: item.reply,
    aiStatus: item.ai_status,
    retryCount: item.retry_count,
  }));
}

export async function updateProcessedMessage(
  id: string,
  aiResult: AiMessageResult,
): Promise<void> {
  const supabase = getSupabase();

  const initialReactions = { love: 0, pray: 0, celebrate: 0 };
  if (aiResult.allowed) {
    if (aiResult.category === "prayer") {
      initialReactions.pray = 1;
    } else if (aiResult.category === "congratulation" || aiResult.category === "humor") {
      initialReactions.celebrate = 1;
    } else {
      initialReactions.love = 1;
    }
  }

  if (!supabase) {
    if (env.NODE_ENV !== "production") {
      const msg = localMessages.get(id);
      if (msg) {
        msg.cleanMessage = aiResult.cleanMessage;
        msg.category = aiResult.category;
        msg.allowed = aiResult.allowed;
        msg.reason = aiResult.reason;
        msg.reply = aiResult.reply;
        msg.reactions = initialReactions;
        msg.aiStatus = "processed";
        localMessages.set(id, msg);
      }
      return;
    }
    throw new AppError("Supabase is not configured.", 503, "SUPABASE_NOT_CONFIGURED", true);
  }

  const { error } = await supabase
    .from("guest_messages")
    .update({
      clean_message: aiResult.cleanMessage,
      category: aiResult.category,
      allowed: aiResult.allowed,
      reason: aiResult.reason,
      reply: aiResult.reply,
      reactions: initialReactions,
      ai_status: "processed",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    throw new AppError(`Supabase error: ${error.message}`, 500, "DATABASE_ERROR", true);
  }
}

export async function incrementMessageRetry(id: string): Promise<void> {
  const supabase = getSupabase();

  if (!supabase) {
    if (env.NODE_ENV !== "production") {
      const msg = localMessages.get(id);
      if (msg) {
        msg.retryCount += 1;
        if (msg.retryCount >= 3) {
          msg.aiStatus = "failed";
        }
        localMessages.set(id, msg);
      }
      return;
    }
    throw new AppError("Supabase is not configured.", 503, "SUPABASE_NOT_CONFIGURED", true);
  }

  const { data, error: fetchError } = await supabase
    .from("guest_messages")
    .select("retry_count")
    .eq("id", id)
    .single();

  if (fetchError || !data) {
    throw new AppError("Message not found or fetch failed.", 404, "MESSAGE_NOT_FOUND", true);
  }

  const nextRetryCount = (data.retry_count || 0) + 1;
  const nextStatus = nextRetryCount >= 3 ? "failed" : "pending";

  const { error: updateError } = await supabase
    .from("guest_messages")
    .update({
      retry_count: nextRetryCount,
      ai_status: nextStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError) {
    throw new AppError(`Supabase error: ${updateError.message}`, 500, "DATABASE_ERROR", true);
  }
}
