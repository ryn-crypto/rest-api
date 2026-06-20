import { Router } from "express";
import {
  getMessagesController,
  reactMessageController,
  submitAudioMessageController,
  submitTextMessageController,
} from "../controllers/message.controller.js";
import { asyncHandler } from "../utils/async-handler.js";

export const messageRouter = Router();

messageRouter.post("/message/text", asyncHandler(submitTextMessageController));
messageRouter.post("/message/audio", asyncHandler(submitAudioMessageController));
messageRouter.get("/messages", asyncHandler(getMessagesController));
messageRouter.patch("/messages/:id/react", asyncHandler(reactMessageController));
