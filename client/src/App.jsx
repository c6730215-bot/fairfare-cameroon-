import React, { useEffect, useState, useCallback, useRef } from 'react';
import HeaderBar from './components/HeaderBar.jsx';
import AskFairFareBar from './components/AskFairFareBar.jsx';
import FareEstimator from './components/FareEstimator.jsx';
import FareBracketCards from './components/FareBracketCards.jsx';
import StreetCheckModal from './components/StreetCheckModal.jsx';
import CityPulseDashboard from './components/CityPulseDashboard.jsx';
import ResponsibleAIBanner from './components/ResponsibleAIBanner.jsx';
import {
  fetchBootstrap,
  fetchEstimate,
  parseNaturalQuery,
  submitCommunityPulse,
  submitFareReport
} from './utils/api.js';
import { getAnonymousSessionToken, loadLastEstimate } from './utils/storage.js';

export default function App() {
  const [bootstrap, setBootstrap] = useState(null);
  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState(null);

  const [selectedCity, setSelectedCity] = useState('Bamenda');
  const [params, setParams] = useState({
    corridorId: '',
    rideType: 'shared_taxi',
    timeOfDay: 'day',
    weather: 'clear',
    luggage: 'none',
    quotedPriceFcfa: ''
  });

  const [estimate, setEstimate] = useState(() => loadLastEstimate());
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [aiQueryLoading, setAiQueryLoading] = useState(false);
  const [lastParsedInfo, setLastParsedInfo] = useState(null);
  const [streetModalOpen, setStreetModalOpen] = useState(false);

  const estimateTimerRef = useRef(null);
  const skipNextAutoEstimateRef = useRef(false);

  useEffect(() => {
    getAnonymousSessionToken();
    let mounted = true;

    async function init() {
      try {
        const data = await fetchBootstrap();
        if (!mounted) return;
        setBootstrap(data);

        const defaultCity = data.cities?.[0] || 'Bamenda';
        const firstCorridor = data.corridors?.find((c) => c.city === defaultCity) || data.corridors?.[0];
        setSelectedCity(defaultCity);
        if (firstCorridor) {
          setParams((prev) => ({ ...prev, corridorId: firstCorridor.id }));
        }
      } catch {
        if (!mounted) return;
        setBootError('Unable to reach FairFare API and no offline cache was found yet.');
      } finally {
        if (mounted) setBootLoading(false);
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, []);

  const runEstimate = useCallback(
    async (nextParams, currentBootstrap) => {
      if (!nextParams.corridorId || !currentBootstrap) return;
      setEstimateLoading(true);
      try {
        const data = await fetchEstimate({ params: nextParams, bootstrap: currentBootstrap });
        if (data) setEstimate(data);
      } finally {
        setEstimateLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!bootstrap || !params.corridorId) return;
    if (skipNextAutoEstimateRef.current) {
      skipNextAutoEstimateRef.current = false;
      return;
    }

    clearTimeout(estimateTimerRef.current);
    estimateTimerRef.current = setTimeout(() => {
      runEstimate(params, bootstrap);
    }, 140);

    return () => clearTimeout(estimateTimerRef.current);
  }, [params, bootstrap, runEstimate]);

  const handleSelectCity = (city) => {
    setSelectedCity(city);
    setLastParsedInfo(null);
    const first = bootstrap?.corridors?.find((c) => c.city === city);
    if (first) {
      setParams((prev) => ({
        ...prev,
        corridorId: first.id,
        quotedPriceFcfa: ''
      }));
    }
  };

  const handleAskAI = async (query) => {
    if (!bootstrap) return;
    setAiQueryLoading(true);
    try {
      const res = await parseNaturalQuery({
        query,
        preferredCity: selectedCity,
        bootstrap
      });
      if (res?.parsedParams) {
        skipNextAutoEstimateRef.current = true;
        setSelectedCity(res.parsedParams.city);
        setParams({
          corridorId: res.parsedParams.corridorId,
          rideType: res.parsedParams.rideType,
          timeOfDay: res.parsedParams.timeOfDay,
          weather: res.parsedParams.weather,
          luggage: res.parsedParams.luggage,
          quotedPriceFcfa: res.parsedParams.quotedPriceFcfa ?? ''
        });
        setLastParsedInfo({
          explanation: res.parsedParams.explanation,
          aiMode: res.aiMode
        });
      }
      if (res?.estimate) {
        setEstimate(res.estimate);
      }
    } finally {
      setAiQueryLoading(false);
    }
  };

  const handleReportSubmit = async (payload) => {
    const res = await submitFareReport(payload);
    setBootstrap((prev) =>
      prev
        ? {
            ...prev,
            recentReports: res.recentReports,
            cityStats: res.cityStats
          }
        : prev
    );
    return res;
  };

  const handlePulseSubmit = async ({ city, pulseType }) => {
    const res = await submitCommunityPulse({ city, pulseType });
    const nextBootstrap = {
      ...bootstrap,
      fuelStatuses: res.fuelStatuses,
      activeEvents: res.activeEvents,
      cityStats: res.cityStats
    };
    setBootstrap(nextBootstrap);
    runEstimate(params, nextBootstrap);
    return res;
  };

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-slate-950 p-6">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="h-20 animate-pulse rounded-2xl bg-slate-900" />
          <div className="h-32 animate-pulse rounded-2xl bg-slate-900" />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="h-80 animate-pulse rounded-2xl bg-slate-900 lg:col-span-5" />
            <div className="h-80 animate-pulse rounded-2xl bg-slate-900 lg:col-span-7" />
          </div>
        </div>
      </div>
    );
  }

  if (bootError || !bootstrap) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-center text-white">
        <div className="max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6">
          <h1 className="text-lg font-bold text-rose-300">Connection Needed Once</h1>
          <p className="mt-2 text-sm text-slate-300">{bootError}</p>
        </div>
      </div>
    );
  }

  const cityCorridors = bootstrap.corridors.filter((c) => c.city === selectedCity);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <HeaderBar
        cities={bootstrap.cities}
        selectedCity={selectedCity}
        onSelectCity={handleSelectCity}
        fuelStatuses={bootstrap.fuelStatuses}
        aiAvailable={bootstrap.aiAvailable}
        isOffline={bootstrap.isOffline}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6">
        <AskFairFareBar
          onAsk={handleAskAI}
          loading={aiQueryLoading}
          lastParsedInfo={lastParsedInfo}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <FareEstimator
              corridors={cityCorridors}
              params={params}
              onChange={(next) => {
                setLastParsedInfo(null);
                setParams(next);
              }}
            />
          </div>

          <div className="lg:col-span-7">
            <FareBracketCards
              estimate={estimate}
              loading={estimateLoading}
              onOpenStreetCard={() => setStreetModalOpen(true)}
            />
          </div>
        </div>

        <CityPulseDashboard
          selectedCity={selectedCity}
          corridors={bootstrap.corridors}
          cityStats={bootstrap.cityStats}
          recentReports={bootstrap.recentReports}
          selectedCorridorId={params.corridorId}
          onSubmitReport={handleReportSubmit}
          onSubmitPulse={handlePulseSubmit}
          isOffline={bootstrap.isOffline}
        />

        <ResponsibleAIBanner />
      </main>

      <StreetCheckModal
        open={streetModalOpen}
        onClose={() => setStreetModalOpen(false)}
        estimate={estimate}
      />
    </div>
  );
}
