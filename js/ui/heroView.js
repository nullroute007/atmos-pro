import { store } from '../state.js';
import { getHeroHeadline, generateHeroSummary } from '../utils/weatherCopy.js';

export function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
}

export class HeroView {
  constructor() {
    this.headlineEl = document.getElementById('hero-headline');
    this.summaryEl = document.getElementById('hero-summary');
    this.heroGreetingEl = document.getElementById('hero-greeting');
    this.sidebarGreetingEl = document.getElementById('sidebar-greeting-label');
    this.sidebarNameEl = document.getElementById('sidebar-user-name');
  }

  renderGreeting(state = store.state) {
    const greeting = getTimeGreeting();
    const name = state.profile?.name || 'Sidhu';
    if (this.heroGreetingEl) this.heroGreetingEl.textContent = `${greeting}, ${name}`;
    if (this.sidebarGreetingEl) this.sidebarGreetingEl.textContent = `${greeting},`;
    if (this.sidebarNameEl) this.sidebarNameEl.textContent = name;
  }

  render(state = store.state) {
    this.renderGreeting(state);

    const city = store.getActiveCity();
    const data = state.liveData[city?.id];
    if (!data || !this.headlineEl || !this.summaryEl) return;

    const dayIdx = state.location.selectedDayIndex;
    const day = data.daily14?.[dayIdx] || data.daily14?.[0] || {};
    const current = data.current;

    const [line1, line2] = getHeroHeadline(day.code ?? current.code, current.isDay);
    this.headlineEl.innerHTML = `${line1}<br />${line2}`;
    this.summaryEl.textContent = generateHeroSummary(day, current, state.preferences.units);
  }
}