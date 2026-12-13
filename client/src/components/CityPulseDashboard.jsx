import React, { useState, useEffect } from 'react';
import {
  Activity,
  Fuel,
  GraduationCap,
  ShieldAlert,
  Send,
  CheckCircle2,
  BarChart3,
  Clock
} from 'lucide-react';

export default function CityPulseDashboard({
  selectedCity,
  corridors,
  cityStats,
  recentReports,
  selectedCorridorId,
  onSubmitReport,
  onSubmitPulse,
  isOffline
}) {
  const cityCorridors = corridors.filter((c) => c.city === selectedCity);
  const [corridorId, setCorridorId] = useState(selectedCorridorId || cityCorridors[0]?.id || '');
  const [rideType, setRideType] = useState('shared_taxi');
  const [amountPaid, setAmountPaid] = useState('');
  const [hadLuggage, setHadLuggage] = useState(false);
  const [eventFlagged, setEventFlagged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [pulseFeedback, setPulseFeedback] = useState(null);

  useEffect(() => {
    const match = cityCorridors.find((c) => c.id === Number(selectedCorridorId));
    if (match) {
      setCorridorId(match.id);
    } else if (cityCorridors[0]) {
      setCorridorId(cityCorridors[0].id);
    }
  }, [selectedCity, selectedCorridorId, corridors]);

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!amountPaid || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await onSubmitReport({
        corridorId: Number(corridorId),
        rideType,
        amountPaidFcfa: Number(amountPaid),
        hadLuggage,
        eventFlagged
      });
      setFeedback({
        type: 'success',
        message: `Verified & saved (${res.verdict}). Bounds for this route: ${res.bounds.minAllowed}–${res.bounds.maxAllowed} FCFA.`
      });
      setAmountPaid('');
    } catch (err) {
      setFeedback({
        type: err.payload?.reason === 'outlier_rejected' ? 'shield' : 'error',
        message: err.message || 'Could not submit fare report.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePulse = async (pulseType) => {
    setPulseFeedback(null);
    try {
      const res = await onSubmitPulse({ city: selectedCity, pulseType });
      setPulseFeedback({ type: 'success', message: res.message });
    } catch (err) {
      setPulseFeedback({ type: 'error', message: err.message });
    }
  };

  const badgeStyle = (verdict) => {
    if (verdict === 'Fair Price') {
      return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300';
    }
    if (verdict === 'Overcharge Alert') {
      return 'border-rose-500/30 bg-rose-500/15 text-rose-300';
    }
    return 'border-amber-500/30 bg-amber-500/15 text-amber-300';
  };

  const cityReports = recentReports.filter((r) => r.city === selectedCity);
  const displayedReports = cityReports.length > 0 ? cityReports : recentReports.slice(0, 6);

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: 1-Tap Commuter Reporting + Quick City Pulse */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 shadow-lg sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-white sm:text-base">
                  1-Tap Commuter Report ({selectedCity})
                </h2>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                0.5x–3.0x Outlier Shield
              </span>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  Corridor Taken
                </label>
                <select
                  value={corridorId}
                  onChange={(e) => setCorridorId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white focus:border-emerald-400 focus:outline-none sm:text-sm"
                >
                  {cityCorridors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.origin} ↔ {c.destination}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    Ride Type
                  </label>
                  <select
                    value={rideType}
                    onChange={(e) => setRideType(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="shared_taxi">Shared Taxi</option>
                    <option value="private_drop">Private Drop</option>
                    <option value="moto_bike">Okada / Bike</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    Amount Paid (FCFA)
                  </label>
                  <input
                    type="number"
                    min="50"
                    step="50"
                    required
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    placeholder="e.g. 500"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setHadLuggage((v) => !v)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    hadLuggage
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400'
                  }`}
                >
                  {hadLuggage ? '✓ Had Luggage' : '+ Had Luggage'}
                </button>
                <button
                  type="button"
                  onClick={() => setEventFlagged((v) => !v)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    eventFlagged
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400'
                  }`}
                >
                  {eventFlagged ? '✓ Event / Rain Surge' : '+ Event / Rain Surge'}
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting || isOffline || !amountPaid}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
              >
                <Send className="h-4 w-4" />
                {isOffline ? 'Reconnect to Submit Report' : submitting ? 'Verifying...' : 'Submit Anonymous Fare'}
              </button>
            </form>

            {feedback && (
              <div
                className={`mt-3 flex items-start gap-2 rounded-xl border p-3 text-xs animate-fade-up ${
                  feedback.type === 'success'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : feedback.type === 'shield'
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            {/* Quick Community Pulse Buttons */}
            <div className="mt-4 border-t border-slate-800 pt-3">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Live Street Pulse ({selectedCity})
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => handlePulse('fuel_queue')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-50"
                >
                  <Fuel className="h-3.5 w-3.5" />
                  Flag Fuel Queue Today
                </button>
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => handlePulse('event_traffic')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-200 transition hover:bg-sky-500/20 disabled:opacity-50"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  Flag Graduation / Traffic
                </button>
              </div>
              {pulseFeedback && (
                <p
                  className={`mt-2 text-xs ${
                    pulseFeedback.type === 'success' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {pulseFeedback.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: City Transparency Mini Analytics & Live Feed */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 shadow-lg sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-white sm:text-base">
                  City Fare Transparency Dashboard
                </h2>
              </div>
              <span className="text-xs text-slate-400">Avg Paid vs. Baseline</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {cityStats.map((stat) => {
                const diff = stat.avgPaidFcfa - stat.avgBaselineFcfa;
                const isSelected = stat.city === selectedCity;
                return (
                  <div
                    key={stat.city}
                    className={`rounded-xl border p-3 ${
                      isSelected
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-slate-800 bg-slate-950/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{stat.city}</span>
                      <span className="text-[10px] text-slate-400">{stat.reportCount} rpts</span>
                    </div>
                    <div className="mt-1.5 text-lg font-black text-emerald-300">
                      {stat.avgPaidFcfa ? `${stat.avgPaidFcfa} F` : '—'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Base: {stat.avgBaselineFcfa} F{' '}
                      {diff > 0 ? (
                        <span className="text-amber-300">(+{diff})</span>
                      ) : null}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-500">
                      {stat.supplyStatus} · {stat.roadCondition}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Verified Student Feed */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Recent Verified Student &amp; Commuter Reports ({selectedCity})
                </h3>
                <span className="text-[11px] text-slate-500">Protected by Outlier Shield</span>
              </div>

              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {displayedReports.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/75 px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-100">
                        {r.origin} ↔ {r.destination}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span>{r.city}</span>
                        <span>·</span>
                        <span className="capitalize">{r.ride_type.replace('_', ' ')}</span>
                        {r.had_luggage ? (
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                            Luggage
                          </span>
                        ) : null}
                        {r.event_flagged ? (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">
                            Event Surge
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-white">
                        {r.amount_paid_fcfa.toLocaleString()} F
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeStyle(
                          r.verdict
                        )}`}
                      >
                        {r.verdict}
                      </span>
                      <span className="hidden items-center gap-1 text-[10px] text-slate-500 sm:inline-flex">
                        <Clock className="h-3 w-3" />
                        {r.created_at?.slice(11, 16) || 'live'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
