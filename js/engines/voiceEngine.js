import { formatTemp, formatWind } from '../utils/formatters.js';
import { getConditionLabel } from '../utils/weatherCopy.js';

/**
 * ATMOS PRO — Realistic Neural Voice Weather Briefing Engine
 * - Resilient Urdu fallback chain: ur-PK -> ur -> hi-IN -> system default
 * - Natural Urdu/Hinglish phrasing for clear TTS pronunciation
 */

export class VoiceEngine {
  constructor() {
    this.isSpeaking = false;
    this.preferredVoices = [
      'Microsoft Aria Online (Natural)',
      'Microsoft Jenny Online (Natural)',
      'Microsoft Guy Online (Natural)',
      'Google UK English Female',
      'Google US English',
      'Samantha'
    ];
  }

  stop() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking = false;
  }

  pickBestVoice(lang = 'en-US') {
    const voices = window.speechSynthesis?.getVoices() || [];
    if (!voices.length) return null;

    if (lang === 'ur-PK' || lang === 'ur' || lang === 'hi-IN') {
      const candidates = ['ur-PK', 'ur', 'hi-IN', 'hi'];
      for (const code of candidates) {
        const lower = code.toLowerCase();
        const natural = voices.find(
          (v) => v.lang.toLowerCase().startsWith(lower) && /natural|neural|google|microsoft/i.test(v.name)
        );
        if (natural) return natural;

        const match = voices.find((v) => v.lang.toLowerCase().startsWith(lower));
        if (match) return match;
      }
      return voices[0];
    }

    for (const target of this.preferredVoices) {
      const found = voices.find((v) => v.name.includes(target));
      if (found) return found;
    }

    const exact = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase());
    if (exact) return exact;

    const prefix = lang.split('-')[0].toLowerCase();
    return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || voices[0];
  }

  buildBriefingText(city, data, prefs) {
    const current = data.current;
    const today = data.daily14\u00B0.[0] || {};
    const condition = getConditionLabel(current.code).toLowerCase();
    const temp = formatTemp(current.temp, prefs.units.temp);
    const wind = formatWind(current.windSpeed, prefs.units.wind);
    const rainChance = today.precipProb ?? 0;

    if (prefs.voiceLang === 'ur-PK' || prefs.voiceLang === 'hi-IN') {
      const advice =
        rainChance >= 40
          ? 'Barish ka imkan hai, bahar nikalte waqt chhatri saath rakhein.'
          : current.temp <= 12
            ? 'Thand mehsoos ho sakti hai, garam jacket pehen lein.'
            : 'Mausam behtareen hai, safar ke liye acha waqt hai.';

      return `Aaj ${city.name} ka darja hararat ${temp} degree hai, aur mausam ${condition} hai. Hawa ki raftar ${wind}, nami ${current.humidity} percent, aur barish ka imkan ${rainChance} percent hai. ${advice}`;
    }

    const advice =
      rainChance >= 40
        ? 'Pack an umbrella and allow extra time for your commute.'
        : current.temp <= 12
          ? 'Consider wearing a warm layered jacket before heading out.'
          : 'Great conditions for outdoor plans today.';

    return `Good day. In ${city.name}, it is currently ${temp} with ${condition}. Winds are blowing at ${wind}, humidity is ${current.humidity} percent, and there is a ${rainChance} percent chance of rain today. ${advice}`;
  }

  speakBriefing(city, data, prefs, { onStateChange } = {}) {
    if (!city || !data?.current || !('speechSynthesis' in window)) return;

    this.stop();
    const isUrduMode = prefs.voiceLang === 'ur-PK' || prefs.voiceLang === 'hi-IN';
    const text = this.buildBriefingText(city, data, prefs);

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = this.pickBestVoice(prefs.voiceLang);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = isUrduMode ? 'hi-IN' : 'en-US';
    }

    utterance.rate = isUrduMode ? 0.92 : 0.96;
    utterance.pitch = 1.0;
    utterance.volume = prefs.audio?.masterOn ? (prefs.audio?.voiceVol ?? 0.9) : 0;

    const finish = () => {
      this.isSpeaking = false;
      onStateChange?.(false);
    };

    utterance.onstart = () => {
      this.isSpeaking = true;
      onStateChange?.(true);
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    window.speechSynthesis.speak(utterance);
  }
}