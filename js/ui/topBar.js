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
    onSelectSound, onOpenModal, onVoiceBriefing, onNextBackdrop,
    onToggleMusic, onUseMyLocation, onInstallApp, onShareSnapshot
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
    this.musicBtn = document.getElementById('btn-music');
    this.voiceBtn = document.getElementById('btn-voice');
    this.shareBtn = document.getElementById('btn-share-card');
    this.profileBtn = document.getElementById('top-avatar-btn');
    this.moreBtn = document.getElementById('btn-more-tools');
    this.mobileGreetingEl = document.getElementById('mobile-brand-greeting');
    this.mobileLogoBtn = document.getElementById('mobile-brand-logo');
    this.popoverEl = document.getElementById('mobile-tools-popover');

    this.bannerEl = document.getElementById('severe-alert-banner');
    this.bannerTextEl = document.getElementById('severe-alert-text');
    this.bannerDetailsBtn = document.getElementById('severe-alert-details');
    this.bannerDismissBtn = document.getElementById('severe-alert-dismiss');

    this.dismissedAlertKey = null;
    this.toastTimer = null;
  }

  init() {
    if (this.popoverEl && !this.popoverEl.dataset.populated) {
      [this.addCityBtn, this.alertsBtn, this.musicBtn, this.voiceBtn, this.nextBgBtn, this.shareBtn, this.installBtn]
        .filter(Boolean)
        .forEach((btn) => {
          const clone = btn.cloneNode(true);
          clone.removeAttribute('id');
          clone.hidden = false;
          clone.addEventListener('click', (ev) => {
            ev.stopPropagation();
            btn.click();
            if (this.popoverEl) this.popoverEl.hidden = true;
          });
          this.popoverEl.appendChild(clone);
        });
      this.popoverEl.dataset.populated = '1';
    }

    document.addEventListener('click', (e) => {
      const target = e.target.closest(
        '#btn-gps-location, #btn-install-app, #btn-next-bg, #btn-add-city, #btn-search, #btn-alerts, #btn-music, #btn-voice, #btn-share-card, #top-avatar-btn, #btn-more-tools, #severe-alert-details, #severe-alert-dismiss, #mobile-brand-logo'
      );
      if (!target) {
        if (this.popoverEl && !this.popoverEl.hidden && !e.target.closest('#mobile-tools-popover')) {
          this.popoverEl.hidden = true;
        }
        return;
      }

      this.onSelectSound?.();
      switch (target.id) {
        case 'btn-gps-location': this.onUseMyLocation?.(); break;
        case 'btn-install-app': this.onInstallApp?.(); break;
        case 'btn-next-bg': {
          const info = this.onNextBackdrop?.();
          this.showToast(`Backdrop: ${info?.theme ? `${info.theme} #${info.index}` : 'Updated'}`);
          break;
        }
        case 'btn-add-city': this.onOpenModal?.('addCity'); break;
        case 'btn-search': this.onOpenModal?.('search'); break;
        case 'btn-alerts':
        case 'severe-alert-details': this.onOpenModal?.('alerts'); break;
        case 'severe-alert-dismiss':
          this.dismissedAlertKey = this.bannerTextEl?.textContent || '';
          if (this.bannerEl) this.bannerEl.hidden = true;
          break;
        case 'btn-music': this.onToggleMusic?.(); break;
        case 'btn-voice': this.onVoiceBriefing?.(); break;
        case 'btn-share-card': this.onShareSnapshot?.(); break;
        case 'top-avatar-btn': this.onOpenModal?.('profile'); break;
        case 'btn-more-tools':
          if (this.popoverEl) this.popoverEl.hidden = !this.popoverEl.hidden;
          break;
        case 'mobile-brand-logo':
          document.getElementById('brand-logo-btn')?.click();
          break;
      }
    });

    this.render(store.state);
  }

  setInstallAvailable() {
    if (this.installBtn) this.installBtn.hidden = false;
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
        position: 'fixed', top: '20px', left: '50%', transform: 'translate(-50%, -8px)',
        zIndex: '120', padding: '8px 16px', fontSize: '12.5px', opacity: '0',
        pointerEvents: 'none', transition: 'opacity 0.25s ease, transform 0.25s ease'
      });
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    requestAnimationFrame(() => { toast.style.opacity = '1'; toast.style.transform = 'translate(-50%, 0)'; });
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translate(-50%, -8px)'; }, 2600);
  }

  setVoiceSpeaking(isSpeaking) { this.voiceBtn?.classList.toggle('is-active', Boolean(isSpeaking)); }

  renderAvatar(avatarSrc) {
    if (!this.profileBtn) return;
    const hasCustom = typeof avatarSrc === 'string' && (avatarSrc.startsWith('data:image/') || /^https?:\/\//i.test(avatarSrc));
    if (!hasCustom) { this.profileBtn.innerHTML = AVATAR_SVG_MARKUP; return; }
    let img = this.profileBtn.querySelector('img');
    if (!img) { img = document.createElement('img'); img.alt = 'User Avatar'; this.profileBtn.innerHTML = ''; this.profileBtn.appendChild(img); }
    img.onerror = () => { if (this.profileBtn) this.profileBtn.innerHTML = AVATAR_SVG_MARKUP; };
    img.src = avatarSrc;
  }

  render(state = store.state, computedAlerts = null) {
    const city = store.getActiveCity?.();
    const alerts = computedAlerts ?? state?.liveData?.[city?.id]?.alerts ?? [];
    if (this.alertsBadge) {
      this.alertsBadge.hidden = alerts.length === 0;
      this.alertsBadge.textContent = String(alerts.length);
    }
    if (this.bannerEl && this.bannerTextEl) {
      const topAlert = alerts[0];
      const msg = topAlert ? `${topAlert.title} — ${topAlert.detail}` : '';
      if (topAlert && msg !== this.dismissedAlertKey) { this.bannerTextEl.textContent = msg; this.bannerEl.hidden = false; }
      else { this.bannerEl.hidden = true; }
    }
    this.renderAvatar(state?.profile?.avatar);
    const hour = new Date().getHours();
    const greet = `${hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening'}, ${state?.profile?.name || 'Sidhu'}`;
    if (this.mobileGreetingEl) this.mobileGreetingEl.textContent = greet;
    const audio = state?.preferences?.audio || {};
    const musicActive = Boolean(audio.masterOn && (audio.musicOn ?? true));
    this.musicBtn?.classList.toggle('is-active', musicActive);
  }
}
