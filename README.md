# AZZE V3 — independent hero assets
Open index.html with a local static server (python -m http.server). Standalone azze-v3.html embeds all vector assets and the 3D renderer.

- HTML/CSS: branding, headings, navigation, responsive layout, controls.
- assets/: original SVG objects, independently placed; the reference screenshot is not included.
- world.html: WebGL2 geometry with CPU Canvas2D fallback from Milestone 01.
- Chip layers and camera-like zoom are CSS in the hero; a light transition hands off to the 3D environment.
- No CDN, npm, or external services. SVG objects are illustrative, not GLB meshes. Next.js/R3F migration and production-quality 3D assets remain future work.
