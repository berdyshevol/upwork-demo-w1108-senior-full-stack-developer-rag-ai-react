import fallbackData from "@/data/fallbackAnswers.json";
import { getChunksByIds, retrieveTopK, type KbChunk } from "@/lib/retrieval";

export interface FallbackEntry {
  id: string;
  question: string;
  keywords: string[];
  answer: string;
  sourceIds: string[];
}

const entries = fallbackData as FallbackEntry[];

function tokenize(text: string): Set<string> {
  return new Set(text.toLowerCase().match(/[a-z0-9']+/g) ?? []);
}

export interface FallbackResult {
  answer: string;
  sources: KbChunk[];
}

export function getFallbackAnswer(contextQuery: string): FallbackResult {
  const tokens = tokenize(contextQuery);

  let best: FallbackEntry | null = null;
  let bestScore = 0;
  for (const entry of entries) {
    const score = entry.keywords.filter((k) => tokens.has(k)).length;
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (best) {
    return { answer: best.answer, sources: getChunksByIds(best.sourceIds) };
  }

  const topChunks = retrieveTopK(contextQuery, 2);
  const answer =
    topChunks.length > 0 && topChunks[0].score > 0
      ? `I couldn't find an exact match in our knowledge base, but this looks related: ${topChunks[0].text}`
      : "I don't have that in our knowledge base yet. Try asking about pricing, refunds, security, or onboarding.";
  return { answer, sources: topChunks[0]?.score > 0 ? topChunks : [] };
}
