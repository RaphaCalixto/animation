import * as THREE from 'three';

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

interface DeviceUnit {
  group: THREE.Group;
  screenCanvas: HTMLCanvasElement;
  screenCtx: CanvasRenderingContext2D;
  screenTex: THREE.CanvasTexture;
  variant: 'editor' | 'library' | 'preview';
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
}

export class DevicesRig {
  public readonly root = new THREE.Group();
  private readonly devices: DeviceUnit[] = [];
  private coverImages: HTMLImageElement[] = [];

  constructor() {
    this.root.visible = false;

    // Studio lights exclusively for 3D titanium phones
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 6, 8);
    const rimLight = new THREE.DirectionalLight(0xd4e2ff, 1.6);
    rimLight.position.set(-5, -2, 4);
    this.root.add(ambient, keyLight, rimLight);

    const configs: Array<{
      variant: DeviceUnit['variant'];
      pos: THREE.Vector3;
      rot: THREE.Euler;
      scale: number;
    }> = [
      {
        variant: 'library',
        pos: new THREE.Vector3(-2.35, -0.15, -0.7),
        rot: new THREE.Euler(0.08, 0.34, 0.08),
        scale: 0.9,
      },
      {
        variant: 'editor',
        pos: new THREE.Vector3(0, 0.05, 0.35),
        rot: new THREE.Euler(0.02, -0.06, -0.03),
        scale: 1.04,
      },
      {
        variant: 'preview',
        pos: new THREE.Vector3(2.35, -0.1, -0.65),
        rot: new THREE.Euler(-0.05, -0.36, -0.07),
        scale: 0.9,
      },
    ];

    configs.forEach((cfg) => {
      const unit = this.buildPhone(cfg.variant, cfg.pos, cfg.rot, cfg.scale);
      this.devices.push(unit);
      this.root.add(unit.group);
    });
  }

  private buildPhone(
    variant: DeviceUnit['variant'],
    basePos: THREE.Vector3,
    baseRot: THREE.Euler,
    scale: number,
  ): DeviceUnit {
    const group = new THREE.Group();
    group.position.copy(basePos);
    group.rotation.copy(baseRot);
    group.scale.setScalar(scale);

    const bodyW = 1.46;
    const bodyH = 2.98;
    const bodyDepth = 0.12;
    const cornerR = 0.22;

    // Outer titanium chassis
    const bodyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(bodyW, bodyH, cornerR), {
      depth: bodyDepth,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 4,
      curveSegments: 16,
    });
    bodyGeo.center();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1b1b1e,
      metalness: 0.78,
      roughness: 0.24,
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(bodyMesh);

    // Inner bezel glass plate
    const bezelGeo = new THREE.ShapeGeometry(createRoundedRectShape(bodyW - 0.06, bodyH - 0.06, cornerR - 0.02), 16);
    const bezelMat = new THREE.MeshBasicMaterial({ color: 0x050507 });
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.z = bodyDepth / 2 + 0.027;
    group.add(bezelMesh);

    // Screen canvas texture (512x1024)
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 512;
    screenCanvas.height = 1024;
    const screenCtx = screenCanvas.getContext('2d')!;
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = 4;

    // Screen plane with rounded UV corners baked via canvas
    const screenW = bodyW - 0.14;
    const screenH = bodyH - 0.14;
    const screenGeo = new THREE.PlaneGeometry(screenW, screenH);
    const screenMat = new THREE.MeshBasicMaterial({
      map: screenTex,
      transparent: true,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.z = bodyDepth / 2 + 0.029;
    group.add(screenMesh);

    const unit: DeviceUnit = {
      group,
      screenCanvas,
      screenCtx,
      screenTex,
      variant,
      basePos: basePos.clone(),
      baseRot: baseRot.clone(),
    };
    this.paintScreen(unit);
    return unit;
  }

  public setCoverImages(images: HTMLImageElement[]): void {
    this.coverImages = images;
    this.devices.forEach((d) => this.paintScreen(d));
  }

  private paintScreen(unit: DeviceUnit): void {
    const { screenCtx: ctx, screenCanvas: canvas, variant, screenTex } = unit;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Clip to rounded screen corners
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 56);
    ctx.clip();

    // Dark UI background
    ctx.fillStyle = '#0b0b0e';
    ctx.fillRect(0, 0, w, h);

    // Top status bar + Dynamic Island
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 22px "Inter Tight", sans-serif';
    ctx.fillText('21:05', 44, 52);

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 64, 24, 128, 34, 17);
    ctx.fill();

    // App top header
    ctx.fillStyle = '#f5f5f7';
    ctx.font = '600 24px "Inter Tight", sans-serif';
    ctx.fillText(
      variant === 'editor' ? 'Loop autoral' : variant === 'library' ? 'Biblioteca' : 'Exportar 4K',
      34,
      118,
    );

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(w - 134, 92, 100, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '500 18px "Inter Tight", sans-serif';
    ctx.fillText(variant === 'preview' ? 'MP4 60' : '60 FPS', w - 112, 117);

    if (variant === 'editor') {
      // Main stage card preview
      ctx.fillStyle = '#141418';
      ctx.beginPath();
      ctx.roundRect(28, 152, w - 56, 460, 26);
      ctx.fill();

      const mainImg = this.coverImages[0];
      const sideLeft = this.coverImages[1];
      const sideRight = this.coverImages[2];

      if (sideLeft?.complete && sideLeft.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.roundRect(42, 232, 130, 174, 14);
        ctx.clip();
        ctx.drawImage(sideLeft, 42, 232, 130, 174);
        ctx.restore();
      }
      if (sideRight?.complete && sideRight.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.roundRect(w - 172, 232, 130, 174, 14);
        ctx.clip();
        ctx.drawImage(sideRight, w - 172, 232, 130, 174);
        ctx.restore();
      }
      if (mainImg?.complete && mainImg.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(w / 2 - 112, 198, 224, 298, 18);
        ctx.clip();
        ctx.drawImage(mainImg, w / 2 - 112, 198, 224, 298);
        ctx.restore();
      } else {
        ctx.fillStyle = '#26262e';
        ctx.beginPath();
        ctx.roundRect(w / 2 - 112, 198, 224, 298, 18);
        ctx.fill();
      }

      // Timeline tracks
      ctx.fillStyle = '#18181d';
      ctx.beginPath();
      ctx.roundRect(28, 638, w - 56, 224, 22);
      ctx.fill();

      ctx.fillStyle = '#98989d';
      ctx.font = '500 18px "Inter Tight", sans-serif';
      ctx.fillText('00:00', 48, 678);
      ctx.fillText('00:06', w / 2 - 22, 678);
      ctx.fillText('00:12', w - 96, 678);

      // Colored clip pills
      const clips = [
        { x: 48, width: 170, color: '#2b2b34', label: 'Anel 07' },
        { x: 226, width: 148, color: '#383844', label: 'Prism' },
        { x: 382, width: 82, color: '#2b2b34', label: 'Whip' },
      ];
      clips.forEach((c) => {
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.roundRect(c.x, 706, c.width, 54, 14);
        ctx.fill();
        ctx.fillStyle = '#f5f5f7';
        ctx.font = '500 18px "Inter Tight", sans-serif';
        ctx.fillText(c.label, c.x + 16, 740);
      });

      // Playhead line
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 12, 688);
      ctx.lineTo(w / 2 - 12, 840);
      ctx.stroke();

      // Export CTA bar
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(28, 888, w - 56, 76, 38);
      ctx.fill();
      ctx.fillStyle = '#1d1d1f';
      ctx.font = '600 24px "Inter Tight", sans-serif';
      ctx.fillText('Exportar sequência →', 132, 935);
    } else if (variant === 'library') {
      // 2x3 cover grid inside phone
      const cols = 2;
      const cardW = 212;
      const cardH = 266;
      const gap = 24;
      for (let i = 0; i < 6; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = 32 + col * (cardW + gap);
        const cy = 152 + row * (cardH + gap);
        const img = this.coverImages[(i + 2) % 9];
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(cx, cy, cardW, cardH, 18);
        ctx.clip();
        if (img?.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, cx, cy, cardW, cardH);
        } else {
          ctx.fillStyle = '#1f1f26';
          ctx.fillRect(cx, cy, cardW, cardH);
        }
        ctx.restore();
      }
    } else {
      // Preview & Aspect ratios
      ctx.fillStyle = '#141418';
      ctx.beginPath();
      ctx.roundRect(32, 156, w - 64, 520, 26);
      ctx.fill();

      const img = this.coverImages[6] || this.coverImages[3];
      if (img?.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(68, 192, w - 136, 448, 18);
        ctx.clip();
        ctx.drawImage(img, 68, 192, w - 136, 448);
        ctx.restore();
      }

      // Ratio pills
      const ratios = ['9:16', '3:4', '1:1', '16:9'];
      ratios.forEach((r, idx) => {
        const rx = 32 + idx * 114;
        ctx.fillStyle = idx === 0 ? '#ffffff' : '#1f1f24';
        ctx.beginPath();
        ctx.roundRect(rx, 708, 102, 52, 26);
        ctx.fill();
        ctx.fillStyle = idx === 0 ? '#1d1d1f' : '#98989d';
        ctx.font = '600 20px "Inter Tight", sans-serif';
        ctx.fillText(r, rx + 29, 741);
      });

      // Cloud sync badge
      ctx.fillStyle = '#1c1c21';
      ctx.beginPath();
      ctx.roundRect(32, 790, w - 64, 150, 24);
      ctx.fill();
      ctx.fillStyle = '#f5f5f7';
      ctx.font = '600 22px "Inter Tight", sans-serif';
      ctx.fillText('Sincronizado na nuvem', 60, 846);
      ctx.fillStyle = '#98989d';
      ctx.font = '500 18px "Inter Tight", sans-serif';
      ctx.fillText('9 capas autorais · 4K 60 FPS pronto', 60, 886);
    }

    // Home indicator bar
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 74, h - 24, 148, 6, 3);
    ctx.fill();

    ctx.restore();
    screenTex.needsUpdate = true;
  }

  public update(visibility: number, localProgress: number, time: number, pointerX: number, pointerY: number): void {
    this.root.visible = visibility > 0.01;
    if (!this.root.visible) return;

    const easeScale = 0.82 + 0.18 * visibility;
    this.root.scale.setScalar(easeScale);
    this.root.position.y = (1 - visibility) * -0.9;

    // Spin-in phase (0..0.52): center hero phone spins -520deg -> 0deg (easeOutCubic)
    const spinT = Math.min(1, Math.max(0, localProgress / 0.52));
    const easeOut = 1 - Math.pow(1 - spinT, 3);
    const heroSpinY = (-520 * (Math.PI / 180)) * (1 - easeOut);

    // Alive hover physics after 0.52 (5s bob + +-8deg Y / +-5deg X mouse tilt)
    const aliveWeight = Math.min(1, Math.max(0, (localProgress - 0.5) / 0.12));
    const exitWeight = Math.min(1, Math.max(0, (localProgress - 0.86) / 0.14));

    this.devices.forEach((d, idx) => {
      const isCenter = idx === 1;
      const sideSign = idx === 0 ? -1 : idx === 2 ? 1 : 0;
      const phase = (time * (Math.PI * 2)) / 5.0 + idx * 1.4;

      if (isCenter) {
        const zoomZ = 0.35 + (1 - easeOut) * 1.6;
        d.group.position.x = pointerX * 0.08 * aliveWeight;
        d.group.position.y = d.basePos.y + Math.sin(phase) * 0.06 * aliveWeight;
        d.group.position.z = zoomZ;

        d.group.rotation.x =
          d.baseRot.x + (-pointerY * (5 * Math.PI / 180) + Math.cos(phase * 0.7) * 0.015) * aliveWeight;
        d.group.rotation.y =
          d.baseRot.y +
          heroSpinY +
          pointerX * (8 * Math.PI / 180) * aliveWeight +
          exitWeight * (Math.PI * 0.5);
        d.group.rotation.z =
          d.baseRot.z + Math.sin(phase) * (0.8 * (Math.PI / 180)) * aliveWeight;
      } else {
        // Flanking phones fan outward (+-1.28 -> +-3.1) and rotate (120deg/300deg -> settled)
        const fan = 1.3 + easeOut * 1.6 + exitWeight * 1.4;
        d.group.position.x = sideSign * fan + pointerX * 0.12 * aliveWeight;
        d.group.position.y = d.basePos.y + Math.sin(phase) * 0.07;
        d.group.position.z = d.basePos.z - exitWeight * 1.2;

        const sideSpin = (idx === 0 ? 120 : 300) * (Math.PI / 180) * (1 - easeOut);
        d.group.rotation.x = d.baseRot.x + pointerY * 0.06 * aliveWeight;
        d.group.rotation.y = d.baseRot.y + sideSpin + pointerX * 0.09 * aliveWeight;
        d.group.rotation.z = d.baseRot.z + Math.sin(phase * 0.6) * 0.02;
      }
    });
  }
}
