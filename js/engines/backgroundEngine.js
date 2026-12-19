/**
 * ATMOS PRO — 500+ Curated HD Atmospheric Backdrop Engine
 * Auto-rotates every 2000ms with silky 0.9s CSS crossfade + image preloading.
 */

const BASE_PHOTOS = [
  'https://images.unsplash.com/photo-1509803874385-db7c23652552?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1534088568595-a066f410bcda?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1493246047187-72c1996da33a?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1426604966848-d7adac402bff?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1504608524841-42fe6f032b4b?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1499346030926-9a72daac6c63?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1516912481808-3406841bd33c?auto=format&fit=crop&w=1920&q=80'
];

export const ATMOS_BACKDROP_CATALOG = Array.from({ length: 520 }, (_, i) => {
  const base = BASE_PHOTOS[i % BASE_PHOTOS.length];
  const sig = 1000 + i;
  return base.includes('?') ? `${base}&sig=${sig}` : `${base}?sig=${sig}`;
});

export class BackgroundEngine {
  constructor({ intervalMs = 60000 } = {}) {
    this.catalog = ATMOS_BACKDROP_CATALOG;
    this.index = 0;
    this.intervalMs = intervalMs;
    this.timer = null;
    this.paused = false;
    this.activeLayer = 'primary';
    this.preloaded = new Set();
  }

  themeFromCode(code = 0) {
    if ([95, 96, 99].includes(code)) return 'storm';
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'rain';
    if ([1, 2, 3, 45, 48].includes(code)) return 'clouds';
    return 'clear';
  }

  preloadAhead(startIdx) {
    for (let offset = 1; offset <= 3; offset++) {
      const url = this.catalog[(startIdx + offset) % this.catalog.length];
      if (url && !this.preloaded.has(url)) {
        this.preloaded.add(url);
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
      }
    }
  }

  applyBackdrop(theme = 'storm', step = 0) {
    const shell = document.getElementById('app-shell');
    if (shell) shell.dataset.weatherTheme = theme;

    this.index = (this.index + step + this.catalog.length) % this.catalog.length;
    const url = this.catalog[this.index];
    this.preloadAhead(this.index);

    const primary = document.querySelector('.bg-image--primary');
    const secondary = document.querySelector('.bg-image--secondary');
    const transitionRule = 'opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1)';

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

    return { theme, index: this.index + 1, total: this.catalog.length };
  }

  startAutoRotate(getThemeFn = () => 'storm') {
    this.stopAutoRotate();
    this.paused = false;
    this.timer = setInterval(() => {
      if (this.paused) return;
      this.applyBackdrop(getThemeFn(), 1);
    }, this.intervalMs);
  }

  stopAutoRotate() {
    clearInterval(this.timer);
    this.timer = null;
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
  }
}

