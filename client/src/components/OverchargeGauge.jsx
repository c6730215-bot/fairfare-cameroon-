import React from 'react';
import { CheckCircle2, AlertTriangle, OctagonAlert } from 'lucide-react';

export default function OverchargeGauge({ quoteEvaluation, brackets }) {
  if (!quoteEvaluation) return null;

  const { status, label, quotedFcfa, counterOfferFcfa, summary } = quoteEvaluation;

  const styleMap = {
    fair: {
      border: 'border-emerald-500/40 bg-emerald-500/10',
      badge: 'bg-emerald-500 text-slate-950',
      text: 'text-emerald-300',
      barWidth: '30%',
      barColor: 'bg-emerald-400',
      Icon: CheckCircle2
    },
    negotiable: {
      border: 'border-amber-500/40 bg-amber-500/10',
      badge: 'bg-amber-400 text-slate-950',
      text: 'text-amber-300',
      barWidth: '68%',
      barColor: 'bg-amber-400',
      Icon: AlertTriangle
    },
    overcharge: {
      border: 'border-rose-500/50 bg-rose-500/10',
      badge: 'bg-rose-500 text-white',
      text: 'text-rose-300',
      barWidth: '96%',
      barColor: 'bg-rose-500',
      Icon: OctagonAlert
    }
  };

  const ui = styleMap[status] || styleMap.negotiable;
  const Icon = ui.Icon;

  return (
    <div className={`rounded-2xl border p-4 animate-fade-up ${ui.border}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Icon className={`h-5 w-5 shrink-0 ${ui.text}`} />
          <div>
            <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${ui.badge}`}>
              {label}
            </span>
            <p className="mt-1 text-sm font-medium text-slate-100">{summary}</p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">Driver Quote</div>
          <div className="text-xl font-black text-white">{quotedFcfa.toLocaleString()} FCFA</div>
          {status !== 'fair' && (
            <div className={`text-xs font-bold ${ui.text}`}>
              Counter with {counterOfferFcfa.toLocaleString()} FCFA
            </div>
          )}
        </div>
      </div>

      {/* Visual Gauge */}
      <div className="mt-3">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950/90">
          <div
            className={`h-full rounded-full transition-all duration-500 ${ui.barColor}`}
            style={{ width: ui.barWidth }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-slate-400">
          <span>Fair ({brackets.standard_low_fcfa}–{brackets.standard_high_fcfa})</span>
          <span>Peak Ceiling ({brackets.peak_fcfa})</span>
          <span>Overcharge</span>
        </div>
      </div>
    </div>
  );
}
