import { KEYBOARD_SHORTCUTS } from './config.js';
import { store } from './state.js';
import { fetchWeatherForecast } from './api/openMeteo.js';
import { fetchAirQuality } from './api/airQuality.js';
import { IntroEngine } from './engines/introEngine.js';
import { AudioEngine } from './engines/audioEngine.js';
import { VoiceEngine } from './engines/voiceEngine.js';
import { BackgroundEngine } from './engines/backgroundEngine.js';
import { HeroView } from './ui/heroView.js';
import { WaveGraph } from './ui/waveGraph.js';
import { CityStack } from './ui/cityStack.js';
import { SidebarNav } from './ui/sidebarNav.js';
import { TopBar } from './ui/topBar.js';
import { RadarTab } from './ui/radarTab.js';
import { AqiLabTab } from './ui/aqiLabTab.js';
import { ExtendedTab } from './ui/extendedTab.js';
import { SettingsTab } from './ui/settingsTab.js';
import { ModalsManager } from './ui/modals.js';

const audioEngine = new AudioEngine();
const voiceEngine = new VoiceEngine();
const bgEngine = new BackgroundEngine();

const uiClick = () => audioEngine.playUiClick();

const heroView = new HeroView();
const waveGraph = new WaveGraph({ onSelectSound: uiClick });
const cityStack = new CityStack({ onSelectSound: uiClick });
const radarTab = new RadarTab({ onSelectSound: uiClick });
const aqiLabTab = new AqiLabTab();
const extendedTab = new ExtendedTab();

const modals = new ModalsManager({
  onSelectSound: uiClick,
  onCityAdded: (city) => hydrateCity(city)
});

const settingsTab = new SettingsTab({
  audioEngine,
  onSelectSound: uiClick,
  onShareOpen: () => modals.open('share'),
  onCompareOpen: () => modals.open('compare')
});

const sidebarNav = new SidebarNav({
  onSelectSound: uiClick,
  onTabChange: (tabName) => {
    if (tabName === 'radar') radarTab.ensureMap().then(() => radarTab.syncActiveCity());
    else if (tabName === 'aqi') aqiLabTab.render(store.state);
    else if (tabName === 'extended') extendedTab.render(store.state);
    else if (tabName === 'settings') settingsTab.render(store.state);
  }
});

const topBar = new TopBar({
  onSelectSound: uiClick,
  onOpenModal: (type) => modals.open(type),
  onNextBackdrop: () => {
    const city = store.getActiveCity();
    const current = store.state.liveData[city?.id]?.current;
    return bgEngine.nextBackdrop(current?.code ?? 95, current?.isDay ?? true);
  },
  onToggleMusic: () => {
    audioEngine.unlock();
    const currentAudio = store.state.preferences.audio;
    const nextAudio = { ...currentAudio, musicOn: !(currentAudio.musicOn ?? true) };
    store.updatePreferences({ audio: nextAudio });
    audioEngine.setMixer(nextAudio);
  },
  onVoiceBriefing: () => {
    audioEngine.unlock();
    const city = store.getActiveCity();
    const data = store.state.liveData[city?.id];
    voiceEngine.speakBriefing(city, data, store.state.preferences, {
      onStateChange: (speaking) => topBar.setVoiceSpeaking(speaking)
    });
  }
});

const introEngine = new IntroEngine({
  onUnlockAudio: () => audioEngine.unlock(),
  onThunderCue: () => audioEngine.playThunderRumble(),
  onWaveDraw: ({ durationMs }) => waveGraph.render(store.state, { animateDraw: true, durationMs })
});

async function hydrateCity(city) {
  try {
    const [weather, airQuality] = await Promise.all([
      fetchWeatherForecast(city.lat, city.lon, city.timezone),
      fetchAirQuality(city.lat, city.lon).catch(() => null)
    ]);
    store.setCityData(city.id, { ...weather, airQuality });
  } catch (err) {
    console.warn(`ATMOS PRO: Failed to load weather for ${city.name}`, err);
  }
}

function syncActiveAtmosphere() {
  const city = store.getActiveCity();
  const current = store.state.liveData[city?.id]?.current;
  if (!current) return;
  bgEngine.apply(current.code, current.isDay);
  audioEngine.updateSoundscape(current);
}

function bindKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (e.key === 'Escape') modals.close();
      return;
    }

    const action = KEYBOARD_SHORTCUTS[e.key] || KEYBOARD_SHORTCUTS[e.key.toLowerCase()];
    if (!action) return;

    if (action === 'search') {
      e.preventDefault();
      modals.open('search');
    } else if (action === 'radar') {
      sidebarNav.switchTab('radar');
    } else if (action === 'voice') {
      audioEngine.unlock();
      const city = store.getActiveCity();
      voiceEngine.speakBriefing(city, store.state.liveData[city?.id], store.state.preferences, {
        onStateChange: (speaking) => topBar.setVoiceSpeaking(speaking)
      });
    } else if (action === 'fullscreen') {
      sidebarNav.toggleFullscreen();
    } else if (action === 'prevDay') {
      store.setSelectedDay(store.state.location.selectedDayIndex - 1);
    } else if (action === 'nextDay') {
      store.setSelectedDay(store.state.location.selectedDayIndex + 1);
    } else if (action === 'closeModal') {
      modals.close();
    }
  });
}

function bootstrap() {
  // Hard 5.2s failsafe guarantee so the intro can never trap the viewport
  const failsafeTimer = setTimeout(() => introEngine.destroy(), 5200);

  try {
    audioEngine.setMixer(store.state.preferences.audio);
    settingsTab.applyGlassVars(store.state.preferences.glass);
    bgEngine.init();
    bgEngine.apply(95, true);

    introEngine.init();
    sidebarNav.init();
    topBar.init();
    cityStack.init();
    radarTab.init();
    modals.init();
    bindKeyboardShortcuts();

    heroView.render(store.state);
    waveGraph.render(store.state);
    cityStack.render(store.state);

    store.subscribe((state, topic) => {
      heroView.render(state);
      waveGraph.render(state, { animateDraw: topic === 'city' });
      cityStack.render(state);
      sidebarNav.renderProfile(state);
      topBar.render(state);

      if (topic === 'city' || topic === 'weatherData') {
        syncActiveAtmosphere();
        if (state.ui.activeTab === 'radar') radarTab.syncActiveCity();
      }
      if (state.ui.activeTab === 'aqi') aqiLabTab.render(state);
      if (state.ui.activeTab === 'extended') extendedTab.render(state);
      if (state.ui.activeTab === 'settings') settingsTab.render(state);
    });

    introEngine.play({ mode: 'full' });
    store.state.location.savedCities.forEach((city) => hydrateCity(city));
  } catch (err) {
    console.error('ATMOS PRO: Bootstrap error, revealing dashboard.', err);
    clearTimeout(failsafeTimer);
    introEngine.destroy();
  }
}

document.addEventListener('DOMContentLoaded', bootstrap);