/**
 * ATMOS PRO — Astronomy & Solar Geometry Calculator
 * Computes Moon Phase & Illumination %, Sunrise/Sunset arc progress,
 * and Photography Golden Hour / Blue Hour windows.
 */

export function getMoonPhase(date = new Date()) {
  const synodicMonth = 29.53058867;
  // Known New Moon reference: Jan 6, 2000 18:14 UTC
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  const daysSince = (date.getTime() - knownNewMoon) / 86400000;
  const age = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
  const phaseRatio = age / synodicMonth;
  const illumination = Math.round((1 - Math.cos(phaseRatio * 2 * Math.PI)) * 50);

  let name = 'New Moon';
  if (phaseRatio >= 0.03 && phaseRatio < 0.22) name = 'Waxing Crescent';
  else if (phaseRatio >= 0.22 && phaseRatio < 0.28) name = 'First Quarter';
  else if (phaseRatio >= 0.28 && phaseRatio < 0.47) name = 'Waxing Gibbous';
  else if (phaseRatio >= 0.47 && phaseRatio < 0.53) name = 'Full Moon';
  else if (phaseRatio >= 0.53 && phaseRatio < 0.72) name = 'Waning Gibbous';
  else if (phaseRatio >= 0.72 && phaseRatio < 0.78) name = 'Last Quarter';
  else if (phaseRatio >= 0.78 && phaseRatio < 0.97) name = 'Waning Crescent';

  return { name, illumination, ageDays: +age.toFixed(1), phaseRatio };
}

export function getSolarProgress(sunriseIso, sunsetIso, now = new Date()) {
  if (!sunriseIso || !sunsetIso) {
    return { progress: 0.5, isDaylight: true, sunriseLabel: '06:00', sunsetLabel: '18:00' };
  }
  const sr = new Date(sunriseIso);
  const ss = new Date(sunsetIso);
  const total = ss.getTime() - sr.getTime();
  const elapsed = now.getTime() - sr.getTime();
  const progress = Math.max(0, Math.min(1, total > 0 ? elapsed / total : 0.5));
  const isDaylight = now >= sr && now <= ss;

  const fmt = (d) =>
    d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  return {
    progress,
    isDaylight,
    sunriseLabel: fmt(sr),
    sunsetLabel: fmt(ss)
  };
}

export function getGoldenAndBlueHours(sunriseIso, sunsetIso) {
  if (!sunriseIso || !sunsetIso) {
    return {
      morningGolden: '--',
      eveningGolden: '--',
      eveningBlue: '--'
    };
  }
  const sr = new Date(sunriseIso);
  const ss = new Date(sunsetIso);
  const addMin = (d, m) =>
    new Date(d.getTime() + m * 60000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

  return {
    morningGolden: `${addMin(sr, 0)} – ${addMin(sr, 55)}`,
    eveningGolden: `${addMin(ss, -55)} – ${addMin(ss, 0)}`,
    eveningBlue: `${addMin(ss, 0)} – ${addMin(ss, 35)}`
  };
}