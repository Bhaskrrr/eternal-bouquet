# Eternal Bouquet · @bhas_krrr

An interactive, full-360° 3D botanical WebGL sculpture of **English garden roses**, **Rembrandt variegated tulips**, **serrated compound rose leaves**, **silver-dollar eucalyptus sprigs**, **branched baby's breath starlets**, **crystalline morning dewdrops**, and a **couture satin swallowtail bow** — with live **Hybrid / Realistic / Micro-ASCII** rendering modes and a soft procedural **romantic Web Audio soundtrack**.

## Live Demo
- GitHub Pages: `https://bhaskrrr.github.io/eternal-bouquet/`

## Features
- **Luminous V1 Aesthetic + Full Studio Controls**: Preserves the glowing dreamy bouquet look (ivory silk wrap, `1.08` exposure, soft bloom) while giving you live sliders for **Brightness** & **Glow**, 4 **Wrap Paper Tones** (`Ivory Silk`, `Blush Silk`, `Smoked`, `Obsidian`), and **Motion Modes** (`Orbit 360°`, `Gentle Sway`, `Still`).
- **8 Sculpted 3D Iridescent Butterflies**: Articulated swallowtail/morpho butterflies with scalloped wings, veins, pearlescent edge dots, curved antennae, asymmetric wingbeats, and glittering fairy-dust trails! Switch styles (`Match`, `Gold`, `Morpho`, `Opal`), toggle visibility, hit **Flutter Boost (`F`)**, or tap any butterfly directly in 3D.
- **3 Seamless Render Modes (Zero Rebuild)**:
  - **Hybrid (default)**: Luminous silky 3D petals & veined leaves kissed by glowing poetic micro-ASCII contours.
  - **Realistic**: Pure botanical silk/velvet translucency, radial rose veins, Rembrandt tulip flame streaks, serrated rose leaflets, woven organza wrap + gilded trim, satin bow, and glistening Fresnel dewdrops.
  - **ASCII**: Classic obsidian velvet occlusion shells overlaid with razor-sharp contour-aligned monospace code poetry.
- **Toggles & Polish**: Toggle **Butterflies**, **Falling petals**, **Bokeh & fireflies**, **Morning dewdrops**, **Dream palette cycle**, and **Captions**; shared flex mobile top bar; **Reset View (`R`)** button; frosted-rose flower-meaning whisper cards; fixed gift tag/letter header.
- **Refined 3D Botanical Sculpture**: 9 English garden roses (cupped, heart-notched, ruffled petals) + 8 Dutch/Rembrandt tulips with 3D golden stamens & central pistil + 16 compound serrated rose leaf sprays (48 leaflets) + 8 silver-dollar eucalyptus sprigs + branched 5-petal gypsophila sprays + Korean layered matte-silk organza wrap with gilded piping + double-loop satin bow with V-notched swallowtail tails + 52 real 3D tumbling silk petals.
- **Soft Romantic BGM (Web Audio API)**: Zero heavy audio files — instant load with lush convolution reverb and 3 selectable soundscapes: **Felt Piano**, **Music Box**, and **Starlight Pad**, plus gentle interactive chimes on flower taps, bloom, swirl, and pulse.
- **New Bouquet Animations & Interactions**:
  - **Slow Bloom**: Cinematic unfolding intro with macro camera pullback.
  - **Petal Vortex Swirl**: Helical spin lifting petals, baby's breath, and bokeh before gliding back into place.
  - **Heartbeat Pulse**: Warm radial wave pulsing outward from the centerpiece rose.
  - **Petal Shower & Tap-a-Flower**: Tap any rose or tulip to trigger a localized breeze ripple, silk petal burst, chime, and its floriography meaning!
  - **Wax-Sealed Love Letter**: Tap the 3D hanging gift tag (or `Note` dock button) to open a customizable sealed letter card. Flip the bouquet 180° to read `@bhas_krrr` on the back of the tag!
- **8 Palettes & 3 Lighting Moods**: `Blush`, `Crimson`, `Champagne`, `Amethyst`, `Sapphire`, `Pearl`, `Apricot`, `Cyber` × `Obsidian`, `Candle`, `Moonlight`.
- **Snapshot Export, Zen Mode & Shareable Links**: Save a high-DPI PNG postcard, hide UI with `H`, and share personalized bouquets via URL query parameters (`?theme=midnight&mode=realistic&mood=moon&to=maya&open=...&close=...&note=...`).

## Keyboard Shortcuts
- `Space` — Toggle auto-orbit
- `R` — Reset camera to Hero view
- `B` — Replay Bloom animation
- `S` — Petal Vortex Swirl
- `P` — Heartbeat Pulse
- `G` — Petal Shower burst
- `M` — Mute / unmute music
- `H` — Toggle Zen Mode (hide UI)

## Run Locally
Zero build step required — pure ES modules with Three.js via CDN import map:
```bash
python3 -m http.server 8080
```
Open `http://localhost:8080` in any WebGL-enabled browser.

## Deploy to GitHub Pages
Upload all project files (excluding `.mp4` / `.zip`) to a GitHub repository, then enable **Settings → Pages → Deploy from branch (`main` / `/`)**.

Crafted by **@bhas_krrr**.
