# Contributing to TIDEPOOL-EDDY CALIPER

Thank you for helping improve **TIDEPOOL-EDDY CALIPER**!

## Development Workflow

1. Fork or branch from `main`.
2. Make focused changes inside `index.html`, `styles.css`, `game.js`, or `assets/`.
3. No build step is required — open `index.html` directly or serve locally with Node/Python.
4. Run verification before opening a pull request:
   ```bash
   npm run check
   npm test
   ```
5. Keep gameplay dependency-free (HTML5 Canvas, CSS3, Vanilla JavaScript) so GitHub Pages stays fast and self-contained.

## Adding or Tuning Phases

- Phase definitions live in the `PHASES` array in `game.js`.
- Keep every part width between `1.00 mm` and `39.00 mm`.
- Ensure `widths.length >= partsCount` and verify no width ± tolerance straddles a category boundary by running `npm test`.
