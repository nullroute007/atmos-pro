import { store } from '../state.js';
import { IntroEngine } from '../engines/introEngine.js';
import {
  formatTemp,
  formatTempNumber,
  formatWind,
  formatLocalClock,
  getWeatherIconSVG
} from '../utils/formatters.js';
import { getConditionLabel } from '../utils/weatherCopy.js';

export class CityStack {
  constructor({ onSelectSound } = {}) {
    this.featuredEl = document.getElementById('featured-city-card');
    this.listEl = document.getElementById('saved-cities-list');
    this.onSelectSound = onSelectSound;
    this.dragFromIdx = null;
    this.clockInterval = null;
  }

  init() {
    this.clockInterval = setInterval(() => this.updateClocks(), 30000);
  }

  render(state = store.state) {
    const cities = state.location.savedCities;
    const activeCity = store.getActiveCity();
    const units = state.preferences.units;

    // 1. Render Top Featured Card (Active City)
    if (this.featuredEl && activeCity) {
      const data = state.liveData[activeCity.id];
      const current = data?.current;
      const tempNum = current ? formatTempNumber(current.temp, units.temp) : '--';
      const clock = formatLocalClock(activeCity.timezone);

      this.featuredEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:6px;font-size:13.5px;font-weight:500;">
            <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>
            <span>${activeCity.name}</span>
          </div>
          <span class="city-clock" data-tz="${activeCity.timezone}" style="font-size:11px;color:var(--text-muted);">${clock}</span>
        </div>
        <div style="font-family:var(--font-display);font-size:56px;font-weight:500;line-height:1.05;margin-bottom:14px;">
          <span id="featured-temp-num">${tempNum}</span>°${units.temp}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--text-secondary);">
          <span>${current ? formatWind(current.windSpeed, units.wind) : '--'}</span>
          <span>${current ? `${current.humidity}%` : '--'}</span>
          <span>${current ? `${current.visibilityKm} km` : '--'}</span>
        </div>
      `;

      if (current) {
        IntroEngine.animateOdometer(
          this.featuredEl.querySelector('#featured-temp-num'),
          tempNum,
          { duration: 650, decimals: 0 }
        );
      }
    }

    // 2. Render 3 Saved City Cards Below (Drag-and-Drop enabled)
    if (this.listEl) {
      const others = cities.filter((c) => c.id !== activeCity?.id).slice(0, 3);
      this.listEl.innerHTML = others
        .map((city) => {
          const data = state.liveData[city.id];
          const current = data?.current;
          const idx = cities.findIndex((c) => c.id === city.id);
          return `
            <div class="glass-card city-mini-card" draggable="true" data-city-id="${city.id}" data-city-idx="${idx}">
              <div>
                <div style="font-size:11px;color:var(--text-muted);display:flex;gap:8px;align-items:center;">
                  <span>${city.country}</span>
                  <span class="city-clock" data-tz="${city.timezone}">${formatLocalClock(city.timezone)}</span>
                </div>
                <div style="font-size:15px;font-weight:600;margin:2px 0;">${city.name}</div>
                <div style="font-size:11.5px;color:var(--text-secondary);">${current ? getConditionLabel(current.code) : 'Loading...'}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;font-size:22px;font-weight:500;">
                <span>${current ? formatTemp(current.temp, units.temp) : '--°'}</span>
                ${current ? getWeatherIconSVG(current.code, current.isDay) : ''}
              </div>
            </div>
          `;
        })
        .join('');

      this.listEl.querySelectorAll('.city-mini-card').forEach((card) => {
        card.addEventListener('click', () => {
          this.onSelectSound?.();
          store.setActiveCity(card.dataset.cityId);
        });

        // Drag-and-drop reordering
        card.addEventListener('dragstart', (e) => {
          this.dragFromIdx = Number(card.dataset.cityIdx);
          e.dataTransfer.effectAllowed = 'move';
        });

        card.addEventListener('dragover', (e) => e.preventDefault());

        card.addEventListener('drop', (e) => {
          e.preventDefault();
          const toIdx = Number(card.dataset.cityIdx);
          if (this.dragFromIdx !== null && this.dragFromIdx !== toIdx) {
            store.reorderCities(this.dragFromIdx, toIdx);
          }
          this.dragFromIdx = null;
        });
      });
    }
  }

  updateClocks() {
    document.querySelectorAll('.city-clock').forEach((el) => {
      el.textContent = formatLocalClock(el.dataset.tz);
    });
  }
}