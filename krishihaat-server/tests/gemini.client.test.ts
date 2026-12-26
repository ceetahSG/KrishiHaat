import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createGeminiGenerator,
  GEMINI_TIMEOUT_MS,
  type GeminiInteractionRequest,
} from "../src/modules/ai/gemini.client.js";

test("Gemini generator sends the system prompt statelessly through the Interactions API", async () => {
  let receivedRequest: GeminiInteractionRequest | undefined;
  let receivedTimeout: number | undefined;
  const generator = createGeminiGenerator(
    {
      apiKey: "server-only-test-key",
      model: "gemini-4-neon",
    },
    async (request, options) => {
      receivedRequest = request;
      receivedTimeout = options.timeout_ms;
      return { output_text: "Here is a matching harvest." };
    },
  );

  const output = await generator.generate('{"question":"mangoes in Dhaka"}');

  assert.equal(output, "Here is a matching harvest.");
  assert.equal(receivedRequest?.model, "gemini-4-neon");
  assert.equal(receivedRequest?.input, '{"question":"mangoes in Dhaka"}');
  assert.equal(receivedRequest?.store, false);
  assert.match(receivedRequest?.system_instruction ?? "", /Never invent a batch/);
  assert.match(receivedRequest?.system_instruction ?? "", /agriculture/i);
  assert.equal(receivedTimeout, GEMINI_TIMEOUT_MS);
  assert.equal(
    JSON.stringify(receivedRequest).includes("server-only-test-key"),
    false,
  );
});
