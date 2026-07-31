import { NextRequest } from "next/server";
import { streamText } from "ai";
import { buildContextQuery, retrieveTopK, type KbChunk } from "@/lib/retrieval";
import { getFallbackAnswer } from "@/lib/fallback";
import { getModel, buildMockModel } from "@/lib/llm";
import type { ByokConfig } from "@/lib/byok";

export const runtime = "nodejs";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function toSourcePayload(sources: KbChunk[]) {
  return sources.map((s) => ({ id: s.id, title: s.title, snippet: s.text }));
}

function sourcesHeader(sources: KbChunk[]): string {
  return encodeURIComponent(JSON.stringify(toSourcePayload(sources)));
}

function textStream(text: string): ReadableStream<Uint8Array> {
  const words = text.split(/(\s+)/).filter((w) => w.length > 0);
  const encoder = new TextEncoder();
  let i = 0;
  return new ReadableStream({
    pull(controller) {
      if (i >= words.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(words[i]));
      i += 1;
    },
  });
}

function buildSystemPrompt(sources: KbChunk[]): string {
  const context = sources
    .map((s) => `Source "${s.title}" (id: ${s.id}): ${s.text}`)
    .join("\n");
  return [
    "You are KnowledgeChat, a support assistant for the fictional company Acme SaaS.",
    "Answer the visitor's question using ONLY the knowledge-base sources below.",
    "Be concise (2-4 sentences). If the sources don't cover the question, say so honestly.",
    "",
    "Knowledge base sources:",
    context || "(no relevant sources found)",
  ].join("\n");
}

export async function POST(req: NextRequest) {
  let body: { messages?: ChatMessage[]; byok?: ByokConfig | null };
  try {
    body = await req.json();
  } catch {
    return new Response("Invalid JSON body", { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const byok = body.byok ?? null;
  const lastUser = [...messages].reverse().find((m) => m.role === "user");

  if (!lastUser) {
    return new Response("Missing user message", { status: 400 });
  }

  const contextQuery = buildContextQuery(messages);
  const hasKey = Boolean(byok && byok.provider && byok.apiKey && byok.model);

  if (!hasKey) {
    const fallback = getFallbackAnswer(contextQuery);
    return new Response(textStream(fallback.answer), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Sources": sourcesHeader(fallback.sources),
        "X-Mode": "fallback",
      },
    });
  }

  try {
    const sources = retrieveTopK(contextQuery, 2);
    const system = buildSystemPrompt(sources);
    const isMock = byok!.provider === "mock";

    const model = isMock
      ? buildMockModel(getFallbackAnswer(contextQuery).answer)
      : getModel(byok!);

    const result = streamText({
      model,
      system,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });

    return result.toTextStreamResponse({
      headers: {
        "X-Sources": sourcesHeader(sources),
        "X-Mode": isMock ? "mock" : "live",
      },
    });
  } catch {
    const fallback = getFallbackAnswer(contextQuery);
    return new Response(textStream(fallback.answer), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Sources": sourcesHeader(fallback.sources),
        "X-Mode": "fallback",
      },
    });
  }
}
