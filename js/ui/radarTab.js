import { store } from '../state.js';
import { fetchRainViewerFrames } from '../api/rainViewer.js';
import { getCompassDirection, formatTemp, formatWind } from '../utils/formatters.js';

export class RadarTab {
  constructor({ onSelectSound } = {}) {
    this.mapEl = document.getElementById('radar-map');
    this.playBtn = document.getElementById('radar-play-btn');
    this.layerBtns = document.querySelectorAll('#tab-radar [data-layer]');
    this.onSelectSound = onSelectSound;

    this.map = null;
    this.marker = null;
    this.radarLayers = [];
    this.frames = [];
    this.activeFrameIdx = 0;
    this.playTimer = null;
    this.isPlaying = false;
    this.activeLayerMode = 'radar';
    this.overlayGroup = null;
  }

  init() {
    this.layerBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onSelectSound?.();
        this.layerBtns.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        this.activeLayerMode = btn.dataset.layer;
        this.renderOverlayMode();
      });
    });

    this.playBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.toggleLoop();
    });
  }

  async ensureMap() {
    if (this.map || !this.mapEl || typeof L === 'undefined') return;

    const city = store.getActiveCity();
    this.map = L.map(this.mapEl, {
      center: [city.lat, city.lon],
      zoom: 7,
      zoomControl: true,
      attributionControl: false
    });

    // Dark glass-friendly Carto basemap
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 18,
      subdomains: 'abcd'
    }).addTo(this.map);

    this.overlayGroup = L.layerGroup().addTo(this.map);

    this.marker = L.circleMarker([city.lat, city.lon], {
      radius: 8,
      color: '#ffffff',
      weight: 2,
      fillColor: '#63b3ff',
      fillOpacity: 0.9
    }).addTo(this.map);

    await this.loadRadarFrames();
  }

  async loadRadarFrames() {
    try {
      this.frames = await fetchRainViewerFrames();
      this.radarLayers.forEach((l) => this.map?.removeLayer(l));
      this.radarLayers = this.frames.map((frame) =>
        L.tileLayer(frame.tileUrl, { opacity: 0, zIndex: 5, maxNativeZoom: 7 })
      );
      this.radarLayers.forEach((l) => l.addTo(this.map));
      this.activeFrameIdx = Math.max(0, this.radarLayers.length - 1);
      this.renderOverlayMode();
    } catch (err) {
      console.warn('ATMOS PRO: RainViewer radar unavailable.', err);
    }
  }

  renderOverlayMode() {
    if (!this.map) return;
    this.overlayGroup?.clearLayers();

    const city = store.getActiveCity();
    const data = store.state.liveData[city?.id];
    const current = data?.current;

    if (this.activeLayerMode === 'radar') {
      this.showFrame(this.activeFrameIdx);
    } else {
      this.radarLayers.forEach((l) => l.setOpacity(0));
    }

    if (this.activeLayerMode === 'wind' && current) {
      const dir = getCompassDirection(current.windDir);
      const speedLabel = formatWind(current.windSpeed, store.state.preferences.units.wind);

      // Draw directional wind vector arrows around active city
      const offsets = [
        [0, 0],
        [0.45, 0.5],
        [-0.45, 0.5],
        [0.45, -0.5],
        [-0.45, -0.5]
      ];
      offsets.forEach(([dLat, dLon]) => {
        const icon = L.divIcon({
          className: 'wind-vector-icon',
          html: `<div style="transform:rotate(${current.windDir}deg);color:#fff;font-size:20px;text-shadow:0 0 8px rgba(0,0,0,0.8);">↑</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });
        L.marker([city.lat + dLat, city.lon + dLon], { icon })
          .bindTooltip(`${speedLabel} ${dir}`)
          .addTo(this.overlayGroup);
      });
    }

    if (this.activeLayerMode === 'temp' && current) {
      const tempLabel = formatTemp(current.temp, store.state.preferences.units.temp);
      const heatColor =
        current.temp >= 30 ? '#ff6b4a' : current.temp >= 18 ? '#ffd166' : '#56b4ff';

      L.circle([city.lat, city.lon], {
        radius: 65000,
        color: heatColor,
        weight: 1,
        fillColor: heatColor,
        fillOpacity: 0.24
      })
        .bindTooltip(`${city.name}: ${tempLabel}`, { permanent: true, direction: 'top' })
        .addTo(this.overlayGroup);
    }
  }

  showFrame(idx) {
    if (!this.radarLayers.length) return;
    this.radarLayers.forEach((layer, i) => {
      layer.setOpacity(i === idx && this.activeLayerMode === 'radar' ? 0.65 : 0);
    });
  }

  toggleLoop() {
    if (!this.radarLayers.length) return;
    this.isPlaying = !this.isPlaying;
    if (this.playBtn) {
      this.playBtn.textContent = this.isPlaying ? 'Pause Loop' : 'Play Loop';
    }

    if (this.isPlaying) {
      this.playTimer = setInterval(() => {
        this.activeFrameIdx = (this.activeFrameIdx + 1) % this.radarLayers.length;
        this.showFrame(this.activeFrameIdx);
      }, 650);
    } else if (this.playTimer) {
      clearInterval(this.playTimer);
      this.playTimer = null;
    }
  }

  syncActiveCity() {
    if (!this.map) return;
    const city = store.getActiveCity();
    if (!city) return;
    this.map.setView([city.lat, city.lon], 7, { animate: true });
    this.marker?.setLatLng([city.lat, city.lon]);
    this.renderOverlayMode();
    setTimeout(() => this.map?.invalidateSize(), 180);
  }
}