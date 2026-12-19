// js/api/rainViewer.js
import { API_ENDPOINTS } from '../config.js';

export async function fetchRainViewerFrames() {
  const res = await fetch(API_ENDPOINTS.rainViewer);
  if (!res.ok) throw new Error(`RainViewer API error: ${res.status}`);
  const data = await res.json();
  const host = data.host || 'https://tilecache.rainviewer.com';
  const past = data.radar?.past || [];
  const nowcast = data.radar?.nowcast || [];

  return [...past, ...nowcast].map((frame) => ({
    time: frame.time,
    tileUrl: `${host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`
  }));
}