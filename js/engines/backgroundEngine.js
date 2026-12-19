/**
 * ATMOS PRO — Switzerland & Greenland Fast WebP Backdrop Engine
 * Auto-rotates strictly every 10000ms, preloads only the next image 2s before switch.
 */

const BASE_IDS = [
  'photo-1531366936337-7c912a4589a7',
  'photo-1506905925346-21bda4d32df4',
  'photo-1527004013197-933c4bb611b3',
  'photo-1519681393784-d120267933ba',
  'photo-1464822759023-fed622ff2c3b',
  'photo-1454496522488-7a8e488e8606',
  'photo-1501785888041-af3ef285b470',
  'photo-1476514525535-07fb3b4ae5f1',
  'photo-1506744038136-46273834b3fb',
  'photo-1513836279014-a89f7a76ae86',
  'photo-1433086966358-54859d0ed716',
  'photo-1483347756197-71ef80e95f73',
  'photo-1504893524553-b855bce32c67',
  'photo-1518837695005-2083093ee35b',
  'photo-1493246047187-72c1996da33a',
  'photo-1470071459604-3b5ec3a7fe05',
  'photo-1516912481808-3406841bd33c'
];

export function buildWebpBackdropUrl(id, isMobile = false) {
  const w = isMobile ? 680 : 1200;
  const q = isMobile ? 65 : 70;
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=${q}&fm=webp`;
}

export const ATMOS_BACKDROP_CATALOG = BASE_IDS.map((id) => buildWebpBackdropUrl(id, false));

export class BackgroundEngine {
  constructor({ intervalMs = 10000 } = {}) {
    this.ids = BASE_IDS;
    this.catalog = ATMOS_BACKDROP_CATALOG;
    this.index = 0;
    this.intervalMs = intervalMs;
    this.timer = null;
    this.preloadTimer = null;
    this.paused = false;
    this.activeLayer = 'primary';
    this.preloaded = new Set();
  }

  isMobileViewport() {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;
  }

  themeFromCode(code = 0) {
    if ([95, 96, 99].includes(code)) return 'storm';
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'rain';
    if ([1, 2, 3, 45, 48].includes(code)) return 'clouds';
    return 'clear';
  }

  preloadNextOnly() {
    const nextIdx = (this.index + 1) % this.ids.length;
    const url = buildWebpBackdropUrl(this.ids[nextIdx], this.isMobileViewport());
    if (this.preloaded.has(url)) return;
    this.preloaded.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }

  scheduleNextPreload() {
    clearTimeout(this.preloadTimer);
    const delay = Math.max(0, this.intervalMs - 2000);
    this.preloadTimer = setTimeout(() => {
      if (!this.paused) this.preloadNextOnly();
    }, delay);
  }

  applyBackdrop(theme = 'storm', step = 0) {
    const shell = document.getElementById('app-shell');
    if (shell) shell.dataset.weatherTheme = theme;

    this.index = (this.index + step + this.ids.length) % this.ids.length;
    const url = buildWebpBackdropUrl(this.ids[this.index], this.isMobileViewport());

    const primary = document.querySelector('.bg-image--primary');
    const secondary = document.querySelector('.bg-image--secondary');
    const transitionRule = 'opacity 0.65s ease-out';

    if (primary && secondary) {
      primary.style.transition = transitionRule;
      secondary.style.transition = transitionRule;
      if (this.activeLayer === 'primary') {
        secondary.style.backgroundImage = `url("${url}")`;
        secondary.style.opacity = '1';
        primary.style.opacity = '0';
        this.activeLayer = 'secondary';
      } else {
        primary.style.backgroundImage = `url("${url}")`;
        primary.style.opacity = '1';
        secondary.style.opacity = '0';
        this.activeLayer = 'primary';
      }
    }

    this.scheduleNextPreload();
    return { theme, index: this.index + 1, total: this.ids.length };
  }

  startAutoRotate(getThemeFn = () => 'storm') {
    this.stopAutoRotate();
    this.paused = false;
    this.scheduleNextPreload();
    this.timer = setInterval(() => {
      if (this.paused) return;
      this.applyBackdrop(getThemeFn(), 1);
    }, this.intervalMs);
  }

  stopAutoRotate() {
    clearInterval(this.timer);
    clearTimeout(this.preloadTimer);
    this.timer = null;
    this.preloadTimer = null;
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) this.scheduleNextPreload();
  }
}
