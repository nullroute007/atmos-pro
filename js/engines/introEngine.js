/**
 * ATMOS PRO — Non-Blocking 1.5s GPU Entrance Engine
 * Renders live weather immediately and animates glass cards + SVG wave in place.
 */

export class IntroEngine {
  constructor({ onUnlockAudio, onThunderCue, onWaveDraw, onComplete } = {}) {
    this.shell = document.getElementById('app-shell');
    this.logoBtn = document.getElementById('brand-logo-btn');
    this.lightningEl = document.querySelector('.bg-lightning-overlay');
    this.tipOrb = document.getElementById('wave-tip-orb');

    this.onUnlockAudio = onUnlockAudio;
    this.onThunderCue = onThunderCue;
    this.onWaveDraw = onWaveDraw;
    this.onComplete = onComplete;

    this.timerId = null;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  init() {
    this.logoBtn?.addEventListener('click', () => this.play({ mode: 'replay' }));
  }

  play({ mode = 'full' } = {}) {
    clearTimeout(this.timerId);
    const durationMs = this.prefersReducedMotion ? 0 : mode === 'replay' ? 1100 : 1500;

    if (!this.shell) {
      this.onComplete?.();
      return;
    }

    this.shell.classList.remove('is-entered');
    this.shell.classList.add('is-entering');
    void this.shell.offsetWidth;

    requestAnimationFrame(() => {
      this.shell?.classList.add('is-entered');
    });

    if (durationMs > 0) {
      this.onWaveDraw?.({ durationMs });
      this.triggerTipOrb(durationMs);
      this.timerId = setTimeout(() => this.destroy(), durationMs);
    } else {
      this.destroy();
    }
  }

  triggerTipOrb(durationMs = 1500) {
    if (!this.tipOrb) return;
    this.tipOrb.classList.remove('is-drawing');
    void this.tipOrb.offsetWidth;
    this.tipOrb.style.animationDuration = `${durationMs}ms`;
    this.tipOrb.classList.add('is-drawing');
    setTimeout(() => this.tipOrb?.classList.remove('is-drawing'), durationMs + 80);
  }

  triggerLightningFlash() {
    if (!this.lightningEl) return;
    this.lightningEl.animate(
      [
        { opacity: 0 },
        { opacity: 0.45, offset: 0.3 },
        { opacity: 0, offset: 1 }
      ],
      { duration: 420, easing: 'ease-out' }
    );
  }

  destroy() {
    clearTimeout(this.timerId);
    this.timerId = null;
    this.shell?.classList.remove('is-entering', 'is-revealing');
    this.shell?.classList.add('is-entered');
    try {
      this.onWaveDraw?.({ durationMs: 0 });
    } catch (_) {}
    try {
      this.onComplete?.();
    } catch (_) {}
  }

  static animateOdometer(el, targetValue, { duration = 800, suffix = '', decimals = 0 } = {}) {
    if (!el) return;
    const startValue = Number(el.dataset.odometerValue ?? targetValue);
    const endValue = Number(targetValue);
    if (Number.isNaN(endValue) || startValue === endValue) {
      el.textContent = `${endValue.toFixed(decimals)}${suffix}`;
      el.dataset.odometerValue = String(endValue);
      return;
    }
    const startTime = performance.now();
    const step = (now) => {
      const p = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${(startValue + (endValue - startValue) * eased).toFixed(decimals)}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
      else el.dataset.odometerValue = String(endValue);
    };
    requestAnimationFrame(step);
  }

  static animateSvgWave(pathEl, durationMs = 1500) {
    if (!pathEl || typeof pathEl.getTotalLength !== 'function') return;
    const length = pathEl.getTotalLength();
    if (!length) return;
    pathEl.style.transition = 'none';
    pathEl.style.strokeDasharray = `${length}`;
    pathEl.style.strokeDashoffset = `${length}`;
    void pathEl.getBoundingClientRect();
    pathEl.style.transition = `stroke-dashoffset ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    pathEl.style.strokeDashoffset = '0';
  }
}