/**
 * ATMOS PRO — Batched Open-Meteo Forecast Client with sessionStorage 0ms Cache
 */

const CACHE_TTL_MS = 10 * 60 * 1000;

function readSessionCache(key) {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() - parsed.ts > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeSessionCache(key, data) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {}
}

export function getCachedForecastBatch(cities = [], unit = 'C') {
  if (!cities.length) return null;
  const key = `atmos_wx_batch_${unit}_${cities.map((c) => c.id).join(',')}`;
  return readSessionCache(key);
}

export async function fetchForecastBatch(cities = [], unit = 'C') {
  if (!cities.length) return {};
  const key = `atmos_wx_batch_${unit}_${cities.map((c) => c.id).join(',')}`;
  const tempUnit = unit === 'F' ? 'fahrenheit' : 'celsius';
  const windUnit = unit === 'F' ? 'mph' : 'kmh';

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', cities.map((c) => Number(c.lat).toFixed(4)).join(','));
  url.searchParams.set('longitude', cities.map((c) => Number(c.lon).toFixed(4)).join(','));
  url.searchParams.set('temperature_unit', tempUnit);
  url.searchParams.set('wind_speed_unit', windUnit);
  url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day,uv_index');
  url.searchParams.set('hourly', 'temperature_2m,precipitation_probability,weather_code');
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '14');

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Open-Meteo batch HTTP ${res.status}`);
  const payload = await res.json();
  const rows = Array.isArray(payload) ? payload : [payload];

  const mapped = {};
  cities.forEach((city, idx) => {
    const row = rows[idx];
    if (row?.current) mapped[city.id] = row;
  });

  writeSessionCache(key, mapped);
  return mapped;
}
