/**
 * ATMOS PRO — Global Air Quality API Client (Open-Meteo)
 * Requests only globally supported variables (`us_aqi,pm10,pm2_5,ozone,uv_index`)
 * so non-European regions never trigger 400 Bad Request errors.
 */

const GLOBAL_AQI_PARAMS = 'us_aqi,pm10,pm2_5,ozone,uv_index';

export async function fetchAirQuality({ lat, lon, timezone = 'auto' } = {}) {
  if (typeof lat !== 'number' || typeof lon !== 'number') {
    throw new Error('fetchAirQuality requires numeric lat and lon');
  }

  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('current', GLOBAL_AQI_PARAMS);
  url.searchParams.set('timezone', timezone || 'auto');

  const response = await fetch(url.toString(), { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Open-Meteo AQI request failed: ${response.status}`);
  }

  const payload = await response.json();
  const current = payload?.current || {};

  return {
    usAqi: Number(current.us_aqi ?? 0),
    pm25: Number(current.pm2_5 ?? 0),
    pm10: Number(current.pm10 ?? 0),
    ozone: Number(current.ozone ?? 0),
    uvIndex: Number(current.uv_index ?? 0),
    pollen: {
      grass: 0,
      birch: 0,
      alder: 0,
      ragweed: 0,
      mugwort: 0,
      olive: 0,
      level: 'Low'
    },
    raw: payload
  };
}