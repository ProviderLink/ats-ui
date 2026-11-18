import { getJson } from '@/lib/api-client';
import { useEffect, useState } from 'react';

export interface UsdPhpRate {
  rate: number;
  /** Provider publication date, YYYY-MM-DD. */
  rateDate: string;
  fetchedAt: string;
}

/** The rate changes once a day, so one request per hour per tab is plenty. */
const CLIENT_TTL_MS = 60 * 60 * 1000;

let cached: { value: UsdPhpRate; at: number } | null = null;
let pending: Promise<UsdPhpRate | null> | null = null;

function loadRate(): Promise<UsdPhpRate | null> {
  if (cached && Date.now() - cached.at < CLIENT_TTL_MS) {
    return Promise.resolve(cached.value);
  }
  if (!pending) {
    pending = getJson<UsdPhpRate>('/ats/exchange-rates/usd-php')
      .then(value => {
        cached = { value, at: Date.now() };
        return value;
      })
      // No rate just means no converted figures; the profile still renders.
      .catch(() => cached?.value ?? null)
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

/** Today's USD->PHP rate from our backend, or null while loading / unavailable. */
export function useUsdPhpRate(): UsdPhpRate | null {
  const [rate, setRate] = useState<UsdPhpRate | null>(cached?.value ?? null);

  useEffect(() => {
    let alive = true;
    void loadRate().then(r => {
      if (alive) setRate(r);
    });
    return () => {
      alive = false;
    };
  }, []);

  return rate;
}
