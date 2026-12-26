import { Router } from "express";
import type { AuthMiddlewares } from "../../middlewares/auth.js";
import { createAiController } from "./ai.controller.js";
import { createAiChatService } from "./ai.service.js";
import {
  createGeminiGenerator,
  type GeminiConfig,
  type GeminiGenerator,
} from "./gemini.client.js";

export function createAiRouter(
  auth: AuthMiddlewares,
  config: GeminiConfig,
  generator?: GeminiGenerator,
): Router {
  const router = Router();
  const chat = createAiChatService(
    generator ?? createGeminiGenerator(config),
  );
  const controller = createAiController(chat);

  router.post(
    "/chat",
    auth.verifyToken,
    auth.verifyUser,
    controller.handleChat,
  );
  return router;
}
