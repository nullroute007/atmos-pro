<div align="center">
  <img src="assets/seo/og-preview.jpg" alt="ATMOS PRO Spatial Weather Dashboard" width="100%" />

  # ATMOS PRO — Spatial Glassmorphism Weather & Telemetry Dashboard

  **A 60fps frosted-glass atmospheric web application featuring a 3D Canvas particle intro, procedural Web Audio soundscapes, neural voice weather briefings, live precipitation radar, and 50+ meteorological tools.**

  [![Live Demo](https://shields.iobadge/Live_Demo-Online-00e5ff?style=for-the-badge)](https://nullroute007.github.io/atmos-pro/)
  [![License: MIT](https://shields.iobadge/License-MIT-22c55e?style=for-the-badge)](LICENSE)
  [![Zero Dependencies](https://shields.iobadge/Architecture-Zero_Dependencies-38bdf8?style=for-the-badge)](#system-architecture)
  [![PWA Ready](https://shields.iobadge/PWA-Offline_Ready-a855f7?style=for-the-badge)](https://nullroute007.github.io/atmos-pro/)
</div>

---

## Live Preview & Interactive Showcase

- **Live Web App:** [Launch ATMOS PRO Dashboard](https://nullroute007.github.io/atmos-pro/)
- **Zero API Key Setup:** Runs out-of-the-box using Open-Meteo, Air Quality, Geocoding, and RainViewer public endpoints.

---

## Feature Breakdown (50+ Pro Capabilities)

| Module | Key Features Included |
| :--- | :--- |
| **3D Cinematic Intro** | 60fps HTML5 Canvas 3D wireframe globe, volumetric particle vortex, staggered frosted-glass card reveal, and odometer telemetry counters. |
| **Spatial Audio Engine** | Real-time Web Audio API procedural synthesizer generating dynamic wind gusts, rainfall, distant thunder, and warm lo-fi ambient chords with dedicated mixer sliders. |
| **Neural Voice Briefing** | Natural speech synthesis delivering weather summaries and lifestyle advice in **English (en-US)** and **Urdu/Hindi (ur-PK / hi-IN)**. |
| **Live Radar & Maps** | Interactive Leaflet.js map layered with RainViewer animated precipitation radar, cloud cover, and wind vectors. |
| **Air Quality & Astronomy** | Live AQI, PM2.5, PM10, Ozone, Grass/Tree/Weed pollen tracker, solar sunrise/sunset arc, moon illumination %, and Golden Hour calculator. |
| **Customization & PWA** | 500+ auto-rotating weather-matched HD backdrops, custom user avatar & greeting, drag-and-drop city cards, PNG snapshot export, and offline Service Worker. |

---

## System Architecture

    atmos-pro/
    ├── index.html              # Semantic DOM shell, SEO/OpenGraph tags, Service Worker registration
    ├── manifest.json           # PWA standalone install manifest
    ├── sw.js                   # Offline-first static asset cache & network-first API strategy
    ├── styles/                 # Modular CSS tokens (glassmorphism, 3D intro, SVG wave graph, responsive)
    └── js/
        ├── api/                # Open-Meteo, Air Quality, Geocoding & RainViewer services
        ├── engines/            # 3D Intro, Web Audio Synth, Neural Voice, Dynamic Backdrop & PNG Export
        ├── ui/                 # Hero view, SVG wave curve, Radar map, AQI lab, 14-day view & Settings
        └── utils/              # Unit formatters, astronomy math & AI lifestyle advisor

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| **S** | Open Global City Search |
| **M** | Switch to Live Precipitation Radar Map |
| **V** | Play / Stop Neural Voice Briefing |
| **F** | Toggle Fullscreen Focus Mode |
| **Left / Right** | Navigate 6-Day Temperature Wave Graph |

---

## Quick Start

    git clone https://github.com/nullroute007/atmos-pro.git
    cd atmos-pro
    python -m http.server 8080

Open http://localhost:8080 in any modern browser.

## License
Distributed under the **MIT License**. Created by [@nullroute007](https://github.com/nullroute007/atmos-pro).
