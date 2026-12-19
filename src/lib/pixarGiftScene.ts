import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { OCCASION_MAP } from './occasions';
import type { OccasionId } from '../types/xmas';

export interface PixarGiftSceneHandle {
  group: THREE.Group;
  hitMeshes: THREE.Object3D[];
  backdropHex: number;
  update: (t: number, dt: number, isOpened: boolean) => void;
  resetImmediate: () => void;
  dispose: () => void;
}

export function getPixarBackdropHex(occasion: OccasionId): number {
  switch (occasion) {
    case 'christmas':
      return 0x0b3b2c; // Deep rich emerald green
    case 'new_year':
      return 0x0f1535; // Deep midnight sapphire
    case 'birthday':
      return 0x2f1232; // Rich royal plum
    case 'eid':
      return 0x062d26; // Deep emerald teal
    case 'republic_day':
    case 'independence_day':
      return 0x0d281f;
    case 'nagaland_statehood_day':
      return 0x290e12;
    case 'good_friday':
      return 0x1d1620;
    case 'easter_sunday':
      return 0x201d42;
    case 'fathers_day':
      return 0x0e1d30;
    case 'mothers_day':
      return 0x301222;
    case 'friendship_day':
      return 0x10253b;
    case 'childrens_day':
      return 0x102944;
    default:
      return 0x0b3b2c;
  }
}

function getBoxLacquerHex(occasion: OccasionId): number {
  switch (occasion) {
    case 'christmas':
      return 0xc81d25; // Glossy crimson red
    case 'new_year':
      return 0x1e2a5e; // Glossy royal navy
    case 'birthday':
      return 0xbe185d; // Glossy berry rose
    case 'eid':
      return 0x0d5948; // Glossy jade green
    case 'nagaland_statehood_day':
      return 0xb91c1c;
    case 'fathers_day':
      return 0x1d4ed8;
    case 'mothers_day':
      return 0xbe123c;
    default:
      return 0xc81d25;
  }
}

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = Math.max(0, Math.min(1, x));
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function createGroundedShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.24)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLightConeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 512, 0, 0);
    grad.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
    grad.addColorStop(0.45, 'rgba(253, 210, 100, 0.28)');
    grad.addColorStop(1, 'rgba(255, 200, 80, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGoldGreetingTextTexture(text: string): THREE.CanvasTexture {
  const w = 1024;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Word wrap cleanly into 1-2 lines
    const fontSize = text.length > 18 ? 96 : 114;
    ctx.font = `900 ${fontSize}px Georgia, "Times New Roman", serif`;
    const words = text.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(test).width > w - 120 && cur) {
        lines.push(cur);
        cur = word;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    const lineHeight = fontSize * 1.12;
    const startY = h * 0.5 - ((lines.length - 1) * lineHeight) * 0.5;

    // Soft dark drop shadow for crisp depth separation
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;

    // Sculpted metallic gold gradient fill
    const goldGrad = ctx.createLinearGradient(w * 0.2, h * 0.15, w * 0.8, h * 0.85);
    goldGrad.addColorStop(0, '#FFF8D6');
    goldGrad.addColorStop(0.28, '#F4C430');
    goldGrad.addColorStop(0.55, '#FFEB99');
    goldGrad.addColorStop(0.82, '#D49A1A');
    goldGrad.addColorStop(1, '#FFF1B8');
    ctx.fillStyle = goldGrad;

    lines.forEach((line, i) => {
      ctx.fillText(line, w * 0.5, startY + i * lineHeight);
    });
    ctx.restore();

    // Crisp gold specular rim stroke
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 248, 214, 0.78)';
    lines.forEach((line, i) => {
      ctx.strokeText(line, w * 0.5, startY + i * lineHeight);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createExtrudedGoldTextGroup(greetingText: string): {
  group: THREE.Group;
  textures: THREE.Texture[];
} {
  const group = new THREE.Group();
  const frontTex = createGoldGreetingTextTexture(greetingText);

  const w = 2.68;
  const h = 1.0;

  // Back beveled depth layers for real 3D thick sculpted gold feel
  const backMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    color: 0xb8860b,
    metalness: 0.9,
    roughness: 0.28,
    transparent: true,
    alphaTest: 0.18,
  });
  for (let i = 1; i <= 5; i++) {
    const slice = new THREE.Mesh(new THREE.PlaneGeometry(w, h), backMat);
    slice.position.z = -i * 0.018;
    group.add(slice);
  }

  // Glossy metallic front face
  const frontMat = new THREE.MeshPhysicalMaterial({
    map: frontTex,
    color: 0xffffff,
    emissive: new THREE.Color(0xf4c430),
    emissiveMap: frontTex,
    emissiveIntensity: 0.28,
    metalness: 0.65,
    roughness: 0.18,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    transparent: true,
    alphaTest: 0.12,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frontMat);
  front.position.z = 0.005;
  group.add(front);

  return { group, textures: [frontTex] };
}

function createSculptedBow(
  ribbonMat: THREE.Material,
  scale = 1
): THREE.Group {
  const bow = new THREE.Group();
  const loopGeo = new THREE.TorusGeometry(0.27 * scale, 0.072 * scale, 16, 32);

  const loopL = new THREE.Mesh(loopGeo, ribbonMat);
  loopL.position.set(-0.22 * scale, 0.16 * scale, 0);
  loopL.rotation.set(0.28, 0.35, 0.55);
  loopL.scale.set(1.1, 0.82, 0.72);

  const loopR = new THREE.Mesh(loopGeo, ribbonMat);
  loopR.position.set(0.22 * scale, 0.16 * scale, 0);
  loopR.rotation.set(0.28, -0.35, -0.55);
  loopR.scale.set(1.1, 0.82, 0.72);

  const knot = new THREE.Mesh(
    new THREE.SphereGeometry(0.115 * scale, 18, 18),
    ribbonMat
  );
  knot.position.y = 0.08 * scale;
  knot.scale.set(1.15, 0.88, 1.0);

  bow.add(loopL, loopR, knot);
  return bow;
}

export function buildPixarGiftScene(occasion: OccasionId): PixarGiftSceneHandle {
  const cfg = OCCASION_MAP[occasion] || OCCASION_MAP.christmas;
  const greetingText = cfg.title.endsWith('!') ? cfg.title : `${cfg.title}!`;
  const backdropHex = getPixarBackdropHex(occasion);

  const group = new THREE.Group();
  const hitMeshes: THREE.Object3D[] = [];
  const disposableTextures: THREE.Texture[] = [];

  // Glossy Crimson Lacquer Box Material
  const boxMat = new THREE.MeshPhysicalMaterial({
    color: getBoxLacquerHex(occasion),
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  // Shiny Gold Satin Ribbon & Bow Material
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4c430,
    metalness: 0.88,
    roughness: 0.2,
    clearcoat: 0.6,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 1,
  });

  // Subtle grounded shadow beneath the box
  const shadowTex = createGroundedShadowTexture();
  disposableTextures.push(shadowTex);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.24;
  group.add(shadowPlane);

  // Main Box Group (shifted slightly down so lid + pop-out reveal sit cleanly centered)
  const mainBoxGroup = new THREE.Group();
  group.add(mainBoxGroup);

  const bw = 1.62;
  const bh = 1.38;
  const bd = 1.62;
  const bodyY = -0.52;

  const boxBody = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, bd, 4, 0.12), boxMat);
  boxBody.position.y = bodyY;
  mainBoxGroup.add(boxBody);
  hitMeshes.push(boxBody);

  // Satin Ribbons wrapping box body
  const ribbonGroup = new THREE.Group();
  const vRib1 = new THREE.Mesh(
    new RoundedBoxGeometry(bw + 0.04, bh + 0.01, 0.26, 2, 0.03),
    ribbonMat
  );
  vRib1.position.y = bodyY;
  const vRib2 = new THREE.Mesh(
    new RoundedBoxGeometry(0.26, bh + 0.01, bd + 0.04, 2, 0.03),
    ribbonMat
  );
  vRib2.position.y = bodyY;
  ribbonGroup.add(vRib1, vRib2);
  mainBoxGroup.add(ribbonGroup);

  // Rounded glossy lid pivoted at back-top edge
  const lidPivot = new THREE.Group();
  const lidBaseY = bodyY + bh * 0.5;
  lidPivot.position.set(0, lidBaseY, -bd * 0.5);

  const lidMesh = new THREE.Mesh(
    new RoundedBoxGeometry(bw + 0.14, 0.3, bd + 0.14, 4, 0.09),
    boxMat
  );
  lidMesh.position.set(0, 0.15, bd * 0.5);
  lidPivot.add(lidMesh);
  hitMeshes.push(lidMesh);

  const lidRib1 = new THREE.Mesh(
    new RoundedBoxGeometry(bw + 0.17, 0.32, 0.27, 2, 0.03),
    ribbonMat
  );
  lidRib1.position.set(0, 0.15, bd * 0.5);
  const lidRib2 = new THREE.Mesh(
    new RoundedBoxGeometry(0.27, 0.32, bd + 0.17, 2, 0.03),
    ribbonMat
  );
  lidRib2.position.set(0, 0.15, bd * 0.5);
  lidPivot.add(lidRib1, lidRib2);

  // Sculpted 3D Bow perched on top of the lid
  const mainBow = createSculptedBow(ribbonMat, 1.08);
  mainBow.position.set(0, 0.31, bd * 0.5);
  lidPivot.add(mainBow);
  mainBow.traverse((c) => hitMeshes.push(c));

  mainBoxGroup.add(lidPivot);

  // Warm Volumetric Golden Light Cone rising from inside the open box
  const coneTex = createLightConeTexture();
  disposableTextures.push(coneTex);
  const lightConeMat = new THREE.MeshBasicMaterial({
    map: coneTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lightCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.42, 2.75, 28, 1, true),
    lightConeMat
  );
  lightCone.position.set(0, lidBaseY + 1.1, 0);
  lightCone.rotation.x = Math.PI;
  group.add(lightCone);

  const interiorLight = new THREE.PointLight(0xffcf60, 0, 8);
  interiorLight.position.set(0, lidBaseY + 0.25, 0.2);
  group.add(interiorLight);

  // Reveal Centerpiece: Cute miniature glossy gift box + thick 3D sculpted gold text
  const revealGroup = new THREE.Group();
  revealGroup.visible = false;
  group.add(revealGroup);

  const miniBoxGroup = new THREE.Group();
  const miniBody = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.48, 0.56, 3, 0.06), boxMat);
  const miniRibMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4c430,
    metalness: 0.9,
    roughness: 0.18,
    clearcoat: 0.65,
  });
  const mRib1 = new THREE.Mesh(new RoundedBoxGeometry(0.59, 0.5, 0.11, 2, 0.02), miniRibMat);
  const mRib2 = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.5, 0.59, 2, 0.02), miniRibMat);
  const miniBow = createSculptedBow(miniRibMat, 0.42);
  miniBow.position.y = 0.25;
  miniBoxGroup.add(miniBody, mRib1, mRib2, miniBow);
  miniBoxGroup.position.set(0, -0.05, 0.15);
  revealGroup.add(miniBoxGroup);

  const textRes = createExtrudedGoldTextGroup(greetingText);
  disposableTextures.push(...textRes.textures);
  const textGroup = textRes.group;
  textGroup.position.set(0, 0.72, 0.22);
  revealGroup.add(textGroup);

  // Choreographed ~3.0s Pixar-style open timer
  let openTime = 0;

  const applyPose = (t: number, timeSec: number) => {
    // 1) Ribbon & bow untie/loosen (0.0s -> 0.75s)
    const ribbonP = easeOutCubic(timeSec / 0.75);
    ribbonGroup.scale.set(1 + ribbonP * 0.26, 1, 1 + ribbonP * 0.26);
    ribbonMat.opacity = Math.max(0, 1 - ribbonP * 1.15);
    mainBow.position.y = 0.31 + ribbonP * 0.9;
    mainBow.scale.setScalar(Math.max(0.01, 1 - ribbonP * 0.65));

    // 2) Lid pops open with springy Pixar overshoot bounce (0.50s -> 1.45s)
    const lidP = easeOutBack((timeSec - 0.5) / 0.95);
    lidPivot.rotation.x = -lidP * Math.PI * 0.72;
    lidPivot.position.y = lidBaseY + Math.max(0, lidP) * 0.22;

    // 3) Warm golden volumetric light rises from inside the open box (0.85s -> 2.15s)
    const lightP = easeOutCubic((timeSec - 0.85) / 1.1);
    lightConeMat.opacity = lightP * 0.62;
    lightCone.scale.set(0.65 + lightP * 0.45, Math.max(0.01, lightP), 0.65 + lightP * 0.45);
    interiorLight.intensity = lightP * 4.2;

    // 4) Box glides slightly down so reveal centerpiece settles cleanly in center (1.0s -> 2.5s)
    const settleP = easeOutCubic((timeSec - 1.0) / 1.3);
    mainBoxGroup.position.y = -settleP * 0.78;
    shadowPlane.scale.setScalar(1 + settleP * 0.15);

    // 5) Mini gift box + thick 3D gold text rise out and settle (1.2s -> 2.9s)
    const revealP = easeOutBack((timeSec - 1.2) / 1.35);
    revealGroup.visible = timeSec > 1.18;
    if (revealGroup.visible) {
      const clampedScale = Math.max(0.01, revealP);
      revealGroup.scale.setScalar(clampedScale);
      revealGroup.position.y = (1 - Math.min(1, revealP)) * -0.95;

      // Gentle Pixar bob & rotate once settled
      miniBoxGroup.position.y = -0.05 + Math.sin(t * 2.1) * 0.08;
      miniBoxGroup.rotation.y = t * 0.75;
      textGroup.position.y = 0.76 + Math.sin(t * 1.45 + 0.6) * 0.045;
      textGroup.rotation.y = Math.sin(t * 0.6) * 0.1;
    }

    // Subtle idle anticipation wobble while closed
    if (timeSec <= 0.01) {
      mainBoxGroup.rotation.y = Math.sin(t * 0.75) * 0.16;
      mainBoxGroup.position.y = Math.sin(t * 1.6) * 0.03;
    } else {
      mainBoxGroup.rotation.y += (0 - mainBoxGroup.rotation.y) * 0.08;
    }
  };

  applyPose(0, 0);

  return {
    group,
    hitMeshes,
    backdropHex,
    update(t: number, dt: number, isOpened: boolean) {
      if (isOpened) {
        openTime = Math.min(3.2, openTime + dt);
      } else {
        openTime = Math.max(0, openTime - dt * 2.4);
      }
      applyPose(t, openTime);
    },
    resetImmediate() {
      openTime = 0;
      applyPose(0, 0);
    },
    dispose() {
      for (const tex of disposableTextures) tex.dispose();
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    },
  };
}
