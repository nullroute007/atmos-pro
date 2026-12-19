import { formatTemp, formatWind, getCompassDirection } from './formatters.js';

export function getConditionLabel(code = 0) {
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mostly Sunny';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Cloudy';
  if ([45, 48].includes(code)) return 'Misty Fog';
  if ([51, 53, 55].includes(code)) return 'Light Drizzle';
  if ([61, 63, 80, 81].includes(code)) return 'Rain Showers';
  if ([65, 82].includes(code)) return 'Heavy Rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow Showers';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Fair';
}

export function getHeroHeadline(code = 0, isDay = true) {
  if ([95, 96, 99].includes(code)) return ['Storm', 'with Heavy Rain'];
  if ([65, 82].includes(code)) return ['Heavy Rain', 'Across the Sky'];
  if ([61, 63, 80, 81].includes(code)) return ['Scattered', 'Rain Showers'];
  if ([71, 73, 75, 85, 86].includes(code)) return ['Cold Front', 'with Snowfall'];
  if ([45, 48].includes(code)) return ['Misty Fog', '& Low Visibility'];
  if (code === 3) return ['Overcast', 'Calm Atmosphere'];
  if ([1, 2].includes(code)) return isDay ? ['Partly Cloudy', 'with Mild Breeze'] : ['Quiet Night', 'Drifting Clouds'];
  return isDay ? ['Clear Sky', 'with Warm Breeze'] : ['Starry Night', '& Crisp Air'];
}

export function generateHeroSummary(day, current, units) {
  const label = getConditionLabel(day.code ?? current.code).toLowerCase();
  const highStr = formatTemp(day.max ?? current.temp, units.temp);
  const lowStr = formatTemp(day.min ?? current.temp - 4, units.temp);
  const windStr = formatWind(day.windMax ?? current.windSpeed, units.wind);
  const windDir = getCompassDirection(current.windDir);
  const prob = day.precipProb ?? 0;

  return `${label.charAt(0).toUpperCase() + label.slice(1)} expected throughout ${day.dayName || 'today'}. High around ${highStr} with a low near ${lowStr}. Winds from the ${windDir} around ${windStr}. Precipitation chance is ${prob}%, with feels-like temperatures near ${formatTemp(current.feelsLike, units.temp)}.`;
}