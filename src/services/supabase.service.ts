import { env } from "../config/env.js";
import { getSupabase } from "../config/supabase.js";
import { AppError } from "../errors/app-error.js";
import type { AiMessageResult, AudioMessageInput, SanitizedTextMessage, StoredMessage } from "../types/message.js";

const localMessages = new Map<string, StoredMessage>();

const LOCAL_REPLY_TEMPLATES: Record<string, string[]> = {
  congratulation: [
    "Terima kasih banyak ya atas ucapan selamat dan kehadirannya!",
    "Terima kasih banyak! Kehadiran dan ucapan kalian sangat berarti bagi kami.",
    "Terima kasih banyak atas ucapan selamatnya! Semoga kebahagiaan ini juga menular kepada kalian.",
  ],
  prayer: [
    "Aamiin Yaa Rabbal 'Aalamiin. Terima kasih banyak atas doa tulusnya ya!",
    "Aamiin, terima kasih banyak atas doa baiknya. Semoga doa terbaik itu juga kembali kepada kalian.",
    "Aamiin. Terima kasih banyak ya! Semoga kami bisa menjadi keluarga yang sakinah, mawaddah, warahmah.",
  ],
  support: [
    "Terima kasih banyak atas dukungannya! Semangat ini akan selalu kami bawa.",
    "Terima kasih banyak! Dukungan dan doa kalian memberi kekuatan lebih bagi kami.",
  ],
  humor: [
    "Hahaha terima kasih banyak ya! Doakan juga biar cepat menyusul ya!",
    "Wkwkwk terima kasih banyak bro! Doakan biar kami tetap seru dan kompak selalu ya!",
  ],
  neutral: [
    "Terima kasih banyak atas kehadirannya ya! Semoga hari Anda menyenangkan.",
    "Terima kasih banyak atas ucapan dan perhatiannya.",
  ],
  other: [
    "Terima kasih banyak atas kehadirannya ya! Semoga hari Anda menyenangkan.",
    "Terima kasih banyak atas ucapan dan perhatiannya.",
  ],
};

export async function saveGuestMessage(
  input: SanitizedTextMessage,
  aiResult: AiMessageResult,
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
  };
}

export async function saveAudioGuestMessage(
  input: AudioMessageInput,
  aiResult: AiMessageResult,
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

  return data.map((item: any) => ({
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
  };
}
