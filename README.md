# AZZE Research Lab

Run `npm ci` and `npm run dev` to open the laboratory locally. Use `npm run build` to produce the static site in `dist/`, then `npm run preview` to check the bundle.

The desktop and mobile references are in `mockups/`. Brand assets are in `brand/`. The interface is native HTML and CSS, and Three.js renders the laboratory from individual meshes. Scroll or choose **Explore AZZE** to approach the closed processor. **Our Products** opens the existing AZZE Vision destination directly.

The SVG assets provide the laboratory preview during load and the fallback for browsers without WebGL2. With reduced motion enabled, scrolling switches between the two camera frames without interpolating and the monitor graphics stay still.
