export const API_ENDPOINTS = {
  weather: 'https://api.open-meteo.com/v1/forecast',
  airQuality: 'https://air-quality-api.open-meteo.com/v1/air-quality',
  geocoding: 'https://geocoding-api.open-meteo.com/v1/search',
  rainViewer: 'https://api.rainviewer.com/public/weather-maps.json'
};

export const STORAGE_KEY = 'atmos_pro_state_v1';

// Default cities matching the reference layout + regional awareness
export const DEFAULT_CITIES = [
  {
    id: 'central-jakarta',
    name: 'Central Jakarta',
    country: 'Indonesia',
    lat: -6.1805,
    lon: 106.8284,
    timezone: 'Asia/Jakarta',
    isPinned: true
  },
  {
    id: 'north-jakarta',
    name: 'North Jakarta',
    country: 'Indonesia',
    lat: -6.1384,
    lon: 106.864,
    timezone: 'Asia/Jakarta',
    isPinned: false
  },
  {
    id: 'bandung',
    name: 'Bandung',
    country: 'Indonesia',
    lat: -6.9175,
    lon: 107.6191,
    timezone: 'Asia/Jakarta',
    isPinned: false
  },
  {
    id: 'south-jakarta',
    name: 'South Jakarta',
    country: 'Indonesia',
    lat: -6.2615,
    lon: 106.8106,
    timezone: 'Asia/Jakarta',
    isPinned: false
  }
];

export const KEYBOARD_SHORTCUTS = {
  s: 'search',
  m: 'radar',
  v: 'voice',
  f: 'fullscreen',
  ArrowLeft: 'prevDay',
  ArrowRight: 'nextDay',
  Escape: 'closeModal'
};