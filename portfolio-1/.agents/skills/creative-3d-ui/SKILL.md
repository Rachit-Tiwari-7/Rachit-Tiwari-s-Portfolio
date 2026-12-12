---
name: creative-3d-ui
description: Conventions and shader/motion patterns for building 3D curved interfaces, dot-matrix canvases, and scroll-scrubbed WebGL portfolios in this workspace.
---

# Creative 3D UI & Motion Playbook

## Core Stack
- **3D / WebGL**: `three` with custom `ShaderMaterial` for curved planes (`uCurve`, `uRadius`, `uVelocity`, `uHover`).
- **Scroll Choreography**: `lenis` smooth scroll synced to `gsap` `ScrollTrigger` (`scrub: true`), smoothed inside `requestAnimationFrame` via `lerp(smoothP, progressRef.current, 0.11)`.
- **Organic Motion**: `simplex-noise` for living dot-matrix fields and subtle procedural drift.

## Layout & CSS Rules
- Always use `overflow-x: clip` (never `overflow-x: hidden`) on `html, body` so `position: sticky` sections pin properly.
- Keep `pointer-events: none` on decorative `<canvas>` / `<svg>` layers and `pointer-events: auto` only on interactive WebGL/UI layers.
- Respect `prefers-reduced-motion` when adding heavy continuous animations.

## 3D Card & Ribbon Rules
- Use `THREE.FrontSide` or a clean matte-dark backface (`!gl_FrontFacing`) in fragment shaders so mirrored text never shows through.
- Fade out extreme side-wrapping cards (`smoothstep`) in ribbon mode so they don't collide with corner captions.
- Drive grid transitions with staggered cubic easing (`i * 0.017`) and a subtle Z-arc (`sin(tCard * PI)`) so cards swoop cleanly into 4x2 or 3x2 layouts.
