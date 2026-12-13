import React, { useState } from 'react';
import { X, ShieldCheck, MessageCircle, Copy, Check } from 'lucide-react';

const LANG_OPTIONS = [
  { id: 'pidgin', label: 'Pidgin' },
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' }
];

export default function StreetCheckModal({ open, onClose, estimate }) {
  const [lang, setLang] = useState('pidgin');
  const [copied, setCopied] = useState(false);

  if (!open || !estimate) return null;

  const { corridor, brackets, activeEvents, negotiationLines, quoteEvaluation, rideType } = estimate;
  const line = negotiationLines?.[lang] || negotiationLines?.en || '';

  const copyLine = async () => {
    try {
      await navigator.clipboard.writeText(line);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Street Check Card"
    >
      <div className="w-full max-w-lg rounded-3xl border-2 border-emerald-400 bg-slate-950 p-5 text-white shadow-2xl shadow-emerald-500/20 animate-fade-up sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="h-6 w-6" />
            <span className="text-xs font-extrabold uppercase tracking-widest">
              FairFare Street Check Card
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Close Street Check Card"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {corridor.city} · {rideType.replace('_', ' ')}
          </div>
          <div className="mt-1 text-lg font-extrabold text-white sm:text-xl">
            {corridor.origin} ↔ {corridor.destination}
          </div>

          <div className="mt-4 rounded-2xl bg-emerald-400 p-4 text-slate-950">
            <div className="text-xs font-extrabold uppercase tracking-wider opacity-80">
              Standard Fair Bracket
            </div>
            <div className="mt-1 text-4xl font-black tracking-tight sm:text-5xl">
              {brackets.standard_low_fcfa.toLocaleString()}–{brackets.standard_high_fcfa.toLocaleString()} FCFA
            </div>
            <div className="mt-1 text-xs font-bold opacity-85">
              Target Fair Price: {brackets.standard_fcfa.toLocaleString()} FCFA · Peak Surge Ceiling:{' '}
              {brackets.peak_fcfa.toLocaleString()} FCFA
            </div>
          </div>

          {activeEvents?.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-400/50 bg-amber-400/15 px-3 py-2 text-xs font-semibold text-amber-200">
              Active Surge Context: {activeEvents[0].event_name}
            </div>
          )}

          {quoteEvaluation && quoteEvaluation.status !== 'fair' && (
            <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
              Driver quoted {quoteEvaluation.quotedFcfa.toLocaleString()} FCFA → Polite counter:{' '}
              {quoteEvaluation.counterOfferFcfa.toLocaleString()} FCFA
            </div>
          )}
        </div>

        {/* Language Toggle + Show-Driver Line */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <MessageCircle className="h-4 w-4 text-emerald-400" />
              Say or Show Driver
            </span>
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLang(opt.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    lang === opt.id
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border-2 border-slate-700 bg-white p-4 text-slate-950">
            <p className="text-lg font-extrabold leading-snug sm:text-xl">&ldquo;{line}&rdquo;</p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={copyLine}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied Line' : 'Copy Line'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
