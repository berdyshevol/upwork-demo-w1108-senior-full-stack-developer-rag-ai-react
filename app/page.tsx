"use client";

import { useEffect, useRef, useState } from "react";
import { MessageBubble } from "@/components/message-bubble";
import { SampleChips } from "@/components/sample-chips";
import { SettingsDialog } from "@/components/settings-dialog";
import { clearByok, hasUsableKey, loadByok, saveByok, type ByokConfig } from "@/lib/byok";
import type { ChatMessage, SourceItem } from "@/lib/types";

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `msg-${idCounter}`;
}

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [byok, setByok] = useState<ByokConfig | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setByok(loadByok());
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const keyConfigured = hasUsableKey(byok);

  async function sendMessage(content: string) {
    const trimmed = content.trim();
    if (!trimmed || isSending) return;

    const userMessage: ChatMessage = { id: nextId(), role: "user", content: trimmed };
    const assistantId = nextId();
    const history = [...messages, userMessage].map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: assistantId, role: "assistant", content: "", pending: true },
    ]);
    setInput("");
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, byok }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Request failed with status ${res.status}`);
      }

      let sources: SourceItem[] = [];
      const rawSources = res.headers.get("X-Sources");
      if (rawSources) {
        try {
          sources = JSON.parse(decodeURIComponent(rawSources));
        } catch {
          sources = [];
        }
      }
      const mode = (res.headers.get("X-Mode") as ChatMessage["mode"]) ?? "fallback";

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let content = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        content += decoder.decode(value, { stream: true });
        const snapshot = content;
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: snapshot, mode } : m)),
        );
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content, sources, mode, pending: false } : m,
        ),
      );
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: "Something went wrong reaching the chat service. Please try again.",
                pending: false,
              }
            : m,
        ),
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">KnowledgeChat</h1>
          <p className="text-xs text-slate-500">Grounded answers for Acme SaaS, with sources</p>
        </div>
        <button
          type="button"
          data-testid="settings-button"
          onClick={() => setSettingsOpen(true)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Settings
        </button>
      </header>

      {!keyConfigured && (
        <div
          data-testid="fallback-banner"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 sm:px-6"
        >
          <span data-testid="ai-hint">
            Fallback mode: answers come from seeded knowledge-base responses. Choose a provider
            and paste your API key in Settings to enable live AI.
          </span>
        </div>
      )}

      <main
        data-testid="message-list"
        className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6"
      >
        {messages.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
            Ask a question about Acme SaaS pricing, refunds, security, or onboarding — or pick a
            sample question below.
          </div>
        )}
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
        <div ref={bottomRef} />
      </main>

      <SampleChips onPick={sendMessage} disabled={isSending} />

      <form
        className="flex items-center gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6"
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
      >
        <input
          data-testid="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about pricing, refunds, security, onboarding..."
          disabled={isSending}
          className="flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm focus:border-acme-500 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          data-testid="send-button"
          disabled={isSending || !input.trim()}
          className="rounded-full bg-acme-500 px-4 py-2 text-sm font-medium text-white hover:bg-acme-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
        </button>
      </form>

      <SettingsDialog
        open={settingsOpen}
        initial={byok}
        onClose={() => setSettingsOpen(false)}
        onSave={(config) => {
          saveByok(config);
          setByok(config);
        }}
        onClear={() => {
          clearByok();
          setByok(null);
        }}
      />
    </div>
  );
}
