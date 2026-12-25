import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  THEMES,
  THEME_ORDER,
  LIGHTING_MOODS,
  MOOD_ORDER,
  RENDER_MODES,
  WRAP_STYLES,
  WRAP_ORDER,
  BUTTERFLY_STYLES,
  BUTTERFLY_ORDER,
  MOTION_MODES,
  CAMERA_PRESETS,
  CODER_HANDLE,
  DEFAULT_LETTER,
  readInitialState,
  buildShareUrl,
} from './config.js';
import { createGlyphAtlas, createTagTexture } from './atlas.js';
import { RomanticAudioEngine, TRACKS } from './audio.js';
import {
  createThemeUniforms,
  applyThemeToUniforms,
  applyMoodToUniforms,
  createBotanicalShellMaterial,
  createGlyphMaterial,
  createDewdropMaterial,
  createFallingPetalMaterial,
  createAuraMaterial,
  createStageHaloMaterial,
  createBokehMaterial,
  createButterflyMaterial,
  createButterflyTrailMaterial,
} from './shaders.js';
import {
  buildBouquetGeometry,
  buildFallingPetalGeometry,
  buildBokehGeometry,
  BUTTERFLY_ORBITS,
  buildButterflyGeometry,
  buildButterflyTrailGeometry,
} from './geometry.js';

const state = readInitialState();
const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const canvas = document.getElementById('scene-canvas');
const preloader = document.getElementById('preloader');
const preloaderFill = document.getElementById('preloader-fill');
const captionTop = document.getElementById('caption-top');
const captionBottom = document.getElementById('caption-bottom');
const openingEl = document.getElementById('opening-caption');
const closingEl = document.getElementById('closing-caption');
const gestureHint = document.getElementById('gesture-hint');
const toastEl = document.getElementById('toast');
const whisperEl = document.getElementById('flower-whisper');
const whisperTitle = document.getElementById('whisper-title');
const whisperText = document.getElementById('whisper-text');
const fallbackEl = document.getElementById('webgl-fallback');
const codeContent = document.getElementById('code-content');
const appEl = document.getElementById('app');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2300);
}

let whisperTimer = null;
function showWhisper(title, text) {
  whisperTitle.textContent = title;
  whisperText.textContent = text;
  whisperEl.classList.add('is-visible');
  clearTimeout(whisperTimer);
  whisperTimer = setTimeout(() => whisperEl.classList.remove('is-visible'), 4000);
}

function hexToRgba(hex, alpha) {
  const c = new THREE.Color(hex);
  return `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, ${alpha})`;
}

function updateCssTheme(theme, mood) {
  const root = document.documentElement.style;
  root.setProperty('--accent', theme.accent);
  root.setProperty('--accent-soft', theme.accentSoft);
  root.setProperty('--accent-glow', hexToRgba(theme.aura, 0.42));
  root.setProperty('--accent-tint', hexToRgba(theme.accent, 0.18));
  root.setProperty('--accent-border', hexToRgba(theme.accentSoft, 0.36));
  root.setProperty('--trim', theme.trimCol || theme.ribbonHi);
  root.setProperty('--bg-top', mood.bgTop);
  root.setProperty('--bg-bottom', mood.bgBottom);
}

function rgbStr(hex) {
  const c = new THREE.Color(hex);
  const s = (v) => Math.round(Math.pow(v, 1 / 2.2) * 255);
  return `[${s(c.r)}, ${s(c.g)}, ${s(c.b)}]`;
}

function renderCodePanel(stats) {
  const theme = THEMES[state.theme];
  const mood = LIGHTING_MOODS[state.mood];
  const wrap = WRAP_STYLES[state.wrap];
  const bf = BUTTERFLY_STYLES[state.butterfly];
  const esc = (str) =>
    String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lines = [
    `<span class="code-cmt"># Eternal Bouquet · 3-Mode Botanical WebGL Engine</span>`,
    `<span class="code-kw">CODER</span>         = <span class="code-str">"${CODER_HANDLE}"</span>`,
    `<span class="code-kw">RECIPIENT</span>     = <span class="code-str">"${esc(state.tag)}"</span>`,
    `<span class="code-kw">RENDER_MODE</span>   = <span class="code-str">"${state.mode}"</span>  <span class="code-cmt"># hybrid | realistic | ascii</span>`,
    `<span class="code-kw">WRAP_STYLE</span>    = <span class="code-str">"${wrap.id}"</span>  <span class="code-cmt"># ${wrap.label}</span>`,
    `<span class="code-kw">BUTTERFLIES</span>   = <span class="code-num">${BUTTERFLY_ORBITS.length}</span>  <span class="code-cmt"># style="${bf.id}"</span>`,
    `<span class="code-kw">LIGHT_MOOD</span>    = <span class="code-str">"${mood.id}"</span>  <span class="code-cmt"># ${mood.label}</span>`,
    `<span class="code-kw">ACCENT_THEME</span>  = <span class="code-str">"${theme.id}"</span>  <span class="code-cmt"># ${theme.label}</span>`,
    ``,
    `<span class="code-cmt"># Sculpted 360° Botanical Composition</span>`,
    `<span class="code-kw">ROSES</span>         = <span class="code-num">9</span>     <span class="code-cmt"># David Austin garden + buds</span>`,
    `<span class="code-kw">TULIPS</span>        = <span class="code-num">8</span>     <span class="code-cmt"># Rembrandt goblets + 3D stamens</span>`,
    `<span class="code-kw">DEWDROPS</span>      = <span class="code-num">${stats.dewCount}</span>    <span class="code-cmt"># Fresnel water droplets</span>`,
    `<span class="code-kw">SHELL_TRIS</span>    = <span class="code-num">${stats.shellTriangles.toLocaleString()}</span>`,
    `<span class="code-kw">GLYPHS</span>        = <span class="code-num">${stats.glyphCount.toLocaleString()}</span>`,
    ``,
    `<span class="code-cmt"># Active Palette</span>`,
    `<span class="code-kw">THEME</span> = {`,
    `    <span class="code-str">"rose_core"</span>:  <span class="code-fn">${rgbStr(theme.roseCore)}</span>,`,
    `    <span class="code-str">"tulip_tip"</span>:  <span class="code-fn">${rgbStr(theme.tulipTip)}</span>,`,
    `    <span class="code-str">"eucalyptus"</span>: <span class="code-fn">${rgbStr(theme.eucaLight)}</span>,`,
    `    <span class="code-str">"satin_bow"</span>:  <span class="code-fn">${rgbStr(theme.ribbonHi)}</span>,`,
    `}`,
    ``,
    `<span class="code-cmt"># Tap a flower, tag, or butterfly ♥</span>`,
  ];
  codeContent.innerHTML = lines.join('\n');
}

function initScene() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    fallbackEl.hidden = false;
    preloader.classList.add('is-done');
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // Preserve V1's beloved luminous exposure by default (user-tunable via Brightness slider!)
  let baseExposure = 1.08;
  renderer.toneMappingExposure = baseExposure;

  const scene = new THREE.Scene();
  const activeTheme = THEMES[state.theme];
  const activeMood = LIGHTING_MOODS[state.mood];
  scene.background = new THREE.Color(activeMood.bgBottom);
  updateCssTheme(activeTheme, activeMood);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 65);

  function heroDistanceScale() {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    if (aspect < 0.58) return 1.56;
    if (aspect < 0.76) return 1.42;
    if (aspect < 1.0) return 1.20;
    return 1.0;
  }

  const params = new URLSearchParams(window.location.search);
  const initialPresetName = params.get('view') || 'hero';
  const initialPreset = CAMERA_PRESETS[initialPresetName] || CAMERA_PRESETS.hero;
  const scale0 = initialPresetName === 'hero' ? heroDistanceScale() : 1.0;
  camera.position.set(
    initialPreset.pos[0] * scale0,
    initialPreset.pos[1],
    initialPreset.pos[2] * scale0
  );

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.zoomSpeed = 0.72;
  controls.minDistance = 1.85;
  controls.maxDistance = 10.2 * heroDistanceScale();
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.minPolarAngle = 0.08;
  controls.autoRotate = !prefersReducedMotion && state.motion === 'orbit' && !params.has('view');
  controls.autoRotateSpeed = 0.58;
  controls.target.set(...initialPreset.target);
  controls.update();

  let motionMode = params.has('view') ? 'still' : (prefersReducedMotion ? 'still' : state.motion);
  let swayPhase = 0;

  // V1 soft luminous bloom by default (user-tunable via Glow slider!)
  let glowSliderVal = 0.28;
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(dpr);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    glowSliderVal,
    0.52,
    0.72
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  preloaderFill.style.width = '40%';

  // Shared uniforms
  const themeUniforms = createThemeUniforms(activeTheme, activeMood);
  const modeEntry = RENDER_MODES.find((m) => m.id === state.mode) || RENDER_MODES[0];
  let targetRenderMode = modeEntry.value;
  themeUniforms.uRenderMode.value = modeEntry.value;

  function applyWrapStyle(wrapId) {
    const w = WRAP_STYLES[wrapId] || WRAP_STYLES.ivory;
    const th = THEMES[state.theme];
    themeUniforms.uWrapHi.value.set(w.hi || th.wrapHi);
    themeUniforms.uWrapLo.value.set(w.lo || th.wrapLo);
    themeUniforms.uWrapVelvet.value.set(w.velvet || th.wrapVelvet);
  }
  applyWrapStyle(state.wrap);

  // Back radial aura billboard
  const auraGeo = new THREE.PlaneGeometry(13.5, 13.5);
  const auraMat = createAuraMaterial(themeUniforms);
  const auraMesh = new THREE.Mesh(auraGeo, auraMat);
  auraMesh.renderOrder = -10;
  auraMesh.position.set(0, 0.35, -2.8);
  scene.add(auraMesh);

  // Subtle floor reflection halo ring
  const stageHaloGeo = new THREE.PlaneGeometry(4.6, 4.6);
  stageHaloGeo.rotateX(-Math.PI / 2);
  const stageHaloMat = createStageHaloMaterial(themeUniforms);
  const stageHalo = new THREE.Mesh(stageHaloGeo, stageHaloMat);
  stageHalo.position.set(0, -2.55, 0);
  scene.add(stageHalo);

  // Bouquet root group
  const bouquetGroup = new THREE.Group();
  bouquetGroup.position.y = 0.16;
  scene.add(bouquetGroup);

  const atlas = createGlyphAtlas();
  preloaderFill.style.width = '68%';

  const { shellGeo, glyphGeo, dewGeo, hitTargets, stats } = buildBouquetGeometry();
  const fallingGeo = buildFallingPetalGeometry(52);
  const bokehGeo = buildBokehGeometry(360);

  const shellMat = createBotanicalShellMaterial(themeUniforms);
  const glyphMat = createGlyphMaterial(atlas, themeUniforms);
  const dewMat = createDewdropMaterial(themeUniforms);
  const fallingMat = createFallingPetalMaterial(themeUniforms);
  const bokehMat = createBokehMaterial(themeUniforms);

  const shellMesh = new THREE.Mesh(shellGeo, shellMat);
  const glyphPoints = new THREE.Points(glyphGeo, glyphMat);
  const dewMesh = new THREE.Mesh(dewGeo, dewMat);
  const fallingMesh = new THREE.Mesh(fallingGeo, fallingMat);
  const bokehPoints = new THREE.Points(bokehGeo, bokehMat);

  shellMesh.frustumCulled = false;
  glyphPoints.frustumCulled = false;
  dewMesh.frustumCulled = false;
  fallingMesh.frustumCulled = false;
  bokehPoints.frustumCulled = false;

  bouquetGroup.add(shellMesh);
  bouquetGroup.add(glyphPoints);
  bouquetGroup.add(dewMesh);
  scene.add(fallingMesh);
  scene.add(bokehPoints);

  // --- 8 Sculpted Iridescent 3D Butterflies + Shimmering Fairy-Dust Trails! ---
  const bfGroup = new THREE.Group();
  scene.add(bfGroup);

  const bfGeo = buildButterflyGeometry();
  const bfMats = [];
  const bfMeshes = [];
  const rayTargets = [];

  BUTTERFLY_ORBITS.forEach((orb, idx) => {
    const mat = createButterflyMaterial(themeUniforms);
    mat.uniforms.uFlapFreq.value = orb.flap;
    mat.uniforms.uPhase.value = orb.phase;
    const mesh = new THREE.Mesh(bfGeo, mat);
    mesh.scale.setScalar(orb.scale);
    mesh.userData = { type: 'butterfly', index: idx };
    bfGroup.add(mesh);
    bfMats.push(mat);
    bfMeshes.push(mesh);
    rayTargets.push(mesh);
  });

  const bfTrailPer = 18;
  const bfTrailGeo = buildButterflyTrailGeometry(bfTrailPer);
  const bfTrailMat = createButterflyTrailMaterial(themeUniforms);
  const bfTrailPoints = new THREE.Points(bfTrailGeo, bfTrailMat);
  bfTrailPoints.frustumCulled = false;
  scene.add(bfTrailPoints);

  const bfTrailPos = bfTrailGeo.attributes.position.array;
  const bfTrailLag = bfTrailGeo.attributes.aLag.array;
  const bfTrailIdx = bfTrailGeo.attributes.aBfIndex.array;
  const bfTrailJit = bfTrailGeo.attributes.aJitter.array;

  function applyButterflyStyle(styleId) {
    const st = BUTTERFLY_STYLES[styleId] || BUTTERFLY_STYLES.match;
    const th = THEMES[state.theme];
    bfMats.forEach((mat) => {
      mat.uniforms.uBfColA.value.set(st.a || th.roseMid);
      mat.uniforms.uBfColB.value.set(st.b || th.tulipTip);
      mat.uniforms.uBfEdge.value.set(st.edge);
      mat.uniforms.uBfDot.value.set(st.dot);
    });
  }
  applyButterflyStyle(state.butterfly);

  // Orbit position helper shared by butterflies and fairy-dust trails
  const _bfNext = new THREE.Vector3();
  function evalButterflyPos(orb, t, boost, out) {
    const a = t * orb.speed + orb.phase;
    const radialBoost = 1.0 + boost * 0.32;
    out.set(
      Math.cos(a) * orb.rx * radialBoost + Math.sin(a * 2.0 + orb.phase) * 0.22,
      orb.baseY + Math.sin(a * 2.0) * orb.ampY + boost * 0.42 + Math.cos(t * 1.1 + orb.phase) * 0.14,
      Math.sin(a) * orb.rz * radialBoost + Math.cos(a * 2.0 - orb.phase) * 0.18
    );
    return out;
  }

  let flutterBoost = 0;

  // --- CPU-simulated Delicate Silk Petal Burst Pool ---
  const BURST_MAX = 96;
  const burstBase = fallingGeo.clone();
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.index = burstBase.index;
  burstGeo.attributes.position = burstBase.attributes.position;
  burstGeo.attributes.normal = burstBase.attributes.normal;
  burstGeo.attributes.uv = burstBase.attributes.uv;
  const burstMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(activeTheme.roseMid),
    transparent: true,
    opacity: 0.80,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const burstMesh = new THREE.InstancedMesh(burstGeo, burstMat, BURST_MAX);
  burstMesh.frustumCulled = false;
  const burstState = [];
  const _dummy = new THREE.Object3D();
  for (let i = 0; i < BURST_MAX; i++) {
    burstState.push({
      active: false,
      life: 0,
      maxLife: 1,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(),
      rotVel: new THREE.Vector3(),
      scale: 0.08,
      color: new THREE.Color(),
    });
    _dummy.scale.setScalar(0);
    _dummy.updateMatrix();
    burstMesh.setMatrixAt(i, _dummy.matrix);
    burstMesh.setColorAt(i, new THREE.Color(activeTheme.roseOuter));
  }
  burstMesh.instanceMatrix.needsUpdate = true;
  if (burstMesh.instanceColor) burstMesh.instanceColor.needsUpdate = true;
  scene.add(burstMesh);

  let burstCursor = 0;
  function spawnPetalBurst(worldOrigin, count = 24, speed = 1.6) {
    const th = THEMES[state.theme];
    const palette = [
      new THREE.Color(th.roseMid),
      new THREE.Color(th.roseOuter),
      new THREE.Color(th.tulipMid),
      new THREE.Color(th.tulipTip),
      new THREE.Color(th.roseCore),
    ];
    for (let i = 0; i < count; i++) {
      const p = burstState[burstCursor % BURST_MAX];
      burstCursor += 1;
      const ang = Math.random() * Math.PI * 2;
      const el = 0.25 + Math.random() * 0.95;
      const sp = (0.45 + Math.random() * 0.95) * speed;
      p.active = true;
      p.life = 0;
      p.maxLife = 2.0 + Math.random() * 1.4;
      p.pos.copy(worldOrigin).add(new THREE.Vector3(
        (Math.random() - 0.5) * 0.28,
        (Math.random() - 0.5) * 0.18,
        (Math.random() - 0.5) * 0.28
      ));
      p.vel.set(Math.cos(ang) * Math.cos(el) * sp, Math.sin(el) * sp + 0.5, Math.sin(ang) * Math.cos(el) * sp);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rotVel.set((Math.random() - 0.5) * 3.8, (Math.random() - 0.5) * 3.2, (Math.random() - 0.5) * 4.2);
      p.scale = 0.055 + Math.random() * 0.050;
      p.color.copy(palette[Math.floor(Math.random() * palette.length)]);
      burstMesh.setColorAt((burstCursor - 1) % BURST_MAX, p.color);
    }
    if (burstMesh.instanceColor) burstMesh.instanceColor.needsUpdate = true;
  }

  // --- Raycast Hit Proxies for Flowers & Gift Tag ---
  const proxyGeo = new THREE.SphereGeometry(1, 8, 8);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  hitTargets.forEach((ht) => {
    const m = new THREE.Mesh(proxyGeo, proxyMat);
    m.position.copy(ht.pos);
    m.scale.setScalar(ht.radius);
    m.userData = { type: 'flower', info: ht.info, localPos: ht.pos.clone() };
    bouquetGroup.add(m);
    rayTargets.push(m);
  });

  // --- 3D Hanging Gift Tag ---
  const tagPivot = new THREE.Group();
  tagPivot.position.set(0.05, -1.06, 0.40);
  bouquetGroup.add(tagPivot);

  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.24, -0.20, 0.10),
    new THREE.Vector3(0.50, -0.36, 0.16),
  ]);
  const cordGeo = new THREE.TubeGeometry(cordCurve, 18, 0.009, 6, false);
  const cordMat = new THREE.MeshBasicMaterial({ color: activeTheme.trimCol || activeTheme.ribbonHi });
  const cordMesh = new THREE.Mesh(cordGeo, cordMat);
  tagPivot.add(cordMesh);

  const tagCardGroup = new THREE.Group();
  tagCardGroup.position.set(0.50, -0.36, 0.16);
  tagCardGroup.rotation.set(0.06, 0.18, -0.34);
  tagPivot.add(tagCardGroup);

  let tagFrontTex = createTagTexture(state.tag, activeTheme, 'front');
  let tagBackTex = createTagTexture(state.tag, activeTheme, 'back');

  const tagW = 1.08;
  const tagH = 0.47;
  const tagDepth = 0.022;
  const cardGeo = new THREE.BoxGeometry(tagW, tagH, tagDepth);
  cardGeo.translate(tagW * 0.42, 0, 0);

  const edgeMat = new THREE.MeshBasicMaterial({ color: activeTheme.trimCol || activeTheme.ribbonLo });
  const frontMat = new THREE.MeshBasicMaterial({ map: tagFrontTex });
  const backMat = new THREE.MeshBasicMaterial({ map: tagBackTex });
  const tagMesh = new THREE.Mesh(cardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
  tagMesh.userData = { type: 'tag' };
  tagCardGroup.add(tagMesh);
  rayTargets.push(tagMesh);

  function refreshTagTextures() {
    const th = THEMES[state.theme];
    const nextFront = createTagTexture(state.tag, th, 'front');
    const nextBack = createTagTexture(state.tag, th, 'back');
    frontMat.map = nextFront;
    backMat.map = nextBack;
    frontMat.needsUpdate = true;
    backMat.needsUpdate = true;
    edgeMat.color.set(th.trimCol || th.ribbonLo);
    cordMat.color.set(th.trimCol || th.ribbonHi);
    tagFrontTex.dispose();
    tagBackTex.dispose();
    tagFrontTex = nextFront;
    tagBackTex = nextBack;
  }

  // --- Soft Romantic Web Audio BGM ---
  const audio = new RomanticAudioEngine();
  const btnAudio = document.getElementById('btn-audio');
  const audioLabel = document.getElementById('audio-label');
  const volumeSlider = document.getElementById('input-volume');
  const trackRow = document.getElementById('track-row');
  let userMutedAudio = false;
  let triedAutoStart = false;

  function syncAudioUI(playing) {
    btnAudio.classList.toggle('is-playing', playing);
    btnAudio.setAttribute('aria-pressed', String(playing));
    audioLabel.textContent = playing ? 'Playing' : 'Music';
  }

  async function ensureAudioUnlockedOnGesture() {
    if (triedAutoStart || userMutedAudio) return;
    triedAutoStart = true;
    const ok = await audio.start();
    syncAudioUI(ok);
  }

  btnAudio.addEventListener('click', async () => {
    triedAutoStart = true;
    if (audio.isPlaying) {
      audio.pause();
      userMutedAudio = true;
      syncAudioUI(false);
      showToast('Music paused');
    } else {
      userMutedAudio = false;
      const ok = await audio.start();
      syncAudioUI(ok);
      if (ok) showToast(`Playing · ${TRACKS.find((t) => t.id === audio.track)?.label}`);
    }
  });

  volumeSlider.addEventListener('input', () => {
    audio.setVolume(parseFloat(volumeSlider.value));
  });

  TRACKS.forEach((tr) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip${tr.id === audio.track ? ' is-active' : ''}`;
    btn.dataset.track = tr.id;
    btn.textContent = tr.label;
    btn.addEventListener('click', async () => {
      audio.setTrack(tr.id);
      trackRow.querySelectorAll('.chip').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.track === tr.id);
      });
      if (!audio.isPlaying && !userMutedAudio) {
        const ok = await audio.start();
        syncAudioUI(ok);
      }
      showToast(`Soundscape · ${tr.label}`);
    });
    trackRow.appendChild(btn);
  });

  // --- Animation States ---
  let bloomProgress = state.skipIntro || prefersReducedMotion ? 1.0 : 0.0;
  let introActive = !(state.skipIntro || prefersReducedMotion);
  let introTime = 0;
  let swirlTimer = -1;
  let pulseTimer = -1;
  let gustStrength = 0;
  let userInteracted = false;
  let showCaptions = true;
  let zenMode = false;
  let dreamCycle = false;
  let cycleAccum = 0;
  let camTween = null;

  function applyMotionMode(modeId) {
    motionMode = modeId;
    state.motion = modeId;
    controls.autoRotate = modeId === 'orbit';
    const active = modeId !== 'still';
    btnAuto.classList.toggle('is-active', active);
    btnAuto.setAttribute('aria-pressed', String(active));
    motionRow.querySelectorAll('.chip').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.motion === modeId);
    });
  }

  function flyToPreset(name) {
    const preset = CAMERA_PRESETS[name];
    if (!preset) return;
    const s = name === 'hero' ? heroDistanceScale() : 1.0;
    introActive = false;
    if (name !== 'hero' && motionMode === 'sway') applyMotionMode('still');
    else if (name === 'hero') swayPhase = 0;
    camTween = {
      t: 0,
      dur: 0.92,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(preset.pos[0] * s, preset.pos[1], preset.pos[2] * s),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(...preset.target),
    };
  }

  function startReplay() {
    bloomProgress = 0.0;
    introTime = 0;
    introActive = !prefersReducedMotion;
    camTween = null;
    captionTop.classList.add('is-visible');
    captionBottom.classList.remove('is-visible');
    gestureHint.classList.remove('is-visible');
    audio.playBloomArpeggio();
    if (prefersReducedMotion) {
      bloomProgress = 1.0;
      captionBottom.classList.add('is-visible');
    }
    showToast('Blooming anew');
  }

  function triggerSwirl() {
    if (prefersReducedMotion) return;
    swirlTimer = 0.0;
    flutterBoost = 1.0;
    audio.playSwirlWhoosh();
    spawnPetalBurst(new THREE.Vector3(0, 0.5, 0.2), 28, 1.45);
    showToast('Petal vortex swirl');
  }

  function triggerHeartbeat() {
    if (prefersReducedMotion) return;
    pulseTimer = 0.0;
    audio.playHeartbeatChord();
    setTimeout(() => { if (pulseTimer >= 0) audio.playHeartbeatChord(); }, 1150);
    showToast('Heartbeat pulse ♥');
  }

  function triggerShower() {
    spawnPetalBurst(new THREE.Vector3(0, 1.15, 0.35), 42, 2.0);
    audio.playFlowerChime();
    showToast('Petal shower');
  }

  function triggerFlutter() {
    flutterBoost = 1.0;
    audio.playSwirlWhoosh();
    bfMeshes.forEach((m, i) => {
      if (i % 2 === 0) spawnPetalBurst(m.position, 6, 1.05);
    });
    showToast('Butterflies fluttering ✦');
  }

  // --- Pointer Tap Raycasting (Flower Whispers, Tag Letter, Butterfly Flutter!) ---
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
    ensureAudioUnlockedOnGesture();
  });

  canvas.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(rayTargets, false);
    if (!hits.length) return;

    const hit = hits[0].object;
    if (hit.userData.type === 'tag') {
      openLetterModal();
      audio.playFlowerChime();
    } else if (hit.userData.type === 'butterfly') {
      flutterBoost = 1.0;
      spawnPetalBurst(hit.position, 14, 1.25);
      audio.playFlowerChime();
      showWhisper('Silk Butterfly', 'A quiet wish carried softly across every bloom.');
    } else if (hit.userData.type === 'flower') {
      const worldP = new THREE.Vector3();
      hit.getWorldPosition(worldP);
      themeUniforms.uGustPos.value.copy(hit.userData.localPos);
      gustStrength = 1.0;
      spawnPetalBurst(worldP, 18, 1.45);
      audio.playFlowerChime();
      showWhisper(hit.userData.info.title, hit.userData.info.meaning);
    }
  });

  controls.addEventListener('start', () => {
    introActive = false;
    camTween = null;
    if (motionMode === 'sway') applyMotionMode('still');
    if (!userInteracted) {
      userInteracted = true;
      gestureHint.classList.remove('is-visible');
    }
  });

  // --- Captions & Love Letter Modal (fixes "FOR FOR YOU"!) ---
  const letterModal = document.getElementById('letter-modal');
  const letterTo = document.getElementById('letter-to');
  const letterOpen = document.getElementById('letter-open');
  const letterBody = document.getElementById('letter-body');
  const letterClose = document.getElementById('letter-close');

  function updateCaptions() {
    openingEl.textContent = state.opening;
    closingEl.textContent = state.closing;
    const rawTag = (state.tag || 'for you').trim();
    letterTo.textContent = /^for\s+/i.test(rawTag) ? rawTag : `for ${rawTag}`;
    letterOpen.textContent = state.opening;
    letterBody.textContent = state.note || DEFAULT_LETTER;
    letterClose.textContent = state.closing;
    captionTop.classList.toggle('is-hidden', !showCaptions || zenMode);
    captionBottom.classList.toggle('is-hidden', !showCaptions || zenMode);
  }
  updateCaptions();
  renderCodePanel(stats);

  function openLetterModal() {
    letterModal.classList.add('is-open');
    letterModal.setAttribute('aria-hidden', 'false');
  }
  function closeLetterModal() {
    letterModal.classList.remove('is-open');
    letterModal.setAttribute('aria-hidden', 'true');
  }
  document.getElementById('btn-letter').addEventListener('click', () => {
    openLetterModal();
    audio.playFlowerChime();
  });
  document.getElementById('letter-close-btn').addEventListener('click', closeLetterModal);
  letterModal.addEventListener('click', (e) => {
    if (e.target === letterModal) closeLetterModal();
  });

  // --- Mode Switcher ---
  const modeBar = document.getElementById('mode-bar');
  function selectMode(id) {
    const found = RENDER_MODES.find((m) => m.id === id);
    if (!found) return;
    state.mode = id;
    targetRenderMode = found.value;
    modeBar.querySelectorAll('.mode-pill').forEach((btn) => {
      const active = btn.dataset.mode === id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    renderCodePanel(stats);
    audio.playFlowerChime();
    showToast(`${found.label} mode`);
  }

  RENDER_MODES.forEach((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mode-pill${m.id === state.mode ? ' is-active' : ''}`;
    btn.dataset.mode = m.id;
    btn.setAttribute('aria-pressed', String(m.id === state.mode));
    btn.innerHTML = `<span class="label-full">${m.label}</span><span class="label-short">${m.short}</span>`;
    btn.addEventListener('click', () => selectMode(m.id));
    modeBar.appendChild(btn);
  });

  // --- Wire UI Controls ---
  const btnReplay = document.getElementById('btn-replay');
  const btnSwirl = document.getElementById('btn-swirl');
  const btnPulse = document.getElementById('btn-pulse');
  const btnShower = document.getElementById('btn-shower');
  const btnAuto = document.getElementById('btn-autorotate');
  const btnReset = document.getElementById('btn-reset');
  const btnCustomize = document.getElementById('btn-customize');
  const btnCode = document.getElementById('btn-code');
  const btnSnapshot = document.getElementById('btn-snapshot');
  const btnZen = document.getElementById('btn-zen');
  const btnZenExit = document.getElementById('btn-zen-exit');
  const brandBadge = document.getElementById('brand-badge');
  const panelCustomize = document.getElementById('panel-customize');
  const panelCode = document.getElementById('panel-code');
  const swatchesEl = document.getElementById('theme-swatches');
  const moodRow = document.getElementById('mood-row');
  const wrapRow = document.getElementById('wrap-row');
  const bfRow = document.getElementById('butterfly-row');
  const motionRow = document.getElementById('motion-row');
  const inputExposure = document.getElementById('input-exposure');
  const inputGlow = document.getElementById('input-glow');
  const inputTag = document.getElementById('input-tag');
  const inputOpening = document.getElementById('input-opening');
  const inputClosing = document.getElementById('input-closing');
  const inputNote = document.getElementById('input-note');
  const toggleButterflies = document.getElementById('toggle-butterflies');
  const togglePetals = document.getElementById('toggle-petals');
  const toggleBokeh = document.getElementById('toggle-bokeh');
  const toggleDewdrops = document.getElementById('toggle-dewdrops');
  const toggleCycle = document.getElementById('toggle-cycle');
  const toggleCaptions = document.getElementById('toggle-captions');
  const btnShare = document.getElementById('btn-share');
  const btnLetterShare = document.getElementById('letter-share-btn');

  inputTag.value = state.tag;
  inputOpening.value = state.opening;
  inputClosing.value = state.closing;
  inputNote.value = state.note;

  // Populate Motion selector
  MOTION_MODES.forEach((mm) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip${mm.id === motionMode ? ' is-active' : ''}`;
    btn.dataset.motion = mm.id;
    btn.textContent = mm.label;
    btn.addEventListener('click', () => {
      applyMotionMode(mm.id);
      if (mm.id === 'sway') flyToPreset('hero');
      showToast(`Motion · ${mm.label}`);
    });
    motionRow.appendChild(btn);
  });
  applyMotionMode(motionMode);

  // Cycle Orbit -> Sway -> Still on dock button
  btnAuto.addEventListener('click', () => {
    const order = ['orbit', 'sway', 'still'];
    const next = order[(order.indexOf(motionMode) + 1) % order.length];
    applyMotionMode(next);
    if (next === 'sway') flyToPreset('hero');
    showToast(`Motion · ${MOTION_MODES.find((m) => m.id === next)?.label}`);
  });

  btnReset.addEventListener('click', () => {
    flyToPreset('hero');
    showToast('View reset');
  });

  function togglePanel(panel, triggerBtn) {
    const opening = !panel.classList.contains('is-open');
    [panelCustomize, panelCode].forEach((p) => {
      if (p !== panel) {
        p.classList.remove('is-open');
        p.setAttribute('aria-hidden', 'true');
      }
    });
    [btnCustomize, btnCode].forEach((b) => {
      b.classList.remove('is-active');
      b.setAttribute('aria-expanded', 'false');
    });

    panel.classList.toggle('is-open', opening);
    panel.setAttribute('aria-hidden', String(!opening));
    if (triggerBtn) {
      triggerBtn.classList.toggle('is-active', opening);
      triggerBtn.setAttribute('aria-expanded', String(opening));
    }
  }

  btnCustomize.addEventListener('click', () => togglePanel(panelCustomize, btnCustomize));
  btnCode.addEventListener('click', () => togglePanel(panelCode, btnCode));
  brandBadge.addEventListener('click', () => togglePanel(panelCode, btnCode));
  document.querySelectorAll('.panel-close').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) {
        target.classList.remove('is-open');
        target.setAttribute('aria-hidden', 'true');
      }
      [btnCustomize, btnCode].forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-expanded', 'false');
      });
    });
  });

  btnReplay.addEventListener('click', startReplay);
  btnSwirl.addEventListener('click', triggerSwirl);
  btnPulse.addEventListener('click', triggerHeartbeat);
  btnShower.addEventListener('click', triggerShower);
  document.getElementById('btn-flutter').addEventListener('click', triggerFlutter);

  function setZen(next) {
    zenMode = next;
    appEl.classList.toggle('is-zen', zenMode);
    if (zenMode) {
      panelCustomize.classList.remove('is-open');
      panelCode.classList.remove('is-open');
    }
    updateCaptions();
  }
  btnZen.addEventListener('click', () => setZen(true));
  btnZenExit.addEventListener('click', () => setZen(false));

  // Theme swatches
  function selectTheme(id, silent = false) {
    if (!THEMES[id]) return;
    state.theme = id;
    const th = THEMES[id];
    applyThemeToUniforms(themeUniforms, th);
    applyWrapStyle(state.wrap);
    applyButterflyStyle(state.butterfly);
    updateCssTheme(th, LIGHTING_MOODS[state.mood]);
    refreshTagTextures();
    renderCodePanel(stats);
    swatchesEl.querySelectorAll('.swatch').forEach((el) => {
      const active = el.dataset.theme === id;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-checked', String(active));
    });
    if (!silent) audio.playFlowerChime();
  }

  THEME_ORDER.forEach((id) => {
    const th = THEMES[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch${id === state.theme ? ' is-active' : ''}`;
    btn.dataset.theme = id;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(id === state.theme));
    btn.innerHTML = `<span class="swatch-dot" style="background:${th.swatch}"></span><span>${th.label}</span>`;
    btn.addEventListener('click', () => selectTheme(id));
    swatchesEl.appendChild(btn);
  });

  // Wrap Tone selector
  WRAP_ORDER.forEach((id) => {
    const w = WRAP_STYLES[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip${id === state.wrap ? ' is-active' : ''}`;
    btn.dataset.wrap = id;
    btn.textContent = w.label;
    btn.addEventListener('click', () => {
      state.wrap = id;
      applyWrapStyle(id);
      renderCodePanel(stats);
      wrapRow.querySelectorAll('.chip').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.wrap === id);
      });
      showToast(`Wrap · ${w.label}`);
    });
    wrapRow.appendChild(btn);
  });

  // Butterfly Style selector
  BUTTERFLY_ORDER.forEach((id) => {
    const bf = BUTTERFLY_STYLES[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip${id === state.butterfly ? ' is-active' : ''}`;
    btn.dataset.bf = id;
    btn.textContent = bf.label;
    btn.addEventListener('click', () => {
      state.butterfly = id;
      applyButterflyStyle(id);
      renderCodePanel(stats);
      bfRow.querySelectorAll('.chip').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.bf === id);
      });
      flutterBoost = 0.7;
      showToast(`Butterflies · ${bf.label}`);
    });
    bfRow.appendChild(btn);
  });

  // Lighting mood chips
  function selectMood(id) {
    if (!LIGHTING_MOODS[id]) return;
    state.mood = id;
    const md = LIGHTING_MOODS[id];
    applyMoodToUniforms(themeUniforms, md);
    scene.background.set(md.bgBottom);
    updateCssTheme(THEMES[state.theme], md);
    renderCodePanel(stats);
    moodRow.querySelectorAll('.chip').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.mood === id);
    });
    showToast(`${md.label} lighting`);
  }

  MOOD_ORDER.forEach((id) => {
    const md = LIGHTING_MOODS[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip${id === state.mood ? ' is-active' : ''}`;
    btn.dataset.mood = id;
    btn.textContent = md.label;
    btn.addEventListener('click', () => selectMood(id));
    moodRow.appendChild(btn);
  });

  // Brightness & Glow Sliders
  inputExposure.addEventListener('input', () => {
    baseExposure = parseFloat(inputExposure.value);
    renderer.toneMappingExposure = baseExposure;
  });
  inputGlow.addEventListener('input', () => {
    glowSliderVal = parseFloat(inputGlow.value);
  });

  inputTag.addEventListener('input', () => {
    state.tag = inputTag.value.trim().slice(0, 22) || 'for you';
    refreshTagTextures();
    updateCaptions();
    renderCodePanel(stats);
  });
  inputOpening.addEventListener('input', () => {
    state.opening = inputOpening.value.slice(0, 56);
    updateCaptions();
    renderCodePanel(stats);
  });
  inputClosing.addEventListener('input', () => {
    state.closing = inputClosing.value.slice(0, 42);
    updateCaptions();
    renderCodePanel(stats);
  });
  inputNote.addEventListener('input', () => {
    state.note = inputNote.value.slice(0, 280) || DEFAULT_LETTER;
    updateCaptions();
  });

  document.getElementById('camera-presets').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    flyToPreset(chip.dataset.view);
  });

  let floatTargetVis = 1.0;
  toggleButterflies.addEventListener('change', () => {
    const on = toggleButterflies.checked;
    bfGroup.visible = on;
    bfTrailPoints.visible = on;
  });
  togglePetals.addEventListener('change', () => {
    floatTargetVis = togglePetals.checked ? 1.0 : 0.0;
  });
  toggleBokeh.addEventListener('change', () => {
    bokehPoints.visible = toggleBokeh.checked;
  });
  toggleDewdrops.addEventListener('change', () => {
    dewMesh.visible = toggleDewdrops.checked;
  });
  toggleCycle.addEventListener('change', () => {
    dreamCycle = toggleCycle.checked;
    cycleAccum = 0;
    if (dreamCycle) showToast('Dream palette cycle on');
  });
  toggleCaptions.addEventListener('change', () => {
    showCaptions = toggleCaptions.checked;
    updateCaptions();
  });

  async function copyShareLink() {
    const url = buildShareUrl(state);
    try {
      await navigator.clipboard.writeText(url);
      showToast('Shareable link copied ♥');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Shareable link copied ♥');
      } catch {
        showToast('Copy URL from address bar');
      }
      document.body.removeChild(ta);
    }
  }
  btnShare.addEventListener('click', copyShareLink);
  btnLetterShare.addEventListener('click', copyShareLink);

  // PNG Postcard Snapshot
  btnSnapshot.addEventListener('click', () => {
    try {
      composer.render();
      const src = renderer.domElement;
      const out = document.createElement('canvas');
      out.width = src.width;
      out.height = src.height;
      const ctx = out.getContext('2d');
      ctx.drawImage(src, 0, 0);

      const scale = out.height / 900;
      ctx.textAlign = 'center';
      ctx.fillStyle = THEMES[state.theme].accentSoft;
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 12 * scale;
      if (showCaptions) {
        ctx.font = `italic 400 ${Math.round(26 * scale)}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(state.opening, out.width / 2, 54 * scale);
        ctx.fillText(`${state.closing} ♥`, out.width / 2, out.height - 52 * scale);
      }
      ctx.textAlign = 'left';
      ctx.font = `500 ${Math.round(14 * scale)}px "JetBrains Mono", monospace`;
      ctx.globalAlpha = 0.7;
      ctx.fillText(`${CODER_HANDLE} · eternal bouquet`, 24 * scale, out.height - 22 * scale);

      const link = document.createElement('a');
      link.download = `eternal-bouquet-${state.theme}.png`;
      link.href = out.toDataURL('image/png');
      link.click();
      showToast('Postcard saved');
    } catch {
      showToast('Could not capture snapshot');
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'r' || e.key === 'R') flyToPreset('hero');
    if (e.key === 'b' || e.key === 'B') startReplay();
    if (e.key === 's' || e.key === 'S') triggerSwirl();
    if (e.key === 'p' || e.key === 'P') triggerHeartbeat();
    if (e.key === 'g' || e.key === 'G') triggerShower();
    if (e.key === 'f' || e.key === 'F') triggerFlutter();
    if (e.key === 'h' || e.key === 'H') setZen(!zenMode);
    if (e.key === 'm' || e.key === 'M') btnAudio.click();
    if (e.key === 'Escape') {
      closeLetterModal();
      panelCustomize.classList.remove('is-open');
      panelCode.classList.remove('is-open');
    }
    if (e.key === ' ') {
      e.preventDefault();
      btnAuto.click();
    }
  });

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    glyphMat.uniforms.uPixelRatio.value = ratio;
    glyphMat.uniforms.uViewportHeight.value = h;
    bokehMat.uniforms.uPixelRatio.value = ratio;
    bfTrailMat.uniforms.uPixelRatio.value = ratio;
    controls.maxDistance = 10.2 * heroDistanceScale();
  }
  window.addEventListener('resize', onResize);

  // --- Main Render Loop ---
  const timer = new THREE.Timer();
  timer.connect(document);

  const _viewDir = new THREE.Vector3();
  const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  preloaderFill.style.width = '100%';
  setTimeout(() => preloader.classList.add('is-done'), 180);

  if (state.skipIntro || prefersReducedMotion) {
    captionTop.classList.add('is-visible');
    captionBottom.classList.add('is-visible');
    gestureHint.classList.add('is-visible');
  } else {
    captionTop.classList.add('is-visible');
  }

  renderer.setAnimationLoop(() => {
    if (document.hidden) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const elapsed = timer.getElapsed();

    // Optional Dream Palette Cycle
    if (dreamCycle) {
      cycleAccum += dt;
      if (cycleAccum >= 7.5) {
        cycleAccum = 0;
        const nextIdx = (THEME_ORDER.indexOf(state.theme) + 1) % THEME_ORDER.length;
        selectTheme(THEME_ORDER[nextIdx], true);
      }
    }

    // Crisp establishing 3/4 portrait intro pullback (zero blurry macro tangle!)
    if (introActive) {
      introTime += dt;
      bloomProgress = Math.min(1.0, 0.14 + introTime / 4.2);

      const camT = Math.min(1.0, Math.max(0.0, introTime / 4.2));
      const e = easeInOutCubic(camT);
      const s = heroDistanceScale();
      const startPos = new THREE.Vector3(0.45 * s, 0.92, 4.95 * s);
      const startTarget = new THREE.Vector3(0.0, 0.06, 0.0);
      const endPos = new THREE.Vector3(
        CAMERA_PRESETS.hero.pos[0] * s,
        CAMERA_PRESETS.hero.pos[1],
        CAMERA_PRESETS.hero.pos[2] * s
      );
      const endTarget = new THREE.Vector3(...CAMERA_PRESETS.hero.target);
      camera.position.lerpVectors(startPos, endPos, e);
      controls.target.lerpVectors(startTarget, endTarget, e);

      if (introTime > 2.8) captionBottom.classList.add('is-visible');
      if (introTime >= 4.4) {
        introActive = false;
        bloomProgress = 1.0;
        if (!userInteracted) gestureHint.classList.add('is-visible');
      }
    } else if (bloomProgress < 1.0) {
      bloomProgress = Math.min(1.0, bloomProgress + dt * 0.65);
    }

    if (swirlTimer >= 0) {
      swirlTimer += dt / 3.8;
      themeUniforms.uSwirl.value = swirlTimer >= 1.0 ? 0.0 : swirlTimer;
      if (swirlTimer >= 1.0) swirlTimer = -1;
    }

    if (pulseTimer >= 0) {
      pulseTimer += dt / 2.6;
      themeUniforms.uPulse.value = pulseTimer >= 1.0 ? 0.0 : pulseTimer;
      if (pulseTimer >= 1.0) pulseTimer = -1;
    }

    if (gustStrength > 0.001) {
      gustStrength = Math.max(0, gustStrength - dt * 1.15);
      themeUniforms.uGustStrength.value = gustStrength;
    }

    if (flutterBoost > 0.001) {
      flutterBoost = Math.max(0, flutterBoost - dt * 0.55);
    }

    // Smooth Render Mode transition preserving user's Glow slider offset!
    const curMode = themeUniforms.uRenderMode.value;
    const nextMode = curMode + (targetRenderMode - curMode) * Math.min(1, dt * 6.5);
    themeUniforms.uRenderMode.value = nextMode;
    const modeBloomBias = (nextMode / 2.0) * 0.14 - 0.06;
    bloomPass.strength = Math.max(0, glowSliderVal + modeBloomBias);

    // Camera tween or gentle Sway
    if (camTween) {
      camTween.t += dt / camTween.dur;
      const e = easeOutQuint(Math.min(1, camTween.t));
      camera.position.lerpVectors(camTween.fromPos, camTween.toPos, e);
      controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, e);
      if (camTween.t >= 1) camTween = null;
    } else if (motionMode === 'sway' && !introActive) {
      swayPhase += dt * 0.36;
      const dist = camera.position.distanceTo(controls.target);
      const yaw = Math.sin(swayPhase) * 0.58;
      const targetY = CAMERA_PRESETS.hero.pos[1] + Math.cos(swayPhase * 0.8) * 0.12;
      const rXZ = Math.sqrt(Math.max(1.0, dist * dist - Math.pow(targetY - controls.target.y, 2)));
      camera.position.x = controls.target.x + Math.sin(yaw) * rXZ;
      camera.position.z = controls.target.z + Math.cos(yaw) * rXZ;
      camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 2.5);
    }

    controls.update();

    // Animate 3D Butterflies & their shimmering golden fairy-dust trails!
    if (bfGroup.visible) {
      const bfTime = elapsed * (1.0 + flutterBoost * 0.65);
      BUTTERFLY_ORBITS.forEach((orb, idx) => {
        const mesh = bfMeshes[idx];
        const mat = bfMats[idx];
        evalButterflyPos(orb, bfTime, flutterBoost, mesh.position);
        evalButterflyPos(orb, bfTime + 0.08, flutterBoost, _bfNext);
        mesh.lookAt(_bfNext);
        mesh.rotateZ(Math.sin(elapsed * 2.2 + orb.phase) * 0.22);
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uFlapFreq.value = orb.flap * (1.0 + flutterBoost * 0.85);
        mat.uniforms.uBloom.value = bloomProgress;
      });

      for (let k = 0; k < bfTrailLag.length; k++) {
        const idx = bfTrailIdx[k];
        const orb = BUTTERFLY_ORBITS[idx];
        const tLag = bfTime - bfTrailLag[k] * 0.55;
        evalButterflyPos(orb, tLag, flutterBoost, _bfNext);
        bfTrailPos[k * 3] = _bfNext.x + bfTrailJit[k * 3];
        bfTrailPos[k * 3 + 1] = _bfNext.y + bfTrailJit[k * 3 + 1];
        bfTrailPos[k * 3 + 2] = _bfNext.z + bfTrailJit[k * 3 + 2];
      }
      bfTrailGeo.attributes.position.needsUpdate = true;
      bfTrailMat.uniforms.uTime.value = elapsed;
      bfTrailMat.uniforms.uBloom.value = bloomProgress;
    }

    // Update interactive silk petal burst pool
    let burstDirty = false;
    for (let i = 0; i < BURST_MAX; i++) {
      const p = burstState[i];
      if (!p.active) continue;
      burstDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        burstMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vel.y -= 0.58 * dt;
      p.vel.x += Math.sin(elapsed * 4.5 + i) * 0.48 * dt;
      p.vel.multiplyScalar(1 - dt * 0.52);
      p.pos.addScaledVector(p.vel, dt);
      p.rot.x += p.rotVel.x * dt;
      p.rot.y += p.rotVel.y * dt;
      p.rot.z += p.rotVel.z * dt;
      const lifeT = p.life / p.maxLife;
      const fade = Math.sin(Math.min(1, lifeT * 5.0) * Math.PI * 0.5) * (1 - Math.pow(lifeT, 1.8));
      _dummy.position.copy(p.pos);
      _dummy.rotation.copy(p.rot);
      _dummy.scale.setScalar(p.scale * fade);
      _dummy.updateMatrix();
      burstMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (burstDirty) burstMesh.instanceMatrix.needsUpdate = true;

    // Aura billboard
    camera.getWorldDirection(_viewDir);
    auraMesh.position.set(0, 0.28, 0).addScaledVector(_viewDir, 3.0);
    auraMesh.quaternion.copy(camera.quaternion);

    if (!prefersReducedMotion) {
      bouquetGroup.position.y = 0.16 + Math.sin(elapsed * 0.85) * 0.045;
      tagCardGroup.rotation.z = -0.34 + Math.sin(elapsed * 1.45) * 0.068;
      tagCardGroup.rotation.y = 0.18 + Math.cos(elapsed * 0.95) * 0.075;
      tagPivot.rotation.z = Math.sin(elapsed * 1.15) * 0.032;
    }

    shellMat.uniforms.uTime.value = elapsed;
    shellMat.uniforms.uBloom.value = bloomProgress;
    glyphMat.uniforms.uTime.value = elapsed;
    glyphMat.uniforms.uBloom.value = bloomProgress;
    dewMat.uniforms.uTime.value = elapsed;
    dewMat.uniforms.uBloom.value = bloomProgress;
    fallingMat.uniforms.uTime.value = elapsed;
    fallingMat.uniforms.uVisibility.value +=
      (floatTargetVis - fallingMat.uniforms.uVisibility.value) * Math.min(1, dt * 4);
    auraMat.uniforms.uTime.value = elapsed;
    auraMat.uniforms.uBloom.value = bloomProgress;
    stageHaloMat.uniforms.uTime.value = elapsed;
    bokehMat.uniforms.uTime.value = elapsed;

    composer.render();
  });

  window.addEventListener('beforeunload', () => {
    renderer.setAnimationLoop(null);
    audio.dispose();
    timer.dispose();
    controls.dispose();
    atlas.dispose();
    tagFrontTex.dispose();
    tagBackTex.dispose();
    shellGeo.dispose();
    glyphGeo.dispose();
    dewGeo.dispose();
    fallingGeo.dispose();
    burstGeo.dispose();
    bokehGeo.dispose();
    bfGeo.dispose();
    bfTrailGeo.dispose();
    auraGeo.dispose();
    stageHaloGeo.dispose();
    cordGeo.dispose();
    cardGeo.dispose();
    proxyGeo.dispose();
    shellMat.dispose();
    glyphMat.dispose();
    dewMat.dispose();
    fallingMat.dispose();
    burstMat.dispose();
    bokehMat.dispose();
    bfMats.forEach((m) => m.dispose());
    bfTrailMat.dispose();
    auraMat.dispose();
    stageHaloMat.dispose();
    proxyMat.dispose();
    renderer.dispose();
  });
}

initScene();
