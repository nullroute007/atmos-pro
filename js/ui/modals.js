import { store } from '../state.js';
import { DEFAULT_AVATAR_SVG } from './topBar.js';
import { generateLifestyleInsights, evaluateSevereAlerts } from '../utils/lifestyleAdvisor.js';

const QUICK_CITIES = [
  { id: 'chunian', name: 'Chunian', country: 'PK', lat: 30.96, lon: 73.98, timezone: 'Asia/Karachi' },
  { id: 'lahore', name: 'Lahore', country: 'PK', lat: 31.5204, lon: 74.3587, timezone: 'Asia/Karachi' },
  { id: 'karachi', name: 'Karachi', country: 'PK', lat: 24.8607, lon: 67.0011, timezone: 'Asia/Karachi' },
  { id: 'islamabad', name: 'Islamabad', country: 'PK', lat: 33.6844, lon: 73.0479, timezone: 'Asia/Karachi' },
  { id: 'london', name: 'London', country: 'GB', lat: 51.5072, lon: -0.1276, timezone: 'Europe/London' },
  { id: 'new-york', name: 'New York', country: 'US', lat: 40.7128, lon: -74.006, timezone: 'America/New_York' }
];

export class Modals {
  constructor({ onUseMyLocation, onDataChanged } = {}) {
    this.onUseMyLocation = onUseMyLocation;
    this.onDataChanged = onDataChanged;
    this.backdrop = document.getElementById('modal-backdrop');
    this.container = document.getElementById('modal-container');
    this.currentType = null;
  }

  init() {
    this.backdrop?.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.backdrop && !this.backdrop.hidden) {
        this.close();
      }
    });
  }

  close() {
    if (this.backdrop) this.backdrop.hidden = true;
    this.currentType = null;
  }

  open(type = 'search') {
    if (!this.backdrop || !this.container) return;
    this.currentType = type;

    if (type === 'alerts') {
      this.renderAlertsModal();
    } else if (type === 'profile') {
      this.renderProfileModal();
    } else if (type === 'insights') {
      this.renderInsightsModal();
    } else {
      this.renderSearchModal(type === 'addCity' ? 'Add Favorite City' : 'Global City Search');
    }

    this.backdrop.hidden = false;
  }

  renderSearchModal(heading) {
    this.container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <h3 style="margin:0">${heading}</h3>
        <button type="button" class="glass-pill chip-btn" data-close-modal>Close</button>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
        <input id="modal-city-input" type="text" placeholder="Search city (e.g. Lahore, Berlin)..." style="flex:1;min-width:180px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.2);color:#fff" />
        <button type="button" class="glass-pill chip-btn is-active" id="modal-gps-btn">📍 Use My Location</button>
      </div>
      <div id="modal-search-results" style="display:flex;flex-direction:column;gap:8px;max-height:280px;overflow:auto">
        ${QUICK_CITIES.map(
          (c) => `
            <button type="button" class="glass-card" data-pick-city='${JSON.stringify(c)}' style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;text-align:left;color:#fff;cursor:pointer">
              <span><strong>${c.name}</strong> <small style="opacity:.7">${c.country}</small></span>
              <span style="font-size:12px;opacity:.8">Select</span>
            </button>
          `
        ).join('')}
      </div>
    `;

    this.container.querySelector('[data-close-modal]')?.addEventListener('click', () => this.close());
    this.container.querySelector('#modal-gps-btn')?.addEventListener('click', () => {
      this.close();
      this.onUseMyLocation?.();
    });

    const input = this.container.querySelector('#modal-city-input');
    const resultsEl = this.container.querySelector('#modal-search-results');
    let searchTimer = null;

    input?.addEventListener('input', () => {
      clearTimeout(searchTimer);
      const q = input.value.trim();
      if (q.length < 2) return;
      searchTimer = setTimeout(async () => {
        try {
          const res = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6`
          );
          const json = await res.json();
          const hits = json?.results || [];
          if (!hits.length || !resultsEl) return;
          resultsEl.innerHTML = hits
            .map((h) => {
              const payload = {
                id: `geo-${h.id || `${h.latitude}-${h.longitude}`}`,
                name: h.name,
                country: h.country_code || h.country || '',
                lat: h.latitude,
                lon: h.longitude,
                timezone: h.timezone || 'UTC'
              };
              return `
                <button type="button" class="glass-card" data-pick-city='${JSON.stringify(payload)}' style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;text-align:left;color:#fff;cursor:pointer">
                  <span><strong>${payload.name}</strong> <small style="opacity:.7">${h.admin1 || payload.country}</small></span>
                  <span style="font-size:12px;opacity:.8">Add</span>
                </button>
              `;
            })
            .join('');
          this.bindCityPickers();
        } catch {
          // Ignore network errors
        }
      }, 260);
    });

    this.bindCityPickers();
  }

  bindCityPickers() {
    this.container.querySelectorAll('[data-pick-city]').forEach((btn) => {
      btn.onclick = async () => {
        try {
          const city = JSON.parse(btn.dataset.pickCity);
          if (typeof store.upsertCityToFront === 'function') {
            store.upsertCityToFront(city);
          } else if (Array.isArray(store.state?.cities)) {
            if (!store.state.cities.some((c) => c.id === city.id)) store.state.cities.unshift(city);
            store.setActiveCity?.(city.id);
          }
          this.close();
          if (typeof store.refreshAllWeather === 'function') {
            await store.refreshAllWeather().catch(() => {});
          }
          this.onDataChanged?.();
        } catch {
          this.close();
        }
      };
    });
  }

  renderAlertsModal() {
    const city = store.getActiveCity?.();
    const data = store.state?.liveData?.[city?.id] || {};
    const alerts = evaluateSevereAlerts({ city, data });

    this.container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <h3 style="margin:0">Weather &amp; Smog Alerts (${city?.name || 'Local'})</h3>
        <button type="button" class="glass-pill chip-btn" data-close-modal>Close</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${
          alerts.length
            ? alerts
                .map(
                  (a) => `
                    <div class="glass-card" style="padding:12px 14px">
                      <div style="font-size:11px;text-transform:uppercase;color:#fca5a5;font-weight:700">${a.severity || 'Advisory'}</div>
                      <div style="font-weight:600;margin-top:2px">${a.title}</div>
                      <div style="font-size:12.5px;opacity:.82;margin-top:4px">${a.detail}</div>
                    </div>
                  `
                )
                .join('')
            : '<p style="opacity:.75">No active severe alerts for this location.</p>'
        }
      </div>
    `;
    this.container.querySelector('[data-close-modal]')?.addEventListener('click', () => this.close());
  }

  renderInsightsModal() {
    const city = store.getActiveCity?.();
    const data = store.state?.liveData?.[city?.id] || {};
    const lang = store.state?.preferences?.audio?.voiceLang || 'en-US';
    const { insights } = generateLifestyleInsights({ city, data, lang });

    this.container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <h3 style="margin:0">AI Lifestyle Insights</h3>
        <button type="button" class="glass-pill chip-btn" data-close-modal>Close</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">
        ${insights
          .map(
            (item) => `
              <div class="glass-card" style="padding:12px 14px">
                <div style="font-size:11px;color:#67e8f9;font-weight:700">${item.status}</div>
                <div style="font-weight:600;margin:2px 0 6px">${item.title}</div>
                <div style="font-size:12.5px;opacity:.86">${item.summary}</div>
              </div>
            `
          )
          .join('')}
      </div>
    `;
    this.container.querySelector('[data-close-modal]')?.addEventListener('click', () => this.close());
  }

  renderProfileModal() {
    const profile = store.state?.profile || {};
    const currentAvatar = profile.avatar || DEFAULT_AVATAR_SVG;

    this.container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <h3 style="margin:0">Profile &amp; Greeting</h3>
        <button type="button" class="glass-pill chip-btn" data-close-modal>Close</button>
      </div>
      <form id="profile-modal-form" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;align-items:center;gap:12px">
          <img src="${currentAvatar}" alt="Avatar preview" style="width:52px;height:52px;border-radius:50%;object-fit:cover;border:1px solid rgba(255,255,255,.3)" />
          <label class="glass-pill chip-btn" style="cursor:pointer">
            Upload Photo
            <input id="profile-avatar-file" type="file" accept="image/*" hidden />
          </label>
        </div>
        <label style="font-size:12px;opacity:.8">
          Display Name
          <input id="profile-name-input" type="text" value="${profile.name || 'Sidhu'}" style="width:100%;margin-top:6px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#fff" />
        </label>
        <button type="submit" class="glass-pill chip-btn is-active" style="align-self:flex-end">Save Profile</button>
      </form>
    `;

    this.container.querySelector('[data-close-modal]')?.addEventListener('click', () => this.close());
    let pendingAvatar = profile.avatar || '';

    this.container.querySelector('#profile-avatar-file')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        pendingAvatar = String(reader.result || '');
        const img = this.container.querySelector('img');
        if (img && pendingAvatar) img.src = pendingAvatar;
      };
      reader.readAsDataURL(file);
    });

    this.container.querySelector('#profile-modal-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = this.container.querySelector('#profile-name-input');
      const nextName = (nameInput?.value || 'Sidhu').trim() || 'Sidhu';
      if (typeof store.updateProfile === 'function') {
        store.updateProfile({ name: nextName, avatar: pendingAvatar || profile.avatar });
      } else if (store.state?.profile) {
        store.state.profile.name = nextName;
        if (pendingAvatar) store.state.profile.avatar = pendingAvatar;
      }
      this.close();
      this.onDataChanged?.();
    });
  }
}