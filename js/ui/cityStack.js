import { store } from '../state.js';

function miniIcon(code = 0) {
  if ([95, 96, 99].includes(code)) return '⛈️';
  if ([61, 63, 65, 80, 81, 82].includes(code)) return '🌧️';
  if ([51, 53, 55].includes(code)) return '🌦️';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️';
  if ([45, 48].includes(code)) return '🌫️';
  if ([1, 2, 3].includes(code)) return '⛅';
  return '☀️';
}

function localTimeLabel(tz = 'UTC') {
  try {
    return new Intl.DateTimeFormat([], {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: tz
    }).format(new Date());
  } catch {
    return '';
  }
}

export class CityStack {
  constructor({ onSelectCity, onRemoveCity, onShareCity, onReorderCities, onOpenModal, onUseMyLocation } = {}) {
    this.onSelectCity = onSelectCity;
    this.onRemoveCity = onRemoveCity;
    this.onShareCity = onShareCity;
    this.onReorderCities = onReorderCities;
    this.onOpenModal = onOpenModal;
    this.onUseMyLocation = onUseMyLocation;

    this.featuredEl = document.getElementById('featured-city-card');
    this.listEl = document.getElementById('saved-cities-list');
    this.drawerBackdrop = document.getElementById('locations-drawer-backdrop');
    this.drawerListEl = document.getElementById('locations-drawer-list');
    this.toggleDrawerBtn = document.getElementById('btn-toggle-drawer');
    this.closeDrawerBtn = document.getElementById('btn-close-drawer');
    this.drawerGpsBtn = document.getElementById('drawer-gps-btn');
    this.drawerAddBtn = document.getElementById('drawer-add-btn');

    this.draggedCityId = null;
    this.bindDrawer();
  }

  bindDrawer() {
    this.toggleDrawerBtn?.addEventListener('click', () => this.openDrawer());
    this.closeDrawerBtn?.addEventListener('click', () => this.closeDrawer());
    this.drawerBackdrop?.addEventListener('click', (e) => {
      if (e.target === this.drawerBackdrop) this.closeDrawer();
    });
    this.drawerGpsBtn?.addEventListener('click', () => {
      this.closeDrawer();
      this.onUseMyLocation?.();
    });
    this.drawerAddBtn?.addEventListener('click', () => {
      this.closeDrawer();
      this.onOpenModal?.('addCity');
    });
  }

  openDrawer() {
    if (this.drawerBackdrop) this.drawerBackdrop.hidden = false;
  }

  closeDrawer() {
    if (this.drawerBackdrop) this.drawerBackdrop.hidden = true;
  }

  render(state = store.state) {
    const cities = state.cities || [];
    if (!cities.length) return;

    const unit = state.preferences?.units || 'C';
    const featured = cities[0];
    const rest = cities.slice(1);

    if (this.featuredEl) {
      const fData = state.liveData[featured.id]?.current;
      const isActive = featured.id === state.activeCityId;
      const timeStr = localTimeLabel(featured.timezone);

      this.featuredEl.className = `glass-card featured-card ${isActive ? 'is-active' : ''}`;
      this.featuredEl.dataset.cityId = featured.id;
      this.featuredEl.innerHTML = `
        <div class="featured-top">
          <div>
            <div class="city-name">${featured.name}</div>
            <div class="city-sub">${featured.country || ''}${timeStr ? ` • ${timeStr}` : ''}</div>
          </div>
          <div class="featured-temp">${fData ? `${Math.round(fData.temperature)}\u00B0${unit}` : '--\u00B0'}</div>
        </div>
        <div class="featured-bottom">
          <div>
            <div class="condition-row">
              <span>${miniIcon(fData?.weatherCode)}</span>
              <span>${fData?.condition || 'Loading...'}</span>
            </div>
            <div class="range-row">
              H ${fData ? Math.round(fData.tempMax) : '--'}\u00B0 · L ${fData ? Math.round(fData.tempMin) : '--'}\u00B0
            </div>
          </div>
          <div class="metrics-col">
            <div>Humidity ${fData ? Math.round(fData.humidity) : '--'}%</div>
            <div>Wind ${fData ? Math.round(fData.windSpeed) : '--'} ${unit === 'F' ? 'mph' : 'km/h'}</div>
            <button type="button" class="glass-pill chip-btn" data-action="share" style="margin-top:6px;padding:4px 10px;font-size:11px;">
              Share Card
            </button>
          </div>
        </div>
      `;

      this.featuredEl.onclick = (e) => {
        if (e.target.closest('[data-action="share"]')) {
          e.stopPropagation();
          this.onShareCity?.(featured.id);
          return;
        }
        this.onSelectCity?.(featured.id);
      };
    }

    if (this.listEl) {
      this.listEl.innerHTML = rest
        .map((city) => {
          const cData = state.liveData[city.id]?.current;
          const isActive = city.id === state.activeCityId;
          const timeStr = localTimeLabel(city.timezone);
          return `
            <div class="glass-card city-tile ${isActive ? 'is-active' : ''}" draggable="true" data-city-id="${city.id}">
              <div class="city-tile-left">
                <span style="font-size:20px" aria-hidden="true">${miniIcon(cData?.weatherCode)}</span>
                <div class="city-tile-meta">
                  <div class="city-tile-name">${city.name}</div>
                  <div class="city-tile-sub">${cData?.condition || 'Forecast'}${timeStr ? ` • ${timeStr}` : ''}</div>
                </div>
              </div>
              <div class="city-tile-right">
                <span class="city-tile-temp">${cData ? `${Math.round(cData.temperature)}\u00B0` : '--\u00B0'}</span>
                <button type="button" class="remove-city-btn" data-remove="${city.id}" title="Remove city">×</button>
              </div>
            </div>
          `;
        })
        .join('');

      this.listEl.querySelectorAll('.city-tile').forEach((tile) => {
        const id = tile.dataset.cityId;
        tile.onclick = (e) => {
          if (e.target.closest('[data-remove]')) {
            e.stopPropagation();
            this.onRemoveCity?.(id);
            return;
          }
          this.onSelectCity?.(id);
        };

        tile.ondragstart = () => {
          this.draggedCityId = id;
        };
        tile.ondragover = (e) => e.preventDefault();
        tile.ondrop = () => {
          if (this.draggedCityId && this.draggedCityId !== id) {
            this.onReorderCities?.(this.draggedCityId, id);
          }
          this.draggedCityId = null;
        };
      });
    }

    if (this.drawerListEl) {
      this.drawerListEl.innerHTML = cities
        .map((city) => {
          const cData = state.liveData[city.id]?.current;
          const isActive = city.id === state.activeCityId;
          const timeStr = localTimeLabel(city.timezone);
          return `
            <div class="glass-card city-tile ${isActive ? 'is-active' : ''}" data-drawer-city="${city.id}">
              <div class="city-tile-left">
                <span style="font-size:20px">${miniIcon(cData?.weatherCode)}</span>
                <div class="city-tile-meta">
                  <div class="city-tile-name">${city.name}</div>
                  <div class="city-tile-sub">${city.country || ''}${timeStr ? ` • ${timeStr}` : ''}</div>
                </div>
              </div>
              <div class="city-tile-right">
                <span class="city-tile-temp">${cData ? `${Math.round(cData.temperature)}\u00B0${unit}` : '--\u00B0'}</span>
              </div>
            </div>
          `;
        })
        .join('');

      this.drawerListEl.querySelectorAll('[data-drawer-city]').forEach((row) => {
        row.onclick = () => {
          this.onSelectCity?.(row.dataset.drawerCity);
          this.closeDrawer();
        };
      });
    }
  }
}