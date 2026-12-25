export const CODER_HANDLE = '@bhas_krrr';
export const CODER_NAME = 'bhas_krrr';

// Poetic character stream woven gracefully along petals, wrap pleats & ribbon
export const FLORAL_PHRASE =
  'eternalroseandtulipbloomsoftvelvetpetaldewlightyoursforeverbhaskrrr';

export const GLYPH_CHARS = [
  ...'abcdefghijklmnopqrstuvwxyz',
  ...'0123456789',
  '_', '·', ':', '*', '+', '.', '-', '/', '♥',
];

export const GLYPH_INDEX = Object.fromEntries(
  GLYPH_CHARS.map((ch, idx) => [ch, idx])
);

export const RENDER_MODES = [
  { id: 'hybrid',    value: 1, label: 'Hybrid',    short: 'Hybrid' },
  { id: 'realistic', value: 0, label: 'Realistic', short: 'Real' },
  { id: 'ascii',     value: 2, label: 'ASCII',     short: 'ASCII' },
];

export const WRAP_STYLES = {
  ivory:    { id: 'ivory',    label: 'Ivory Silk', hi: null,      lo: null,      velvet: null },
  blush:    { id: 'blush',    label: 'Blush Silk', hi: '#f2dae4', lo: '#a37e8f', velvet: '#2b1821' },
  smoked:   { id: 'smoked',   label: 'Smoked',     hi: '#755c63', lo: '#261b20', velvet: '#140e11' },
  obsidian: { id: 'obsidian', label: 'Obsidian',   hi: '#3a343d', lo: '#120f14', velvet: '#08060a' },
};
export const WRAP_ORDER = ['ivory', 'blush', 'smoked', 'obsidian'];

export const BUTTERFLY_STYLES = {
  match:   { id: 'match',   label: 'Match',  a: null,      b: null,      edge: '#1e0e18', dot: '#fff4eb' },
  monarch: { id: 'monarch', label: 'Gold',   a: '#ff962e', b: '#ffd978', edge: '#241206', dot: '#fff6e0' },
  morpho:  { id: 'morpho',  label: 'Morpho', a: '#1c96ff', b: '#8af5ff', edge: '#061529', dot: '#ebfbff' },
  opal:    { id: 'opal',    label: 'Opal',   a: '#eabfff', b: '#a8f2ff', edge: '#261e30', dot: '#ffffff' },
};
export const BUTTERFLY_ORDER = ['match', 'monarch', 'morpho', 'opal'];

export const MOTION_MODES = [
  { id: 'orbit', label: 'Orbit 360°' },
  { id: 'sway',  label: 'Gentle Sway' },
  { id: 'still', label: 'Still' },
];

export const LIGHTING_MOODS = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    bgTop: '#0b0509',
    bgBottom: '#020103',
    keyDir: [-0.46, 0.78, 0.62],
    keyCol: '#fff3eb',
    fillDir: [0.72, 0.24, 0.50],
    fillCol: '#c6d6ff',
    rimCol: '#ffbfd8',
    ambient: 0.24,
    auraScale: 0.85,
  },
  candle: {
    id: 'candle',
    label: 'Candle',
    bgTop: '#160b07',
    bgBottom: '#050202',
    keyDir: [-0.35, 0.62, 0.70],
    keyCol: '#ffd19c',
    fillDir: [0.75, 0.18, 0.45],
    fillCol: '#ff9b70',
    rimCol: '#ffe2ad',
    ambient: 0.28,
    auraScale: 1.0,
  },
  moon: {
    id: 'moon',
    label: 'Moonlight',
    bgTop: '#060c1a',
    bgBottom: '#02040a',
    keyDir: [0.42, 0.84, 0.48],
    keyCol: '#d9e8ff',
    fillDir: [-0.68, 0.28, 0.58],
    fillCol: '#99b8ff',
    rimCol: '#d6eaff',
    ambient: 0.26,
    auraScale: 0.9,
  },
};

export const MOOD_ORDER = ['obsidian', 'candle', 'moon'];

export const THEMES = {
  pink: {
    id: 'pink',
    label: 'Blush',
    swatch: 'linear-gradient(135deg, #d82e6e 0%, #ffd8e6 100%)',
    accent: '#ff5c9d',
    accentSoft: '#ffe0ec',
    aura: '#ff3482',
    auraDeep: '#450920',
    // English Garden Roses
    roseShadow: '#5e0a2b',
    roseCore: '#cf2663',
    roseMid: '#f47ca9',
    roseOuter: '#ffe4ee',
    roseVelvet: '#290513',
    // Dutch / Rembrandt Variegated Tulips
    tulipShadow: '#6b143b',
    tulipBase: '#e04278',
    tulipMid: '#ffb8c4',
    tulipTip: '#fff8ec',
    tulipVelvet: '#2d0919',
    tulipFlame: '#c91f60',
    // Multi-species Botanical Foliage
    stemDark: '#1c3e2c',
    stemLight: '#5a996e',
    stemVelvet: '#0a1811',
    leafBronze: '#59333d',
    eucaDark: '#355c57',
    eucaLight: '#8bb9b0',
    // Luxury Silk Organza Wrap & Trim
    wrapHi: '#f5eae2',
    wrapLo: '#a98e89',
    wrapVelvet: '#241b1b',
    trimCol: '#e9c89b',
    // Couture Satin Ribbon Bow
    ribbonHi: '#fff6ee',
    ribbonLo: '#c0a296',
    ribbonVelvet: '#3b2e2a',
    stamen: '#ffd26b',
  },
  crimson: {
    id: 'crimson',
    label: 'Crimson',
    swatch: 'linear-gradient(135deg, #9e0e29 0%, #ffccb8 100%)',
    accent: '#ff425b',
    accentSoft: '#ffe2dd',
    aura: '#d91e3b',
    auraDeep: '#3d040e',
    roseShadow: '#420512',
    roseCore: '#b81031',
    roseMid: '#e84862',
    roseOuter: '#ffd2d2',
    roseVelvet: '#1f0208',
    tulipShadow: '#5e0a1c',
    tulipBase: '#d42c38',
    tulipMid: '#ff8a6b',
    tulipTip: '#fff1cf',
    tulipVelvet: '#260409',
    tulipFlame: '#9c0925',
    stemDark: '#173827',
    stemLight: '#4e8a62',
    stemVelvet: '#08150f',
    leafBronze: '#5c242c',
    eucaDark: '#32524f',
    eucaLight: '#84a89f',
    wrapHi: '#f6ede3',
    wrapLo: '#ad9686',
    wrapVelvet: '#201815',
    trimCol: '#e8c488',
    ribbonHi: '#fff5e8',
    ribbonLo: '#bda28e',
    ribbonVelvet: '#382c24',
    stamen: '#ffcc5e',
  },
  champagne: {
    id: 'champagne',
    label: 'Champagne',
    swatch: 'linear-gradient(135deg, #d69c75 0%, #fff6e8 100%)',
    accent: '#f0b889',
    accentSoft: '#fff2e0',
    aura: '#d99562',
    auraDeep: '#3b2414',
    roseShadow: '#734432',
    roseCore: '#d99c7c',
    roseMid: '#f7d2b5',
    roseOuter: '#fff9f0',
    roseVelvet: '#331c13',
    tulipShadow: '#784826',
    tulipBase: '#e39e5d',
    tulipMid: '#f7d9ab',
    tulipTip: '#fffcf2',
    tulipVelvet: '#301d10',
    tulipFlame: '#c46c3b',
    stemDark: '#2a4534',
    stemLight: '#6b9470',
    stemVelvet: '#0d1a12',
    leafBronze: '#66483b',
    eucaDark: '#44635c',
    eucaLight: '#a1bfb4',
    wrapHi: '#faf4ec',
    wrapLo: '#b8a99a',
    wrapVelvet: '#26201b',
    trimCol: '#f2d399',
    ribbonHi: '#fffaf0',
    ribbonLo: '#c7b4a0',
    ribbonVelvet: '#3d332a',
    stamen: '#ffcf61',
  },
  amethyst: {
    id: 'amethyst',
    label: 'Amethyst',
    swatch: 'linear-gradient(135deg, #8b3be0 0%, #f5daff 100%)',
    accent: '#c47dff',
    accentSoft: '#f2e0ff',
    aura: '#9738f0',
    auraDeep: '#260847',
    roseShadow: '#320e59',
    roseCore: '#8c35db',
    roseMid: '#cf90f7',
    roseOuter: '#f8e6ff',
    roseVelvet: '#17052b',
    tulipShadow: '#5a1657',
    tulipBase: '#c43e9a',
    tulipMid: '#f79cd1',
    tulipTip: '#fff0f8',
    tulipVelvet: '#230821',
    tulipFlame: '#7c28cf',
    stemDark: '#1b3d3c',
    stemLight: '#56948a',
    stemVelvet: '#091716',
    leafBronze: '#4b3152',
    eucaDark: '#35545c',
    eucaLight: '#92b3bd',
    wrapHi: '#f0e8f7',
    wrapLo: '#9b8ea8',
    wrapVelvet: '#1b1521',
    trimCol: '#e3c7ff',
    ribbonHi: '#faf2ff',
    ribbonLo: '#b3a3c4',
    ribbonVelvet: '#31283b',
    stamen: '#ffdd8a',
  },
  midnight: {
    id: 'midnight',
    label: 'Sapphire',
    swatch: 'linear-gradient(135deg, #1b42a8 0%, #d4e8ff 100%)',
    accent: '#63a6ff',
    accentSoft: '#e0f0ff',
    aura: '#2c6cf0',
    auraDeep: '#09163d',
    roseShadow: '#0d2054',
    roseCore: '#2856cc',
    roseMid: '#78a8f5',
    roseOuter: '#e3f0ff',
    roseVelvet: '#060e26',
    tulipShadow: '#231f5c',
    tulipBase: '#5169d4',
    tulipMid: '#b5c9fa',
    tulipTip: '#f7fbff',
    tulipVelvet: '#0d0b29',
    tulipFlame: '#1e3da3',
    stemDark: '#153837',
    stemLight: '#498c84',
    stemVelvet: '#071414',
    leafBronze: '#283652',
    eucaDark: '#2f525c',
    eucaLight: '#8cb7c2',
    wrapHi: '#ebf2fa',
    wrapLo: '#8b9ab0',
    wrapVelvet: '#141a24',
    trimCol: '#d9e3f2',
    ribbonHi: '#f7fbff',
    ribbonLo: '#9ba9bf',
    ribbonVelvet: '#28303d',
    stamen: '#ffe38a',
  },
  pearl: {
    id: 'pearl',
    label: 'Pearl',
    swatch: 'linear-gradient(135deg, #c6cfe0 0%, #ffffff 100%)',
    accent: '#dce4ff',
    accentSoft: '#f7f8ff',
    aura: '#b6c4e8',
    auraDeep: '#202638',
    roseShadow: '#6e7588',
    roseCore: '#ced5e4',
    roseMid: '#edf0f7',
    roseOuter: '#ffffff',
    roseVelvet: '#282c38',
    tulipShadow: '#6e5870',
    tulipBase: '#c4a8c7',
    tulipMid: '#f0dbe9',
    tulipTip: '#fff8fb',
    tulipVelvet: '#29202b',
    tulipFlame: '#9fa2c9',
    stemDark: '#24473c',
    stemLight: '#6ca18d',
    stemVelvet: '#0c1914',
    leafBronze: '#524952',
    eucaDark: '#3f615b',
    eucaLight: '#a1c2ba',
    wrapHi: '#f7f2ec',
    wrapLo: '#a89f96',
    wrapVelvet: '#1f1d1d',
    trimCol: '#e8d8b7',
    ribbonHi: '#fffaf5',
    ribbonLo: '#bab0a9',
    ribbonVelvet: '#363230',
    stamen: '#ffe294',
  },
  sunset: {
    id: 'sunset',
    label: 'Apricot',
    swatch: 'linear-gradient(135deg, #e8514f 0%, #ffe09e 100%)',
    accent: '#ff8566',
    accentSoft: '#ffe8cc',
    aura: '#ff5c42',
    auraDeep: '#45130b',
    roseShadow: '#5e1a14',
    roseCore: '#e84d52',
    roseMid: '#ff9b75',
    roseOuter: '#ffe8c7',
    roseVelvet: '#290907',
    tulipShadow: '#782b0f',
    tulipBase: '#f0712c',
    tulipMid: '#ffc066',
    tulipTip: '#fff8cc',
    tulipVelvet: '#2b1005',
    tulipFlame: '#cf2d4c',
    stemDark: '#21422f',
    stemLight: '#5e9664',
    stemVelvet: '#0a170e',
    leafBronze: '#663a2a',
    eucaDark: '#3c5e50',
    eucaLight: '#91b8a1',
    wrapHi: '#f7ebdc',
    wrapLo: '#b3957c',
    wrapVelvet: '#211812',
    trimCol: '#f2ca80',
    ribbonHi: '#fff6e6',
    ribbonLo: '#bfa188',
    ribbonVelvet: '#3b2d21',
    stamen: '#ffea80',
  },
  neon: {
    id: 'neon',
    label: 'Cyber',
    swatch: 'linear-gradient(135deg, #ff1e9e 0%, #4ff3ff 100%)',
    accent: '#ff42bc',
    accentSoft: '#d2faff',
    aura: '#d61c92',
    auraDeep: '#0d2245',
    roseShadow: '#4a0635',
    roseCore: '#f52095',
    roseMid: '#ff7ed9',
    roseOuter: '#ffe6f9',
    roseVelvet: '#210319',
    tulipShadow: '#0b4263',
    tulipBase: '#00a3e0',
    tulipMid: '#66f2ff',
    tulipTip: '#f2ffff',
    tulipVelvet: '#061c2b',
    tulipFlame: '#ff3dc7',
    stemDark: '#124741',
    stemLight: '#38c7a3',
    stemVelvet: '#051715',
    leafBronze: '#402652',
    eucaDark: '#1a5259',
    eucaLight: '#6ad1cc',
    wrapHi: '#e6f1ff',
    wrapLo: '#778cab',
    wrapVelvet: '#101621',
    trimCol: '#85f2ff',
    ribbonHi: '#f7faff',
    ribbonLo: '#96a8c4',
    ribbonVelvet: '#232a38',
    stamen: '#fff078',
  },
};

export const THEME_ORDER = [
  'pink', 'crimson', 'champagne', 'amethyst',
  'midnight', 'pearl', 'sunset', 'neon',
];

export const CAMERA_PRESETS = {
  hero:   { pos: [0.0, 0.72, 6.25], target: [0.0, -0.02, 0.0] },
  crown:  { pos: [0.22, 4.05, 2.35], target: [0.0, 0.72, 0.0] },
  tulips: { pos: [2.85, 1.80, 3.35], target: [0.32, 0.76, -0.02] },
  macro:  { pos: [0.28, 1.24, 2.28], target: [0.08, 0.78, 0.38] },
  tag:    { pos: [1.55, -0.92, 3.25], target: [0.46, -1.16, 0.44] },
  back:   { pos: [0.22, 0.92, -6.15], target: [0.0, 0.02, 0.0] },
};

export const FLORIOGRAPHY_NOTES = {
  roseHero:   { title: 'Centerpiece Garden Rose', meaning: 'Everlasting devotion — never wilting, forever in bloom.' },
  roseGarden: { title: 'English Garden Rose',     meaning: 'Layered softness, quiet grace, and timeless affection.' },
  roseBud:    { title: 'Young Rosebud',           meaning: 'A promise kept gentle, just beginning to unfold.' },
  tulipHero:  { title: 'Rembrandt Tulip',         meaning: 'Radiant admiration painted in feathered flame hues.' },
  tulipCup:   { title: 'Dutch Goblet Tulip',      meaning: 'Warmth, joy, and golden light held inside every cup.' },
  tulipBud:   { title: 'Morning Tulip Bud',       meaning: 'Perfect hope waiting softly for the dawn.' },
};

export const DEFAULT_LETTER =
  'Every petal here was woven to last longer than a season. Turn it, let the music breathe, and tap any flower for its quiet meaning.';

export function readInitialState() {
  const params = new URLSearchParams(window.location.search);
  const rawTheme = (params.get('theme') || 'pink').toLowerCase();
  const theme = THEMES[rawTheme] ? rawTheme : 'pink';
  const rawMode = (params.get('mode') || 'hybrid').toLowerCase();
  const mode = RENDER_MODES.some((m) => m.id === rawMode) ? rawMode : 'hybrid';
  const rawMood = (params.get('mood') || 'obsidian').toLowerCase();
  const mood = LIGHTING_MOODS[rawMood] ? rawMood : 'obsidian';
  const rawWrap = (params.get('wrap') || 'ivory').toLowerCase();
  const wrap = WRAP_STYLES[rawWrap] ? rawWrap : 'ivory';
  const rawBf = (params.get('bf') || 'match').toLowerCase();
  const butterfly = BUTTERFLY_STYLES[rawBf] ? rawBf : 'match';
  const rawMotion = (params.get('motion') || 'orbit').toLowerCase();
  const motion = MOTION_MODES.some((m) => m.id === rawMotion) ? rawMotion : 'orbit';
  const tag = (params.get('to') || 'for you').trim().slice(0, 22) || 'for you';
  const opening =
    (params.get('open') || "Real flowers die. These don't.").trim().slice(0, 56);
  const closing =
    (params.get('close') || 'Yours, forever.').trim().slice(0, 42);
  const note = (params.get('note') || DEFAULT_LETTER).trim().slice(0, 280);
  const skipIntro = params.get('intro') === '0';
  return { theme, mode, mood, wrap, butterfly, motion, tag, opening, closing, note, skipIntro };
}

export function buildShareUrl({ theme, mode, mood, wrap, butterfly, motion, tag, opening, closing, note }) {
  const url = new URL(window.location.href);
  url.search = '';
  if (theme && theme !== 'pink') url.searchParams.set('theme', theme);
  if (mode && mode !== 'hybrid') url.searchParams.set('mode', mode);
  if (mood && mood !== 'obsidian') url.searchParams.set('mood', mood);
  if (wrap && wrap !== 'ivory') url.searchParams.set('wrap', wrap);
  if (butterfly && butterfly !== 'match') url.searchParams.set('bf', butterfly);
  if (motion && motion !== 'orbit') url.searchParams.set('motion', motion);
  if (tag && tag !== 'for you') url.searchParams.set('to', tag);
  if (opening && opening !== "Real flowers die. These don't.") {
    url.searchParams.set('open', opening);
  }
  if (closing && closing !== 'Yours, forever.') {
    url.searchParams.set('close', closing);
  }
  if (note && note !== DEFAULT_LETTER) {
    url.searchParams.set('note', note);
  }
  return url.toString();
}
