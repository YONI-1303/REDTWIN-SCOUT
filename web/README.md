# REDTWIN SCOUT — Web edition

A Vercel-compatible Next.js conversion of the original Streamlit research explorer.

## Included
- Mission overview and scientific caveats
- Interactive Afar / Atacama candidate map with selectable windows
- Exact saved candidate rankings and the six source feature columns
- Candidate-versus-Gale feature breakdown using the original pooled standardisation
- Window-level feature distribution view
- Methods, validation, provenance, and report/CSV downloads

## Transparency note
The original Streamlit Terrain Lab computes per-cell distributions from the complete elevation rasters. This browser edition uses the repository's saved per-window feature table instead; it does not pretend that the window-level summary is a pixel-level raster distribution. The research pipeline, original data, tests, and documentation remain in the repository unchanged.

## Local run
```bash
npm install
npm run dev
``
