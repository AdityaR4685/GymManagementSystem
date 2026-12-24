/**
 * Environment configuration — strictly separates real API mode from isolated demo mode.
 * Failed real API calls NEVER silently fall back to mock data.
 */
export const env = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, ''),
  demoMode: String(import.meta.env.VITE_DEMO_MODE ?? 'false').toLowerCase() === 'true',
} as const;

export const isApiConfigured = (): boolean => env.apiBaseUrl.length > 0;
