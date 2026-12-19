import { DEFAULT_CITIES, STORAGE_KEY } from './config.js';

const DEFAULT_STATE = {
  profile: {
    name: 'Sidhu',
    avatar: ''
  },
  preferences: {
    units: { temp: 'C', wind: 'kmh', pressure: 'hPa' },
    glass: { blurPx: 20, opacity: 0.08, borderOpacity: 0.18 },
    voiceLang: 'en-US',
    customVoiceApi: { provider: 'none', key: '' },
    audio: {
      masterOn: true,
      musicOn: true,
      ambienceVol: 0.5,
      musicVol: 0.35,
      uiVol: 0.4,
      voiceVol: 0.9
    }
  },
  location: {
    activeCityId: DEFAULT_CITIES[0].id,
    homeCityId: DEFAULT_CITIES[0].id,
    selectedDayIndex: 3,
    savedCities: [...DEFAULT_CITIES],
    recentSearches: []
  },
  liveData: {},
  ui: {
    activeTab: 'dashboard',
    activeModal: null,
    isFullscreen: false
  }
};

class StateStore {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);

      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        profile: { ...DEFAULT_STATE.profile, ...parsed.profile },
        preferences: {
          ...DEFAULT_STATE.preferences,
          ...parsed.preferences,
          units: { ...DEFAULT_STATE.preferences.units, ...parsed.preferences?.units },
          glass: { ...DEFAULT_STATE.preferences.glass, ...parsed.preferences?.glass },
          audio: { ...DEFAULT_STATE.preferences.audio, ...parsed.preferences?.audio },
          customVoiceApi: {
            ...DEFAULT_STATE.preferences.customVoiceApi,
            ...parsed.preferences?.customVoiceApi
          }
        },
        location: {
          ...DEFAULT_STATE.location,
          ...parsed.location,
          savedCities:
            Array.isArray(parsed.location?.savedCities) && parsed.location.savedCities.length
              ? parsed.location.savedCities
              : [...DEFAULT_CITIES]
        },
        liveData: {},
        ui: { ...DEFAULT_STATE.ui }
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  save() {
    try {
      const persistable = {
        profile: this.state.profile,
        preferences: this.state.preferences,
        location: this.state.location
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
    } catch (err) {
      console.warn('ATMOS PRO: Failed to persist state.', err);
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(topic = 'all') {
    this.listeners.forEach((fn) => fn(this.state, topic));
  }

  getActiveCity() {
    return (
      this.state.location.savedCities.find((c) => c.id === this.state.location.activeCityId) ||
      this.state.location.savedCities[0]
    );
  }

  setActiveCity(cityId) {
    if (this.state.location.activeCityId === cityId) return;
    this.state.location.activeCityId = cityId;
    this.save();
    this.emit('city');
  }

  setSelectedDay(index) {
    const clamped = Math.max(0, Math.min(5, index));
    this.state.location.selectedDayIndex = clamped;
    this.save();
    this.emit('day');
  }

  addCity(city) {
    const exists = this.state.location.savedCities.some((c) => c.id === city.id);
    if (!exists) {
      this.state.location.savedCities.push({ ...city, isPinned: false });
    }
    this.state.location.recentSearches = [
      { name: city.name, country: city.country, lat: city.lat, lon: city.lon, timezone: city.timezone },
      ...this.state.location.recentSearches.filter((r) => r.name !== city.name)
    ].slice(0, 6);
    this.save();
    this.emit('cities');
  }

  removeCity(cityId) {
    if (this.state.location.savedCities.length <= 1) return;
    this.state.location.savedCities = this.state.location.savedCities.filter((c) => c.id !== cityId);
    if (this.state.location.activeCityId === cityId) {
      this.state.location.activeCityId = this.state.location.savedCities[0].id;
    }
    this.save();
    this.emit('cities');
  }

  reorderCities(fromIndex, toIndex) {
    const list = [...this.state.location.savedCities];
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || toIndex >= list.length) return;
    const [moved] = list.splice(fromIndex, 1);
    list.splice(toIndex, 0, moved);
    this.state.location.savedCities = list;
    this.save();
    this.emit('cities');
  }

  setCityData(cityId, payload) {
    this.state.liveData[cityId] = {
      ...this.state.liveData[cityId],
      ...payload,
      fetchedAt: Date.now()
    };
    this.emit('weatherData');
  }

  updatePreferences(partial) {
    this.state.preferences = { ...this.state.preferences, ...partial };
    this.save();
    this.emit('preferences');
  }

  updateProfile(partial) {
    this.state.profile = { ...this.state.profile, ...partial };
    this.save();
    this.emit('profile');
  }

  setTab(tab) {
    this.state.ui.activeTab = tab;
    this.emit('tab');
  }

  setModal(modalName) {
    this.state.ui.activeModal = modalName;
    this.emit('modal');
  }
}

export const store = new StateStore();