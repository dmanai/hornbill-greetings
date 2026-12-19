import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { XmasMode, XmasPoint3D, XmasWishDocument } from '../../types/xmas';

export interface CameraPresetCommand {
  view: 'front' | 'back' | 'top';
  nonce: number;
}

export interface ValidSpotPayload {
  yNorm: number;
  angle: number;
  pos3D: XmasPoint3D;
}

interface Christmas3DStageProps {
  mode: XmasMode;
  wishes: XmasWishDocument[];
  photoDataUrl?: string;
  cameraPreset: CameraPresetCommand | null;
  placingMode: boolean;
  isTreeUnlocked: boolean;
  fireworkBurstNonce: number;
  onValidSpotPick: (spot: ValidSpotPayload) => void;
  onInvalidSpot: () => void;
  onSelectWish: (wish: XmasWishDocument) => void;
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,235,175,0.85)');
    grad.addColorStop(0.6, 'rgba(255,190,80,0.25)');
    grad.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMarbleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAE4DA';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle marble veining
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(180,145,90,0.20)' : 'rgba(130,124,116,0.16)';
      ctx.lineWidth = 1 + (i % 3);
      let x = (i * 53) % 512;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < 512) {
        y += 24;
        x += Math.sin(y * 0.03 + i) * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3B3028';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const r = 4 + (i % 10);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,75,60,0.35)' : 'rgba(28,22,18,0.35)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMerryChristmasBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 1024, 256);

    // Soft golden halo behind text
    const bgGrad = ctx.createRadialGradient(512, 128, 30, 512, 128, 460);
    bgGrad.addColorStop(0, 'rgba(255, 215, 110, 0.30)');
    bgGrad.addColorStop(0.6, 'rgba(212, 175, 55, 0.10)');
    bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 256);

    const textGrad = ctx.createLinearGradient(160, 60, 860, 190);
    textGrad.addColorStop(0, '#FFF3B0');
    textGrad.addColorStop(0.35, '#FFD166');
    textGrad.addColorStop(0.65, '#FFF8D6');
    textGrad.addColorStop(1, '#D4AF37');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 200, 60, 0.85)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = textGrad;
    ctx.font = '700 72px Georgia, "Times New Roman", serif';
    ctx.fillText('MERRY CHRISTMAS', 512, 124);

    ctx.shadowBlur = 10;
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FDE68A';
    ctx.fillText('✦  PEACE • JOY • BLESSINGS  ✦', 512, 192);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadTreeSilhouetteTexture(url: string): Promise<THREE.CanvasTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth || 720;
      const h = img.naturalHeight || 1280;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('2D context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      // Sample top-left & top-right corners to determine background color
      const bgR = (data[0] + data[(w - 1) * 4]) * 0.5;
      const bgG = (data[1] + data[(w - 1) * 4 + 1]) * 0.5;
      const bgB = (data[2] + data[(w - 1) * 4 + 2]) * 0.5;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;

        // Extract only tree silhouette; zero out dark uniform background
        if (dist < 24 && lum < 36) {
          data[i + 3] = 0;
        } else if (dist < 52 && lum < 55) {
          const t = (dist - 24) / (52 - 24);
          data[i + 3] = Math.round(Math.max(0, Math.min(1, t)) * 255);
        } else {
          data[i + 3] = 255;
        }
      }

      ctx.putImageData(imageData, 0, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      resolve(tex);
    };
    img.onerror = () => reject(new Error('Failed to load royal-tree.jpg'));
    img.src = url;
  });
}

function createGiftBox(
  w: number,
  h: number,
  d: number,
  boxColor: number,
  ribbonColor: number
): THREE.Group {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness: 0.45,
    metalness: 0.15,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.25,
    metalness: 0.75,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  group.add(box);

  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.015, h + 0.012, w * 0.18), ribbonMat);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(d * 0.18, h + 0.012, d + 0.015), ribbonMat);
  group.add(r1, r2);

  const bow = new THREE.Mesh(new THREE.TorusGeometry(w * 0.14, 0.02, 8, 16), ribbonMat);
  bow.position.y = h * 0.5 + 0.025;
  bow.rotation.x = Math.PI * 0.35;
  group.add(bow);

  return group;
}

function createStarMesh(radius: number, color: number, emissive: number): THREE.Mesh {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.44;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: radius * 0.24,
    bevelEnabled: true,
    bevelThickness: radius * 0.06,
    bevelSize: radius * 0.05,
    bevelSegments: 2,
  });
  geo.center();

  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.8,
  });
  return new THREE.Mesh(geo, mat);
}

function createWishCharmGroup(
  wish: XmasWishDocument,
  glowTex: THREE.CanvasTexture,
  isTreeUnlocked: boolean,
  mode: XmasMode
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(wish.pos3D.x, wish.pos3D.y, wish.pos3D.z);

  // Push slightly outward from center on tree so charm sits clearly on surface
  if (mode === 'tree') {
    const radial = new THREE.Vector2(wish.pos3D.x, wish.pos3D.z);
    if (radial.lengthSq() > 0.0001) {
      radial.normalize().multiplyScalar(0.08);
      group.position.x += radial.x;
      group.position.z += radial.y;
    }
  } else if (mode === 'nativity') {
    group.position.z += 0.07;
  }

  let mesh: THREE.Object3D;
  if (wish.charmId === 'gift-red') {
    mesh = createGiftBox(0.16, 0.14, 0.16, 0xb91c1c, 0xfbbf24);
  } else if (wish.charmId === 'gift-gold') {
    mesh = createGiftBox(0.16, 0.14, 0.16, 0xd97706, 0xfef3c7);
  } else if (wish.charmId === 'candle') {
    const candleGroup = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.04, 0.15, 12),
      new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.4 })
    );
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.055, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.4,
      })
    );
    flame.position.y = 0.1;
    candleGroup.add(body, flame);
    mesh = candleGroup;
  } else if (wish.charmId === 'dove') {
    const doveGroup = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.55,
      })
    );
    const wingGeo = new THREE.BoxGeometry(0.18, 0.015, 0.06);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.5,
    });
    const wings = new THREE.Mesh(wingGeo, wingMat);
    wings.position.y = 0.02;
    doveGroup.add(body, wings);
    mesh = doveGroup;
  } else if (wish.charmId === 'ornament') {
    mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0x991b1b,
        emissiveIntensity: 0.45,
        metalness: 0.75,
        roughness: 0.2,
      })
    );
  } else {
    mesh = createStarMesh(0.11, 0xfde047, 0xf59e0b);
  }

  mesh.userData.wish = wish;
  mesh.traverse((child) => {
    child.userData.wish = wish;
  });
  group.add(mesh);

  const spriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: mode === 'tree' && !isTreeUnlocked ? 0xfbbf24 : 0xfff3b0,
    transparent: true,
    opacity: mode === 'tree' && !isTreeUnlocked ? 0.55 : 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(spriteMat);
  halo.scale.set(0.36, 0.36, 1);
  halo.userData.wish = wish;
  group.add(halo);

  return group;
}

export function Christmas3DStage({
  mode,
  wishes,
  photoDataUrl,
  cameraPreset,
  placingMode,
  isTreeUnlocked,
  fireworkBurstNonce,
  onValidSpotPick,
  onInvalidSpot,
  onSelectWish,
}: Christmas3DStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const placingModeRef = useRef(placingMode);
  placingModeRef.current = placingMode;
  const onValidSpotPickRef = useRef(onValidSpotPick);
  onValidSpotPickRef.current = onValidSpotPick;
  const onInvalidSpotRef = useRef(onInvalidSpot);
  onInvalidSpotRef.current = onInvalidSpot;
  const onSelectWishRef = useRef(onSelectWish);
  onSelectWishRef.current = onSelectWish;

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const charmsGroupRef = useRef<THREE.Group | null>(null);
  const charmHitTargetsRef = useRef<THREE.Object3D[]>([]);
  const glowTexRef = useRef<THREE.CanvasTexture | null>(null);
  const spawnBurstRef = useRef<((count?: number) => void) | null>(null);

  // Sync camera preset buttons (Front, Back, Bird's-Eye Top)
  useEffect(() => {
    if (!cameraPreset || !cameraRef.current || !controlsRef.current) return;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const isTree = mode === 'tree';
    const targetY = isTree ? 0.22 : 0.05;
    const dist = isTree ? 6.2 : 5.2;
    const camY = isTree ? 0.5 : 0.35;
    ctrl.target.set(0, targetY, 0);

    if (cameraPreset.view === 'front') {
      cam.position.set(0, camY, dist);
    } else if (cameraPreset.view === 'back') {
      cam.position.set(0, camY, -dist);
    } else {
      cam.position.set(0, isTree ? 6.0 : 5.4, 0.65);
    }
    ctrl.update();
  }, [cameraPreset, mode]);

  // Trigger extra celebratory fireworks when a new live wish arrives
  useEffect(() => {
    if (fireworkBurstNonce > 0 && spawnBurstRef.current) {
      spawnBurstRef.current(3);
    }
  }, [fireworkBurstNonce]);

  // Rebuild 3D wish charms whenever wishes or unlock state changes
  useEffect(() => {
    const charmsGroup = charmsGroupRef.current;
    const glowTex = glowTexRef.current;
    if (!charmsGroup || !glowTex) return;

    while (charmsGroup.children.length > 0) {
      const child = charmsGroup.children[0];
      charmsGroup.remove(child);
    }
    charmHitTargetsRef.current = [];

    if (mode === 'photoFirework') return;

    for (const wish of wishes) {
      const charm = createWishCharmGroup(wish, glowTex, isTreeUnlocked, mode);
      charmsGroup.add(charm);
      charmHitTargetsRef.current.push(charm);
    }
  }, [wishes, isTreeUnlocked, mode]);

  // Main Three.js scene lifecycle per mode / photoDataUrl
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 533);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mode === 'nativity' ? 0x070918 : 0x050814);

    const isTree = mode === 'tree';
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    camera.position.set(0, isTree ? 0.5 : 0.35, isTree ? 6.2 : 5.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 8.5;
    controls.minPolarAngle = 0.08;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, isTree ? 0.22 : 0.05, 0);
    controls.update();
    controlsRef.current = controls;

    const glowTex = createGlowSpriteTexture();
    glowTexRef.current = glowTex;

    const disposableTextures: THREE.Texture[] = [glowTex];
    const treeHitMeshes: THREE.Object3D[] = [];
    const nativityHitMeshes: THREE.Object3D[] = [];

    // Starfield background
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 11 + Math.random() * 12;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.65;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) - 1;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff8dc,
      size: 0.08,
      transparent: true,
      opacity: 0.85,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // Lighting
    const ambient = new THREE.AmbientLight(0xfff4e0, mode === 'nativity' ? 0.65 : 0.9);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.35);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-4, 3, -4);
    scene.add(rimLight);

    // Charms container
    const charmsGroup = new THREE.Group();
    scene.add(charmsGroup);
    charmsGroupRef.current = charmsGroup;

    // Animated references
    const oilLamps: Array<{ light: THREE.PointLight; base: number; phase: number }> = [];
    let floatingCardGroup: THREE.Group | null = null;
    let bethlehemStar: THREE.Mesh | null = null;

    // Fireworks system for photoFirework mode
    interface Particle {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      life: number;
      maxLife: number;
      r: number;
      g: number;
      b: number;
    }
    const particles: Particle[] = [];
    const maxParticles = 480;
    const fwPositions = new Float32Array(maxParticles * 3);
    const fwColors = new Float32Array(maxParticles * 3);
    const fwGeo = new THREE.BufferGeometry();
    fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPositions, 3));
    fwGeo.setAttribute('color', new THREE.BufferAttribute(fwColors, 3));
    const fwMat = new THREE.PointsMaterial({
      size: 0.14,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fwPoints = new THREE.Points(fwGeo, fwMat);

    const spawnFireworkBurst = (burstCount = 1) => {
      const palette = [
        [1.0, 0.84, 0.25], // Gold
        [1.0, 0.3, 0.35], // Crimson
        [0.25, 0.95, 0.55], // Emerald
        [0.45, 0.85, 1.0], // Ice blue
        [1.0, 0.65, 0.9], // Rose
      ];
      for (let b = 0; b < burstCount; b++) {
        const cx = (Math.random() - 0.5) * 3.2;
        const cy = 0.25 + Math.random() * 1.9;
        const cz = -0.6 - Math.random() * 1.4;
        const col = palette[Math.floor(Math.random() * palette.length)];
        const count = 48;
        for (let i = 0; i < count; i++) {
          if (particles.length >= maxParticles) particles.shift();
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const speed = 0.8 + Math.random() * 1.6;
          particles.push({
            x: cx,
            y: cy,
            z: cz,
            vx: Math.sin(phi) * Math.cos(theta) * speed,
            vy: Math.cos(phi) * speed + 0.35,
            vz: Math.sin(phi) * Math.sin(theta) * speed,
            life: 0,
            maxLife: 1.1 + Math.random() * 0.6,
            r: col[0],
            g: col[1],
            b: col[2],
          });
        }
      }
    };
    spawnBurstRef.current = spawnFireworkBurst;

    // Build mode-specific 3D scene
    if (mode === 'tree') {
      // 360° Marble Floor
      const marbleTex = createMarbleTexture();
      disposableTextures.push(marbleTex);
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(3.4, 64),
        new THREE.MeshStandardMaterial({
          map: marbleTex,
          roughness: 0.26,
          metalness: 0.12,
        })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -1.6;
      scene.add(floor);

      // Gift boxes around the tree base (not in treeHitMeshes)
      const giftSpecs = [
        { x: 1.15, z: 0.55, w: 0.36, h: 0.28, d: 0.34, c: 0xb91c1c, r: 0xfbbf24, rot: 0.4 },
        { x: -1.1, z: 0.65, w: 0.32, h: 0.24, d: 0.32, c: 0x15803d, r: 0xfde047, rot: -0.3 },
        { x: 0.35, z: 1.28, w: 0.34, h: 0.22, d: 0.28, c: 0xd97706, r: 0xfef3c7, rot: 0.15 },
        { x: -0.45, z: -1.2, w: 0.38, h: 0.3, d: 0.34, c: 0x991b1b, r: 0xf59e0b, rot: 0.7 },
        { x: 1.05, z: -0.85, w: 0.28, h: 0.22, d: 0.28, c: 0x1d4ed8, r: 0xe2e8f0, rot: -0.5 },
        { x: -1.25, z: -0.4, w: 0.3, h: 0.26, d: 0.3, c: 0x0f766e, r: 0xfde68a, rot: 0.25 },
      ];
      for (const g of giftSpecs) {
        const box = createGiftBox(g.w, g.h, g.d, g.c, g.r);
        box.position.set(g.x, -1.6 + g.h / 2, g.z);
        box.rotation.y = g.rot;
        scene.add(box);
      }

      // Inner solid evergreen core cone (also part of treeHitMeshes)
      const coreCone = new THREE.Mesh(
        new THREE.ConeGeometry(1.16, 3.35, 40),
        new THREE.MeshStandardMaterial({
          color: 0x0b2e1a,
          roughness: 0.85,
          metalness: 0.05,
        })
      );
      coreCone.position.y = 0.12;
      scene.add(coreCone);
      treeHitMeshes.push(coreCone);

      // Star topper
      const topper = createStarMesh(0.22, 0xfde047, 0xf59e0b);
      topper.position.y = 1.96;
      scene.add(topper);

      const treeLight = new THREE.PointLight(0xffd27d, 1.6, 6);
      treeLight.position.set(0, 0.5, 1.4);
      scene.add(treeLight);

      // Wrap /xmas/royal-tree.jpg 360° around multi-layered conical tiers
      loadTreeSilhouetteTexture('/xmas/royal-tree.jpg')
        .then((treeTex) => {
          if (disposed) {
            treeTex.dispose();
            return;
          }
          disposableTextures.push(treeTex);

          const tiers = [
            { topR: 0.82, botR: 1.28, h: 1.05, y: -0.95, vStart: 0.12, vEnd: 0.42 },
            { topR: 0.58, botR: 1.02, h: 0.98, y: -0.15, vStart: 0.34, vEnd: 0.62 },
            { topR: 0.32, botR: 0.74, h: 0.92, y: 0.58, vStart: 0.54, vEnd: 0.80 },
            { topR: 0.04, botR: 0.44, h: 0.85, y: 1.30, vStart: 0.74, vEnd: 0.96 },
          ];

          for (const t of tiers) {
            const geo = new THREE.CylinderGeometry(t.topR, t.botR, t.h, 48, 1, true);
            const uvAttr = geo.attributes.uv;
            for (let i = 0; i < uvAttr.count; i++) {
              const u = uvAttr.getX(i);
              const v = uvAttr.getY(i);
              uvAttr.setXY(i, u * 2, t.vStart + v * (t.vEnd - t.vStart));
            }
            uvAttr.needsUpdate = true;

            const mat = new THREE.MeshStandardMaterial({
              map: treeTex,
              transparent: true,
              alphaTest: 0.14,
              side: THREE.DoubleSide,
              roughness: 0.65,
            });
            const tierMesh = new THREE.Mesh(geo, mat);
            tierMesh.position.y = t.y;
            scene.add(tierMesh);
            treeHitMeshes.push(tierMesh);
          }
        })
        .catch(() => {
          // Fallback: coreCone remains visible
        });
    } else if (mode === 'nativity') {
      const stoneTex = createStoneTexture();
      disposableTextures.push(stoneTex);

      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(3.5, 48),
        new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -1.6;
      scene.add(floor);

      // Curved 3D Bethlehem cave diorama backdrop
      const caveGeo = new THREE.CylinderGeometry(
        3.15,
        3.15,
        3.8,
        48,
        1,
        true,
        Math.PI * 0.62,
        Math.PI * 0.76
      );
      // Flip UVs horizontally so inner surface reads left-to-right
      const uv = caveGeo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setX(i, 1 - uv.getX(i));
      }
      uv.needsUpdate = true;

      const caveMat = new THREE.MeshStandardMaterial({
        color: 0x3a2d24,
        side: THREE.DoubleSide,
        roughness: 0.88,
      });
      const caveMesh = new THREE.Mesh(caveGeo, caveMat);
      caveMesh.position.set(0, 0.28, 0.4);
      scene.add(caveMesh);
      nativityHitMeshes.push(caveMesh);

      const loader = new THREE.TextureLoader();
      loader.load('/xmas/birth-of-jesus.jpg', (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        disposableTextures.push(tex);
        caveMat.map = tex;
        caveMat.color.setHex(0xffffff);
        caveMat.needsUpdate = true;
      });

      // 3D Foreground Stone Manger
      const mangerGroup = new THREE.Group();
      mangerGroup.position.set(0, -1.25, 0.55);
      const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.68), stoneMat);
      base.position.y = -0.18;
      const hay = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.16, 0.52),
        new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.95 })
      );
      hay.position.y = 0.04;
      const cribRim = new THREE.Mesh(
        new THREE.BoxGeometry(1.06, 0.14, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 })
      );
      cribRim.position.y = -0.02;
      mangerGroup.add(base, cribRim, hay);
      scene.add(mangerGroup);
      nativityHitMeshes.push(base, hay, cribRim);

      // Flickering warm oil-lamp PointLights
      const lamp1 = new THREE.PointLight(0xffa94d, 2.2, 5.5);
      lamp1.position.set(-0.95, -0.75, 0.85);
      const lamp2 = new THREE.PointLight(0xffbe6b, 1.9, 5.0);
      lamp2.position.set(0.95, -0.85, 0.75);
      scene.add(lamp1, lamp2);
      oilLamps.push(
        { light: lamp1, base: 2.2, phase: 0.4 },
        { light: lamp2, base: 1.9, phase: 2.1 }
      );

      // Glowing Star of Bethlehem
      bethlehemStar = createStarMesh(0.24, 0xfff3b0, 0xffd166);
      bethlehemStar.position.set(0, 1.95, -1.55);
      scene.add(bethlehemStar);
      const starHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffe082,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      starHalo.scale.set(1.1, 1.1, 1);
      bethlehemStar.add(starHalo);
    } else {
      // photoFirework mode
      scene.add(fwPoints);
      spawnFireworkBurst(2);

      // Glowing golden "MERRY CHRISTMAS" sky banner
      const bannerTex = createMerryChristmasBannerTexture();
      disposableTextures.push(bannerTex);
      const bannerMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.85),
        new THREE.MeshBasicMaterial({
          map: bannerTex,
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      bannerMesh.position.set(0, 1.82, -0.55);
      scene.add(bannerMesh);

      // Floating 3D gold-framed card
      floatingCardGroup = new THREE.Group();
      floatingCardGroup.position.set(0, -0.05, 0.15);

      const goldFrame = new THREE.Mesh(
        new THREE.BoxGeometry(2.04, 2.64, 0.1),
        new THREE.MeshStandardMaterial({
          color: 0xd4af37,
          metalness: 0.85,
          roughness: 0.22,
          emissive: 0x422a04,
          emissiveIntensity: 0.25,
        })
      );
      floatingCardGroup.add(goldFrame);

      const photoMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.4,
        metalness: 0.05,
      });
      const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 2.42), photoMat);
      photoPlane.position.z = 0.054;
      floatingCardGroup.add(photoPlane);

      const backPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.82, 2.42),
        new THREE.MeshStandardMaterial({
          color: 0x7f1d1d,
          roughness: 0.5,
          metalness: 0.2,
        })
      );
      backPlane.position.z = -0.054;
      backPlane.rotation.y = Math.PI;
      floatingCardGroup.add(backPlane);

      if (photoDataUrl) {
        const loader = new THREE.TextureLoader();
        loader.load(photoDataUrl, (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          disposableTextures.push(tex);
          photoMat.map = tex;
          photoMat.color.setHex(0xffffff);
          photoMat.needsUpdate = true;
        });
      }

      scene.add(floatingCardGroup);
    }

    // Raycaster for tap-to-place and tap-to-read charms
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let downTime = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      const elapsed = performance.now() - downTime;
      if (dist > 8 || elapsed > 360) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      if (placingModeRef.current) {
        if (mode === 'tree') {
          const hits = raycaster.intersectObjects(treeHitMeshes, false);
          if (hits.length > 0) {
            const p = hits[0].point;
            const yNorm = Math.max(0.05, Math.min(0.95, (p.y + 1.55) / 3.45));
            const angle = Math.atan2(p.z, p.x);
            onValidSpotPickRef.current({
              yNorm,
              angle,
              pos3D: {
                x: Number(p.x.toFixed(3)),
                y: Number(p.y.toFixed(3)),
                z: Number(p.z.toFixed(3)),
              },
            });
          } else {
            onInvalidSpotRef.current();
          }
        } else if (mode === 'nativity') {
          const hits = raycaster.intersectObjects(nativityHitMeshes, false);
          if (hits.length > 0) {
            const p = hits[0].point;
            const yNorm = Math.max(0.05, Math.min(0.95, (p.y + 1.6) / 3.6));
            const angle = Math.atan2(p.z, p.x);
            onValidSpotPickRef.current({
              yNorm,
              angle,
              pos3D: {
                x: Number(p.x.toFixed(3)),
                y: Number(p.y.toFixed(3)),
                z: Number(p.z.toFixed(3)),
              },
            });
          } else {
            onInvalidSpotRef.current();
          }
        }
        return;
      }

      // Otherwise check if user tapped a wish charm
      if (charmHitTargetsRef.current.length > 0) {
        const charmHits = raycaster.intersectObjects(charmHitTargetsRef.current, true);
        if (charmHits.length > 0) {
          const hitWish = charmHits[0].object.userData?.wish as XmasWishDocument | undefined;
          if (hitWish) {
            onSelectWishRef.current(hitWish);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed || !entries.length) return;
      const { width: w, height: h } = entries[0].contentRect;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop
    let lastTime = performance.now();
    let nextAutoFirework = 0;

    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      controls.update();

      // Flicker oil lamps in nativity
      for (const lamp of oilLamps) {
        lamp.light.intensity =
          lamp.base +
          Math.sin(t * 7.5 + lamp.phase) * 0.24 +
          Math.cos(t * 13.2 + lamp.phase) * 0.14;
      }

      if (bethlehemStar) {
        bethlehemStar.rotation.z = Math.sin(t * 0.9) * 0.08;
      }

      if (floatingCardGroup) {
        floatingCardGroup.position.y = -0.05 + Math.sin(t * 1.2) * 0.06;
        floatingCardGroup.rotation.y = Math.sin(t * 0.65) * 0.1;
      }

      if (mode === 'photoFirework') {
        if (t > nextAutoFirework) {
          spawnFireworkBurst(1);
          nextAutoFirework = t + 1.15 + Math.random() * 0.7;
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          p.vy -= 1.25 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
        }
        for (let i = 0; i < maxParticles; i++) {
          if (i < particles.length) {
            const p = particles[i];
            const fade = Math.max(0, 1 - p.life / p.maxLife);
            fwPositions[i * 3] = p.x;
            fwPositions[i * 3 + 1] = p.y;
            fwPositions[i * 3 + 2] = p.z;
            fwColors[i * 3] = p.r * fade;
            fwColors[i * 3 + 1] = p.g * fade;
            fwColors[i * 3 + 2] = p.b * fade;
          } else {
            fwPositions[i * 3] = 9999;
            fwPositions[i * 3 + 1] = 9999;
            fwPositions[i * 3 + 2] = 9999;
          }
        }
        fwGeo.attributes.position.needsUpdate = true;
        fwGeo.attributes.color.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      for (const tex of disposableTextures) {
        tex.dispose();
      }
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [mode, photoDataUrl]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
    />
  );
}
