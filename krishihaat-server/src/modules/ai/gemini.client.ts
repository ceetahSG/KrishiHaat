import { GoogleGenAI } from "@google/genai";
import { HARVEST_ASSISTANT_INSTRUCTIONS } from "./ai.prompt.js";

export interface GeminiInteractionRequest {
  model: string;
  input: string;
  system_instruction: string;
  store: false;
}

export interface GeminiInteractionResponse {
  output_text?: unknown;
}

export interface GeminiGenerator {
  generate(input: string): Promise<unknown>;
}

export type CreateGeminiInteraction = (
  request: GeminiInteractionRequest,
  options: { timeout_ms: number },
) => Promise<GeminiInteractionResponse>;

export interface GeminiConfig {
  apiKey: string;
  model: string;
}

export const GEMINI_TIMEOUT_MS = 25_000;

export function createGeminiGenerator(
  config: GeminiConfig,
  createInteraction?: CreateGeminiInteraction,
): GeminiGenerator {
  const client = createInteraction
    ? undefined
    : new GoogleGenAI({ apiKey: config.apiKey });
  const requestInteraction: CreateGeminiInteraction =
    createInteraction ??
    ((request, options) => {
      if (!client) {
        throw new Error("Gemini client is not initialized");
      }
      return client.interactions.create(request, options);
    });

  return {
    async generate(input) {
      const response = await requestInteraction(
        {
          model: config.model,
          input,
          system_instruction: HARVEST_ASSISTANT_INSTRUCTIONS,
          store: false,
        },
        { timeout_ms: GEMINI_TIMEOUT_MS },
      );
      return response.output_text;
    },
  };
}
