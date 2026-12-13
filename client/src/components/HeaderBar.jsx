import React from 'react';
import { ShieldCheck, Wifi, WifiOff, Sparkles, Fuel, LockKeyholeOpen } from 'lucide-react';

export default function HeaderBar({
  cities,
  selectedCity,
  onSelectCity,
  fuelStatuses,
  aiAvailable,
  isOffline
}) {
  const currentFuel = fuelStatuses.find((f) => f.city === selectedCity);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="h-6 w-6 stroke-[2.4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  FairFare <span className="text-emerald-400">Cameroon</span>
                </h1>
                <span className="hidden items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 sm:inline-flex">
                  <LockKeyholeOpen className="h-3 w-3" />
                  Zero-Login Shield
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Instant FCFA Taxi &amp; Student Fare Protection · No Sign-Up Required
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentFuel && (
              <div className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-xs text-slate-300 md:flex">
                <Fuel className="h-3.5 w-3.5 text-amber-400" />
                <span>CSPH Super: {currentFuel.super_fcfa} FCFA</span>
                <span className="text-slate-600">|</span>
                <span
                  className={
                    currentFuel.supply_status === 'Normal'
                      ? 'text-emerald-400'
                      : 'font-semibold text-amber-300'
                  }
                >
                  {currentFuel.supply_status}
                </span>
              </div>
            )}

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                isOffline
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : aiAvailable
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-sky-500/40 bg-sky-500/10 text-sky-300'
              }`}
            >
              {isOffline ? (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  Offline Cache Active
                </>
              ) : aiAvailable ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Gemini Live AI
                </>
              ) : (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  Smart Offline Engine
                </>
              )}
            </span>
          </div>
        </div>

        {/* City Quick-Switcher */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {cities.map((city) => {
            const active = city === selectedCity;
            const status = fuelStatuses.find((f) => f.city === city);
            const hasWarning =
              status &&
              (status.supply_status !== 'Normal' || status.road_condition !== 'Normal');

            return (
              <button
                key={city}
                type="button"
                onClick={() => onSelectCity(city)}
                className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? 'border-emerald-400 bg-emerald-500/15 text-white shadow-sm shadow-emerald-500/10'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span>{city}</span>
                {hasWarning && (
                  <span
                    className="h-2 w-2 rounded-full bg-amber-400"
                    title={`${status.supply_status} / ${status.road_condition}`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
