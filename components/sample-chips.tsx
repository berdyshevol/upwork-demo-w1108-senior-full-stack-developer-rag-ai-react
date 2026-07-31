"use client";

import { SAMPLE_QUESTIONS } from "@/lib/types";

interface SampleChipsProps {
  onPick: (question: string) => void;
  disabled?: boolean;
}

export function SampleChips({ onPick, disabled }: SampleChipsProps) {
  return (
    <div
      data-testid="sample-chips"
      className="flex flex-wrap gap-2 px-4 py-3 sm:px-6"
    >
      {SAMPLE_QUESTIONS.map((question) => (
        <button
          key={question}
          type="button"
          data-testid="sample-chip"
          disabled={disabled}
          onClick={() => onPick(question)}
          className="rounded-full border border-acme-100 bg-white px-3 py-1.5 text-sm text-acme-700 shadow-sm transition hover:border-acme-500 hover:text-acme-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {question}
        </button>
      ))}
    </div>
  );
}
