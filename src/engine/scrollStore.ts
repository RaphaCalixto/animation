export type StorySectionId =
  | 'hero'
  | 'library'
  | 'categories'
  | 'shortcut'
  | 'customization'
  | 'distortion'
  | 'agents'
  | 'devices'
  | 'export';

export interface StoryRange {
  id: StorySectionId;
  start: number;
  end: number;
}

// Exact normalized progress ranges matching premotio.com's 36.59-unit timeline
export const STORY_RANGES: StoryRange[] = [
  { id: 'hero', start: 0.0, end: 0.082 },
  { id: 'library', start: 0.082, end: 0.14 },
  { id: 'categories', start: 0.14, end: 0.345 },
  { id: 'shortcut', start: 0.345, end: 0.398 },
  { id: 'customization', start: 0.398, end: 0.57 },
  { id: 'distortion', start: 0.57, end: 0.652 },
  { id: 'agents', start: 0.652, end: 0.812 },
  { id: 'devices', start: 0.812, end: 0.893 },
  { id: 'export', start: 0.893, end: 1.0 },
];

export const CATEGORY_LABELS = [
  'Carrosséis',
  'Anéis',
  'Grades',
  'Rolos',
  'Campos',
  'Revelações',
  'Trilhas',
] as const;

export const CUSTOM_BG_SWATCHES = [
  { id: 'black', label: 'Obsidiana', color: '#09090b', accent: '#ffffff' },
  { id: 'cream', label: 'Creme', color: '#ece6dc', accent: '#1d1d1f' },
  { id: 'purple', label: 'Ultravioleta', color: '#2d1659', accent: '#f5f5f7' },
  { id: 'red', label: 'Carmesim', color: '#7a131f', accent: '#f5f5f7' },
] as const;

export const DISTORTION_MODES = ['Off', 'Flare', 'Prism', 'Bend'] as const;
export const EXPORT_ASPECTS = ['3:4', '4:5', '9:16', '1:1', '4:3', '16:9'] as const;
export const EXPORT_RESOLUTIONS = ['720p', '1080p', '2K', '4K'] as const;
export const EXPORT_FPS = ['24', '25', '30', '60'] as const;

export interface PreviewRect {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

export interface ScrollState {
  scrollY: number;
  maxScroll: number;
  globalProgress: number;
  storyProgress: number;
  startProgress: number;
  handoffProgress: number;
  velocity: number;
  pointerX: number;
  pointerY: number;
  pointerPxX: number;
  pointerPxY: number;
  pointerVelX: number;
  pointerVelY: number;
  pointerSpeed: number;
  pointerActive: boolean;
  activeSection: StorySectionId;
  activeCategory: number;
  customStep: number;
  customBgIndex: number;
  customClosing: boolean;
  distortionMode: number;
  distortionAmount: number;
  exportAspectIndex: number;
  exportResIndex: number;
  exportFpsIndex: number;
  agentsOpen: number;
  agentsTurn: number;
  customPreviewRect: PreviewRect;
  agentsStageRect: PreviewRect;
  exportFrameRect: PreviewRect;
  isLoaded: boolean;
  loadProgress: number;
}

const initialRect: PreviewRect = { x: 0, y: 0, width: 0, height: 0, visible: false };

export const scrollState: ScrollState = {
  scrollY: 0,
  maxScroll: 1,
  globalProgress: 0,
  storyProgress: 0,
  startProgress: 0,
  handoffProgress: 0,
  velocity: 0,
  pointerX: 0,
  pointerY: 0,
  pointerPxX: 720,
  pointerPxY: 450,
  pointerVelX: 0,
  pointerVelY: 0,
  pointerSpeed: 0,
  pointerActive: false,
  activeSection: 'hero',
  activeCategory: 0,
  customStep: 0,
  customBgIndex: 0,
  customClosing: false,
  distortionMode: 0,
  distortionAmount: 0,
  exportAspectIndex: 2,
  exportResIndex: 1,
  exportFpsIndex: 2,
  agentsOpen: 0,
  agentsTurn: 0,
  customPreviewRect: { ...initialRect },
  agentsStageRect: { ...initialRect },
  exportFrameRect: { ...initialRect },
  isLoaded: false,
  loadProgress: 0,
};

type FrameListener = (state: ScrollState) => void;
type DiscreteListener = (state: ScrollState) => void;

const frameListeners = new Set<FrameListener>();
const discreteListeners = new Set<DiscreteListener>();

let manualCustomBgOverride: number | null = null;
let manualDistortionOverride: number | null = null;
let manualExportAspectOverride: number | null = null;
let manualExportResOverride: number | null = null;
let manualExportFpsOverride: number | null = null;

export function subscribeFrame(listener: FrameListener): () => void {
  frameListeners.add(listener);
  return () => frameListeners.delete(listener);
}

export function subscribeDiscrete(listener: DiscreteListener): () => void {
  discreteListeners.add(listener);
  listener(scrollState);
  return () => discreteListeners.delete(listener);
}

export function emitFrame(): void {
  frameListeners.forEach((cb) => cb(scrollState));
}

export function emitDiscrete(): void {
  discreteListeners.forEach((cb) => cb(scrollState));
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function rangeProgress(p: number, start: number, end: number): number {
  if (end <= start) return p >= end ? 1 : 0;
  return clamp01((p - start) / (end - start));
}

export function setLoadProgress(pct: number, done = false): void {
  scrollState.loadProgress = Math.max(scrollState.loadProgress, Math.min(100, Math.round(pct)));
  if (done) {
    scrollState.loadProgress = 100;
    scrollState.isLoaded = true;
  }
  emitDiscrete();
}

export function setManualCustomBg(index: number): void {
  manualCustomBgOverride = index;
  scrollState.customBgIndex = index;
  emitDiscrete();
}

export function setManualDistortionMode(index: number): void {
  manualDistortionOverride = index;
  scrollState.distortionMode = index;
  scrollState.distortionAmount = index === 0 ? 0 : index === 1 ? 205 : index === 2 ? 195 : 165;
  emitDiscrete();
}

export function setManualExportAspect(index: number): void {
  manualExportAspectOverride = index;
  scrollState.exportAspectIndex = index;
  emitDiscrete();
}

export function setManualExportRes(index: number): void {
  manualExportResOverride = index;
  scrollState.exportResIndex = index;
  emitDiscrete();
}

export function setManualExportFps(index: number): void {
  manualExportFpsOverride = index;
  scrollState.exportFpsIndex = index;
  emitDiscrete();
}

let lastSection: StorySectionId = 'hero';
let lastCat = -1;
let lastCustomStep = -1;
let lastCustomBg = -1;
let lastCustomClosing = false;
let lastDistMode = -1;
let lastDistAmount = -1;
let lastExpAspect = -1;
let lastExpRes = -1;
let lastExpFps = -1;
let lastAgentsTurn = -1;

export function updateScrollMetrics(params: {
  scrollY: number;
  maxScroll: number;
  storyProgress: number;
  startProgress: number;
  handoffProgress: number;
  velocity: number;
}): void {
  const { scrollY, maxScroll, storyProgress, startProgress, handoffProgress, velocity } = params;
  scrollState.scrollY = scrollY;
  scrollState.maxScroll = Math.max(1, maxScroll);
  scrollState.globalProgress = clamp01(scrollY / scrollState.maxScroll);
  scrollState.storyProgress = clamp01(storyProgress);
  scrollState.startProgress = clamp01(startProgress);
  scrollState.handoffProgress = clamp01(handoffProgress);
  scrollState.velocity = velocity;

  // Determine active section
  let currentSection: StorySectionId = 'hero';
  for (const r of STORY_RANGES) {
    if (scrollState.storyProgress >= r.start && (scrollState.storyProgress < r.end || r.id === 'export')) {
      currentSection = r.id;
      break;
    }
  }
  scrollState.activeSection = currentSection;

  // Categories (0..6): 0.140 .. 0.345
  const catP = rangeProgress(scrollState.storyProgress, 0.14, 0.345);
  scrollState.activeCategory = Math.min(6, Math.floor(catP * 7));

  // Customization (0..3 + closing): 0.398 .. 0.570
  const custP = rangeProgress(scrollState.storyProgress, 0.398, 0.57);
  const stepRaw = Math.min(3, Math.floor(rangeProgress(custP, 0, 0.72) * 4));
  scrollState.customStep = stepRaw;
  scrollState.customClosing = custP >= 0.72;
  if (currentSection !== 'customization') {
    manualCustomBgOverride = null;
  }
  if (manualCustomBgOverride !== null) {
    scrollState.customBgIndex = manualCustomBgOverride;
  } else if (stepRaw === 2) {
    const bgSub = rangeProgress(custP, 0.36, 0.54);
    scrollState.customBgIndex = Math.min(3, Math.floor(bgSub * 4));
  } else if (stepRaw < 2) {
    scrollState.customBgIndex = 0;
  }

  // Distortion: 0.570 .. 0.652
  // Scroll keys: 0..45% Bend (pill 3), 45..62% Prism (pill 2), 62..80% Flare (pill 1), 80..100% Tunnel (pill 3)
  const distP = rangeProgress(scrollState.storyProgress, 0.57, 0.652);
  if (currentSection !== 'distortion') {
    manualDistortionOverride = null;
  }
  if (manualDistortionOverride !== null) {
    scrollState.distortionMode = manualDistortionOverride;
    scrollState.distortionAmount =
      manualDistortionOverride === 0 ? 0 : manualDistortionOverride === 1 ? 210 : manualDistortionOverride === 2 ? 195 : 160;
  } else if (distP < 0.03) {
    scrollState.distortionMode = 0;
    scrollState.distortionAmount = 0;
  } else if (distP < 0.45) {
    scrollState.distortionMode = 3; // Bend
    scrollState.distortionAmount = Math.round(Math.sin((distP / 0.45) * Math.PI * 0.85) * 190);
  } else if (distP < 0.62) {
    scrollState.distortionMode = 2; // Prism
    const t = (distP - 0.45) / 0.17;
    scrollState.distortionAmount = Math.round(163 + Math.sin(t * Math.PI) * 56);
  } else if (distP < 0.8) {
    scrollState.distortionMode = 1; // Flare
    const t = (distP - 0.62) / 0.18;
    scrollState.distortionAmount = Math.round(190 + Math.sin(t * Math.PI) * 70);
  } else {
    scrollState.distortionMode = 3; // Tunnel (mapped to Bend pill)
    const t = (distP - 0.8) / 0.2;
    scrollState.distortionAmount = Math.round(88 + Math.sin(t * Math.PI) * 32);
  }

  // Agents / MCP: 0.652 .. 0.812
  const agP = rangeProgress(scrollState.storyProgress, 0.652, 0.812);
  scrollState.agentsOpen = rangeProgress(agP, 0.24, 0.38);
  scrollState.agentsTurn = agP < 0.30 ? 0 : agP < 0.50 ? 1 : agP < 0.68 ? 2 : agP < 0.85 ? 3 : 4;

  // Export: 0.893 .. 1.000 (morphs 9:16 -> 1:1 -> 16:9)
  const expP = rangeProgress(scrollState.storyProgress, 0.893, 1.0);
  if (currentSection !== 'export') {
    manualExportAspectOverride = null;
    manualExportResOverride = null;
    manualExportFpsOverride = null;
  }
  if (manualExportAspectOverride !== null) {
    scrollState.exportAspectIndex = manualExportAspectOverride;
  } else {
    // 9:16 (idx 2) -> 1:1 (idx 3) -> 16:9 (idx 5)
    scrollState.exportAspectIndex = expP < 0.355 ? 2 : expP < 0.685 ? 3 : 5;
  }
  scrollState.exportResIndex =
    manualExportResOverride !== null ? manualExportResOverride : Math.min(3, Math.floor(expP * 4));
  scrollState.exportFpsIndex =
    manualExportFpsOverride !== null ? manualExportFpsOverride : Math.min(3, Math.floor(expP * 4));

  emitFrame();

  const discreteChanged =
    lastSection !== scrollState.activeSection ||
    lastCat !== scrollState.activeCategory ||
    lastCustomStep !== scrollState.customStep ||
    lastCustomBg !== scrollState.customBgIndex ||
    lastCustomClosing !== scrollState.customClosing ||
    lastDistMode !== scrollState.distortionMode ||
    Math.abs(lastDistAmount - scrollState.distortionAmount) >= 2 ||
    lastExpAspect !== scrollState.exportAspectIndex ||
    lastExpRes !== scrollState.exportResIndex ||
    lastExpFps !== scrollState.exportFpsIndex ||
    lastAgentsTurn !== scrollState.agentsTurn;

  if (discreteChanged) {
    lastSection = scrollState.activeSection;
    lastCat = scrollState.activeCategory;
    lastCustomStep = scrollState.customStep;
    lastCustomBg = scrollState.customBgIndex;
    lastCustomClosing = scrollState.customClosing;
    lastDistMode = scrollState.distortionMode;
    lastDistAmount = scrollState.distortionAmount;
    lastExpAspect = scrollState.exportAspectIndex;
    lastExpRes = scrollState.exportResIndex;
    lastExpFps = scrollState.exportFpsIndex;
    lastAgentsTurn = scrollState.agentsTurn;
    emitDiscrete();
  }
}

// Lenis controller bridge
type LenisScrollFn = (target: number | string, opts?: { duration?: number; offset?: number }) => void;
let scrollBridge: LenisScrollFn | null = null;
let storyRoomEl: HTMLElement | null = null;

export function registerScrollController(fn: LenisScrollFn, storyRoom: HTMLElement | null): void {
  scrollBridge = fn;
  storyRoomEl = storyRoom;
}

export function scrollToTarget(target: number | string, duration = 1.15): void {
  if (scrollBridge) {
    scrollBridge(target, { duration });
  } else if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' });
  } else {
    document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
  }
}

export function scrollToStoryProgress(progress: number, duration = 1.15): void {
  if (!storyRoomEl) return;
  const rect = storyRoomEl.getBoundingClientRect();
  const roomTop = rect.top + window.scrollY;
  const scrollable = Math.max(1, storyRoomEl.offsetHeight - window.innerHeight);
  const targetY = roomTop + clamp01(progress) * scrollable;
  scrollToTarget(targetY, duration);
}
