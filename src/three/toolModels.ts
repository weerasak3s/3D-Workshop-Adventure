import * as THREE from 'three';
import type { ToolId } from '../types/game';
import { createRulerMarkingsTexture, createTapeBladeTexture, createWoodTexture } from './textures';

/**
 * Creates composite 3-12 part procedural 3D models for all 8 workshop tools.
 * Each model is centered near origin with distinct PBR metalness/roughness values.
 */
export function createToolModel(toolId: ToolId, anisotropy = 8): THREE.Group {
  switch (toolId) {
    case 'hammer':
      return buildHammer(anisotropy);
    case 'screwdriver':
      return buildScrewdriver();
    case 'pliers':
      return buildPliers();
    case 'handsaw':
      return buildHandSaw(anisotropy);
    case 'tapemeasure':
      return buildTapeMeasure(anisotropy);
    case 'wrench':
      return buildWrench();
    case 'cutter':
      return buildCutter();
    case 'steelruler':
      return buildSteelRuler(anisotropy);
  }
}

function makeSteel(color = 0xcbd5e1, roughness = 0.24): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.88,
    roughness,
  });
}

function makeDarkSteel(color = 0x334155): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.8,
    roughness: 0.34,
  });
}

function makeRubber(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.05,
    roughness: 0.82,
  });
}

function enableShadows(group: THREE.Group): THREE.Group {
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  return group;
}

// 1. ค้อนหงอน (Claw Hammer)
function buildHammer(anisotropy: number): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#c98d4c', '#8c5522', anisotropy),
    roughness: 0.72,
    metalness: 0.04,
  });
  const headMat = makeDarkSteel(0x3f4c5e);
  const faceMat = makeSteel(0xdce3ec, 0.2);
  const gripMat = makeRubber(0x1e293b);

  // Wooden handle
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 1.15, 16), woodMat);
  handle.position.set(0, -0.15, 0);
  group.add(handle);

  // Lower rubber grip sleeve
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.078, 0.42, 16), gripMat);
  grip.position.set(0, -0.52, 0);
  group.add(grip);

  // Collar collar ring
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.068, 0.09, 16), faceMat);
  collar.position.set(0, 0.34, 0);
  group.add(collar);

  // Central hammer head block
  const headCenter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 0.16), headMat);
  headCenter.position.set(0, 0.44, 0);
  group.add(headCenter);

  // Striking neck + circular face (+X side)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.078, 0.16, 16), headMat);
  neck.rotation.z = Math.PI / 2;
  neck.position.set(0.18, 0.44, 0);
  group.add(neck);

  const strikeFace = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.06, 20), faceMat);
  strikeFace.rotation.z = Math.PI / 2;
  strikeFace.position.set(0.27, 0.44, 0);
  group.add(strikeFace);

  // Curved claw prongs (-X side)
  const clawShape = new THREE.Shape();
  clawShape.moveTo(0, 0.08);
  clawShape.quadraticCurveTo(-0.22, 0.07, -0.34, -0.14);
  clawShape.lineTo(-0.26, -0.16);
  clawShape.quadraticCurveTo(-0.16, -0.02, 0, -0.05);
  clawShape.closePath();

  const clawGeo = new THREE.ExtrudeGeometry(clawShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.01,
    bevelSegments: 2,
  });

  const leftProng = new THREE.Mesh(clawGeo, headMat);
  leftProng.position.set(-0.1, 0.44, 0.02);
  group.add(leftProng);

  const rightProng = new THREE.Mesh(clawGeo, headMat);
  rightProng.position.set(-0.1, 0.44, -0.07);
  group.add(rightProng);

  group.rotation.z = -0.25;
  return enableShadows(group);
}

// 2. ไขควง (Screwdriver)
function buildScrewdriver(): THREE.Group {
  const group = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.42,
    metalness: 0.08,
  });
  const gripMat = makeRubber(0x1e293b);
  const shaftMat = makeSteel(0xe2e8f0, 0.18);
  const tipMat = makeDarkSteel(0x334155);

  // Ergonomic fluted handle via LatheGeometry
  const pts = [
    new THREE.Vector2(0.0, -0.68),
    new THREE.Vector2(0.08, -0.66),
    new THREE.Vector2(0.115, -0.52),
    new THREE.Vector2(0.11, -0.32),
    new THREE.Vector2(0.082, -0.22),
    new THREE.Vector2(0.105, -0.12),
    new THREE.Vector2(0.07, -0.06),
    new THREE.Vector2(0.0, -0.06),
  ];
  const handle = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), handleMat);
  group.add(handle);

  // Rubber anti-slip grip stripes
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.36, 0.032), gripMat);
    stripe.position.set(Math.cos(angle) * 0.105, -0.4, Math.sin(angle) * 0.105);
    group.add(stripe);
  }

  // Yellow safety band ring
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.092, 0.045, 20),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
  );
  band.position.set(0, -0.15, 0);
  group.add(band);

  // Chrome steel shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 16), shaftMat);
  shaft.position.set(0, 0.3, 0);
  group.add(shaft);

  // Phillips (+) magnetized tip
  const tipA = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.13, 0.016), tipMat);
  tipA.position.set(0, 0.7, 0);
  group.add(tipA);

  const tipB = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.13, 0.056), tipMat);
  tipB.position.set(0, 0.7, 0);
  group.add(tipB);

  group.rotation.z = -0.35;
  return enableShadows(group);
}

// 3. คีมปากจิ้งจก (Combination Pliers)
function buildPliers(): THREE.Group {
  const group = new THREE.Group();
  const steelMat = makeSteel(0xcbd5e1, 0.25);
  const darkMat = makeDarkSteel(0x475569);
  const gripMat = makeRubber(0x0284c7);
  const accentGrip = makeRubber(0x0f172a);

  // Central pivot joint
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.09, 20), darkMat);
  pivot.rotation.x = Math.PI / 2;
  pivot.position.set(0, 0.12, 0);
  group.add(pivot);

  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.11, 16), steelMat);
  rivet.rotation.x = Math.PI / 2;
  rivet.position.set(0, 0.12, 0);
  group.add(rivet);

  // Left & Right jaws
  [-1, 1].forEach((side) => {
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.38, 0.075), steelMat);
    jaw.position.set(side * 0.058, 0.34, 0);
    jaw.rotation.z = side * 0.12;
    group.add(jaw);

    // Tapered nose tip
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.06), steelMat);
    tip.position.set(side * 0.032, 0.56, 0);
    tip.rotation.z = side * 0.05;
    group.add(tip);

    // Curved handle with TubeGeometry
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.05, 0.05, 0),
      new THREE.Vector3(side * 0.18, -0.22, 0),
      new THREE.Vector3(side * 0.22, -0.52, 0),
      new THREE.Vector3(side * 0.17, -0.76, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.055, 12, false), gripMat);
    group.add(handle);

    // Guard ring near pivot
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.02, 10, 16), accentGrip);
    guard.position.set(side * 0.11, -0.05, 0);
    guard.rotation.x = Math.PI / 2;
    group.add(guard);
  });

  group.rotation.z = 0.18;
  return enableShadows(group);
}

// 4. เลื่อยมือ (Hand Saw)
function buildHandSaw(anisotropy: number): THREE.Group {
  const group = new THREE.Group();
  const bladeMat = makeSteel(0xdbe2ea, 0.22);
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#b86e34', '#7a4116', anisotropy),
    roughness: 0.65,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.28 });

  // Tapered saw blade with zigzag teeth along bottom edge
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.55, 0.22);
  bladeShape.lineTo(0.75, 0.11);
  bladeShape.lineTo(0.75, -0.08);

  const teethCount = 18;
  const startX = 0.75;
  const endX = -0.55;
  const stepX = (startX - endX) / teethCount;
  for (let i = 0; i < teethCount; i++) {
    const xMid = startX - i * stepX - stepX * 0.5;
    const xNext = startX - (i + 1) * stepX;
    const baseY = -0.08 - (i / teethCount) * 0.1;
    bladeShape.lineTo(xMid, baseY - 0.055);
    bladeShape.lineTo(xNext, baseY);
  }
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.018,
    bevelEnabled: false,
  });
  bladeGeo.translate(0, 0, -0.009);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  group.add(blade);

  // D-shaped ergonomic wooden handle with cutout hole
  const handleShape = new THREE.Shape();
  handleShape.moveTo(-0.52, 0.26);
  handleShape.lineTo(-0.88, 0.26);
  handleShape.quadraticCurveTo(-0.98, 0.26, -0.98, 0.14);
  handleShape.lineTo(-0.96, -0.22);
  handleShape.quadraticCurveTo(-0.95, -0.32, -0.82, -0.32);
  handleShape.lineTo(-0.5, -0.24);
  handleShape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-0.68, 0.13);
  hole.lineTo(-0.84, 0.13);
  hole.lineTo(-0.84, -0.17);
  hole.lineTo(-0.68, -0.14);
  hole.closePath();
  handleShape.holes.push(hole);

  const handleGeo = new THREE.ExtrudeGeometry(handleShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 2,
  });
  handleGeo.translate(0, 0, -0.045);
  const handle = new THREE.Mesh(handleGeo, woodMat);
  group.add(handle);

  // Brass fasteners
  [-0.1, 0.04, 0.16].forEach((y) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.125, 12), brassMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(-0.57, y, 0);
    group.add(bolt);
  });

  group.position.x = 0.08;
  group.rotation.z = 0.14;
  return enableShadows(group);
}

// 5. ตลับเมตร (Tape Measure)
function buildTapeMeasure(anisotropy: number): THREE.Group {
  const group = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.1,
  });
  const bumperMat = makeRubber(0x1e293b);
  const steelMat = makeSteel(0xe2e8f0, 0.25);
  const bladeTex = createTapeBladeTexture(anisotropy);
  const bladeMat = new THREE.MeshStandardMaterial({
    map: bladeTex,
    roughness: 0.35,
    metalness: 0.2,
  });

  // Main rounded body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 24), caseMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  // Flat base for standing stability
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.24), caseMat);
  base.position.set(0.06, -0.22, 0);
  group.add(base);

  // Protective black rubber bumper ring
  const bumper = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 12, 24), bumperMat);
  group.add(bumper);

  // Center metallic badge cap
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.27, 18), bumperMat);
  badge.rotation.x = Math.PI / 2;
  group.add(badge);

  // Red thumb lock switch
  const lockBtn = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.11, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
  );
  lockBtn.position.set(0.34, 0.12, 0);
  lockBtn.rotation.z = -0.35;
  group.add(lockBtn);

  // Extended yellow steel measuring blade
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.014, 0.14), bladeMat);
  blade.position.set(0.62, -0.29, 0);
  group.add(blade);

  // Metal end hook
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.145), steelMat);
  hook.position.set(0.95, -0.33, 0);
  group.add(hook);

  // Belt clip on back
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.03), steelMat);
  clip.position.set(-0.04, 0.02, -0.155);
  group.add(clip);

  group.position.x = -0.22;
  return enableShadows(group);
}

// 6. ประแจปากตาย (Open-End Wrench)
function buildWrench(): THREE.Group {
  const group = new THREE.Group();
  const chromeMat = makeSteel(0xdbe3ed, 0.18);
  const grooveMat = makeSteel(0x94a3b8, 0.42);

  // Shaft beam
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.13, 0.065), chromeMat);
  group.add(shaft);

  // Recessed central I-beam groove
  const groove = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.065, 0.072), grooveMat);
  group.add(groove);

  // U-shaped jaw builder
  const makeJaw = (scale: number, xOffset: number, flipX: number, tilt: number) => {
    const s = new THREE.Shape();
    s.moveTo(-0.18, -0.22);
    s.lineTo(0.2, -0.22);
    s.quadraticCurveTo(0.28, -0.14, 0.26, -0.07);
    s.lineTo(0.04, -0.07);
    s.lineTo(0.04, 0.07);
    s.lineTo(0.26, 0.07);
    s.quadraticCurveTo(0.28, 0.14, 0.2, 0.22);
    s.lineTo(-0.18, 0.22);
    s.quadraticCurveTo(-0.26, 0, -0.18, -0.22);

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.075,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -0.0375);
    const mesh = new THREE.Mesh(geo, chromeMat);
    mesh.scale.set(scale * flipX, scale, 1);
    mesh.position.set(xOffset, 0, 0);
    mesh.rotation.z = tilt;
    return mesh;
  };

  group.add(makeJaw(1.0, 0.56, 1, 0.26));
  group.add(makeJaw(0.8, -0.54, -1, 0.26));

  group.rotation.z = 0.35;
  return enableShadows(group);
}

// 7. มีดคัตเตอร์ (Utility Cutter)
function buildCutter(): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    roughness: 0.4,
    metalness: 0.08,
  });
  const gripMat = makeRubber(0x0f172a);
  const railMat = makeSteel(0x94a3b8, 0.28);
  const bladeMat = makeSteel(0xf1f5f9, 0.12);

  // Main cutter casing
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.12), bodyMat);
  body.position.set(-0.12, 0, 0);
  group.add(body);

  // Anti-slip rubber grip pad
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.23, 0.075), gripMat);
  grip.position.set(-0.24, 0, 0);
  group.add(grip);

  // Back cap clip
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.21, 0.115), gripMat);
  cap.position.set(-0.62, 0, 0);
  group.add(cap);

  // Stainless steel blade guide channel
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.055), railMat);
  rail.position.set(0.32, 0, 0);
  group.add(rail);

  // Sliding thumb lock button
  const slider = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
  );
  slider.position.set(0.14, 0.12, 0);
  group.add(slider);

  // Extended snap-off blade (safely shown at short 1-segment length)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.065);
  bladeShape.lineTo(0.24, -0.065);
  bladeShape.lineTo(0.32, 0.065);
  bladeShape.lineTo(0, 0.065);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.012, bevelEnabled: false });
  bladeGeo.translate(0, 0, -0.006);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.position.set(0.48, 0, 0);
  group.add(blade);

  group.rotation.z = 0.28;
  return enableShadows(group);
}

// 8. ไม้บรรทัดเหล็ก (Steel Ruler)
function buildSteelRuler(anisotropy: number): THREE.Group {
  const group = new THREE.Group();
  const rulerTex = createRulerMarkingsTexture(anisotropy);
  const faceMat = new THREE.MeshStandardMaterial({
    map: rulerTex,
    metalness: 0.72,
    roughness: 0.28,
  });
  const edgeMat = makeSteel(0x94a3b8, 0.26);

  const ruler = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.022, 0.24), [
    edgeMat,
    edgeMat,
    faceMat,
    faceMat,
    edgeMat,
    edgeMat,
  ]);
  group.add(ruler);

  // Hanging hole rim on left end
  const holeRim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 16), makeDarkSteel(0x1e293b));
  holeRim.rotation.x = Math.PI / 2;
  holeRim.position.set(-0.62, 0.012, 0);
  group.add(holeRim);

  // Non-slip cork backing pad subtly visible underneath
  const cork = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.008, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.9, metalness: 0.02 })
  );
  cork.position.set(0, -0.014, 0);
  group.add(cork);

  group.rotation.x = 0.55;
  group.rotation.z = 0.2;
  return enableShadows(group);
}
