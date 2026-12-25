# Mechanics & Physics Reference

## 1. Two-Node Vernier Caliper
- Range: `0.00 mm` to `40.00 mm`
- Scale mapping: `16.5 px / mm` (660 px precision beam in the 1280×720 virtual arena)
- Node **A** (Fixed Brass Jaw): anchored reference plane (`x = 356`)
- Node **B** (Movable Cyan Jaw): slides continuously with keyboard, buttons, or pointer drag
- Measurement validation uses numerical distance:
  `|measuredMm - partWidthMm| <= toleranceMm`

## 2. Sorting Categories
### 3-Bay Schema (Phases P01–P12)
- `[1] SMALL (S)`: `0–13.99 mm`
- `[2] MEDIUM (M)`: `14–25.99 mm`
- `[3] LARGE (L)`: `26–40 mm`

### 4-Bay Schema (Phases P13–P20)
- `[1] MICRO`: `0–11.99 mm`
- `[2] STANDARD`: `12–20.99 mm`
- `[3] HEAVY`: `21–29.99 mm`
- `[4] ULTRA`: `30–40 mm`

## 3. Room Friction States
| State | Jaw Acceleration | Max Speed | Damping | Part Slide Speed |
| :--- | :---: | :---: | :---: | :---: |
| **Calm Cove** | 40 | 12.5 mm/s | 8.2 | 360 px/s |
| **High-Friction** | 22 | 6.2 mm/s | 13.0 | 195 px/s |
| **Zero-Friction** | 62 | 20.0 mm/s | 2.4 | 640 px/s |

## 4. Moon-Tide Eddies
- Eddies sweep across the sorting corridor on sinusoidal paths.
- Before blocking the sorting route, a pulsing dashed warning corridor alerts the player with a dual-ping sonar chime.
- In Act III (P15–P20), an active tug eddy softly pulls unlocked jaws toward its center — lock promptly once aligned!

## 5. Combo Streak Scoring
- Consecutive valid locks and correct sorts build a live combo streak.
- Streak bonus multiplies precision and sort points up to `+50%` (at 5×+ streak).
- Best streak is saved persistently in `localStorage`.
