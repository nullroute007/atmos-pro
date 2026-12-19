import { store } from '../state.js';

export class SidebarNav {
  constructor({ onSelectSound, onTabChange } = {}) {
    this.onSelectSound = onSelectSound;
    this.onTabChange = onTabChange;
    this.shell = document.getElementById('app-shell');
    this.navButtons = Array.from(document.querySelectorAll('.nav-btn[data-tab]'));
    this.fullscreenBtn = document.getElementById('fullscreen-btn');
    this.nameEl = document.getElementById('sidebar-user-name');
  }

  init() {
    this.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        if (!tab) return;
        this.onSelectSound?.();
        this.switchTab(tab);
      });
    });

    this.fullscreenBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.toggleFullscreen();
    });

    document.addEventListener('fullscreenchange', () => {
      const isFs = Boolean(document.fullscreenElement);
      store.state.ui.isFullscreen = isFs;
      this.fullscreenBtn?.classList.toggle('is-active', isFs);
    });

    this.renderProfile(store.state);
  }

  switchTab(tabName) {
    store.setTab(tabName);
    this.navButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `tab-${tabName}`);
    });

    this.onTabChange?.(tabName);
  }

  toggleFullscreen() {
    const target = this.shell || document.documentElement;
    if (!document.fullscreenElement) {
      target.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  renderProfile(state = store.state) {
    if (this.nameEl && state?.profile?.name) {
      this.nameEl.textContent = state.profile.name;
    }
  }
}