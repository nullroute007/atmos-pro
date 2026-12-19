import { API_ENDPOINTS } from '../config.js';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export async function fetchWeatherForecast(lat, lon, timezone = 'auto') {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    timezone,
    forecast_days: '14',
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'pressure_msl',
      'wind_speed_10m',
      'wind_direction_10m'
    ].join(','),
    hourly: [
      'temperature_2m',
      'precipitation_probability',
      'weather_code',
      'visibility',
      'dew_point_2m',
      'uv_index'
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max'
    ].join(',')
  });

  const res = await fetch(`${API_ENDPOINTS.weather}?${params.toString()}`);
  if (!res.ok) throw new Error(`Open-Meteo weather error: ${res.status}`);
  const data = await res.json();

  const currentIdx = Math.max(0, data.hourly?.time?.findIndex((t) => t >= data.current.time) ?? 0);
  const visibilityMeters = data.hourly?.visibility?.[currentIdx] ?? 10000;
  const dewPoint = data.hourly?.dew_point_2m?.[currentIdx] ?? data.current.temperature_2m - 3;
  const uv = data.hourly?.uv_index?.[currentIdx] ?? 0;

  const current = {
    temp: Math.round(data.current.temperature_2m),
    feelsLike: Math.round(data.current.apparent_temperature),
    humidity: Math.round(data.current.relative_humidity_2m),
    isDay: Boolean(data.current.is_day),
    precip: data.current.precipitation ?? 0,
    code: data.current.weather_code ?? 0,
    cloudCover: data.current.cloud_cover ?? 0,
    pressure: Math.round(data.current.pressure_msl ?? 1013),
    windSpeed: Math.round(data.current.wind_speed_10m ?? 0),
    windDir: Math.round(data.current.wind_direction_10m ?? 0),
    visibilityKm: +(visibilityMeters / 1000).toFixed(1),
    dewPoint: Math.round(dewPoint),
    uv: +uv.toFixed(1)
  };

  const hourly24 = (data.hourly?.time || []).slice(currentIdx, currentIdx + 24).map((time, i) => ({
    time,
    hourLabel: time.slice(11, 16),
    temp: Math.round(data.hourly.temperature_2m[currentIdx + i] ?? current.temp),
    precipProb: data.hourly.precipitation_probability[currentIdx + i] ?? 0,
    code: data.hourly.weather_code[currentIdx + i] ?? current.code,
    uv: data.hourly.uv_index[currentIdx + i] ?? 0
  }));

  const daily14 = (data.daily?.time || []).map((date, i) => {
    const min = Math.round(data.daily.temperature_2m_min[i]);
    const max = Math.round(data.daily.temperature_2m_max[i]);
    const dayDate = new Date(`${date}T12:00:00`);
    return {
      date,
      dayName: DAY_NAMES[dayDate.getDay()],
      min,
      max,
      tempMid: Math.round((min + max) / 2),
      code: data.daily.weather_code[i] ?? 0,
      sunrise: data.daily.sunrise[i],
      sunset: data.daily.sunset[i],
      uvMax: +(data.daily.uv_index_max[i] ?? 0).toFixed(1),
      precipSum: +(data.daily.precipitation_sum[i] ?? 0).toFixed(1),
      precipProb: data.daily.precipitation_probability_max[i] ?? 0,
      windMax: Math.round(data.daily.wind_speed_10m_max[i] ?? 0)
    };
  });

  // Synthesize severe weather alerts from live thresholds
  const alerts = [];
  if ([95, 96, 99].includes(current.code)) {
    alerts.push({
      id: 'storm-alert',
      severity: 'high',
      title: 'Thunderstorm Warning',
      description: 'Active convective storm cell detected. Avoid open fields and secure outdoor items.'
    });
  }
  if (current.windSpeed >= 45) {
    alerts.push({
      id: 'wind-alert',
      severity: 'medium',
      title: 'High Wind Advisory',
      description: `Gusty winds reaching ${current.windSpeed} km/h. Use caution while driving.`
    });
  }
  if (current.visibilityKm < 2) {
    alerts.push({
      id: 'fog-alert',
      severity: 'medium',
      title: 'Low Visibility / Fog Alert',
      description: `Visibility reduced to ${current.visibilityKm} km. Keep fog lights on.`
    });
  }

  return { current, hourly24, daily14, alerts, timezone: data.timezone };
}