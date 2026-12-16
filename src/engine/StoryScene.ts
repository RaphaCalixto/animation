import * as THREE from 'three';
import { DevicesRig } from './DevicesRig';
import { COVERS } from '../data/covers';
import {
  clamp01,
  CUSTOM_BG_SWATCHES,
  PreviewRect,
  rangeProgress,
  scrollState,
  setLoadProgress,
} from './scrollStore';

const CARD_COUNT = 48;

const CARD_VERTEX_SHADER = /* glsl */ `
  uniform float uBend;
  uniform float uFlutter;
  uniform float uFlutterPhase;
  uniform float uAxis;
  uniform float uDrumAmount;
  uniform float uDrumRadius;
  varying vec2 vUv;
  varying vec2 vScreenUv;
  varying float vEdge;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float nx = (uv.x - 0.5) * 2.0;
    float ny = (uv.y - 0.5) * 2.0;

    // Rotate local coords by aerodynamic bend axis
    float ca = cos(uAxis);
    float sa = sin(uAxis);
    float ax = nx * ca - ny * sa;
    float ay = nx * sa + ny * ca;

    // Cylindrical bend + half-wave aerodynamic flutter
    pos.z -= uBend * (ax * ax - 0.32);
    pos.z += sin(3.14159265 * (ay * 0.5 + 0.5) + uFlutterPhase) * uFlutter;

    // Cylindrical drum conveyor wrap (Rolls formation)
    if (uDrumAmount > 0.001) {
      float worldY = (modelMatrix * vec4(pos, 1.0)).y;
      float flatHalf = 1.15;
      float excess = max(0.0, abs(worldY) - flatHalf);
      float theta = sign(worldY) * excess / max(0.4, uDrumRadius);
      pos.z -= uDrumRadius * (1.0 - cos(theta)) * uDrumAmount;
      pos.y -= sign(worldY) * (excess - uDrumRadius * sin(abs(theta))) * uDrumAmount * 0.55;
    }

    vEdge = max(abs(nx), abs(ny));
    vec4 clipPos = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    vScreenUv = clipPos.xy / max(0.0001, clipPos.w) * 0.5 + 0.5;
    gl_Position = clipPos;
  }
`;

const CARD_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uOpacity;
  uniform float uRadius;
  uniform float uChromatic;
  uniform vec2 uBlurDir;
  uniform float uHaze;
  uniform vec4 uClipRect;
  uniform float uClipRadius;
  uniform float uViewportAspect;
  varying vec2 vUv;
  varying vec2 vScreenUv;
  varying float vEdge;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  vec3 sampleCover(vec2 uv) {
    return texture2D(uTex, clamp(uv, 0.002, 0.998)).rgb;
  }

  void main() {
    vec2 clipMin = uClipRect.xy;
    vec2 clipMax = uClipRect.zw;
    if (uClipRadius > 0.001) {
      vec2 clipCenter = (clipMin + clipMax) * 0.5;
      vec2 clipHalf = (clipMax - clipMin) * 0.5;
      vec2 clipP = (vScreenUv - clipCenter) * vec2(uViewportAspect, 1.0);
      vec2 clipB = clipHalf * vec2(uViewportAspect, 1.0);
      if (sdRoundedBox(clipP, clipB, uClipRadius) > 0.0) discard;
    } else if (
      vScreenUv.x < clipMin.x ||
      vScreenUv.x > clipMax.x ||
      vScreenUv.y < clipMin.y ||
      vScreenUv.y > clipMax.y
    ) {
      discard;
    }

    vec2 baseUv = vUv;
    if (!gl_FrontFacing) {
      baseUv.x = 1.0 - baseUv.x;
    }

    vec2 aspect = vec2(0.7066, 1.0);
    vec2 p = (baseUv - 0.5) * aspect;
    vec2 halfSize = aspect * 0.5;

    float mask = 1.0;
    float d = -0.1;
    if (uRadius > 0.001) {
      d = sdRoundedBox(p, halfSize, uRadius);
      mask = 1.0 - smoothstep(-0.004, 0.004, d);
    }
    if (mask <= 0.001 || uOpacity <= 0.001) discard;

    // Directional 7-tap chromatic motion smear
    vec3 col = vec3(0.0);
    float blurMag = length(uBlurDir);
    if (blurMag > 0.0008) {
      vec3 acc = vec3(0.0);
      float wSum = 0.0;
      for (int i = -3; i <= 3; i++) {
        float fi = float(i) / 3.0;
        float w = 1.0 - abs(fi) * 0.52;
        vec2 offset = uBlurDir * fi;
        vec2 split = uBlurDir * (0.38 + uChromatic * 0.55);
        float r = sampleCover(baseUv + offset + split).r;
        float g = sampleCover(baseUv + offset).g;
        float b = sampleCover(baseUv + offset - split).b;
        acc += vec3(r, g, b) * w;
        wSum += w;
      }
      col = acc / wSum;
    } else {
      float shift = uChromatic * (0.003 + 0.011 * vEdge * vEdge);
      float r = sampleCover(baseUv + vec2(shift, 0.0)).r;
      float g = sampleCover(baseUv).g;
      float b = sampleCover(baseUv - vec2(shift, 0.0)).b;
      col = vec3(r, g, b);
    }

    // Subtle upper-left directional lighting & rim when rounded
    float light = 0.94 + 0.08 * clamp((-p.x * 0.35 + p.y * 0.5 + 0.4), 0.0, 1.0);
    col *= light;
    if (uRadius > 0.001) {
      float rim = smoothstep(-0.016, -0.002, d) * mask;
      col += vec3(0.045) * rim;
    }

    // Ground haze blend toward #f5f5f7 (for Fields depth)
    vec3 hazeLinear = vec3(0.913, 0.913, 0.929);
    col = mix(col, hazeLinear, clamp(uHaze, 0.0, 0.88));

    gl_FragColor = vec4(col, mask * uOpacity);
  }
`;

const BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uNextColor;
  uniform float uWipe;
  uniform float uOpacity;
  uniform vec2 uSize;
  uniform float uRadius;
  varying vec2 vUv;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float d = sdRoundedBox(p, uSize * 0.5, uRadius);
    float mask = 1.0 - smoothstep(-0.02, 0.02, d);
    if (mask <= 0.001 || uOpacity <= 0.001) discard;
    float wipeLine = smoothstep(uWipe - 0.015, uWipe + 0.015, vUv.y);
    vec3 col = mix(uNextColor, uColor, wipeLine);
    gl_FragColor = vec4(col, mask * uOpacity);
  }
`;

const POST_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const POST_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec2 uWakeCenter;
  uniform vec2 uWakeVel;
  uniform float uWakeStrength;
  uniform float uRingPrism;
  uniform float uDistMode;
  uniform float uDistAmount;
  uniform float uWarpSpike;
  varying vec2 vUv;

  vec3 spectrum(float t) {
    vec3 r = smoothstep(0.0, 0.45, 1.0 - t) * vec3(1.0, 0.15, 0.05);
    vec3 g = (1.0 - abs(t - 0.5) * 2.0) * vec3(0.05, 1.0, 0.15);
    vec3 b = smoothstep(0.0, 0.45, t) * vec3(0.05, 0.2, 1.0);
    return max(vec3(0.0), r + g + b);
  }

  void main() {
    vec2 uv = vUv;
    vec2 centered = uv - 0.5;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 aspectCentered = vec2(centered.x * aspect, centered.y);
    float dist = length(centered);

    // 1. Distortion Section Modes:
    // uDistMode: 0=Off, 1=Flare, 2=Prism, 3=Bend, 4=Tunnel
    vec2 smearDir = vec2(0.0);
    float smearAmp = 0.0;

    if (uDistAmount > 0.001) {
      if (uDistMode > 0.5 && uDistMode < 1.5) {
        // Flare: vertical lane stretch along X rims + vertical spectral streak
        float lane = smoothstep(0.05, 0.5, abs(centered.x));
        uv.y = 0.5 + centered.y / (1.0 + 0.55 * uDistAmount * lane);
        smearDir = vec2(0.0, 1.0);
        smearAmp = 0.032 * uDistAmount * (0.35 + lane);
      } else if (uDistMode >= 1.5 && uDistMode < 2.5) {
        // Prism: radial edge spectral split
        smearDir = normalize(centered + vec2(0.0001));
        smearAmp = 0.036 * uDistAmount * (0.2 + dist * 1.4);
      } else if (uDistMode >= 2.5 && uDistMode < 3.5) {
        // Bend: barrel/pincushion UV warp + radial dispersion
        float r2 = dot(centered, centered);
        uv = 0.5 + centered * (1.0 + 0.72 * uDistAmount * (r2 - 0.18));
        smearDir = normalize(centered + vec2(0.0001));
        smearAmp = 0.022 * uDistAmount * dist;
      } else if (uDistMode >= 3.5) {
        // Tunnel: concave hyperbolic inward warp
        float r2 = dot(centered, centered);
        float k = 1.0 + 1.8 * uDistAmount;
        uv = 0.5 + centered * (k / sqrt(1.0 + (k * k - 1.0) * 1.4 * r2));
        smearDir = normalize(centered + vec2(0.0001));
        smearAmp = 0.015 * uDistAmount * dist;
      }
    }

    // 2. Agents -> Devices Tunnel Warp Spike
    if (uWarpSpike > 0.001) {
      float r2 = dot(centered, centered);
      float k = 1.0 + 2.4 * uWarpSpike;
      uv = 0.5 + centered * (k / sqrt(1.0 + (k * k - 1.0) * r2));
      smearDir += normalize(centered + vec2(0.0001)) * uWarpSpike;
      smearAmp = max(smearAmp, 0.05 * uWarpSpike * dist);
    }

    // 3. Pointer Fluid Wake in Hero / Start CTA
    if (uWakeStrength > 0.001) {
      vec2 wakeDelta = vec2((uv.x - uWakeCenter.x) * aspect, uv.y - uWakeCenter.y);
      float wakeDist = length(wakeDelta);
      float wakeFalloff = exp(-wakeDist * wakeDist * 14.0) * uWakeStrength;
      smearDir += uWakeVel * wakeFalloff;
      smearAmp += length(uWakeVel) * 0.024 * wakeFalloff;
    }

    // 4. Radial Ring subtle edge prism
    if (uRingPrism > 0.001) {
      float edgeRing = smoothstep(0.18, 0.52, length(aspectCentered));
      smearDir += normalize(centered + vec2(0.0001)) * 0.45;
      smearAmp = max(smearAmp, 0.014 * uRingPrism * edgeRing);
    }

    vec4 base = texture2D(tDiffuse, clamp(uv, 0.001, 0.999));

    // Early out when no post smear is active
    if (smearAmp <= 0.0004) {
      gl_FragColor = base;
      #include <colorspace_fragment>
      return;
    }

    // 16-tap RGB spectral dispersion
    vec2 dir = normalize(smearDir + vec2(0.00001));
    vec3 colSum = vec3(0.0);
    vec3 wSum = vec3(0.0001);
    float alphaSum = 0.0;

    for (int i = 0; i < 16; i++) {
      float t = float(i) / 15.0;
      float s = t - 0.5;
      vec2 suv = clamp(uv + dir * (s * smearAmp), 0.001, 0.999);
      vec4 tap = texture2D(tDiffuse, suv);
      vec3 spec = spectrum(t);
      colSum += tap.rgb * spec * tap.a;
      wSum += spec * tap.a;
      alphaSum += tap.a;
    }

    float avgAlpha = clamp(max(base.a, alphaSum / 16.0), 0.0, 1.0);
    vec3 dispersed = colSum / max(vec3(0.001), wSum);
    vec3 finalCol = mix(base.rgb, dispersed, clamp(smearAmp * 34.0, 0.0, 1.0));

    gl_FragColor = vec4(finalCol, avgAlpha);
    #include <colorspace_fragment>
  }
`;

interface CardState {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  pos: THREE.Vector3;
  rot: THREE.Euler;
  scale: number;
  radius: number;
  bend: number;
  flutter: number;
  flutterPhase: number;
  axis: number;
  drumAmount: number;
  drumRadius: number;
  opacity: number;
  chromatic: number;
  blurDir: THREE.Vector2;
  haze: number;
  clipRect: THREE.Vector4;
  clipRadius: number;
  targetPos: THREE.Vector3;
  targetRot: THREE.Euler;
  targetScale: number;
  targetRadius: number;
  targetBend: number;
  targetFlutter: number;
  targetAxis: number;
  targetDrumAmount: number;
  targetDrumRadius: number;
  targetOpacity: number;
  targetChromatic: number;
  targetBlurDir: THREE.Vector2;
  targetHaze: number;
  targetClipRect: THREE.Vector4;
  targetClipRadius: number;
}

interface HeroParticle {
  // Natural drift state
  basePos: THREE.Vector3;
  driftVel: THREE.Vector3;
  baseRot: THREE.Euler;
  rotSpeed: THREE.Vector3;
  seed: number;
  life: number;
  maxLife: number;
  // Interactive spring offset & velocity from pointer hover
  offset: THREE.Vector3;
  vel: THREE.Vector3;
  rotOffset: THREE.Vector3;
  angVel: THREE.Vector3;
  // Screen-space previous pos for motion blur
  prevScreenX: number;
  prevScreenY: number;
  // Saved world snapshot when hero coalesces into ring
  frozenPos: THREE.Vector3;
  frozenRot: THREE.Euler;
  frozenScale: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hermite(t: number): number {
  const c = clamp01(t);
  return c * c * c * (10 + c * (-15 + 6 * c));
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export class StoryScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly postScene = new THREE.Scene();
  private readonly postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly renderTarget: THREE.WebGLRenderTarget;
  private readonly postMaterial: THREE.ShaderMaterial;

  private readonly cards: CardState[] = [];
  private readonly heroParticles: HeroParticle[] = [];
  private readonly startParticles: HeroParticle[] = [];
  private readonly devicesRig = new DevicesRig();
  private readonly distortionBackdrop: THREE.Mesh;
  private readonly customBackdrop: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly agentsBackdrop: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly exportBackdrop: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly customTargetColor = new THREE.Color(0x09090b);
  private readonly customPrevColor = new THREE.Color(0x09090b);
  private lastCustomBgIdx = 0;
  private customWipe = 1;
  private readonly textures: THREE.Texture[] = [];
  private readonly coverImages: HTMLImageElement[] = [];

  private width = 1440;
  private height = 900;
  private dpr = 1;
  private time = 0;
  private lastTime = performance.now();
  private smoothVelocity = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;
  private heroFrozen = false;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.camera = new THREE.PerspectiveCamera(42, this.width / Math.max(1, this.height), 0.1, 100);
    this.camera.position.set(0, 0, 10);

    this.renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(this.width * this.dpr)),
      Math.max(1, Math.floor(this.height * this.dpr)),
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
      },
    );

    this.postMaterial = new THREE.ShaderMaterial({
      vertexShader: POST_VERTEX_SHADER,
      fragmentShader: POST_FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: this.renderTarget.texture },
        uResolution: { value: new THREE.Vector2(this.width, this.height) },
        uTime: { value: 0 },
        uWakeCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uWakeVel: { value: new THREE.Vector2(0, 0) },
        uWakeStrength: { value: 0 },
        uRingPrism: { value: 0 },
        uDistMode: { value: 0 },
        uDistAmount: { value: 0 },
        uWarpSpike: { value: 0 },
      },
    });

    const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial);
    this.postScene.add(postQuad);

    this.distortionBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 26),
      new THREE.MeshBasicMaterial({ color: 0x050507, transparent: true, opacity: 0, depthWrite: false }),
    );
    this.distortionBackdrop.position.z = -8;
    this.scene.add(this.distortionBackdrop);

    const createBackdrop = (hex: number) =>
      new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({
          vertexShader: BACKDROP_VERTEX_SHADER,
          fragmentShader: BACKDROP_FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          uniforms: {
            uColor: { value: new THREE.Color(hex) },
            uNextColor: { value: new THREE.Color(hex) },
            uWipe: { value: 0 },
            uOpacity: { value: 0 },
            uSize: { value: new THREE.Vector2(1, 1) },
            uRadius: { value: 0.25 },
          },
        }),
      );

    this.customBackdrop = createBackdrop(0x09090b);
    this.agentsBackdrop = createBackdrop(0x050507);
    this.exportBackdrop = createBackdrop(0x050507);
    this.scene.add(this.customBackdrop, this.agentsBackdrop, this.exportBackdrop);

    this.scene.add(this.devicesRig.root);

    // 48 subdivided 720:1019 cards
    const sharedGeo = new THREE.PlaneGeometry(1.413, 2.0, 20, 24);
    const placeholderTex = this.createPlaceholderTexture();

    for (let i = 0; i < CARD_COUNT; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: true,
        side: THREE.DoubleSide,
        uniforms: {
          uTex: { value: placeholderTex },
          uOpacity: { value: 0 },
          uRadius: { value: 0.042 },
          uBend: { value: 0 },
          uFlutter: { value: 0 },
          uFlutterPhase: { value: i * 0.7 },
          uAxis: { value: 0 },
          uDrumAmount: { value: 0 },
          uDrumRadius: { value: 2.2 },
          uChromatic: { value: 0 },
          uBlurDir: { value: new THREE.Vector2(0, 0) },
          uHaze: { value: 0 },
          uClipRect: { value: new THREE.Vector4(0, 0, 1, 1) },
          uClipRadius: { value: 0 },
          uViewportAspect: { value: this.width / Math.max(1, this.height) },
        },
      });
      const mesh = new THREE.Mesh(sharedGeo, mat);
      mesh.frustumCulled = false;
      this.scene.add(mesh);

      this.cards.push({
        mesh,
        pos: new THREE.Vector3(),
        rot: new THREE.Euler(),
        scale: 1,
        radius: 0.042,
        bend: 0,
        flutter: 0,
        flutterPhase: i * 0.7,
        axis: 0,
        drumAmount: 0,
        drumRadius: 2.2,
        opacity: 0,
        chromatic: 0,
        blurDir: new THREE.Vector2(),
        haze: 0,
        clipRect: new THREE.Vector4(0, 0, 1, 1),
        clipRadius: 0,
        targetPos: new THREE.Vector3(),
        targetRot: new THREE.Euler(),
        targetScale: 1,
        targetRadius: 0.042,
        targetBend: 0,
        targetFlutter: 0,
        targetAxis: 0,
        targetDrumAmount: 0,
        targetDrumRadius: 2.2,
        targetOpacity: 0,
        targetChromatic: 0,
        targetBlurDir: new THREE.Vector2(),
        targetHaze: 0,
        targetClipRect: new THREE.Vector4(0, 0, 1, 1),
        targetClipRadius: 0,
      });

      this.heroParticles.push(this.initParticle(i, false));
      this.startParticles.push(this.initParticle(i + 100, true));
    }

    // Pre-warm Hero particle scatter so cards fill the entire viewport immediately at t=0
    for (let step = 0; step < 60; step++) {
      this.stepParticleField(this.heroParticles, 20, 0.05, false, false);
      this.stepParticleField(this.startParticles, 20, 0.05, true, false);
    }

    // Snap initial card transforms directly to pre-warmed Hero layout so frame 1 is populated
    const vis = this.getVisibleBounds(0);
    for (let i = 0; i < 20; i++) {
      const hp = this.heroParticles[i];
      const c = this.cards[i];
      c.pos.copy(hp.basePos);
      c.rot.copy(hp.baseRot);
      c.scale = this.heroCardScale(hp.basePos.z, vis);
      c.opacity = 1;
      c.mesh.position.copy(c.pos);
      c.mesh.rotation.copy(c.rot);
      c.mesh.scale.setScalar(c.scale);
      c.mesh.visible = true;
      c.mesh.material.uniforms.uOpacity.value = 1;
    }

    this.loadCovers();
  }

  private initParticle(seedIndex: number, backward: boolean): HeroParticle {
    const r1 = seededRand(seedIndex * 3.1 + 1.0);
    const r2 = seededRand(seedIndex * 5.7 + 2.0);
    const r3 = seededRand(seedIndex * 7.3 + 3.0);
    const r4 = seededRand(seedIndex * 11.9 + 4.0);

    // Distribute richly across entire viewport (-6.8..+6.8 X, -4.1..+4.1 Y, -2.5..+2.8 Z)
    const x = (r1 - 0.5) * 13.6;
    const y = (r2 - 0.5) * 8.2;
    const z = (r3 - 0.4) * 5.2;

    const angle = r4 * Math.PI * 2;
    const speed = 0.25 + r1 * 0.35;

    return {
      basePos: new THREE.Vector3(x, y, z),
      driftVel: new THREE.Vector3(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed * 0.72,
        backward ? -0.18 : 0.14,
      ),
      baseRot: new THREE.Euler(
        (r2 - 0.5) * 1.1,
        (r3 - 0.5) * 1.4,
        (r4 - 0.5) * 1.6,
      ),
      rotSpeed: new THREE.Vector3(
        (r1 - 0.5) * 0.28,
        (r2 - 0.5) * 0.34,
        (r3 - 0.5) * 0.26,
      ),
      seed: seedIndex,
      life: r3,
      maxLife: 1,
      offset: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      rotOffset: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      prevScreenX: 0.5,
      prevScreenY: 0.5,
      frozenPos: new THREE.Vector3(x, y, z),
      frozenRot: new THREE.Euler(),
      frozenScale: 1,
    };
  }

  private heroCardScale(z: number, _vis: { w: number; h: number }): number {
    const isMobile = this.width <= 768;
    const base = isMobile ? 0.52 : 0.72;
    return base * (0.85 + 0.14 * clamp01((z + 3) / 6));
  }

  private getVisibleBounds(targetZ = 0): { w: number; h: number } {
    const dist = this.camera.position.z - targetZ;
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const h = 2 * Math.tan(vFov / 2) * dist;
    return { w: h * this.camera.aspect, h };
  }

  private stepParticleField(
    pool: HeroParticle[],
    activeCount: number,
    dt: number,
    backward: boolean,
    allowPointer: boolean,
  ): void {
    const bounds = this.getVisibleBounds(0);
    const halfW = bounds.w * 0.58;
    const halfH = bounds.h * 0.62;

    // World pointer ray target at Z=0
    const ptrWorldX = scrollState.pointerX * bounds.w * 0.5;
    const ptrWorldY = scrollState.pointerY * bounds.h * 0.5;
    const ptrVx = (scrollState.pointerVelX / Math.max(1, this.width)) * bounds.w;
    const ptrVy = -(scrollState.pointerVelY / Math.max(1, this.height)) * bounds.h;
    const interactRadius = Math.max(2.1, Math.min(bounds.w, bounds.h) * 0.34);

    for (let i = 0; i < activeCount; i++) {
      const p = pool[i];

      // 4-mode curl/gust turbulence drift
      const gx = Math.sin(this.time * 0.55 + p.seed * 1.7 + p.basePos.y * 0.45) * 0.32;
      const gy = Math.cos(this.time * 0.48 + p.seed * 2.3 + p.basePos.x * 0.38) * 0.28;
      const gz = Math.sin(this.time * 0.35 + p.seed * 0.9) * 0.16;

      p.basePos.x += (p.driftVel.x + gx) * dt;
      p.basePos.y += (p.driftVel.y + gy) * dt;
      p.basePos.z += (p.driftVel.z + gz) * dt * 0.35;

      // Wrap cleanly across screen perimeter so field stays rich everywhere
      if (p.basePos.x > halfW) p.basePos.x = -halfW;
      if (p.basePos.x < -halfW) p.basePos.x = halfW;
      if (p.basePos.y > halfH) p.basePos.y = -halfH;
      if (p.basePos.y < -halfH) p.basePos.y = halfH;
      if (!backward && p.basePos.z > 3.2) p.basePos.z = -2.8;
      if (backward && p.basePos.z < -3.2) p.basePos.z = 2.6;

      p.baseRot.x += p.rotSpeed.x * dt;
      p.baseRot.y += p.rotSpeed.y * dt;
      p.baseRot.z += p.rotSpeed.z * dt;

      // Interactive pointer repulsion + cursor-velocity coupling + torque
      if (allowPointer && scrollState.pointerActive) {
        const cx = p.basePos.x + p.offset.x;
        const cy = p.basePos.y + p.offset.y;
        const dx = cx - ptrWorldX;
        const dy = cy - ptrWorldY;
        const d = Math.hypot(dx, dy);

        if (d < interactRadius) {
          const proximity = 1 - d / interactRadius;
          const prox2 = proximity * proximity;
          const nx = d > 0.001 ? dx / d : 1;
          const ny = d > 0.001 ? dy / d : 0;

          // Radial push + pointer velocity throw
          const pushForce = (8.5 + Math.min(18, scrollState.pointerSpeed * 0.012)) * prox2;
          p.vel.x += (nx * pushForce + ptrVx * 1.45 * proximity) * dt;
          p.vel.y += (ny * pushForce + ptrVy * 1.45 * proximity) * dt;
          p.vel.z += (1.8 * prox2) * dt;

          // 3-axis rotational torque: (card - pointer) × force
          const torqueZ = (nx * ptrVy - ny * ptrVx) * 0.35 * proximity;
          p.angVel.x += (-ny * 4.2 * prox2 + ptrVy * 0.4 * proximity) * dt;
          p.angVel.y += (nx * 4.6 * prox2 + ptrVx * 0.4 * proximity) * dt;
          p.angVel.z += (torqueZ + nx * 2.1 * prox2) * dt;
        }
      }

      // Critically damped spring restoration back to natural path
      const stiffness = 14.0;
      const damping = 5.4;
      p.vel.x += (-stiffness * p.offset.x - damping * p.vel.x) * dt;
      p.vel.y += (-stiffness * p.offset.y - damping * p.vel.y) * dt;
      p.vel.z += (-stiffness * p.offset.z - damping * p.vel.z) * dt;

      p.offset.x += p.vel.x * dt;
      p.offset.y += p.vel.y * dt;
      p.offset.z += p.vel.z * dt;

      const rotStiff = 12.0;
      const rotDamp = 4.6;
      p.angVel.x += (-rotStiff * p.rotOffset.x - rotDamp * p.angVel.x) * dt;
      p.angVel.y += (-rotStiff * p.rotOffset.y - rotDamp * p.angVel.y) * dt;
      p.angVel.z += (-rotStiff * p.rotOffset.z - rotDamp * p.angVel.z) * dt;

      p.rotOffset.x += p.angVel.x * dt;
      p.rotOffset.y += p.angVel.y * dt;
      p.rotOffset.z += p.angVel.z * dt;
    }
  }

  private createPlaceholderTexture(): THREE.DataTexture {
    const data = new Uint8Array([32, 32, 36, 255]);
    const tex = new THREE.DataTexture(data, 1, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private loadCovers(): void {
    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    let loaded = 0;

    COVERS.forEach((cover, idx) => {
      loader.load(
        cover.src,
        (tex) => {
          if (this.disposed) return;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          this.textures[idx] = tex;

          for (let c = 0; c < this.cards.length; c++) {
            if (c % COVERS.length === idx) {
              this.cards[c].mesh.material.uniforms.uTex.value = tex;
            }
          }

          if (tex.image instanceof HTMLImageElement) {
            this.coverImages[idx] = tex.image;
          }

          loaded++;
          setLoadProgress((loaded / COVERS.length) * 100, loaded >= COVERS.length);
          if (loaded >= COVERS.length) {
            this.devicesRig.setCoverImages(this.coverImages);
          }
        },
        undefined,
        () => {
          loaded++;
          setLoadProgress((loaded / COVERS.length) * 100, loaded >= COVERS.length);
        },
      );
    });
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.renderTarget.setSize(
      Math.max(1, Math.floor(this.width * this.dpr)),
      Math.max(1, Math.floor(this.height * this.dpr)),
    );
    this.postMaterial.uniforms.uResolution.value.set(this.width, this.height);
  }

  private screenRectToWorld(rect: PreviewRect, targetZ = 0): { cx: number; cy: number; worldW: number; worldH: number } {
    const dist = this.camera.position.z - targetZ;
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const visH = 2 * Math.tan(vFov / 2) * dist;
    const visW = visH * this.camera.aspect;

    const normX = (rect.x + rect.width * 0.5) / this.width - 0.5;
    const normY = 0.5 - (rect.y + rect.height * 0.5) / this.height;
    return {
      cx: normX * visW,
      cy: normY * visH,
      worldW: (rect.width / this.width) * visW,
      worldH: (rect.height / this.height) * visH,
    };
  }

  private screenRectToClipUv(rect: PreviewRect): THREE.Vector4 {
    if (!rect.visible || rect.width <= 0 || rect.height <= 0) {
      return new THREE.Vector4(0, 0, 1, 1);
    }
    const minX = clamp01(rect.x / this.width);
    const maxX = clamp01((rect.x + rect.width) / this.width);
    const maxY = clamp01(1 - rect.y / this.height);
    const minY = clamp01(1 - (rect.y + rect.height) / this.height);
    return new THREE.Vector4(minX, minY, maxX, maxY);
  }

  public render(): void {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.time += dt;

    const p = scrollState.storyProgress;
    const isMobile = this.width <= 768;
    const vis = this.getVisibleBounds(0);

    this.smoothVelocity = lerp(this.smoothVelocity, Math.min(1, Math.abs(scrollState.velocity) * 0.0018), 0.14);
    this.smoothPointerX = lerp(this.smoothPointerX, scrollState.pointerX, 0.12);
    this.smoothPointerY = lerp(this.smoothPointerY, scrollState.pointerY, 0.12);

    // Step Hero particle field when in Hero (< 0.014) and Start CTA field when in Start
    const inHeroScatter = p < 0.012;
    if (inHeroScatter) {
      this.heroFrozen = false;
      this.stepParticleField(this.heroParticles, isMobile ? 12 : 20, dt, false, true);
    } else if (!this.heroFrozen) {
      this.heroFrozen = true;
      for (let i = 0; i < 20; i++) {
        const hp = this.heroParticles[i];
        hp.frozenPos.set(
          hp.basePos.x + hp.offset.x,
          hp.basePos.y + hp.offset.y,
          hp.basePos.z + hp.offset.z,
        );
        hp.frozenRot.set(
          hp.baseRot.x + hp.rotOffset.x,
          hp.baseRot.y + hp.rotOffset.y,
          hp.baseRot.z + hp.rotOffset.z,
        );
        hp.frozenScale = this.heroCardScale(hp.frozenPos.z, vis);
      }
    }

    if (scrollState.startProgress > 0.01) {
      this.stepParticleField(this.startParticles, isMobile ? 12 : 20, dt, true, true);
    }

    // Exact section phase weights
    const wHeroRing = 1 - smoothstep(0.072, 0.088, p); // Covers Hero scatter + Radial Ring + Library flight
    const wLibrary = smoothstep(0.068, 0.084, p) * (1 - smoothstep(0.106, 0.142, p));
    const wCategories = smoothstep(0.106, 0.142, p) * (1 - smoothstep(0.338, 0.352, p));
    const wShortcut = smoothstep(0.338, 0.352, p) * (1 - smoothstep(0.392, 0.405, p));
    const wCustom = smoothstep(0.392, 0.408, p) * (1 - smoothstep(0.562, 0.578, p));
    const wDistortion = smoothstep(0.562, 0.585, p) * (1 - smoothstep(0.646, 0.665, p));
    const wAgents = smoothstep(0.646, 0.668, p) * (1 - smoothstep(0.802, 0.822, p));
    const wDevices = smoothstep(0.805, 0.825, p) * (1 - smoothstep(0.885, 0.902, p));
    const wExport = smoothstep(0.885, 0.905, p) * (1 - clamp01(scrollState.startProgress * 2.2));
    const wStart = smoothstep(0.02, 0.28, scrollState.startProgress) * (1 - smoothstep(0.88, 1.0, scrollState.handoffProgress));

    // Distortion dark scrim
    const distLocalP = rangeProgress(p, 0.57, 0.652);
    const distDark = wDistortion * smoothstep(0.04, 0.22, distLocalP) * 0.96;
    (this.distortionBackdrop.material as THREE.MeshBasicMaterial).opacity = distDark;
    this.distortionBackdrop.visible = distDark > 0.01;

    // Preview Backdrops (Customization with vertical wipes, Agents stage, Export)
    const syncBackdrop = (
      mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>,
      rect: PreviewRect,
      weight: number,
      radius = 0.24,
    ) => {
      const show = weight > 0.02 && rect.visible;
      mesh.visible = show;
      if (!show) return;
      const mapped = this.screenRectToWorld(rect, -3.2);
      mesh.position.set(mapped.cx, mapped.cy, -3.2);
      mesh.scale.set(mapped.worldW, mapped.worldH, 1);
      mesh.material.uniforms.uSize.value.set(mapped.worldW, mapped.worldH);
      mesh.material.uniforms.uRadius.value = radius;
      mesh.material.uniforms.uOpacity.value = weight;
    };

    const custSwatch = CUSTOM_BG_SWATCHES[scrollState.customBgIndex] || CUSTOM_BG_SWATCHES[0];
    if (scrollState.customBgIndex !== this.lastCustomBgIdx) {
      this.customPrevColor.copy(this.customTargetColor);
      this.customTargetColor.set(custSwatch.color);
      this.lastCustomBgIdx = scrollState.customBgIndex;
      this.customWipe = 0;
    }
    this.customWipe = Math.min(1, this.customWipe + dt * 3.0);
    this.customBackdrop.material.uniforms.uColor.value.copy(this.customPrevColor);
    this.customBackdrop.material.uniforms.uNextColor.value.copy(this.customTargetColor);
    this.customBackdrop.material.uniforms.uWipe.value = hermite(this.customWipe);
    syncBackdrop(
      this.customBackdrop,
      scrollState.customPreviewRect,
      wCustom * (scrollState.customClosing ? 0 : 1),
      0.26,
    );

    syncBackdrop(this.agentsBackdrop, scrollState.agentsStageRect, wAgents * scrollState.agentsOpen, 0.2);
    syncBackdrop(this.exportBackdrop, scrollState.exportFrameRect, wExport, 0.28);

    // Post-processing shader uniforms
    const wakeStrength =
      (inHeroScatter || wStart > 0.1) && scrollState.pointerActive
        ? Math.min(1.0, 0.2 + scrollState.pointerSpeed * 0.0008)
        : 0;
    this.postMaterial.uniforms.uTime.value = this.time;
    this.postMaterial.uniforms.uWakeCenter.value.set(
      scrollState.pointerPxX / Math.max(1, this.width),
      1 - scrollState.pointerPxY / Math.max(1, this.height),
    );
    this.postMaterial.uniforms.uWakeVel.value.set(
      clamp01(Math.abs(scrollState.pointerVelX) / 1400) * Math.sign(scrollState.pointerVelX),
      -clamp01(Math.abs(scrollState.pointerVelY) / 1400) * Math.sign(scrollState.pointerVelY),
    );
    this.postMaterial.uniforms.uWakeStrength.value = lerp(
      this.postMaterial.uniforms.uWakeStrength.value,
      wakeStrength,
      0.18,
    );

    const ringEdgePrism =
      wHeroRing * smoothstep(0.005, 0.025, p) * (1 - smoothstep(0.055, 0.075, p)) * 0.85;
    this.postMaterial.uniforms.uRingPrism.value = lerp(
      this.postMaterial.uniforms.uRingPrism.value,
      ringEdgePrism,
      0.16,
    );

    // Distortion 4-phase mapping
    let dMode = 0;
    let dAmt = 0;
    if (wDistortion > 0.01) {
      const m = scrollState.distortionMode;
      const normAmt = scrollState.distortionAmount / 200;
      if (m === 1) {
        dMode = 1;
        dAmt = normAmt * wDistortion;
      } else if (m === 2) {
        dMode = 2;
        dAmt = normAmt * wDistortion;
      } else if (m === 3) {
        dMode = distLocalP >= 0.8 ? 4 : 3;
        dAmt = normAmt * wDistortion;
      }
    }
    this.postMaterial.uniforms.uDistMode.value = dMode;
    this.postMaterial.uniforms.uDistAmount.value = lerp(this.postMaterial.uniforms.uDistAmount.value, dAmt, 0.16);

    // Agents -> Devices Tunnel Warp Spike at ~0.81..0.84
    const warpWindow = smoothstep(0.80, 0.818, p) * (1 - smoothstep(0.818, 0.845, p));
    this.postMaterial.uniforms.uWarpSpike.value = warpWindow * 0.85;

    // 3D Devices Rig
    const devicesLocalP = rangeProgress(p, 0.812, 0.893);
    this.devicesRig.update(wDevices, devicesLocalP, this.time, this.smoothPointerX, this.smoothPointerY);

    // Precompute frame anchors
    const customCenter = scrollState.customPreviewRect.visible
      ? this.screenRectToWorld(scrollState.customPreviewRect, 0)
      : { cx: isMobile ? 0 : -1.8, cy: isMobile ? 0.8 : 0, worldW: 4.5, worldH: 4.0 };
    const customClip = scrollState.customPreviewRect.visible
      ? this.screenRectToClipUv(scrollState.customPreviewRect)
      : new THREE.Vector4(0, 0, 1, 1);

    const agentsCenter = scrollState.agentsStageRect.visible
      ? this.screenRectToWorld(scrollState.agentsStageRect, 0)
      : { cx: 1.9, cy: -0.3, worldW: 3.8, worldH: 2.2 };
    const agentsClip = scrollState.agentsStageRect.visible
      ? this.screenRectToClipUv(scrollState.agentsStageRect)
      : new THREE.Vector4(0, 0, 1, 1);

    const exportCenter = scrollState.exportFrameRect.visible
      ? this.screenRectToWorld(scrollState.exportFrameRect, 0)
      : { cx: isMobile ? 0 : 2.1, cy: 0, worldW: 4.0, worldH: 4.0 };
    const exportClip = scrollState.exportFrameRect.visible
      ? this.screenRectToClipUv(scrollState.exportFrameRect)
      : new THREE.Vector4(0, 0, 1, 1);

    const libClip = isMobile ? new THREE.Vector4(0, 0.42, 1, 1) : new THREE.Vector4(0, 0, 0.495, 1);
    const catClip = new THREE.Vector4(0, 0, 1, 1);
    const gridsFieldsClip = isMobile ? new THREE.Vector4(0, 0.42, 1, 1) : new THREE.Vector4(0.58, 0, 1, 1);
    const rollsClip = isMobile ? new THREE.Vector4(0.14, 0.48, 0.86, 0.95) : new THREE.Vector4(0.625, 0.145, 0.815, 0.855);

    // Sub-progress variables
    const libP = rangeProgress(p, 0.082, 0.12);
    const flyToCat = hermite(rangeProgress(p, 0.106, 0.14));
    const catP = rangeProgress(p, 0.14, 0.345);
    const shortP = rangeProgress(p, 0.345, 0.398);
    const custP = rangeProgress(p, 0.398, 0.57);
    const agP = rangeProgress(p, 0.652, 0.812);
    const expP = rangeProgress(p, 0.893, 1.0);

    // Library helper slot function (6x6 tilted wall, clean vertical clip at x=0.495, zero opacity ghosts)
    const getLibrarySlot = (idx: number, slideAmt: number) => {
      const cols = 6;
      const rows = 6;
      const col = idx % cols;
      const row = Math.floor(idx / cols) % rows;
      const way = row % 2 === 0 ? 1 : -1;
      const shiftedCol = ((col + way * slideAmt * 2.2) % cols + cols) % cols;
      const cOff = shiftedCol - (cols - 1) * 0.5;
      const rOff = row - (rows - 1) * 0.5;

      const lx = (isMobile ? 0 : -2.65) + cOff * 1.18 + rOff * 0.44;
      const ly = (isMobile ? 1.15 : 0.0) + rOff * 1.56 - cOff * 0.36;
      const lz = -1.05 - cOff * 0.24 + rOff * 0.16;
      return {
        x: lx,
        y: ly,
        z: lz,
        rx: -0.44,
        ry: 0.54,
        rz: -0.24,
        scale: isMobile ? 0.56 : 0.78,
        op: 1.0,
      };
    };

    // Update all 48 cards
    for (let i = 0; i < CARD_COUNT; i++) {
      const card = this.cards[i];
      let tx = 0;
      let ty = 0;
      let tz = -5;
      let rx = 0;
      let ry = 0;
      let rz = 0;
      let ts = 1;
      let tradius = 0.042;
      let tbend = 0;
      let tflutter = 0;
      let taxis = 0;
      let tdrumAmt = 0;
      let tdrumRad = 2.2;
      let topac = 0;
      let tchrom = 0;
      let tblurX = 0;
      let tblurY = 0;
      let thaze = 0;
      let clip = catClip;
      let clipRadius = 0;

      // ================================================================
      // SECTIONS 1 & 2: HERO SCATTER -> SPINNING RADIAL RING -> LIBRARY
      // ================================================================
      if (wHeroRing > 0.005) {
        const ringCount = 38;
        const heroCount = isMobile ? 12 : 20;

        // Gather 0.004..0.030 into Radial Rolodex Ring
        const gatherT = hermite(rangeProgress(p, 0.004, 0.03));
        // Peel 0.036..0.077 from Ring onto Library wall
        const landStart = 0.036 + (i / CARD_COUNT) * 0.02;
        const landT = hermite(rangeProgress(p, landStart, landStart + 0.022));

        // 1. Hero particle position
        let hx = 0;
        let hy = 0;
        let hz = -2;
        let hrx = 0;
        let hry = 0;
        let hrz = 0;
        let hscale = 0.85;
        let hbend = 0.12;
        let hflutter = 0;
        let haxis = 0;
        let hop = 0;
        let hblurX = 0;
        let hblurY = 0;

        if (i < heroCount) {
          const hp = this.heroParticles[i];
          const px = inHeroScatter ? hp.basePos.x + hp.offset.x : hp.frozenPos.x;
          const py = inHeroScatter ? hp.basePos.y + hp.offset.y : hp.frozenPos.y;
          const pz = inHeroScatter ? hp.basePos.z + hp.offset.z : hp.frozenPos.z;
          hx = px;
          hy = py;
          hz = pz;
          hrx = inHeroScatter ? hp.baseRot.x + hp.rotOffset.x : hp.frozenRot.x;
          hry = inHeroScatter ? hp.baseRot.y + hp.rotOffset.y : hp.frozenRot.y;
          hrz = inHeroScatter ? hp.baseRot.z + hp.rotOffset.z : hp.frozenRot.z;
          hscale = inHeroScatter ? this.heroCardScale(pz, vis) : hp.frozenScale;
          hop = 1;

          const speed = Math.hypot(hp.vel.x, hp.vel.y);
          hbend = 0.14 + Math.min(1.3, speed * 0.28);
          hflutter = Math.min(0.075, speed * 0.014);
          haxis = Math.atan2(-hp.vel.y, hp.vel.x);

          // Screen-space motion blur direction (both drift + hover impulse)
          const totalVx = hp.driftVel.x * 0.45 + hp.vel.x;
          const totalVy = hp.driftVel.y * 0.45 + hp.vel.y;
          hblurX = clamp01(Math.abs(totalVx) * 0.015) * Math.sign(totalVx);
          hblurY = clamp01(Math.abs(totalVy) * 0.015) * Math.sign(totalVy);
        } else {
          // Extra cards enter smoothly from behind/outer ring during gather
          const extraA = (i / ringCount) * Math.PI * 2;
          hx = Math.cos(extraA) * 5.2;
          hy = Math.sin(extraA) * 3.4 - 1.5;
          hz = -4.5;
          hscale = 0.55;
          hop = 0;
        }

        // 2. Spinning Radial 3D Ring (matching User's Image 3: 38 upright radial spoke cards tilted 22deg)
        const ringIdx = i % ringCount;
        const ringSpin = this.time * 0.45 + rangeProgress(p, 0.004, 0.077) * 6.5;
        const angle = (ringIdx / ringCount) * Math.PI * 2 + ringSpin;
        const ringRadius = isMobile ? 1.45 : 2.22;
        const tiltRad = 0.384; // +22 degrees downward tilt toward viewer

        // Local circular ring position
        const rawX = Math.cos(angle) * ringRadius;
        const rawZ = Math.sin(angle) * ringRadius;
        // Apply 22-deg X-tilt to ring plane
        const ringX = rawX;
        const ringY = -rawZ * Math.sin(tiltRad) - 0.05;
        const ringZ = rawZ * Math.cos(tiltRad) + 0.6;

        // Upright radial spoke orientation (like Rolodex / turbine blades in Image 3)
        const ringRx = tiltRad * 0.65;
        const ringRy = -angle + 0.15;
        const ringRz = 0;
        const ringScale = isMobile ? 0.68 : 0.96;

        // Blend Hero -> Ring
        let rxPos = lerp(hx, ringX, gatherT);
        let ryPos = lerp(hy, ringY, gatherT);
        let rzPos = lerp(hz, ringZ, gatherT);
        let rRotX = lerp(hrx, ringRx, gatherT);
        let rRotY = lerp(hry, ringRy, gatherT);
        let rRotZ = lerp(hrz, ringRz, gatherT);
        let rSc = lerp(hscale, ringScale, gatherT);
        let rOp = i < ringCount ? lerp(hop, 1, gatherT) : 0;

        // Tangential chromatic blur during ring spin
        const tanX = -Math.sin(angle);
        const ringBlurX = tanX * 0.022 * gatherT;
        const ringBlurY = Math.cos(angle) * Math.sin(tiltRad) * 0.01 * gatherT;

        // 3. Peel off Ring -> Library Slot
        if (landT > 0.001 && i < 36) {
          const libSlot = getLibrarySlot(i, 0);
          const arcLift = Math.sin(landT * Math.PI) * 1.6;
          rxPos = lerp(rxPos, libSlot.x, landT);
          ryPos = lerp(ryPos, libSlot.y, landT) + arcLift * 0.35;
          rzPos = lerp(rzPos, libSlot.z, landT) + arcLift;
          rRotX = lerp(rRotX, libSlot.rx, landT);
          rRotY = lerp(rRotY, libSlot.ry, landT);
          rRotZ = lerp(rRotZ, libSlot.rz, landT) + Math.sin(landT * Math.PI) * 0.1;
          rSc = lerp(rSc, libSlot.scale, landT);
          rOp = lerp(rOp, libSlot.op, landT);
        } else if (landT > 0.001) {
          rOp *= 1 - landT;
        }

        tx = rxPos;
        ty = ryPos;
        tz = rzPos;
        rx = rRotX;
        ry = rRotY;
        rz = rRotZ;
        ts = rSc;
        tbend = lerp(hbend, 0.22, gatherT);
        tflutter = lerp(hflutter, 0, gatherT);
        taxis = haxis;
        topac = rOp * wHeroRing;
        tchrom = lerp(0.3, 0.72, gatherT);
        tblurX = lerp(hblurX, ringBlurX, gatherT);
        tblurY = lerp(hblurY, ringBlurY, gatherT);
      }

      // ================================================================
      // SECTION 3: LIBRARY (Alternating Diagonal Masonry Wall)
      // ================================================================
      if (wLibrary > 0.005 && i < 36) {
        const slot = getLibrarySlot(i, libP);
        // S-curve arc lift for the 12 cards flying across to Carousels (0.106..0.140)
        const arcBoost = i < 12 ? Math.sin(flyToCat * Math.PI) : 0;
        const shrinkExtra = i >= 12 ? 1 - flyToCat : 1;
        tx = lerp(tx, slot.x, wLibrary) + arcBoost * 0.45;
        ty = lerp(ty, slot.y, wLibrary) + arcBoost * 1.45;
        tz = lerp(tz, slot.z, wLibrary) + arcBoost * 1.8;
        rx = lerp(rx, slot.rx, wLibrary);
        ry = lerp(ry, slot.ry, wLibrary);
        rz = lerp(rz, slot.rz, wLibrary) + arcBoost * 0.25;
        ts = lerp(ts, slot.scale, wLibrary);
        topac = Math.max(topac, wLibrary * slot.op * shrinkExtra);
        if (p > 0.075 && flyToCat < 0.08) {
          clip = libClip;
        }
      }

      // ================================================================
      // SECTION 4: CATEGORIES (All 7 Exact 1:1 Formations, Sharp 90° Corners)
      // ================================================================
      if (wCategories > 0.005) {
        const stageX = isMobile ? 0 : 2.35;
        const stageY = isMobile ? 1.05 : -0.05;
        const catFloat = catP * 7;
        const activeCat = Math.min(6, Math.floor(catFloat));
        const localT = catFloat - activeCat;

        let cx = 0;
        let cy = 0;
        let cz = 0;
        let crx = 0;
        let cry = 0;
        let crz = 0;
        let cs = isMobile ? 0.56 : 0.66;
        let cbend = 0;
        let cdrumAmt = 0;
        let chaze = 0;
        let cOp = 0;
        let cChrom = 0;
        let cBlurX = 0;

        if (activeCat === 0) {
          // 0. Carrosséis: 12 nearly straight upright cards in wide open-ended XZ cylinder (~10deg above)
          if (i < 12) {
            const a = (i / 12) * Math.PI * 2 + localT * 3.8 + this.time * 0.05;
            const r = isMobile ? 1.7 : 2.62;
            cx = Math.sin(a) * r;
            cy = -Math.cos(a) * 0.34; // ~10° downward viewing tilt so back cards sit slightly higher
            cz = Math.cos(a) * r - 1.4;
            crx = 0.14;
            cry = a;
            crz = 0.04;
            cs = isMobile ? 0.54 : 0.66;
            cbend = -0.07; // Subtle cylinder arc, cards read nearly straight
            cOp = 1;
            if (cx > 1.35) {
              cChrom = 0.55;
              cBlurX = 0.008;
            }
          }
        } else if (activeCat === 1) {
          // 1. Anéis: 2 concentric flat XY rosette wheels facing camera (15 outer + 9 inner)
          if (i < 24) {
            const isOuter = i < 15;
            const count = isOuter ? 15 : 9;
            const idxInRing = isOuter ? i : i - 15;
            const rotDir = isOuter ? 1 : -1;
            const a =
              (idxInRing / count) * Math.PI * 2 +
              rotDir * (localT * 2.2 + this.time * 0.06);
            const r = isOuter ? (isMobile ? 1.48 : 2.15) : isMobile ? 0.72 : 1.04;

            cx = Math.cos(a) * r;
            cy = Math.sin(a) * r;
            cz = (isOuter ? 0.04 : 0.26) + (idxInRing % 3) * 0.025;
            crx = isOuter ? 0.04 : -0.04;
            cry = isOuter ? -0.05 : 0.05;
            crz = a - Math.PI * 0.5;
            cs = isOuter ? (isMobile ? 0.34 : 0.44) : isMobile ? 0.28 : 0.37;
            cbend = 0;
            cOp = 1;
            if (cx > 1.45) {
              cChrom = 0.5;
              cBlurX = 0.006;
            }
          }
        } else if (activeCat === 2) {
          // 2. Grades: Monumental flat 2D orthographic masonry grid clipped cleanly on left (x >= 58%)
          if (!isMobile) clip = gridsFieldsClip;
          if (i < 15) {
            const cols = 3;
            const rows = 5;
            const col = i % cols;
            const row = Math.floor(i / cols);
            const colShift = col === 1 ? -localT * 2.6 : localT * 1.9;
            const rowWrapped = (((row + colShift) % rows + rows) % rows) - 2.0;
            const colX = col === 0 ? -1.85 : col === 1 ? 0.45 : 2.75;
            cx = colX - localT * 0.65;
            cy = rowWrapped * 2.38;
            cz = 0.1 + col * 0.02;
            cs = col === 1 ? (isMobile ? 0.95 : 1.52) : isMobile ? 0.78 : 1.24;
            cOp = 1;
            cChrom = 0.45;
          }
        } else if (activeCat === 3) {
          // 3. Rolos: Single wide vertical slot-reel column centered symmetrically inside rounded capsule
          clip = rollsClip;
          clipRadius = isMobile ? 0.032 : 0.044;
          if (i < 6) {
            const count = 6;
            const scrollStep = (i + localT * 2.0 + this.time * 0.02) % count;
            const wrapped = ((scrollStep + count) % count) - 3.0;
            cx = isMobile ? 0 : 0.3;
            cy = wrapped * 3.92;
            cz = 0.2;
            cs = isMobile ? 1.25 : 1.85;
            cdrumAmt = 0;
            cOp = 1;
            cChrom = 0.32;
          }
        } else if (activeCat === 4) {
          // 4. Campos: 48 flat front-facing XY cards in deep Z-axis starfield push
          if (!isMobile) clip = gridsFieldsClip;
          const zLoop = ((i / CARD_COUNT) + localT * 1.35 + this.time * 0.025) % 1;
          const angle = i * 2.3999632; // Golden angle spiral
          const radialBias = Math.pow(seededRand(i * 5.3 + 1.0), 0.75);
          const spread = (0.35 + radialBias * 2.8) * (0.45 + zLoop * 1.35);

          cx = Math.cos(angle) * spread + (isMobile ? 0 : 0.15);
          cy = Math.sin(angle) * spread * 1.08;
          cz = -6.5 + zLoop * 8.4;
          cs = (0.08 + Math.pow(zLoop, 1.85) * 0.78) * (isMobile ? 0.72 : 1.0);
          chaze = smoothstep(0.6, -5.5, cz) * 0.55;
          cOp = smoothstep(0.0, 0.12, zLoop) * (1 - smoothstep(0.92, 1.0, zLoop));
          if (radialBias > 0.55) {
            cChrom = 0.65;
            cBlurX = Math.cos(angle) * 0.008;
          }
        } else if (activeCat === 5) {
          // 5. Revelações: Single oversized poster stack with concentric inner expanding reveal
          const stackMax = isMobile ? 1.38 : 2.12;
          if (i < 4) {
            if (i < 3) {
              // 3 underlying deck posters with subtle thin edge peeks behind top/left
              cx = (i - 1) * -0.028 + (isMobile ? 0 : 0.25);
              cy = (2 - i) * 0.026;
              cz = -0.3 + i * 0.08;
              crz = (i - 1) * 0.012;
              cs = stackMax;
              cOp = 1;
            } else {
              // Active centered nested inner card (~64% at localT=0.5) growing smoothly over outer card
              const phase = ((localT * 1.1 + 0.1 + this.time * 0.025) % 1 + 1) % 1;
              cx = isMobile ? 0 : 0.25;
              cy = 0;
              cz = 0.22;
              cs = stackMax * (0.28 + 0.72 * phase);
              cOp = smoothstep(0.0, 0.08, phase);
              cChrom = 0.45;
            }
          }
        } else {
          // 6. Trilhas: 10 flat front-facing XY cards along a J-shaped swooping curve in lower-right
          const count = 10;
          if (i < count) {
            const rawPhase = ((i / count) + localT * 1.35 + this.time * 0.04) % 1;
            const t = ((rawPhase + 1) % 1);
            if (t < 0.52) {
              const u = t / 0.52;
              cx = -1.35 + u * 2.25;
              cy = -1.55 + Math.sin(u * Math.PI) * -0.18;
            } else {
              const u = (t - 0.52) / 0.48;
              cx = 0.9 + Math.sin(u * Math.PI * 0.5) * 0.28;
              cy = -1.55 + u * 2.85;
            }
            if (!isMobile) cx += 0.15;
            cz = -0.6 + t * 1.5;
            cs = isMobile ? 0.42 : 0.56;
            cOp = smoothstep(0.0, 0.30, t);
            if (t > 0.48) {
              cChrom = 0.72;
              cBlurX = 0.01;
            }
          }
        }

        tx = lerp(tx, stageX + cx, wCategories);
        ty = lerp(ty, stageY + cy, wCategories);
        tz = lerp(tz, cz, wCategories);
        rx = lerp(rx, crx, wCategories);
        ry = lerp(ry, cry, wCategories);
        rz = lerp(rz, crz, wCategories);
        ts = lerp(ts, cs, wCategories);
        tradius = lerp(tradius, 0.0, wCategories);
        tbend = lerp(tbend, cbend, wCategories);
        tdrumAmt = Math.max(tdrumAmt, cdrumAmt * wCategories);
        thaze = Math.max(thaze, chaze * wCategories);
        topac = Math.max(topac, wCategories * cOp);
        tchrom = Math.max(tchrom, cChrom * wCategories);
        tblurX += cBlurX * wCategories;
      }

      // ================================================================
      // SECTION 5: SHORTCUT (9-card Fanned Deck + Jelly Spring)
      // ================================================================
      if (wShortcut > 0.005) {
        if (i < 9) {
          const offset = i - 4;
          const arrive = clamp01((shortP - i * 0.03) / 0.25);
          const jelly = Math.sin(arrive * Math.PI * 5.0) * Math.exp(-arrive * 6.0) * (1 - arrive);
          const dip = Math.sin(arrive * Math.PI) * -0.55;

          const sx = offset * (isMobile ? 0.32 : 0.52);
          const sy = -offset * (isMobile ? 0.06 : 0.11) + dip;
          const sz = 0.6 - Math.abs(offset) * 0.18;
          const srz = (-10 + i * 2.5) * (Math.PI / 180) + jelly * 0.08;
          const sry = this.smoothPointerX * 0.12;
          const ssc = (isMobile ? 0.82 : 1.18) * (1 + jelly * 0.06);

          tx = lerp(tx, sx, wShortcut);
          ty = lerp(ty, sy, wShortcut);
          tz = lerp(tz, sz, wShortcut);
          rx = lerp(rx, 0, wShortcut);
          ry = lerp(ry, sry, wShortcut);
          rz = lerp(rz, srz, wShortcut);
          ts = lerp(ts, ssc, wShortcut);
          tbend = lerp(tbend, jelly * 0.3, wShortcut);
          topac = Math.max(topac, wShortcut);
        }
      }

      // ================================================================
      // SECTION 6: CUSTOMIZATION (Lane -> Rosette -> 5x5 Wall)
      // ================================================================
      if (wCustom > 0.005) {
        if (scrollState.customClosing) {
          // 5x5 alternating scrolling masonry wall expanding across viewport
          if (i < 25) {
            const col = i % 5;
            const row = Math.floor(i / 5);
            const way = row % 2 === 0 ? 1 : -1;
            const shift = ((col + way * (custP * 4.5 + this.time * 0.25)) % 5 + 5) % 5;
            const cOff = shift - 2;
            const rOff = row - 2;
            tx = lerp(tx, cOff * (isMobile ? 1.3 : 2.15), wCustom);
            ty = lerp(ty, rOff * (isMobile ? 1.7 : 2.45), wCustom);
            tz = lerp(tz, -0.8, wCustom);
            rx = lerp(rx, 0, wCustom);
            ry = lerp(ry, 0, wCustom);
            rz = lerp(rz, 0, wCustom);
            ts = lerp(ts, isMobile ? 0.72 : 1.05, wCustom);
            topac = Math.max(topac, wCustom * smoothstep(2.8, 2.0, Math.abs(cOff)));
          }
        } else {
          clip = customClip;
          const baseScale = Math.min(customCenter.worldW, customCenter.worldH);
          if (scrollState.customStep < 3) {
            // Steps 01–03: 6-card horizontal marquee lane inside preview
            if (i < 6) {
              const lane = ((i + this.time * 0.65 + custP * 6.0) % 6) - 2.5;
              tx = lerp(tx, customCenter.cx + lane * baseScale * 0.34, wCustom);
              ty = lerp(ty, customCenter.cy, wCustom);
              tz = lerp(tz, 0.2, wCustom);
              rx = lerp(rx, 0, wCustom);
              ry = lerp(ry, 0, wCustom);
              rz = lerp(rz, 0, wCustom);
              ts = lerp(ts, baseScale * 0.24, wCustom);
              topac = Math.max(topac, wCustom);
            }
          } else {
            // Step 04: Central 3D Rosette ring inside preview
            if (i < 12) {
              const a = (i / 12) * Math.PI * 2 + this.time * 0.55;
              const rad = baseScale * 0.26;
              tx = lerp(tx, customCenter.cx + Math.cos(a) * rad, wCustom);
              ty = lerp(ty, customCenter.cy + Math.sin(a) * rad * 0.24, wCustom);
              tz = lerp(tz, Math.sin(a) * rad - 0.3, wCustom);
              rx = lerp(rx, 0.2, wCustom);
              ry = lerp(ry, -a + Math.PI * 0.5, wCustom);
              rz = lerp(rz, 0, wCustom);
              ts = lerp(ts, baseScale * 0.15, wCustom);
              tbend = lerp(tbend, 0.24, wCustom);
              topac = Math.max(topac, wCustom);
            }
          }
        }
      }

      // ================================================================
      // SECTION 7: DISTORTION (Full-bleed 5x5 Zoomed Masonry Wall)
      // ================================================================
      if (wDistortion > 0.005 && i < 25) {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const way = row % 2 === 0 ? 1 : -1;
        const shift = ((col + way * (distLocalP * 3.8 + this.time * 0.22)) % 5 + 5) % 5;
        const cOff = shift - 2;
        const rOff = row - 2;
        const zoom = 1 + Math.sin(distLocalP * Math.PI) * 0.28;
        tx = lerp(tx, cOff * (isMobile ? 1.55 : 2.55) * zoom, wDistortion);
        ty = lerp(ty, rOff * (isMobile ? 2.0 : 2.95) * zoom, wDistortion);
        tz = lerp(tz, 0.6, wDistortion);
        ts = lerp(ts, (isMobile ? 0.92 : 1.35) * zoom, wDistortion);
        topac = Math.max(topac, wDistortion);
      }

      // ================================================================
      // SECTION 8: AGENTS / MCP (Live 3D Ring <-> Carousel + Whip inside Editor Stage)
      // ================================================================
      if (wAgents > 0.005 && scrollState.agentsOpen > 0.05 && scrollState.agentsStageRect.visible) {
        clip = agentsClip;
        const baseScale = Math.min(agentsCenter.worldW, agentsCenter.worldH);
        const whip = scrollState.agentsTurn >= 3 ? Math.sin(clamp01((agP - 0.68) / 0.14) * Math.PI) * 2.2 : 0;

        if (scrollState.agentsTurn <= 1 || scrollState.agentsTurn >= 3) {
          // 16-card tilted 3D ring (tilt 50deg, -28deg)
          if (i < 16) {
            const a = (i / 16) * Math.PI * 2 + this.time * 0.55;
            const rad = baseScale * 0.36;
            tx = lerp(tx, agentsCenter.cx + Math.cos(a) * rad + whip, wAgents);
            ty = lerp(ty, agentsCenter.cy + Math.sin(a) * rad * 0.35, wAgents);
            tz = lerp(tz, Math.sin(a) * rad - 0.3, wAgents);
            rx = lerp(rx, 0.45, wAgents);
            ry = lerp(ry, -a + Math.PI * 0.5, wAgents);
            ts = lerp(ts, baseScale * 0.19, wAgents);
            tbend = lerp(tbend, 0.25, wAgents);
            topac = Math.max(topac, wAgents * scrollState.agentsOpen);
          }
        } else {
          // 10-card horizontal carousel
          if (i < 10) {
            const lane = ((i + this.time * 0.8) % 10) - 4.5;
            tx = lerp(tx, agentsCenter.cx + lane * baseScale * 0.34, wAgents);
            ty = lerp(ty, agentsCenter.cy + Math.sin(lane * 0.8) * 0.08, wAgents);
            tz = lerp(tz, 0.2, wAgents);
            ry = lerp(ry, -0.14, wAgents);
            ts = lerp(ts, baseScale * 0.22, wAgents);
            topac = Math.max(topac, wAgents * scrollState.agentsOpen);
          }
        }
      }

      // ================================================================
      // SECTION 10: EXPORT (22-card tilted 3D ring -> radial explosion exit)
      // ================================================================
      if (wExport > 0.005 && i < 22) {
        const explodeT = hermite(rangeProgress(expP, 0.84, 1.0));
        if (explodeT < 0.05) {
          clip = exportClip;
        }
        const a = (i / 22) * Math.PI * 2 + this.time * 0.55 + expP * 5.0;
        const baseScale = Math.min(exportCenter.worldW, exportCenter.worldH);
        const rad = baseScale * 0.27 + explodeT * 7.5;
        tx = lerp(tx, exportCenter.cx + Math.cos(a) * rad, wExport);
        ty = lerp(ty, exportCenter.cy + Math.sin(a) * rad * 0.3 + explodeT * Math.sin(a) * 4.5, wExport);
        tz = lerp(tz, Math.sin(a) * (baseScale * 0.27) - 0.4 + explodeT * 2.5, wExport);
        rx = lerp(rx, 0.45, wExport); // ~26deg tip
        ry = lerp(ry, -a + Math.PI * 0.5, wExport);
        rz = lerp(rz, -0.14, wExport); // ~-8deg roll
        ts = lerp(ts, baseScale * 0.135 * (1 - explodeT * 0.7), wExport);
        tbend = lerp(tbend, 0.26, wExport);
        topac = Math.max(topac, wExport * (1 - explodeT));
      }

      // ================================================================
      // SECTION 12: START CTA ENCORE (20-card interactive backward field)
      // ================================================================
      if (wStart > 0.005) {
        const startCount = isMobile ? 12 : 20;
        if (i < startCount) {
          const sp = this.startParticles[i];
          const px = sp.basePos.x + sp.offset.x;
          const py = sp.basePos.y + sp.offset.y;
          const pz = sp.basePos.z + sp.offset.z;
          const speed = Math.hypot(sp.vel.x, sp.vel.y);
          tx = lerp(tx, px, wStart);
          ty = lerp(ty, py, wStart);
          tz = lerp(tz, pz, wStart);
          rx = lerp(rx, sp.baseRot.x + sp.rotOffset.x, wStart);
          ry = lerp(ry, sp.baseRot.y + sp.rotOffset.y, wStart);
          rz = lerp(rz, sp.baseRot.z + sp.rotOffset.z, wStart);
          ts = lerp(ts, this.heroCardScale(pz, vis), wStart);
          tbend = lerp(tbend, 0.14 + Math.min(1.2, speed * 0.25), wStart);
          tflutter = lerp(tflutter, Math.min(0.06, speed * 0.012), wStart);
          topac = Math.max(topac, wStart);
          tblurX += clamp01(Math.abs(sp.vel.x) * 0.015) * Math.sign(sp.vel.x);
          tblurY += clamp01(Math.abs(sp.vel.y) * 0.015) * Math.sign(sp.vel.y);
        }
      }

      // Snap directly in Hero scatter for instantaneous crisp cursor response; damp smoothly elsewhere
      const damp = inHeroScatter || wStart > 0.5 ? 1 - Math.exp(-26 * dt) : 1 - Math.exp(-12 * dt);
      card.targetPos.set(tx, ty, tz);
      card.targetRot.set(rx, ry, rz);
      card.targetScale = ts;
      card.targetRadius = tradius;
      card.targetBend = tbend;
      card.targetFlutter = tflutter;
      card.targetAxis = taxis;
      card.targetDrumAmount = tdrumAmt;
      card.targetDrumRadius = tdrumRad;
      card.targetOpacity = clamp01(topac);
      card.targetChromatic = tchrom;
      card.targetBlurDir.set(tblurX, tblurY);
      card.targetHaze = thaze;
      card.targetClipRect.copy(clip);
      card.targetClipRadius = clipRadius;

      card.pos.lerp(card.targetPos, damp);
      card.rot.x = lerp(card.rot.x, card.targetRot.x, damp);
      card.rot.y = lerp(card.rot.y, card.targetRot.y, damp);
      card.rot.z = lerp(card.rot.z, card.targetRot.z, damp);
      card.scale = lerp(card.scale, card.targetScale, damp);
      card.radius = lerp(card.radius, card.targetRadius, damp);
      card.bend = lerp(card.bend, card.targetBend, damp);
      card.flutter = lerp(card.flutter, card.targetFlutter, damp);
      card.axis = lerp(card.axis, card.targetAxis, damp);
      card.drumAmount = lerp(card.drumAmount, card.targetDrumAmount, damp);
      card.drumRadius = lerp(card.drumRadius, card.targetDrumRadius, damp);
      card.opacity = lerp(card.opacity, card.targetOpacity, damp);
      card.chromatic = lerp(card.chromatic, card.targetChromatic, damp);
      card.blurDir.lerp(card.targetBlurDir, damp);
      card.haze = lerp(card.haze, card.targetHaze, damp);
      card.clipRadius = lerp(card.clipRadius, card.targetClipRadius, damp);

      card.mesh.position.copy(card.pos);
      card.mesh.rotation.copy(card.rot);
      card.mesh.scale.setScalar(card.scale);
      card.mesh.visible = card.opacity > 0.008;

      const u = card.mesh.material.uniforms;
      u.uOpacity.value = card.opacity;
      u.uRadius.value = card.radius;
      u.uBend.value = card.bend;
      u.uFlutter.value = card.flutter;
      u.uFlutterPhase.value = card.flutterPhase + this.time * 4.5;
      u.uAxis.value = card.axis;
      u.uDrumAmount.value = card.drumAmount;
      u.uDrumRadius.value = card.drumRadius;
      u.uChromatic.value = card.chromatic + this.smoothVelocity * 0.35;
      u.uBlurDir.value.copy(card.blurDir);
      u.uHaze.value = card.haze;
      u.uClipRect.value.copy(card.targetClipRect);
      u.uClipRadius.value = card.clipRadius;
      u.uViewportAspect.value = this.width / Math.max(1, this.height);
    }

    // Pass 1: Render 3D scene to linear RenderTarget
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);

    // Pass 2: Fullscreen post-processing pass to screen
    this.renderer.setRenderTarget(null);
    this.renderer.clear();
    this.renderer.render(this.postScene, this.postCamera);
  }

  public dispose(): void {
    this.disposed = true;
    this.renderTarget.dispose();
    this.postMaterial.dispose();
    this.textures.forEach((t) => t?.dispose());
    this.cards.forEach((c) => {
      c.mesh.geometry.dispose();
      c.mesh.material.dispose();
    });
    this.renderer.dispose();
  }
}
