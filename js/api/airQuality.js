/**
 * ATMOS PRO — Batched Open-Meteo Air Quality Client with sessionStorage 0ms Cache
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

export function getCachedAirQualityBatch(cities = []) {
  if (!cities.length) return null;
  const key = `atmos_aqi_batch_${cities.map((c) => c.id).join(',')}`;
  return readSessionCache(key);
}

export async function fetchAirQualityBatch(cities = []) {
  if (!cities.length) return {};
  const key = `atmos_aqi_batch_${cities.map((c) => c.id).join(',')}`;

  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', cities.map((c) => Number(c.lat).toFixed(4)).join(','));
  url.searchParams.set('longitude', cities.map((c) => Number(c.lon).toFixed(4)).join(','));
  url.searchParams.set('current', 'us_aqi,pm10,pm2_5,ozone,uv_index');
  url.searchParams.set('timezone', 'auto');

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Open-Meteo AQI batch HTTP ${res.status}`);
  const payload = await res.json();
  const rows = Array.isArray(payload) ? payload : [payload];

  const mapped = {};
  cities.forEach((city, idx) => {
    const cur = rows[idx]?.current;
    if (!cur) return;
    mapped[city.id] = {
      usAqi: Number(cur.us_aqi ?? 0),
      pm25: Number(cur.pm2_5 ?? 0),
      pm10: Number(cur.pm10 ?? 0),
      ozone: Number(cur.ozone ?? 0),
      uvIndex: Number(cur.uv_index ?? 0),
      pollen: { level: 'Low' }
    };
  });

  writeSessionCache(key, mapped);
  return mapped;
}

export async function fetchAirQuality({ lat, lon, timezone = 'auto' }) {
  const batch = await fetchAirQualityBatch([{ id: 'single', lat, lon, timezone }]);
  return batch.single || { usAqi: 0, pm25: 0, pm10: 0, ozone: 0, uvIndex: 0, pollen: { level: 'Low' } };
}
