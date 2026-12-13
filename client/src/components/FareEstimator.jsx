import React from 'react';
import {
  MapPin,
  Car,
  Bike,
  Users,
  Sun,
  Clock,
  Moon,
  CloudRain,
  Briefcase,
  Package,
  BadgeDollarSign
} from 'lucide-react';

const RIDE_TYPES = [
  { id: 'shared_taxi', label: 'Shared Taxi', Icon: Users },
  { id: 'private_drop', label: 'Private Drop', Icon: Car },
  { id: 'moto_bike', label: 'Okada / Bike', Icon: Bike }
];

const TIMES = [
  { id: 'day', label: 'Day', Icon: Sun },
  { id: 'rush_hour', label: 'Rush Hour', Icon: Clock },
  { id: 'night', label: 'Night', Icon: Moon }
];

const WEATHERS = [
  { id: 'clear', label: 'Clear', Icon: Sun },
  { id: 'rain', label: 'Rain', Icon: CloudRain }
];

const LUGGAGE_OPTIONS = [
  { id: 'none', label: 'No Bag', Icon: Users },
  { id: 'medium', label: 'Medium Bag', Icon: Briefcase },
  { id: 'heavy', label: 'Heavy Box', Icon: Package }
];

export default function FareEstimator({ corridors, params, onChange }) {
  const update = (patch) => onChange({ ...params, ...patch });

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-white sm:text-base">
            Quick 3-Tap Fare Estimator
          </h2>
        </div>
        <span className="text-xs text-slate-400">5-Factor Engine</span>
      </div>

      <div className="space-y-4">
        {/* Corridor Selector */}
        <div>
          <label
            htmlFor="corridor-select"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            Student &amp; Commuter Corridor
          </label>
          <select
            id="corridor-select"
            value={params.corridorId || ''}
            onChange={(e) => update({ corridorId: Number(e.target.value) })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-white focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {corridors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.origin} ↔ {c.destination} (Base {c.base_shared_fcfa} FCFA · {c.distance_km} km)
              </option>
            ))}
          </select>
        </div>

        {/* Ride Type */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Ride Type
          </span>
          <div className="grid grid-cols-3 gap-2">
            {RIDE_TYPES.map(({ id, label, Icon }) => {
              const active = params.rideType === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => update({ rideType: id })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time & Weather */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Time of Day
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {TIMES.map(({ id, label, Icon }) => {
                const active = params.timeOfDay === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => update({ timeOfDay: id })}
                    className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Weather
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {WEATHERS.map(({ id, label, Icon }) => {
                const active = params.weather === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => update({ weather: id })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Luggage */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Luggage / Load
          </span>
          <div className="grid grid-cols-3 gap-2">
            {LUGGAGE_OPTIONS.map(({ id, label, Icon }) => {
              const active = params.luggage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => update({ luggage: id })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Driver Quote Checker */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <label
            htmlFor="driver-quote-input"
            className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-300"
          >
            <span className="flex items-center gap-1.5">
              <BadgeDollarSign className="h-4 w-4 text-amber-400" />
              Am I Being Overcharged? (Optional)
            </span>
            {params.quotedPriceFcfa ? (
              <button
                type="button"
                onClick={() => update({ quotedPriceFcfa: '' })}
                className="text-[11px] text-slate-400 underline hover:text-white"
              >
                Clear
              </button>
            ) : null}
          </label>
          <div className="flex items-center gap-2">
            <input
              id="driver-quote-input"
              type="number"
              min="50"
              step="50"
              value={params.quotedPriceFcfa ?? ''}
              onChange={(e) =>
                update({
                  quotedPriceFcfa: e.target.value === '' ? '' : Number(e.target.value)
                })
              }
              placeholder="Driver quoted me: e.g. 1500"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <span className="text-xs font-bold text-slate-400">FCFA</span>
          </div>
        </div>
      </div>
    </section>
  );
}
