/**
 * ATMOS PRO — Smart AI Daily Briefing, Lifestyle Insights & Severe Alert Evaluator
 * Exports `generateLifestyleInsights` (for `modals.js`), `buildLifestyleBriefing`,
 * and `evaluateSevereAlerts` so all UI modules share one contract.
 */

export function buildLifestyleBriefing({ city, data, lang = 'en-US' } = {}) {
  const isUrdu = /^ur/i.test(lang);
  const current = data?.current || {};
  const hourly = data?.hourly || [];
  const aqi = Number(data?.aqi?.usAqi ?? 0);
  const uv = Number(current.uvIndex ?? 0);
  const wind = Number(current.windSpeed ?? 0);
  const temp = Math.round(current.temperature ?? 0);

  const peakRainHour = hourly.slice(0, 12).reduce((best, item) => {
    if (!best || (item.precipProb ?? 0) > (best.precipProb ?? 0)) return item;
    return best;
  }, null);

  const notes = [];

  if (aqi >= 150) {
    notes.push(
      isUrdu
        ? `Aaj AQI kharab hai (${aqi}), bahar mask pehnein aur lambi sair kam rakhein.`
        : `Air quality is unhealthy (AQI ${aqi}); wear a mask outdoors and limit prolonged exertion.`
    );
  } else if (aqi >= 101) {
    notes.push(
      isUrdu
        ? `AQI sensitive groups ke liye darmiyana hai (${aqi}).`
        : `Moderate-to-sensitive air quality (AQI ${aqi}); ventilate indoors during peak traffic.`
    );
  }

  if (peakRainHour && peakRainHour.precipProb >= 45) {
    notes.push(
      isUrdu
        ? `${peakRainHour.label} ke qareeb barish ka imkan (${peakRainHour.precipProb}%), umbrella saath rakhein.`
        : `Rain chance peaks around ${peakRainHour.label} (${peakRainHour.precipProb}%); keep an umbrella handy.`
    );
  }

  if (wind >= 35) {
    notes.push(
      isUrdu
        ? `Tez hawa (${Math.round(wind)} km/h) chal rahi hai, bike aur travel mein ehtiyat karein.`
        : `Strong gusts (${Math.round(wind)} km/h) expected; take extra care while riding or driving.`
    );
  }

  if (temp >= 40) {
    notes.push(
      isUrdu
        ? `Shadeed garmi (${temp}\u00B0), paani zyada piein aur dopahar mein dhoop se bachein.`
        : `Extreme heat (${temp}\u00B0); hydrate frequently and avoid midday sun exposure.`
    );
  } else if (uv >= 7) {
    notes.push(
      isUrdu
        ? `UV index high hai (UV ${uv.toFixed(1)}), sunscreen aur sunglasses istemal karein.`
        : `High UV exposure (UV ${uv.toFixed(1)}); use SPF protection and eyewear.`
    );
  }

  if (!notes.length) {
    notes.push(
      isUrdu
        ? `${city?.name || 'Is shehar'} mein mausam kaafi mozoon hai; outdoor kaam aur walk ke liye acha waqt hai.`
        : `Conditions in ${city?.name || 'this location'} are balanced for outdoor plans and commutes.`
    );
  }

  return notes.slice(0, 2).join(' ');
}

export function generateLifestyleInsights({ city, data, lang = 'en-US' } = {}) {
  const current = data?.current || {};
  const hourly = data?.hourly || [];
  const aqi = Number(data?.aqi?.usAqi ?? 42);
  const uv = Number(current.uvIndex ?? 3);
  const wind = Number(current.windSpeed ?? 12);
  const humidity = Number(current.humidity ?? 60);
  const temp = Number(current.temperature ?? 22);

  const maxRainProb = hourly.slice(0, 12).reduce(
    (max, h) => Math.max(max, Number(h.precipProb ?? 0)),
    Number(current.precipProb ?? 0)
  );

  const insights = [
    {
      id: 'briefing',
      title: 'Daily Briefing',
      status: aqi >= 150 ? 'Caution' : 'Active',
      summary: buildLifestyleBriefing({ city, data, lang })
    },
    {
      id: 'clothing',
      title: 'Clothing & Gear',
      status: maxRainProb >= 45 ? 'Umbrella' : temp < 15 ? 'Layered' : 'Light',
      summary:
        maxRainProb >= 45
          ? `Carry a waterproof shell or umbrella (${maxRainProb}% peak rain chance).`
          : temp < 15
            ? 'Wear a wind-resistant jacket for cooler mornings and evenings.'
            : 'Breathable layers work well; keep sunglasses handy.'
    },
    {
      id: 'air-health',
      title: 'Air & Respiratory',
      status: aqi >= 150 ? 'Mask Needed' : aqi >= 101 ? 'Sensitive' : 'Clear',
      summary:
        aqi >= 150
          ? `AQI ${aqi} — use an N95 mask outdoors and keep indoor air recirculating.`
          : `AQI ${aqi} • Humidity ${Math.round(humidity)}% • UV ${uv.toFixed(1)}.`
    },
    {
      id: 'commute',
      title: 'Commute & Wind',
      status: wind >= 35 ? 'Gusty' : 'Smooth',
      summary:
        wind >= 35
          ? `Gusts near ${Math.round(wind)} km/h; allow extra braking distance.`
          : `Steady winds around ${Math.round(wind)} km/h with normal visibility.`
    }
  ];

  return {
    headline: buildLifestyleBriefing({ city, data, lang }),
    insights
  };
}

export function evaluateSevereAlerts({ city, data } = {}) {
  const alerts = [...(data?.alerts || [])];
  const current = data?.current || {};
  const aqi = Number(data?.aqi?.usAqi ?? 0);
  const wind = Number(current.windSpeed ?? 0);
  const temp = Number(current.temperature ?? 0);
  const code = Number(current.weatherCode ?? 0);

  if (aqi >= 150) {
    alerts.unshift({
      id: 'auto-smog-aqi',
      severity: aqi >= 200 ? 'Extreme' : 'Severe',
      title: `Smog / Unhealthy Air (AQI ${aqi})`,
      detail: `Air quality in ${city?.name || 'area'} exceeds safe limits. Wear an N95 mask outdoors.`
    });
  }

  if (wind >= 40) {
    alerts.unshift({
      id: 'auto-wind-gust',
      severity: 'Moderate',
      title: `High Wind Gusts (${Math.round(wind)} km/h)`,
      detail: `Strong winds active near ${city?.name || 'area'}.`
    });
  }

  if (temp >= 40) {
    alerts.unshift({
      id: 'auto-heatwave',
      severity: 'Severe',
      title: `Heatwave Advisory (${Math.round(temp)}\u00B0)`,
      detail: `Extreme heat conditions recorded in ${city?.name || 'area'}.`
    });
  }

  if ([95, 96, 99].includes(code)) {
    alerts.unshift({
      id: 'auto-thunderstorm',
      severity: 'Severe',
      title: 'Thunderstorm & Lightning Warning',
      detail: `Active convective storm cells detected near ${city?.name || 'area'}.`
    });
  }

  return alerts;
}