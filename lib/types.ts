export interface SourceItem {
  id: string;
  title: string;
  snippet: string;
}

export type ChatMode = "fallback" | "mock" | "live";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceItem[];
  mode?: ChatMode;
  pending?: boolean;
}

export const SAMPLE_QUESTIONS: string[] = [
  "What is your refund policy?",
  "How much does Acme SaaS cost?",
  "Is my data secure with Acme SaaS?",
  "How do I get started with onboarding?",
];
