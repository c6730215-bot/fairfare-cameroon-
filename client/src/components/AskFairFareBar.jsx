import React, { useState } from 'react';
import { Sparkles, Send, Loader2, MessageSquareQuote } from 'lucide-react';

const SAMPLE_PROMPTS = [
  'I dey Mile 4 with two big boxes going Bambili at 8 PM and rain dey fall, driver say 1500',
  'Mile 17 to UB junction right now during graduation',
  'Ndokotti to Logbessou campus 2, taxi wants to stop at PK8'
];

export default function AskFairFareBar({ onAsk, loading, lastParsedInfo }) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;
    onAsk(query.trim());
  };

  const handleSample = (sample) => {
    setQuery(sample);
    onAsk(sample);
  };

  return (
    <section className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-4 shadow-xl sm:p-5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">
              Ask FairFare AI (English or Cameroonian Pidgin)
            </h2>
            <p className="text-xs text-slate-400">
              Type your route, rain, luggage, or driver&apos;s quote — instant FCFA shield in 1 tap.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <MessageSquareQuote className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='e.g. "I dey Mile 4 with two big boxes going Bambili at 8 PM, driver say 1500"'
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Check Fare
            </>
          )}
        </button>
      </form>

      {/* One-tap demo prompts */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Try live:
        </span>
        {SAMPLE_PROMPTS.map((sample) => (
          <button
            key={sample}
            type="button"
            disabled={loading}
            onClick={() => handleSample(sample)}
            className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-left text-xs text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-200"
          >
            &ldquo;{sample}&rdquo;
          </button>
        ))}
      </div>

      {lastParsedInfo && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 animate-fade-up">
          <span>
            <strong className="font-semibold">AI Parsed:</strong> {lastParsedInfo.explanation}
          </span>
          <span className="rounded-md bg-slate-950/70 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
            {lastParsedInfo.aiMode === 'gemini_live' ? 'Gemini Structured JSON' : 'Offline Smart Parser'}
          </span>
        </div>
      )}
    </section>
  );
}
