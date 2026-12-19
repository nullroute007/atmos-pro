export function formatTemp(celsius, unit = 'C') {
  if (celsius == null || Number.isNaN(celsius)) return '--\u00B0';
  const val = unit === 'F' ? Math.round((celsius * 9) / 5 + 32) : Math.round(celsius);
  return `${val}\u00B0`;
}

export function formatTempNumber(celsius, unit = 'C') {
  if (celsius == null || Number.isNaN(celsius)) return 0;
  return unit === 'F' ? Math.round((celsius * 9) / 5 + 32) : Math.round(celsius);
}

export function formatWind(kmh, unit = 'kmh') {
  if (kmh == null) return '--';
  if (unit === 'mph') return `${Math.round(kmh * 0.621371)} mph`;
  return `${Math.round(kmh)} km/h`;
}

export function formatPressure(hPa, unit = 'hPa') {
  if (hPa == null) return '--';
  if (unit === 'inHg') return `${(hPa * 0.02953).toFixed(2)} inHg`;
  return `${Math.round(hPa)} hPa`;
}

export function formatLocalClock(timezone = 'UTC') {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: timezone
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(new Date());
  }
}

export function getCompassDirection(deg = 0) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export function getWeatherIconSVG(code = 0, isDay = true) {
  if ([95, 96, 99].includes(code)) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18"><path d="M19 16.5A4 4 0 0 0 18 9h-1.26A6 6 0 1 0 6 15.5"/><path d="M13 11l-3 5h4l-2 5"/></svg>`;
  }
  if ([61, 63, 65, 80, 81, 82].includes(code)) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18"><path d="M19 15.5A4 4 0 0 0 18 8h-1.26A6 6 0 1 0 6 14.5"/><path d="M8 19v2M12 18v3M16 19v2"/></svg>`;
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18"><path d="M19 15.5A4 4 0 0 0 18 8h-1.26A6 6 0 1 0 6 14.5"/><circle cx="9" cy="19" r="0.8" fill="currentColor"/><circle cx="13" cy="20" r="0.8" fill="currentColor"/><circle cx="16" cy="18.5" r="0.8" fill="currentColor"/></svg>`;
  }
  if ([1, 2, 3, 45, 48].includes(code)) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18"><path d="M17.5 19H9a5 5 0 0 1-.8-9.93A6 6 0 0 1 19.8 11a4 4 0 0 1-2.3 8z"/></svg>`;
  }
  if (!isDay) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
}