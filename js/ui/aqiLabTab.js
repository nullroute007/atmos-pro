import { store } from '../state.js';

function classifyAqi(aqi = 0) {
  if (aqi <= 50) return { label: 'Good', cls: 'aqi-badge--good', workout: 'Ideal for outdoor runs and cycling.' };
  if (aqi <= 100) return { label: 'Moderate', cls: 'aqi-badge--moderate', workout: 'Safe for most workouts; monitor sensitive asthma.' };
  if (aqi <= 150) return { label: 'Sensitive', cls: 'aqi-badge--sensitive', workout: 'Shorten intense outdoor sessions; keep inhaler nearby.' };
  if (aqi <= 200) return { label: 'Unhealthy', cls: 'aqi-badge--unhealthy', workout: 'Wear an N95 mask outdoors; move workouts indoors.' };
  return { label: 'Hazardous', cls: 'aqi-badge--hazardous', workout: 'Avoid outdoor travel and seal windows.' };
}

function safeUvMinutes(uv = 0) {
  if (uv <= 0.5) return 'Unlimited (Low UV)';
  const mins = Math.max(10, Math.round(200 / uv));
  return `~${mins} min unprotected`;
}

export class AqiLabTab {
  constructor() {
    this.gridEl = document.getElementById('aqi-grid');
  }

  render(state = store.state) {
    if (!this.gridEl) return;
    const city = store.getActiveCity();
    const data = state.liveData[city?.id] || {};
    const aqi = Number(data.aqi?.usAqi ?? 42);
    const pm25 = Number(data.aqi?.pm25 ?? 11.4);
    const pm10 = Number(data.aqi?.pm10 ?? 22.8);
    const uv = Number(data.current?.uvIndex ?? 3.2);
    const wind = Number(data.current?.windSpeed ?? 14);
    const badge = classifyAqi(aqi);

    this.gridEl.innerHTML = `
      <article class="glass-card" style="padding:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <span style="font-size:12px;color:var(--text-muted)">US Air Quality Index</span>
          <span class="aqi-badge ${badge.cls}">${badge.label}</span>
        </div>
        <div style="font-family:var(--font-display);font-size:42px;font-weight:700">${aqi}</div>
        <p style="margin-top:8px;font-size:12.5px;color:var(--text-secondary)">${badge.workout}</p>
      </article>

      <article class="glass-card" style="padding:20px">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Particulate Matter</div>
        <div style="display:flex;justify-content:space-between;margin-bottom:8px">
          <span>PM2.5</span><strong>${pm25.toFixed(1)} µg/m³</strong>
        </div>
        <div style="display:flex;justify-content:space-between">
          <span>PM10</span><strong>${pm10.toFixed(1)} µg/m³</strong>
        </div>
      </article>

      <article class="glass-card" style="padding:20px">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">UV Safe Exposure</div>
        <div style="font-family:var(--font-display);font-size:32px;font-weight:700">UV ${uv.toFixed(1)}</div>
        <p style="margin-top:8px;font-size:12.5px;color:var(--text-secondary)">${safeUvMinutes(uv)}</p>
      </article>

      <article class="glass-card" style="padding:20px">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Travel &amp; Ventilation</div>
        <div style="font-size:13.5px;font-weight:600;margin-bottom:6px">Wind: ${Math.round(wind)} km/h</div>
        <p style="font-size:12.5px;color:var(--text-secondary)">
          ${aqi >= 150 ? 'Use cabin recirculation while driving and keep home filters running.' : 'Cross-ventilation is safe during off-peak traffic hours.'}
        </p>
      </article>
    `;
  }
}