// js/api/airQuality.js
import { API_ENDPOINTS } from '../config.js';

export async function fetchAirQuality(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: [
      'us_aqi',
      'pm2_5',
      'pm10',
      'ozone',
      'grass_pollen',
      'birch_pollen',
      'weed_pollen'
    ].join(',')
  });

  const res = await fetch(`${API_ENDPOINTS.airQuality}?${params.toString()}`);
  if (!res.ok) throw new Error(`Air Quality API error: ${res.status}`);
  const data = await res.json();
  const c = data.current || {};

  return {
    aqi: Math.round(c.us_aqi ?? 32),
    pm25: +(c.pm2_5 ?? 0).toFixed(1),
    pm10: +(c.pm10 ?? 0).toFixed(1),
    ozone: Math.round(c.ozone ?? 0),
    pollen: {
      grass: Math.round(c.grass_pollen ?? 0),
      tree: Math.round(c.birch_pollen ?? 0),
      weed: Math.round(c.weed_pollen ?? 0)
    }
  };
}