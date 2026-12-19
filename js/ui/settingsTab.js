import { store } from '../state.js';

export class SettingsTab {
  constructor({ audioEngine, onSelectSound, onShareOpen, onCompareOpen } = {}) {
    this.container = document.getElementById('settings-content');
    this.audioEngine = audioEngine;
    this.onSelectSound = onSelectSound;
    this.onShareOpen = onShareOpen;
    this.onCompareOpen = onCompareOpen;
  }

  applyGlassVars(glass) {
    const root = document.documentElement;
    root.style.setProperty('--glass-blur', `${glass.blurPx}px`);
    root.style.setProperty('--glass-bg', `rgba(255, 255, 255, ${glass.opacity})`);
    root.style.setProperty('--glass-border', `rgba(255, 255, 255, ${glass.borderOpacity})`);
  }

  render(state = store.state) {
    if (!this.container) return;
    const { audio, units, glass, voiceLang } = state.preferences;
    const { profile } = state;
    const musicVol = audio.musicVol ?? 0.35;
    const musicOn = audio.musicOn ?? true;

    this.container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;">
        <!-- Spatial Sound & Audio Mixer -->
        <div class="glass-card" style="padding:22px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;gap:8px;flex-wrap:wrap;">
            <h3 style="font-size:15px;">Sound &amp; Audio Mixer</h3>
            <div style="display:flex;gap:6px;">
              <button id="toggle-music-audio" class="glass-pill chip-btn ${musicOn ? 'is-active' : ''}" type="button">
                ${musicOn ? 'Music ON' : 'Music OFF'}
              </button>
              <button id="toggle-master-audio" class="glass-pill chip-btn ${audio.masterOn ? 'is-active' : ''}" type="button">
                ${audio.masterOn ? 'Master ON' : 'Master OFF'}
              </button>
            </div>
          </div>

          <label style="display:block;font-size:12px;color:var(--text-secondary);margin-bottom:12px;">
            Ambient Music (Lo-Fi Pads): <strong>${Math.round(musicVol * 100)}%</strong>
            <input id="slider-music" type="range" min="0" max="100" value="${Math.round(musicVol * 100)}" style="width:100%;margin-top:6px;accent-color:#fff;" />
          </label>

          <label style="display:block;font-size:12px;color:var(--text-secondary);margin-bottom:12px;">
            Weather Ambience (Soft Wind / Rain): <strong>${Math.round(audio.ambienceVol * 100)}%</strong>
            <input id="slider-ambience" type="range" min="0" max="100" value="${Math.round(audio.ambienceVol * 100)}" style="width:100%;margin-top:6px;accent-color:#fff;" />
          </label>

          <label style="display:block;font-size:12px;color:var(--text-secondary);margin-bottom:12px;">
            Soft UI Chimes: <strong>${Math.round(audio.uiVol * 100)}%</strong>
            <input id="slider-ui-vol" type="range" min="0" max="100" value="${Math.round(audio.uiVol * 100)}" style="width:100%;margin-top:6px;accent-color:#fff;" />
          </label>

          <label style="display:block;font-size:12px;color:var(--text-secondary);margin-bottom:14px;">
            Voice Briefing Volume: <strong>${Math.round(audio.voiceVol * 100)}%</strong>
            <input id="slider-voice-vol" type="range" min="0" max="100" value="${Math.round(audio.voiceVol * 100)}" style="width:100%;margin-top:6px;accent-color:#fff;" />
          </label>

          <label style="display:block;font-size:12px;color:var(--text-secondary);">
            Voice Briefing Language
            <select id="select-voice-lang" style="width:100%;margin-top:6px;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,0.1);border:1px solid var(--glass-border);color:#fff;">
              <option value="en-US" ${voiceLang === 'en-US' ? 'selected' : ''}>English (Neural)</option>
              <option value="ur-PK" ${voiceLang === 'ur-PK' ? 'selected' : ''}>Urdu (PK)</option>
              <option value="hi-IN" ${voiceLang === 'hi-IN' ? 'selected' : ''}>Hindi (IN)</option>
            </select>
          </label>
        </div>

        <!-- Units & Glass Customizer -->
        <div class="glass-card" style="padding:22px;">
          <h3 style="font-size:15px;margin-bottom:16px;">Units &amp; Glass Surface</h3>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
            <button class="glass-pill chip-btn ${units.temp === 'C' ? 'is-active' : ''}" data-unit-temp="C">\u00B0C</button>
            <button class="glass-pill chip-btn ${units.temp === 'F' ? 'is-active' : ''}" data-unit-temp="F">\u00B0F</button>
            <button class="glass-pill chip-btn ${units.wind === 'kmh' ? 'is-active' : ''}" data-unit-wind="kmh">km/h</button>
            <button class="glass-pill chip-btn ${units.wind === 'mph' ? 'is-active' : ''}" data-unit-wind="mph">mph</button>
            <button class="glass-pill chip-btn ${units.pressure === 'hPa' ? 'is-active' : ''}" data-unit-pressure="hPa">hPa</button>
            <button class="glass-pill chip-btn ${units.pressure === 'inHg' ? 'is-active' : ''}" data-unit-pressure="inHg">inHg</button>
          </div>

          <label style="display:block;font-size:12px;color:var(--text-secondary);margin-bottom:12px;">
            Glass Blur Intensity: <strong>${glass.blurPx}px</strong>
            <input id="slider-blur" type="range" min="4" max="36" value="${glass.blurPx}" style="width:100%;margin-top:6px;accent-color:#fff;" />
          </label>

          <label style="display:block;font-size:12px;color:var(--text-secondary);">
            Card Opacity: <strong>${Math.round(glass.opacity * 100)}%</strong>
            <input id="slider-opacity" type="range" min="2" max="28" value="${Math.round(glass.opacity * 100)}" style="width:100%;margin-top:6px;accent-color:#fff;" />
          </label>
        </div>

        <!-- Profile & Quick Tools -->
        <div class="glass-card" style="padding:22px;">
          <h3 style="font-size:15px;margin-bottom:14px;">Profile &amp; Actions</h3>
          <label style="display:block;font-size:12px;color:var(--text-secondary);margin-bottom:12px;">
            Display Name
            <input id="input-user-name" type="text" value="${profile.name}"
              style="width:100%;margin-top:6px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid var(--glass-border);color:#fff;" />
          </label>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;">
            <button id="btn-open-share" class="glass-pill chip-btn is-active" type="button">Export PNG Card</button>
            <button id="btn-open-compare" class="glass-pill chip-btn" type="button">Compare Cities</button>
          </div>

          <div style="margin-top:16px;font-size:11.5px;color:var(--text-muted);line-height:1.6;">
            Shortcuts: <strong>S</strong> Search · <strong>M</strong> Map · <strong>V</strong> Voice · <strong>F</strong> Fullscreen · <strong>← / →</strong> Days
          </div>
        </div>
      </div>
    `;

    this.container.querySelector('#toggle-music-audio')?.addEventListener('click', () => {
      this.audioEngine.unlock();
      const currentAudio = store.state.preferences.audio;
      const nextMusicOn = !(currentAudio.musicOn ?? true);
      const nextAudio = { ...currentAudio, musicOn: nextMusicOn };
      store.updatePreferences({ audio: nextAudio });
      this.audioEngine.setMixer(nextAudio);
      this.onSelectSound?.();
    });

    this.container.querySelector('#toggle-master-audio')?.addEventListener('click', () => {
      this.audioEngine.unlock();
      const currentAudio = store.state.preferences.audio;
      const nextAudio = { ...currentAudio, masterOn: !currentAudio.masterOn };
      store.updatePreferences({ audio: nextAudio });
      this.audioEngine.setMixer(nextAudio);
      this.onSelectSound?.();
    });

    const bindVol = (id, key) => {
      this.container.querySelector(id)?.addEventListener('input', (e) => {
        const val = Number(e.target.value) / 100;
        const nextAudio = { ...store.state.preferences.audio, [key]: val };
        store.updatePreferences({ audio: nextAudio });
        this.audioEngine.setMixer(nextAudio);
      });
    };
    bindVol('#slider-music', 'musicVol');
    bindVol('#slider-ambience', 'ambienceVol');
    bindVol('#slider-ui-vol', 'uiVol');
    bindVol('#slider-voice-vol', 'voiceVol');

    this.container.querySelector('#select-voice-lang')?.addEventListener('change', (e) => {
      store.updatePreferences({ voiceLang: e.target.value });
    });

    const bindUnit = (attr, key) => {
      this.container.querySelectorAll(`[${attr}]`).forEach((btn) => {
        btn.addEventListener('click', () => {
          this.onSelectSound?.();
          store.updatePreferences({
            units: { ...store.state.preferences.units, [key]: btn.getAttribute(attr) }
          });
        });
      });
    };
    bindUnit('data-unit-temp', 'temp');
    bindUnit('data-unit-wind', 'wind');
    bindUnit('data-unit-pressure', 'pressure');

    this.container.querySelector('#slider-blur')?.addEventListener('input', (e) => {
      const nextGlass = { ...store.state.preferences.glass, blurPx: Number(e.target.value) };
      this.applyGlassVars(nextGlass);
      store.updatePreferences({ glass: nextGlass });
    });

    this.container.querySelector('#slider-opacity')?.addEventListener('input', (e) => {
      const nextGlass = { ...store.state.preferences.glass, opacity: Number(e.target.value) / 100 };
      this.applyGlassVars(nextGlass);
      store.updatePreferences({ glass: nextGlass });
    });

    this.container.querySelector('#input-user-name')?.addEventListener('change', (e) => {
      const val = e.target.value.trim() || 'Sidhu';
      store.updateProfile({ name: val });
      const sidebarName = document.getElementById('sidebar-user-name');
      if (sidebarName) sidebarName.textContent = val;
    });

    this.container.querySelector('#btn-open-share')?.addEventListener('click', () => this.onShareOpen?.());
    this.container.querySelector('#btn-open-compare')?.addEventListener('click', () => this.onCompareOpen?.());
  }
}