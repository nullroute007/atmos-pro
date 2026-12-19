import { store } from './state.js';
import { AudioEngine } from './engines/audioEngine.js';
import { BackgroundEngine } from './engines/backgroundEngine.js';

class AtmosCore {
  constructor() {
    this.audio = new AudioEngine();
    this.background = new BackgroundEngine({ intervalMs: 10000 });
    this.deferredInstall = null;
    this.dismissedAlert = '';
    this.radarMap = null;
    this.radarLayer = null;
    this.radarFrames = [];
    this.radarFrameIdx = 0;
    this.radarTimer = null;
    this.activeLayer = 'radar';
    this.pendingAvatar = '';
    this.toastTimer = null;
    this.particlesReady = false;
  }

  runWhenIdle(fn) {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(fn, { timeout: 1500 });
    else setTimeout(fn, 120);
  }

  initDeferredParticles() {
    if (this.particlesReady) return;
    this.particlesReady = true;
    const canvas = document.getElementById('weather-particles-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize, { passive: true });
    const drops = Array.from({ length: 28 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      len: 8 + Math.random() * 14,
      speed: 5 + Math.random() * 6
    }));
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(207, 250, 254, 0.22)';
      ctx.lineWidth = 1;
      for (const d of drops) {
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 1.5, d.y + d.len); ctx.stroke();
        d.y += d.speed; d.x -= 1.5;
        if (d.y > canvas.height) { d.y = -d.len; d.x = Math.random() * canvas.width; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  getActiveTheme() {
    const city = store.getActiveCity();
    const code = store.state.liveData[city?.id]?.current?.weatherCode ?? 95;
    return this.background.themeFromCode(code);
  }

  toast(msg) {
    let el = document.getElementById('atmos-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'atmos-toast';
      el.className = 'glass-pill';
      Object.assign(el.style, {
        position: 'fixed', top: '20px', left: '50%', transform: 'translate(-50%,-8px)',
        zIndex: '10000', padding: '8px 16px', fontSize: '12.5px', opacity: '0',
        pointerEvents: 'none', transition: 'opacity .25s ease, transform .25s ease'
      });
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translate(-50%,0)'; });
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translate(-50%,-8px)'; }, 2600);
  }

  toggleMusic() {
    const audio = store.state.preferences.audio;
    const next = !(audio.masterOn && audio.musicOn);
    store.updateAudioPrefs({ masterOn: true, musicOn: next });
    this.audio.setMusicEnabled(next);
    this.toast(next ? 'Soulful Violin & Strings ON' : 'Violin & Strings OFF');
    this.renderTopBar();
  }

  speakBriefing() {
    const city = store.getActiveCity();
    const d = store.state.liveData[city?.id] || {};
    const cur = d.current || {};
    const text = `${city?.name || 'Local'} weather: ${Math.round(cur.temperature ?? 20)} degrees, ${cur.condition || 'clear'}, air quality ${d.aqi?.usAqi ?? 0}.`;
    try {
      window.speechSynthesis?.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = store.state.preferences.audio.voiceLang || 'en-US';
      window.speechSynthesis?.speak(u);
      this.toast('Playing voice briefing');
    } catch {}
  }

  async shareCard(cityId) {
    const city = store.state.cities.find((c) => c.id === cityId) || store.getActiveCity();
    const d = store.state.liveData[city?.id] || {};
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, '#0c2330'); grad.addColorStop(1, '#050c11');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 1080, 1350);
    ctx.fillStyle = '#67e8f9'; ctx.font = '700 32px sans-serif'; ctx.fillText('ATMOS PRO SNAPSHOT', 76, 120);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 84px Georgia, serif'; ctx.fillText(city?.name || 'Chunian', 76, 260);
    ctx.font = '700 180px monospace'; ctx.fillText(`${Math.round(d.current?.temperature ?? 20)}\u00B0`, 76, 520);
    ctx.font = '500 42px sans-serif'; ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`${d.current?.condition || 'Live Telemetry'}  •  AQI ${d.aqi?.usAqi ?? 0}`, 76, 630);
    const link = document.createElement('a');
    link.download = `atmos-${(city?.name || 'city').toLowerCase()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    this.toast('PNG snapshot downloaded');
  }

  async detectGps() {
    if (!navigator.geolocation) { this.toast('GPS unsupported'); return; }
    this.toast('Detecting GPS location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let name = 'Current Location', country = 'GPS', timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        try {
          const r = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&count=1`);
          const h = (await r.json())?.results?.[0];
          if (h) { name = h.name || name; country = h.country_code || h.country || country; timezone = h.timezone || timezone; }
        } catch {}
        store.upsertCityToFront({ id: 'gps-current', name, country, lat: latitude, lon: longitude, timezone });
        await store.refreshAllWeather().catch(() => {});
        this.renderAll();
        this.toast(`Pinned: ${name}`);
      },
      () => this.toast('GPS permission denied'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  openModal(type) {
    const backdrop = document.getElementById('modal-backdrop');
    const container = document.getElementById('modal-container');
    if (!backdrop || !container) return;

    if (type === 'alerts') {
      const city = store.getActiveCity();
      const aqi = store.state.liveData[city?.id]?.aqi?.usAqi ?? 0;
      container.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <h3 style="margin:0">Alerts — ${city?.name || 'Local'}</h3>
          <button type="button" class="glass-pill chip-btn" data-close-modal>Close</button>
        </div>
        <div class="glass-card" style="padding:14px">
          <div style="color:#fca5a5;font-size:11px;font-weight:700">${aqi >= 150 ? 'SEVERE SMOG' : 'ADVISORY'}</div>
          <div style="font-weight:700;margin-top:4px">US AQI ${aqi}</div>
          <div style="font-size:13px;opacity:.85;margin-top:4px">${aqi >= 150 ? 'Wear an N95 mask outdoors and limit prolonged exertion.' : 'Conditions within normal advisory range.'}</div>
        </div>`;
    } else if (type === 'profile') {
      const p = store.state.profile;
      this.pendingAvatar = p.avatar || '';
      container.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <h3 style="margin:0">Edit Profile</h3>
          <button type="button" class="glass-pill chip-btn" data-close-modal>Close</button>
        </div>
        <form id="profile-form" style="display:flex;flex-direction:column;gap:12px">
          <label class="glass-pill chip-btn" style="align-self:flex-start;cursor:pointer">
            Upload Avatar Photo <input id="avatar-file" type="file" accept="image/*" hidden />
          </label>
          <input id="profile-name" type="text" value="${p.name || 'Sidhu'}" style="padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);color:#fff" />
          <button type="submit" class="glass-pill chip-btn is-active" style="align-self:flex-end">Save</button>
        </form>`;
      container.querySelector('#avatar-file')?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => { this.pendingAvatar = String(rd.result || ''); };
        rd.readAsDataURL(f);
      });
      container.querySelector('#profile-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (container.querySelector('#profile-name')?.value || 'Sidhu').trim() || 'Sidhu';
        store.updateProfile({ name, avatar: this.pendingAvatar || p.avatar });
        backdrop.hidden = true;
        this.renderAll();
      });
    } else {
      const presets = [
        { id: 'chunian', name: 'Chunian', country: 'PK', lat: 30.96, lon: 73.98, timezone: 'Asia/Karachi' },
        { id: 'lahore', name: 'Lahore', country: 'PK', lat: 31.5204, lon: 74.3587, timezone: 'Asia/Karachi' },
        { id: 'karachi', name: 'Karachi', country: 'PK', lat: 24.8607, lon: 67.0011, timezone: 'Asia/Karachi' },
        { id: 'islamabad', name: 'Islamabad', country: 'PK', lat: 33.6844, lon: 73.0479, timezone: 'Asia/Karachi' },
        { id: 'berlin', name: 'Berlin', country: 'DE', lat: 52.52, lon: 13.405, timezone: 'Europe/Berlin' }
      ];
      container.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <h3 style="margin:0">${type === 'addCity' ? 'Add Favorite City' : 'Global City Search'}</h3>
          <button type="button" class="glass-pill chip-btn" data-close-modal>Close</button>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:12px">
          <input id="city-search-input" type="text" placeholder="Search any city..." style="flex:1;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);color:#fff" />
          <button type="button" class="glass-pill chip-btn is-active" id="modal-gps-action">📍 GPS</button>
        </div>
        <div id="city-search-list" style="display:flex;flex-direction:column;gap:8px">
          ${presets.map((c) => `<button type="button" class="glass-card pick-city-btn" data-city='${JSON.stringify(c)}' style="display:flex;justify-content:space-between;padding:12px 14px;color:#fff;cursor:pointer"><strong>${c.name}</strong><span>${c.country}</span></button>`).join('')}
        </div>`;
      container.querySelector('#modal-gps-action')?.addEventListener('click', () => { backdrop.hidden = true; this.detectGps(); });
      const bindPicks = () => container.querySelectorAll('.pick-city-btn').forEach((btn) => {
        btn.onclick = async () => {
          const city = JSON.parse(btn.dataset.city);
          store.upsertCityToFront(city);
          backdrop.hidden = true;
          await store.refreshAllWeather().catch(() => {});
          this.renderAll();
        };
      });
      bindPicks();
      let timer = null;
      container.querySelector('#city-search-input')?.addEventListener('input', (e) => {
        clearTimeout(timer);
        const q = e.target.value.trim();
        if (q.length < 2) return;
        timer = setTimeout(async () => {
          try {
            const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6`);
            const hits = (await res.json())?.results || [];
            const list = container.querySelector('#city-search-list');
            if (!hits.length || !list) return;
            list.innerHTML = hits.map((h) => {
              const p = { id: `geo-${h.id || `${h.latitude}-${h.longitude}`}`, name: h.name, country: h.country_code || '', lat: h.latitude, lon: h.longitude, timezone: h.timezone || 'UTC' };
              return `<button type="button" class="glass-card pick-city-btn" data-city='${JSON.stringify(p)}' style="display:flex;justify-content:space-between;padding:12px 14px;color:#fff;cursor:pointer"><strong>${p.name}</strong><span>${h.admin1 || p.country}</span></button>`;
            }).join('');
            bindPicks();
          } catch {}
        }, 260);
      });
    }
    container.querySelector('[data-close-modal]')?.addEventListener('click', () => { backdrop.hidden = true; });
    backdrop.hidden = false;
  }

  openDrawer() {
    const backdrop = document.getElementById('locations-drawer-backdrop');
    const list = document.getElementById('locations-drawer-list');
    if (!backdrop || !list) return;
    list.innerHTML = store.state.cities.map((c) => {
      const d = store.state.liveData[c.id]?.current;
      return `<div class="glass-card city-tile" data-select-city="${c.id}"><div><div class="city-tile-name">${c.name}</div><div class="city-tile-sub">${c.country}</div></div><div class="city-tile-right"><span class="city-tile-temp">${d ? `${Math.round(d.temperature)}\u00B0` : '--'}</span><button type="button" class="remove-city-btn" data-remove-city="${c.id}">×</button></div></div>`;
    }).join('');
    backdrop.hidden = false;
  }

  switchTab(tab) {
    document.querySelectorAll('.nav-btn[data-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('is-active', p.id === `tab-${tab}`));
    if (tab === 'radar') this.runWhenIdle(() => this.initRadar());
    if (tab === 'aqi') this.renderAqiTab();
    if (tab === 'extended') this.renderExtendedTab();
    if (tab === 'settings') this.renderSettingsTab();
  }

  async initRadar() {
    const city = store.getActiveCity() || { lat: 30.96, lon: 73.98 };
    if (window.L && !this.radarMap) {
      this.radarMap = window.L.map('radar-map').setView([city.lat, city.lon], 6);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(this.radarMap);
    }
    this.radarMap?.setView([city.lat, city.lon], 6);
    try {
      const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
      const json = await res.json();
      this.radarFrames = json?.radar?.past || [];
      this.applyRadarFrame();
    } catch {}
  }

  applyRadarFrame() {
    if (!this.radarMap || !window.L || !this.radarFrames.length) return;
    const frame = this.radarFrames[this.radarFrameIdx % this.radarFrames.length];
    if (this.radarLayer) this.radarMap.removeLayer(this.radarLayer);
    this.radarLayer = window.L.tileLayer(`https://tilecache.rainviewer.com${frame.path}/256/{z}/{x}/{y}/2/1_1.png`, { opacity: 0.65 }).addTo(this.radarMap);
  }

  renderAqiTab() {
    const city = store.getActiveCity();
    const aqi = store.state.liveData[city?.id]?.aqi || { usAqi: 0, pm25: 0, pm10: 0, ozone: 0, uvIndex: 0 };
    const el = document.getElementById('aqi-grid');
    if (!el) return;
    el.innerHTML = [
      ['US AQI', aqi.usAqi], ['PM2.5', `${aqi.pm25} µg/m³`], ['PM10', `${aqi.pm10} µg/m³`],
      ['Ozone', `${aqi.ozone} µg/m³`], ['UV Index', aqi.uvIndex], ['Pollen', 'Low (Global Fallback)']
    ].map(([k, v]) => `<div class="glass-card"><div class="city-tile-sub">${k}</div><div class="featured-temp" style="margin-top:8px">${v}</div></div>`).join('');
  }

  renderExtendedTab() {
    const city = store.getActiveCity();
    const daily = store.state.liveData[city?.id]?.daily || [];
    const el = document.getElementById('extended-content');
    if (!el) return;
    el.innerHTML = `<div class="glass-card">${daily.map((d) => `<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.1)"><strong>${d.day}</strong><span>Rain ${d.precipProb}%</span><span style="font-family:var(--font-mono)">${Math.round(d.tempMax)}\u00B0 / ${Math.round(d.tempMin)}\u00B0</span></div>`).join('')}</div><div class="glass-card"><h3>Astronomy</h3><p>Sunrise: ${daily[0]?.sunrise || '--'}</p><p>Sunset: ${daily[0]?.sunset || '--'}</p></div>`;
  }

  renderSettingsTab() {
    const el = document.getElementById('settings-content');
    if (!el) return;
    const units = store.state.preferences.units || 'C';
    const paused = this.background.paused;
    el.innerHTML = `
      <div class="glass-card">
        <h3>Temperature Units</h3>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button type="button" class="glass-pill chip-btn ${units === 'C' ? 'is-active' : ''}" data-unit="C">Celsius (\u00B0C)</button>
          <button type="button" class="glass-pill chip-btn ${units === 'F' ? 'is-active' : ''}" data-unit="F">Fahrenheit (\u00B0F)</button>
        </div>
      </div>
      <div class="glass-card">
        <h3>Backdrop Rotation (10s / WebP)</h3>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button type="button" class="glass-pill chip-btn ${!paused ? 'is-active' : ''}" data-bg-rot="play">Auto 10s</button>
          <button type="button" class="glass-pill chip-btn ${paused ? 'is-active' : ''}" data-bg-rot="pause">Pause</button>
        </div>
      </div>
      <div class="glass-card">
        <h3>Voice Briefing Language</h3>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button type="button" class="glass-pill chip-btn" data-lang="en-US">English</button>
          <button type="button" class="glass-pill chip-btn" data-lang="ur-PK">Urdu</button>
        </div>
      </div>`;
  }

  renderTopBar() {
    const city = store.getActiveCity();
    const aqi = store.state.liveData[city?.id]?.aqi?.usAqi ?? 0;
    const badge = document.getElementById('alerts-badge');
    if (badge) { badge.hidden = aqi < 101; badge.textContent = '1'; }
    const banner = document.getElementById('severe-alert-banner');
    const text = document.getElementById('severe-alert-text');
    if (banner && text) {
      const msg = aqi >= 150 ? `Unhealthy Air Quality (US AQI ${aqi}) in ${city?.name}.` : '';
      if (msg && msg !== this.dismissedAlert) { text.textContent = msg; banner.hidden = false; }
      else banner.hidden = true;
    }
    const p = store.state.profile;
    const hour = new Date().getHours();
    const greet = `${hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening'}, ${p.name || 'Sidhu'}`;
    const mg = document.getElementById('mobile-brand-greeting');
    const hg = document.getElementById('hero-greeting');
    if (mg) mg.textContent = greet;
    if (hg) hg.textContent = greet;
    const avatarBtn = document.getElementById('top-avatar-btn');
    if (avatarBtn && p.avatar && (p.avatar.startsWith('data:image/') || /^https?:\/\//.test(p.avatar))) {
      avatarBtn.innerHTML = `<img src="${p.avatar}" alt="Avatar" />`;
    }
    const audio = store.state.preferences.audio;
    document.getElementById('btn-music')?.classList.toggle('is-active', Boolean(audio.masterOn && audio.musicOn));
  }

  renderHeroAndWave() {
    const city = store.getActiveCity();
    const d = store.state.liveData[city?.id] || {};
    const cur = d.current || { temperature: 20, humidity: 60, windSpeed: 12, weatherCode: 95, condition: 'Thunderstorm', headline: 'Storm with Heavy Rain', precipProb: 40, tempMax: 24, tempMin: 15 };
    const unit = store.state.preferences.units || 'C';
    this.background.applyBackdrop(this.background.themeFromCode(cur.weatherCode), 0);

    const headline = document.getElementById('hero-headline');
    const summary = document.getElementById('hero-summary');
    const briefing = document.getElementById('ai-briefing-text');
    if (headline) headline.textContent = cur.headline || cur.condition || 'Live Weather';
    const cityEl = document.getElementById('hero-city-label');
    const tempEl = document.getElementById('hero-temp-readout');
    if (cityEl) cityEl.textContent = city?.name || 'Chunian';
    if (tempEl) tempEl.textContent = `${Math.round(cur.temperature ?? 20)}?${unit}`;
    if (summary) summary.textContent = `${cur.condition} in ${city?.name || 'Chunian'}. High ${Math.round(cur.tempMax ?? cur.temperature)}\u00B0${unit}, low ${Math.round(cur.tempMin ?? cur.temperature)}\u00B0${unit}. Wind ${Math.round(cur.windSpeed)} ${unit === 'F' ? 'mph' : 'km/h'}. Rain chance ${cur.precipProb ?? 0}%.`;
    if (briefing) briefing.textContent = d.aqi?.usAqi >= 150 ? `AQI ${d.aqi.usAqi} detected — wear a mask outdoors and keep hydration steady.` : `Telemetry nominal for ${city?.name || 'Chunian'} • Humidity ${Math.round(cur.humidity)}%.`;

    const track = document.getElementById('hourly-timeline-track');
    const hourly = d.hourly?.length ? d.hourly.slice(0, 12) : Array.from({ length: 8 }, (_, i) => ({ label: `${(i * 3) % 24}:00`, temp: cur.temperature + (i % 2 ? 1 : -1), precipProb: cur.precipProb || 20 }));
    if (track) track.innerHTML = hourly.map((h) => `<div class="hourly-pill"><span class="hourly-pill-time">${h.label}</span><span class="hourly-pill-temp">${Math.round(h.temp)}\u00B0</span><div class="hourly-pop-bar"><div class="hourly-pop-fill" style="width:${Math.min(100, h.precipProb || 0)}%"></div></div><span class="hourly-pop-label">${h.precipProb || 0}%</span></div>`).join('');

    const days = d.daily?.length ? d.daily.slice(0, 6) : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => ({ day, tempMax: cur.temperature + (i % 3) - 1, precipProb: 20 }));
    const tempsRow = document.getElementById('wave-temps-row');
    const daysRow = document.getElementById('wave-days-row');
    if (tempsRow) tempsRow.innerHTML = days.map((x) => `<span>${Math.round(x.tempMax)}\u00B0</span>`).join('');
    if (daysRow) daysRow.innerHTML = days.map((x) => `<span>${x.day}</span>`).join('');

    const vals = days.map((x) => Number(x.tempMax ?? 20));
    const minV = Math.min(...vals), maxV = Math.max(...vals), span = Math.max(1, maxV - minV);
    const pts = vals.map((v, i) => [40 + (i * 680) / Math.max(1, vals.length - 1), 118 - ((v - minV) / span) * 82]);
    const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const areaD = `${lineD} L ${pts[pts.length - 1][0].toFixed(1)} 150 L ${pts[0][0].toFixed(1)} 150 Z`;
    document.getElementById('wave-line-path')?.setAttribute('d', lineD);
    document.getElementById('wave-area-path')?.setAttribute('d', areaD);
    const focus = pts[Math.min(2, pts.length - 1)];
    const beam = document.getElementById('wave-vertical-beam');
    beam?.setAttribute('x1', focus[0]); beam?.setAttribute('x2', focus[0]);
    document.getElementById('wave-node-halo')?.setAttribute('cx', focus[0]);
    document.getElementById('wave-node-halo')?.setAttribute('cy', focus[1]);
    document.getElementById('wave-node-core')?.setAttribute('cx', focus[0]);
    document.getElementById('wave-node-core')?.setAttribute('cy', focus[1]);
  }

  renderCities() {
    const active = store.getActiveCity();
    const featured = document.getElementById('featured-city-card');
    const list = document.getElementById('saved-cities-list');
    if (featured && active) {
      const d = store.state.liveData[active.id] || {};
      const cur = d.current || { temperature: 20, condition: 'Live', humidity: 60, windSpeed: 10, tempMax: 24, tempMin: 15 };
      featured.innerHTML = `<div class="featured-top"><div><div class="city-name">${active.name}</div><div class="city-sub">${active.country} • AQI ${d.aqi?.usAqi ?? 0}</div></div><div class="featured-temp">${Math.round(cur.temperature)}\u00B0</div></div><div class="featured-bottom"><div class="condition-row"><span>${cur.condition}</span></div><div class="metrics-col">H:${Math.round(cur.tempMax ?? cur.temperature)}\u00B0 L:${Math.round(cur.tempMin ?? cur.temperature)}\u00B0</div></div>`;
    }
    if (list) {
      const others = store.state.cities.filter((c) => c.id !== active?.id);
      list.innerHTML = others.map((c) => {
        const d = store.state.liveData[c.id] || {};
        return `<div class="glass-card city-tile" data-select-city="${c.id}"><div class="city-tile-left"><div><div class="city-tile-name">${c.name}</div><div class="city-tile-sub">${c.country} • AQI ${d.aqi?.usAqi ?? 0}</div></div></div><div class="city-tile-right"><span class="city-tile-temp">${d.current ? `${Math.round(d.current.temperature)}\u00B0` : '--'}</span><button type="button" class="remove-city-btn" data-remove-city="${c.id}">×</button></div></div>`;
      }).join('');
    }
  }

  renderAll() {
    this.renderTopBar();
    this.renderHeroAndWave();
    this.renderCities();
  }

  bindEvents() {
    const pop = document.getElementById('mobile-tools-popover');
    if (pop && !pop.dataset.ready) {
      ['btn-add-city', 'btn-alerts', 'btn-music', 'btn-voice', 'btn-next-bg', 'btn-share-card', 'btn-install-app'].forEach((id) => {
        const src = document.getElementById(id);
        if (!src) return;
        const clone = src.cloneNode(true);
        clone.removeAttribute('id');
        clone.dataset.proxyFor = id;
        clone.addEventListener('click', (e) => { e.stopPropagation(); document.getElementById(id)?.click(); pop.hidden = true; });
        pop.appendChild(clone);
      });
      pop.dataset.ready = '1';
    }

    document.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('.nav-btn[data-tab]');
      if (tabBtn) { this.audio.playClick(); this.switchTab(tabBtn.dataset.tab); return; }
      const removeBtn = e.target.closest('[data-remove-city]');
      if (removeBtn) { e.stopPropagation(); store.removeCity(removeBtn.dataset.removeCity); this.renderAll(); return; }
      const cityTile = e.target.closest('[data-select-city]');
      if (cityTile) { store.setActiveCity(cityTile.dataset.selectCity); document.getElementById('locations-drawer-backdrop').hidden = true; this.renderAll(); return; }
      const unitBtn = e.target.closest('[data-unit]');
      if (unitBtn) { store.state.preferences.units = unitBtn.dataset.unit; store.persist(); store.refreshAllWeather().then(() => this.renderAll()); return; }
      const rotBtn = e.target.closest('[data-bg-rot]');
      if (rotBtn) {
        const pause = rotBtn.dataset.bgRot === 'pause';
        this.background.setPaused(pause);
        this.toast(pause ? 'Backdrop auto-rotation paused' : 'Backdrop auto-rotation active (10s)');
        this.renderSettingsTab();
        return;
      }
      const langBtn = e.target.closest('[data-lang]');
      if (langBtn) { store.updateAudioPrefs({ voiceLang: langBtn.dataset.lang }); this.toast(`Voice: ${langBtn.dataset.lang}`); return; }
      const layerBtn = e.target.closest('[data-layer]');
      if (layerBtn) { this.activeLayer = layerBtn.dataset.layer; document.querySelectorAll('[data-layer]').forEach((b) => b.classList.toggle('is-active', b === layerBtn)); this.applyRadarFrame(); return; }
      const btn = e.target.closest('button');
      if (!btn) return;
      switch (btn.id) {
        case 'btn-gps-location': this.audio.playClick(); this.detectGps(); break;
        case 'btn-install-app':
          this.audio.playClick();
          if (this.deferredInstall) { this.deferredInstall.prompt(); this.deferredInstall = null; }
          else this.toast('Browser Menu → Install / Add to Home Screen');
          break;
        case 'btn-next-bg': {
          this.audio.playClick();
          const info = this.background.applyBackdrop(this.getActiveTheme(), 1);
          this.toast(`Backdrop: ${info.theme} #${info.index}/${info.total}`);
          break;
        }
        case 'btn-add-city': this.audio.playClick(); this.openModal('addCity'); break;
        case 'btn-search': this.audio.playClick(); this.openModal('search'); break;
        case 'btn-alerts':
        case 'severe-alert-details': this.audio.playClick(); this.openModal('alerts'); break;
        case 'severe-alert-dismiss': this.dismissedAlert = document.getElementById('severe-alert-text')?.textContent || ''; this.renderTopBar(); break;
        case 'btn-music': this.toggleMusic(); break;
        case 'btn-voice': this.audio.playClick(); this.speakBriefing(); break;
        case 'btn-share-card': this.audio.playClick(); this.shareCard(store.getActiveCity()?.id); break;
        case 'top-avatar-btn': this.audio.playClick(); this.openModal('profile'); break;
        case 'btn-more-tools': if (pop) pop.hidden = !pop.hidden; break;
        case 'btn-toggle-drawer':
        case 'drawer-add-btn': this.audio.playClick(); this.openDrawer(); break;
        case 'btn-close-drawer': document.getElementById('locations-drawer-backdrop').hidden = true; break;
        case 'drawer-gps-btn': document.getElementById('locations-drawer-backdrop').hidden = true; this.detectGps(); break;
        case 'radar-play-btn':
          if (this.radarTimer) { clearInterval(this.radarTimer); this.radarTimer = null; btn.textContent = 'Play Loop'; }
          else { this.radarTimer = setInterval(() => { this.radarFrameIdx++; this.applyRadarFrame(); }, 700); btn.textContent = 'Pause'; }
          break;
        case 'fullscreen-btn':
          if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
          else document.exitFullscreen?.().catch(() => {});
          break;
        case 'brand-logo-btn':
        case 'mobile-brand-logo': {
          const shell = document.getElementById('app-shell');
          shell?.classList.remove('is-entered');
          requestAnimationFrame(() => shell?.classList.add('is-entered'));
          break;
        }
      }
    });

    document.getElementById('modal-backdrop')?.addEventListener('click', (e) => { if (e.target.id === 'modal-backdrop') e.currentTarget.hidden = true; });
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.deferredInstall = e; });
  }

  async boot() {
    this.bindEvents();
    this.renderAll();
    this.background.startAutoRotate(() => this.getActiveTheme());
    this.runWhenIdle(() => this.initDeferredParticles());
    requestAnimationFrame(() => document.getElementById('app-shell')?.classList.add('is-entered'));
    await store.refreshAllWeather().catch(() => {});
    this.renderAll();
  }
}

new AtmosCore().boot();
