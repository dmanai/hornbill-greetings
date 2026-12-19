import * as THREE from 'three';
import { OCCASION_MAP } from './occasions';
import type { OccasionId, XmasMode } from '../types/xmas';

export interface World3DHandle {
  group: THREE.Group;
  update: (t: number, dt: number) => void;
  dispose: () => void;
}

function createStarMesh(radius: number, material: THREE.Material, points = 5): THREE.Mesh {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.42;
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

function createHeartMesh(size: number, material: THREE.Material): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(0, -size * 0.42);
  s.bezierCurveTo(size * 0.65, -size * 0.05, size * 0.65, size * 0.55, 0, size * 0.25);
  s.bezierCurveTo(-size * 0.65, size * 0.55, -size * 0.65, -size * 0.05, 0, -size * 0.42);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: size * 0.22,
    bevelEnabled: true,
    bevelThickness: size * 0.06,
    bevelSize: size * 0.05,
    bevelSegments: 3,
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function createCrescentMesh(radius: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0.28 * Math.PI, 1.72 * Math.PI, false);
  shape.absarc(radius * 0.34, 0, radius * 0.78, 1.62 * Math.PI, 0.38 * Math.PI, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: radius * 0.18,
    bevelEnabled: true,
    bevelThickness: radius * 0.05,
    bevelSize: radius * 0.04,
    bevelSegments: 2,
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function createDarkMarbleFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#141210';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(212,175,55,0.22)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1 + (i % 2);
      let x = (i * 41) % 256;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < 256) {
        y += 22;
        x += Math.sin(y * 0.04 + i) * 14;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaqueTexture(primary: string, secondary: string): THREE.CanvasTexture {
  const w = 640;
  const h = 152;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);

    // Frosted glass pill background
    const r = 34;
    ctx.beginPath();
    ctx.moveTo(12 + r, 14);
    ctx.lineTo(w - 12 - r, 14);
    ctx.quadraticCurveTo(w - 12, 14, w - 12, 14 + r);
    ctx.lineTo(w - 12, h - 14 - r);
    ctx.quadraticCurveTo(w - 12, h - 14, w - 12 - r, h - 14);
    ctx.lineTo(12 + r, h - 14);
    ctx.quadraticCurveTo(12, h - 14, 12, h - 14 - r);
    ctx.lineTo(12, 14 + r);
    ctx.quadraticCurveTo(12, 14, 12 + r, 14);
    ctx.closePath();

    ctx.fillStyle = 'rgba(18, 14, 10, 0.68)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '700 30px Georgia, "Times New Roman", serif';
    ctx.fillText(primary, w * 0.5, secondary ? 58 : h * 0.5);

    if (secondary) {
      ctx.fillStyle = '#D4AF37';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(secondary, w * 0.5, 102);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildReal3DOccasionWorld(
  occasion: OccasionId,
  mode: XmasMode,
  recipientName: string | undefined,
  ownerName: string,
  glowTex: THREE.CanvasTexture
): World3DHandle {
  const group = new THREE.Group();
  const cfg = OCCASION_MAP[occasion] || OCCASION_MAP.christmas;
  const disposableTextures: THREE.Texture[] = [];
  const updaters: Array<(t: number, dt: number) => void> = [];

  // Shared PBR Materials
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.92,
    roughness: 0.22,
  });
  const warmGoldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xd97706,
    emissiveIntensity: 0.85,
    metalness: 0.82,
    roughness: 0.22,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    metalness: 0.72,
    roughness: 0.24,
  });

  // Reflective dark marble/snow floor plane
  const floorTex = createDarkMarbleFloorTexture();
  disposableTextures.push(floorTex);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 48),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: occasion === 'christmas' ? 0.28 : 0.22,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.42;
  group.add(floor);

  // Subtle brass floor trim ring
  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.015, 10, 64), brassMat);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = -1.41;
  group.add(floorRing);

  const centerpiece = new THREE.Group();
  group.add(centerpiece);

  if (occasion === 'christmas') {
    // Real 3D multi-tiered pine tree
    const pineMat = new THREE.MeshStandardMaterial({
      color: 0x0f472a,
      roughness: 0.72,
      metalness: 0.08,
    });
    const tiers = [
      { r: 1.08, h: 1.15, y: -0.65 },
      { r: 0.86, h: 1.02, y: -0.02 },
      { r: 0.62, h: 0.9, y: 0.55 },
      { r: 0.38, h: 0.72, y: 1.05 },
    ];
    for (const tier of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 24), pineMat);
      cone.position.y = tier.y;
      centerpiece.add(cone);
    }
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.45, 12),
      new THREE.MeshStandardMaterial({ color: 0x4a2e19, roughness: 0.9 })
    );
    trunk.position.y = -1.2;
    centerpiece.add(trunk);

    // Metallic PBR gold & crimson ornaments + twinkling warm fairy bulbs
    const bulbs: Array<{ mat: THREE.MeshStandardMaterial; phase: number }> = [];
    const ornamentGeo = new THREE.SphereGeometry(0.08, 14, 14);
    const bulbGeo = new THREE.SphereGeometry(0.042, 8, 8);
    for (let i = 0; i < 20; i++) {
      const tNorm = i / 20;
      const y = -0.95 + tNorm * 2.0;
      const radius = 0.98 * (1 - tNorm * 0.72) + 0.05;
      const angle = i * 2.399;
      const orn = new THREE.Mesh(ornamentGeo, i % 2 === 0 ? brassMat : crimsonMat);
      orn.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      centerpiece.add(orn);

      const bMat = new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        emissive: 0xffc857,
        emissiveIntensity: 1.2,
      });
      const bulb = new THREE.Mesh(bulbGeo, bMat);
      bulb.position.set(
        Math.cos(angle + 0.5) * (radius + 0.04),
        y + 0.08,
        Math.sin(angle + 0.5) * (radius + 0.04)
      );
      centerpiece.add(bulb);
      bulbs.push({ mat: bMat, phase: i * 0.7 });
    }

    // Glowing 3D Bethlehem Star + warm golden point light
    const star = createStarMesh(0.24, warmGoldGlowMat, 5);
    star.position.y = 1.54;
    centerpiece.add(star);
    const starHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfde68a,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    starHalo.scale.set(0.95, 0.95, 1);
    star.add(starHalo);

    const starLight = new THREE.PointLight(0xffd27d, 3.2, 8);
    starLight.position.set(0, 1.54, 0.5);
    centerpiece.add(starLight);

    // Small decorative base gift boxes
    const giftColors = [0xb91c1c, 0x15803d, 0x1d4ed8];
    giftColors.forEach((col, idx) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.24, 0.32),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.15 })
      );
      const a = idx * ((Math.PI * 2) / 3) + 0.4;
      box.position.set(Math.cos(a) * 0.86, -1.29, Math.sin(a) * 0.86);
      box.rotation.y = a;
      centerpiece.add(box);
    });

    updaters.push((t) => {
      centerpiece.rotation.y = t * 0.22;
      star.rotation.z = Math.sin(t * 0.9) * 0.1;
      for (const b of bulbs) {
        b.mat.emissiveIntensity = 0.65 + (Math.sin(t * 3.8 + b.phase) * 0.5 + 0.5) * 1.1;
      }
    });
  } else if (occasion === 'birthday') {
    // Real 3D multi-tier luxury frosted cake
    const frostingBottom = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      roughness: 0.42,
      metalness: 0.08,
    });
    const frostingTop = new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      roughness: 0.38,
      metalness: 0.08,
    });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.0, 0.1, 32), brassMat);
    plate.position.y = -1.15;
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.62, 32), frostingBottom);
    tier1.position.y = -0.8;
    const trim1 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.04, 10, 48), brassMat);
    trim1.rotation.x = Math.PI / 2;
    trim1.position.y = -0.5;
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.52, 32), frostingTop);
    tier2.position.y = -0.24;
    const trim2 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.035, 10, 48), brassMat);
    trim2.rotation.x = Math.PI / 2;
    trim2.position.y = 0.02;
    centerpiece.add(plate, tier1, trim1, tier2, trim2);

    // 5 Glowing 3D candles with animated flickering point-light flames
    const flames: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const cx = Math.cos(a) * 0.36;
      const cz = Math.sin(a) * 0.36;
      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 0.44, 12),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
      );
      candle.position.set(cx, 0.24, cz);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.18, 10),
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.6,
        })
      );
      flame.position.set(cx, 0.54, cz);
      centerpiece.add(candle, flame);
      flames.push(flame);
    }
    const candleLight = new THREE.PointLight(0xffb347, 3.0, 7);
    candleLight.position.set(0, 0.8, 0.2);
    centerpiece.add(candleLight);

    // Floating metallic helium balloons in 3D depth
    const balloonColors = [0xd4af37, 0xec4899, 0x38bdf8, 0xfb7185];
    const balloons: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
    balloonColors.forEach((col, idx) => {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 18),
        new THREE.MeshStandardMaterial({ color: col, metalness: 0.78, roughness: 0.2 })
      );
      b.scale.y = 1.18;
      const x = (idx % 2 === 0 ? -1 : 1) * (0.9 + (idx > 1 ? 0.28 : 0));
      const y = 0.65 + (idx > 1 ? 0.45 : 0);
      const z = idx > 1 ? -0.55 : 0.25;
      b.position.set(x, y, z);
      group.add(b);
      balloons.push({ mesh: b, baseY: y, phase: idx * 1.4 });
    });

    updaters.push((t) => {
      centerpiece.rotation.y = t * 0.28;
      candleLight.intensity = 2.6 + Math.sin(t * 9.5) * 0.45;
      flames.forEach((f, idx) => {
        const s = 0.9 + Math.sin(t * 11 + idx * 1.3) * 0.16;
        f.scale.set(1, s, 1);
      });
      balloons.forEach((b) => {
        b.mesh.position.y = b.baseY + Math.sin(t * 1.2 + b.phase) * 0.14;
      });
    });
  } else if (occasion === 'new_year') {
    // Sculptural gold & champagne 3D starburst centerpiece
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), warmGoldGlowMat);
    core.position.y = 0.15;
    centerpiece.add(core);

    const spikeGeo = new THREE.ConeGeometry(0.06, 1.05, 8);
    for (let i = 0; i < 16; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 16);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const spike = new THREE.Mesh(spikeGeo, i % 2 === 0 ? brassMat : warmGoldGlowMat);
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      );
      spike.position.copy(dir.clone().multiplyScalar(0.55)).add(new THREE.Vector3(0, 0.15, 0));
      spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      centerpiece.add(spike);
    }
    const burstLight = new THREE.PointLight(0xffd27d, 3.2, 8);
    burstLight.position.set(0, 0.25, 0.5);
    centerpiece.add(burstLight);

    updaters.push((t) => {
      centerpiece.rotation.y = t * 0.4;
      centerpiece.rotation.x = Math.sin(t * 0.5) * 0.15;
      burstLight.intensity = 2.6 + Math.sin(t * 3.5) * 0.65;
    });
  } else if (occasion === 'eid') {
    // Glowing 3D crescent moon + swinging brushed-brass geometric lantern (fanoos)
    const moon = createCrescentMesh(0.76, warmGoldGlowMat);
    moon.position.set(-0.28, 0.48, -0.25);
    centerpiece.add(moon);

    const lanternPivot = new THREE.Group();
    lanternPivot.position.set(0.55, 1.45, 0.25);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.05, 8), brassMat);
    chain.position.y = -0.52;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.3, 6), brassMat);
    cap.position.y = -1.12;
    const bodyGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.56, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.25,
        transparent: true,
        opacity: 0.85,
      })
    );
    bodyGlass.position.y = -1.52;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.16, 6), brassMat);
    base.position.y = -1.86;
    const fanoosLight = new THREE.PointLight(0xffb84d, 3.0, 7);
    fanoosLight.position.y = -1.52;
    lanternPivot.add(chain, cap, bodyGlass, base, fanoosLight);
    centerpiece.add(lanternPivot);

    updaters.push((t) => {
      lanternPivot.rotation.z = Math.sin(t * 1.15) * 0.12;
      fanoosLight.intensity = 2.5 + Math.sin(t * 7.2) * 0.4;
      moon.rotation.y = Math.sin(t * 0.45) * 0.16;
    });
  } else if (occasion === 'good_friday' || occasion === 'easter_sunday') {
    // Sculpted radiant golden cross + sunrise halo
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.85, 0.18), brassMat);
    vBar.position.y = -0.05;
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.18), brassMat);
    hBar.position.y = 0.35;
    centerpiece.add(vBar, hBar);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfde68a,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(0, 0.35, -0.2);
    halo.scale.set(2.4, 2.4, 1);
    centerpiece.add(halo);

    const sunLight = new THREE.PointLight(0xffe082, 3.2, 8);
    sunLight.position.set(0, 0.35, 0.6);
    centerpiece.add(sunLight);

    updaters.push((t) => {
      centerpiece.rotation.y = Math.sin(t * 0.45) * 0.22;
      sunLight.intensity = 2.7 + Math.sin(t * 2.0) * 0.45;
    });
  } else if (
    occasion === 'republic_day' ||
    occasion === 'independence_day' ||
    occasion === 'nagaland_statehood_day'
  ) {
    // Festive waving 3D light ribbons + luminous brass crest star
    const crest = createStarMesh(0.62, warmGoldGlowMat, 8);
    crest.position.y = 0.25;
    centerpiece.add(crest);

    const ribColors =
      occasion === 'nagaland_statehood_day'
        ? [0xdc2626, 0xfde047, 0xffffff]
        : [0xff9933, 0xffffff, 0x22c55e];
    const ribbons: THREE.Mesh[] = [];
    ribColors.forEach((c, idx) => {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(0.95 + idx * 0.16, 0.04, 10, 48),
        new THREE.MeshStandardMaterial({
          color: c,
          emissive: c,
          emissiveIntensity: 0.35,
          metalness: 0.45,
          roughness: 0.3,
        })
      );
      r.position.y = 0.25;
      r.rotation.x = Math.PI * 0.35 + idx * 0.3;
      centerpiece.add(r);
      ribbons.push(r);
    });

    updaters.push((t) => {
      crest.rotation.y = t * 0.45;
      ribbons.forEach((r, idx) => {
        r.rotation.z = t * (0.28 + idx * 0.1) * (idx % 2 === 0 ? 1 : -1);
      });
    });
  } else {
    // Father's Day, Mother's Day, Friendship Day, Children's Day: luminous golden heart sculpture
    const heart = createHeartMesh(1.15, warmGoldGlowMat);
    heart.position.y = 0.22;
    centerpiece.add(heart);

    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: new THREE.Color(cfg.accentSoft),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    aura.position.set(0, 0.22, -0.2);
    aura.scale.set(2.1, 2.1, 1);
    centerpiece.add(aura);

    const heartLight = new THREE.PointLight(new THREE.Color(cfg.accent).getHex(), 2.8, 7);
    heartLight.position.set(0, 0.35, 0.8);
    centerpiece.add(heartLight);

    updaters.push((t) => {
      heart.rotation.y = Math.sin(t * 0.6) * 0.35;
      const pulse = 1 + Math.sin(t * 2.4) * 0.05;
      heart.scale.setScalar(pulse);
    });
  }

  // Floating frosted gold-trimmed glass typography plaque inside the 3D scene
  const to = recipientName?.trim();
  const from = ownerName.trim() || 'Friend';
  const primaryText =
    mode === 'nativity'
      ? to
        ? `Live Wishes for ${to}`
        : `${from}'s Live Wishes Wall`
      : to
        ? `For ${to}`
        : `From ${from}`;
  const secondaryText = mode === 'nativity' ? cfg.title : to ? `From ${from}` : cfg.title;

  const plaqueTex = createPlaqueTexture(primaryText, secondaryText);
  disposableTextures.push(plaqueTex);
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.12, 0.52),
    new THREE.MeshBasicMaterial({
      map: plaqueTex,
      transparent: true,
      depthWrite: false,
    })
  );
  plaque.position.set(0, -1.78, 0.45);
  group.add(plaque);

  return {
    group,
    update(t: number, dt: number) {
      for (const fn of updaters) {
        fn(t, dt);
      }
    },
    dispose() {
      for (const tex of disposableTextures) {
        tex.dispose();
      }
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    },
  };
}
