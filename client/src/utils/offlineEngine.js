export function roundTo50(amount) {
  return Math.max(100, Math.round(amount / 50) * 50);
}

export function getBaselineFare(corridor, rideType = 'shared_taxi') {
  if (!corridor) return 350;
  if (rideType === 'private_drop') return corridor.base_drop_fcfa;
  if (rideType === 'moto_bike') return corridor.base_bike_fcfa;
  return corridor.base_shared_fcfa;
}

export function calculateOfflineEstimate(bootstrap, params) {
  const corridors = bootstrap?.corridors || [];
  const corridor = corridors.find((c) => c.id === Number(params.corridorId)) || corridors[0];
  if (!corridor) return null;

  const fuelStatus =
    (bootstrap?.fuelStatuses || []).find((f) => f.city === corridor.city) || {
      city: corridor.city,
      super_fcfa: 840,
      gasoil_fcfa: 828,
      supply_status: 'Normal',
      road_condition: 'Normal'
    };

  const activeEvents = (bootstrap?.activeEvents || []).filter(
    (e) =>
      e.city === corridor.city &&
      (e.corridor_tag === corridor.corridor_tag || e.corridor_tag === 'ALL')
  );

  const rideType = params.rideType || 'shared_taxi';
  const timeOfDay = params.timeOfDay || 'day';
  const weather = params.weather || 'clear';
  const luggage = params.luggage || 'none';
  const base = getBaselineFare(corridor, rideType);

  const pumpRatio = Math.max(1, (fuelStatus.super_fcfa || 840) / 840);
  const supplyMult =
    fuelStatus.supply_status === 'Scarcity'
      ? 1.35
      : fuelStatus.supply_status === 'Long Station Queues'
        ? 1.15
        : 1.0;
  const roadMult =
    fuelStatus.road_condition === 'Ghost Town / Low Vehicles'
      ? 1.4
      : fuelStatus.road_condition === 'Heavy Gridlock'
        ? 1.12
        : 1.0;

  const topEvent = activeEvents[0] || null;
  const eventMult = topEvent ? Number(topEvent.surge_multiplier || 1.5) : 1.0;
  const timeMult = timeOfDay === 'night' ? 1.25 : timeOfDay === 'rush_hour' ? 1.15 : 1.0;
  const weatherMult = weather === 'rain' ? 1.2 : 1.0;
  const luggageAddon =
    luggage === 'heavy'
      ? rideType === 'private_drop'
        ? 300
        : rideType === 'moto_bike'
          ? 250
          : 350
      : luggage === 'medium'
        ? rideType === 'private_drop'
          ? 0
          : 100
        : 0;

  const mult = Math.min(2.4, pumpRatio * supplyMult * roadMult * eventMult * timeMult * weatherMult);
  const low_fcfa = roundTo50(
    base * Math.max(0.95, Math.min(1.15, eventMult > 1 ? 1.1 : 1.0)) + luggageAddon * 0.5
  );
  const standard_fcfa = Math.max(low_fcfa, roundTo50(base * mult + luggageAddon));
  const standard_low_fcfa = Math.max(low_fcfa, roundTo50(standard_fcfa * 0.92));
  const standard_high_fcfa = Math.max(standard_fcfa, roundTo50(standard_fcfa * 1.08));
  const peak_fcfa = Math.max(
    standard_high_fcfa + 50,
    roundTo50(standard_fcfa * 1.18 + (luggage === 'heavy' ? 100 : 50))
  );

  let splitRouteComparison = null;
  if (corridor.split_route_note) {
    const leg = roundTo50(base * 0.65 * Math.max(1, eventMult * 0.9));
    splitRouteComparison = {
      hasWarning: true,
      note: corridor.split_route_note,
      directSharedFcfa: standard_fcfa,
      splitEstimatedFcfa: Math.max(standard_fcfa + 100, leg * 2 + luggageAddon),
      directDropFcfa: roundTo50(corridor.base_drop_fcfa * Math.max(1, eventMult * 0.92) + luggageAddon)
    };
  }

  let quoteEvaluation = null;
  const quoted = Number(params.quotedPriceFcfa);
  if (Number.isFinite(quoted) && quoted > 0) {
    if (quoted <= standard_high_fcfa) {
      quoteEvaluation = {
        status: 'fair',
        verdict: 'Fair Price',
        label: quoted <= low_fcfa ? 'Great Off-Peak Deal' : 'Fair Price',
        quotedFcfa: quoted,
        counterOfferFcfa: quoted,
        diffFcfa: 0,
        summary: `${quoted} FCFA fits cleanly within today's fair bracket (${standard_low_fcfa}–${standard_high_fcfa} FCFA).`
      };
    } else if (quoted <= peak_fcfa) {
      quoteEvaluation = {
        status: 'negotiable',
        verdict: 'Slightly High',
        label: 'Slightly High — Bargain Down',
        quotedFcfa: quoted,
        counterOfferFcfa: standard_fcfa,
        diffFcfa: quoted - standard_fcfa,
        summary: `${quoted} FCFA is near the peak surge ceiling. Bargain down toward ${standard_fcfa} FCFA.`
      };
    } else {
      quoteEvaluation = {
        status: 'overcharge',
        verdict: 'Overcharge Alert',
        label: `Overcharge Alert — Counter with ${standard_high_fcfa} FCFA`,
        quotedFcfa: quoted,
        counterOfferFcfa: standard_high_fcfa,
        diffFcfa: quoted - standard_high_fcfa,
        summary: `${quoted} FCFA exceeds the surge ceiling (${peak_fcfa} FCFA). Counter with ${standard_high_fcfa} FCFA.`
      };
    }
  }

  const target = quoteEvaluation?.counterOfferFcfa || standard_fcfa;
  const destShort = corridor.destination.split('(')[0].trim();

  return {
    corridor,
    rideType,
    timeOfDay,
    weather,
    luggage,
    fuelStatus,
    activeEvents,
    brackets: {
      low_fcfa,
      standard_low_fcfa,
      standard_fcfa,
      standard_high_fcfa,
      peak_fcfa,
      splitRouteComparison,
      factors: [
        {
          key: 'baseline',
          label: 'Corridor Baseline',
          detail: `${corridor.origin} ↔ ${corridor.destination} (${rideType.replace('_', ' ')})`,
          impact: `${base} FCFA`
        },
        {
          key: 'fuel_road',
          label: 'Fuel & Street Pulse',
          detail: `Super ${fuelStatus.super_fcfa} FCFA · ${fuelStatus.supply_status} · ${fuelStatus.road_condition}`,
          impact: `${Math.round((pumpRatio * supplyMult * roadMult - 1) * 100)}%`
        },
        {
          key: 'event',
          label: 'Academic / Holiday Surge',
          detail: topEvent ? topEvent.event_name : 'No active campus/holiday surge',
          impact: topEvent ? `x${eventMult.toFixed(2)}` : 'Normal'
        },
        {
          key: 'conditions',
          label: 'Time, Rain & Luggage',
          detail: `${timeOfDay.replace('_', ' ')} · ${weather} · ${luggage} luggage`,
          impact: `+${Math.round((timeMult * weatherMult - 1) * 100)}% + ${luggageAddon} FCFA`
        }
      ]
    },
    quoteEvaluation,
    negotiationLines: {
      en: `Boss, the fair student fare to ${destShort} is around ${target} FCFA — let's do ${target} FCFA direct.`,
      pidgin: `Chief, abeg ${destShort} na ${target} francs straight — make I enter for ${target} FCFA.`,
      fr: `Patron, le tarif normal jusqu'à ${destShort} est autour de ${target} FCFA — on fait ${target} FCFA direct ?`
    },
    aiMode: 'offline_cached'
  };
}

export function parseOfflineQuery(bootstrap, query, preferredCity) {
  const corridors = bootstrap?.corridors || [];
  const text = (query || '').toLowerCase();

  let timeOfDay = 'day';
  if (/\b(night|8\s*pm|9\s*pm|10\s*pm|20h|21h|late|dark)\b/i.test(text)) timeOfDay = 'night';
  else if (/\b(rush|5\s*pm|6\s*pm|traffic|graduation|convocation)\b/i.test(text)) {
    timeOfDay = 'rush_hour';
  }

  const weather = /\b(rain|rainy|wet|storm|rain dey fall)\b/i.test(text) ? 'rain' : 'clear';
  const luggage = /\b(two|2|big|heavy|box|boxes|suitcase|trunk|load)\b/i.test(text)
    ? 'heavy'
    : /\b(bag|backpack|medium)\b/i.test(text)
      ? 'medium'
      : 'none';
  const rideType = /\b(drop|charter|private)\b/i.test(text)
    ? 'private_drop'
    : /\b(bike|okada|moto)\b/i.test(text)
      ? 'moto_bike'
      : 'shared_taxi';

  const priceMatch = text.match(/(?:say|ask|quote|for|pay)\s*(\d{3,5})/i) || text.match(/\b(\d{3,5})\b/);
  const quotedPriceFcfa = priceMatch ? Number(priceMatch[1]) : null;

  let best = corridors.find((c) => c.city === preferredCity) || corridors[0];
  let bestScore = -1;
  for (const c of corridors) {
    let score = c.city === preferredCity ? 1 : 0;
    const hay = `${c.city} ${c.origin} ${c.destination}`.toLowerCase();
    for (const token of text.split(/[^a-z0-9]+/).filter((t) => t.length >= 3)) {
      if (hay.includes(token)) score += 3;
    }
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  const parsedParams = {
    city: best?.city || preferredCity || 'Bamenda',
    corridorId: best?.id,
    rideType,
    timeOfDay,
    weather,
    luggage,
    quotedPriceFcfa,
    explanation: `Offline smart match: ${best?.origin} ↔ ${best?.destination}`
  };

  return {
    parsedParams,
    estimate: calculateOfflineEstimate(bootstrap, parsedParams),
    aiMode: 'offline_cached'
  };
}
