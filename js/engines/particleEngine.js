/**
 * ATMOS PRO — 60fps Live Weather Particles Canvas Overlay
 * Renders slanted raindrops + splash ripples, drifting mist/fog,
 * twinkling + shooting stars at night, and snowflakes in freezing temps.
 */

export class ParticleEngine {
  constructor(canvasId = 'weather-particles-canvas') {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas?.getContext('2d') || null;
    this.enabled = true;
    this.mode = 'none'; // 'rain' | 'snow' | 'mist' | 'stars' | 'none'
    this.items = [];
    this.ripples = [];
    this.shootingStar = null;
    this.rafId = null;
    this.lastTime = 0;

    this.onResize = this.resize.bind(this);
  }

  init() {
    if (!this.canvas || !this.ctx) return;
    this.resize();
    window.addEventListener('resize', this.onResize);
    this.startLoop();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.ctx?.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  resolveMode(code = 0, isDay = true, humidity = 60, tempC = 20) {
    if ([95, 96, 99, 51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'rain';
    if ([71, 73, 75, 77, 85, 86].includes(code) || tempC <= 0) return 'snow';
    if ([45, 48].includes(code) || humidity >= 92) return 'mist';
    if (!isDay && [0, 1].includes(code)) return 'stars';
    return 'none';
  }

  updateWeather({ code = 0, isDay = true, humidity = 60, temp = 20, unit = 'C' }) {
    const tempC = unit === 'F' ? ((temp - 32) * 5) / 9 : temp;
    const nextMode = this.resolveMode(code, isDay, humidity, tempC);
    if (nextMode === this.mode && this.items.length) return;

    this.mode = nextMode;
    this.seed(nextMode);
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  seed(mode) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.ripples = [];

    if (mode === 'rain') {
      this.items = Array.from({ length: 120 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 12 + Math.random() * 14,
        speedY: 420 + Math.random() * 260,
        driftX: -85 - Math.random() * 55,
        alpha: 0.16 + Math.random() * 0.24
      }));
    } else if (mode === 'snow') {
      this.items = Array.from({ length: 85 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 3.2,
        speedY: 32 + Math.random() * 44,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.45
      }));
    } else if (mode === 'mist') {
      this.items = Array.from({ length: 18 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        rx: 140 + Math.random() * 200,
        ry: 38 + Math.random() * 56,
        speedX: 10 + Math.random() * 18,
        alpha: 0.04 + Math.random() * 0.06
      }));
    } else if (mode === 'stars') {
      this.items = Array.from({ length: 90 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.72,
        r: 0.7 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        speed: 1.4 + Math.random() * 2.2
      }));
    } else {
      this.items = [];
    }
  }

  startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.05, (now - (this.lastTime || now)) / 1000);
      this.lastTime = now;
      this.draw(dt, now / 1000);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  draw(dt, t) {
    if (!this.ctx || !this.enabled || this.mode === 'none') return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, w, h);

    if (this.mode === 'rain') {
      ctx.lineWidth = 1.1;
      for (const d of this.items) {
        d.x += d.driftX * dt;
        d.y += d.speedY * dt;

        ctx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.driftX * 0.025, d.y + d.len);
        ctx.stroke();

        if (d.y > h) {
          if (Math.random() < 0.25 && this.ripples.length < 28) {
            this.ripples.push({ x: d.x, y: h - 14 - Math.random() * 80, r: 1, alpha: 0.35 });
          }
          d.x = Math.random() * (w + 120);
          d.y = -20;
        }
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += 26 * dt;
        rp.alpha -= 0.75 * dt;
        if (rp.alpha <= 0) {
          this.ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(224, 242, 254, ${rp.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r * 2.1, rp.r * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (this.mode === 'snow') {
      for (const s of this.items) {
        s.phase += 1.5 * dt;
        s.x += Math.sin(s.phase) * 16 * dt;
        s.y += s.speedY * dt;
        ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.y > h + 10) {
          s.y = -10;
          s.x = Math.random() * w;
        }
      }
    } else if (this.mode === 'mist') {
      for (const m of this.items) {
        m.x += m.speedX * dt;
        if (m.x - m.rx > w) m.x = -m.rx;
        const grad = ctx.createRadialGradient(m.x, m.y, 6, m.x, m.y, m.rx);
        grad.addColorStop(0, `rgba(226, 232, 240, ${m.alpha})`);
        grad.addColorStop(1, 'rgba(226, 232, 240, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.mode === 'stars') {
      for (const st of this.items) {
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
        ctx.fillStyle = `rgba(255, 255, 255, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!this.shootingStar && Math.random() < 0.0025) {
        this.shootingStar = {
          x: Math.random() * w * 0.7,
          y: Math.random() * h * 0.3,
          vx: 460,
          vy: 165,
          life: 0.75
        };
      }
      if (this.shootingStar) {
        const ss = this.shootingStar;
        ss.x += ss.vx * dt;
        ss.y += ss.vy * dt;
        ss.life -= dt;
        ctx.strokeStyle = `rgba(224, 242, 254, ${Math.max(0, ss.life).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(ss.x - ss.vx * 0.14, ss.y - ss.vy * 0.14);
        ctx.stroke();
        if (ss.life <= 0) this.shootingStar = null;
      }
    }
  }
}