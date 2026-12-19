import { formatTemp, formatWind } from '../utils/formatters.js';
import { getConditionLabel } from '../utils/weatherCopy.js';

/**
 * ATMOS PRO — One-Click PNG Weather Card Generator
 * Draws a sleek shareable glassmorphism weather snapshot using HTML5 Canvas.
 */
export function generateWeatherCardPNG(city, data, units) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');

  // Deep atmospheric gradient background
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, '#0f2027');
  grad.addColorStop(0.5, '#203a43');
  grad.addColorStop(1, '#2c5364');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle frosted glass card frame
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(64, 64, canvas.width - 128, canvas.height - 128, 32);
  ctx.fill();
  ctx.stroke();

  const c = data.current;
  const cond = getConditionLabel(c.code);

  // Brand badge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '600 18px Inter, sans-serif';
  ctx.fillText('ATMOS PRO  ·  LIVE WEATHER SNAPSHOT', 110, 130);

  // City & Country
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 46px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(city.name, 110, 200);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '400 22px Inter, sans-serif';
  ctx.fillText(`${city.country}  ·  ${cond}`, 110, 238);

  // Giant Temperature
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 128px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(formatTemp(c.temp, units.temp) + units.temp, 110, 395);

  // Telemetry strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.font = '500 22px Inter, sans-serif';
  ctx.fillText(`Wind: ${formatWind(c.windSpeed, units.wind)}`, 110, 470);
  ctx.fillText(`Humidity: ${c.humidity}%`, 360, 470);
  ctx.fillText(`Visibility: ${c.visibilityKm} km`, 590, 470);
  ctx.fillText(`UV: ${c.uv}`, 840, 470);

  return canvas.toDataURL('image/png');
}