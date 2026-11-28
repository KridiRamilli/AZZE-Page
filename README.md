# AZZE Research Lab

Run `npm ci` and `npm run dev` to open the laboratory locally. Use `npm run build` to build the static site in `dist/` and `npm run preview` to verify it.

The landing page uses the original layered SVG illustration with native HTML navigation. Scroll or choose **Explore AZZE** to move toward the closed processor in the same illustration. Scroll back or choose **Back to lab** to return to the original composition. Reduced motion switches directly between the two views. **Our Products** opens AZZE Vision.

## Artwork

- `mockups/` contains the two visual references.
- `artwork/azze-laboratory.blend` contains the editable desktop and mobile scenes, lighting, packed display textures, and animated cameras.
- `public/lab-media/` contains the Blender prototype’s WebP renders, camera and screen projection data, and processor GLB.

From PowerShell, regenerate the media with `./artwork/render.ps1 -Samples 34 -MotionSamples 11 -Frames 18`. The script uses Blender 4.5.3 LTS in background CPU mode, Python with Pillow, and downloads a portable copy of Blender to the Windows temporary directory if needed. Pass `-BlenderPath` to use an existing Blender executable or `-Preview` to export just a small desktop draft. Original PNG renders are written to the temporary render directory printed by the script. The illustration-based landing page runs independently of the Blender prototype.
