/**
 * ATMOS PRO — Smart Lifestyle AI Insights Engine
 * Generates actionable scores & advice for Outfit/Umbrella, Travel/Commute,
 * Car Wash/Laundry, Stargazing, Outdoor Sports, and Gardening/Soil Moisture.
 */

export function generateLifestyleInsights(data) {
  if (!data?.current) return [];
  const c = data.current;
  const today = data.daily14?.[0] || {};
  const rainProb = today.precipProb ?? 0;
  const isStorm = [95, 96, 99].includes(c.code);
  const isRain = [51, 53, 55, 61, 63, 65, 80, 81, 82].includes(c.code) || rainProb >= 45;

  // 1. Outfit & Umbrella Advisor
  let outfit = 'Light breathable layers.';
  if (c.temp <= 8) outfit = 'Heavy coat, scarf, and warm layers.';
  else if (c.temp <= 16) outfit = 'Light jacket or hoodie over a tee.';
  else if (c.temp >= 30) outfit = 'Loose cotton clothing, sunglasses, and hydration.';
  if (isRain || isStorm) outfit += ' Carry a sturdy umbrella.';

  // 2. Travel & Commute Safety Score (0-100)
  let travelScore = 95;
  if (isStorm) travelScore -= 45;
  else if (isRain) travelScore -= 22;
  if (c.visibilityKm < 3) travelScore -= 28;
  if (c.windSpeed >= 35) travelScore -= 18;
  travelScore = Math.max(15, travelScore);

  // 3. Car Wash & Laundry Drying Index
  const dryScore = isRain || isStorm ? 'Poor' : c.humidity > 78 ? 'Slow' : 'Ideal';
  const dryNote =
    dryScore === 'Ideal'
      ? 'Great day for laundry and a car wash.'
      : dryScore === 'Slow'
        ? 'High humidity will slow outdoor drying.'
        : 'Hold off — rain or storm clouds expected.';

  // 4. Stargazing Night-Sky Clarity Score
  const starScore = Math.max(5, Math.round(100 - c.cloudCover * 0.85 - (c.visibilityKm < 5 ? 25 : 0)));
  const starNote =
    starScore >= 75
      ? 'Crisp skies — ideal for stargazing.'
      : starScore >= 45
        ? 'Partly obscured by drifting clouds.'
        : 'Overcast or hazy visibility tonight.';

  // 5. Outdoor Sports & Running Finder
  const runScore =
    !isStorm && !isRain && c.temp >= 10 && c.temp <= 28 && c.windSpeed < 30 ? 'Optimal' : 'Caution';
  const runNote =
    runScore === 'Optimal'
      ? 'Comfortable temp & wind for running.'
      : 'Consider indoor training due to weather.';

  // 6. Gardening & Soil-Moisture Tip
  const gardenNote =
    rainProb >= 50
      ? 'Skip watering today — natural rainfall expected.'
      : c.temp >= 28 && c.humidity < 45
        ? 'Water deeply early morning or after sunset.'
        : 'Moderate evaporation — light watering as needed.';

  return [
    { id: 'outfit', title: 'Outfit & Umbrella', value: rainProb >= 40 ? 'Umbrella' : 'Clear', note: outfit },
    { id: 'travel', title: 'Commute Safety', value: `${travelScore}/100`, note: travelScore >= 75 ? 'Clear roads & visibility.' : 'Allow extra travel time.' },
    { id: 'dry', title: 'Car Wash & Laundry', value: dryScore, note: dryNote },
    { id: 'stars', title: 'Stargazing Clarity', value: `${starScore}%`, note: starNote },
    { id: 'sports', title: 'Outdoor Running', value: runScore, note: runNote },
    { id: 'garden', title: 'Gardening Tip', value: rainProb >= 50 ? 'Skip Water' : 'Water', note: gardenNote }
  ];
}