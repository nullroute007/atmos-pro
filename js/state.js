import { fetchAirQualityBatch, getCachedAirQualityBatch } from './api/airQuality.js';
import { fetchForecastBatch, getCachedForecastBatch } from './api/openMeteo.js';

const STORAGE_VER = 'atmos_pro_v5';
const STORAGE_KEY = 'atmos_pro_state_v5';
const memoryFallback = new Map();

function safeGetStorage(key) { try { return window.localStorage.getItem(key); } catch { return memoryFallback.get(key) ?? null; } }
function safeSetStorage(key, value) { try { window.localStorage.setItem(key, value); } catch { memoryFallback.set(key, value); } }

const DEFAULT_CITIES = [
  { id: 'chunian', name: 'Chunian', country: 'PK', lat: 30.96, lon: 73.98, timezone: 'Asia/Karachi' },
  { id: 'lahore', name: 'Lahore', country: 'PK', lat: 31.5204, lon: 74.3587, timezone: 'Asia/Karachi' },
  { id: 'karachi', name: 'Karachi', country: 'PK', lat: 24.8607, lon: 67.0011, timezone: 'Asia/Karachi' },
  { id: 'london', name: 'London', country: 'GB', lat: 51.5072, lon: -0.1276, timezone: 'Europe/London' }
];

function weatherConditionFromCode(code = 0) {
  if ([95, 96, 99].includes(code)) return { condition: 'Thunderstorm', headline: 'Storm with Heavy Rain' };
  if ([61, 63, 65, 80, 81, 82].includes(code)) return { condition: 'Rain Showers', headline: 'Rain Showers Ahead' };
  if ([51, 53, 55].includes(code)) return { condition: 'Drizzle', headline: 'Light Drizzle' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { condition: 'Snowfall', headline: 'Snow & Chill' };
  if ([45, 48].includes(code)) return { condition: 'Fog & Mist', headline: 'Dense Mist' };
  if ([1, 2, 3].includes(code)) return { condition: 'Partly Cloudy', headline: 'Partly Cloudy Skies' };
  return { condition: 'Clear Sky', headline: 'Clear & Calm' };
}

function createDefaultState() {
  return {
    activeCityId: DEFAULT_CITIES[0].id,
    cities: [...DEFAULT_CITIES],
    liveData: {},
    profile: { name: 'Sidhu', avatar: '' },
    preferences: { units: 'C', particlesEnabled: true, audio: { masterOn: true, musicOn: true, voiceLang: 'en-US' } }
  };
}

function loadInitialState() {
  const fallback = createDefaultState();
  if (safeGetStorage('atmos_ver') !== STORAGE_VER) {
    try { window.localStorage.clear(); } catch {}
    safeSetStorage('atmos_ver', STORAGE_VER);
    return fallback;
  }
  const raw = safeGetStorage(STORAGE_KEY);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    const cities = Array.isArray(parsed?.cities) && parsed.cities.length ? parsed.cities : fallback.cities;
    const activeCityId = cities.some((c) => c.id === parsed?.activeCityId) ? parsed.activeCityId : cities[0].id;
    return {
      ...fallback, ...parsed, cities, activeCityId,
      liveData: parsed?.liveData && typeof parsed.liveData === 'object' ? parsed.liveData : {},
      profile: { ...fallback.profile, ...(parsed?.profile || {}) },
      preferences: { ...fallback.preferences, ...(parsed?.preferences || {}), audio: { ...fallback.preferences.audio, ...(parsed?.preferences?.audio || {}) } }
    };
  } catch { return fallback; }
}

function applyBatchToState(state, cities, forecastMap, aqiMap) {
  cities.forEach((city) => {
    const forecastRes = forecastMap[city.id];
    const aqiData = aqiMap[city.id];
    if (!forecastRes?.current) {
      if (aqiData) state.liveData[city.id] = { ...(state.liveData[city.id] || {}), aqi: aqiData };
      return;
    }
    const code = Number(forecastRes.current.weather_code ?? 0);
    const meta = weatherConditionFromCode(code);
    const daily = (forecastRes.daily?.time || []).map((dateStr, idx) => ({
      date: dateStr,
      day: idx === 0 ? 'Today' : new Date(`${dateStr}T12:00:00`).toLocaleDateString([], { weekday: 'short' }),
      weatherCode: Number(forecastRes.daily?.weather_code?.[idx] ?? code),
      tempMax: Number(forecastRes.daily?.temperature_2m_max?.[idx] ?? forecastRes.current.temperature_2m),
      tempMin: Number(forecastRes.daily?.temperature_2m_min?.[idx] ?? forecastRes.current.temperature_2m),
      precipProb: Number(forecastRes.daily?.precipitation_probability_max?.[idx] ?? 0),
      sunrise: forecastRes.daily?.sunrise?.[idx] || '',
      sunset: forecastRes.daily?.sunset?.[idx] || ''
    }));
    const hourly = (forecastRes.hourly?.time || []).slice(0, 24).map((iso, idx) => ({
      time: iso,
      label: new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      temp: Number(forecastRes.hourly?.temperature_2m?.[idx] ?? forecastRes.current.temperature_2m),
      precipProb: Number(forecastRes.hourly?.precipitation_probability?.[idx] ?? 0),
      weatherCode: Number(forecastRes.hourly?.weather_code?.[idx] ?? code)
    }));
    const prev = state.liveData[city.id] || {};
    state.liveData[city.id] = {
      ...prev,
      updatedAt: Date.now(),
      current: {
        temperature: Number(forecastRes.current.temperature_2m),
        humidity: Number(forecastRes.current.relative_humidity_2m ?? 60),
        windSpeed: Number(forecastRes.current.wind_speed_10m ?? 0),
        weatherCode: code,
        isDay: Boolean(forecastRes.current.is_day ?? 1),
        uvIndex: Number(aqiData?.uvIndex ?? forecastRes.current.uv_index ?? 0),
        precipProb: Number(daily[0]?.precipProb ?? 0),
        tempMax: Number(daily[0]?.tempMax ?? forecastRes.current.temperature_2m),
        tempMin: Number(daily[0]?.tempMin ?? forecastRes.current.temperature_2m),
        condition: meta.condition,
        headline: meta.headline
      },
      hourly,
      daily,
      aqi: aqiData || prev.aqi || { usAqi: 0, pm25: 0, pm10: 0, ozone: 0, uvIndex: 0, pollen: { level: 'Low' } },
      alerts: prev.alerts || []
    };
  });
}

class Store {
  constructor() { this.state = loadInitialState(); this.listeners = new Set(); this.hydrateFromSessionCache(); }
  hydrateFromSessionCache() {
    const unit = this.state.preferences?.units || 'C';
    const cachedWx = getCachedForecastBatch(this.state.cities, unit);
    const cachedAqi = getCachedAirQualityBatch(this.state.cities);
    if (cachedWx || cachedAqi) applyBatchToState(this.state, this.state.cities, cachedWx || {}, cachedAqi || {});
  }
  subscribe(listener) { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  persist() { safeSetStorage('atmos_ver', STORAGE_VER); safeSetStorage(STORAGE_KEY, JSON.stringify({ activeCityId: this.state.activeCityId, cities: this.state.cities, profile: this.state.profile, preferences: this.state.preferences })); }
  emit() { this.persist(); this.listeners.forEach((fn) => { try { fn(this.state); } catch {} }); }
  getActiveCity() { return this.state.cities.find((c) => c.id === this.state.activeCityId) || this.state.cities[0] || null; }
  setActiveCity(cityId) { if (!this.state.cities.some((c) => c.id === cityId)) return; this.state.activeCityId = cityId; this.emit(); }
  upsertCityToFront(city) { if (!city?.id) return; this.state.cities = [city, ...this.state.cities.filter((c) => c.id !== city.id)]; this.state.activeCityId = city.id; this.emit(); }
  removeCity(cityId) { if (this.state.cities.length <= 1) return; this.state.cities = this.state.cities.filter((c) => c.id !== cityId); if (this.state.activeCityId === cityId) this.state.activeCityId = this.state.cities[0].id; delete this.state.liveData[cityId]; this.emit(); }
  reorderCities(fromId, toId) { const list = [...this.state.cities]; const f = list.findIndex((c) => c.id === fromId); const t = list.findIndex((c) => c.id === toId); if (f === -1 || t === -1 || f === t) return; const [m] = list.splice(f, 1); list.splice(t, 0, m); this.state.cities = list; this.emit(); }
  updateProfile(patch = {}) { this.state.profile = { ...this.state.profile, ...patch }; this.emit(); }
  updateAudioPrefs(patch = {}) { this.state.preferences.audio = { ...this.state.preferences.audio, ...patch }; this.emit(); }
  async refreshCityWeather(city) { if (!city) return; await this.refreshAllWeather(); }
  async refreshAllWeather() {
    const cities = this.state.cities || [];
    if (!cities.length) return;
    const unit = this.state.preferences?.units || 'C';
    const [wxRes, aqiRes] = await Promise.allSettled([fetchForecastBatch(cities, unit), fetchAirQualityBatch(cities)]);
    applyBatchToState(this.state, cities, wxRes.status === 'fulfilled' ? wxRes.value : {}, aqiRes.status === 'fulfilled' ? aqiRes.value : {});
    this.emit();
  }
}

export const store = new Store();
