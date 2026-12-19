import { store } from '../state.js';
import { searchCities } from '../api/geocoding.js';
import { formatTemp, formatWind } from '../utils/formatters.js';
import { getConditionLabel } from '../utils/weatherCopy.js';
import { generateLifestyleInsights } from '../utils/lifestyleAdvisor.js';
import { generateWeatherCardPNG } from '../engines/exportEngine.js';
import { DEFAULT_AVATAR_SVG } from './topBar.js';

export class ModalsManager {
  constructor({ onCityAdded, onSelectSound } = {}) {
    this.backdrop = document.getElementById('modal-backdrop');
    this.card = document.getElementById('modal-container');
    this.onCityAdded = onCityAdded;
    this.onSelectSound = onSelectSound;
    this.searchDebounce = null;
  }

  init() {
    this.backdrop?.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
  }

  open(type) {
    if (!this.backdrop || !this.card) return;
    this.onSelectSound?.();
    this.backdrop.hidden = false;
    store.setModal(type);

    if (type === 'search' || type === 'addCity') this.renderSearchModal(type);
    else if (type === 'alerts') this.renderAlertsModal();
    else if (type === 'compare') this.renderCompareModal();
    else if (type === 'share') this.renderShareModal();
    else if (type === 'profile') this.renderProfileModal();
  }

  close() {
    if (!this.backdrop) return;
    this.backdrop.hidden = true;
    store.setModal(null);
  }

  renderProfileModal() {
    const profile = store.state.profile || { name: 'Sidhu', avatar: DEFAULT_AVATAR_SVG };
    let draftAvatar =
      profile.avatar && !profile.avatar.includes('assets/avatars/')
        ? profile.avatar
        : DEFAULT_AVATAR_SVG;

    this.card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
        <h3>Edit Profile</h3>
        <button id="modal-close" class="glass-pill chip-btn" type="button">Close</button>
      </div>

      <div style="display:flex;align-items:center;gap:16px;margin-bottom:18px;">
        <img id="profile-preview-img" class="profile-avatar-preview" src="${draftAvatar}" alt="Avatar Preview" />
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <label class="glass-pill chip-btn is-active" style="cursor:pointer;">
            Upload Photo
            <input id="profile-photo-input" type="file" accept="image/*" hidden />
          </label>
          <button id="profile-reset-avatar" class="glass-pill chip-btn" type="button">Reset Icon</button>
        </div>
      </div>

      <label class="modal-field">
        Display Name
        <input id="profile-name-input" class="modal-input" type="text" value="${profile.name}" placeholder="e.g., Sidhu" maxlength="40" />
      </label>

      <div class="modal-actions">
        <button id="profile-open-share" class="glass-pill chip-btn" type="button">Export PNG Card</button>
        <button id="profile-save-btn" class="glass-pill chip-btn is-active" type="button">Save Profile</button>
      </div>
    `;

    const preview = this.card.querySelector('#profile-preview-img');
    const nameInput = this.card.querySelector('#profile-name-input');
    const fileInput = this.card.querySelector('#profile-photo-input');

    fileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          draftAvatar = reader.result;
          if (preview) preview.src = draftAvatar;
        }
      };
      reader.readAsDataURL(file);
    });

    this.card.querySelector('#profile-reset-avatar')?.addEventListener('click', () => {
      draftAvatar = DEFAULT_AVATAR_SVG;
      if (preview) preview.src = draftAvatar;
    });

    this.card.querySelector('#profile-save-btn')?.addEventListener('click', () => {
      const cleanName = (nameInput?.value || '').trim() || 'Sidhu';
      store.updateProfile({ name: cleanName, avatar: draftAvatar });
      this.close();
    });

    this.card.querySelector('#profile-open-share')?.addEventListener('click', () => {
      this.renderShareModal();
    });

    this.card.querySelector('#modal-close')?.addEventListener('click', () => this.close());
  }

  renderSearchModal(mode) {
    const recents = store.state.location.recentSearches || [];
    this.card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h3>${mode === 'addCity' ? 'Add Favorite City' : 'Global City Search'}</h3>
        <button id="modal-close" class="glass-pill chip-btn" type="button">Close</button>
      </div>
      <input id="city-search-input" class="modal-input" type="text" placeholder="Search any city worldwide..." autofocus style="margin-bottom:12px;" />
      ${
        recents.length
          ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
              ${recents.map((r) => `<button class="glass-pill chip-btn recent-pill" data-city='${JSON.stringify(r)}'>${r.name}</button>`).join('')}
            </div>`
          : ''
      }
      <div id="search-results" style="display:flex;flex-direction:column;gap:8px;"></div>
    `;

    this.card.querySelector('#modal-close')?.addEventListener('click', () => this.close());

    const input = this.card.querySelector('#city-search-input');
    const resultsEl = this.card.querySelector('#search-results');

    const pickCity = (cityObj) => {
      store.addCity(cityObj);
      store.setActiveCity(cityObj.id);
      this.onCityAdded?.(cityObj);
      this.close();
    };

    this.card.querySelectorAll('.recent-pill').forEach((btn) => {
      btn.addEventListener('click', () => pickCity(JSON.parse(btn.dataset.city)));
    });

    input?.addEventListener('input', (e) => {
      clearTimeout(this.searchDebounce);
      const q = e.target.value;
      this.searchDebounce = setTimeout(async () => {
        if (q.trim().length < 2) {
          resultsEl.innerHTML = '';
          return;
        }
        resultsEl.innerHTML = `<div style="font-size:13px;color:var(--text-muted);">Searching...</div>`;
        try {
          const hits = await searchCities(q);
          resultsEl.innerHTML = hits.length
            ? hits
                .map(
                  (h, i) => `
                <button class="glass-card hit-btn" data-idx="${i}" style="padding:12px 16px;text-align:left;display:flex;justify-content:space-between;align-items:center;">
                  <span><strong>${h.name}</strong> <span style="color:var(--text-muted);font-size:12px;">${h.country}</span></span>
                  <span style="font-size:11.5px;color:var(--text-secondary);">Select</span>
                </button>`
                )
                .join('')
            : `<div style="font-size:13px;color:var(--text-muted);">No matching cities found.</div>`;

          resultsEl.querySelectorAll('.hit-btn').forEach((btn) => {
            btn.addEventListener('click', () => pickCity(hits[Number(btn.dataset.idx)]));
          });
        } catch {
          resultsEl.innerHTML = `<div style="font-size:13px;color:#f87171;">Search failed. Check connection.</div>`;
        }
      }, 300);
    });
  }

  renderAlertsModal() {
    const city = store.getActiveCity();
    const data = store.state.liveData[city?.id];
    const alerts = data?.alerts || [];
    const insights = generateLifestyleInsights(data);

    this.card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h3>Alerts &amp; Smart Insights — ${city?.name || ''}</h3>
        <button id="modal-close" class="glass-pill chip-btn" type="button">Close</button>
      </div>
      ${
        alerts.length
          ? alerts
              .map(
                (a) => `
            <div style="padding:14px 16px;border-radius:14px;background:rgba(255,91,91,0.16);border:1px solid rgba(255,91,91,0.4);margin-bottom:12px;">
              <strong style="display:block;margin-bottom:4px;">${a.title}</strong>
              <span style="font-size:12.5px;color:var(--text-secondary);">${a.description}</span>
            </div>`
              )
              .join('')
          : `<div style="padding:12px 16px;border-radius:14px;background:rgba(74,222,128,0.12);border:1px solid rgba(74,222,128,0.3);margin-bottom:16px;font-size:13px;">No severe weather warnings active right now.</div>`
      }
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;">
        ${insights
          .map(
            (i) => `
          <div style="padding:12px;border-radius:14px;background:rgba(255,255,255,0.06);border:1px solid var(--glass-border);">
            <div style="font-size:11px;color:var(--text-muted);">${i.title}</div>
            <div style="font-size:15px;font-weight:600;margin:3px 0;">${i.value}</div>
            <div style="font-size:11.5px;color:var(--text-secondary);line-height:1.4;">${i.note}</div>
          </div>`
          )
          .join('')}
      </div>
    `;
    this.card.querySelector('#modal-close')?.addEventListener('click', () => this.close());
  }

  renderCompareModal() {
    const cities = store.state.location.savedCities;
    const units = store.state.preferences.units;
    const a = cities[0];
    const b = cities[1] || cities[0];
    const da = store.state.liveData[a?.id]?.current;
    const db = store.state.liveData[b?.id]?.current;

    const col = (city, c) => `
      <div style="flex:1;padding:18px;border-radius:16px;background:rgba(255,255,255,0.06);border:1px solid var(--glass-border);">
        <div style="font-size:12px;color:var(--text-muted);">${city.country}</div>
        <h4 style="font-size:20px;margin:2px 0 8px;">${city.name}</h4>
        <div style="font-size:38px;font-weight:600;margin-bottom:8px;">${c ? formatTemp(c.temp, units.temp) : '--°'}</div>
        <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.7;">
          <div>${c ? getConditionLabel(c.code) : '--'}</div>
          <div>Wind: ${c ? formatWind(c.windSpeed, units.wind) : '--'}</div>
          <div>Humidity: ${c ? `${c.humidity}%` : '--'}</div>
          <div>UV Index: ${c ? c.uv : '--'}</div>
        </div>
      </div>
    `;

    this.card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h3>Side-by-Side City Comparison</h3>
        <button id="modal-close" class="glass-pill chip-btn" type="button">Close</button>
      </div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;">
        ${col(a, da)}
        ${col(b, db)}
      </div>
    `;
    this.card.querySelector('#modal-close')?.addEventListener('click', () => this.close());
  }

  renderShareModal() {
    const city = store.getActiveCity();
    const data = store.state.liveData[city?.id];
    if (!city || !data?.current) {
      this.card.innerHTML = `<p>Weather data is still loading.</p>`;
      return;
    }

    const pngUrl = generateWeatherCardPNG(city, data, store.state.preferences.units);
    this.card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h3>Export Weather Card as PNG</h3>
        <button id="modal-close" class="glass-pill chip-btn" type="button">Close</button>
      </div>
      <img src="${pngUrl}" alt="Weather Snapshot" style="width:100%;border-radius:16px;border:1px solid var(--glass-border);margin-bottom:14px;" />
      <a href="${pngUrl}" download="atmos-pro-${city.id}.png" class="glass-pill chip-btn is-active" style="display:inline-flex;text-decoration:none;">
        Download PNG Snapshot
      </a>
    `;
    this.card.querySelector('#modal-close')?.addEventListener('click', () => this.close());
  }
}