import { store } from '../state.js';
import { formatPressure, formatTemp, formatWind, getCompassDirection } from '../utils/formatters.js';

export class AqiLabTab {
  constructor() {
    this.gridEl = document.getElementById('aqi-grid');
  }

  getAqiStatus(aqi = 0) {
    if (aqi <= 50) return { label: 'Good', color: '#4ade80', advice: 'Clean air. Ideal for outdoor exercise.' };
    if (aqi <= 100) return { label: 'Moderate', color: '#facc15', advice: 'Acceptable; sensitive groups take care.' };
    if (aqi <= 150) return { label: 'Unhealthy (Sensitive)', color: '#fb923c', advice: 'Limit prolonged outdoor exertion.' };
    if (aqi <= 200) return { label: 'Unhealthy', color: '#f87171', advice: 'Wear a mask outdoors and run purifiers.' };
    return { label: 'Hazardous / Smog', color: '#c084fc', advice: 'Stay indoors with windows closed.' };
  }

  getUvAdvice(uv = 0) {
    if (uv < 3) return 'Low — Safe exposure up to 60+ min.';
    if (uv < 6) return 'Moderate — Sunglasses & SPF 30 recommended.';
    if (uv < 8) return 'High — Limit direct sun 11 AM–3 PM.';
    return 'Very High — Seek shade & reapply SPF 50.';
  }

  render(state = store.state) {
    if (!this.gridEl) return;
    const city = store.getActiveCity();
    const data = state.liveData[city?.id];
    if (!data?.current) {
      this.gridEl.innerHTML = `<div class="glass-card" style="padding:24px;">Loading air quality & atmospheric telemetry...</div>`;
      return;
    }

    const c = data.current;
    const aq = data.airQuality || { aqi: 32, pm25: 0, pm10: 0, ozone: 0, pollen: { grass: 0, tree: 0, weed: 0 } };
    const status = this.getAqiStatus(aq.aqi);
    const units = state.preferences.units;
    const compassDir = getCompassDirection(c.windDir);
    const pressureTrend = c.pressure >= 1015 ? 'Rising' : c.pressure <= 1008 ? 'Falling' : 'Steady';
    const visAlert = c.visibilityKm < 3 ? 'Fog / Smog Alert' : 'Clear Sightline';

    this.gridEl.innerHTML = `
      <!-- AQI & Smog Card -->
      <div class="glass-card" style="padding:22px;">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">Air Quality Index (US AQI)</div>
        <div style="display:flex;align-items:baseline;gap:12px;">
          <span style="font-family:var(--font-display);font-size:44px;font-weight:600;color:${status.color};">${aq.aqi}</span>
          <span style="font-size:15px;font-weight:600;">${status.label}</span>
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);margin:8px 0 14px;">${status.advice}</p>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:12px;border-top:1px solid var(--glass-border);padding-top:12px;">
          <div><span style="color:var(--text-muted);display:block;">PM2.5</span><strong>${aq.pm25} µg/m³</strong></div>
          <div><span style="color:var(--text-muted);display:block;">PM10</span><strong>${aq.pm10} µg/m³</strong></div>
          <div><span style="color:var(--text-muted);display:block;">Ozone</span><strong>${aq.ozone} µg/m³</strong></div>
        </div>
      </div>

      <!-- Pollen & Allergy Tracker -->
      <div class="glass-card" style="padding:22px;">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:12px;">Pollen &amp; Allergy Risk</div>
        ${[
          { name: 'Grass Pollen', val: aq.pollen.grass },
          { name: 'Tree Pollen', val: aq.pollen.tree },
          { name: 'Weed Pollen', val: aq.pollen.weed }
        ]
          .map((p) => {
            const pct = Math.min(100, Math.max(4, p.val * 2));
            return `
              <div style="margin-bottom:12px;">
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                  <span>${p.name}</span><span>${p.val} gr/m³</span>
                </div>
                <div style="height:6px;background:rgba(255,255,255,0.12);border-radius:99px;overflow:hidden;">
                  <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#60a5fa,#34d399);"></div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      <!-- Animated Wind Direction Compass -->
      <div class="glass-card" style="padding:22px;display:flex;align-items:center;justify-content:space-between;gap:14px;">
        <div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">Wind Compass</div>
          <div style="font-size:28px;font-weight:600;">${formatWind(c.windSpeed, units.wind)}</div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-top:4px;">Direction: ${compassDir} (${c.windDir}°)</div>
        </div>
        <svg viewBox="0 0 100 100" width="92" height="92" aria-label="Wind Compass">
          <circle cx="50" cy="50" r="42" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>
          <text x="50" y="16" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-size="9">N</text>
          <text x="86" y="53" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-size="9">E</text>
          <text x="50" y="90" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-size="9">S</text>
          <text x="14" y="53" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-size="9">W</text>
          <g transform="rotate(${c.windDir} 50 50)" style="transition:transform 0.6s cubic-bezier(0.22,1,0.36,1);">
            <polygon points="50,20 55,54 50,48 45,54" fill="#ffffff"/>
            <polygon points="50,80 54,54 50,58 46,54" fill="rgba(255,255,255,0.35)"/>
          </g>
        </svg>
      </div>

      <!-- UV Index & Sun Exposure Timer -->
      <div class="glass-card" style="padding:22px;">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">UV Index &amp; Sun Safety</div>
        <div style="font-size:34px;font-weight:600;margin-bottom:6px;">${c.uv}</div>
        <p style="font-size:12.5px;color:var(--text-secondary);">${this.getUvAdvice(c.uv)}</p>
      </div>

      <!-- Humidity & Dew Point -->
      <div class="glass-card" style="padding:22px;">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">Humidity &amp; Dew Point</div>
        <div style="font-size:34px;font-weight:600;">${c.humidity}%</div>
        <div style="font-size:12.5px;color:var(--text-secondary);margin-top:6px;">
          Dew Point: <strong>${formatTemp(c.dewPoint, units.temp)}</strong> · Feels Like: <strong>${formatTemp(c.feelsLike, units.temp)}</strong>
        </div>
      </div>

      <!-- Barometric Pressure, Visibility & Cloud Cover -->
      <div class="glass-card" style="padding:22px;">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">Barometric Pressure</div>
        <div style="font-size:28px;font-weight:600;">${formatPressure(c.pressure, units.pressure)}</div>
        <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">Trend: ${pressureTrend}</div>
        <div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--glass-border);display:flex;justify-content:space-between;font-size:12px;">
          <span>Visibility: <strong>${c.visibilityKm} km</strong> (${visAlert})</span>
          <span>Clouds: <strong>${c.cloudCover}%</strong></span>
        </div>
      </div>
    `;
  }
}