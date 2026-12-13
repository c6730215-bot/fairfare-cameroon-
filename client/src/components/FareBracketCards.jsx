import React from 'react';
import {
  AlertTriangle,
  Sparkles,
  Split,
  Maximize2,
  Layers,
  Info
} from 'lucide-react';
import OverchargeGauge from './OverchargeGauge.jsx';

export default function FareBracketCards({ estimate, loading, onOpenStreetCard }) {
  if (loading && !estimate) {
    return (
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-800" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="h-28 animate-pulse rounded-xl bg-slate-800/80" />
          <div className="h-28 animate-pulse rounded-xl bg-slate-800/80" />
          <div className="h-28 animate-pulse rounded-xl bg-slate-800/80" />
        </div>
      </div>
    );
  }

  if (!estimate) return null;

  const { corridor, brackets, activeEvents, quoteEvaluation, negotiationLines, aiMode } = estimate;
  const split = brackets.splitRouteComparison;

  return (
    <section className="space-y-4">
      {/* Event Surge Banner */}
      {activeEvents && activeEvents.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/45 bg-gradient-to-r from-amber-500/15 to-orange-500/10 p-3.5 text-amber-100 shadow-md animate-fade-up">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="flex-1 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-2 font-bold text-amber-300">
              <span>EVENT SURGE DETECTED · x{Number(activeEvents[0].surge_multiplier).toFixed(2)}</span>
              <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] text-amber-200">
                {activeEvents[0].city}
              </span>
            </div>
            <p className="mt-0.5 text-amber-100/90">
              <strong>{activeEvents[0].event_name}</strong> is active. Legitimate fares on this
              corridor rise proportionally above the normal {corridor.base_shared_fcfa} FCFA base.
            </p>
          </div>
        </div>
      )}

      {/* Three FCFA Brackets */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 shadow-xl sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {corridor.city} · {corridor.origin} ↔ {corridor.destination}
            </div>
            <h2 className="text-base font-extrabold text-white sm:text-lg">
              Fair FCFA Fare Brackets
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenStreetCard}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-300 sm:text-sm"
          >
            <Maximize2 className="h-4 w-4" />
            Show Driver / Street Card
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Off-Peak */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Low / Off-Peak
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-100">
              {brackets.low_fcfa.toLocaleString()} <span className="text-sm font-bold text-slate-400">FCFA</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Mid-day quiet traffic &amp; direct boarding.
            </p>
          </div>

          {/* Standard Fair Bracket */}
          <div className="rounded-2xl border-2 border-emerald-400/70 bg-emerald-500/10 p-4 shadow-lg shadow-emerald-500/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                Standard Fair Bracket
              </span>
              <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                TARGET
              </span>
            </div>
            <div className="mt-1.5 text-2xl font-black text-white sm:text-3xl">
              {brackets.standard_low_fcfa.toLocaleString()}–{brackets.standard_high_fcfa.toLocaleString()}{' '}
              <span className="text-sm font-bold text-emerald-300">FCFA</span>
            </div>
            <p className="mt-1 text-xs text-emerald-200/90">
              Fair midpoint: <strong>{brackets.standard_fcfa.toLocaleString()} FCFA</strong>
            </p>
          </div>

          {/* Peak Ceiling */}
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Peak / Surge Ceiling
            </div>
            <div className="mt-1.5 text-2xl font-black text-amber-200">
              {brackets.peak_fcfa.toLocaleString()}{' '}
              <span className="text-sm font-bold text-amber-400">FCFA</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Max reasonable ceiling during heavy rain, gridlock, or night surge.
            </p>
          </div>
        </div>

        {/* Live Quote Checker Gauge */}
        {quoteEvaluation && (
          <div className="mt-4">
            <OverchargeGauge quoteEvaluation={quoteEvaluation} brackets={brackets} />
          </div>
        )}

        {/* Demi-Terrain Split-Route Warning */}
        {split?.hasWarning && (
          <div className="mt-4 rounded-2xl border border-amber-500/30 bg-slate-950/80 p-3.5">
            <div className="flex items-start gap-2.5">
              <Split className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="flex-1 text-xs">
                <div className="font-bold text-amber-300">Demi-Terrain (Split-Route) Warning</div>
                <p className="mt-0.5 text-slate-300">{split.note}</p>
                <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-900/90 p-2 text-center">
                  <div>
                    <div className="text-[10px] uppercase text-slate-400">Direct Shared</div>
                    <div className="font-bold text-emerald-300">
                      {split.directSharedFcfa.toLocaleString()} FCFA
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-400">2-Leg Split Est.</div>
                    <div className="font-bold text-amber-300">
                      {split.splitEstimatedFcfa.toLocaleString()} FCFA
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-400">Direct Drop</div>
                    <div className="font-bold text-slate-200">
                      {split.directDropFcfa.toLocaleString()} FCFA
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Negotiation Preview */}
        {negotiationLines && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-400">
              <span className="flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                Polite Pidgin Tip (Tap &ldquo;Show Driver&rdquo; for EN / Pidgin / FR)
              </span>
              <span>{aiMode === 'gemini_live' ? 'Gemini AI' : 'Smart Offline'}</span>
            </div>
            <p className="text-sm font-medium text-slate-100">&ldquo;{negotiationLines.pidgin}&rdquo;</p>
          </div>
        )}

        {/* 5-Factor Breakdown */}
        <div className="mt-4 border-t border-slate-800 pt-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Layers className="h-3.5 w-3.5 text-emerald-400" />
            How FairFare Calculated This Bracket
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {brackets.factors.map((f) => (
              <div
                key={f.key}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-200">{f.label}</div>
                  <div className="truncate text-[11px] text-slate-400">{f.detail}</div>
                </div>
                <span className="shrink-0 rounded-md bg-slate-800 px-2 py-0.5 font-bold text-emerald-300">
                  {f.impact}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
            <Info className="h-3 w-3 shrink-0" />
            All brackets rounded to nearest 50 FCFA for real Cameroonian coin &amp; note convenience.
          </p>
        </div>
      </div>
    </section>
  );
}
