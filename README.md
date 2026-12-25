# TIDEPOOL-EDDY CALIPER

![TIDEPOOL-EDDY CALIPER Preview](assets/preview.svg)

A polished **20-phase underwater 2D adventure + mechanical puzzle game** built from scratch with **HTML5 Canvas, CSS3, and Vanilla JavaScript**.

- **Play Live (GitHub Pages):** https://sashmitha12.github.io/halcyon_caliper/
- **Repository:** https://github.com/Sashmitha12/halcyon_caliper

---

## Story & Gameplay

Step into the brass helmet of an underwater mechanical explorer operating the **Tidepool-Eddy Caliper** rig across sheltered ocean coves, moon-lit twilight trenches, and bioluminescent abyssal halls.

Measure incoming mechanical parts (`gear`, `shaft`, `gasket`, `turbine`, `flange`, `rotor`) with a real working **two-node vernier caliper** (`0.00–40.00 mm`), confirm exact tolerance matches, and sort each component into its matching tolerance bay while managing shifting room physics and swirling **Moon-Tide Eddies**.

---

## 20-Phase Campaign

| Act | Phases | Environment | Min Accuracy | Key Mechanics |
|-----|--------|-------------|--------------|---------------|
| **Level 1 · Sheltered Cove Training** | P01–P06 | Sunlit turquoise cove | **70%** | Full spec readout, beginner hints, introduces High-Friction (P05) & Zero-Friction (P06) |
| **Level 2 · Receding Moon-Tide** | P07–P14 | Twilight & moonlit cove | **80%** | Moving tide eddies with warning corridors, alternating friction, hidden exact specs (press `H` to peek), 4-bay sorting from P13 |
| **Act III · Abyssal Sovereign** | P15–P20 | Bioluminescent violet deep | **80%** | Dual & triple eddies, jaw-tug hazard, rapid friction shifts, razor tolerances down to `±0.04 mm`, grand finale Victory |

---

## Controls

### Desktop
| Control | Action |
|---------|--------|
| `←` / `→` (or `A` / `D`) | Adjust movable vernier jaw |
| `↑` / `↓` (or `W` / `S`) | Fine adjustment (`±0.05 mm`) |
| `SPACE` | Confirm / lock measurement |
| `ENTER` | Sort locked part into selected bin |
| `1` – `4` | Quick-select & sort into category bin |
| `TAB` | Cycle selected sorting container |
| `H` | Toggle hint / spec peek |
| `ESC` / `P` | Pause / Resume |
| `R` | Quick-restart current phase |
| `M` | Sound ON / OFF |
| **Mouse Drag** | Click & drag movable cyan jaw (Node B) directly on canvas |
| **Mouse Click** | Click any sorting container on canvas |

### Mobile / Touch
- Touch-drag the caliper jaw directly on the canvas
- Large precision nudge buttons (`−1.0`, `−0.2`, `FINE −`, `LOCK`, `FINE +`, `+0.2`, `+1.0`)
- Responsive touch sorting buttons across all viewports

---

## Room Friction System
- **HIGH-FRICTION:** Parts move slowly, caliper resistance is heavier, ultra-controlled stop with zero overshoot.
- **ZERO-FRICTION:** Parts glide quickly, caliper carriage becomes highly sensitive with momentum coasting — feather your fine taps!

---

## Project Structure

```text
HALCYON_CALIPER/
├── index.html          # Game shell, HUD, menus, 20-phase map, touch dock
├── styles.css          # Ocean glassmorphism theme & responsive layout
├── game.js             # Complete HTML5 Canvas engine, vernier physics, audio, 20 phases
├── assets/
│   ├── favicon.svg     # Caliper app icon
│   ├── caliper-icon.svg# Menu emblem
│   └── preview.svg     # README preview graphic
└── README.md
```

No backend, no paid APIs, and zero external dependencies — open `index.html` directly or deploy via GitHub Pages.

## Docs & Verification

- [20-Phase Reference Table](docs/PHASES.md)
- [Mechanics & Physics Reference](docs/MECHANICS.md)
- [GitHub Pages Deployment Guide](docs/DEPLOYMENT.md)
- [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [MIT License](LICENSE)

```bash
npm run check   # JS syntax check
npm test        # Validates all 20 phases, DOM IDs, CSS braces, and assets
```
