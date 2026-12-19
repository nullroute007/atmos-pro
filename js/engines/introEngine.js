/**
 * ATMOS PRO — 5.0s 3D Canvas Weather Globe Intro Engine
 * Unified fast-boot flag (`atmos_skip_intro` + legacy `atmos_pro_skip_intro_v1`)
 * with safe DOM guards and hard failsafe teardown.
 */

const SKIP_INTRO_KEY = 'atmos_skip_intro';
const LEGACY_SKIP_KEY = 'atmos_pro_skip_intro_v1';

export class IntroEngine {
  constructor({ onUnlockAudio, onThunderCue, onWaveDraw, onComplete } = {}) {
    this.overlay = document.getElementById('intro-overlay');
    this.canvas = document.getElementById('intro-3d-canvas');
    this.shell = document.getElementById('app-shell');
    this.soundBtn = document.getElementById('intro-sound-btn');
    this.rememberCheckbox = document.getElementById('intro-skip-remember');
    this.skipBtn = document.getElementById('intro-skip-btn');
    this.logoBtn = document.getElementById('brand-logo-btn');
    this.lightningEl = document.querySelector('.bg-lightning-overlay');
    this.tipOrb = document.getElementById('wave-tip-orb');

    this.onUnlockAudio = onUnlockAudio;
    this.onThunderCue = onThunderCue;
    this.onWaveDraw = onWaveDraw;
    this.onComplete = onComplete;

    this.timers = [];
    this.failsafeId = null;
    this.rafId = null;
    this.isRunning = false;
    this.isDestroyed = false;
    this.startTime = 0;
    this.durationMs = 5000;
    this.particles = [];
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  static isFastBootEnabled() {
    try {
      return (
        localStorage.getItem(SKIP_INTRO_KEY) === 'true' ||
        localStorage.getItem(LEGACY_SKIP_KEY) === '1'
      );
    } catch {
      return false;
    }
  }

  static setFastBootEnabled(enabled) {
    try {
      localStorage.setItem(SKIP_INTRO_KEY, enabled ? 'true' : 'false');
      localStorage.setItem(LEGACY_SKIP_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }

  init() {
    if (this.rememberCheckbox) {
      this.rememberCheckbox.checked = IntroEngine.isFastBootEnabled();
      this.rememberCheckbox.addEventListener('change', () => {
        IntroEngine.setFastBootEnabled(this.rememberCheckbox.checked);
      });
    }

    this.soundBtn?.addEventListener('click', () => {
      try {
        this.onUnlockAudio?.();
        if (this.soundBtn) {
          this.soundBtn.textContent = 'Sound Enabled';
          this.soundBtn.disabled = true;
        }
      } catch {
        // Ignore audio unlock errors
      }
    });

    this.skipBtn?.addEventListener('click', () => {
      if (this.rememberCheckbox?.checked) IntroEngine.setFastBootEnabled(true);
      this.destroy();
    });

    this.logoBtn?.addEventListener('click', () => this.play({ mode: 'replay' }));
  }

  clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
    if (this.failsafeId) {
      clearTimeout(this.failsafeId);
      this.failsafeId = null;
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  schedule(fn, delayMs) {
    const id = setTimeout(() => {
      try {
        fn();
      } catch (err) {
        console.error('ATMOS PRO intro timer error:', err);
        this.destroy();
      }
    }, delayMs);
    this.timers.push(id);
  }

  seedParticles(count = 150) {
    this.particles = Array.from({ length: count }, () => ({
      theta: Math.random() * Math.PI * 2,
      phi: Math.acos(2 * Math.random() - 1),
      radius: 110 + Math.random() * 245,
      speed: 0.004 + Math.random() * 0.012,
      size: 1 + Math.random() * 2.2,
      hue: Math.random() > 0.22 ? '103, 232, 249' : '253, 224, 71'
    }));
  }

  resizeCanvas() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render3DFrame(now) {
    if (!this.isRunning || this.isDestroyed) return;
    const elapsed = now - this.startTime;
    const progress = Math.min(1, elapsed / this.durationMs);
    const ctx = this.canvas?.getContext('2d');

    if (ctx) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      const zoomFactor =
        progress < 0.3
          ? 1
          : progress < 0.6
            ? 1 + ((progress - 0.3) / 0.3) * 1.45
            : 2.45 + ((progress - 0.6) / 0.4) * 1.85;

      const rotY = elapsed * 0.0009;
      const tiltX = 0.36 + Math.sin(elapsed * 0.0007) * 0.1;
      const globeR = Math.min(w, h) * 0.22 * zoomFactor;
      const alpha = progress > 0.7 ? Math.max(0, 1 - (progress - 0.7) / 0.3) : 1;

      const rayGrad = ctx.createRadialGradient(cx, cy, globeR * 0.1, cx, cy, Math.max(w, h) * 0.65);
      rayGrad.addColorStop(0, `rgba(103, 232, 249, ${(0.22 * alpha).toFixed(3)})`);
      rayGrad.addColorStop(0.55, `rgba(14, 116, 144, ${(0.08 * alpha).toFixed(3)})`);
      rayGrad.addColorStop(1, 'rgba(5, 10, 14, 0)');
      ctx.fillStyle = rayGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = alpha * 0.68;
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.58)';
      ctx.lineWidth = 1.15;

      for (let lat = -2; lat <= 2; lat++) {
        const yOff = (lat / 2.6) * globeR;
        const rLat = Math.sqrt(Math.max(0, globeR * globeR - yOff * yOff));
        ctx.beginPath();
        ctx.ellipse(0, yOff * Math.cos(tiltX), rLat, rLat * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let lon = 0; lon < 6; lon++) {
        const angle = rotY + (lon * Math.PI) / 3;
        const rx = Math.max(4, Math.abs(Math.cos(angle)) * globeR);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, globeR, 0.22, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      const fov = 560;
      for (const p of this.particles) {
        p.theta += p.speed;
        const x3 = p.radius * Math.sin(p.phi) * Math.cos(p.theta);
        const y3 = p.radius * Math.cos(p.phi) * Math.cos(tiltX);
        const z3 = p.radius * Math.sin(p.phi) * Math.sin(p.theta);
        const scale = fov / (fov + z3 + 320);
        if (scale <= 0) continue;

        const px = cx + x3 * scale * zoomFactor;
        const py = cy + y3 * scale * zoomFactor;
        const depthAlpha = Math.max(0.08, Math.min(0.95, scale * 0.85)) * alpha;

        ctx.fillStyle = `rgba(${p.hue}, ${depthAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.8, p.size * scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (progress < 1) {
      this.rafId = requestAnimationFrame((t) => this.render3DFrame(t));
    } else {
      this.destroy();
    }
  }

  play({ mode = 'full' } = {}) {
    this.overlay = document.getElementById('intro-overlay');
    if (!this.overlay && mode !== 'replay') {
      this.destroy();
      return;
    }

    if (this.prefersReducedMotion || (mode === 'full' && IntroEngine.isFastBootEnabled())) {
      this.schedule(() => this.destroy(), 250);
      return;
    }

    this.clearTimers();
    this.isDestroyed = false;
    this.isRunning = true;

    const scale = mode === 'replay' ? 0.55 : 1;
    this.durationMs = Math.round(5000 * scale);
    const t = (ms) => Math.round(ms * scale);

    if (!this.overlay) {
      const mount = document.createElement('div');
      mount.id = 'intro-overlay';
      mount.className = 'intro-overlay';
      mount.innerHTML = `<canvas id="intro-3d-canvas" class="intro-3d-canvas"></canvas>`;
      document.body.prepend(mount);
      this.overlay = mount;
      this.canvas = mount.querySelector('#intro-3d-canvas');
    }

    this.overlay.classList.remove('is-done');
    this.overlay.setAttribute('aria-hidden', 'false');
    this.overlay.style.setProperty('--intro-dur', `${this.durationMs}ms`);

    this.shell?.classList.remove('is-revealing');
    void this.shell?.offsetWidth;
    this.shell?.classList.add('is-revealing');

    this.resizeCanvas();
    this.seedParticles(150);
    this.startTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this.render3DFrame(now));

    this.schedule(() => {
      this.triggerLightningFlash();
      this.onThunderCue?.();
      this.logoBtn?.classList.add('is-pulsing');
    }, t(1850));

    this.schedule(() => this.logoBtn?.classList.remove('is-pulsing'), t(2950));
    this.schedule(() => this.overlay?.classList.add('is-done'), t(3350));

    this.schedule(() => {
      this.triggerTipOrb(t(1500));
      this.onWaveDraw?.({ durationMs: t(1500) });
    }, t(3500));

    this.failsafeId = setTimeout(() => this.destroy(), t(4500));
  }

  triggerTipOrb(durationMs = 1500) {
    if (!this.tipOrb) return;
    this.tipOrb.classList.remove('is-drawing');
    void this.tipOrb.offsetWidth;
    this.tipOrb.style.animationDuration = `${durationMs}ms`;
    this.tipOrb.classList.add('is-drawing');
    this.schedule(() => this.tipOrb?.classList.remove('is-drawing'), durationMs + 80);
  }

  triggerLightningFlash() {
    if (!this.lightningEl) return;
    this.lightningEl.animate(
      [
        { opacity: 0 },
        { opacity: 0.72, offset: 0.2 },
        { opacity: 0.1, offset: 0.45 },
        { opacity: 0.45, offset: 0.7 },
        { opacity: 0, offset: 1 }
      ],
      { duration: 600, easing: 'ease-out' }
    );
  }

  destroy() {
    if (this.isDestroyed) return;
    this.isDestroyed = true;
    this.isRunning = false;
    this.clearTimers();
    this.tipOrb?.classList.remove('is-drawing');
    this.shell?.classList.remove('is-revealing');
    document.getElementById('intro-overlay')?.remove();
    this.overlay = null;
    try {
      this.onWaveDraw?.({ durationMs: 0 });
    } catch (_) {}
    try {
      this.onComplete?.();
    } catch (_) {}
  }

  static animateOdometer(el, targetValue, { duration = 1100, suffix = '', decimals = 0 } = {}) {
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