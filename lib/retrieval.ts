import kbData from "@/data/kb.json";

export interface KbChunk {
  id: string;
  title: string;
  text: string;
}

export interface ScoredChunk extends KbChunk {
  score: number;
}

const STOPWORDS = new Set([
  "the", "is", "a", "an", "and", "or", "to", "of", "in", "on", "for", "with",
  "how", "what", "do", "does", "i", "my", "you", "your", "it", "are", "can",
  "will", "be", "at", "as", "by", "from", "that", "this", "get", "me", "so",
]);

// Light suffix-stripping so "cost"/"costs", "secure"/"security" style
// mismatches between a visitor's question and the KB copy still line up,
// without pulling in a full stemming library for a 12-chunk demo corpus.
function stem(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith("es")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
  return word;
}

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9']+/g) ?? [])
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map(stem);
}

const chunks = kbData as KbChunk[];

function chunkText(chunk: KbChunk): string {
  // Title counted twice so a query matching the title outranks an
  // incidental word match buried in body text.
  return `${chunk.title} ${chunk.title} ${chunk.text}`;
}

// Fixed vocabulary + inverse-document-frequency weights built once from the
// knowledge base itself, so retrieval is a deterministic TF-IDF vector space
// (no external embedding API, no hashing collisions in a ~12-chunk corpus).
// IDF matters here: words like "Acme"/"SaaS" appear in nearly every chunk
// and would otherwise drown out the terms that actually distinguish topics.
const vocabulary = new Map<string, number>();
const documentFrequency = new Map<string, number>();
for (const chunk of chunks) {
  const seen = new Set(tokenize(chunkText(chunk)));
  for (const token of seen) {
    if (!vocabulary.has(token)) vocabulary.set(token, vocabulary.size);
    documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
  }
}
const idf = new Map<string, number>();
for (const [token, df] of documentFrequency) {
  idf.set(token, Math.log((1 + chunks.length) / (1 + df)) + 1);
}

function embed(text: string): Float64Array {
  const vec = new Float64Array(vocabulary.size);
  for (const token of tokenize(text)) {
    const idx = vocabulary.get(token);
    if (idx !== undefined) vec[idx] += idf.get(token) ?? 1;
  }
  let norm = 0;
  for (let i = 0; i < vec.length; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < vec.length; i++) vec[i] /= norm;
  return vec;
}

function cosine(a: Float64Array, b: Float64Array): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

// Embeddings are computed lazily on first call and cached in memory for the
// lifetime of the server process, per the demo's "no external vector DB" scope.
let chunkEmbeddings: Map<string, Float64Array> | null = null;

function getChunkEmbeddings(): Map<string, Float64Array> {
  if (!chunkEmbeddings) {
    chunkEmbeddings = new Map(chunks.map((chunk) => [chunk.id, embed(chunkText(chunk))]));
  }
  return chunkEmbeddings;
}

export function retrieveTopK(query: string, k = 2): ScoredChunk[] {
  const embeddings = getChunkEmbeddings();
  const queryVec = embed(query);
  const scored = chunks.map((chunk) => ({
    ...chunk,
    score: cosine(queryVec, embeddings.get(chunk.id)!),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}

export function getChunksByIds(ids: string[]): KbChunk[] {
  return ids
    .map((id) => chunks.find((chunk) => chunk.id === id))
    .filter((chunk): chunk is KbChunk => Boolean(chunk));
}

export function buildContextQuery(messages: { role: string; content: string }[]): string {
  const userTurns = messages.filter((m) => m.role === "user").slice(-3);
  return userTurns.map((m) => m.content).join(" ");
}
