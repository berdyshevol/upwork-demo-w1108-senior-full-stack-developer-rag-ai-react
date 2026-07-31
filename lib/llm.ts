import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { MockLanguageModelV4, convertArrayToReadableStream } from "ai/test";
import type { LanguageModel } from "ai";
import type { ByokConfig, RealProvider } from "@/lib/byok";

// The visitor's API key arrives per-request in the POST body and is used
// only to construct a model instance for that single call — never logged,
// never persisted, never read from an environment variable.
export function getModel(byok: ByokConfig): LanguageModel {
  const provider = byok.provider as RealProvider;
  switch (provider) {
    case "anthropic":
      return createAnthropic({ apiKey: byok.apiKey })(byok.model);
    case "openai":
      return createOpenAI({ apiKey: byok.apiKey })(byok.model);
    case "google":
      return createGoogleGenerativeAI({ apiKey: byok.apiKey })(byok.model);
    default:
      throw new Error(`Unsupported provider: ${byok.provider}`);
  }
}

// Used only when byok.provider === "mock", a sentinel that behavioral tests
// seed into localStorage so the BYOK happy path can be exercised without a
// real API key. Streams the given text through the real streamText() code
// path via a fake LanguageModelV4 instead of hitting a live model.
export function buildMockModel(replyText: string): LanguageModel {
  const words = replyText.split(/(\s+)/).filter((w) => w.length > 0);
  const streamParts = [
    { type: "stream-start" as const, warnings: [] },
    { type: "text-start" as const, id: "mock-1" },
    ...words.map((delta) => ({ type: "text-delta" as const, id: "mock-1", delta })),
    { type: "text-end" as const, id: "mock-1" },
    {
      type: "finish" as const,
      finishReason: { unified: "stop" as const, raw: undefined },
      usage: {
        inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: words.length, text: words.length, reasoning: undefined },
      },
    },
  ];
  return new MockLanguageModelV4({
    modelId: "mock-model",
    doStream: { stream: convertArrayToReadableStream(streamParts) },
  });
}
