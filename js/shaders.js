import * as THREE from 'three';
import { ATLAS_GRID } from './atlas.js';

function c(hex) {
  return new THREE.Color(hex);
}

export function createThemeUniforms(theme, mood) {
  return {
    uRoseShadow:   { value: c(theme.roseShadow) },
    uRoseCore:     { value: c(theme.roseCore) },
    uRoseMid:      { value: c(theme.roseMid) },
    uRoseOuter:    { value: c(theme.roseOuter) },
    uRoseVelvet:   { value: c(theme.roseVelvet) },
    uTulipShadow:  { value: c(theme.tulipShadow) },
    uTulipBase:    { value: c(theme.tulipBase) },
    uTulipMid:     { value: c(theme.tulipMid) },
    uTulipTip:     { value: c(theme.tulipTip) },
    uTulipVelvet:  { value: c(theme.tulipVelvet) },
    uTulipFlame:   { value: c(theme.tulipFlame) },
    uStemDark:     { value: c(theme.stemDark) },
    uStemLight:    { value: c(theme.stemLight) },
    uStemVelvet:   { value: c(theme.stemVelvet) },
    uLeafBronze:   { value: c(theme.leafBronze) },
    uEucaDark:     { value: c(theme.eucaDark) },
    uEucaLight:    { value: c(theme.eucaLight) },
    uWrapHi:       { value: c(theme.wrapHi) },
    uWrapLo:       { value: c(theme.wrapLo) },
    uWrapVelvet:   { value: c(theme.wrapVelvet) },
    uTrimCol:      { value: c(theme.trimCol) },
    uRibbonHi:     { value: c(theme.ribbonHi) },
    uRibbonLo:     { value: c(theme.ribbonLo) },
    uRibbonVelvet: { value: c(theme.ribbonVelvet) },
    uStamen:       { value: c(theme.stamen) },
    uAura:         { value: c(theme.aura) },
    uAuraDeep:     { value: c(theme.auraDeep) },
    // Lighting mood
    uKeyDir:       { value: new THREE.Vector3(...mood.keyDir).normalize() },
    uKeyCol:       { value: c(mood.keyCol) },
    uFillDir:      { value: new THREE.Vector3(...mood.fillDir).normalize() },
    uFillCol:      { value: c(mood.fillCol) },
    uRimCol:       { value: c(mood.rimCol) },
    uAmbient:      { value: mood.ambient },
    uAuraScale:    { value: mood.auraScale },
    uBgTop:        { value: c(mood.bgTop) },
    uBgBottom:     { value: c(mood.bgBottom) },
    // Shared animation / mode state
    uRenderMode:   { value: 1.0 }, // 0=Realistic, 1=Hybrid, 2=Pure ASCII
    uSwirl:        { value: 0.0 },
    uPulse:        { value: 0.0 },
    uGustPos:      { value: new THREE.Vector3(0, 0.5, 0.6) },
    uGustStrength: { value: 0.0 },
  };
}

export function applyThemeToUniforms(u, theme) {
  u.uRoseShadow.value.set(theme.roseShadow);
  u.uRoseCore.value.set(theme.roseCore);
  u.uRoseMid.value.set(theme.roseMid);
  u.uRoseOuter.value.set(theme.roseOuter);
  u.uRoseVelvet.value.set(theme.roseVelvet);
  u.uTulipShadow.value.set(theme.tulipShadow);
  u.uTulipBase.value.set(theme.tulipBase);
  u.uTulipMid.value.set(theme.tulipMid);
  u.uTulipTip.value.set(theme.tulipTip);
  u.uTulipVelvet.value.set(theme.tulipVelvet);
  u.uTulipFlame.value.set(theme.tulipFlame);
  u.uStemDark.value.set(theme.stemDark);
  u.uStemLight.value.set(theme.stemLight);
  u.uStemVelvet.value.set(theme.stemVelvet);
  u.uLeafBronze.value.set(theme.leafBronze);
  u.uEucaDark.value.set(theme.eucaDark);
  u.uEucaLight.value.set(theme.eucaLight);
  u.uWrapHi.value.set(theme.wrapHi);
  u.uWrapLo.value.set(theme.wrapLo);
  u.uWrapVelvet.value.set(theme.wrapVelvet);
  u.uTrimCol.value.set(theme.trimCol);
  u.uRibbonHi.value.set(theme.ribbonHi);
  u.uRibbonLo.value.set(theme.ribbonLo);
  u.uRibbonVelvet.value.set(theme.ribbonVelvet);
  u.uStamen.value.set(theme.stamen);
  u.uAura.value.set(theme.aura);
  u.uAuraDeep.value.set(theme.auraDeep);
}

export function applyMoodToUniforms(u, mood) {
  u.uKeyDir.value.set(...mood.keyDir).normalize();
  u.uKeyCol.value.set(mood.keyCol);
  u.uFillDir.value.set(...mood.fillDir).normalize();
  u.uFillCol.value.set(mood.fillCol);
  u.uRimCol.value.set(mood.rimCol);
  u.uAmbient.value = mood.ambient;
  u.uAuraScale.value = mood.auraScale;
  u.uBgTop.value.set(mood.bgTop);
  u.uBgBottom.value.set(mood.bgBottom);
}

/**
 * Shared vertex kinematics so shells, ASCII glyphs, and dewdrops move in PERFECT lockstep
 * across Slow Bloom, Living Breeze, Petal Vortex Swirl, Heartbeat Pulse, and Click Gust ripples.
 */
const SHARED_MOTION_GLSL = /* glsl */ `
  float easeOutCubic(float t) {
    float f = 1.0 - clamp(t, 0.0, 1.0);
    return 1.0 - f * f * f;
  }

  float localReveal(float globalBloom, float delay, float span) {
    return easeOutCubic((globalBloom - delay) / max(span, 0.001));
  }

  vec3 computeBouquetPos(
    vec3 pos,
    vec3 startPos,
    float kind,
    float delay,
    float phase,
    float uTime,
    float uBloom,
    float uSwirl,
    float uPulse,
    vec3 uGustPos,
    float uGustStrength,
    out float outRev,
    out float outPulseGlow
  ) {
    float rev = localReveal(uBloom, delay, 0.38);
    outRev = rev;

    vec3 p = mix(startPos, pos, rev);

    // Subtle organic unfolding arch during bloom (petals float gently outward as they open)
    float bloomArc = sin(rev * 3.14159265) * (kind < 1.5 ? 0.08 : (kind < 4.5 ? 0.04 : 0.06));
    vec2 radialDir = normalize(pos.xz + vec2(0.0001));
    p.xz += radialDir * bloomArc * 0.45;
    p.y += bloomArc * 0.25;

    // Gentle living breeze wave rippling organically across flowers & leaves
    float swayAmt = (kind < 1.5 ? 0.017 : (kind < 2.5 ? 0.013 : (kind < 3.5 ? 0.006 : (kind < 4.5 ? 0.015 : 0.022))));
    float breezeX = sin(uTime * 1.08 + phase + p.y * 0.72) * swayAmt * rev;
    float breezeZ = cos(uTime * 0.86 + phase * 1.25 + p.x * 0.65) * swayAmt * 0.72 * rev;
    p.x += breezeX;
    p.z += breezeZ;

    // Graceful Petal Vortex Swirl animation (lifted helical orbit around bouquet axis)
    float swirlEnv = sin(clamp(uSwirl, 0.0, 1.0) * 3.14159265);
    float swirlWeight = kind < 1.5 ? 1.0 : (kind < 2.5 ? 0.45 : (kind < 4.5 ? 0.16 : 1.15));
    float swAmt = swirlEnv * swirlWeight;
    if (swAmt > 0.001) {
      float spinAng = swAmt * (2.6 + fract(phase * 0.17) * 1.4) + (p.y + 1.0) * swAmt * 0.55;
      float cs = cos(spinAng);
      float sn = sin(spinAng);
      vec2 rxz = vec2(p.x * cs - p.z * sn, p.x * sn + p.z * cs);
      p.xz = rxz * (1.0 + swAmt * 0.42);
      p.y += swAmt * (0.28 + 0.22 * sin(phase * 2.1));
    }

    // Romantic double-beat "lub-dub" Heartbeat wave originating from hero center rose
    float pt = clamp(uPulse, 0.0, 1.0);
    float d1 = (pt - 0.14) / 0.075;
    float d2 = (pt - 0.30) / 0.085;
    float d3 = (pt - 0.62) / 0.075;
    float d4 = (pt - 0.78) / 0.085;
    float beat = clamp(exp(-(d1*d1)) + exp(-(d2*d2))*0.78 + exp(-(d3*d3)) + exp(-(d4*d4))*0.78, 0.0, 1.25);
    float dHero = length(pos - vec3(0.0, 0.55, 0.55));
    float ripple = exp(-max(0.0, dHero - pt * 2.2) * 0.65);
    float pulseAmt = beat * (0.45 + 0.55 * ripple);
    vec3 outDir = normalize(pos - vec3(0.0, 0.22, 0.0) + vec3(0.0001));
    p += outDir * pulseAmt * (kind < 1.5 ? 0.115 : (kind < 2.5 ? 0.068 : 0.025)) * rev;
    outPulseGlow = pulseAmt;

    // Localized click/tap Gust ripple
    if (uGustStrength > 0.001) {
      float dg = length(pos - uGustPos);
      float gMask = exp(-dg * dg * 1.9) * uGustStrength;
      p.x += sin(uTime * 11.0 + phase * 3.0) * 0.055 * gMask;
      p.y += abs(cos(uTime * 9.0 + phase * 2.0)) * 0.042 * gMask;
      p.z += cos(uTime * 10.0 + phase * 2.5) * 0.048 * gMask;
      outPulseGlow = max(outPulseGlow, gMask * 0.9);
    }

    return p;
  }
`;

/**
 * Hero Botanical Surface Shader!
 * Renders lush velvety subsurface-scattered roses, Rembrandt tulips, veined serrated rose leaves,
 * glaucous tulip leaves, eucalyptus coins, luxury silk-organza wrap + gilded trim, satin bow,
 * baby's breath starlets, and glowing golden stamens — with seamless live transition between
 * Realistic (0), Hybrid (1), and Pure ASCII Velvet (2).
 */
export function createBotanicalShellMaterial(themeUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...themeUniforms,
      uTime: { value: 0 },
      uBloom: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aStartPos;
      attribute vec2 aUv;
      attribute float aKind;
      attribute float aShade;
      attribute float aFlame;
      attribute float aDelay;
      attribute float aPhase;

      uniform float uTime;
      uniform float uBloom;
      uniform float uSwirl;
      uniform float uPulse;
      uniform vec3 uGustPos;
      uniform float uGustStrength;

      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vKind;
      varying float vShade;
      varying float vFlame;
      varying float vPhase;
      varying float vReveal;
      varying float vPulseGlow;

      ${SHARED_MOTION_GLSL}

      void main() {
        float rev, pulseGlow;
        vec3 p = computeBouquetPos(
          position, aStartPos, aKind, aDelay, aPhase,
          uTime, uBloom, uSwirl, uPulse, uGustPos, uGustStrength,
          rev, pulseGlow
        );

        vec4 worldPosition = modelMatrix * vec4(p, 1.0);
        vec4 mvPosition = viewMatrix * worldPosition;

        vWorldPos = worldPosition.xyz;
        vViewPos = -mvPosition.xyz;
        vNormalV = normalize(normalMatrix * normal);
        vUv = aUv;
        vKind = aKind;
        vShade = aShade;
        vFlame = aFlame;
        vPhase = aPhase;
        vReveal = rev;
        vPulseGlow = pulseGlow;

        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRoseShadow;
      uniform vec3 uRoseCore;
      uniform vec3 uRoseMid;
      uniform vec3 uRoseOuter;
      uniform vec3 uRoseVelvet;
      uniform vec3 uTulipShadow;
      uniform vec3 uTulipBase;
      uniform vec3 uTulipMid;
      uniform vec3 uTulipTip;
      uniform vec3 uTulipVelvet;
      uniform vec3 uTulipFlame;
      uniform vec3 uStemDark;
      uniform vec3 uStemLight;
      uniform vec3 uStemVelvet;
      uniform vec3 uLeafBronze;
      uniform vec3 uEucaDark;
      uniform vec3 uEucaLight;
      uniform vec3 uWrapHi;
      uniform vec3 uWrapLo;
      uniform vec3 uWrapVelvet;
      uniform vec3 uTrimCol;
      uniform vec3 uRibbonHi;
      uniform vec3 uRibbonLo;
      uniform vec3 uRibbonVelvet;
      uniform vec3 uStamen;
      uniform vec3 uAura;

      uniform vec3 uKeyDir;
      uniform vec3 uKeyCol;
      uniform vec3 uFillDir;
      uniform vec3 uFillCol;
      uniform vec3 uRimCol;
      uniform float uAmbient;
      uniform float uRenderMode;
      uniform float uTime;

      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vKind;
      varying float vShade;
      varying float vFlame;
      varying float vPhase;
      varying float vReveal;
      varying float vPulseGlow;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        if (vReveal < 0.025) discard;

        vec3 n = normalize(vNormalV);
        if (!gl_FrontFacing) n = -n;
        vec3 v = normalize(vViewPos);
        vec3 keyL = normalize((viewMatrix * vec4(uKeyDir, 0.0)).xyz);
        vec3 fillL = normalize((viewMatrix * vec4(uFillDir, 0.0)).xyz);
        vec3 rimL = normalize(vec3(0.08, 0.45, -0.88));

        float ndl = max(dot(n, keyL), 0.0);
        float ndlWrap = clamp((dot(n, keyL) + 0.55) / 1.55, 0.0, 1.0);
        float fill = max(dot(n, fillL), 0.0);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.6);
        float sheen = pow(1.0 - ndv, 1.75) * (0.35 + 0.65 * ndlWrap);

        vec3 hKey = normalize(keyL + v);
        float spec = max(dot(n, hKey), 0.0);

        // Backlit subsurface scattering approximation for silky translucent petals & leaves
        float sssRaw = pow(clamp(dot(-v, keyL + n * 0.42), 0.0, 1.0), 2.4);
        float sssRim = pow(clamp(dot(-v, rimL + n * 0.35), 0.0, 1.0), 2.2) * 0.65;
        float sss = sssRaw + sssRim;

        float sx = (vUv.x - 0.5) * 2.0; // -1..1 across petal/leaf width
        float vy = vUv.y;               // 0 base -> 1 tip

        // Subtle realistic micro-grain for velvety/silk surface richness
        float micro = noise2D(vUv * vec2(44.0, 32.0) + vPhase * 1.7);

        vec3 realisticCol = vec3(0.0);
        vec3 asciiVelvetCol = vec3(0.0);

        if (vKind < 0.5) {
          // ── ENGLISH GARDEN ROSE PETAL ──
          // Silky radial veins fanning gracefully outward from base claw
          float fanAng = atan(sx * 0.85, vy + 0.22);
          float vein1 = sin(fanAng * 32.0 + noise2D(vUv * 8.0 + vPhase) * 2.2) * 0.5 + 0.5;
          float vein2 = sin(fanAng * 64.0 + vPhase * 3.1) * 0.5 + 0.5;
          float veins = mix(vein1, vein2, 0.4) * smoothstep(0.05, 0.45, vy);

          // Rich velvet gradient: deep nectar throat -> saturated rose heart -> blush mid -> ivory-pink lip
          vec3 cBase = mix(uRoseShadow, uRoseCore, smoothstep(0.04, 0.42, vShade));
          cBase = mix(cBase, uRoseMid, smoothstep(0.36, 0.78, vShade));
          cBase = mix(cBase, uRoseOuter, smoothstep(0.74, 1.0, vShade));

          // Delicate translucent cream-blush margin along upper rim
          float edgeLip = smoothstep(0.76, 0.99, vy) * 0.65 + smoothstep(0.72, 0.98, abs(sx)) * smoothstep(0.35, 0.9, vy) * 0.45;
          cBase = mix(cBase, uRoseOuter * 1.06, clamp(edgeLip * 0.55, 0.0, 0.65));

          // Darker velvety base crease depth + crisp radial micro-vein shading
          float veinTint = (veins - 0.5) * 0.14;
          cBase *= 1.0 + veinTint - (1.0 - smoothstep(0.0, 0.36, vy)) * 0.24;
          cBase *= 0.94 + micro * 0.10;

          // Backlit rose tissue glow (strongest near thin outer lip!)
          float thinness = smoothstep(0.18, 0.95, vy) * (0.55 + 0.45 * abs(sx));
          vec3 sssGlow = mix(uRoseCore, uRoseOuter, 0.48) * sss * thinness * 0.62;

          // Silky velvet sheen + gentle pearl highlight
          vec3 lighting = uAmbient * vec3(1.0) + uKeyCol * (ndlWrap * 0.85) + uFillCol * (fill * 0.28);
          float velvetSpec = pow(spec, 16.0) * (0.08 + 0.10 * veins);

          realisticCol = cBase * lighting + sssGlow
            + mix(uRoseMid, uRoseOuter, 0.65) * sheen * 0.30
            + uRimCol * fresnel * 0.20
            + uKeyCol * velvetSpec;

          // Subtle velvet inner glow during Pure ASCII mode
          vec3 vBase = mix(uRoseVelvet, uRoseShadow, smoothstep(0.15, 0.92, vShade));
          asciiVelvetCol = vBase * (0.42 + 0.60 * ndl + fill * 0.3) + uRoseCore * (fresnel * 0.32 + vShade * 0.08);

        } else if (vKind < 1.5) {
          // ── DUTCH / REMBRANDT VARIEGATED TULIP TEPAL ──
          // Fine parallel monocot longitudinal veins
          float warp = noise2D(vec2(sx * 4.5, vy * 3.5) + vPhase) * 0.35;
          float parallelVein = sin((sx + warp * 0.18) * 58.0) * 0.5 + 0.5;
          float keel = exp(-sx * sx * 36.0) * 0.14;

          // Feathered Rembrandt flame tongues rising from dark jewel basal blotch
          float flameNoise = noise2D(vec2(sx * 5.2 + vPhase * 0.7, vy * 2.1));
          float flameFeather = smoothstep(0.28, 0.82, vFlame * 0.78 + flameNoise * 0.38)
            * smoothstep(0.08, 0.28, vy) * (1.0 - smoothstep(0.76, 0.99, vy));

          vec3 cBase = mix(uTulipShadow, uTulipBase, smoothstep(0.02, 0.30, vShade));
          cBase = mix(cBase, uTulipMid, smoothstep(0.28, 0.72, vShade));
          cBase = mix(cBase, uTulipFlame, flameFeather * 0.68);
          cBase = mix(cBase, uTulipTip, smoothstep(0.72, 0.98, vShade));
          // Slight creamy glow along central keel & top scalloped rim
          cBase += uTulipTip * (keel * 0.32 * smoothstep(0.2, 0.85, vy));
          cBase *= 0.93 + parallelVein * 0.11 + micro * 0.05;

          // Waxy tulip cuticle specular (crisper than velvet rose!)
          float waxSpec = pow(spec, 38.0) * (0.28 + 0.18 * parallelVein);
          float thinness = smoothstep(0.16, 0.95, vy);
          vec3 sssGlow = mix(uTulipMid, uTulipTip, 0.55) * sss * thinness * 0.58;

          vec3 lighting = uAmbient * vec3(1.0) + uKeyCol * (ndlWrap * 0.88) + uFillCol * (fill * 0.30);
          realisticCol = cBase * lighting + sssGlow
            + uTulipTip * (sheen * 0.24 + fresnel * 0.22)
            + uKeyCol * waxSpec;

          vec3 vBase = mix(uTulipVelvet, uTulipShadow, smoothstep(0.05, 0.85, vShade));
          vBase = mix(vBase, uTulipBase * 0.55, flameFeather * 0.65);
          asciiVelvetCol = vBase * (0.45 + 0.58 * ndl + fill * 0.3) + uTulipMid * (fresnel * 0.28 + smoothstep(0.78, 1.0, vShade) * 0.12);

        } else if (vKind < 2.5) {
          // ── BOTANICAL FOLIAGE (3 distinct species via vFlame!) ──
          if (vFlame < 0.35) {
            // Serrated Rose Leaflet: midrib + pinnate lateral veins + bronze tip blush + cuticle gloss
            float midrib = exp(-sx * sx * 140.0);
            float lateralPhase = (vy * 13.0 - abs(sx) * 4.4) * 3.14159;
            float lateral = pow(max(0.0, cos(lateralPhase)), 10.0) * smoothstep(0.06, 0.2, vy) * (1.0 - smoothstep(0.82, 1.0, abs(sx)));
            float veins = clamp(midrib * 0.85 + lateral * 0.55, 0.0, 1.0);

            vec3 leafCol = mix(uStemDark, uStemLight, smoothstep(0.10, 0.88, vShade) * 0.8 + veins * 0.22);
            // Authentic delicate bronze-burgundy edge blush on young rose leaves
            float bronzeEdge = smoothstep(0.68, 0.99, abs(sx)) * (0.45 + 0.55 * vy);
            leafCol = mix(leafCol, uLeafBronze, bronzeEdge * 0.52);
            leafCol = mix(leafCol, uStemLight * 1.25, veins * 0.22);
            leafCol *= 0.92 + micro * 0.12;

            float waxSpec = pow(spec, 30.0) * 0.32 * (1.0 - veins * 0.35);
            vec3 leafSSS = uStemLight * vec3(1.18, 1.25, 0.65) * sss * 0.42;
            vec3 lighting = uAmbient * vec3(1.0) + uKeyCol * (ndlWrap * 0.82) + uFillCol * (fill * 0.28);
            realisticCol = leafCol * lighting + leafSSS + uKeyCol * waxSpec + uRimCol * fresnel * 0.14;
          } else if (vFlame < 0.72) {
            // Tulip sword leaf & stem: sleek parallel monocot veins + glaucous waxy bloom
            float pVein = sin(sx * 44.0) * 0.5 + 0.5;
            vec3 stemCol = mix(uStemDark, mix(uStemLight, uEucaLight, 0.35), smoothstep(0.08, 0.92, vShade));
            stemCol *= 0.92 + pVein * 0.10;
            float wax = pow(spec, 24.0) * 0.20;
            vec3 lighting = uAmbient * vec3(1.0) + uKeyCol * (ndlWrap * 0.80) + uFillCol * (fill * 0.30);
            realisticCol = stemCol * lighting + uEucaLight * sheen * 0.24 + uKeyCol * wax + uStemLight * sss * 0.34;
          } else {
            // Silver-Dollar Eucalyptus coin leaf: powdery velvety blue-mint sage!
            float midrib = exp(-sx * sx * 85.0) * (1.0 - smoothstep(0.75, 1.0, vy));
            vec3 eCol = mix(uEucaDark, uEucaLight, smoothstep(0.08, 0.90, vShade) * 0.75 + midrib * 0.28);
            eCol = mix(eCol, uEucaLight * 1.18, smoothstep(0.72, 1.0, abs(sx) + vy * 0.2) * 0.18);
            eCol *= 0.94 + micro * 0.10;
            vec3 lighting = uAmbient * vec3(1.0) + uKeyCol * (ndlWrap * 0.84) + uFillCol * (fill * 0.34);
            realisticCol = eCol * lighting + uEucaLight * sheen * 0.32 + uRimCol * fresnel * 0.12 + uEucaLight * sss * 0.28;
          }

          asciiVelvetCol = mix(uStemVelvet, uStemDark * 0.55, 0.25 + 0.55 * vShade) * (0.50 + 0.62 * ndl + fill * 0.28);

        } else if (vKind < 3.5) {
          // ── LUXURY KOREAN LAYERED WRAP PAPER & GILDED TRIM ──
          if (vFlame < 0.55) {
            // Delicate woven silk-organza / matte cotton florist paper
            float warpLine = sin(vUv.x * 260.0) * 0.5 + 0.5;
            float weftLine = sin(vUv.y * 220.0) * 0.5 + 0.5;
            float weave = mix(warpLine, weftLine, 0.5) * 0.065;
            float edgeGlow = smoothstep(0.84, 1.0, vy) + smoothstep(0.88, 1.0, abs(sx)) * 0.55;

            vec3 wCol = mix(uWrapLo, uWrapHi, smoothstep(0.10, 0.92, vShade));
            wCol = mix(wCol, uWrapHi * 1.08, clamp(edgeGlow * 0.45, 0.0, 0.55));
            wCol *= 0.90 + weave + micro * 0.06;

            float softSpec = pow(spec, 14.0) * 0.14;
            vec3 lighting = uAmbient * 0.95 * vec3(1.0) + uKeyCol * (ndlWrap * 0.72) + uFillCol * (fill * 0.28);
            realisticCol = wCol * lighting + uWrapHi * (sheen * 0.26 + fresnel * 0.22) + uWrapHi * sss * 0.26 + uKeyCol * softSpec;

            asciiVelvetCol = mix(uWrapVelvet * 0.35, uWrapLo * 0.10, 0.25 + 0.55 * vShade) * (0.45 + 0.55 * ndl + fresnel * 0.22);
          } else {
            // Luminous gold / rose-gold trim piping along sheet edges
            float metalSpec = pow(spec, 56.0) * 0.85;
            vec3 tCol = uTrimCol * (0.72 + 0.55 * ndlWrap + fill * 0.25) + uKeyCol * metalSpec + uTrimCol * fresnel * 0.35;
            realisticCol = tCol;
            asciiVelvetCol = uTrimCol * (0.35 + 0.4 * ndl);
          }

        } else if (vKind < 4.5) {
          // ── COUTURE ANISOTROPIC SATIN RIBBON BOW ──
          // Liquid silk band sweeping smoothly perpendicular to weave across curved loops!
          float aniso = pow(max(0.0, 1.0 - abs(dot(n, hKey) - 0.82) * 3.0), 4.0);
          float silkSpec = pow(spec, 34.0) * 0.65 + aniso * 0.24;
          float selvedge = smoothstep(0.84, 0.94, abs(sx));
          float stitch = selvedge * step(0.5, fract(vy * 38.0)) * 0.14;

          vec3 rCol = mix(uRibbonLo, uRibbonHi, smoothstep(0.10, 0.88, vShade));
          rCol = mix(rCol, uTrimCol, stitch * 0.85);
          rCol *= 0.95 + micro * 0.05;

          vec3 lighting = uAmbient * vec3(1.0) + uKeyCol * (ndlWrap * 0.82) + uFillCol * (fill * 0.32);
          realisticCol = rCol * lighting + uRibbonHi * (sheen * 0.28 + fresnel * 0.24) + uKeyCol * silkSpec;
          asciiVelvetCol = mix(uRibbonVelvet * 0.28, uRibbonLo * 0.18, 0.25 + 0.55 * vShade) * (0.48 + 0.60 * ndl + fill + fresnel * 0.28);

        } else if (vKind < 5.5) {
          // ── BABY'S BREATH (GYPSOPHILA) 5-PETAL STARLET FLORETS ──
          vec3 bCol = mix(uRibbonLo, uRibbonHi, 0.68 + 0.32 * vShade);
          realisticCol = bCol * (0.68 + 0.62 * ndlWrap + fresnel * 0.35) + uStamen * (1.0 - smoothstep(0.0, 0.35, vy)) * 0.28;
          asciiVelvetCol = realisticCol * 0.85;

        } else {
          // ── GOLDEN STAMENS, ANTHERS & PISTIL ──
          realisticCol = uStamen * (0.95 + 0.45 * ndlWrap + 0.22 * sin(uTime * 2.4 + vPhase));
          asciiVelvetCol = realisticCol;
        }

        // Subtle warm pulse glow on Heartbeat & Click-Gust ripples
        realisticCol += mix(uAura, uRoseOuter, 0.55) * vPulseGlow * (vKind < 1.5 ? 0.34 : 0.12);
        asciiVelvetCol += mix(uAura, uRoseOuter, 0.45) * vPulseGlow * 0.22;

        // Smooth blend by Render Mode:
        // 0 = Realistic, 1 = Hybrid (rich realistic base!), 2 = Pure ASCII velvet dark core
        float asciiBlend = smoothstep(1.35, 1.95, uRenderMode);
        vec3 col = mix(realisticCol, asciiVelvetCol, asciiBlend);

        // Soft emergence fade during bloom intro
        col *= mix(0.22, 1.0, smoothstep(0.02, 0.52, vReveal));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
    depthWrite: true,
    depthTest: true,
  });
}

/**
 * Crisp Micro-ASCII Contour Glyph Layer!
 * - Realistic mode (0): completely hidden
 * - Hybrid mode (1): delicate glowing poetic letters kissing edges, crests, wrap folds & ribbon
 * - Pure ASCII mode (2): iconic high-density glowing monospace sculpture across all petals
 */
export function createGlyphMaterial(atlas, themeUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...themeUniforms,
      uAtlas: { value: atlas },
      uTime: { value: 0 },
      uBloom: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uViewportHeight: { value: window.innerHeight || 800 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aStartPos;
      attribute vec3 aNormal;
      attribute float aGlyph;
      attribute float aKind;
      attribute float aShade;
      attribute float aFlame;
      attribute float aSize;
      attribute float aAlpha;
      attribute float aDelay;
      attribute float aPhase;
      attribute float aSparkle;

      uniform float uTime;
      uniform float uBloom;
      uniform float uSwirl;
      uniform float uPulse;
      uniform vec3 uGustPos;
      uniform float uGustStrength;
      uniform float uRenderMode;
      uniform float uPixelRatio;
      uniform float uViewportHeight;

      varying float vGlyph;
      varying vec3 vColor;
      varying float vAlpha;

      uniform vec3 uRoseShadow;
      uniform vec3 uRoseCore;
      uniform vec3 uRoseMid;
      uniform vec3 uRoseOuter;
      uniform vec3 uTulipShadow;
      uniform vec3 uTulipBase;
      uniform vec3 uTulipMid;
      uniform vec3 uTulipTip;
      uniform vec3 uTulipFlame;
      uniform vec3 uStemDark;
      uniform vec3 uStemLight;
      uniform vec3 uWrapHi;
      uniform vec3 uWrapLo;
      uniform vec3 uRibbonHi;
      uniform vec3 uRibbonLo;
      uniform vec3 uStamen;
      uniform vec3 uKeyDir;

      ${SHARED_MOTION_GLSL}

      void main() {
        // Skip work in pure Realistic mode
        float modeVis = clamp(uRenderMode, 0.0, 2.0);
        if (modeVis < 0.02) {
          vAlpha = 0.0;
          gl_PointSize = 0.0;
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }

        float rev, pulseGlow;
        vec3 p = computeBouquetPos(
          position, aStartPos, aKind, aDelay, aPhase,
          uTime, uBloom, uSwirl, uPulse, uGustPos, uGustStrength,
          rev, pulseGlow
        );

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        mvPosition.z += 0.018;

        float dist = max(-mvPosition.z, 0.45);
        float hybridBoost = mix(0.82, 1.0, smoothstep(1.0, 2.0, modeVis));
        float pxSize = aSize * hybridBoost * uPixelRatio * (uViewportHeight * 0.62) / dist;
        float twinkle = 1.0 + sin(uTime * 2.5 + aPhase * 3.1) * 0.14 * aSparkle;
        gl_PointSize = clamp(pxSize * twinkle, 1.5, 34.0) * smoothstep(0.0, 0.16, rev);

        vec3 n = normalize(normalMatrix * normalize(aNormal + vec3(0.0, 0.0001, 0.0)));
        vec3 viewDir = normalize(-mvPosition.xyz);
        vec3 keyL = normalize((viewMatrix * vec4(uKeyDir, 0.0)).xyz);
        float facing = clamp(abs(dot(n, viewDir)), 0.0, 1.0);
        float rim = pow(1.0 - facing, 2.0);
        float ndl = 0.56 + 0.44 * max(dot(n, keyL), dot(-n, keyL) * 0.55);
        float light = clamp(ndl + rim * 0.40, 0.38, 1.38);

        vec3 col;
        float hybridKeep = 1.0;

        if (aKind < 0.5) {
          vec3 c1 = mix(uRoseShadow, uRoseCore, smoothstep(0.0, 0.36, aShade));
          vec3 c2 = mix(c1, uRoseMid, smoothstep(0.32, 0.74, aShade));
          col = mix(c2, uRoseOuter, smoothstep(0.68, 1.0, aShade)) * light;
          col += uRoseOuter * (rim * 0.30 + smoothstep(0.86, 1.0, aShade) * 0.28);
          // In Hybrid mode keep ONLY luminous rim / crest poetic letters so silky petal stays crisp!
          hybridKeep = mix(0.05, 0.90, clamp(smoothstep(0.76, 0.96, aShade) + aSparkle * 0.52 + rim * 0.32, 0.0, 1.0));
        } else if (aKind < 1.5) {
          vec3 c1 = mix(uTulipShadow, uTulipBase, smoothstep(0.0, 0.32, aShade));
          vec3 c2 = mix(c1, uTulipMid, smoothstep(0.28, 0.72, aShade));
          float flameMask = smoothstep(0.28, 0.90, aFlame) * (1.0 - smoothstep(0.72, 0.98, aShade));
          c2 = mix(c2, uTulipFlame, flameMask * 0.52);
          col = mix(c2, uTulipTip, smoothstep(0.72, 1.0, aShade)) * light * 1.06;
          col += uTulipTip * (rim * 0.32 + smoothstep(0.84, 1.0, aShade) * 0.28);
          hybridKeep = mix(0.05, 0.88, clamp(smoothstep(0.76, 0.97, aShade) + aSparkle * 0.48 + rim * 0.28, 0.0, 1.0));
        } else if (aKind < 2.5) {
          col = mix(uStemDark, uStemLight, aShade) * (0.72 + 0.50 * light);
          hybridKeep = mix(0.0, 0.52, clamp(smoothstep(0.78, 0.98, aShade) + aSparkle * 0.42, 0.0, 1.0));
        } else if (aKind < 3.5) {
          col = mix(uWrapLo, uWrapHi, aShade) * (0.68 + 0.58 * light) + uWrapHi * rim * 0.22;
          hybridKeep = mix(0.14, 0.68, clamp(smoothstep(0.62, 0.95, aShade) + aSparkle * 0.52, 0.0, 1.0));
        } else if (aKind < 4.5) {
          col = mix(uRibbonLo, uRibbonHi, aShade) * (0.82 + 0.52 * light) + uRibbonHi * (rim * 0.32 + aSparkle * 0.24);
          hybridKeep = mix(0.16, 0.74, clamp(smoothstep(0.64, 0.95, aShade) + aSparkle * 0.48, 0.0, 1.0));
        } else if (aKind < 5.5) {
          col = mix(uRibbonLo, uRibbonHi, 0.65 + 0.35 * aShade) * 1.15;
          hybridKeep = 0.75;
        } else {
          col = uStamen * 1.25;
          hybridKeep = 0.65;
        }

        float glint = pow(max(0.0, sin(uTime * 3.0 + aPhase * 7.3)), 18.0) * aSparkle;
        col += mix(uRibbonHi, uRoseOuter, 0.35) * (glint * 0.75 + pulseGlow * 0.45);

        // Mode visibility curve: 0 -> 0.0, 1 -> delicate hybrid shimmer, 2 -> crisp full ASCII
        float modeOpacity = modeVis <= 1.0
          ? modeVis * hybridKeep * 0.46
          : mix(hybridKeep * 0.46, 1.0, modeVis - 1.0);

        vGlyph = aGlyph;
        vColor = col;
        vAlpha = aAlpha * modeOpacity * smoothstep(0.02, 0.28, rev);

        float sideFade = mix(0.62, 1.0, smoothstep(-0.25, 0.45, dot(n, viewDir)));
        vAlpha *= (aKind >= 4.5 ? 1.0 : mix(0.84, 1.0, sideFade));

        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      varying float vGlyph;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        if (vAlpha < 0.03) discard;
        float idx = floor(vGlyph + 0.5);
        float grid = ${ATLAS_GRID.toFixed(1)};
        float col = mod(idx, grid);
        float row = floor(idx / grid);
        vec2 uv = vec2(col, row) / grid + (0.04 + gl_PointCoord * 0.92) / grid;
        float mask = texture2D(uAtlas, uv).a;
        if (mask < 0.07) discard;
        gl_FragColor = vec4(vColor, mask * vAlpha);
      }
    `,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
}

/**
 * Crystalline Morning Dewdrops (InstancedMesh spheres resting flush on rose/tulip petals & leaves!)
 */
export function createDewdropMaterial(themeUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...themeUniforms,
      uTime: { value: 0 },
      uBloom: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aAnchor;
      attribute vec3 aStartAnchor;
      attribute float aKind;
      attribute float aDelay;
      attribute float aPhase;
      attribute float aDropScale;

      uniform float uTime;
      uniform float uBloom;
      uniform float uSwirl;
      uniform float uPulse;
      uniform vec3 uGustPos;
      uniform float uGustStrength;
      uniform float uRenderMode;

      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vAlpha;

      ${SHARED_MOTION_GLSL}

      void main() {
        float rev, pulseGlow;
        vec3 anchor = computeBouquetPos(
          aAnchor, aStartAnchor, aKind, aDelay, aPhase,
          uTime, uBloom, uSwirl, uPulse, uGustPos, uGustStrength,
          rev, pulseGlow
        );

        vec3 local = position * aDropScale * smoothstep(0.55, 0.98, rev);
        vec3 worldP = anchor + local;
        vec4 mvPos = modelViewMatrix * vec4(worldP, 1.0);

        vNormalV = normalize(normalMatrix * normal);
        vViewPos = -mvPos.xyz;
        // Dewdrops shine in Realistic & Hybrid, gently hide in Pure ASCII
        float modeFade = 1.0 - smoothstep(1.3, 1.95, uRenderMode);
        vAlpha = smoothstep(0.55, 0.98, rev) * modeFade;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uKeyDir;
      uniform vec3 uKeyCol;
      uniform vec3 uRoseOuter;
      uniform vec3 uRimCol;

      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vAlpha;

      void main() {
        if (vAlpha < 0.04) discard;
        vec3 n = normalize(vNormalV);
        vec3 v = normalize(vViewPos);
        vec3 keyL = normalize((viewMatrix * vec4(uKeyDir, 0.0)).xyz);
        vec3 h = normalize(keyL + v);

        float ndv = clamp(dot(n, v), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.0);
        float glint1 = pow(max(dot(n, h), 0.0), 120.0);
        float glint2 = pow(max(dot(n, normalize(vec3(-0.6, -0.5, 0.6) + v)), 0.0), 42.0) * 0.45;
        // Internal refraction caustic brightening the lower edge of the droplet
        float caustic = smoothstep(0.2, 0.9, -n.y) * 0.55;

        vec3 col = mix(uRoseOuter, uKeyCol, 0.6) * (fresnel * 0.95 + caustic * 0.45)
          + vec3(1.0) * (glint1 * 1.9 + glint2 * 0.7)
          + uRimCol * fresnel * 0.4;
        float alpha = clamp(0.18 + fresnel * 0.75 + glint1 * 0.95 + caustic * 0.25, 0.0, 0.95) * vAlpha;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
}

/**
 * Real 3D Curved Falling Silk Rose & Tulip Petals (InstancedMesh!).
 */
export function createFallingPetalMaterial(themeUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...themeUniforms,
      uTime: { value: 0 },
      uVisibility: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOrbit;    // x: radius, y: speed, z: phase
      attribute vec3 aParams;   // x: scale, y: isTulip, z: swayFreq
      attribute float aTilt;

      uniform float uTime;
      uniform float uVisibility;

      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vIsTulip;
      varying float vAlpha;

      mat3 rotY(float a){ float c=cos(a),s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
      mat3 rotX(float a){ float c=cos(a),s=sin(a); return mat3(1.,0.,0., 0.,c,-s, 0.,s,c); }
      mat3 rotZ(float a){ float c=cos(a),s=sin(a); return mat3(c,-s,0., s,c,0., 0.,0.,1.); }

      void main() {
        float t = uTime * aOrbit.y + aOrbit.z;
        float cycle = mod(t * 0.115, 1.0);
        float y = mix(3.6, -3.2, cycle);
        float ang = aOrbit.z * 6.2831 + t * 0.24;
        float r = aOrbit.x + sin(t * 0.62 + aOrbit.z) * 0.38;

        vec3 center = vec3(cos(ang) * r, y + sin(t * 1.4) * 0.10, sin(ang) * r);
        mat3 spin = rotY(t * 1.05 + aTilt) * rotX(sin(t * 1.7) * 0.85 + 0.5) * rotZ(cos(t * aParams.z) * 0.65);

        vec3 lp = spin * (position * aParams.x);
        vec3 ln = spin * normal;
        vec4 mv = modelViewMatrix * vec4(center + lp, 1.0);

        vUv = uv;
        vNormalV = normalize(normalMatrix * ln);
        vViewPos = -mv.xyz;
        vIsTulip = aParams.y;
        vAlpha = smoothstep(0.0, 0.13, cycle) * (1.0 - smoothstep(0.84, 1.0, cycle)) * uVisibility;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRoseCore;
      uniform vec3 uRoseMid;
      uniform vec3 uRoseOuter;
      uniform vec3 uTulipBase;
      uniform vec3 uTulipMid;
      uniform vec3 uTulipTip;
      uniform vec3 uKeyDir;
      uniform vec3 uKeyCol;

      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vIsTulip;
      varying float vAlpha;

      void main() {
        if (vAlpha < 0.02) discard;
        vec3 n = normalize(vNormalV);
        if (!gl_FrontFacing) n = -n;
        vec3 v = normalize(vViewPos);
        vec3 keyL = normalize((viewMatrix * vec4(uKeyDir, 0.0)).xyz);

        float ndl = clamp((dot(n, keyL) + 0.55) / 1.55, 0.0, 1.0);
        float sss = pow(clamp(dot(-v, keyL + n * 0.4), 0.0, 1.0), 2.2);
        float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.2);

        vec3 rCol = mix(uRoseCore, mix(uRoseMid, uRoseOuter, smoothstep(0.45, 1.0, vUv.y)), smoothstep(0.1, 0.85, vUv.y));
        vec3 tCol = mix(uTulipBase, mix(uTulipMid, uTulipTip, smoothstep(0.55, 1.0, vUv.y)), smoothstep(0.1, 0.85, vUv.y));
        vec3 col = mix(rCol, tCol, vIsTulip);

        col = col * (0.45 + 0.72 * ndl) * uKeyCol + col * sss * 0.55 + mix(uRoseOuter, uTulipTip, vIsTulip) * rim * 0.28;
        gl_FragColor = vec4(col, vAlpha * 0.92);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

/**
 * Interactive Radial Bouquet Aura & Backdrop Stage Gradient
 */
export function createAuraMaterial(themeUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAura: themeUniforms.uAura,
      uAuraDeep: themeUniforms.uAuraDeep,
      uAuraScale: themeUniforms.uAuraScale,
      uTime: { value: 0 },
      uBloom: { value: 1 },
      uPulse: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uAura;
      uniform vec3 uAuraDeep;
      uniform float uAuraScale;
      uniform float uTime;
      uniform float uBloom;
      uniform float uPulse;
      varying vec2 vUv;

      void main() {
        vec2 d = (vUv - 0.5) * vec2(1.06, 1.0);
        float r = length(d) * 2.0;
        float breathe = 0.92 + 0.08 * sin(uTime * 0.95) + sin(clamp(uPulse, 0.0, 1.0) * 3.14159) * 0.62;
        float inner = exp(-r * r * 3.2) * 0.34 * breathe * uAuraScale;
        float outer = exp(-r * r * 1.15) * 0.24 * uAuraScale;
        vec3 col = uAura * inner + uAuraDeep * outer;
        col *= mix(0.45, 1.0, smoothstep(0.0, 0.72, uBloom));
        float alpha = clamp(inner + outer, 0.0, 0.88) * smoothstep(1.0, 0.38, r);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Subtle luminous reflection pool ring hovering softly underneath the bouquet base
 */
export function createStageHaloMaterial(themeUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAura: themeUniforms.uAura,
      uTrimCol: themeUniforms.uTrimCol,
      uTime: { value: 0 },
      uPulse: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uAura;
      uniform vec3 uTrimCol;
      uniform float uTime;
      uniform float uPulse;
      varying vec2 vUv;

      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float pulse = sin(clamp(uPulse, 0.0, 1.0) * 3.14159);
        float expandR = 0.42 + uPulse * 0.36;
        float glow = exp(-r * r * 4.8) * (0.18 + 0.26 * pulse);
        float dRing = (r - expandR - 0.03 * sin(uTime * 0.9)) * 16.0;
        float ring = exp(-(dRing * dRing)) * (0.14 + 0.45 * pulse);
        vec3 col = uAura * glow + uTrimCol * ring;
        float alpha = clamp(glow + ring, 0.0, 0.55) * smoothstep(1.0, 0.55, r);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Soft out-of-focus cinematic bokeh fireflies / warm pollen motes floating around the bouquet.
 */
export function createBokehMaterial(themeUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRoseOuter: themeUniforms.uRoseOuter,
      uTrimCol: themeUniforms.uTrimCol,
      uTime: { value: 0 },
      uSwirl: themeUniforms.uSwirl,
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      attribute float aTint;
      uniform float uTime;
      uniform float uSwirl;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vTint;
      varying float vSoft;

      void main() {
        vec3 p = position;
        float sw = sin(clamp(uSwirl, 0.0, 1.0) * 3.14159);
        float ang = sw * 1.9 + sin(uTime * 0.12 + aPhase) * 0.08;
        float cs = cos(ang), sn = sin(ang);
        p.xz = vec2(p.x * cs - p.z * sn, p.x * sn + p.z * cs);
        p.y += sin(uTime * 0.28 + aPhase) * 0.26;
        p.x += cos(uTime * 0.21 + aPhase * 1.7) * 0.16;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(-mv.z, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * 28.0 / dist, 1.6, 28.0);
        vAlpha = (0.16 + 0.42 * pow(0.5 + 0.5 * sin(uTime * 1.4 + aPhase * 3.7), 2.2)) * (1.0 + sw * 0.5);
        vTint = aTint;
        vSoft = smoothstep(1.2, 3.0, aSize);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRoseOuter;
      uniform vec3 uTrimCol;
      varying float vAlpha;
      varying float vTint;
      varying float vSoft;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        // Mix crisp tiny sparkles with dreamy soft-edged lens bokeh circles!
        float sharp = smoothstep(0.5, 0.04, d);
        float bokeh = smoothstep(0.5, 0.28, d) * (0.65 + 0.35 * smoothstep(0.18, 0.42, d));
        float m = mix(sharp, bokeh, vSoft);
        if (m < 0.02) discard;
        vec3 col = mix(uRoseOuter, uTrimCol, vTint) * mix(1.25, 0.72, vSoft);
        gl_FragColor = vec4(col, m * vAlpha * mix(1.0, 0.42, vSoft));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Iridescent 3D Articulated Butterfly Shader!
 * Smooth wing-flap kinematics (faster upbeat + gentle glide), stained-glass translucent veins,
 * velvety dark rim, pearlescent border spots & Fresnel iridescent shimmer.
 */
export function createButterflyMaterial(themeUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBfColA: { value: themeUniforms.uRoseMid.value.clone() },
      uBfColB: { value: themeUniforms.uTulipTip.value.clone() },
      uBfEdge: { value: new THREE.Color('#1e0e18') },
      uBfDot:  { value: new THREE.Color('#fff4eb') },
      uTime:   { value: 0 },
      uFlapFreq: { value: 7.8 },
      uFlapAmp:  { value: 0.95 },
      uPhase:    { value: 0 },
      uBloom:    { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSide;
      attribute float aPart;

      uniform float uTime;
      uniform float uFlapFreq;
      uniform float uFlapAmp;
      uniform float uPhase;
      uniform float uBloom;

      varying vec2 vUv;
      varying float vPart;
      varying float vSide;
      varying vec3 vNormalV;
      varying vec3 vViewPos;

      void main() {
        vec3 p = position;
        vec3 n = normal;

        if (aPart < 1.5 && abs(aSide) > 0.5) {
          // Asymmetric organic butterfly wingbeat with soft hover glide!
          float raw = sin(uTime * uFlapFreq + uPhase);
          float lag = aPart > 0.5 ? -0.24 : 0.0;
          float beat = sin(uTime * uFlapFreq + uPhase + lag);
          float flap = (beat * 0.78 + sin(beat * 1.4) * 0.22) * uFlapAmp + 0.16;
          float ang = -aSide * flap * (aPart > 0.5 ? 0.88 : 1.0);
          float cs = cos(ang), sn = sin(ang);
          // Slight wing flexing along span for lifelike silk flutter
          float flex = abs(p.x) * raw * 0.09;
          float px = p.x * cs - p.y * sn;
          float py = p.x * sn + p.y * cs + flex;
          p.x = px;
          p.y = py;
          n = vec3(n.x * cs - n.y * sn, n.x * sn + n.y * cs, n.z);
        }

        float emerge = smoothstep(0.35, 0.95, uBloom);
        p *= emerge;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vUv = uv;
        vPart = aPart;
        vSide = aSide;
        vNormalV = normalize(normalMatrix * n);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBfColA;
      uniform vec3 uBfColB;
      uniform vec3 uBfEdge;
      uniform vec3 uBfDot;
      uniform float uTime;
      uniform float uPhase;
      uniform float uBloom;

      varying vec2 vUv;
      varying float vPart;
      varying float vSide;
      varying vec3 vNormalV;
      varying vec3 vViewPos;

      void main() {
        float emerge = smoothstep(0.35, 0.95, uBloom);
        if (emerge < 0.04) discard;

        vec3 n = normalize(vNormalV);
        if (!gl_FrontFacing) n = -n;
        vec3 v = normalize(vViewPos);
        float ndv = clamp(dot(n, v), 0.0, 1.0);
        float irid = pow(1.0 - ndv, 1.85);

        if (vPart > 1.5) {
          // Velvety slender body & antennae
          gl_FragColor = vec4(uBfEdge * (1.2 + irid * 0.8), emerge);
          return;
        }

        float span = vUv.x;
        float chord = vUv.y;

        // Branching delicate dark chitin wing veins radiating from thorax
        float fanAngle = atan(chord - 0.35, span + 0.14);
        float veins = pow(max(0.0, sin(fanAngle * 14.0)), 18.0) * smoothstep(0.05, 0.30, span);
        float dcv = (span - 0.56) * 26.0;
        float crossVein = exp(-(dcv * dcv)) * 0.45;
        float veinMask = clamp(veins * 0.72 + crossVein * 0.5, 0.0, 1.0);

        // Luminous iridescent gradient across wing scales
        vec3 wingBase = mix(uBfColA, uBfColB, smoothstep(0.08, 0.78, span) * 0.75 + irid * 0.45);
        wingBase += uBfColB * (sin(uTime * 3.0 + uPhase + span * 4.0) * 0.10 + irid * 0.45);

        // Crisp dark scalloped outer border framing tiny pearlescent rim dots!
        float border = smoothstep(0.76, 0.96, span) + smoothstep(0.84, 0.98, abs(chord - 0.5) * 2.0) * 0.55;
        float edgeMask = clamp(border, 0.0, 1.0);
        float ddw = (span - 0.88) * 18.0;
        float dotWave = pow(max(0.0, cos((chord * 6.5 - 0.5) * 3.14159)), 12.0) * exp(-(ddw * ddw));

        vec3 col = mix(wingBase, uBfEdge * 1.15, max(edgeMask * 0.88, veinMask * 0.78));
        col = mix(col, uBfDot * 1.35, clamp(dotWave * 1.1, 0.0, 1.0));

        // Soft backlit glow so butterflies catch UnrealBloom softly like living lanterns!
        float backlit = 0.65 + 0.55 * (1.0 - ndv);
        float alpha = mix(0.82, 0.98, edgeMask) * emerge;
        gl_FragColor = vec4(col * backlit, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

/**
 * Shimmering golden fairy-dust sparkle trail trailing softly behind each butterfly!
 */
export function createButterflyTrailMaterial(themeUniforms) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTrimCol: themeUniforms.uTrimCol,
      uRoseOuter: themeUniforms.uRoseOuter,
      uTime: { value: 0 },
      uBloom: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aLag;
      uniform float uTime;
      uniform float uBloom;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vLag;

      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(-mv.z, 1.0);
        float tw = 0.55 + 0.45 * sin(uTime * 5.0 + aLag * 24.0);
        gl_PointSize = clamp((1.0 - aLag * 0.65) * uPixelRatio * 20.0 * tw / dist, 1.2, 9.0);
        vAlpha = (1.0 - aLag) * smoothstep(0.45, 0.98, uBloom) * 0.78 * tw;
        vLag = aLag;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTrimCol;
      uniform vec3 uRoseOuter;
      varying float vAlpha;
      varying float vLag;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        float m = smoothstep(0.5, 0.04, d);
        if (m < 0.03) discard;
        vec3 col = mix(uTrimCol, uRoseOuter, vLag) * 1.45;
        gl_FragColor = vec4(col, m * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
