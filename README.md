# Behind Every Door — first encounter

A local Vite + vanilla JavaScript experiment using Three.js and GSAP.

## Run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Click the illustrated door (or the keyboard-accessible button) to open and close it. Drag to orbit; scroll to zoom within bounded limits. Dragging does not toggle the door. The door swing lasts 1.5 seconds, then the lamplighter emerges diagonally rightward and forward in one continuous 3.1-second movement. One GSAP progress tween drives an arc-length-sampled Catmull-Rom curve. Height, scale and orientation remain fixed. Opacity follows depth from 0.42 to 1, reaching full opacity before arrival. The introduction appears only after the figure stops. Closing hides the introduction, reverses the same spatial curve, then closes the door. Further toggles are ignored throughout each sequence.

```sh
npm run build
npm run preview
```

On Windows with blocked PowerShell npm scripts, use `npm.cmd` in place of `npm`.

## Structure and approximation

- `assets/doors/door.png`: original, unchanged door artwork.
- `assets/characers/lamp lighter.png`: original, unchanged full-body character. The actual existing folder is spelled `characers`, and the Vite import matches it.
- `src/main.js`: scene, traced arch geometry, image-space UV mapping, left-edge hinge, raycasting, GSAP animation, bounded orbit and resizing.
- `src/style.css`: pastel background, instructions, and responsive frosted introduction panel.
- `src/encounter-path.js`: continuous spatial curve, fixed paper-plane orientation, and depth-based opacity. Replaces the old fragment-mask module.
- `src/frosted-grain.svg`: fine, low-opacity procedural frost, independent of the crisp text layer.
- `tests/encounter.test.mjs`: conservative full-silhouette collision sampling, depth/opacity, timeline/replay, and actual-camera projection checks. Run with `node --test tests/encounter.test.mjs`.
- `index.html`: app entry and accessible toggle.
- `package.json` / `package-lock.json`: scripts and dependencies.

The door source is one flattened picture, not separate panel/frame layers. Approximate arch contours split the same texture into a stationary frame and moving panel without stretching a whole door image over the panel. Source coordinates in `arch()` calls assume this specific image. The original handle, hinges, lighting and shadows remain painted into the front. The frame opening, panel thickness, back, and edge surfaces are reconstructed approximations with mint materials; the handle is not separate geometry. A small seam and inconsistencies in baked shading can be visible from oblique angles. The portal is a simple luminous shader surface, not a room.

The character PNG has real alpha transparency. Its entire image is mapped at its original aspect ratio; alpha bounds are measured only to set a 4-unit visible height (1.6 times the previous 2.5-unit figure) and place the feet. The door is approximately 4.3 units tall. The standing silhouette begins about 0.18 world units to the right of the outer jamb.

The frame occupies Z = -0.10 to +0.041. The character center travels from (-1.25, 0.035, -0.65) to (1.82, 0.035, +0.95). Its plane has a fixed -20-degree Y rotation, allowing the large silhouette to thread diagonally through the narrow arch without shrinking. Even its frontmost point starts behind the frame; even its backmost point ends in front. Sampled collision tests conservatively use the full visible bounding rectangle rather than just the irregular painted silhouette. This tests both the frame thickness/arch and the open panel's volume.

The old fragment-based lateral reveal has been removed. A depth-only wall with the exact traced arched hole sits at Z = -0.101, immediately behind the frame. It writes depth, not color, before the opaque scene. It genuinely occludes the interior figure and backlight outside the doorway, while the closed door covers the opening. The backlight now sits at Z = -1.2, behind the figure. The character uses depthTest=true, depthWrite=false, normal transparent sorting, and a small alphaTest threshold to discard transparent PNG padding; no visibility switches or depth-test overrides are used. Opacity is a secondary depth cue. The figure remains a flat paper illustration: foreshortening at oblique angles is expected, not skeletal movement. No limbs or separate lantern light are animated.

The camera remains at `(3, 2.5, 9.2)` with the original orbit limits. Composition uses canvas placement rather than changing the camera. The panel starts at 64% of the viewport, with a rotated-silhouette projection check maintaining at least 32px of clearance. If an orbit leaves insufficient room, the panel moves below the scene; narrow screens always use that layout. The complete figure fits at the default camera distance; deliberately zooming very close can crop the artwork, as with the door. The glass now uses a stronger milky blue/lavender translucent base, more visible blue/lilac/pearl fields behind it, 18px backdrop blur with 130% saturation, blue-tinted fine SVG frost, and delicate internal/edge reflections. Text remains in its own crisp foreground layer. Introduction copy is illustrative fiction, not a verified quotation.

## GitHub Pages

An interactive exploration of unconventional jobs and the lives behind them.

Live site: https://sherryc929.github.io/BehindEveryDoor/

Push changes to main to deploy through .github/workflows/deploy.yml.
GitHub Settings > Pages > Build and deployment > Source must be GitHub Actions.
The Vite base is /BehindEveryDoor/. Run npm.cmd run build to check production output.
Local browser data remains scoped to its origin; localhost data does not automatically transfer to the deployed site.
