import { store } from '../state.js';
import { IntroEngine } from '../engines/introEngine.js';
import { formatTemp, getWeatherIconSVG } from '../utils/formatters.js';

const SVG_W = 760;
const SVG_H = 150;
const PAD_Y_TOP = 28;
const PAD_Y_BOTTOM = 24;

export class WaveGraph {
  constructor({ onSelectSound } = {}) {
    this.tempsRow = document.getElementById('wave-temps-row');
    this.daysRow = document.getElementById('wave-days-row');
    this.areaPath = document.getElementById('wave-area-path');
    this.linePath = document.getElementById('wave-line-path');
    this.beam = document.getElementById('wave-vertical-beam');
    this.halo = document.getElementById('wave-node-halo');
    this.core = document.getElementById('wave-node-core');

    this.onSelectSound = onSelectSound;
    this.points = [];
  }

  render(state = store.state, { animateDraw = false, durationMs = 800 } = {}) {
    const city = store.getActiveCity();
    const data = state.liveData[city?.id];
    if (!data || !data.daily14\u00B0.length) return;

    const days = data.daily14.slice(0, 6);
    const activeIdx = Math.min(state.location.selectedDayIndex, days.length - 1);
    const unit = state.preferences.units.temp;

    // 1. Render top temperature + icon row
    if (this.tempsRow) {
      this.tempsRow.innerHTML = days
        .map((d, i) => {
          const isActive = i === activeIdx;
          return `
            <button type="button" class="wave-temp-item ${isActive ? 'is-active' : ''}" data-day-index="${i}">
              <span>${formatTemp(d.tempMid, unit)}</span>
              ${getWeatherIconSVG(d.code, true)}
            </button>
          `;
        })
        .join('');
    }

    // 2. Render bottom day labels row
    if (this.daysRow) {
      this.daysRow.innerHTML = days
        .map((d, i) => {
          const isActive = i === activeIdx;
          return `
            <button type="button" class="wave-day-btn ${isActive ? 'is-active' : ''}" data-day-index="${i}">
              ${d.dayName}
            </button>
          `;
        })
        .join('');
    }

    // Bind click listeners
    const bindSelect = (container) => {
      container?.querySelectorAll('[data-day-index]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.dayIndex);
          this.onSelectSound?.();
          store.setSelectedDay(idx);
        });
      });
    };
    bindSelect(this.tempsRow);
    bindSelect(this.daysRow);

    // 3. Compute cubic-bezier SVG coordinates
    const temps = days.map((d) => d.tempMid);
    const minT = Math.min(...temps);
    const maxT = Math.max(...temps);
    const span = Math.max(1, maxT - minT);

    const stepX = SVG_W / days.length;
    this.points = days.map((d, i) => {
      const x = stepX * i + stepX / 2;
      const norm = (d.tempMid - minT) / span;
      const y = SVG_H - PAD_Y_BOTTOM - norm * (SVG_H - PAD_Y_TOP - PAD_Y_BOTTOM);
      return { x, y };
    });

    const dLine = this.buildSmoothPath(this.points);
    const lastPt = this.points[this.points.length - 1];
    const firstPt = this.points[0];
    const dArea = `${dLine} L ${lastPt.x},${SVG_H} L ${firstPt.x},${SVG_H} Z`;

    this.linePath?.setAttribute('d', dLine);
    this.areaPath?.setAttribute('d', dArea);

    if (animateDraw && this.linePath) {
      IntroEngine.animateSvgWave(this.linePath, durationMs);
    }

    // 4. Position active glowing radial node & vertical beam
    this.updateActiveNode(activeIdx);
  }

  updateActiveNode(activeIdx) {
    const pt = this.points[activeIdx];
    if (!pt) return;
    this.beam?.setAttribute('x1', pt.x);
    this.beam?.setAttribute('x2', pt.x);
    this.halo?.setAttribute('cx', pt.x);
    this.halo?.setAttribute('cy', pt.y);
    this.core?.setAttribute('cx', pt.x);
    this.core?.setAttribute('cy', pt.y);
  }

  buildSmoothPath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return `M ${pts[0].x},${pts[0].y}`;

    let d = `M ${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midX = (p0.x + p1.x) / 2;
      d += ` C ${midX},${p0.y} ${midX},${p1.y} ${p1.x},${p1.y}`;
    }
    return d;
  }
}