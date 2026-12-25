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
} from './shaders.js';
import {
  buildBouquetGeometry,
  buildFallingPetalGeometry,
  buildBokehGeometry,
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
  const esc = (str) =>
    String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lines = [
    `<span class="code-cmt"># Eternal Bouquet · 3-Mode Botanical WebGL Engine</span>`,
    `<span class="code-kw">CODER</span>         = <span class="code-str">"${CODER_HANDLE}"</span>`,
    `<span class="code-kw">RECIPIENT</span>     = <span class="code-str">"${esc(state.tag)}"</span>`,
    `<span class="code-kw">RENDER_MODE</span>   = <span class="code-str">"${state.mode}"</span>  <span class="code-cmt"># hybrid | realistic | ascii</span>`,
    `<span class="code-kw">LIGHT_MOOD</span>    = <span class="code-str">"${mood.id}"</span>  <span class="code-cmt"># ${mood.label}</span>`,
    `<span class="code-kw">ACCENT_THEME</span>  = <span class="code-str">"${theme.id}"</span>  <span class="code-cmt"># ${theme.label}</span>`,
    ``,
    `<span class="code-cmt"># Sculpted 360° Botanical Composition</span>`,
    `<span class="code-kw">ROSES</span>         = <span class="code-num">9</span>     <span class="code-cmt"># 7 garden + 2 buds (notched ruffled petals)</span>`,
    `<span class="code-kw">TULIPS</span>        = <span class="code-num">8</span>     <span class="code-cmt"># Rembrandt goblets + 3D stamens &amp; pistil</span>`,
    `<span class="code-kw">FOLIAGE</span>       = <span class="code-num">16</span>    <span class="code-cmt"># compound serrated sprays + 8 eucalyptus</span>`,
    `<span class="code-kw">DEWDROPS</span>      = <span class="code-num">${stats.dewCount}</span>    <span class="code-cmt"># Fresnel water droplets</span>`,
    `<span class="code-kw">SHELL_TRIS</span>    = <span class="code-num">${stats.shellTriangles.toLocaleString()}</span>`,
    `<span class="code-kw">GLYPHS</span>        = <span class="code-num">${stats.glyphCount.toLocaleString()}</span>`,
    ``,
    `<span class="code-cmt"># Active Palette</span>`,
    `<span class="code-kw">THEME</span> = {`,
    `    <span class="code-str">"rose_core"</span>:  <span class="code-fn">${rgbStr(theme.roseCore)}</span>,`,
    `    <span class="code-str">"tulip_tip"</span>:  <span class="code-fn">${rgbStr(theme.tulipTip)}</span>,`,
    `    <span class="code-str">"eucalyptus"</span>: <span class="code-fn">${rgbStr(theme.eucaLight)}</span>,`,
    `    <span class="code-str">"wrap_trim"</span>:  <span class="code-fn">${rgbStr(theme.trimCol)}</span>,`,
    `    <span class="code-str">"satin_bow"</span>:  <span class="code-fn">${rgbStr(theme.ribbonHi)}</span>,`,
    `}`,
    ``,
    `<span class="code-cmt"># Tap any flower for its meaning · flip 180° for tag back ♥</span>`,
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
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const activeTheme = THEMES[state.theme];
  const activeMood = LIGHTING_MOODS[state.mood];
  scene.background = new THREE.Color(activeMood.bgBottom);
  updateCssTheme(activeTheme, activeMood);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 65);

  function heroDistanceScale() {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    if (aspect < 0.72) return 1.38;
    if (aspect < 1.0) return 1.18;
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
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.minDistance = 1.35;
  controls.maxDistance = 13.5;
  controls.maxPolarAngle = Math.PI * 0.94;
  controls.minPolarAngle = 0.08;
  controls.autoRotate = !prefersReducedMotion && !params.has('view');
  controls.autoRotateSpeed = 0.58;
  controls.target.set(...initialPreset.target);
  controls.update();

  // Soft cinematic bloom tuned per render mode
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(dpr);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.26,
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

  // Back radial aura billboard
  const auraGeo = new THREE.PlaneGeometry(13.5, 13.5);
  const auraMat = createAuraMaterial(themeUniforms);
  const auraMesh = new THREE.Mesh(auraGeo, auraMat);
  auraMesh.renderOrder = -10;
  auraMesh.position.set(0, 0.35, -2.8);
  scene.add(auraMesh);

  // Subtle floor reflection halo ring hovering underneath bouquet base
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

  // --- CPU-simulated Interactive Petal Burst Pool (triggered on flower click or Shower button!) ---
  const BURST_MAX = 84;
  const burstBase = fallingGeo.clone();
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.index = burstBase.index;
  burstGeo.attributes.position = burstBase.attributes.position;
  burstGeo.attributes.normal = burstBase.attributes.normal;
  burstGeo.attributes.uv = burstBase.attributes.uv;
  const burstMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(activeTheme.roseMid),
    transparent: true,
    opacity: 0.9,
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
      scale: 0.14,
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
      p.scale = 0.11 + Math.random() * 0.11;
      p.color.copy(palette[Math.floor(Math.random() * palette.length)]);
      burstMesh.setColorAt((burstCursor - 1) % BURST_MAX, p.color);
    }
    if (burstMesh.instanceColor) burstMesh.instanceColor.needsUpdate = true;
  }

  // --- Raycast Hit Proxies for Interactive Flower Inspection & Gift Tag Click ---
  const rayTargets = [];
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

  // --- 3D Hanging Gift Tag (Front: recipient name, Back: @bhas_krrr) ---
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

  // --- Animation States (Bloom, Swirl, Heartbeat Pulse, Gust Ripple) ---
  let bloomProgress = state.skipIntro || prefersReducedMotion ? 1.0 : 0.0;
  let introActive = !(state.skipIntro || prefersReducedMotion);
  let introTime = 0;
  let swirlTimer = -1;
  let pulseTimer = -1;
  let gustStrength = 0;
  let userInteracted = false;
  let showCaptions = true;
  let zenMode = false;
  let camTween = null;

  function flyToPreset(name) {
    const preset = CAMERA_PRESETS[name];
    if (!preset) return;
    const s = name === 'hero' ? heroDistanceScale() : 1.0;
    introActive = false;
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
    if (prefersReducedMotion) {
      showToast('Reduced motion enabled');
      return;
    }
    swirlTimer = 0.0;
    audio.playSwirlWhoosh();
    spawnPetalBurst(new THREE.Vector3(0, 0.5, 0.2), 28, 1.45);
    showToast('Petal vortex swirl');
  }

  function triggerHeartbeat() {
    if (prefersReducedMotion) return;
    pulseTimer = 0.0;
    audio.playHeartbeatChord();
    showToast('Heartbeat pulse ♥');
  }

  function triggerShower() {
    const origin = new THREE.Vector3(0, 1.15, 0.35);
    spawnPetalBurst(origin, 42, 2.05);
    audio.playFlowerChime();
    showToast('Petal shower');
  }

  // --- Pointer Tap Raycasting (Flower Whispers + Gift Tag -> Love Letter!) ---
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
    const move = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (move > 8) return; // was an orbit drag, not a tap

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
    } else if (hit.userData.type === 'flower') {
      const worldP = new THREE.Vector3();
      hit.getWorldPosition(worldP);
      themeUniforms.uGustPos.value.copy(hit.userData.localPos);
      gustStrength = 1.0;
      spawnPetalBurst(worldP, 20, 1.55);
      audio.playFlowerChime();
      showWhisper(hit.userData.info.title, hit.userData.info.meaning);
    }
  });

  controls.addEventListener('start', () => {
    introActive = false;
    camTween = null;
    if (!userInteracted) {
      userInteracted = true;
      gestureHint.classList.remove('is-visible');
    }
  });

  // --- Captions & Love Letter Modal ---
  const letterModal = document.getElementById('letter-modal');
  const letterTo = document.getElementById('letter-to');
  const letterOpen = document.getElementById('letter-open');
  const letterBody = document.getElementById('letter-body');
  const letterClose = document.getElementById('letter-close');

  function updateCaptions() {
    openingEl.textContent = state.opening;
    closingEl.textContent = state.closing;
    letterTo.textContent = state.tag || 'for you';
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

  // --- Render Mode Switcher (Hybrid / Realistic / ASCII) ---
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
    btn.textContent = m.label;
    btn.addEventListener('click', () => selectMode(m.id));
    modeBar.appendChild(btn);
  });

  // --- UI Panels & Controls ---
  const btnReplay = document.getElementById('btn-replay');
  const btnSwirl = document.getElementById('btn-swirl');
  const btnPulse = document.getElementById('btn-pulse');
  const btnShower = document.getElementById('btn-shower');
  const btnAuto = document.getElementById('btn-autorotate');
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
  const inputTag = document.getElementById('input-tag');
  const inputOpening = document.getElementById('input-opening');
  const inputClosing = document.getElementById('input-closing');
  const inputNote = document.getElementById('input-note');
  const togglePetals = document.getElementById('toggle-petals');
  const toggleCaptions = document.getElementById('toggle-captions');
  const btnShare = document.getElementById('btn-share');
  const btnLetterShare = document.getElementById('letter-share-btn');

  inputTag.value = state.tag;
  inputOpening.value = state.opening;
  inputClosing.value = state.closing;
  inputNote.value = state.note;

  function setAutoRotate(enabled) {
    controls.autoRotate = enabled;
    btnAuto.classList.toggle('is-active', enabled);
    btnAuto.setAttribute('aria-pressed', String(enabled));
  }
  setAutoRotate(controls.autoRotate);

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
  btnAuto.addEventListener('click', () => {
    const next = !controls.autoRotate;
    setAutoRotate(next);
    showToast(next ? 'Auto-orbit on' : 'Auto-orbit paused');
  });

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

  // Theme swatches (8 couture palettes)
  function selectTheme(id) {
    if (!THEMES[id]) return;
    state.theme = id;
    const th = THEMES[id];
    applyThemeToUniforms(themeUniforms, th);
    updateCssTheme(th, LIGHTING_MOODS[state.mood]);
    refreshTagTextures();
    renderCodePanel(stats);
    swatchesEl.querySelectorAll('.swatch').forEach((el) => {
      const active = el.dataset.theme === id;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-checked', String(active));
    });
    audio.playFlowerChime();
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
  togglePetals.addEventListener('change', () => {
    floatTargetVis = togglePetals.checked ? 1.0 : 0.0;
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

  // High-DPI PNG Postcard Snapshot
  btnSnapshot.addEventListener('click', () => {
    try {
      composer.render();
      const src = renderer.domElement;
      const out = document.createElement('canvas');
      out.width = src.width;
      out.height = src.height;
      const ctx = out.getContext('2d');
      ctx.drawImage(src, 0, 0);

      // Subtle poetic watermark stamp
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
    if (e.key === 'h' || e.key === 'H') setZen(!zenMode);
    if (e.key === 'm' || e.key === 'M') btnAudio.click();
    if (e.key === 'Escape') {
      closeLetterModal();
      panelCustomize.classList.remove('is-open');
      panelCode.classList.remove('is-open');
    }
    if (e.key === ' ') {
      e.preventDefault();
      setAutoRotate(!controls.autoRotate);
    }
  });

  // Resize handler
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
  }
  window.addEventListener('resize', onResize);

  // --- Main Render Loop ---
  const timer = new THREE.Timer();
  timer.connect(document);

  const _viewDir = new THREE.Vector3();
  const macroStartPos = new THREE.Vector3(0.06, 1.08, 2.28);
  const macroStartTarget = new THREE.Vector3(0.02, 0.70, 0.36);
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

    // Opening Bloom choreography
    if (introActive) {
      introTime += dt;
      bloomProgress = Math.min(1.0, introTime / 4.8);

      const camT = Math.min(1.0, Math.max(0.0, (introTime - 0.35) / 4.6));
      const e = easeInOutCubic(camT);
      const s = heroDistanceScale();
      const endPos = new THREE.Vector3(
        CAMERA_PRESETS.hero.pos[0] * s,
        CAMERA_PRESETS.hero.pos[1],
        CAMERA_PRESETS.hero.pos[2] * s
      );
      const endTarget = new THREE.Vector3(...CAMERA_PRESETS.hero.target);
      camera.position.lerpVectors(macroStartPos, endPos, e);
      controls.target.lerpVectors(macroStartTarget, endTarget, e);

      if (introTime > 3.6) captionBottom.classList.add('is-visible');
      if (introTime >= 5.1) {
        introActive = false;
        bloomProgress = 1.0;
        if (!userInteracted) gestureHint.classList.add('is-visible');
      }
    } else if (bloomProgress < 1.0) {
      bloomProgress = Math.min(1.0, bloomProgress + dt * 0.65);
    }

    // Swirl animation progression
    if (swirlTimer >= 0) {
      swirlTimer += dt / 3.8;
      if (swirlTimer >= 1.0) {
        swirlTimer = -1;
        themeUniforms.uSwirl.value = 0.0;
      } else {
        themeUniforms.uSwirl.value = swirlTimer;
      }
    }

    // Heartbeat Pulse wave progression
    if (pulseTimer >= 0) {
      pulseTimer += dt / 2.2;
      if (pulseTimer >= 1.0) {
        pulseTimer = -1;
        themeUniforms.uPulse.value = 0.0;
      } else {
        themeUniforms.uPulse.value = pulseTimer;
      }
    }

    // Localized click/tap Gust decay
    if (gustStrength > 0.001) {
      gustStrength = Math.max(0, gustStrength - dt * 1.15);
      themeUniforms.uGustStrength.value = gustStrength;
    }

    // Smooth Render Mode transition (Hybrid <-> Realistic <-> ASCII)
    const curMode = themeUniforms.uRenderMode.value;
    const nextMode = curMode + (targetRenderMode - curMode) * Math.min(1, dt * 6.5);
    themeUniforms.uRenderMode.value = nextMode;
    // Tune bloom gracefully: soft natural sheen for Realistic/Hybrid, richer neon glow for ASCII
    bloomPass.strength = 0.21 + (nextMode / 2.0) * 0.22;

    // Smooth camera preset transition
    if (camTween) {
      camTween.t += dt / camTween.dur;
      const e = easeOutQuint(Math.min(1, camTween.t));
      camera.position.lerpVectors(camTween.fromPos, camTween.toPos, e);
      controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, e);
      if (camTween.t >= 1) camTween = null;
    }

    controls.update();

    // Update interactive burst silk petals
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
      p.vel.y -= 0.72 * dt; // soft feather gravity
      p.vel.x += Math.sin(elapsed * 2.2 + i) * 0.45 * dt;
      p.vel.multiplyScalar(1 - dt * 0.45);
      p.pos.addScaledVector(p.vel, dt);
      p.rot.x += p.rotVel.x * dt;
      p.rot.y += p.rotVel.y * dt;
      p.rot.z += p.rotVel.z * dt;
      const fade = 1 - Math.pow(p.life / p.maxLife, 1.8);
      _dummy.position.copy(p.pos);
      _dummy.rotation.copy(p.rot);
      _dummy.scale.setScalar(p.scale * (0.45 + 0.55 * fade));
      _dummy.updateMatrix();
      burstMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (burstDirty) burstMesh.instanceMatrix.needsUpdate = true;

    // Billboard ambient radial aura directly behind bouquet relative to camera
    camera.getWorldDirection(_viewDir);
    auraMesh.position.set(0, 0.28, 0).addScaledVector(_viewDir, 3.0);
    auraMesh.quaternion.copy(camera.quaternion);

    // Subtle organic floating sway & pendulum tag physics
    if (!prefersReducedMotion) {
      bouquetGroup.position.y = 0.16 + Math.sin(elapsed * 0.85) * 0.045;
      tagCardGroup.rotation.z = -0.34 + Math.sin(elapsed * 1.45) * 0.068;
      tagCardGroup.rotation.y = 0.18 + Math.cos(elapsed * 0.95) * 0.075;
      tagPivot.rotation.z = Math.sin(elapsed * 1.15) * 0.032;
    }

    // Update shader clocks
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

  // Teardown cleanup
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
    auraMat.dispose();
    stageHaloMat.dispose();
    proxyMat.dispose();
    renderer.dispose();
  });
}

initScene();
