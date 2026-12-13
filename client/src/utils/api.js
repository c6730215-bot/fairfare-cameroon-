import { calculateOfflineEstimate, parseOfflineQuery } from './offlineEngine.js';
import {
  getAnonymousSessionToken,
  loadBootstrapCache,
  saveBootstrapCache,
  saveLastEstimate
} from './storage.js';

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api`
  : '/api';

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed');
    error.status = response.status;
    error.payload = data;
    throw error;
  }
  return data;
}

export async function fetchBootstrap() {
  try {
    const data = await requestJson('/bootstrap');
    saveBootstrapCache(data);
    return { ...data, isOffline: false };
  } catch (err) {
    const cached = loadBootstrapCache();
    if (cached) {
      return { ...cached, isOffline: true };
    }
    throw err;
  }
}

export async function parseNaturalQuery({ query, preferredCity, bootstrap }) {
  try {
    const data = await requestJson('/parse-query', {
      method: 'POST',
      body: JSON.stringify({ query, preferredCity })
    });
    if (data?.estimate) saveLastEstimate(data.estimate);
    return data;
  } catch {
    return parseOfflineQuery(bootstrap, query, preferredCity);
  }
}

export async function fetchEstimate({ params, bootstrap }) {
  try {
    const data = await requestJson('/estimate', {
      method: 'POST',
      body: JSON.stringify(params)
    });
    saveLastEstimate(data);
    return data;
  } catch {
    return calculateOfflineEstimate(bootstrap, params);
  }
}

export async function submitFareReport(payload) {
  return requestJson('/reports', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      sessionToken: getAnonymousSessionToken()
    })
  });
}

export async function submitCommunityPulse({ city, pulseType }) {
  return requestJson('/pulse', {
    method: 'POST',
    body: JSON.stringify({
      city,
      pulseType,
      sessionToken: getAnonymousSessionToken()
    })
  });
}
