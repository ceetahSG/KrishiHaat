import type { Request, RequestHandler } from "express";
import { sendSuccess } from "../../lib/api-response.js";
import { AppError, asyncHandler } from "../../lib/errors.js";
import { aiChatSchema } from "./ai.schemas.js";
import type { createAiChatService } from "./ai.service.js";

type AiChat = ReturnType<typeof createAiChatService>;

function authenticatedBuyerEmail(req: Request): string {
  if (!req.dbUser) {
    throw new AppError(401, "Unauthorized");
  }
  return req.dbUser.email.trim().toLowerCase();
}

export function createAiController(chat: AiChat) {
  const handleChat: RequestHandler = asyncHandler(async (req, res) => {
    const input = aiChatSchema.parse(req.body);
    sendSuccess(res, await chat(input, authenticatedBuyerEmail(req)));
  });

  return { handleChat };
}
