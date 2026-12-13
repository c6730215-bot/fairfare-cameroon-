import React from 'react';
import { ShieldCheck, Scale, EyeOff } from 'lucide-react';

export default function ResponsibleAIBanner() {
  return (
    <footer className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400 sm:p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <div className="font-bold text-slate-200">Advisory Fare Guidance</div>
            <p className="mt-0.5 leading-relaxed">
              Brackets reflect CSPH pump benchmarks (Super 840 / Gasoil 828 FCFA), campus event
              multipliers, and commuter observations—not legally binding municipal tariffs.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <div className="font-bold text-slate-200">Responsible AI Outlier Shield</div>
            <p className="mt-0.5 leading-relaxed">
              All community submissions are automatically bounded between <strong>0.5x–3.0x</strong>{' '}
              of route baselines to block troll, spam, or artificial price-manipulation attacks.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
          <div>
            <div className="font-bold text-slate-200">Zero-Login Privacy Guarantee</div>
            <p className="mt-0.5 leading-relaxed">
              No accounts, passwords, phone numbers, emails, or GPS tracking. Only a random
              anonymous browser UUID is stored locally for anti-spam rate limiting.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
