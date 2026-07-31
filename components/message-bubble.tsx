"use client";

import type { ChatMessage } from "@/lib/types";

const MODE_LABEL: Record<NonNullable<ChatMessage["mode"]>, string> = {
  fallback: "Fallback mode",
  mock: "AI mode",
  live: "AI mode",
};

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div
      data-testid={isUser ? "message-user" : "message-assistant"}
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div className={`max-w-[85%] sm:max-w-[70%] ${isUser ? "order-2" : ""}`}>
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
            isUser
              ? "bg-acme-500 text-white"
              : "border border-slate-200 bg-white text-slate-800"
          }`}
        >
          {message.mode && !isUser && (
            <span
              data-testid="message-mode-badge"
              className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${
                message.mode === "fallback"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {MODE_LABEL[message.mode]}
            </span>
          )}
          <p className="whitespace-pre-wrap">
            {message.content}
            {message.pending && (
              <span className="ml-0.5 inline-block animate-pulse">▍</span>
            )}
          </p>
        </div>

        {message.sources && message.sources.length > 0 && (
          <div data-testid="message-sources" className="mt-2 space-y-1.5">
            {message.sources.map((source) => (
              <div
                key={source.id}
                data-testid="source-item"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600"
              >
                <p className="font-semibold text-slate-700">{source.title}</p>
                <p className="line-clamp-2">{source.snippet}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
