# Deployment Guide

## GitHub Pages (Recommended)

The repository is static HTML5/CSS3/Vanilla JS with a `.nojekyll` file at root, so no build pipeline is required.

1. Push to the `main` branch of `https://github.com/Sashmitha12/halcyon_caliper`.
2. Open **Settings → Pages** in the GitHub repository.
3. Under **Build and deployment**, select:
   - Source: **Deploy from a branch**
   - Branch: **`main`** / **`(root)`**
4. Click **Save**. Within a minute the live game appears at:
   `https://sashmitha12.github.io/halcyon_caliper/`

## Local Development

Open `index.html` directly in any modern browser, or serve locally:

```bash
# Node.js
npx serve .

# Python
python -m http.server 8765
```

## Verification

```bash
npm run check
npm test
```
