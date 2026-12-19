import { store } from '../state.js';

export const DEFAULT_AVATAR_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" fill="#1b2a32"/>
      <circle cx="32" cy="24" r="11" fill="#e2e8f0"/>
      <path d="M12 56c3.5-11 13-17 20-17s16.5 6 20 17" fill="#e2e8f0"/>
    </svg>`
  );

const AVATAR_SVG_MARKUP = `
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
    <rect width="64" height="64" fill="#1b2a32" />
    <circle cx="32" cy="24" r="11" fill="#e2e8f0" />
    <path d="M12 56c3.5-11 13-17 20-17s16.5 6 20 17" fill="#e2e8f0" />
  </svg>
`;

export class TopBar {
  constructor({
    onSelectSound,
    onOpenModal,
    onVoiceBriefing,
    onNextBackdrop,
    onToggleMusic,
    onUseMyLocation,
    onInstallApp,
    onShareSnapshot
  } = {}) {
    this.onSelectSound = onSelectSound;
    this.onOpenModal = onOpenModal;
    this.onVoiceBriefing = onVoiceBriefing;
    this.onNextBackdrop = onNextBackdrop;
    this.onToggleMusic = onToggleMusic;
    this.onUseMyLocation = onUseMyLocation;
    this.onInstallApp = onInstallApp;
    this.onShareSnapshot = onShareSnapshot;

    this.gpsBtn = document.getElementById('btn-gps-location');
    this.installBtn = document.getElementById('btn-install-app');
    this.nextBgBtn = document.getElementById('btn-next-bg');
    this.addCityBtn = document.getElementById('btn-add-city');
    this.searchBtn = document.getElementById('btn-search');
    this.alertsBtn = document.getElementById('btn-alerts');
    this.alertsBadge = document.getElementById('alerts-badge');
    this.voiceBtn = document.getElementById('btn-voice');
    this.shareBtn = null;
    this.musicBtn = null;
    this.profileBtn = document.getElementById('top-avatar-btn') || document.getElementById('btn-profile');
    this.mobileGreetingEl = document.getElementById('mobile-brand-greeting');
    this.mobileLogoBtn = document.getElementById('mobile-brand-logo');
    this.popoverEl = document.getElementById('mobile-tools-popover');
    this.moreBtn = null;

    this.bannerEl = document.getElementById('severe-alert-banner');
    this.bannerTextEl = document.getElementById('severe-alert-text');
    this.bannerDetailsBtn = document.getElementById('severe-alert-details');
    this.bannerDismissBtn = document.getElementById('severe-alert-dismiss');

    this.dismissedAlertKey = null;
    this.toastTimer = null;
  }

  init() {
    const actionsEl = document.querySelector('.topbar-actions');
    if (actionsEl && this.voiceBtn && !document.getElementById('btn-music')) {
      const btn = document.createElement('button');
      btn.id = 'btn-music';
      btn.className = 'icon-circle glass-pill';
      btn.type = 'button';
      btn.title = 'Toggle Ambient Music';
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
      actionsEl.insertBefore(btn, this.voiceBtn);
      this.musicBtn = btn;
    } else {
      this.musicBtn = document.getElementById('btn-music');
    }

    if (actionsEl && this.profileBtn && !document.getElementById('btn-share-card')) {
      const share = document.createElement('button');
      share.id = 'btn-share-card';
      share.className = 'icon-circle glass-pill';
      share.type = 'button';
      share.title = 'Share PNG Weather Card';
      share.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>`;
      actionsEl.insertBefore(share, this.profileBtn);
      this.shareBtn = share;
    } else {
      this.shareBtn = document.getElementById('btn-share-card');
    }

    this.gpsBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.onUseMyLocation?.();
    });

    this.installBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.onInstallApp?.();
    });

    this.musicBtn?.addEventListener('click', () => {
      this.onToggleMusic?.();
      this.onSelectSound?.();
    });

    this.shareBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.onShareSnapshot?.();
    });

    this.nextBgBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      const info = this.onNextBackdrop?.();
      const label = info?.theme ? `${info.theme} #${info.index}` : 'Backdrop updated';
      this.showToast(`Backdrop: ${label}`);
    });

    this.addCityBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.onOpenModal?.('addCity');
    });

    this.searchBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.onOpenModal?.('search');
    });

    this.alertsBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.onOpenModal?.('alerts');
    });

    this.voiceBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.onVoiceBriefing?.();
    });

    this.profileBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.onOpenModal?.('profile');
    });

    this.bannerDetailsBtn?.addEventListener('click', () => {
      this.onSelectSound?.();
      this.onOpenModal?.('alerts');
    });

    this.bannerDismissBtn?.addEventListener('click', () => {
      const text = this.bannerTextEl?.textContent || '';
      this.dismissedAlertKey = text;
      if (this.bannerEl) this.bannerEl.hidden = true;
    });

    if (actionsEl && !document.getElementById('btn-more-tools')) {
      const moreBtn = document.createElement('button');
      moreBtn.id = 'btn-more-tools';
      moreBtn.className = 'glass-pill';
      moreBtn.type = 'button';
      moreBtn.title = 'More Tools';
      moreBtn.textContent = '?';
      actionsEl.appendChild(moreBtn);
      this.moreBtn = moreBtn;
    } else {
      this.moreBtn = document.getElementById('btn-more-tools');
    }
    if (this.popoverEl && !this.popoverEl.dataset.populated) {
      [this.addCityBtn, this.alertsBtn, this.musicBtn, this.voiceBtn, this.nextBgBtn, this.shareBtn]
        .filter(Boolean)
        .forEach((btn) => {
          const clone = btn.cloneNode(true);
          clone.removeAttribute('id');
          clone.addEventListener('click', (ev) => {
            ev.stopPropagation();
            btn.click();
            if (this.popoverEl) this.popoverEl.hidden = true;
          });
          this.popoverEl.appendChild(clone);
        });
      this.popoverEl.dataset.populated = '1';
    }
    this.moreBtn?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.onSelectSound?.();
      if (this.popoverEl) this.popoverEl.hidden = !this.popoverEl.hidden;
    });
    document.addEventListener('click', (ev) => {
      if (this.popoverEl && !this.popoverEl.hidden && !ev.target.closest('#mobile-tools-popover') && !ev.target.closest('#btn-more-tools')) {
        this.popoverEl.hidden = true;
      }
    });
    this.mobileLogoBtn?.addEventListener('click', () => {
      document.getElementById('brand-logo-btn')?.click();
    });
    this.render(store.state);
  }

  setInstallAvailable(canInstall) {
    if (this.installBtn) this.installBtn.hidden = !canInstall;
  }

  setGpsLoading(loading) {
    if (!this.gpsBtn) return;
    this.gpsBtn.disabled = Boolean(loading);
    const label = this.gpsBtn.querySelector('span:last-child');
    if (label) label.textContent = loading ? 'Locating...' : 'My Location';
  }

  showToast(message) {
    let toast = document.getElementById('atmos-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'atmos-toast';
      toast.className = 'glass-pill';
      Object.assign(toast.style, {
        position: 'fixed',
        top: '22px',
        left: '50%',
        transform: 'translate(-50%, -10px)',
        zIndex: '90',
        padding: '8px 16px',
        borderRadius: '999px',
        fontSize: '12.5px',
        color: '#ffffff',
        opacity: '0',
        pointerEvents: 'none',
        transition: 'opacity 0.25s ease, transform 0.25s ease'
      });
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translate(-50%, 0)';
    });

    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translate(-50%, -10px)';
    }, 2600);
  }

  setVoiceSpeaking(isSpeaking) {
    this.voiceBtn?.classList.toggle('is-active', Boolean(isSpeaking));
  }

  renderAvatar(avatarSrc) {
    if (!this.profileBtn) return;
    const hasCustomPhoto =
      typeof avatarSrc === 'string' &&
      (avatarSrc.startsWith('data:image/') || /^https?:\/\//i.test(avatarSrc));

    if (!hasCustomPhoto) {
      this.profileBtn.innerHTML = AVATAR_SVG_MARKUP;
      return;
    }

    let img = this.profileBtn.querySelector('img');
    if (!img) {
      img = document.createElement('img');
      img.alt = 'User Avatar';
      this.profileBtn.innerHTML = '';
      this.profileBtn.appendChild(img);
    }

    img.onerror = () => {
      if (this.profileBtn) this.profileBtn.innerHTML = AVATAR_SVG_MARKUP;
    };
    img.src = avatarSrc;
  }

  render(state = store.state, computedAlerts = null) {
    const city = store.getActiveCity?.();
    const alerts = computedAlerts ?? state?.liveData?.[city?.id]?.alerts ?? [];
    const alertCount = alerts.length;

    if (this.alertsBadge) {
      this.alertsBadge.hidden = alertCount === 0;
      this.alertsBadge.textContent = String(alertCount);
    }

    if (this.bannerEl && this.bannerTextEl) {
      const topAlert = alerts[0];
      const msg = topAlert ? `${topAlert.title} — ${topAlert.detail}` : '';
      if (topAlert && msg !== this.dismissedAlertKey) {
        this.bannerTextEl.textContent = msg;
        this.bannerEl.hidden = false;
      } else {
        this.bannerEl.hidden = true;
      }
    }

    this.renderAvatar(state?.profile?.avatar);
    if (this.mobileGreetingEl) {
      const hour = new Date().getHours();
      const greet = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
      this.mobileGreetingEl.textContent = greet + ', ' + (state?.profile?.name || 'Sidhu');
    }

    const audio = state?.preferences?.audio || {};
    const musicActive = Boolean(audio.masterOn && (audio.musicOn ?? true));
    this.musicBtn?.classList.toggle('is-active', musicActive);
    this.musicBtn?.style.setProperty('opacity', musicActive ? '1' : '0.55');
  }
}