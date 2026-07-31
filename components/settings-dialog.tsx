"use client";

import { useEffect, useState } from "react";
import {
  PROVIDER_LABELS,
  PROVIDER_MODELS,
  REAL_PROVIDERS,
  type ByokConfig,
  type RealProvider,
} from "@/lib/byok";

interface SettingsDialogProps {
  open: boolean;
  initial: ByokConfig | null;
  onClose: () => void;
  onSave: (config: ByokConfig) => void;
  onClear: () => void;
}

function isRealProvider(value: string): value is RealProvider {
  return (REAL_PROVIDERS as string[]).includes(value);
}

export function SettingsDialog({ open, initial, onClose, onSave, onClear }: SettingsDialogProps) {
  const initialProvider: RealProvider =
    initial && isRealProvider(initial.provider) ? initial.provider : "anthropic";

  const [provider, setProvider] = useState<RealProvider>(initialProvider);
  const [apiKey, setApiKey] = useState(initial?.apiKey ?? "");
  const [model, setModel] = useState(initial?.model ?? PROVIDER_MODELS[initialProvider][0].value);

  useEffect(() => {
    if (!open) return;
    const nextProvider = initial && isRealProvider(initial.provider) ? initial.provider : "anthropic";
    setProvider(nextProvider);
    setApiKey(initial?.apiKey ?? "");
    setModel(initial?.model ?? PROVIDER_MODELS[nextProvider][0].value);
  }, [open, initial]);

  if (!open) return null;

  function handleProviderChange(next: RealProvider) {
    setProvider(next);
    setModel(PROVIDER_MODELS[next][0].value);
  }

  function handleSave() {
    onSave({ provider, apiKey: apiKey.trim(), model });
    onClose();
  }

  function handleClear() {
    onClear();
    setApiKey("");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        data-testid="settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="AI provider settings"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-slate-900">AI provider settings</h2>
        <p className="mt-1 text-sm text-slate-500">
          Bring your own API key. It is stored only in this browser&apos;s local storage and is
          sent straight to your chosen provider for your own requests — never to our server or
          logs beyond proxying your own call.
        </p>

        <div className="mt-4 space-y-4">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Provider</span>
            <select
              data-testid="settings-provider"
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value as RealProvider)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {REAL_PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {PROVIDER_LABELS[p]}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">
              {PROVIDER_LABELS[provider]} API key
            </span>
            <input
              data-testid="settings-apikey"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Model</span>
            <select
              data-testid="settings-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {PROVIDER_MODELS[provider].map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-6 flex justify-between gap-2">
          <button
            type="button"
            data-testid="settings-clear"
            onClick={handleClear}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            Clear key
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="settings-save"
              onClick={handleSave}
              disabled={!apiKey.trim()}
              className="rounded-lg bg-acme-500 px-4 py-2 text-sm font-medium text-white hover:bg-acme-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
