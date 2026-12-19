import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  OCCASION_MAP,
  createOccasionCanvas,
  getDefaultOccasionImageUrl,
} from '../../lib/occasions';
import type { OccasionId, XmasMode, XmasPoint3D, XmasWishDocument } from '../../types/xmas';

export interface CameraPresetCommand {
  view: 'front' | 'angle' | 'zoom' | 'back';
  nonce: number;
}

export interface ValidSpotPayload {
  yNorm: number;
  angle: number;
  pos3D: XmasPoint3D;
}

interface Christmas3DStageProps {
  mode: XmasMode;
  occasion: OccasionId;
  ownerName: string;
  wishes: XmasWishDocument[];
  photoDataUrl?: string;
  autoCutout: boolean;
  cameraPreset: CameraPresetCommand | null;
  placingMode: boolean;
  isMidnightUnlocked: boolean;
  isGiftUnwrapped: boolean;
  isInsideDome: boolean;
  celebrationNonce?: number;
  gyroOffset?: { x: number; y: number };
  onUnwrapGift?: () => void;
  onValidSpotPick: (spot: ValidSpotPayload) => void;
  onInvalidSpot: () => void;
  onSelectWish: (wish: XmasWishDocument) => void;
}

function getGiftBoxColor(occasion: OccasionId): number {
  switch (occasion) {
    case 'christmas':
      return 0x114232; // Royal emerald
    case 'new_year':
      return 0x171a3a; // Midnight indigo
    case 'birthday':
      return 0x5c1a33; // Festive burgundy
    case 'republic_day':
    case 'independence_day':
      return 0x143322;
    case 'nagaland_statehood_day':
      return 0x5e1616;
    case 'eid':
      return 0x0b3b30;
    case 'good_friday':
      return 0x261c24;
    case 'easter_sunday':
      return 0x2c2854;
    case 'fathers_day':
      return 0x15273d;
    case 'mothers_day':
      return 0x592136;
    case 'friendship_day':
      return 0x1a304d;
    case 'childrens_day':
      return 0x1c3252;
    default:
      return 0x5c1a24;
  }
}

function createSoftParticleTexture(innerRgba = 'rgba(255,255,255,1)'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, innerRgba);
    grad.addColorStop(0.32, innerRgba.replace(/[\d.]+\)$/, '0.75)'));
    grad.addColorStop(0.7, innerRgba.replace(/[\d.]+\)$/, '0.18)'));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDepthAndMaskTextures(
  sourceCanvas: HTMLCanvasElement,
  autoCutout: boolean
): {
  colorTex: THREE.CanvasTexture;
  depthTex: THREE.CanvasTexture;
  alphaTex: THREE.CanvasTexture | null;
} {
  const dw = 160;
  const dh = 280;

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = dw;
  sampleCanvas.height = dh;
  const sCtx = sampleCanvas.getContext('2d');

  const depthRawCanvas = document.createElement('canvas');
  depthRawCanvas.width = dw;
  depthRawCanvas.height = dh;
  const dCtx = depthRawCanvas.getContext('2d');

  const depthBlurCanvas = document.createElement('canvas');
  depthBlurCanvas.width = dw;
  depthBlurCanvas.height = dh;
  const dbCtx = depthBlurCanvas.getContext('2d');

  let alphaTex: THREE.CanvasTexture | null = null;

  if (sCtx && dCtx && dbCtx) {
    sCtx.drawImage(sourceCanvas, 0, 0, dw, dh);
    const imgData = sCtx.getImageData(0, 0, dw, dh);
    const data = imgData.data;

    const corners = [
      0,
      (dw - 1) * 4,
      (dh - 1) * dw * 4,
      ((dh - 1) * dw + (dw - 1)) * 4,
    ];
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    for (const idx of corners) {
      bgR += data[idx];
      bgG += data[idx + 1];
      bgB += data[idx + 2];
    }
    bgR *= 0.25;
    bgG *= 0.25;
    bgB *= 0.25;

    const depthOut = dCtx.createImageData(dw, dh);
    const dData = depthOut.data;

    const alphaCanvas = autoCutout ? document.createElement('canvas') : null;
    const aCtx = alphaCanvas ? alphaCanvas.getContext('2d') : null;
    if (alphaCanvas) {
      alphaCanvas.width = dw;
      alphaCanvas.height = dh;
    }
    const alphaOut = aCtx ? aCtx.createImageData(dw, dh) : null;
    const aData = alphaOut ? alphaOut.data : null;

    for (let y = 0; y < dh; y++) {
      const ny = (y / (dh - 1)) * 2 - 1;
      for (let x = 0; x < dw; x++) {
        const nx = (x / (dw - 1)) * 2 - 1;
        const i = (y * dw + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const radial = Math.max(0, 1 - Math.hypot(nx * 0.95, ny * 0.78));
        const distBg = Math.hypot(r - bgR, g - bgG, b - bgB);

        let maskVal = 255;
        if (autoCutout) {
          if (distBg < 26) {
            maskVal = 0;
          } else if (distBg < 68) {
            maskVal = Math.round(((distBg - 26) / (68 - 26)) * 255);
          }
        }

        if (aData) {
          aData[i] = maskVal;
          aData[i + 1] = maskVal;
          aData[i + 2] = maskVal;
          aData[i + 3] = 255;
        }

        const cutoutBoost = autoCutout ? maskVal / 255 : 1;
        const height = Math.max(0, Math.min(1, (lum * 0.52 + radial * 0.58) * cutoutBoost));
        const gray = Math.round(height * 255);
        dData[i] = gray;
        dData[i + 1] = gray;
        dData[i + 2] = gray;
        dData[i + 3] = 255;
      }
    }

    dCtx.putImageData(depthOut, 0, 0);
    dbCtx.filter = 'blur(5px)';
    dbCtx.drawImage(depthRawCanvas, 0, 0);
    dbCtx.filter = 'none';

    if (alphaCanvas && aCtx && alphaOut) {
      aCtx.putImageData(alphaOut, 0, 0);
      const aBlur = document.createElement('canvas');
      aBlur.width = dw;
      aBlur.height = dh;
      const abCtx = aBlur.getContext('2d');
      if (abCtx) {
        abCtx.filter = 'blur(1.5px)';
        abCtx.drawImage(alphaCanvas, 0, 0);
        abCtx.filter = 'none';
        alphaTex = new THREE.CanvasTexture(aBlur);
      } else {
        alphaTex = new THREE.CanvasTexture(alphaCanvas);
      }
    }
  }

  const colorTex = new THREE.CanvasTexture(sourceCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.needsUpdate = true;

  const depthTex = new THREE.CanvasTexture(depthBlurCanvas);
  depthTex.needsUpdate = true;

  return { colorTex, depthTex, alphaTex };
}

function drawCoverImageToCanvas(
  img: HTMLImageElement,
  targetW = 540,
  targetH = 960
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const imgW = img.naturalWidth || img.width || targetW;
  const imgH = img.naturalHeight || img.height || targetH;
  const srcAspect = imgW / imgH;
  const dstAspect = targetW / targetH;

  let sx = 0;
  let sy = 0;
  let sw = imgW;
  let sh = imgH;

  if (srcAspect > dstAspect) {
    sw = imgH * dstAspect;
    sx = (imgW - sw) * 0.5;
  } else {
    sh = imgW / dstAspect;
    sy = (imgH - sh) * 0.5;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
  return canvas;
}

function createLuxuryBackFaceTexture(occasionLabel: string, ownerName: string): THREE.CanvasTexture {
  const w = 540;
  const h = 960;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#1B1510');
    grad.addColorStop(0.5, '#120E0B');
    grad.addColorStop(1, '#231A12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 42, w - 64, h - 84);
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(46, 56, w - 92, h - 112);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#D4AF37';
    ctx.font = '700 26px Georgia, "Times New Roman", serif';
    ctx.fillText('✦', w * 0.5, h * 0.34);

    ctx.fillStyle = '#FEF3C7';
    ctx.font = '700 34px Georgia, "Times New Roman", serif';
    ctx.fillText(occasionLabel, w * 0.5, h * 0.43);

    ctx.fillStyle = '#D4AF37';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Created by', w * 0.5, h * 0.51);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(ownerName.trim() || 'Friend', w * 0.5, h * 0.56);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.62);
    ctx.lineTo(w * 0.7, h * 0.62);
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HORNBILL AI STUDIO', w * 0.5, h * 0.69);

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('4D Interactive Keepsake', w * 0.5, h * 0.73);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarMesh(radius: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.43;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: radius * 0.28,
    bevelEnabled: true,
    bevelThickness: radius * 0.08,
    bevelSize: radius * 0.06,
    bevelSegments: 2,
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

/**
 * Builds a gentle inward-curving concave 9:16 dome geometry so the viewer
 * steps inside the scene with clamped look-around and zero harsh edge tearing.
 */
function createConcaveDomeGeometry(width: number, height: number, segX = 48, segY = 80): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = y / (height * 0.5);
    // Curve edges forward toward the viewer (concave bowl)
    const curveZ = (nx * nx * 0.58) + (ny * ny * 0.22);
    pos.setZ(i, curveZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

export function Christmas3DStage({
  mode,
  occasion,
  ownerName,
  wishes,
  photoDataUrl,
  autoCutout,
  cameraPreset,
  placingMode,
  isMidnightUnlocked,
  isGiftUnwrapped,
  isInsideDome,
  celebrationNonce = 0,
  gyroOffset,
  onUnwrapGift,
  onValidSpotPick,
  onInvalidSpot,
  onSelectWish,
}: Christmas3DStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const placingModeRef = useRef(placingMode);
  placingModeRef.current = placingMode;
  const onUnwrapGiftRef = useRef(onUnwrapGift);
  onUnwrapGiftRef.current = onUnwrapGift;
  const onValidSpotPickRef = useRef(onValidSpotPick);
  onValidSpotPickRef.current = onValidSpotPick;
  const onInvalidSpotRef = useRef(onInvalidSpot);
  onInvalidSpotRef.current = onInvalidSpot;
  const onSelectWishRef = useRef(onSelectWish);
  onSelectWishRef.current = onSelectWish;
  const isMidnightRef = useRef(isMidnightUnlocked);
  isMidnightRef.current = isMidnightUnlocked;
  const isUnwrappedRef = useRef(isGiftUnwrapped);
  isUnwrappedRef.current = isGiftUnwrapped;
  const isDomeRef = useRef(isInsideDome);
  isDomeRef.current = isInsideDome;
  const gyroRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  gyroRef.current = gyroOffset ?? { x: 0, y: 0 };

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const spawnBurstRef = useRef<((count?: number) => void) | null>(null);
  const charmsGroupRef = useRef<THREE.Group | null>(null);
  const glowTexRef = useRef<THREE.CanvasTexture | null>(null);
  const charmTargetsRef = useRef<THREE.Object3D[]>([]);
  const unwrapAnimRef = useRef(isGiftUnwrapped ? 1 : 0);

  // Trigger particle burst when gift opens
  useEffect(() => {
    if (isGiftUnwrapped && mode === 'tree' && spawnBurstRef.current) {
      spawnBurstRef.current(3);
    }
  }, [isGiftUnwrapped, mode]);

  // Respond to 4 camera preset buttons: Front, 3D Angle, Zoom In, Back Card
  useEffect(() => {
    if (!cameraPreset || !cameraRef.current || !controlsRef.current || isInsideDome) return;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    ctrl.target.set(0, 0, 0);

    if (cameraPreset.view === 'front') {
      cam.position.set(0, 0.08, 5.4);
    } else if (cameraPreset.view === 'angle') {
      cam.position.set(2.35, 0.55, 4.35);
    } else if (cameraPreset.view === 'zoom') {
      cam.position.set(0, 0.15, 3.2);
    } else {
      cam.position.set(0, 0.08, -5.4);
    }
    ctrl.update();
  }, [cameraPreset, isInsideDome]);

  // Trigger celebratory golden bursts when reaction / greeting / midnight triggers
  useEffect(() => {
    if (celebrationNonce > 0 && spawnBurstRef.current) {
      spawnBurstRef.current(2);
    }
  }, [celebrationNonce]);

  useEffect(() => {
    if (isMidnightUnlocked && spawnBurstRef.current) {
      spawnBurstRef.current(3);
    }
  }, [isMidnightUnlocked]);

  // Render subtle glowing 3D wish pin markers on the card face
  useEffect(() => {
    const group = charmsGroupRef.current;
    const glowTex = glowTexRef.current;
    if (!group || !glowTex) return;

    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    charmTargetsRef.current = [];

    const pinned = wishes.filter(
      (w) => Math.abs(w.pos3D.x) > 0.001 || Math.abs(w.pos3D.y) > 0.001
    );
    for (const wish of pinned.slice(-18)) {
      const spriteMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: mode === 'nativity' ? 0xfef3c7 : 0xfbbf24,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pin = new THREE.Sprite(spriteMat);
      pin.position.set(wish.pos3D.x, wish.pos3D.y, 0.38);
      pin.scale.set(0.22, 0.22, 1);
      pin.userData.wish = wish;
      group.add(pin);
      charmTargetsRef.current.push(pin);
    }
  }, [wishes, mode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 533);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(isInsideDome ? 52 : 42, width / height, 0.1, 60);
    camera.position.set(0, isInsideDome ? 0 : 0.08, isInsideDome ? 1.85 : 5.4);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    // Mobile performance guard: cap pixel ratio at 1.5
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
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
    controls.enabled = !isInsideDome;
    controls.target.set(0, 0, 0);
    controls.update();
    controlsRef.current = controls;

    const disposableTextures: THREE.Texture[] = [];

    const goldGlowTex = createSoftParticleTexture('rgba(255, 224, 130, 1)');
    const snowTex = createSoftParticleTexture('rgba(255, 252, 244, 0.95)');
    const emberTex = createSoftParticleTexture('rgba(255, 165, 65, 1)');
    disposableTextures.push(goldGlowTex, snowTex, emberTex);
    glowTexRef.current = goldGlowTex;

    // Warm 3-Point Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xfff8ee, 0.55);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.0);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xd97706, 3.0, 18);
    rimLight.position.set(-4, 2.5, -3);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xfde68a, 1.0, 14);
    fillLight.position.set(3, -3, 3);
    scene.add(fillLight);

    const occasionCfg = OCCASION_MAP[occasion] || OCCASION_MAP.christmas;

    // Brushed-Brass PBR Materials
    const brassMaterial = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.22,
    });
    const ribbonMaterial = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.22,
      transparent: true,
      opacity: 1,
    });
    const starMaterial = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      emissive: 0xd97706,
      emissiveIntensity: 0.48,
      metalness: 0.92,
      roughness: 0.22,
    });

    // Main 4D Card Group
    const cardGroup = new THREE.Group();
    scene.add(cardGroup);

    const planeW = 2.05;
    const planeH = planeW * (16 / 9);
    const slabDepth = 0.14;

    // Card Slab & Back Face (hidden in dome mode)
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(planeW + 0.08, planeH + 0.08, slabDepth),
      brassMaterial
    );
    slab.visible = !autoCutout && !isInsideDome;
    cardGroup.add(slab);

    const backTex = createLuxuryBackFaceTexture(occasionCfg.label, ownerName);
    disposableTextures.push(backTex);
    const backFace = new THREE.Mesh(
      new THREE.PlaneGeometry(planeW, planeH),
      new THREE.MeshStandardMaterial({
        map: backTex,
        roughness: 0.48,
        metalness: 0.2,
      })
    );
    backFace.position.z = -slabDepth * 0.5 - 0.005;
    backFace.rotation.y = Math.PI;
    backFace.visible = !autoCutout && !isInsideDome;
    cardGroup.add(backFace);

    // Relief Mesh (either flat high-segment slab face OR inward-curving concave 4D Dome)
    const reliefGeo = isInsideDome
      ? createConcaveDomeGeometry(planeW * 1.48, planeH * 1.48, 48, 80)
      : new THREE.PlaneGeometry(planeW, planeH, 72, 120);

    const reliefMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.06,
      displacementScale: isInsideDome ? 0.42 : 0.35,
      displacementBias: -0.04,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.22,
      side: autoCutout || isInsideDome ? THREE.DoubleSide : THREE.FrontSide,
      transparent: autoCutout && !isInsideDome,
      alphaTest: autoCutout && !isInsideDome ? 0.06 : 0,
    });
    const reliefMesh = new THREE.Mesh(reliefGeo, reliefMat);
    reliefMesh.position.z = isInsideDome ? -0.35 : autoCutout ? 0 : slabDepth * 0.5 + 0.006;
    cardGroup.add(reliefMesh);

    // Top 3D Brushed-Brass Star (in slab mode)
    const starMesh = createStarMesh(0.16, starMaterial);
    starMesh.position.set(0, planeH * 0.5 + 0.22, 0.08);
    starMesh.visible = !isInsideDome;
    cardGroup.add(starMesh);

    const starHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: goldGlowTex,
        color: 0xfde68a,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    starHalo.scale.set(0.68, 0.68, 1);
    starMesh.add(starHalo);

    // Wish pins group
    const charmsGroup = new THREE.Group();
    cardGroup.add(charmsGroup);
    charmsGroupRef.current = charmsGroup;

    // 3D Luxury Unwrappable Gift Box (for mode === 'tree' when not inside dome)
    const giftBoxGroup = new THREE.Group();
    const giftLidPivot = new THREE.Group();
    const giftRibbonGroup = new THREE.Group();
    const giftHitMeshes: THREE.Object3D[] = [];
    const showGiftBox = mode === 'tree' && !isInsideDome;
    giftBoxGroup.visible = showGiftBox;
    scene.add(giftBoxGroup);

    if (showGiftBox) {
      const boxMat = new THREE.MeshStandardMaterial({
        color: getGiftBoxColor(occasion),
        roughness: 0.38,
        metalness: 0.18,
      });

      const bw = 1.65;
      const bh = 1.45;
      const bd = 1.65;

      // Box body
      const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), boxMat);
      body.position.y = -0.35;
      giftBoxGroup.add(body);
      giftHitMeshes.push(body);

      // Vertical brushed-brass ribbons around box body
      const vRib1 = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.04, bh + 0.02, 0.24), ribbonMaterial);
      vRib1.position.y = -0.35;
      const vRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, bh + 0.02, bd + 0.04), ribbonMaterial);
      vRib2.position.y = -0.35;
      giftRibbonGroup.add(vRib1, vRib2);
      giftBoxGroup.add(giftRibbonGroup);

      // Lid pivot placed at the back-top edge so it flips open cleanly
      giftLidPivot.position.set(0, -0.35 + bh * 0.5, -bd * 0.5);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.12, 0.28, bd + 0.12), boxMat);
      lid.position.set(0, 0.14, bd * 0.5);
      giftLidPivot.add(lid);
      giftHitMeshes.push(lid);

      const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, 0.3, 0.24), ribbonMaterial);
      lidRib1.position.set(0, 0.14, bd * 0.5);
      const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, bd + 0.16), ribbonMaterial);
      lidRib2.position.set(0, 0.14, bd * 0.5);
      giftLidPivot.add(lidRib1, lidRib2);

      // Luxury 3D Bow on top of lid
      const bowLoop1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 12, 28), ribbonMaterial);
      bowLoop1.position.set(-0.2, 0.42, bd * 0.5);
      bowLoop1.rotation.set(0.3, 0.4, 0.55);
      const bowLoop2 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 12, 28), ribbonMaterial);
      bowLoop2.position.set(0.2, 0.42, bd * 0.5);
      bowLoop2.rotation.set(0.3, -0.4, -0.55);
      const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), ribbonMaterial);
      bowKnot.position.set(0, 0.34, bd * 0.5);
      giftLidPivot.add(bowLoop1, bowLoop2, bowKnot);
      giftHitMeshes.push(bowLoop1, bowLoop2, bowKnot);

      giftBoxGroup.add(giftLidPivot);
    }

    // Set initial card visibility based on gift state
    unwrapAnimRef.current = mode === 'tree' && !isInsideDome ? (isGiftUnwrapped ? 1 : 0) : 1;

    // Load source image
    const applySourceCanvas = (sourceCanvas: HTMLCanvasElement) => {
      if (disposed) return;
      const { colorTex, depthTex, alphaTex } = createDepthAndMaskTextures(
        sourceCanvas,
        autoCutout && !isInsideDome
      );
      disposableTextures.push(colorTex, depthTex);
      if (alphaTex) disposableTextures.push(alphaTex);

      reliefMat.map = colorTex;
      reliefMat.emissiveMap = colorTex;
      reliefMat.displacementMap = depthTex;
      reliefMat.alphaMap = alphaTex;
      reliefMat.needsUpdate = true;
    };

    const defaultImgUrl = getDefaultOccasionImageUrl(occasion, mode);
    const urlToLoad = photoDataUrl || defaultImgUrl;

    if (urlToLoad) {
      loadHtmlImage(urlToLoad)
        .then((img) => {
          if (disposed) return;
          applySourceCanvas(drawCoverImageToCanvas(img, 540, 960));
        })
        .catch(() => {
          if (disposed) return;
          applySourceCanvas(createOccasionCanvas(occasion, ownerName));
        });
    } else {
      applySourceCanvas(createOccasionCanvas(occasion, ownerName));
    }

    // 3 Depth Planes of Lightweight Atmospheric Particles (Far, Mid, Close-to-Lens)
    const pTheme = occasionCfg.particleTheme;
    const makeParticleLayer = (
      count: number,
      zMin: number,
      zMax: number,
      size: number,
      opacity: number,
      tex: THREE.CanvasTexture,
      isGold = false
    ) => {
      const positions = new Float32Array(count * 3);
      const speeds = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 4.8;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
        positions[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);
        speeds[i] = 0.2 + Math.random() * 0.34;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: isGold ? 0xd4af37 : pTheme === 'embers' ? 0xffb347 : 0xfffdf7,
        map: tex,
        size,
        transparent: true,
        opacity,
        blending: isGold || pTheme === 'embers' ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false,
      });
      const points = new THREE.Points(geo, mat);
      scene.add(points);
      return { points, geo, positions, speeds, count };
    };

    const farLayer = makeParticleLayer(32, -2.2, -0.8, 0.055, 0.45, goldGlowTex, true);
    const midLayer = makeParticleLayer(
      40,
      -0.6,
      0.8,
      pTheme === 'confetti' ? 0.085 : 0.07,
      0.68,
      pTheme === 'embers' ? emberTex : snowTex,
      false
    );
    const nearLayer = makeParticleLayer(
      isInsideDome ? 28 : 20,
      1.0,
      2.3,
      0.09,
      0.75,
      goldGlowTex,
      true
    );
    const allLayers = [farLayer, midLayer, nearLayer];

    // 4D Reaction / Unwrap / Midnight Celebration Burst System
    interface BurstParticle {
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
    const burstParticles: BurstParticle[] = [];
    const maxBursts = 200;
    const burstPos = new Float32Array(maxBursts * 3);
    const burstCol = new Float32Array(maxBursts * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    burstGeo.setAttribute('color', new THREE.BufferAttribute(burstCol, 3));
    const burstMat = new THREE.PointsMaterial({
      size: 0.14,
      map: goldGlowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    scene.add(burstPoints);

    const spawnGoldenBurst = (burstCount = 1) => {
      const palette = [
        [1.0, 0.86, 0.38],
        [1.0, 0.72, 0.22],
        [1.0, 0.96, 0.82],
        [1.0, 0.48, 0.52],
      ];
      for (let b = 0; b < burstCount; b++) {
        const cx = (Math.random() - 0.5) * 1.8;
        const cy = 0.05 + Math.random() * 1.1;
        const cz = isDomeRef.current ? 0.55 : 0.45 + Math.random() * 0.6;
        const col = palette[Math.floor(Math.random() * palette.length)];
        for (let i = 0; i < 36; i++) {
          if (burstParticles.length >= maxBursts) burstParticles.shift();
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const speed = 0.65 + Math.random() * 1.35;
          burstParticles.push({
            x: cx,
            y: cy,
            z: cz,
            vx: Math.sin(phi) * Math.cos(theta) * speed,
            vy: Math.cos(phi) * speed + 0.3,
            vz: Math.sin(phi) * Math.sin(theta) * speed,
            life: 0,
            maxLife: 1.0 + Math.random() * 0.6,
            r: col[0],
            g: col[1],
            b: col[2],
          });
        }
      }
    };
    spawnBurstRef.current = spawnGoldenBurst;

    if (isMidnightRef.current && occasion === 'christmas') {
      spawnGoldenBurst(2);
    }

    // Dome drag look-around & pinch-zoom state (clamped ±25° yaw, ±15° pitch)
    let domeDragging = false;
    let domeLastX = 0;
    let domeLastY = 0;
    let domeYaw = 0;
    let domePitch = 0;
    let domeCamZ = 1.85;
    let pinchStartDist: number | null = null;
    let pinchStartZ = 1.85;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let downTime = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
      if (isDomeRef.current) {
        domeDragging = true;
        domeLastX = e.clientX;
        domeLastY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDomeRef.current || !domeDragging) return;
      const dx = e.clientX - domeLastX;
      const dy = e.clientY - domeLastY;
      domeLastX = e.clientX;
      domeLastY = e.clientY;
      const maxYaw = THREE.MathUtils.degToRad(25);
      const maxPitch = THREE.MathUtils.degToRad(15);
      domeYaw = Math.max(-maxYaw, Math.min(maxYaw, domeYaw - dx * 0.0038));
      domePitch = Math.max(-maxPitch, Math.min(maxPitch, domePitch - dy * 0.003));
    };

    const onPointerUp = (e: PointerEvent) => {
      domeDragging = false;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      const elapsed = performance.now() - downTime;
      if (dist > 8 || elapsed > 380) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      // Tap to unwrap 3D gift box
      if (showGiftBox && !isUnwrappedRef.current) {
        const hits = raycaster.intersectObjects(giftHitMeshes, false);
        if (hits.length > 0 && onUnwrapGiftRef.current) {
          onUnwrapGiftRef.current();
          return;
        }
      }

      if (placingModeRef.current) {
        const hits = raycaster.intersectObject(reliefMesh, false);
        if (hits.length > 0) {
          const localPt = cardGroup.worldToLocal(hits[0].point.clone());
          const yNorm = Math.max(0.05, Math.min(0.95, (localPt.y + planeH * 0.5) / planeH));
          const angle = Math.atan2(localPt.x, planeW * 0.5);
          onValidSpotPickRef.current({
            yNorm,
            angle,
            pos3D: {
              x: Number(localPt.x.toFixed(3)),
              y: Number(localPt.y.toFixed(3)),
              z: 0.35,
            },
          });
        } else {
          onInvalidSpotRef.current();
        }
        return;
      }

      if (charmTargetsRef.current.length > 0) {
        const charmHits = raycaster.intersectObjects(charmTargetsRef.current, true);
        if (charmHits.length > 0) {
          const hitWish = charmHits[0].object.userData?.wish as XmasWishDocument | undefined;
          if (hitWish) onSelectWishRef.current(hitWish);
        }
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (!isDomeRef.current || e.touches.length !== 2) return;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDist = Math.hypot(dx, dy);
      pinchStartZ = domeCamZ;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isDomeRef.current || e.touches.length !== 2 || pinchStartDist === null) return;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const delta = (pinchStartDist - dist) * 0.004;
      domeCamZ = Math.max(1.25, Math.min(2.15, pinchStartZ + delta));
    };

    const onTouchEnd = () => {
      pinchStartDist = null;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd);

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

    let lastTime = performance.now();
    let nextCelebrationBurst = 0;

    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      if (isDomeRef.current) {
        // First-person Step Inside 4D camera inside concave curve
        const maxYaw = THREE.MathUtils.degToRad(25);
        const maxPitch = THREE.MathUtils.degToRad(15);
        const gYaw = THREE.MathUtils.clamp(gyroRef.current.x * maxYaw, -maxYaw, maxYaw);
        const gPitch = THREE.MathUtils.clamp(gyroRef.current.y * maxPitch, -maxPitch, maxPitch);
        const swayX = Math.sin(t * 0.7) * 0.04;
        const swayY = Math.cos(t * 0.55) * 0.03;

        camera.position.x += (swayX - camera.position.x) * 0.08;
        camera.position.y += (swayY - camera.position.y) * 0.08;
        camera.position.z += (domeCamZ - camera.position.z) * 0.08;
        camera.rotation.order = 'YXZ';
        camera.rotation.y += (domeYaw + gYaw - camera.rotation.y) * 0.1;
        camera.rotation.x += (domePitch + gPitch - camera.rotation.x) * 0.1;
      } else {
        controls.update();

        // Gift Box unwrap / re-wrap animation
        if (showGiftBox) {
          const target = isUnwrappedRef.current ? 1 : 0;
          unwrapAnimRef.current += (target - unwrapAnimRef.current) * Math.min(1, dt * 4.5);
          const p = unwrapAnimRef.current;

          // Lid pops open & tilts back smoothly
          giftLidPivot.rotation.x = -p * Math.PI * 0.72;
          giftLidPivot.position.y = -0.35 + 0.725 + Math.sin(p * Math.PI) * 0.25;

          // Ribbon loosens & fades
          giftRibbonGroup.scale.set(1 + p * 0.28, 1, 1 + p * 0.28);
          ribbonMaterial.opacity = Math.max(0.18, 1 - p * 0.82);

          // Box settles down & fades back once open so card takes center stage
          giftBoxGroup.position.y = -p * 2.1;
          giftBoxGroup.scale.setScalar(Math.max(0.01, 1 - p * 0.25));
          giftBoxGroup.visible = p < 0.96;

          if (!isUnwrappedRef.current && p < 0.05) {
            giftBoxGroup.rotation.y = Math.sin(t * 0.7) * 0.18;
          }

          // Card rises out of the open box and scales to full 4D view
          const cardScale = 0.28 + p * 0.72;
          cardGroup.scale.setScalar(cardScale);
          cardGroup.position.y = (1 - p) * -0.55;
          cardGroup.visible = p > 0.06;
        } else {
          cardGroup.scale.setScalar(1);
          cardGroup.position.y = 0;
          cardGroup.visible = true;
        }

        const gx = gyroRef.current.x * 0.25;
        const gy = gyroRef.current.y * 0.2;
        const idleRy = Math.sin(t * 0.45) * 0.035;
        const idleRx = Math.cos(t * 0.38) * 0.018;
        cardGroup.rotation.y += (gx + idleRy - cardGroup.rotation.y) * 0.08;
        cardGroup.rotation.x += (gy + idleRx - cardGroup.rotation.x) * 0.08;
      }

      // Subtle star shimmer
      starMesh.rotation.z = Math.sin(t * 0.9) * 0.08;
      starMaterial.emissiveIntensity = 0.42 + Math.sin(t * 2.4) * 0.14;

      if (mode === 'nativity' && occasion === 'christmas') {
        const flicker = Math.sin(t * 7.2) * 0.18 + Math.cos(t * 12.8) * 0.1;
        fillLight.intensity = 1.0 + flicker;
        rimLight.intensity = 3.0 + flicker * 1.4;
      }

      // Animate 3 depth planes of particles
      for (const layer of allLayers) {
        const attr = layer.geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < layer.count; i++) {
          let y = layer.positions[i * 3 + 1];
          if (pTheme === 'embers') {
            y += layer.speeds[i] * dt;
            if (y > 2.6) y = -2.6;
          } else {
            y -= layer.speeds[i] * dt;
            if (y < -2.6) y = 2.6;
          }
          layer.positions[i * 3] += Math.sin(t * 0.75 + i) * 0.002;
          layer.positions[i * 3 + 1] = y;
        }
        attr.needsUpdate = true;
      }

      // Midnight celebration auto-bursts
      if (isMidnightRef.current && occasion === 'christmas' && t > nextCelebrationBurst) {
        spawnGoldenBurst(1);
        nextCelebrationBurst = t + 1.9 + Math.random() * 1.1;
      }

      // Update burst particles
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          burstParticles.splice(i, 1);
          continue;
        }
        p.vy -= 1.05 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      for (let i = 0; i < maxBursts; i++) {
        if (i < burstParticles.length) {
          const p = burstParticles[i];
          const fade = Math.max(0, 1 - p.life / p.maxLife);
          burstPos[i * 3] = p.x;
          burstPos[i * 3 + 1] = p.y;
          burstPos[i * 3 + 2] = p.z;
          burstCol[i * 3] = p.r * fade;
          burstCol[i * 3 + 1] = p.g * fade;
          burstCol[i * 3 + 2] = p.b * fade;
        } else {
          burstPos[i * 3] = 9999;
          burstPos[i * 3 + 1] = 9999;
          burstPos[i * 3 + 2] = 9999;
        }
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstGeo.attributes.color.needsUpdate = true;

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      controls.dispose();
      for (const tex of disposableTextures) {
        tex.dispose();
      }
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [mode, occasion, ownerName, photoDataUrl, autoCutout, isInsideDome]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
    />
  );
}
