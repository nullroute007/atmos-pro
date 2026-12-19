import { store } from './state.js';
import { AudioEngine } from './engines/audioEngine.js';
import { VoiceEngine } from './engines/voiceEngine.js';
import { BackgroundEngine } from './engines/backgroundEngine.js';
import { IntroEngine } from './engines/introEngine.js';
import { ParticleEngine } from './engines/particleEngine.js';
import { ExportEngine } from './engines/exportEngine.js';
import { evaluateSevereAlerts } from './utils/lifestyleAdvisor.js';
import { TopBar } from './ui/topBar.js';
import { SidebarNav } from './ui/sidebarNav.js';
import { HeroView } from './ui/heroView.js';
import { WaveGraph } from './ui/waveGraph.js';
import { CityStack } from './ui/cityStack.js';
import { RadarTab } from './ui/radarTab.js';
import { AqiLabTab } from './ui/aqiLabTab.js';
import { ExtendedTab } from './ui/extendedTab.js';
import { SettingsTab } from './ui/settingsTab.js';
import { Modals } from './ui/modals.js';

function safeRun(label, fn) {
  try {
    return fn();
  } catch (err) {
    console.error(`ATMOS PRO [${label}]:`, err);
    return undefined;
  }
}

class AtmosApp {
  constructor() {
    this.deferredInstallPrompt = null;
    this.audio = new AudioEngine();
    this.voice = new VoiceEngine();
    this.background = new BackgroundEngine();
    this.particles = new ParticleEngine('weather-particles-canvas');

    this.topBar = new TopBar({
      onSelectSound: () => safeRun('audio.playClick', () => this.audio.playClick?.()),
      onOpenModal: (type) => safeRun('modals.open', () => this.modals.open?.(type)),
      onVoiceBriefing: () => safeRun('voice', () => this.triggerVoiceBriefing()),
      onNextBackdrop: () => safeRun('bg.next', () => this.background.nextBackdrop?.()),
      onToggleMusic: () => safeRun('music', () => this.toggleMusic()),
      onUseMyLocation: () => safeRun('gps', () => this.detectAndPinCurrentLocation()),
      onInstallApp: () => safeRun('pwa.install', () => this.promptPwaInstall()),
      onShareSnapshot: () => {
        const activeId = store.getActiveCity?.()?.id;
        return safeRun('share.active', () => this.shareCitySnapshot(activeId));
      }
    });

    this.sidebarNav = new SidebarNav({
      onSelectSound: () => safeRun('audio.playClick', () => this.audio.playClick?.()),
      onTabChange: (tab) => safeRun('tabChange', () => this.handleTabChange(tab))
    });

    this.heroView = new HeroView();
    this.waveGraph = new WaveGraph();
    this.cityStack = new CityStack({
      onSelectCity: (id) => this.selectCity(id),
      onRemoveCity: (id) => this.removeCity(id),
      onShareCity: (id) => this.shareCitySnapshot(id),
      onReorderCities: (fromId, toId) => this.reorderCities(fromId, toId),
      onOpenModal: (type) => safeRun('modals.open', () => this.modals.open?.(type)),
      onUseMyLocation: () => safeRun('gps', () => this.detectAndPinCurrentLocation())
    });

    this.radarTab = new RadarTab();
    this.aqiLabTab = new AqiLabTab();
    this.extendedTab = new ExtendedTab();
    this.settingsTab = new SettingsTab({
      onReplayIntro: () => safeRun('intro.replay', () => this.intro.play({ mode: 'replay' })),
      onToggleParticles: (enabled) => safeRun('particles.toggle', () => this.particles.setEnabled(enabled))
    });
    this.modals = new Modals({
      onUseMyLocation: () => safeRun('gps', () => this.detectAndPinCurrentLocation()),
      onDataChanged: () => this.renderAll()
    });

    this.intro = new IntroEngine({
      onUnlockAudio: () => safeRun('audio.unlock', () => this.audio.unlock?.()),
      onThunderCue: () => safeRun('audio.thunder', () => this.audio.playThunder?.()),
      onWaveDraw: ({ durationMs }) => safeRun('wave.draw', () => this.waveGraph.animateDraw?.(durationMs)),
      onComplete: () => safeRun('intro.complete', () => this.onIntroComplete())
    });
  }

  bindFullscreen() {
    const fsBtn = document.getElementById('fullscreen-btn');
    fsBtn?.addEventListener('click', () => {
      safeRun('audio.playClick', () => this.audio.playClick?.());
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
  }

  bindPwaInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      this.topBar.setInstallAvailable(true);
    });

    window.addEventListener('appinstalled', () => {
      this.deferredInstallPrompt = null;
      this.topBar.setInstallAvailable(false);
      this.topBar.showToast('ATMOS PRO installed');
    });
  }

  async promptPwaInstall() {
    if (!this.deferredInstallPrompt) return;
    this.deferredInstallPrompt.prompt();
    await this.deferredInstallPrompt.userChoice.catch(() => null);
    this.deferredInstallPrompt = null;
    this.topBar.setInstallAvailable(false);
  }

  async detectAndPinCurrentLocation() {
    if (!navigator.geolocation) {
      this.topBar.showToast('Geolocation not supported on this device');
      return;
    }

    this.topBar.setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let name = 'Current Location';
        let country = 'GPS';
        let timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

        try {
          const res = await fetch(
            `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&count=1`
          );
          if (res.ok) {
            const json = await res.json();
            const hit = json?.results?.[0];
            if (hit) {
              name = hit.name || name;
              country = hit.country_code || hit.country || country;
              timezone = hit.timezone || timezone;
            }
          }
        } catch {
          // Keep fallback GPS label
        }

        const gpsCity = {
          id: 'gps-current',
          name,
          country,
          lat: latitude,
          lon: longitude,
          timezone
        };

        store.upsertCityToFront?.(gpsCity) ?? store.setActiveCity?.(gpsCity.id);
        this.topBar.setGpsLoading(false);
        this.topBar.showToast(`Pinned: ${name}`);
        if (typeof store.refreshAllWeather === 'function') {
          await store.refreshAllWeather().catch(() => {});
        }
        this.renderAll();
      },
      () => {
        this.topBar.setGpsLoading(false);
        this.topBar.showToast('Location permission denied — using saved cities');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async shareCitySnapshot(cityId) {
    const cities = store.state?.cities || [];
    const city = cities.find((c) => c.id === cityId) || store.getActiveCity?.();
    const data = store.state?.liveData?.[city?.id] || {};
    const status = await ExportEngine.shareOrDownloadSnapshot({
      city,
      current: data.current,
      aqi: data.aqi,
      unit: store.state?.preferences?.units || 'C'
    });
    this.topBar.showToast(status === 'shared' ? 'Snapshot shared' : 'Snapshot PNG downloaded');
  }

  selectCity(cityId) {
    store.setActiveCity?.(cityId);
    this.renderAll();
  }

  removeCity(cityId) {
    store.removeCity?.(cityId);
    this.renderAll();
  }

  reorderCities(fromId, toId) {
    store.reorderCities?.(fromId, toId);
    this.renderAll();
  }

  toggleMusic() {
    const audio = store.state?.preferences?.audio || {};
    const next = !(audio.masterOn && (audio.musicOn ?? true));
    store.updateAudioPrefs?.({ masterOn: true, musicOn: next });
    this.audio.setMusicEnabled?.(next);
    this.topBar.render(store.state);
  }

  triggerVoiceBriefing() {
    const city = store.getActiveCity?.();
    const data = store.state?.liveData?.[city?.id];
    const lang = store.state?.preferences?.audio?.voiceLang || 'en-US';
    this.voice.speakBriefing?.({ city, data, lang });
  }

  handleTabChange(tab) {
    if (tab === 'radar') this.radarTab.mountOrRefresh?.();
  }

  onIntroComplete() {
    this.renderAll();
  }

  renderAll() {
    const state = store.state || {};
    const city = store.getActiveCity?.();
    const data = state.liveData?.[city?.id] || {};
    const alerts = safeRun('alerts', () => evaluateSevereAlerts({ city, data })) || [];

    safeRun('background', () => this.background.applyWeatherTheme?.(data.current?.weatherCode ?? 95));
    safeRun('particles', () =>
      this.particles.updateWeather({
        code: data.current?.weatherCode ?? 0,
        isDay: data.current?.isDay ?? true,
        humidity: data.current?.humidity ?? 60,
        temp: data.current?.temperature ?? 20,
        unit: state.preferences?.units || 'C'
      })
    );

    safeRun('topBar.render', () => this.topBar.render(state, alerts));
    safeRun('heroView.render', () => this.heroView.render(state));
    safeRun('waveGraph.render', () => this.waveGraph.render(state));
    safeRun('cityStack.render', () => this.cityStack.render(state));
    safeRun('aqiLabTab.render', () => this.aqiLabTab.render(state));
    safeRun('extendedTab.render', () => this.extendedTab.render(state));
    safeRun('settingsTab.render', () => this.settingsTab.render(state));
  }

  async init() {
    safeRun('bindFullscreen', () => this.bindFullscreen());
    safeRun('bindPwaInstall', () => this.bindPwaInstall());
    safeRun('topBar.init', () => this.topBar.init());
    safeRun('sidebarNav.init', () => this.sidebarNav.init());
    safeRun('modals.init', () => this.modals.init());
    safeRun('background.init', () => this.background.init());
    safeRun('particles.init', () => this.particles.init());
    safeRun('intro.init', () => this.intro.init());

    this.renderAll();

    safeRun('intro.play', () => this.intro.play({ mode: 'full' }));

    if (typeof store.refreshAllWeather === 'function') {
      await store.refreshAllWeather().catch((err) => {
        console.error('ATMOS PRO [refreshAllWeather]:', err);
      });
      this.renderAll();
    }
  }
}

const app = new AtmosApp();
app.init();