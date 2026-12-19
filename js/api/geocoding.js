// js/api/geocoding.js
import { API_ENDPOINTS } from '../config.js';

export async function searchCities(query, count = 6) {
  if (!query || query.trim().length < 2) return [];
  const params = new URLSearchParams({
    name: query.trim(),
    count: String(count),
    language: 'en',
    format: 'json'
  });

  const res = await fetch(`${API_ENDPOINTS.geocoding}?${params.toString()}`);
  if (!res.ok) throw new Error(`Geocoding error: ${res.status}`);
  const data = await res.json();

  return (data.results || []).map((item) => ({
    id: `${item.name.toLowerCase().replace(/\s+/g, '-')}-${item.latitude.toFixed(2)}`,
    name: item.name,
    country: item.country || item.admin1 || 'Unknown',
    lat: item.latitude,
    lon: item.longitude,
    timezone: item.timezone || 'auto'
  }));
}

export function detectCurrentGPS() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          id: 'gps-current',
          name: 'Current Location',
          country: 'GPS Detected',
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'auto'
        }),
      (err) => reject(err),
      { enableHighAccuracy: false, timeout: 8000 }
    );
  });
}