import * as THREE from 'three';
import { FLORAL_PHRASE, GLYPH_INDEX, FLORIOGRAPHY_NOTES } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MATRIX_TOKENS = ['·', ':', '*', '+', '.'];
const PHRASE_LEN = FLORAL_PHRASE.length;

function phraseGlyph(cursor) {
  return GLYPH_INDEX[FLORAL_PHRASE[cursor % PHRASE_LEN]] ?? 0;
}

function matrixGlyph(rand) {
  const ch = MATRIX_TOKENS[Math.floor(rand() * MATRIX_TOKENS.length)];
  return GLYPH_INDEX[ch] ?? 36;
}

const KIND = {
  ROSE: 0,
  TULIP: 1,
  STEM: 2,
  WRAP: 3,
  RIBBON: 4,
  BABY: 5,
  STAMEN: 6,
};

/**
 * Dual-purpose botanical sculpture collector:
 * 1. Silky UV-mapped smooth 3D botanical meshes (David Austin garden roses, wine-goblet
 *    Rembrandt tulips, compound serrated rose leaves, eucalyptus coins, gypsophila starlets,
 *    layered Korean sweetheart silk-organza wrap with gilded piping, couture satin bow)
 * 2. Contour-aligned micro-ASCII glyph ribbons synchronized in GLSL
 * 3. Delicate crystalline morning dewdrop anchors
 * 4. Interactive flower hit proxies
 */
class BouquetBuilder {
  constructor(seed = 20261225) {
    this.rand = mulberry32(seed);
    this.charCursor = 0;

    this.sPos = [];
    this.sStart = [];
    this.sNorm = [];
    this.sUv = [];
    this.sKind = [];
    this.sShade = [];
    this.sFlame = [];
    this.sDelay = [];
    this.sPhase = [];
    this.sIdx = [];

    this.gPos = [];
    this.gStart = [];
    this.gNorm = [];
    this.gGlyph = [];
    this.gKind = [];
    this.gShade = [];
    this.gFlame = [];
    this.gSize = [];
    this.gAlpha = [];
    this.gDelay = [];
    this.gPhase = [];
    this.gSparkle = [];

    this.dAnchor = [];
    this.dStart = [];
    this.dKind = [];
    this.dDelay = [];
    this.dPhase = [];
    this.dScale = [];

    this.hitTargets = [];
  }

  addShellVertex(p, sp, n, u, v, kind, shade, flame, delay, phase) {
    const idx = this.sPos.length / 3;
    this.sPos.push(p.x, p.y, p.z);
    this.sStart.push(sp.x, sp.y, sp.z);
    this.sNorm.push(n.x, n.y, n.z);
    this.sUv.push(u, v);
    this.sKind.push(kind);
    this.sShade.push(shade);
    this.sFlame.push(flame);
    this.sDelay.push(delay);
    this.sPhase.push(phase);
    return idx;
  }

  addGlyph(p, sp, n, glyph, kind, shade, flame, size, alpha, delay, phase, sparkle = 0) {
    this.gPos.push(p.x, p.y, p.z);
    this.gStart.push(sp.x, sp.y, sp.z);
    this.gNorm.push(n.x, n.y, n.z);
    this.gGlyph.push(glyph);
    this.gKind.push(kind);
    this.gShade.push(shade);
    this.gFlame.push(flame);
    this.gSize.push(size);
    this.gAlpha.push(alpha);
    this.gDelay.push(delay);
    this.gPhase.push(phase);
    this.gSparkle.push(sparkle);
  }

  addDewdrop(pos, startPos, kind, delay, phase, scale = 0.014) {
    this.dAnchor.push(pos.x, pos.y, pos.z);
    this.dStart.push(startPos.x, startPos.y, startPos.z);
    this.dKind.push(kind);
    this.dDelay.push(delay);
    this.dPhase.push(phase);
    this.dScale.push(scale);
  }

  addSurface({
    uSegs,
    vSegs,
    gRows = 0,
    gCols = 0,
    gVStart = 0.12,
    evalFn,
    kind,
    delayBase,
    delaySpread = 0.08,
    phaseBase = 0,
    glyphSize = 0.056,
    glyphAlpha = 0.94,
    sparkleChance = 0.05,
    dualFaceGlyphs = false,
    skipShell = false,
    skipGlyphs = false,
    matrixChance = 0.08,
    edgeBoost = 0.10,
    normalOffset = 0.008,
  }) {
    if (!skipShell) {
      const gridIdx = [];
      for (let iv = 0; iv <= vSegs; iv++) {
        const v = iv / vSegs;
        const row = [];
        for (let iu = 0; iu <= uSegs; iu++) {
          const u = iu / uSegs;
          const res = evalFn(u, v);
          row.push(
            this.addShellVertex(
              res.pos,
              res.startPos,
              res.normal,
              u,
              v,
              kind,
              res.shade,
              res.flame ?? 0,
              delayBase + (res.delayLocal ?? v) * delaySpread,
              phaseBase + (res.phaseLocal ?? 0)
            )
          );
        }
        gridIdx.push(row);
      }
      for (let iv = 0; iv < vSegs; iv++) {
        for (let iu = 0; iu < uSegs; iu++) {
          const a = gridIdx[iv][iu];
          const b = gridIdx[iv][iu + 1];
          const c = gridIdx[iv + 1][iu];
          const d = gridIdx[iv + 1][iu + 1];
          this.sIdx.push(a, b, d, a, d, c);
        }
      }
    }

    if (skipGlyphs || gRows <= 0 || gCols <= 0) return;

    const tmpP = new THREE.Vector3();
    for (let ir = 0; ir < gRows; ir++) {
      const vt = gRows === 1 ? 0.5 : ir / (gRows - 1);
      const vc = THREE.MathUtils.lerp(gVStart, 0.985, vt);
      const widthFrac = evalFn.rowWidth ? evalFn.rowWidth(vc) : 1;
      const rowCols = Math.max(2, Math.round(gCols * widthFrac));
      const phraseStart = this.charCursor + ir * 3;

      for (let ic = 0; ic < rowCols; ic++) {
        const u = rowCols === 1 ? 0.5 : (ic + 0.5) / rowCols;
        const res = evalFn(u, vc);
        if (res.skip) continue;

        const useMatrix = this.rand() < matrixChance;
        const glyph = useMatrix ? matrixGlyph(this.rand) : phraseGlyph(phraseStart + ic);
        const isEdge = vc > 0.88 || ic === 0 || ic === rowCols - 1;
        const sizeJit = 0.95 + this.rand() * 0.12 + (isEdge ? edgeBoost : 0);
        const alpha = Math.min(1.0, glyphAlpha * (0.82 + this.rand() * 0.18) * (isEdge ? 1.05 : 1.0));
        const sparkle = this.rand() < sparkleChance ? 1.0 : 0.0;
        const delay = delayBase + (res.delayLocal ?? vc) * delaySpread;

        tmpP.copy(res.pos).addScaledVector(res.normal, normalOffset);
        this.addGlyph(
          tmpP,
          res.startPos,
          res.normal,
          glyph,
          kind,
          res.shade,
          res.flame ?? 0,
          glyphSize * sizeJit,
          alpha,
          delay,
          phaseBase + (res.phaseLocal ?? 0),
          sparkle
        );

        if (dualFaceGlyphs) {
          tmpP.copy(res.pos).addScaledVector(res.normal, -normalOffset);
          this.addGlyph(
            tmpP,
            res.startPos,
            res.normal.clone().negate(),
            phraseGlyph(phraseStart + ic + 5),
            kind,
            Math.max(0.06, res.shade * 0.95),
            res.flame ?? 0,
            glyphSize * sizeJit * 0.94,
            alpha * 0.92,
            delay,
            phaseBase + (res.phaseLocal ?? 0) + 0.4,
            sparkle * 0.45
          );
        }
      }
    }
    this.charCursor += 5;
  }

  /**
   * Lush Rounded David Austin English Garden Rose!
   * Broad scalloped cup-shaped petals (NO pointy star corners!) arranged in tight golden-angle
   * spiral with rich velvet heart depth and softly rolled-out cushion margins.
   */
  addRose({
    position,
    direction,
    scale = 1.0,
    petalCount = 42,
    openness = 1.0,
    delayBase = 0.0,
    stemTarget = new THREE.Vector3(0, -1.04, 0),
    density = 1.0,
    phaseOffset = 0,
    withStem = true,
    noteKey = 'roseGarden',
    dewCount = 2,
  }) {
    const dir = direction.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const origin = position.clone();
    const mat = new THREE.Matrix4().compose(origin, quat, new THREE.Vector3(scale, scale, scale));
    const nMat = new THREE.Matrix3().getNormalMatrix(mat);
    const budOrigin = origin.clone().addScaledVector(dir, -0.05 * scale);
    const goldenAngle = 2.399963229728653;

    this.hitTargets.push({
      pos: origin.clone().addScaledVector(dir, 0.14 * scale),
      radius: 0.40 * scale,
      species: 'rose',
      info: FLORIOGRAPHY_NOTES[noteKey] || FLORIOGRAPHY_NOTES.roseGarden,
    });

    for (let i = 0; i < petalCount; i++) {
      const t = i / Math.max(1, petalCount - 1);
      const az = i * goldenAngle + phaseOffset;
      const sinAz = Math.sin(az);
      const cosAz = Math.cos(az);

      // Soft rounded spiral garden rose dome (tight closed inner bud core -> cupped outer bowls)
      const ringRadius = (0.005 + Math.pow(t, 1.24) * 0.255) * (0.85 + openness * 0.15);
      const tilt = THREE.MathUtils.lerp(0.04, 1.12 * openness, Math.pow(t, 0.90));
      const petalW = THREE.MathUtils.lerp(0.20, 0.62, Math.pow(t, 0.56));
      const petalH = THREE.MathUtils.lerp(0.25, 0.44, Math.pow(t, 0.52));
      const baseLift = THREE.MathUtils.lerp(0.08, -0.07, t);
      // Gentle spooned bowl curvature wrapping horizontally around the rose heart (NOT pinching tip!)
      const bowlWrap = THREE.MathUtils.lerp(0.12, 0.18, t);
      // Soft rolling outer lip across the WHOLE broad upper arc (never a central pointy spike!)
      const lipRoll = THREE.MathUtils.lerp(0.018, 0.13 * openness, Math.pow(t, 1.25));
      const ruffleAmp = THREE.MathUtils.lerp(0.002, 0.015, t);
      const ruffleFreq = 2.0 + (i % 2);
      const pPhase = phaseOffset + i * 0.37;
      const cosTilt = Math.cos(tilt);
      const sinTilt = Math.sin(tilt);

      const pLocal = (u, v, target) => {
        const s = (u - 0.5) * 2.0; // -1..1
        // Very broad rounded cushion rose petal: swells wide early, gently semicircular at top!
        const baseTaper = Math.sin(Math.min(1, v * 1.45) * Math.PI * 0.5);
        const topDome = Math.sqrt(Math.max(0.04, 1.0 - Math.pow(Math.max(0, v - 0.52) / 0.48, 2.0) * 0.32));
        const widthEnv = Math.max(0.14, Math.pow(baseTaper, 0.58) * topDome);
        // Smooth circular arch height across width s (zero flat corners or spikes!)
        const archY = Math.sqrt(Math.max(0.12, 1.0 - s * s * 0.42));
        const notch = t > 0.35 ? Math.exp(-s * s * 14.0) * 0.025 * Math.pow(v, 2.4) : 0.0;

        const halfX = s * petalW * 0.5 * widthEnv;
        const heightY = v * petalH * (archY - notch);

        // Smooth cylindrical spoon cupping curving sides INWARD toward center + gentle rolled lip OUTWARD
        const cupZ = -s * s * bowlWrap * Math.sin(v * Math.PI * 0.72) * (1.0 - 0.35 * v);
        const lipSpan = Math.max(0.15, Math.cos(s * Math.PI * 0.42));
        const lipZ = Math.pow(Math.max(0, v - 0.55) / 0.45, 2.0) * lipRoll * lipSpan;
        const ruffle = Math.sin(s * Math.PI * ruffleFreq + pPhase) * ruffleAmp * Math.pow(v, 1.8);

        const ty = heightY * cosTilt - (cupZ + lipZ + ruffle) * sinTilt + baseLift;
        const tz = heightY * sinTilt + (cupZ + lipZ + ruffle) * cosTilt + ringRadius;
        return target.set(halfX * cosAz + tz * sinAz, ty, -halfX * sinAz + tz * cosAz);
      };

      const tmpA = new THREE.Vector3();
      const tmpB = new THREE.Vector3();
      const tmpC = new THREE.Vector3();
      const tmpN = new THREE.Vector3();

      const evalFn = (u, v) => {
        pLocal(u, v, tmpA);
        pLocal(Math.min(1, u + 0.015), v, tmpB);
        pLocal(u, Math.min(1, v + 0.015), tmpC);
        tmpN.crossVectors(tmpB.sub(tmpA), tmpC.sub(tmpA)).normalize();
        const radOut = new THREE.Vector3(tmpA.x, 0.15, tmpA.z);
        if (tmpN.dot(radOut) < 0) tmpN.negate();

        const pos = tmpA.clone().applyMatrix4(mat);
        const normal = tmpN.clone().applyMatrix3(nMat).normalize();
        const startPos = budOrigin.clone().addScaledVector(
          new THREE.Vector3(tmpA.x * 0.22, tmpA.y * 0.62 - 0.06, tmpA.z * 0.22).applyMatrix3(nMat),
          1.0
        );

        const s = Math.abs((u - 0.5) * 2.0);
        // Stronger velvety heart-to-blush-rim contrast so spiral petals separate vividly!
        const innerDepth = Math.pow(t, 0.85) * 0.34;
        const shade = Math.min(
          1,
          Math.max(0, 0.04 + innerDepth + v * 0.44 + Math.pow(v, 3.0) * 0.26 + s * s * 0.04)
        );
        return { pos, startPos, normal, shade, flame: 0, delayLocal: t * 0.8 + v * 0.2, phaseLocal: pPhase };
      };

      evalFn.rowWidth = (vc) => Math.max(0.45, Math.sin(Math.min(1, vc * 1.45) * Math.PI * 0.5));

      const isOuter = t > 0.35;
      this.addSurface({
        uSegs: isOuter ? 10 : 7,
        vSegs: isOuter ? 8 : 6,
        gRows: Math.max(3, Math.round((3.0 + t * 2.8) * density)),
        gCols: Math.max(6, Math.round((7.0 + t * 6.0) * density)),
        gVStart: 0.32,
        evalFn,
        kind: KIND.ROSE,
        delayBase: delayBase + t * 0.10,
        delaySpread: 0.07,
        phaseBase: pPhase,
        glyphSize: THREE.MathUtils.lerp(0.048, 0.060, t) * Math.max(0.76, Math.min(1.06, scale)),
        glyphAlpha: 0.94,
        sparkleChance: t > 0.6 ? 0.07 : 0.025,
        dualFaceGlyphs: t > 0.58,
        matrixChance: 0.05,
        edgeBoost: 0.14,
        normalOffset: 0.0085,
      });

      if (dewCount > 0 && t > 0.68 && (i % Math.max(1, Math.floor((petalCount * 0.32) / dewCount)) === 0)) {
        const dRes = evalFn(0.26 + this.rand() * 0.48, 0.68 + this.rand() * 0.22);
        this.addDewdrop(
          dRes.pos.clone().addScaledVector(dRes.normal, 0.006),
          dRes.startPos,
          KIND.ROSE,
          delayBase + t * 0.10 + 0.05,
          pPhase,
          (0.011 + this.rand() * 0.007) * Math.max(0.8, scale)
        );
        dewCount -= 1;
      }
    }

    // 5 slender curving emerald calyx sepals beneath each rose
    for (let sIdx = 0; sIdx < 5; sIdx++) {
      const az = (sIdx / 5) * Math.PI * 2 + phaseOffset + 0.25;
      const sinAz = Math.sin(az);
      const cosAz = Math.cos(az);
      const evalSepal = (u, v) => {
        const s = (u - 0.5) * 2.0;
        const w = 0.095 * Math.sin(Math.pow(1 - v * 0.85, 0.72) * Math.PI * 0.72);
        const r = 0.07 + v * 0.36;
        const y = -0.14 + Math.sin(v * 1.45) * 0.10 - Math.pow(v, 2.0) * 0.22;
        return {
          pos: new THREE.Vector3(s * w * cosAz + r * sinAz, y, -s * w * sinAz + r * cosAz).applyMatrix4(mat),
          startPos: budOrigin.clone(),
          normal: new THREE.Vector3(sinAz * 0.42, -0.80, cosAz * 0.42).applyMatrix3(nMat).normalize(),
          shade: 0.25 + v * 0.55,
          flame: 0.16,
          delayLocal: v * 0.4,
          phaseLocal: sIdx + phaseOffset,
        };
      };
      this.addSurface({
        uSegs: 4,
        vSegs: 5,
        gRows: 2,
        gCols: 3,
        evalFn: evalSepal,
        kind: KIND.STEM,
        delayBase: delayBase + 0.06,
        glyphSize: 0.046 * scale,
        glyphAlpha: 0.80,
        matrixChance: 0.35,
      });
    }

    // Rounded green receptacle joining sepals smoothly to stem
    const evalRecep = (u, v) => {
      const th = u * Math.PI * 2;
      const r = 0.028 + Math.sin(v * Math.PI) * 0.062;
      const y = -0.22 + v * 0.14;
      const local = new THREE.Vector3(Math.sin(th) * r, y, Math.cos(th) * r);
      const n = new THREE.Vector3(Math.sin(th), -0.35, Math.cos(th)).normalize();
      return {
        pos: local.applyMatrix4(mat),
        startPos: stemTarget.clone(),
        normal: n.applyMatrix3(nMat).normalize(),
        shade: 0.3 + v * 0.35,
        flame: 0.45,
        delayLocal: 0.3,
        phaseLocal: phaseOffset,
      };
    };
    this.addSurface({ uSegs: 8, vSegs: 4, skipGlyphs: true, evalFn: evalRecep, kind: KIND.STEM, delayBase: delayBase + 0.08 });

    if (withStem) {
      this.addStemCurve(
        origin.clone().addScaledVector(dir, -0.18 * scale),
        stemTarget,
        0.025 * Math.max(0.75, scale),
        delayBase + 0.10,
        phaseOffset,
        density
      );
    }
  }

  /**
   * Graceful Wine-Goblet / Champagne-Flute Dutch & Rembrandt Tulip!
   * Narrow nectar base -> soft rounded lower bowl -> gracefully upright / gently flared SEPARATED
   * oval tepal lips revealing glowing golden stamens inside — NEVER pinched shut like garlic!
   */
  addTulip({
    position,
    direction,
    scale = 1.0,
    openness = 0.42,
    delayBase = 0.08,
    stemTarget = new THREE.Vector3(0, -1.04, 0),
    density = 1.0,
    phaseOffset = 0,
    withLeaves = true,
    noteKey = 'tulipCup',
    dewCount = 1,
  }) {
    const dir = direction.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const origin = position.clone();
    const mat = new THREE.Matrix4().compose(origin, quat, new THREE.Vector3(scale, scale, scale));
    const nMat = new THREE.Matrix3().getNormalMatrix(mat);
    const budOrigin = origin.clone().addScaledVector(dir, -0.05 * scale);

    this.hitTargets.push({
      pos: origin.clone().addScaledVector(dir, 0.28 * scale),
      radius: 0.32 * scale,
      species: 'tulip',
      info: FLORIOGRAPHY_NOTES[noteKey] || FLORIOGRAPHY_NOTES.tulipCup,
    });

    // Authentic elegant Dutch tulip goblet proportions (rounded cup, softly parted upper lip!)
    const whorls = [
      { count: 3, offset: 0.0,         baseR: 0.048, bowlR: 0.132, height: 0.72, width: 0.39, flare: 0.01 + openness * 0.13, outer: false },
      { count: 3, offset: Math.PI / 3, baseR: 0.062, bowlR: 0.156, height: 0.69, width: 0.42, flare: 0.04 + openness * 0.17, outer: true },
    ];

    whorls.forEach((w, wIdx) => {
      for (let i = 0; i < w.count; i++) {
        const az = w.offset + (i / w.count) * Math.PI * 2 + phaseOffset;
        const sinAz = Math.sin(az);
        const cosAz = Math.cos(az);
        const pPhase = phaseOffset + wIdx * 1.3 + i * 2.09;

        const pLocal = (u, v, target) => {
          const s = (u - 0.5) * 2.0; // -1..1
          // Sleek oval-obovate tulip petal silhouette: graceful lower waist, broad rounded upper blade
          const baseCurve = Math.sin(Math.min(1, v * 1.35) * Math.PI * 0.5);
          const tipRound = Math.sqrt(Math.max(0.10, 1.0 - Math.pow(Math.max(0, v - 0.58) / 0.42, 2.0) * 0.52));
          const widthEnv = Math.max(0.14, Math.pow(baseCurve, 0.70) * tipRound);
          const halfX = s * w.width * 0.5 * widthEnv;

          const bowl = Math.pow(Math.sin(Math.min(1, v * 0.88) * Math.PI * 0.60), 0.74) * w.bowlR;
          const rimFlare = Math.pow(Math.max(0, v - 0.44) / 0.56, 1.85) * w.flare;
          const spoon = (1.0 - s * s) * (0.046 + Math.sin(v * Math.PI * 0.85) * 0.032);
          const gentleLip = Math.pow(Math.max(0, v - 0.76) / 0.24, 2.0) * 0.022;

          const r = w.baseR + bowl + rimFlare + spoon + gentleLip;
          const archRim = Math.sqrt(Math.max(0.28, 1.0 - s * s * 0.48));
          const height = v * w.height * (0.90 + 0.10 * archRim) - 0.04;
          const overlapTwist = s * 0.014 * (w.outer ? 1 : -1) * Math.sin(v * Math.PI);

          return target.set(
            (halfX + overlapTwist) * cosAz + r * sinAz,
            height,
            -(halfX + overlapTwist) * sinAz + r * cosAz
          );
        };

        const tmpA = new THREE.Vector3();
        const tmpB = new THREE.Vector3();
        const tmpC = new THREE.Vector3();
        const tmpN = new THREE.Vector3();

        const evalFn = (u, v) => {
          pLocal(u, v, tmpA);
          pLocal(Math.min(1, u + 0.015), v, tmpB);
          pLocal(u, Math.min(1, v + 0.015), tmpC);
          tmpN.crossVectors(tmpB.sub(tmpA), tmpC.sub(tmpA)).normalize();
          const radOut = new THREE.Vector3(tmpA.x, 0.12, tmpA.z);
          if (tmpN.dot(radOut) < 0) tmpN.negate();

          const pos = tmpA.clone().applyMatrix4(mat);
          const normal = tmpN.clone().applyMatrix3(nMat).normalize();
          const startPos = budOrigin.clone().addScaledVector(
            new THREE.Vector3(tmpA.x * 0.24, tmpA.y * 0.54 - 0.05, tmpA.z * 0.24).applyMatrix3(nMat),
            1.0
          );

          const s = Math.abs((u - 0.5) * 2.0);
          const flameWave = 0.5 + 0.5 * Math.sin(u * 13.0 + pPhase) * Math.cos(v * 5.0 - u * 3.5);
          const flame = flameWave * (1.0 - s * 0.35) * Math.sin(v * Math.PI * 0.90);
          const shade = Math.min(
            1,
            Math.max(0, 0.12 + Math.pow(v, 0.85) * 0.72 + Math.pow(v, 2.8) * 0.22 + s * 0.05)
          );
          return {
            pos,
            startPos,
            normal,
            shade,
            flame,
            delayLocal: (w.outer ? 0.30 : 0.05) + v * 0.45,
            phaseLocal: pPhase,
          };
        };

        evalFn.rowWidth = (vc) => Math.max(0.36, Math.sin(Math.min(1, vc * 1.35) * Math.PI * 0.5));

        this.addSurface({
          uSegs: 12,
          vSegs: 11,
          gRows: Math.max(9, Math.round(11 * density)),
          gCols: Math.max(9, Math.round(10 * density)),
          gVStart: 0.14,
          evalFn,
          kind: KIND.TULIP,
          delayBase: delayBase + wIdx * 0.04,
          delaySpread: 0.10,
          phaseBase: pPhase,
          glyphSize: 0.052 * Math.max(0.80, Math.min(1.06, scale)),
          glyphAlpha: 0.95,
          sparkleChance: 0.06,
          dualFaceGlyphs: true,
          matrixChance: 0.06,
          edgeBoost: 0.13,
          normalOffset: 0.008,
        });

        if (w.outer && dewCount > 0 && i === 0) {
          const dRes = evalFn(0.42 + this.rand() * 0.18, 0.65 + this.rand() * 0.18);
          this.addDewdrop(
            dRes.pos.clone().addScaledVector(dRes.normal, 0.006),
            dRes.startPos,
            KIND.TULIP,
            delayBase + 0.08,
            pPhase,
            (0.012 + this.rand() * 0.006) * Math.max(0.8, scale)
          );
        }
      }
    });

    // Real 3D Inner Floral Anatomy: 6 curved filaments + golden pollen anthers + central pistil!
    for (let st = 0; st < 6; st++) {
      const ang = (st / 6) * Math.PI * 2 + phaseOffset;
      const evalAnther = (u, v) => {
        const th = u * Math.PI * 2;
        const r = Math.sin(v * Math.PI) * 0.022;
        const baseR = 0.036 + Math.sin(v * 0.9) * 0.048;
        const ax = Math.sin(ang) * baseR + Math.cos(th) * r;
        const az = Math.cos(ang) * baseR + Math.sin(th) * r;
        const ay = 0.10 + v * 0.42;
        return {
          pos: new THREE.Vector3(ax, ay, az).applyMatrix4(mat),
          startPos: budOrigin.clone(),
          normal: new THREE.Vector3(Math.cos(th), 0.3, Math.sin(th)).applyMatrix3(nMat).normalize(),
          shade: 0.45 + v * 0.55,
          delayLocal: 0.4,
          phaseLocal: phaseOffset + st,
        };
      };
      this.addSurface({ uSegs: 5, vSegs: 4, skipGlyphs: true, evalFn: evalAnther, kind: KIND.STAMEN, delayBase: delayBase + 0.12 });

      const tipPos = new THREE.Vector3(Math.sin(ang) * 0.078, 0.48, Math.cos(ang) * 0.078).applyMatrix4(mat);
      this.addGlyph(
        tipPos,
        budOrigin,
        new THREE.Vector3(0, 1, 0).applyMatrix3(nMat).normalize(),
        GLYPH_INDEX['*'],
        KIND.STAMEN,
        1.0,
        0,
        0.072 * scale,
        1.0,
        delayBase + 0.12,
        phaseOffset + st,
        1.0
      );
    }

    const evalPistil = (u, v) => {
      const th = u * Math.PI * 2;
      const r = v < 0.72 ? 0.024 * (1 - v * 0.3) : 0.042 * Math.sin(((v - 0.65) / 0.35) * Math.PI);
      return {
        pos: new THREE.Vector3(Math.sin(th) * r, 0.06 + v * 0.34, Math.cos(th) * r).applyMatrix4(mat),
        startPos: budOrigin.clone(),
        normal: new THREE.Vector3(Math.sin(th), 0.5, Math.cos(th)).applyMatrix3(nMat).normalize(),
        shade: 0.7 + v * 0.3,
        delayLocal: 0.3,
        phaseLocal: phaseOffset,
      };
    };
    this.addSurface({ uSegs: 6, vSegs: 4, skipGlyphs: true, evalFn: evalPistil, kind: KIND.STAMEN, delayBase: delayBase + 0.11 });

    this.addStemCurve(
      origin.clone().addScaledVector(dir, -0.05 * scale),
      stemTarget,
      0.026 * Math.max(0.75, scale),
      delayBase + 0.08,
      phaseOffset,
      density
    );

    if (withLeaves) {
      const lAz = phaseOffset + 0.9;
      const lHeight = 0.88 * scale;
      const lWidth = 0.21 * scale;
      const evalLeaf = (u, v) => {
        const s = (u - 0.5) * 2.0;
        const w = lWidth * 0.5 * Math.pow(Math.sin(Math.pow(v, 0.62) * Math.PI), 0.74);
        const archR = 0.14 * scale + Math.sin(v * 2.15) * 0.24 * scale + v * 0.08 * scale;
        const fold = -Math.abs(s) * 0.052 * scale * Math.sin(v * Math.PI);
        const local = new THREE.Vector3(
          s * w * Math.cos(lAz) + (archR + fold) * Math.sin(lAz),
          -0.68 * scale + v * lHeight,
          -s * w * Math.sin(lAz) + (archR + fold) * Math.cos(lAz)
        );
        return {
          pos: local.applyMatrix4(mat),
          startPos: stemTarget.clone().lerp(origin, 0.45),
          normal: new THREE.Vector3(Math.sin(lAz), 0.32, Math.cos(lAz)).applyMatrix3(nMat).normalize(),
          shade: 0.24 + v * 0.62 + (1 - Math.abs(s)) * 0.16,
          flame: 0.52,
          delayLocal: v * 0.6,
          phaseLocal: lAz + v,
        };
      };
      this.addSurface({
        uSegs: 6,
        vSegs: 10,
        gRows: 6,
        gCols: 4,
        evalFn: evalLeaf,
        kind: KIND.STEM,
        delayBase: delayBase + 0.12,
        phaseBase: phaseOffset,
        glyphSize: 0.046,
        glyphAlpha: 0.84,
        dualFaceGlyphs: true,
        matrixChance: 0.30,
      });
    }
  }

  addStemCurve(start, end, radius, delayBase, phaseOffset, density = 1.0) {
    const mid = start.clone().lerp(end, 0.5);
    mid.x += Math.sin(phaseOffset) * 0.14;
    mid.z += Math.cos(phaseOffset) * 0.14;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const segs = 10;
    const radialSegs = 6;
    const frames = curve.computeFrenetFrames(segs, false);
    const rowIndices = [];

    for (let iv = 0; iv <= segs; iv++) {
      const v = iv / segs;
      const center = curve.getPointAt(v);
      const N = frames.normals[iv];
      const B = frames.binormals[iv];
      const r = radius * THREE.MathUtils.lerp(1.0, 0.72, v);
      const row = [];
      for (let iu = 0; iu <= radialSegs; iu++) {
        const u = iu / radialSegs;
        const ang = u * Math.PI * 2;
        const n = N.clone().multiplyScalar(Math.cos(ang)).addScaledVector(B, Math.sin(ang)).normalize();
        const p = center.clone().addScaledVector(n, r);
        row.push(this.addShellVertex(p, end, n, u, v, KIND.STEM, 0.3 + (1 - v) * 0.45, 0.50, delayBase, phaseOffset + v));
        if (iu < radialSegs && iv % 2 === 0 && density > 0.65) {
          this.addGlyph(
            p.clone().addScaledVector(n, 0.007),
            end,
            n,
            this.rand() < 0.55 ? GLYPH_INDEX[':'] : matrixGlyph(this.rand),
            KIND.STEM,
            0.3 + (1 - v) * 0.45,
            0.50,
            0.042,
            0.65,
            delayBase,
            phaseOffset + v + iu
          );
        }
      }
      rowIndices.push(row);
    }
    for (let iv = 0; iv < segs; iv++) {
      for (let iu = 0; iu < radialSegs; iu++) {
        const a = rowIndices[iv][iu];
        const b = rowIndices[iv][iu + 1];
        const c = rowIndices[iv + 1][iu];
        const d = rowIndices[iv + 1][iu + 1];
        this.sIdx.push(a, c, d, a, d, b);
      }
    }
  }

  /**
   * Compound Serrated Rose Leaf Spray spilling lushly over the sweetheart wrap rim!
   */
  addRoseLeafSpray(angle, tiltOut, radius, height, scale = 1.0, delayBase = 0.22) {
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const backTuck = cosA < -0.15 ? 0.72 : 1.0;
    const baseRoot = new THREE.Vector3(sinA * radius * backTuck, height, cosA * radius * backTuck);
    const configs = [
      { yaw: 0.0,   pitch: -0.04, lScale: 1.04, rOff: 0.16 },
      { yaw: -0.60, pitch: -0.10, lScale: 0.74, rOff: 0.05 },
      { yaw: 0.60,  pitch: -0.10, lScale: 0.74, rOff: 0.05 },
    ];

    configs.forEach((cfg, idx) => {
      const la = angle + cfg.yaw;
      const sinL = Math.sin(la);
      const cosL = Math.cos(la);
      const root = baseRoot.clone().add(new THREE.Vector3(sinA * cfg.rOff * scale, idx === 0 ? 0.08 * scale : 0.02, cosA * cfg.rOff * scale));
      const ls = scale * cfg.lScale;

      const evalFn = (u, v) => {
        const s = (u - 0.5) * 2.0;
        const baseEnv = Math.pow(Math.sin(Math.pow(v, 0.58) * Math.PI), 0.74);
        const tooth = 1.0 + Math.sin(v * Math.PI * 13.0) * 0.085 * Math.pow(Math.abs(s), 1.4) * Math.sin(v * Math.PI);
        const w = 0.25 * ls * baseEnv * tooth;
        const len = 0.74 * ls;
        const arch = Math.sin(v * Math.PI * 0.85) * 0.24 * ls + v * v * tiltOut * 0.48 * ls;
        const vFold = -Math.abs(s) * 0.05 * ls * Math.sin(v * Math.PI);
        const pos = root.clone().add(new THREE.Vector3(
          s * w * cosL + (arch + vFold) * sinL,
          v * len * 0.52 - Math.pow(v, 2.2) * 0.24 * ls + cfg.pitch * v * 0.2,
          -s * w * sinL + (arch + vFold) * cosL
        ));
        const normal = new THREE.Vector3(sinL * 0.72 - s * 0.26 * cosL, 0.62, cosL * 0.72 + s * 0.26 * sinL).normalize();
        return {
          pos,
          startPos: new THREE.Vector3(0, -1.04, 0),
          normal,
          shade: 0.22 + v * 0.54 + (1 - Math.abs(s)) * 0.22,
          flame: 0.15,
          delayLocal: v * 0.55 + idx * 0.08,
          phaseLocal: la + v,
        };
      };
      evalFn.rowWidth = (vc) => Math.max(0.32, Math.sin(Math.pow(vc, 0.58) * Math.PI));

      this.addSurface({
        uSegs: 8,
        vSegs: 11,
        gRows: idx === 0 ? 5 : 4,
        gCols: idx === 0 ? 5 : 4,
        evalFn,
        kind: KIND.STEM,
        delayBase,
        delaySpread: 0.10,
        phaseBase: la,
        glyphSize: 0.046,
        glyphAlpha: 0.84,
        matrixChance: 0.30,
        sparkleChance: 0.03,
      });

      if (idx === 0 && this.rand() < 0.24) {
        const dr = evalFn(0.42 + this.rand() * 0.16, 0.58 + this.rand() * 0.22);
        this.addDewdrop(
          dr.pos.clone().addScaledVector(dr.normal, 0.006),
          dr.startPos,
          KIND.STEM,
          delayBase + 0.08,
          la,
          0.014 * Math.max(0.85, scale)
        );
      }
    });
  }

  /**
   * Silver-Dollar Eucalyptus Sprig (delicate twig + paired velvety blue-mint coin leaves!)
   */
  addEucalyptusSprig(start, tipDir, length = 1.15, delayBase = 0.26, phase = 0) {
    const dir = tipDir.clone().normalize();
    const mid = start.clone().addScaledVector(dir, length * 0.52);
    mid.y += 0.18;
    const end = start.clone().addScaledVector(dir, length);
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

    this.addStemCurve(start, end, 0.011, delayBase, phase, 0.0);

    const pairs = 5;
    for (let p = 1; p <= pairs; p++) {
      const f = p / (pairs + 0.4);
      const pt = curve.getPointAt(f);
      const tang = curve.getTangentAt(f).normalize();
      const sideAxis = new THREE.Vector3().crossVectors(tang, new THREE.Vector3(0, 1, 0)).normalize();
      if (sideAxis.lengthSq() < 0.01) sideAxis.set(1, 0, 0);
      const coinR = THREE.MathUtils.lerp(0.145, 0.088, f);

      [-1, 1].forEach((side) => {
        const outDir = sideAxis.clone().multiplyScalar(side).addScaledVector(tang, 0.35).normalize();
        const upN = new THREE.Vector3().crossVectors(tang, outDir).normalize();
        if (upN.y < 0) upN.negate();

        const evalCoin = (u, v) => {
          const ang = u * Math.PI * 2;
          const rad = coinR * v * (0.94 + 0.10 * Math.cos(ang));
          const cup = -v * v * coinR * 0.22;
          const local = outDir.clone().multiplyScalar(coinR * 0.85 + Math.cos(ang) * rad)
            .addScaledVector(tang, Math.sin(ang) * rad)
            .addScaledVector(upN, cup);
          return {
            pos: pt.clone().add(local),
            startPos: new THREE.Vector3(0, -1.04, 0),
            normal: upN.clone().addScaledVector(outDir, Math.cos(ang) * 0.22 * v).normalize(),
            shade: 0.28 + 0.52 * v + 0.2 * (0.5 + 0.5 * Math.sin(ang)),
            flame: 0.88,
            delayLocal: f * 0.6,
            phaseLocal: phase + p + side,
          };
        };

        this.addSurface({ uSegs: 10, vSegs: 3, skipGlyphs: true, evalFn: evalCoin, kind: KIND.STEM, delayBase: delayBase + f * 0.06, delaySpread: 0.08 });
      });
    }
  }

  /**
   * Branched Gypsophila (Baby's Breath): delicate airy twigs tipped with plump 3D 5-petal starlets!
   */
  addBabysBreathSpray(center, floretCount = 7, delayBase = 0.26, phase = 0) {
    const start = new THREE.Vector3(0, -1.04, 0);
    const stemBase = center.clone().add(new THREE.Vector3(0, -0.34, 0)).lerp(new THREE.Vector3(0, -0.1, 0), 0.25);

    for (let i = 0; i < floretCount; i++) {
      const a = this.rand() * Math.PI * 2;
      const el = (this.rand() - 0.3) * Math.PI * 0.62;
      const r = 0.08 + this.rand() * 0.16;
      const fCenter = center.clone().add(new THREE.Vector3(
        Math.cos(el) * Math.cos(a) * r,
        Math.sin(el) * r,
        Math.cos(el) * Math.sin(a) * r
      ));

      if (i % 2 === 0) {
        this.addStemCurve(fCenter, stemBase, 0.005, delayBase, phase + i * 0.3, 0.0);
      }

      const fScale = 0.044 + this.rand() * 0.024;
      const fNormal = fCenter.clone().sub(center).normalize();
      if (fNormal.lengthSq() < 0.01) fNormal.set(0, 1, 0);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), fNormal);
      const m = new THREE.Matrix4().compose(fCenter, q, new THREE.Vector3(fScale, fScale, fScale));

      const evalFloret = (u, v) => {
        const th = u * Math.PI * 2;
        const lobe = 0.42 + 0.58 * Math.pow(Math.max(0, Math.cos(th * 2.5)), 1.45);
        const rad = v * lobe;
        const cup = v * v * 0.34;
        return {
          pos: new THREE.Vector3(Math.cos(th) * rad, cup, Math.sin(th) * rad).applyMatrix4(m),
          startPos: start,
          normal: fNormal.clone(),
          shade: v,
          delayLocal: this.rand() * 0.4,
          phaseLocal: phase + i,
        };
      };

      this.addSurface({ uSegs: 10, vSegs: 2, skipGlyphs: true, evalFn: evalFloret, kind: KIND.BABY, delayBase: delayBase + 0.02, delaySpread: 0.08 });

      this.addGlyph(
        fCenter.clone().addScaledVector(fNormal, 0.006),
        start,
        fNormal,
        this.rand() < 0.5 ? GLYPH_INDEX['·'] : GLYPH_INDEX['*'],
        KIND.BABY,
        0.72 + this.rand() * 0.28,
        0,
        0.042 + this.rand() * 0.022,
        0.92,
        delayBase + this.rand() * 0.05,
        phase + i * 0.4,
        0.65
      );
    }
  }

  /**
   * Korean Luxury Layered Sweetheart Silk-Organza Wrap + Cleanly Offset Gilded Edge Trim!
   * - Curved billowing U-dip front neckline (NO flat straight horizontal cut!)
   * - Wide rear crown backdrop wings pushed cleanly OUTSIDE all rear blooms (zero clipping!)
   */
  addBouquetWrap() {
    const waistY = -1.04;

    // 1. Pleated lower skirt & cinched waist cone with sweetheart curved upper neckline!
    const evalWrapCone = (u, v) => {
      const theta = u * Math.PI * 2;
      // Smooth front dip (theta ~ 0) rising cleanly up the sides & rear!
      const backBias = 0.5 - 0.5 * Math.cos(theta);
      const yTop = -0.32 + Math.pow(backBias, 0.72) * 0.72;
      const yBot = -2.38;
      const y = THREE.MathUtils.lerp(yBot, yTop, v);

      let baseR;
      if (y >= waistY) {
        const tv = (y - waistY) / Math.max(0.01, yTop - waistY);
        baseR = THREE.MathUtils.lerp(0.28, 1.30 + backBias * 0.22, Math.pow(tv, 0.86));
      } else {
        const tv = (waistY - y) / Math.max(0.01, waistY - yBot);
        baseR = THREE.MathUtils.lerp(0.28, 0.48, Math.pow(tv, 0.86));
      }

      const waistPinch = Math.min(1, Math.abs(y - waistY) / 0.42);
      const pleats = 16;
      const pleatWave = Math.sin(theta * pleats);
      const ruffleRim = Math.pow(Math.max(0, v - 0.65) / 0.35, 1.5) * (0.075 * Math.sin(theta * 8.0) * 0.5 + 0.06);
      const r = baseR + pleatWave * 0.065 * (0.24 + 0.76 * waistPinch);
      const pos = new THREE.Vector3(Math.sin(theta) * r, y + ruffleRim, Math.cos(theta) * r);
      const startPos = new THREE.Vector3(Math.sin(theta) * 0.22, waistY, Math.cos(theta) * 0.22);
      const normTheta = theta + Math.cos(theta * pleats) * 0.42;
      const normal = new THREE.Vector3(Math.sin(normTheta), 0.24, Math.cos(normTheta)).normalize();

      const crest = 0.5 + 0.5 * pleatWave;
      const shade = Math.min(1, 0.14 + Math.pow(crest, 1.8) * 0.62 + Math.pow(v, 3.0) * 0.26);
      return {
        pos,
        startPos,
        normal,
        shade,
        flame: 0.0,
        delayLocal: Math.abs(v - 0.48) * 0.5,
        phaseLocal: theta,
      };
    };

    this.addSurface({
      uSegs: 72,
      vSegs: 20,
      gRows: 20,
      gCols: 88,
      evalFn: evalWrapCone,
      kind: KIND.WRAP,
      delayBase: 0.30,
      delaySpread: 0.15,
      glyphSize: 0.050,
      glyphAlpha: 0.88,
      matrixChance: 0.62,
      sparkleChance: 0.14,
      edgeBoost: 0.08,
      normalOffset: 0.011,
    });

    // 2. Sculpted overlapping asymmetric Korean fan wing sheets (pushed cleanly outside back blooms!)
    const sheetSpecs = [
      { thCenter: Math.PI,          halfSpan: 0.82, hTop: 1.62, rTop: 1.78, foldAmp: 0.09, delay: 0.34, trim: true },
      { thCenter: Math.PI - 0.88,   halfSpan: 0.72, hTop: 1.38, rTop: 1.74, foldAmp: 0.08, delay: 0.36, trim: true },
      { thCenter: Math.PI + 0.88,   halfSpan: 0.72, hTop: 1.34, rTop: 1.74, foldAmp: 0.08, delay: 0.36, trim: true },
      { thCenter: -Math.PI * 0.46,  halfSpan: 0.64, hTop: 0.76, rTop: 1.68, foldAmp: 0.08, delay: 0.38, trim: true },
      { thCenter:  Math.PI * 0.46,  halfSpan: 0.64, hTop: 0.80, rTop: 1.68, foldAmp: 0.08, delay: 0.38, trim: true },
      // Soft draped front sweetheart wings wrapping delicately below the front collar leaves
      { thCenter: -0.46,            halfSpan: 0.54, hTop: 0.02, rTop: 1.38, foldAmp: 0.07, delay: 0.40, trim: true },
      { thCenter:  0.46,            halfSpan: 0.54, hTop: 0.02, rTop: 1.38, foldAmp: 0.07, delay: 0.40, trim: true },
    ];

    sheetSpecs.forEach((sh, sIdx) => {
      const layerOff = sIdx * 0.026; // crisp non-overlapping layer separation!
      const evalSheet = (u, v) => {
        const s = (u - 0.5) * 2.0;
        const theta = sh.thCenter + s * sh.halfSpan * (0.45 + 0.55 * Math.pow(v, 0.76));
        const topProfile = Math.pow(1.0 - s * s * 0.58, 0.68);
        const yTop = THREE.MathUtils.lerp(-0.26, sh.hTop, topProfile);
        const y = THREE.MathUtils.lerp(waistY + 0.03, yTop, v);
        const fold = Math.sin(s * Math.PI * 2.0) * sh.foldAmp * v + Math.sin(s * Math.PI * 4.0) * sh.foldAmp * 0.22 * v;
        const r = THREE.MathUtils.lerp(0.30, sh.rTop, Math.pow(v, 0.84)) + fold + layerOff;
        const pos = new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);
        const normal = new THREE.Vector3(Math.sin(theta), 0.24, Math.cos(theta)).normalize();
        return {
          pos,
          startPos: new THREE.Vector3(Math.sin(sh.thCenter) * 0.22, waistY, Math.cos(sh.thCenter) * 0.22),
          normal,
          shade: Math.min(1, 0.24 + v * 0.56 + (0.5 + 0.5 * Math.sin(s * Math.PI * 2.0)) * 0.22),
          flame: 0.0,
          delayLocal: v * 0.65,
          phaseLocal: sh.thCenter + s,
        };
      };

      this.addSurface({
        uSegs: 20,
        vSegs: 12,
        gRows: 8,
        gCols: 24,
        evalFn: evalSheet,
        kind: KIND.WRAP,
        delayBase: sh.delay,
        delaySpread: 0.14,
        glyphSize: 0.046,
        glyphAlpha: 0.68,
        matrixChance: 0.68,
        sparkleChance: 0.14,
      });

      // Clean gold / rose-gold trim tube hugging outer rim with zero z-fighting!
      if (sh.trim) {
        const evalTrim = (u, v) => {
          const edge = evalSheet(u, 0.996);
          const ang = v * Math.PI * 2;
          const tubeR = 0.014;
          edge.pos.y += Math.sin(ang) * tubeR;
          edge.pos.x += Math.sin(sh.thCenter) * Math.cos(ang) * tubeR;
          edge.pos.z += Math.cos(sh.thCenter) * Math.cos(ang) * tubeR;
          edge.flame = 0.85;
          edge.shade = 0.92;
          return edge;
        };
        this.addSurface({
          uSegs: 24,
          vSegs: 4,
          skipGlyphs: true,
          evalFn: evalTrim,
          kind: KIND.WRAP,
          delayBase: sh.delay + 0.03,
          delaySpread: 0.10,
        });
      }
    });
  }

  /**
   * Lush Couture Double-Loop Satin Ribbon Bow with Pleated Knot & Swallowtail Tails!
   */
  addRibbonBow() {
    const knot = new THREE.Vector3(0, -1.04, 0.36);
    const delayBase = 0.44;

    const evalBand = (u, v) => {
      const theta = u * Math.PI * 2;
      const y = -1.04 + (v - 0.5) * 0.24;
      const r = 0.315 + (1 - Math.abs(v - 0.5) * 2) * 0.052 + Math.sin(theta * 8.0) * 0.008;
      return {
        pos: new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r),
        startPos: new THREE.Vector3(0, -1.04, 0),
        normal: new THREE.Vector3(Math.sin(theta), 0, Math.cos(theta)).normalize(),
        shade: 0.45 + 0.50 * (1 - Math.abs(v - 0.5) * 2),
        delayLocal: 0.15,
        phaseLocal: theta,
      };
    };
    this.addSurface({ uSegs: 44, vSegs: 6, gRows: 5, gCols: 48, evalFn: evalBand, kind: KIND.RIBBON, delayBase, delaySpread: 0.08, glyphSize: 0.044, glyphAlpha: 0.88, matrixChance: 0.45, sparkleChance: 0.20 });

    const evalKnot = (u, v) => {
      const phi = (v - 0.5) * Math.PI * 0.96;
      const th = (u - 0.5) * Math.PI * 1.55;
      const pleat = 1.0 + Math.sin(phi * 10.0) * 0.06;
      const x = Math.sin(th) * Math.cos(phi) * 0.16 * pleat;
      const y = Math.sin(phi) * 0.142;
      const z = Math.cos(th) * Math.cos(phi) * 0.118 * pleat;
      return {
        pos: knot.clone().add(new THREE.Vector3(x, y, z)),
        startPos: knot.clone(),
        normal: new THREE.Vector3(x, y, z).normalize(),
        shade: 0.56 + Math.cos(th) * 0.36 + Math.sin(phi * 10.0) * 0.06,
        delayLocal: 0.15,
        phaseLocal: th + phi,
      };
    };
    this.addSurface({ uSegs: 16, vSegs: 12, gRows: 6, gCols: 9, evalFn: evalKnot, kind: KIND.RIBBON, delayBase: delayBase + 0.03, glyphSize: 0.044, glyphAlpha: 0.92, matrixChance: 0.38, sparkleChance: 0.22 });

    const loopSpecs = [
      { side: -1, spanX: 0.92, spanY: 0.34, depthZ: 0.19, width: 0.31, yaw: 0.11 },
      { side:  1, spanX: 0.92, spanY: 0.34, depthZ: 0.19, width: 0.31, yaw: -0.11 },
      { side: -1, spanX: 0.68, spanY: 0.25, depthZ: -0.02, width: 0.22, yaw: 0.34 },
      { side:  1, spanX: 0.68, spanY: 0.25, depthZ: -0.02, width: 0.22, yaw: -0.34 },
    ];

    loopSpecs.forEach((L, lIdx) => {
      const curve = new THREE.CatmullRomCurve3([
        knot.clone().add(new THREE.Vector3(L.side * 0.02, 0.01, 0.03)),
        knot.clone().add(new THREE.Vector3(L.side * L.spanX * 0.46, L.spanY * 0.96, L.depthZ * 0.98)),
        knot.clone().add(new THREE.Vector3(L.side * L.spanX, L.spanY * 0.18, L.depthZ * 0.52)),
        knot.clone().add(new THREE.Vector3(L.side * L.spanX * 0.56, -L.spanY * 0.65, L.depthZ * 0.25)),
        knot.clone().add(new THREE.Vector3(L.side * 0.02, -0.03, 0.02)),
      ]);
      const frontNormal = new THREE.Vector3(Math.sin(L.yaw), 0.12, Math.cos(L.yaw)).normalize();

      const evalLoop = (u, v) => {
        const pt = curve.getPointAt(v);
        const tang = curve.getTangentAt(v).normalize();
        const widthAxis = new THREE.Vector3().crossVectors(frontNormal, tang).normalize();
        const pinch = 0.32 + 0.68 * Math.sin(v * Math.PI);
        const s = (u - 0.5) * 2.0;
        const w = L.width * pinch;
        const pillow = (1.0 - s * s) * 0.068 * pinch;
        const crease = -Math.exp(-s * s * 14.0) * 0.018 * Math.sin(v * Math.PI);

        const pos = pt
          .clone()
          .addScaledVector(widthAxis, s * w * 0.5)
          .addScaledVector(frontNormal, pillow + crease);
        const normal = frontNormal.clone().addScaledVector(widthAxis, s * 0.34).normalize();
        const edgeBoost = Math.pow(Math.abs(s), 2.5) * 0.24;
        return {
          pos,
          startPos: knot.clone(),
          normal,
          shade: Math.min(1, 0.38 + 0.44 * (1 - Math.abs(s) * 0.6) + edgeBoost),
          delayLocal: Math.sin(v * Math.PI) * 0.45,
          phaseLocal: v * 2.0 + lIdx,
        };
      };

      this.addSurface({ uSegs: 12, vSegs: 28, gRows: 22, gCols: 9, evalFn: evalLoop, kind: KIND.RIBBON, delayBase: delayBase + 0.05, delaySpread: 0.12, phaseBase: lIdx, glyphSize: 0.046, glyphAlpha: 0.92, dualFaceGlyphs: true, matrixChance: 0.36, sparkleChance: 0.20, edgeBoost: 0.08 });
    });

    [-1, 1].forEach((side, tIdx) => {
      const curve = new THREE.CatmullRomCurve3([
        knot.clone().add(new THREE.Vector3(side * 0.05, -0.05, 0.06)),
        knot.clone().add(new THREE.Vector3(side * 0.25, -0.54, 0.23)),
        knot.clone().add(new THREE.Vector3(side * 0.40, -1.04, 0.24)),
        knot.clone().add(new THREE.Vector3(side * 0.47, -1.52, 0.15)),
      ]);
      const evalTail = (u, v) => {
        const s = (u - 0.5) * 2.0;
        const notchDepth = Math.max(0, 1.0 - Math.abs(s)) * 0.18;
        const vAdj = Math.min(1.0, v * (1.0 - notchDepth * Math.pow(v, 3.0)));
        const pt = curve.getPointAt(vAdj);
        const w = THREE.MathUtils.lerp(0.16, 0.27, vAdj);
        const twist = Math.sin(vAdj * 3.2 + tIdx) * 0.04;
        const pos = pt.clone().add(new THREE.Vector3(
          s * w * 0.5 * Math.cos(twist),
          0,
          s * w * 0.5 * Math.sin(twist) + Math.sin(vAdj * 3.8 + tIdx) * 0.036 + (1 - s * s) * 0.022
        ));
        const normal = new THREE.Vector3(side * 0.18 + Math.sin(twist) * 0.4, 0.12, 0.96).normalize();
        const edge = Math.pow(Math.abs(s), 2.5) * 0.22;
        return {
          pos,
          startPos: knot.clone(),
          normal,
          shade: Math.min(1, 0.44 + 0.40 * (1 - Math.abs(s) * 0.5) + edge),
          delayLocal: v * 0.65,
          phaseLocal: v * 1.8 + tIdx,
        };
      };
      this.addSurface({ uSegs: 10, vSegs: 22, gRows: 18, gCols: 9, evalFn: evalTail, kind: KIND.RIBBON, delayBase: delayBase + 0.08, delaySpread: 0.12, phaseBase: tIdx * 2, glyphSize: 0.046, glyphAlpha: 0.92, dualFaceGlyphs: true, matrixChance: 0.40, sparkleChance: 0.18 });
    });
  }

  build() {
    const shellGeo = new THREE.BufferGeometry();
    shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(this.sPos, 3));
    shellGeo.setAttribute('aStartPos', new THREE.Float32BufferAttribute(this.sStart, 3));
    shellGeo.setAttribute('normal', new THREE.Float32BufferAttribute(this.sNorm, 3));
    shellGeo.setAttribute('aUv', new THREE.Float32BufferAttribute(this.sUv, 2));
    shellGeo.setAttribute('aKind', new THREE.Float32BufferAttribute(this.sKind, 1));
    shellGeo.setAttribute('aShade', new THREE.Float32BufferAttribute(this.sShade, 1));
    shellGeo.setAttribute('aFlame', new THREE.Float32BufferAttribute(this.sFlame, 1));
    shellGeo.setAttribute('aDelay', new THREE.Float32BufferAttribute(this.sDelay, 1));
    shellGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(this.sPhase, 1));
    shellGeo.setIndex(this.sIdx);

    const glyphGeo = new THREE.BufferGeometry();
    glyphGeo.setAttribute('position', new THREE.Float32BufferAttribute(this.gPos, 3));
    glyphGeo.setAttribute('aStartPos', new THREE.Float32BufferAttribute(this.gStart, 3));
    glyphGeo.setAttribute('aNormal', new THREE.Float32BufferAttribute(this.gNorm, 3));
    glyphGeo.setAttribute('aGlyph', new THREE.Float32BufferAttribute(this.gGlyph, 1));
    glyphGeo.setAttribute('aKind', new THREE.Float32BufferAttribute(this.gKind, 1));
    glyphGeo.setAttribute('aShade', new THREE.Float32BufferAttribute(this.gShade, 1));
    glyphGeo.setAttribute('aFlame', new THREE.Float32BufferAttribute(this.gFlame, 1));
    glyphGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(this.gSize, 1));
    glyphGeo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(this.gAlpha, 1));
    glyphGeo.setAttribute('aDelay', new THREE.Float32BufferAttribute(this.gDelay, 1));
    glyphGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(this.gPhase, 1));
    glyphGeo.setAttribute('aSparkle', new THREE.Float32BufferAttribute(this.gSparkle, 1));

    const dewCount = this.dAnchor.length / 3;
    const baseDrop = new THREE.SphereGeometry(1, 10, 8);
    baseDrop.scale(1.0, 0.72, 1.0);
    const dewGeo = new THREE.InstancedBufferGeometry();
    dewGeo.index = baseDrop.index;
    dewGeo.attributes.position = baseDrop.attributes.position;
    dewGeo.attributes.normal = baseDrop.attributes.normal;
    dewGeo.setAttribute('aAnchor', new THREE.InstancedBufferAttribute(new Float32Array(this.dAnchor), 3));
    dewGeo.setAttribute('aStartAnchor', new THREE.InstancedBufferAttribute(new Float32Array(this.dStart), 3));
    dewGeo.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(this.dKind), 1));
    dewGeo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(new Float32Array(this.dDelay), 1));
    dewGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(new Float32Array(this.dPhase), 1));
    dewGeo.setAttribute('aDropScale', new THREE.InstancedBufferAttribute(new Float32Array(this.dScale), 1));
    dewGeo.instanceCount = dewCount;

    return {
      shellGeo,
      glyphGeo,
      dewGeo,
      hitTargets: this.hitTargets,
      stats: {
        glyphCount: this.gPos.length / 3,
        shellTriangles: this.sIdx.length / 3,
        dewCount,
      },
    };
  }
}

export function buildFallingPetalGeometry(count = 52) {
  const rand = mulberry32(77312);
  const segU = 6;
  const segV = 6;
  const pos = [];
  const uvs = [];
  const idx = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const width = Math.pow(Math.sin(Math.pow(v, 0.56) * Math.PI * 0.94), 0.72);
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = (u - 0.5) * 2.0;
      const x = s * width * 0.55;
      const y = (v - 0.5) * 1.15;
      const z = (s * s * 0.22 + Math.pow(v - 0.45, 2) * 0.30) + Math.sin(s * 3.0) * 0.03 * v;
      pos.push(x, y, z);
      uvs.push(u, v);
    }
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + segU + 1;
      const d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }

  const base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  base.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  base.setIndex(idx);
  base.computeVertexNormals();

  const inst = new THREE.InstancedBufferGeometry();
  inst.index = base.index;
  inst.attributes.position = base.attributes.position;
  inst.attributes.normal = base.attributes.normal;
  inst.attributes.uv = base.attributes.uv;

  const orbit = new Float32Array(count * 3);
  const params = new Float32Array(count * 3);
  const tilt = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    orbit[i * 3] = 1.65 + rand() * 2.35;
    orbit[i * 3 + 1] = 0.48 + rand() * 0.62;
    orbit[i * 3 + 2] = rand() * 12.0;
    params[i * 3] = 0.11 + rand() * 0.10;
    params[i * 3 + 1] = i % 3 === 0 ? 1.0 : 0.0;
    params[i * 3 + 2] = 0.9 + rand() * 1.4;
    tilt[i] = rand() * Math.PI * 2;
  }

  inst.setAttribute('aOrbit', new THREE.InstancedBufferAttribute(orbit, 3));
  inst.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 3));
  inst.setAttribute('aTilt', new THREE.InstancedBufferAttribute(tilt, 1));
  inst.instanceCount = count;
  return inst;
}

export function buildBouquetGeometry() {
  const b = new BouquetBuilder(20261225);

  // --- 9 Lush Rounded English Garden Roses (full 360°!) ---
  const roses = [
    { pos: [0.00, 0.56, 0.60],  dir: [0.00, 0.54, 0.84],  scale: 1.08, petals: 46, open: 1.00, delay: 0.00, density: 1.06, phase: 0.25, key: 'roseHero',   dew: 3 },
    { pos: [-0.90, 0.60, 0.22], dir: [-0.62, 0.66, 0.42], scale: 0.82, petals: 36, open: 0.94, delay: 0.12, density: 0.90, phase: 1.20, key: 'roseGarden', dew: 2 },
    { pos: [0.88, 0.58, -0.20], dir: [0.64, 0.68, -0.35], scale: 0.82, petals: 36, open: 0.92, delay: 0.16, density: 0.90, phase: 2.40, key: 'roseGarden', dew: 2 },
    { pos: [0.02, 0.86, -0.72], dir: [0.02, 0.72, -0.69], scale: 0.86, petals: 38, open: 0.94, delay: 0.20, density: 0.86, phase: 3.60, key: 'roseGarden', dew: 1 },
    { pos: [0.72, 0.20, 0.58],  dir: [0.56, 0.44, 0.70],  scale: 0.72, petals: 30, open: 0.88, delay: 0.22, density: 0.84, phase: 4.80, key: 'roseGarden', dew: 2 },
    { pos: [-0.72, 0.42, -0.64],dir: [-0.56, 0.58, -0.59],scale: 0.68, petals: 30, open: 0.86, delay: 0.26, density: 0.80, phase: 0.90, key: 'roseGarden', dew: 1 },
    { pos: [0.74, 0.30, -0.66], dir: [0.58, 0.52, -0.63], scale: 0.66, petals: 28, open: 0.84, delay: 0.28, density: 0.78, phase: 3.10, key: 'roseGarden', dew: 1 },
    { pos: [-0.82, 0.16, 0.62], dir: [-0.66, 0.48, 0.58], scale: 0.48, petals: 22, open: 0.46, delay: 0.26, density: 0.78, phase: 5.40, key: 'roseBud',    dew: 1 },
    { pos: [0.94, 0.98, 0.16],  dir: [0.52, 0.82, 0.22],  scale: 0.42, petals: 20, open: 0.40, delay: 0.28, density: 0.74, phase: 1.95, key: 'roseBud',    dew: 1 },
  ];
  roses.forEach((r) => {
    b.addRose({
      position: new THREE.Vector3(...r.pos),
      direction: new THREE.Vector3(...r.dir),
      scale: r.scale,
      petalCount: r.petals,
      openness: r.open,
      delayBase: r.delay,
      density: r.density,
      phaseOffset: r.phase,
      noteKey: r.key,
      dewCount: r.dew,
    });
  });

  // --- 8 Graceful Open-Cup Wine-Goblet Dutch & Rembrandt Tulips ---
  const tulips = [
    { pos: [0.68, 0.92, 0.30],  dir: [0.34, 0.90, 0.26],  scale: 0.82, open: 0.48, delay: 0.10, density: 1.00, phase: 0.4, leaves: true,  key: 'tulipHero', dew: 1 },
    { pos: [-0.62, 0.96, 0.32], dir: [-0.30, 0.90, 0.28], scale: 0.80, open: 0.42, delay: 0.14, density: 0.96, phase: 1.7, leaves: true,  key: 'tulipHero', dew: 1 },
    { pos: [0.06, 1.18, -0.14], dir: [0.06, 0.96, -0.18], scale: 0.84, open: 0.38, delay: 0.18, density: 0.94, phase: 3.1, leaves: false, key: 'tulipCup',  dew: 1 },
    { pos: [1.14, 0.56, 0.26],  dir: [0.66, 0.68, 0.30],  scale: 0.72, open: 0.62, delay: 0.22, density: 0.90, phase: 4.3, leaves: true,  key: 'tulipCup',  dew: 1 },
    { pos: [0.56, 0.88, -0.74], dir: [0.36, 0.82, -0.44], scale: 0.76, open: 0.44, delay: 0.24, density: 0.88, phase: 2.5, leaves: false, key: 'tulipCup',  dew: 1 },
    { pos: [-0.88, 0.84, -0.38],dir: [-0.56, 0.76, -0.34],scale: 0.76, open: 0.46, delay: 0.26, density: 0.88, phase: 5.0, leaves: false, key: 'tulipCup',  dew: 1 },
    { pos: [-0.48, 0.20, 0.84], dir: [-0.32, 0.72, 0.62], scale: 0.56, open: 0.24, delay: 0.28, density: 0.84, phase: 0.9, leaves: false, key: 'tulipBud',  dew: 1 },
    { pos: [-0.28, 0.60, -0.88],dir: [-0.18, 0.74, -0.64],scale: 0.66, open: 0.38, delay: 0.28, density: 0.82, phase: 2.9, leaves: false, key: 'tulipCup',  dew: 0 },
  ];
  tulips.forEach((t) => {
    b.addTulip({
      position: new THREE.Vector3(...t.pos),
      direction: new THREE.Vector3(...t.dir),
      scale: t.scale,
      openness: t.open,
      delayBase: t.delay,
      density: t.density,
      phaseOffset: t.phase,
      withLeaves: t.leaves,
      noteKey: t.key,
      dewCount: t.dew,
    });
  });

  // --- Full 360° Compound Serrated Rose Foliage Collar spilling over the wrap! ---
  const sprayCount = 16;
  for (let i = 0; i < sprayCount; i++) {
    const az = (i / sprayCount) * Math.PI * 2 + 0.14;
    const isOuter = i % 2 === 0;
    b.addRoseLeafSpray(
      az,
      isOuter ? 1.24 : 0.86,
      isOuter ? 0.78 : 0.62,
      isOuter ? -0.18 : -0.06,
      isOuter ? 1.04 : 0.86,
      0.22 + (i % 4) * 0.024
    );
  }

  // --- Asymmetrical Silver-Dollar Eucalyptus Sprigs framing the dome ---
  const eucaSpecs = [
    { start: [-0.52, 0.20, 0.10],  dir: [-0.84, 0.56, 0.22], len: 1.12, delay: 0.26, phase: 0.3 },
    { start: [0.56, 0.18, 0.08],   dir: [0.82, 0.54, 0.22],  len: 1.10, delay: 0.28, phase: 1.4 },
    { start: [-0.42, 0.40, -0.30], dir: [-0.66, 0.68, -0.30],len: 1.12, delay: 0.28, phase: 2.2 },
    { start: [0.42, 0.44, -0.32],  dir: [0.62, 0.72, -0.28], len: 1.08, delay: 0.30, phase: 3.1 },
    { start: [-0.14, 0.58, -0.44], dir: [-0.28, 0.82, -0.44],len: 1.14, delay: 0.30, phase: 4.0 },
    { start: [0.16, 0.54, -0.42],  dir: [0.24, 0.84, -0.42], len: 1.10, delay: 0.32, phase: 4.8 },
    { start: [-0.58, -0.02, 0.52], dir: [-0.72, 0.34, 0.62], len: 0.96, delay: 0.32, phase: 5.5 },
    { start: [0.58, -0.04, 0.50],  dir: [0.72, 0.32, 0.62],  len: 0.96, delay: 0.32, phase: 6.1 },
  ];
  eucaSpecs.forEach((e) => {
    b.addEucalyptusSprig(new THREE.Vector3(...e.start), new THREE.Vector3(...e.dir), e.len, e.delay, e.phase);
  });

  // --- Branched Baby's Breath (Gypsophila) 5-Petal Starlets ---
  const bbPositions = [
    [-0.50, 0.90, 0.64], [0.54, 0.86, 0.64], [0.02, 1.14, 0.34],
    [-0.96, 0.92, 0.42], [0.94, 0.94, 0.14], [-1.18, 0.48, 0.22],
    [1.18, 0.74, 0.06], [0.34, 1.24, -0.44], [-0.46, 1.18, -0.32],
    [0.98, 0.38, -0.48], [-0.28, 0.72, -0.90], [0.44, 0.62, -0.86],
    [-1.04, 0.64, -0.14], [0.08, 0.04, 0.98],
  ];
  bbPositions.forEach((p, idx) => {
    b.addBabysBreathSpray(new THREE.Vector3(...p), 7, 0.27 + (idx % 4) * 0.022, idx * 0.85);
  });

  b.addBouquetWrap();
  b.addRibbonBow();
  return b.build();
}

export function buildBokehGeometry(count = 360) {
  const rand = mulberry32(99173);
  const pos = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const tint = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const isBokeh = i < 42;
    const r = isBokeh ? 2.4 + rand() * 3.8 : 1.5 + Math.pow(rand(), 0.75) * 4.5;
    const th = rand() * Math.PI * 2;
    const y = (rand() - 0.44) * 6.4;
    pos[i * 3] = Math.cos(th) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(th) * r;
    size[i] = isBokeh ? 2.4 + rand() * 3.2 : 0.65 + rand() * 1.15;
    phase[i] = rand() * Math.PI * 2;
    tint[i] = rand();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1));
  return geo;
}

/**
 * Shared Lissajous / figure-8 butterfly orbit definitions so both the 3D articulated
 * butterflies AND their shimmering golden fairy-dust trails stay in exact lockstep!
 */
export const BUTTERFLY_ORBITS = [
  { rx: 1.48, rz: 1.42, baseY: 1.42, ampY: 0.42, speed: 0.34, phase: 0.2,  scale: 0.19, flap: 7.4 },
  { rx: 1.72, rz: 1.65, baseY: 0.96, ampY: 0.48, speed: -0.28, phase: 1.7, scale: 0.17, flap: 8.1 },
  { rx: 1.32, rz: 1.28, baseY: 1.74, ampY: 0.36, speed: 0.38, phase: 3.1,  scale: 0.15, flap: 8.8 },
  { rx: 2.02, rz: 1.88, baseY: 0.62, ampY: 0.56, speed: 0.24, phase: 4.4,  scale: 0.18, flap: 7.0 },
  { rx: 1.56, rz: 1.50, baseY: 1.22, ampY: 0.45, speed: -0.32, phase: 5.5, scale: 0.16, flap: 8.4 },
  { rx: 1.94, rz: 1.76, baseY: 1.52, ampY: 0.38, speed: 0.26, phase: 2.3,  scale: 0.14, flap: 9.2 },
  { rx: 1.22, rz: 1.18, baseY: 1.05, ampY: 0.32, speed: -0.36, phase: 0.9, scale: 0.14, flap: 8.6 },
  { rx: 2.25, rz: 2.08, baseY: 0.24, ampY: 0.52, speed: 0.21, phase: 3.8,  scale: 0.16, flap: 7.6 },
];

/**
 * Builds one ultra-graceful sculpted 3D swallowtail/morpho butterfly mesh:
 * - Articulated left & right curved forewings + scalloped hindwings with delicate tails
 * - Slender curved thorax/abdomen + pair of swept delicate antennae
 * Attributes: aSide (-1 left, +1 right, 0 body), aPart (0 forewing, 1 hindwing, 2 body)
 */
export function buildButterflyGeometry() {
  const pos = [];
  const uvs = [];
  const sideArr = [];
  const partArr = [];
  const idx = [];

  const pushPatch = (uSegs, vSegs, side, part, evalFn) => {
    const baseIdx = pos.length / 3;
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const p = evalFn(u, v);
        pos.push(p.x * side, p.y, p.z);
        uvs.push(u, v);
        sideArr.push(side);
        partArr.push(part);
      }
    }
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = baseIdx + iv * (uSegs + 1) + iu;
        const b = a + 1;
        const c = a + uSegs + 1;
        const d = c + 1;
        if (side >= 0) idx.push(a, b, d, a, d, c);
        else idx.push(a, d, b, a, c, d);
      }
    }
  };

  [-1, 1].forEach((side) => {
    // Graceful broad arched forewing (u = root->tip, v = trailing->leading costal edge)
    pushPatch(10, 9, side, 0.0, (u, v) => {
      const span = 1.05;
      const tipRound = Math.sqrt(Math.max(0.05, 1.0 - Math.pow(Math.max(0, u - 0.65) / 0.35, 2.0) * 0.72));
      const rootNarrow = Math.pow(Math.sin(Math.min(1, u * 1.65) * Math.PI * 0.5), 0.58);
      const chord = (0.28 + 0.64 * rootNarrow) * tipRound;
      const sweepZ = Math.pow(u, 1.3) * 0.34;
      const scallop = 1.0 + Math.sin(v * Math.PI * 4.0) * 0.03 * Math.pow(u, 2.0);
      const x = (0.04 + u * span * scallop);
      const z = (v - 0.32) * chord + sweepZ;
      const camber = Math.sin(u * Math.PI * 0.9) * 0.065 + Math.sin(v * Math.PI) * 0.025;
      return { x, y: camber, z };
    });

    // Graceful scalloped rounded teardrop hindwing in smooth polar-fan coordinates!
    pushPatch(12, 12, side, 1.0, (u, v) => {
      // Fan angle from upper overlap (0.08 rad) gracefully around to bottom inner tail (-1.42 rad)
      const ang = THREE.MathUtils.lerp(-1.42, 0.08, v);
      const lobe = 0.72 + 0.14 * Math.sin(v * Math.PI);
      const scallop = Math.sin(v * Math.PI * 5.0) * 0.036 * Math.pow(u, 1.5);
      const tail = Math.exp(-Math.pow((v - 0.36) / 0.10, 2.0)) * 0.28 * Math.pow(u, 2.0);
      const rad = 0.03 + u * (lobe + scallop + tail);
      const x = Math.cos(ang) * rad + 0.02;
      const z = Math.sin(ang) * rad - 0.04;
      const camber = Math.sin(u * Math.PI * 0.85) * 0.042 - 0.012;
      return { x, y: camber, z };
    });

    // Delicate curved antenna
    const antBase = pos.length / 3;
    const antSegs = 6;
    for (let i = 0; i <= antSegs; i++) {
      const t = i / antSegs;
      const x = (0.018 + Math.pow(t, 1.4) * 0.22) * side;
      const y = 0.02 + Math.sin(t * 2.2) * 0.055;
      const z = 0.28 + t * 0.36;
      const w = t > 0.8 ? 0.018 : 0.008;
      pos.push(x - w, y, z, x + w, y, z);
      uvs.push(t, 0, t, 1);
      sideArr.push(0, 0);
      partArr.push(2.0, 2.0);
    }
    for (let i = 0; i < antSegs; i++) {
      const a = antBase + i * 2;
      idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  });

  // Slender velvety body (thorax + abdomen)
  pushPatch(6, 10, 1.0, 2.0, (u, v) => {
    const th = u * Math.PI * 2;
    const z = -0.44 + v * 0.74;
    const profile = 0.036 * Math.sin(v * Math.PI) * (v > 0.62 ? 1.25 : 0.88);
    return { x: Math.cos(th) * profile, y: Math.sin(th) * profile, z };
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aSide', new THREE.Float32BufferAttribute(sideArr, 1));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(partArr, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shimmering fairy-dust sparkle trail following behind each orbiting butterfly!
 */
export function buildButterflyTrailGeometry(perButterfly = 18) {
  const count = BUTTERFLY_ORBITS.length * perButterfly;
  const pos = new Float32Array(count * 3);
  const bIdx = new Float32Array(count);
  const lag = new Float32Array(count);
  const jitter = new Float32Array(count * 3);
  const rand = mulberry32(44219);

  let k = 0;
  BUTTERFLY_ORBITS.forEach((_, i) => {
    for (let j = 0; j < perButterfly; j++) {
      bIdx[k] = i;
      lag[k] = (j + 1) / perButterfly; // 0..1 trail tail
      jitter[k * 3] = (rand() - 0.5) * 0.14;
      jitter[k * 3 + 1] = (rand() - 0.5) * 0.12;
      jitter[k * 3 + 2] = (rand() - 0.5) * 0.14;
      k += 1;
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aBfIndex', new THREE.BufferAttribute(bIdx, 1));
  geo.setAttribute('aLag', new THREE.BufferAttribute(lag, 1));
  geo.setAttribute('aJitter', new THREE.BufferAttribute(jitter, 3));
  return geo;
}
