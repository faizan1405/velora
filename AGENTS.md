<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# Project rules

- Homepage film: one persistent R3F canvas inside a sticky stage (`src/components/home/Story.tsx`); a single scrubbed GSAP master timeline writes to the mutable `S` object in `src/lib/story.ts`, and the scene reads it in `useFrame`. Why: one choreography source keeps camera, product, colour and copy in sync and reversible.
- The film follows one drop: bottle over a pool, drop falls, four coloured worlds (one per active), bottle comes apart, buy. The camera travels downward: hero at y 0, actives at y -12, anatomy and buy at y -24.
- Camera and bottle choreography is written as sequential full-composition `shot()` keyframes; never overlap two shots in time. Why: prevents tweens fighting over the same property.
- Layers: background colour, giant type (`WORDS`), pool and product are all drawn inside the canvas (`Backdrop.tsx`, `Liquid.tsx`); readable copy is HTML in front. Why: glass and liquid can only refract what is in the scene. The canvas must stay opaque for the same reason.
- Colours per scene live in `WORLDS` in `src/lib/story.ts`.
- Canvas stops when the film is off screen, runs continuously on capable devices, and uses `frameloop="demand"` with `sceneBus.invalidate()` on low-core devices. Pixel ratio steps down by itself when frames are slow.
- The bottle is procedural (`SerumBottle.tsx`) with named part groups; swap meshes for a GLB later without touching the timeline. The liquid is the refracting body, the glass is a thin reflective shell.
- Lenis drives scroll and feeds ScrollTrigger (`SmoothScroll.tsx`); no ScrollTrigger pinning, sticky CSS instead. Why: avoids pin/Lenis conflicts.
- Never use drei `<Environment preset>`; use the local Lightformers in `Studio.tsx`. Why: presets fetch remote HDRs and can hang Suspense.
- Cart is client-side zustand persisted to localStorage with manual rehydrate. Why: no backend yet and avoids hydration mismatches.
- Do not add ratings, reviews or study results until there are real ones.
