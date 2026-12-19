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

class AtmosApp {
  constructor() {
    this.deferredInstallPrompt = null;
    this.audio = new AudioEngine();
    this.voice = new VoiceEngine();
    this.background = new BackgroundEngine();
    this.particles = new ParticleEngine('weather-particles-canvas');

    this.topBar = new TopBar({
      onSelectSound: () => this.audio.playClick(),
      onOpenModal: (type) => this.modals.open(type),
      onVoiceBriefing: () => this.triggerVoiceBriefing(),
      onNextBackdrop: () => this.background.nextBackdrop(),
      onToggleMusic: () => this.toggleMusic(),
      onUseMyLocation: () => this.detectAndPinCurrentLocation(),
      onInstallApp: () => this.promptPwaInstall()
    });

    this.sidebarNav = new SidebarNav({
      onSelectSound: () => this.audio.playClick(),
      onTabChange: (tab) => this.handleTabChange(tab)
    });

    this.heroView = new HeroView();
    this.waveGraph = new WaveGraph();
    this.cityStack = new CityStack({
      onSelectCity: (id) => this.selectCity(id),
      onRemoveCity: (id) => this.removeCity(id),
      onShareCity: (id) => this.shareCitySnapshot(id),
      onReorderCities: (fromId, toId) => this.reorderCities(fromId, toId),
      onOpenModal: (type) => this.modals.open(type),
      onUseMyLocation: () => this.detectAndPinCurrentLocation()
    });

    this.radarTab = new RadarTab();
    this.aqiLabTab = new AqiLabTab();
    this.extendedTab = new ExtendedTab();
    this.settingsTab = new SettingsTab({
      onReplayIntro: () => this.intro.play({ mode: 'replay' }),
      onToggleParticles: (enabled) => this.particles.setEnabled(enabled)
    });
    this.modals = new Modals({
      onUseMyLocation: () => this.detectAndPinCurrentLocation()
    });

    this.intro = new IntroEngine({
      onUnlockAudio: () => this.audio.unlock(),
      onThunderCue: () => this.audio.playThunder(),
      onWaveDraw: ({ durationMs }) => this.waveGraph.animateDraw(durationMs),
      onComplete: () => this.onIntroComplete()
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

        store.upsertCityToFront?.(gpsCity) ?? store.setActiveCity(gpsCity.id);
        this.topBar.setGpsLoading(false);
        this.topBar.showToast(`Pinned: ${name}`);
        await store.refreshAllWeather?.();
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
    const city = store.state.cities.find((c) => c.id === cityId) || store.getActiveCity();
    const data = store.state.liveData[city?.id] || {};
    const status = await ExportEngine.shareOrDownloadSnapshot({
      city,
      current: data.current,
      aqi: data.aqi,
      unit: store.state.preferences?.units || 'C'
    });
    this.topBar.showToast(status === 'shared' ? 'Snapshot shared' : 'Snapshot PNG downloaded');
  }

  selectCity(cityId) {
    store.setActiveCity(cityId);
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
    const audio = store.state.preferences?.audio || {};
    const next = !(audio.masterOn && (audio.musicOn ?? true));
    store.updateAudioPrefs?.({ masterOn: true, musicOn: next });
    this.audio.setMusicEnabled(next);
    this.topBar.render(store.state);
  }

  triggerVoiceBriefing() {
    const city = store.getActiveCity();
    const data = store.state.liveData[city?.id];
    const lang = store.state.preferences?.audio?.voiceLang || 'en-US';
    this.voice.speakBriefing({ city, data, lang });
  }

  handleTabChange(tab) {
    if (tab === 'radar') this.radarTab.mountOrRefresh?.();
  }

  onIntroComplete() {
    this.renderAll();
  }

  renderAll() {
    const state = store.state;
    const city = store.getActiveCity();
    const data = state.liveData[city?.id] || {};
    const alerts = evaluateSevereAlerts({ city, data });

    this.background.applyWeatherTheme(data.current?.weatherCode ?? 95);
    this.particles.updateWeather({
      code: data.current?.weatherCode ?? 0,
      isDay: data.current?.isDay ?? true,
      humidity: data.current?.humidity ?? 60,
      temp: data.current?.temperature ?? 20,
      unit: state.preferences?.units || 'C'
    });

    this.topBar.render(state, alerts);
    this.heroView.render(state);
    this.waveGraph.render(state);
    this.cityStack.render(state);
    this.aqiLabTab.render(state);
    this.extendedTab.render(state);
    this.settingsTab.render(state);
  }

  async init() {
    this.bindPwaInstall();
    this.topBar.init();
    this.sidebarNav.init();
    this.modals.init();
    this.background.init();
    this.particles.init();
    this.intro.init();

    this.renderAll();
    this.intro.play({ mode: 'full' });

    if (typeof store.refreshAllWeather === 'function') {
      await store.refreshAllWeather();
      this.renderAll();
    }
  }
}

const app = new AtmosApp();
app.init();