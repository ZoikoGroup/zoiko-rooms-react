import { getConfig } from "../config";
import { OpenAIAdapter } from "./adapters/openai";
import { AnthropicAdapter } from "./adapters/anthropic";
import type { ModelGateway } from "./model-gateway";

/** The configured model gateway; throws when the provider has no API key. */
export function getModelGateway(): ModelGateway {
  const config = getConfig();
  const provider = config.model.provider;
  const apiKey = config.model.apiKey;

  if (!apiKey) {
    const envHint =
      provider === "groq"
        ? "Set GROQ_API_KEY in .env.local"
        : provider === "anthropic"
          ? "Set ANTHROPIC_API_KEY in .env.local"
          : "Set OPENAI_API_KEY in .env.local";
    throw new Error(`No API key configured for provider "${provider}". ${envHint}`);
  }

  if (provider === "groq") {
    return new OpenAIAdapter({
      apiKey,
      modelId: config.model.modelId,
      baseUrl: "https://api.groq.com/openai/v1",
    });
  }

  if (provider === "anthropic") {
    return new AnthropicAdapter({ apiKey, modelId: config.model.modelId });
  }

  return new OpenAIAdapter({ apiKey, modelId: config.model.modelId });
}
