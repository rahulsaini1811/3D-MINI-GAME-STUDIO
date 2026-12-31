# 3D Mini-Game Studio

Reusable 3D interactive mini-game starter studio built with React 19, Vite, TypeScript, Three.js, React Three Fiber, Drei, Postprocessing, GSAP, Framer Motion, React Spring Three, Zustand, Howler.js, Tailwind CSS, Lucide React, and Playwright.

## Quick Start

```powershell
# Development server (auto-opens browser)
npm.cmd run dev

# Production build & type check
npm.cmd run build

# Lint & formatting
npm.cmd run lint
npm.cmd run format:check

# Playwright end-to-end verification
npm.cmd run test:e2e
```

> **Note:** On Windows PowerShell where script execution policy restricts `npm.ps1`, use `npm.cmd` and `npx.cmd` instead.

## Project Structure

- `src/components/Characters/` — Stylized animated couple characters with click/wave interactions
- `src/components/Environment/` — NightSky, animated shader Ocean, Island, Trees & Flowers, Bench
- `src/components/Lighting/` — Performance-tuned moonlight & accent lighting
- `src/components/Effects/` — Fireworks particle system, ambient fireflies, selective Bloom/Vignette
- `src/components/Interactions/` — GSAP-transitioned OrbitControls CameraRig & mobile TouchControls
- `src/components/UI/` — Personalized banner, customizer drawer, buttons, 3D text, audio player, ErrorBoundary
- `src/scenes/` — Lazy-loaded worlds: `NewYearWorld`, `RomanticPark`, `TropicalIsland`
- `src/store/` — Zustand global state
- `src/hooks/` — Performance tier auto-detection & Howler.js audio hook
- `src/config/` — Quality tiers, camera presets, scene metadata
- `src/utils/` — Device checks, disposal helpers, math utilities
