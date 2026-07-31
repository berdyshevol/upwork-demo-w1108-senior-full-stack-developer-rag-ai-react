export type RealProvider = "anthropic" | "openai" | "google";
export type ByokProvider = RealProvider | "mock";

export interface ByokConfig {
  provider: ByokProvider;
  apiKey: string;
  model: string;
}

export interface ModelOption {
  value: string;
  label: string;
}

export const PROVIDER_LABELS: Record<RealProvider, string> = {
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google",
};

export const PROVIDER_MODELS: Record<RealProvider, ModelOption[]> = {
  anthropic: [
    { value: "claude-haiku-4-5", label: "Claude Haiku 4.5" },
    { value: "claude-sonnet-4-6", label: "Claude Sonnet 4.6" },
    { value: "claude-opus-4-7", label: "Claude Opus 4.7" },
  ],
  openai: [
    { value: "gpt-4o-mini", label: "GPT-4o mini" },
    { value: "gpt-4o", label: "GPT-4o" },
    { value: "o1-mini", label: "o1-mini" },
  ],
  google: [
    { value: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
    { value: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
  ],
};

export const REAL_PROVIDERS: RealProvider[] = ["anthropic", "openai", "google"];

const STORAGE_KEY = "byok";

export function loadByok(): ByokConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.provider !== "string" ||
      typeof parsed.apiKey !== "string" ||
      typeof parsed.model !== "string"
    ) {
      return null;
    }
    return parsed as ByokConfig;
  } catch {
    return null;
  }
}

export function saveByok(config: ByokConfig): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function clearByok(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

export function hasUsableKey(config: ByokConfig | null): boolean {
  return Boolean(config && config.provider && config.apiKey && config.model);
}
