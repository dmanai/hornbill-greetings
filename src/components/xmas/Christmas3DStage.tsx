import { useEffect, useRef } from 'react';
import * as THREE from 'three';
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
  isMidnightUnlocked: boolean;
  celebrationNonce?: number;
  onValidSpotPick: (spot: ValidSpotPayload) => void;
  onInvalidSpot: () => void;
  onSelectWish: (wish: XmasWishDocument) => void;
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

function createRadialEdgeMaskTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 910;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle soft radial edge feathering around the 9:16 border
    const grad = ctx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.48,
      canvas.width * 0.36,
      canvas.width * 0.5,
      canvas.height * 0.5,
      canvas.height * 0.54
    );
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.78, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.92, 'rgba(200,200,200,0.82)');
    grad.addColorStop(1, 'rgba(90,90,90,0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function applyCoverUv(texture: THREE.Texture, planeAspect: number) {
  const img = texture.image as { width?: number; height?: number } | undefined;
  const imgW = img?.width || 9;
  const imgH = img?.height || 16;
  const imgAspect = imgW / imgH;

  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;

  if (imgAspect > planeAspect) {
    // Image is wider than 9:16 plane -> crop left/right cleanly
    const scale = planeAspect / imgAspect;
    texture.repeat.set(scale, 1);
    texture.offset.set((1 - scale) * 0.5, 0);
  } else {
    // Image is taller than 9:16 plane -> crop top/bottom cleanly
    const scale = imgAspect / planeAspect;
    texture.repeat.set(1, scale);
    texture.offset.set(0, (1 - scale) * 0.5);
  }
  texture.needsUpdate = true;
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
    bevelSegments: 3,
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

export function Christmas3DStage({
  mode,
  wishes,
  photoDataUrl,
  cameraPreset,
  placingMode,
  isMidnightUnlocked,
  celebrationNonce = 0,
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
  const isMidnightRef = useRef(isMidnightUnlocked);
  isMidnightRef.current = isMidnightUnlocked;

  const targetTiltRef = useRef<{ rx: number; ry: number; zoom: number }>({
    rx: 0,
    ry: 0,
    zoom: 5.55,
  });
  const spawnBurstRef = useRef<((count?: number) => void) | null>(null);
  const charmsGroupRef = useRef<THREE.Group | null>(null);
  const glowTexRef = useRef<THREE.CanvasTexture | null>(null);
  const charmTargetsRef = useRef<THREE.Object3D[]>([]);

  // Respond to camera preset buttons below the stage
  useEffect(() => {
    if (!cameraPreset) return;
    if (cameraPreset.view === 'front') {
      targetTiltRef.current = { rx: 0, ry: 0, zoom: 5.55 };
    } else if (cameraPreset.view === 'back') {
      targetTiltRef.current = { rx: 0.06, ry: Math.PI * 0.16, zoom: 5.65 };
    } else {
      targetTiltRef.current = { rx: -0.22, ry: 0, zoom: 5.8 };
    }
  }, [cameraPreset]);

  // Trigger celebratory golden bursts when midnight unlocks or a live greeting arrives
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

  // Render subtle glowing 3D wish pin markers on the parallax plane
  useEffect(() => {
    const group = charmsGroupRef.current;
    const glowTex = glowTexRef.current;
    if (!group || !glowTex) return;

    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    charmTargetsRef.current = [];

    const pinned = wishes.filter((w) => Math.abs(w.pos3D.x) > 0.001 || Math.abs(w.pos3D.y) > 0.001);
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
      pin.position.set(wish.pos3D.x, wish.pos3D.y, 0.08);
      pin.scale.set(0.24, 0.24, 1);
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

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 0.05, 5.55);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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

    const disposableTextures: THREE.Texture[] = [];

    const goldGlowTex = createSoftParticleTexture('rgba(255, 224, 130, 1)');
    const snowTex = createSoftParticleTexture('rgba(255, 252, 244, 0.95)');
    const edgeMaskTex = createRadialEdgeMaskTexture();
    disposableTextures.push(goldGlowTex, snowTex, edgeMaskTex);
    glowTexRef.current = goldGlowTex;

    // 3-Point Warm Studio Lighting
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

    // Brushed-Brass PBR Material
    const brassMaterial = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.22,
    });
    const starMaterial = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      emissive: 0xd97706,
      emissiveIntensity: 0.48,
      metalness: 0.92,
      roughness: 0.22,
    });

    // Main Parallax Stage Group
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // 9:16 Crisp Parallax Depth Plane
    const planeW = 2.08;
    const planeH = planeW * (16 / 9); // ~3.70
    const planeAspect = planeW / planeH;

    const photoMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.05,
      transparent: true,
      alphaMap: edgeMaskTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.24,
    });

    const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), photoMat);
    photoPlane.position.set(0, -0.02, 0);
    stageGroup.add(photoPlane);

    // Soft dark champagne backing card behind the plane for subtle depth thickness
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(planeW + 0.03, planeH + 0.03, 0.04),
      new THREE.MeshStandardMaterial({
        color: 0x16120e,
        roughness: 0.65,
        metalness: 0.25,
      })
    );
    backing.position.set(0, -0.02, -0.03);
    stageGroup.add(backing);

    // Razor-thin Brushed-Brass Frame Trim Accents
    const trimT = 0.018;
    const trimD = 0.05;
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(planeW + trimT * 2, trimT, trimD), brassMaterial);
    topTrim.position.set(0, -0.02 + planeH * 0.5 + trimT * 0.5, 0);
    const botTrim = new THREE.Mesh(new THREE.BoxGeometry(planeW + trimT * 2, trimT, trimD), brassMaterial);
    botTrim.position.set(0, -0.02 - planeH * 0.5 - trimT * 0.5, 0);
    const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(trimT, planeH + trimT * 2, trimD), brassMaterial);
    leftTrim.position.set(-planeW * 0.5 - trimT * 0.5, -0.02, 0);
    const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(trimT, planeH + trimT * 2, trimD), brassMaterial);
    rightTrim.position.set(planeW * 0.5 + trimT * 0.5, -0.02, 0);
    stageGroup.add(topTrim, botTrim, leftTrim, rightTrim);

    // Subtle brass pedestal trim bar below the card
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(planeW * 0.56, 0.026, 0.09), brassMaterial);
    pedestal.position.set(0, -0.02 - planeH * 0.5 - 0.12, 0.03);
    stageGroup.add(pedestal);

    // Top 3D Brushed-Brass Star with warm glow
    const starMesh = createStarMesh(0.16, starMaterial);
    starMesh.position.set(0, -0.02 + planeH * 0.5 + 0.19, 0.08);
    stageGroup.add(starMesh);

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

    // Wish pin markers group attached to stageGroup so they parallax together
    const charmsGroup = new THREE.Group();
    stageGroup.add(charmsGroup);
    charmsGroupRef.current = charmsGroup;

    // Load photoDataUrl or default mode image with aspect-preserving cover UV
    const fallbackUrl = mode === 'nativity' ? '/xmas/birth-of-jesus.jpg' : '/xmas/royal-tree.jpg';
    const sourceUrl = photoDataUrl || fallbackUrl;
    const loader = new THREE.TextureLoader();

    const applyLoadedTexture = (tex: THREE.Texture) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      applyCoverUv(tex, planeAspect);
      disposableTextures.push(tex);
      photoMat.map = tex;
      photoMat.emissiveMap = tex;
      photoMat.needsUpdate = true;
    };

    loader.load(
      sourceUrl,
      applyLoadedTexture,
      undefined,
      () => {
        if (sourceUrl !== fallbackUrl && !disposed) {
          loader.load(fallbackUrl, applyLoadedTexture);
        }
      }
    );

    // Two Counter-Rotating Razor-Thin Orbital Brushed-Brass Rings
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.011, 16, 128), brassMaterial);
    ring1.rotation.x = Math.PI / 2.5;
    ring1.position.y = -0.02;
    stageGroup.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.009, 16, 128), brassMaterial);
    ring2.rotation.x = -Math.PI / 3.2;
    ring2.rotation.y = 0.25;
    ring2.position.y = -0.02;
    stageGroup.add(ring2);

    // Floating Gold Dust Motes cloud
    const dustCount = 150;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 1.4 + Math.random() * 2.2;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 4.6;
      dustPositions[i * 3] = Math.cos(theta) * r;
      dustPositions[i * 3 + 1] = y;
      dustPositions[i * 3 + 2] = Math.sin(theta) * r * 0.65;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xd4af37,
      map: goldGlowTex,
      size: 0.075,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustCloud = new THREE.Points(dustGeo, dustMat);
    scene.add(dustCloud);

    // Gentle Falling 3D Snow Particles
    const snowCount = 110;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 5.2;
      snowPositions[i * 3 + 1] = (Math.random() - 0.5) * 5.4;
      snowPositions[i * 3 + 2] = (Math.random() - 0.3) * 3.4;
      snowSpeeds[i] = 0.22 + Math.random() * 0.32;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xfffdf7,
      map: snowTex,
      size: 0.065,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const snowCloud = new THREE.Points(snowGeo, snowMat);
    scene.add(snowCloud);

    // Midnight Celebration Golden Sparkle / Firework Burst System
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
    const maxBursts = 260;
    const burstPos = new Float32Array(maxBursts * 3);
    const burstCol = new Float32Array(maxBursts * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    burstGeo.setAttribute('color', new THREE.BufferAttribute(burstCol, 3));
    const burstMat = new THREE.PointsMaterial({
      size: 0.13,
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
        [1.0, 0.86, 0.38], // Champagne gold
        [1.0, 0.72, 0.22], // Deep amber gold
        [1.0, 0.96, 0.82], // Warm ivory sparkle
      ];
      for (let b = 0; b < burstCount; b++) {
        const cx = (Math.random() - 0.5) * 2.2;
        const cy = 0.2 + Math.random() * 1.4;
        const cz = -0.35 + Math.random() * 0.6;
        const col = palette[Math.floor(Math.random() * palette.length)];
        for (let i = 0; i < 40; i++) {
          if (burstParticles.length >= maxBursts) burstParticles.shift();
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const speed = 0.65 + Math.random() * 1.35;
          burstParticles.push({
            x: cx,
            y: cy,
            z: cz,
            vx: Math.sin(phi) * Math.cos(theta) * speed,
            vy: Math.cos(phi) * speed + 0.25,
            vz: Math.sin(phi) * Math.sin(theta) * speed,
            life: 0,
            maxLife: 1.0 + Math.random() * 0.65,
            r: col[0],
            g: col[1],
            b: col[2],
          });
        }
      }
    };
    spawnBurstRef.current = spawnGoldenBurst;

    if (isMidnightRef.current) {
      spawnGoldenBurst(2);
    }

    // Smooth drag/touch 3D parallax tilt + tap raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let downTime = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      downTime = performance.now();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      targetTiltRef.current.ry = Math.max(-0.46, Math.min(0.46, targetTiltRef.current.ry + dx * 0.0055));
      targetTiltRef.current.rx = Math.max(-0.28, Math.min(0.28, targetTiltRef.current.rx + dy * 0.004));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;

      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      const elapsed = performance.now() - downTime;
      if (dist > 8 || elapsed > 360) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      if (placingModeRef.current) {
        const hits = raycaster.intersectObject(photoPlane, false);
        if (hits.length > 0) {
          const localPt = stageGroup.worldToLocal(hits[0].point.clone());
          const yNorm = Math.max(0.05, Math.min(0.95, (localPt.y + planeH * 0.5) / planeH));
          const angle = Math.atan2(localPt.x, planeW * 0.5);
          onValidSpotPickRef.current({
            yNorm,
            angle,
            pos3D: {
              x: Number(localPt.x.toFixed(3)),
              y: Number(localPt.y.toFixed(3)),
              z: 0.06,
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

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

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

    // Animation Loop
    let lastTime = performance.now();
    let nextCelebrationBurst = 0;

    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      // Gentle return toward idle sway when not dragging
      if (!dragging) {
        targetTiltRef.current.rx *= 0.96;
        targetTiltRef.current.ry *= 0.96;
      }

      const idleRx = Math.sin(t * 0.55) * 0.025;
      const idleRy = Math.cos(t * 0.42) * 0.045;
      stageGroup.rotation.x += (targetTiltRef.current.rx + idleRx - stageGroup.rotation.x) * 0.09;
      stageGroup.rotation.y += (targetTiltRef.current.ry + idleRy - stageGroup.rotation.y) * 0.09;
      camera.position.z += (targetTiltRef.current.zoom - camera.position.z) * 0.08;

      // Counter-rotating brushed-brass orbital rings
      ring1.rotation.z += dt * 0.22;
      ring1.rotation.y = Math.sin(t * 0.35) * 0.14;
      ring2.rotation.z -= dt * 0.18;
      ring2.rotation.x = -Math.PI / 3.2 + Math.cos(t * 0.28) * 0.08;

      // Subtle star shimmer
      starMesh.rotation.z = Math.sin(t * 0.9) * 0.09;
      starMaterial.emissiveIntensity = 0.42 + Math.sin(t * 2.4) * 0.14;

      // Subtle warm flickering glow in 'nativity' mode
      if (mode === 'nativity') {
        const flicker = Math.sin(t * 7.2) * 0.18 + Math.cos(t * 12.8) * 0.1;
        fillLight.intensity = 1.0 + flicker;
        rimLight.intensity = 3.0 + flicker * 1.4;
      }

      // Orbit gold dust motes gently
      dustCloud.rotation.y = t * 0.08;
      dustCloud.position.y = Math.sin(t * 0.4) * 0.08;

      // Drift snow particles smoothly downward
      const snowAttr = snowGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let y = snowPositions[i * 3 + 1] - snowSpeeds[i] * dt;
        const x = snowPositions[i * 3] + Math.sin(t * 0.7 + i) * 0.002;
        if (y < -2.7) {
          y = 2.7;
        }
        snowPositions[i * 3] = x;
        snowPositions[i * 3 + 1] = y;
      }
      snowAttr.needsUpdate = true;

      // Midnight celebration auto-bursts
      if (isMidnightRef.current && t > nextCelebrationBurst) {
        spawnGoldenBurst(1);
        nextCelebrationBurst = t + 1.55 + Math.random() * 0.9;
      }

      // Update sparkle/firework bursts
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
      window.removeEventListener('pointercancel', onPointerUp);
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
  }, [mode, photoDataUrl]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
    />
  );
}
