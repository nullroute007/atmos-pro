import { store } from '../state.js';
import { formatTemp, formatWind, getWeatherIconSVG } from '../utils/formatters.js';
import { getConditionLabel } from '../utils/weatherCopy.js';
import { getGoldenAndBlueHours, getMoonPhase, getSolarProgress } from '../utils/astronomy.js';

export class ExtendedTab {
  constructor() {
    this.container = document.getElementById('extended-content');
    this.selectedHourIdx = 0;
  }

  render(state = store.state) {
    if (!this.container) return;
    const city = store.getActiveCity();
    const data = state.liveData[city?.id];
    if (!data?.daily14\u00B0.length) {
      this.container.innerHTML = `<div class="glass-card" style="padding:24px;">Loading 14-day forecast & astronomy data...</div>`;
      return;
    }

    const units = state.preferences.units;
    const today = data.daily14[0];
    const solar = getSolarProgress(today.sunrise, today.sunset);
    const moon = getMoonPhase();
    const photo = getGoldenAndBlueHours(today.sunrise, today.sunset);
    const hourly = data.hourly24 || [];
    const selectedHour = hourly[this.selectedHourIdx] || hourly[0];

    // Solar arc dot coordinates (semicircle from x=20..220, y=95)
    const angle = Math.PI - solar.progress * Math.PI;
    const sunX = 120 + 95 * Math.cos(angle);
    const sunY = 95 - 75 * Math.sin(angle);

    this.container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-bottom:18px;">
        <!-- Animated Sunrise / Sunset Solar Arc -->
        <div class="glass-card" style="padding:20px;">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">Solar Arc &amp; Golden Hour</div>
          <svg viewBox="0 0 240 110" width="100%" height="110">
            <path d="M 25 95 A 95 75 0 0 1 215 95" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2" stroke-dasharray="5 5"/>
            <line x1="15" y1="95" x2="225" y2="95" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
            <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="7" fill="${solar.isDaylight ? '#fde047' : '#94a3b8'}" />
          </svg>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-secondary);">
            <span>Sunrise: <strong>${solar.sunriseLabel}</strong></span>
            <span>Sunset: <strong>${solar.sunsetLabel}</strong></span>
          </div>
          <div style="margin-top:10px;font-size:11.5px;color:var(--text-muted);">
            Golden Hour: ${photo.eveningGolden} · Blue Hour: ${photo.eveningBlue}
          </div>
        </div>

        <!-- Live Moon Phase -->
        <div class="glass-card" style="padding:20px;display:flex;flex-direction:column;justify-content:center;">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">Moon Phase</div>
          <div style="font-size:26px;font-weight:600;margin-bottom:4px;">${moon.name}</div>
          <div style="font-size:13px;color:var(--text-secondary);">Illumination: <strong>${moon.illumination}%</strong> · Cycle Day ${moon.ageDays}</div>
        </div>

        <!-- 24-Hour Interactive Hourly Slider -->
        <div class="glass-card" style="padding:20px;">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">24-Hour Interactive Forecast</div>
          ${
            selectedHour
              ? `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <div>
                <strong style="font-size:20px;">${selectedHour.hourLabel}</strong>
                <div style="font-size:12px;color:var(--text-secondary);">${getConditionLabel(selectedHour.code)}</div>
              </div>
              <div style="text-align:right;">
                <span style="font-size:26px;font-weight:600;">${formatTemp(selectedHour.temp, units.temp)}</span>
                <div style="font-size:11.5px;color:var(--text-muted);">Rain: ${selectedHour.precipProb}%</div>
              </div>
            </div>
            <input id="hourly-slider" type="range" min="0" max="${Math.max(0, hourly.length - 1)}" value="${this.selectedHourIdx}" style="width:100%;accent-color:#ffffff;" />
          `
              : ''
          }
        </div>
      </div>

      <!-- 14-Day Extended Forecast List -->
      <div class="glass-card" style="padding:20px;">
        <div style="font-size:13px;font-weight:600;margin-bottom:14px;">14-Day Extended Forecast</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${data.daily14
            .map((d) => {
              return `
                <div style="display:grid;grid-template-columns:110px 32px 1fr 90px 80px;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.04);font-size:13px;">
                  <strong>${d.dayName.slice(0, 3)}, ${d.date.slice(5)}</strong>
                  <span>${getWeatherIconSVG(d.code, true)}</span>
                  <span style="color:var(--text-secondary);">${getConditionLabel(d.code)} · Rain ${d.precipProb}%</span>
                  <span style="color:var(--text-muted);font-size:12px;">${formatWind(d.windMax, units.wind)}</span>
                  <span style="text-align:right;"><strong>${formatTemp(d.max, units.temp)}</strong> / <span style="color:var(--text-muted);">${formatTemp(d.min, units.temp)}</span></span>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    const slider = this.container.querySelector('#hourly-slider');
    slider?.addEventListener('input', (e) => {
      this.selectedHourIdx = Number(e.target.value);
      this.render(store.state);
    });
  }
}