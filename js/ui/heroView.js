import { store } from '../state.js';
import { IntroEngine } from '../engines/introEngine.js';
import { buildLifestyleBriefing } from '../utils/lifestyleAdvisor.js';

function weatherGlyph(code = 0) {
  if ([95, 96, 99].includes(code)) return '⛈️';
  if ([61, 63, 65, 80, 81, 82].includes(code)) return '🌧️';
  if ([51, 53, 55].includes(code)) return '🌦️';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️';
  if ([45, 48].includes(code)) return '🌫️';
  if ([1, 2, 3].includes(code)) return '⛅';
  return '☀️';
}

export class HeroView {
  constructor() {
    this.greetingEl = document.getElementById('hero-greeting');
    this.headlineEl = document.getElementById('hero-headline');
    this.summaryEl = document.getElementById('hero-summary');
    this.aiBriefingEl = document.getElementById('ai-briefing-text');
    this.aiMetaEl = document.getElementById('ai-briefing-status');
    this.hourlyTrackEl = document.getElementById('hourly-timeline-track');
  }

  static getTimeGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  }

  renderHourlyTimeline(hourly = [], unit = 'C') {
    if (!this.hourlyTrackEl) return;
    const slice = hourly.slice(0, 24);
    if (!slice.length) {
      this.hourlyTrackEl.innerHTML = '';
      return;
    }

    this.hourlyTrackEl.innerHTML = slice
      .map((item) => {
        const pop = Math.max(0, Math.min(100, Number(item.precipProb ?? 0)));
        return `
          <div class="hourly-pill">
            <span class="hourly-pill-time">${item.label || '--:--'}</span>
            <span aria-hidden="true">${weatherGlyph(item.weatherCode)}</span>
            <span class="hourly-pill-temp">${Math.round(item.temp)}\u00B0${unit}</span>
            <div class="hourly-pop-bar"><div class="hourly-pop-fill" style="width:${pop}%"></div></div>
            <span class="hourly-pop-label">${pop}%</span>
          </div>
        `;
      })
      .join('');
  }

  render(state = store.state) {
    const city = store.getActiveCity();
    const data = state.liveData[city?.id];
    const greeting = HeroView.getTimeGreeting();
    const name = state.profile?.name || 'Sidhu';
    const unit = state.preferences?.units || 'C';

    const sidebarGreeting = document.getElementById('sidebar-greeting-label');
    const sidebarName = document.getElementById('sidebar-user-name');
    if (sidebarGreeting) sidebarGreeting.textContent = `${greeting},`;
    if (sidebarName) sidebarName.textContent = name;
    if (this.greetingEl) this.greetingEl.textContent = `${greeting}, ${name}`;

    if (!data?.current) return;

    const { current, daily, hourly } = data;
    const today = daily?.[0];
    const headline = current.headline || 'Storm with Heavy Rain';
    const words = headline.split(' ');
    const formattedHeadline =
      words.length >= 3
        ? `${words.slice(0, 2).join(' ')}<br />${words.slice(2).join(' ')}`
        : headline;

    if (this.headlineEl) this.headlineEl.innerHTML = formattedHeadline;

    const high = today ? Math.round(today.tempMax) : Math.round(current.temperature + 4);
    const wind = Math.round(current.windSpeed ?? 14);
    const rainChance = Math.round(today?.precipProb ?? current.precipProb ?? 35);
    const windUnit = unit === 'F' ? 'mph' : 'km/h';

    if (this.summaryEl) {
      this.summaryEl.textContent =
        `${current.condition}. High around ${high}\u00B0${unit}. ` +
        `Wind ${wind} ${windUnit}. Rain chance is ${rainChance}%, ` +
        `humidity ${Math.round(current.humidity ?? 65)}%.`;
    }

    const lang = state.preferences?.audio?.voiceLang || 'en-US';
    if (this.aiBriefingEl) {
      this.aiBriefingEl.textContent = buildLifestyleBriefing({ city, data, lang });
    }
    if (this.aiMetaEl) {
      this.aiMetaEl.textContent = `${city?.name || 'Local'} • ${lang.startsWith('ur') ? 'UR/EN' : 'EN'}`;
    }

    this.renderHourlyTimeline(hourly, unit);

    const tempTarget = Math.round(current.temperature);
    document.querySelectorAll('[data-hero-temp]').forEach((el) => {
      IntroEngine.animateOdometer(el, tempTarget, { suffix: `\u00B0${unit}`, duration: 900 });
    });
  }
}
;(() => {
  const orig = typeof HeroView !== 'undefined' ? HeroView.prototype.render : null;
  if (!orig) return;
  HeroView.prototype.render = function(state) {
    orig.call(this, state);
    const city = state?.cities?.find((c) => c.id === state?.activeCityId) || state?.cities?.[0];
    const d = state?.liveData?.[city?.id] || {};
    const unit = state?.preferences?.units || 'C';
    const tempEl = document.getElementById('hero-temp-readout');
    const cityEl = document.getElementById('hero-city-label');
    if (cityEl && city?.name) cityEl.textContent = city.name;
    if (tempEl && d?.current?.temperature != null) tempEl.textContent = Math.round(d.current.temperature) + '?' + unit;
  };
})();
