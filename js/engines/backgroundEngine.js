/**
 * ATMOS PRO — Switzerland & Greenland Ultra-HD Atmospheric Backdrop Engine
 * Auto-rotates every 10000ms with silky CSS crossfade, preloading & fallback safety.
 */

const SWITZERLAND_GREENLAND_PHOTOS = [
  // Swiss Alps snow peaks & Zermatt Matterhorn
  'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1527004013197-933c4bb611b3?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=1920&q=85',
  // Interlaken emerald lakes & Lauterbrunnen waterfalls
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=1920&q=85',
  // Greenland icebergs, fjords & Northern Lights / Aurora
  'https://images.unsplash.com/photo-1483347756197-71ef80e95f73?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1493246047187-72c1996da33a?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1516912481808-3406841bd33c?auto=format&fit=crop&w=1920&q=85'
];

export const ATMOS_BACKDROP_CATALOG = SWITZERLAND_GREENLAND_PHOTOS;

export class BackgroundEngine {
  constructor({ intervalMs = 10000 } = {}) {
    this.catalog = ATMOS_BACKDROP_CATALOG;
    this.index = 0;
    this.intervalMs = intervalMs;
    this.timer = null;
    this.paused = false;
    this.activeLayer = 'primary';
    this.preloaded = new Map();
  }

  themeFromCode(code = 0) {
    if ([95, 96, 99].includes(code)) return 'storm';
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'rain';
    if ([1, 2, 3, 45, 48].includes(code)) return 'clouds';
    return 'clear';
  }

  preloadImage(url) {
    if (!url) return Promise.resolve(false);
    if (this.preloaded.has(url)) return this.preloaded.get(url);

    const promise = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    });
    this.preloaded.set(url, promise);
    return promise;
  }

  preloadAhead(startIdx) {
    for (let offset = 1; offset <= 4; offset++) {
      const url = this.catalog[(startIdx + offset) % this.catalog.length];
      void this.preloadImage(url);
    }
  }

  async findNextValidUrl(startIndex, step) {
    const total = this.catalog.length;
    for (let attempt = 0; attempt < total; attempt++) {
      const candidateIdx = (startIndex + step + attempt + total * total) % total;
      const url = this.catalog[candidateIdx];
      const ok = await this.preloadImage(url);
      if (ok) return { url, index: candidateIdx };
    }
    return { url: this.catalog[0], index: 0 };
  }

  applyBackdrop(theme = 'storm', step = 0) {
    const shell = document.getElementById('app-shell');
    if (shell) shell.dataset.weatherTheme = theme;

    const requestedIdx = (this.index + step + this.catalog.length) % this.catalog.length;
    this.index = requestedIdx;
    const fallbackUrl = this.catalog[this.index];
    this.preloadAhead(this.index);

    const primary = document.querySelector('.bg-image--primary');
    const secondary = document.querySelector('.bg-image--secondary');
    const transitionRule = 'opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1)';

    const swapToUrl = (url) => {
      if (!primary || !secondary) return;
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
    };

    swapToUrl(fallbackUrl);

    void this.preloadImage(fallbackUrl).then(async (ok) => {
      if (ok) return;
      const valid = await this.findNextValidUrl(this.index, 1);
      this.index = valid.index;
      swapToUrl(valid.url);
    });

    return { theme, index: this.index + 1, total: this.catalog.length };
  }

  startAutoRotate(getThemeFn = () => 'storm') {
    this.stopAutoRotate();
    this.paused = false;
    this.preloadAhead(this.index);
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
