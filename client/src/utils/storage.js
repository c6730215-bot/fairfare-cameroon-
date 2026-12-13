const SESSION_KEY = 'fairfare_anon_session_v1';
const BOOTSTRAP_CACHE_KEY = 'fairfare_bootstrap_cache_v1';
const LAST_ESTIMATE_KEY = 'fairfare_last_estimate_v1';

/**
 * Generates or retrieves an anonymous browser UUID used strictly for
 * anti-spam rate limiting (never stores PII or location tracking).
 */
export function getAnonymousSessionToken() {
  try {
    let token = localStorage.getItem(SESSION_KEY);
    if (!token) {
      token =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `ff-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(SESSION_KEY, token);
    }
    return token;
  } catch {
    return 'anonymous-ephemeral';
  }
}

export function saveBootstrapCache(payload) {
  try {
    localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors on constrained devices
  }
}

export function loadBootstrapCache() {
  try {
    const raw = localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLastEstimate(payload) {
  try {
    localStorage.setItem(LAST_ESTIMATE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore
  }
}

export function loadLastEstimate() {
  try {
    const raw = localStorage.getItem(LAST_ESTIMATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
