import * as THREE from 'three';
import type { AvatarConfig } from '../types/game';
import { createContactShadowTexture, createNametagTexture } from './textures';

export interface ArticulatedCharacter {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  headGroup: THREE.Group;
  walkCycle: number;
}

/**
 * Builds an articulated 3D Cartoon M.1 Student Avatar grounded at y = 0.
 */
export function buildStudentAvatar(
  config: AvatarConfig,
  displayName?: string,
  subtitle?: string,
  includeContactShadow = true
): ArticulatedCharacter {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({
    color: config.skinTone,
    roughness: 0.68,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: config.shirtColor,
    roughness: 0.72,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.78,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.55,
    metalness: 0.05,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.85,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: config.hairColor,
    roughness: 0.65,
    metalness: 0.05,
  });

  if (includeContactShadow) {
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.05),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.6,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.015;
    root.add(shadowPlane);
  }

  // Legs (pivot at hip y = 0.56)
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.56, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.3, 6, 12), pantsMat);
    upper.position.y = -0.22;
    legPivot.add(upper);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.3), shoeMat);
    shoe.position.set(0, -0.49, 0.05);
    legPivot.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.31), soleMat);
    sole.position.set(0, -0.545, 0.05);
    legPivot.add(sole);

    return legPivot;
  };

  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso (workshop polo / student uniform)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.3), shirtMat);
  torso.position.set(0, 0.86, 0);
  bodyGroup.add(torso);

  // White collar & workshop apron strap accent
  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.08, 0.31),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 })
  );
  collar.position.set(0, 1.13, 0);
  bodyGroup.add(collar);

  const pocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.12, 0.02),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })
  );
  pocket.position.set(0.13, 0.92, 0.155);
  bodyGroup.add(pocket);

  // Belt
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(0.535, 0.065, 0.315),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 })
  );
  belt.position.set(0, 0.58, 0);
  bodyGroup.add(belt);

  // Arms (pivot at shoulder y = 1.08)
  const makeArm = (xOffset: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.08, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.075, 0.22, 12), shirtMat);
    sleeve.position.y = -0.09;
    armPivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 6, 10), skinMat);
    forearm.position.y = -0.3;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), skinMat);
    hand.position.y = -0.45;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArm = makeArm(-0.34);
  const rightArm = makeArm(0.34);
  bodyGroup.add(leftArm, rightArm);

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 12), skinMat);
  neck.position.y = -0.04;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 18), skinMat);
  head.position.y = 0.2;
  headGroup.add(head);

  // Ears
  [-0.24, 0.24].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
    ear.position.set(ex, 0.19, 0);
    headGroup.add(ear);
  });

  // Cartoon eyes & smile
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), eyeMat);
    eye.position.set(ex, 0.22, 0.215);
    headGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), highlightMat);
    glint.position.set(ex + 0.01, 0.23, 0.242);
    headGroup.add(glint);
  });

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.011, 8, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#9f1239', roughness: 0.5 })
  );
  smile.position.set(0, 0.135, 0.225);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  // Hair styles (4 distinct styles)
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  // Base cap hair
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.258, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 0.22;
  hairGroup.add(hairCap);

  if (config.hairStyle === 'short') {
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.1), hairMat);
    bangs.position.set(0, 0.35, 0.18);
    hairGroup.add(bangs);
  } else if (config.hairStyle === 'bob') {
    [-0.22, 0.22].forEach((sx) => {
      const sideLock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.24), hairMat);
      sideLock.position.set(sx, 0.16, -0.02);
      hairGroup.add(sideLock);
    });
    const backBob = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.28, 0.14), hairMat);
    backBob.position.set(0, 0.16, -0.18);
    hairGroup.add(backBob);
  } else if (config.hairStyle === 'parted') {
    const swoopL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hairMat);
    swoopL.scale.set(1.2, 0.65, 0.9);
    swoopL.position.set(-0.1, 0.38, 0.14);
    hairGroup.add(swoopL);

    const swoopR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), hairMat);
    swoopR.scale.set(1.1, 0.6, 0.85);
    swoopR.position.set(0.12, 0.37, 0.13);
    hairGroup.add(swoopR);
  } else if (config.hairStyle === 'ponytail') {
    const backBun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), hairMat);
    backBun.position.set(0, 0.26, -0.27);
    hairGroup.add(backBun);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 12), hairMat);
    tail.position.set(0, 0.1, -0.32);
    tail.rotation.x = 0.28;
    hairGroup.add(tail);

    const tie = new THREE.Mesh(
      new THREE.TorusGeometry(0.06, 0.018, 8, 12),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 })
    );
    tie.position.set(0, 0.25, -0.24);
    hairGroup.add(tie);
  }

  // Optional Safety Hard Hat (หมวกนิรภัย)
  if (config.hasHelmet) {
    const helmetMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.28,
      metalness: 0.12,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.285, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      helmetMat
    );
    dome.position.y = 0.27;
    headGroup.add(dome);

    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.42), helmetMat);
    rib.position.set(0, 0.53, 0);
    headGroup.add(rib);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.31, 0.032, 20), helmetMat);
    brim.scale.set(1, 1, 1.15);
    brim.position.set(0, 0.28, 0.04);
    headGroup.add(brim);

    // Front safety stripe
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.05, 0.04),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 })
    );
    stripe.position.set(0, 0.38, 0.26);
    headGroup.add(stripe);
  }

  // Optional Safety Goggles (แว่นตานิรภัย)
  if (config.hasGoggles) {
    const frameMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35, metalness: 0.2 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.58,
      roughness: 0.12,
      metalness: 0.2,
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.115, 0.07), frameMat);
    frame.position.set(0, 0.225, 0.22);
    headGroup.add(frame);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.082, 0.082), lensMat);
    lens.position.set(0, 0.225, 0.228);
    headGroup.add(lens);

    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.245, 0.016, 8, 22),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 })
    );
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.225, 0);
    headGroup.add(strap);
  }

  // Enable shadows on all meshes
  bodyGroup.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  // Floating Name Sprite
  if (displayName) {
    const spriteMat = new THREE.SpriteMaterial({
      map: createNametagTexture(displayName, subtitle, config.shirtColor),
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set(0, config.hasHelmet ? 2.15 : 2.02, 0);
    sprite.scale.set(1.55, subtitle ? 0.46 : 0.34, 1);
    sprite.renderOrder = 20;
    root.add(sprite);
  }

  return {
    root,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    walkCycle: 0,
  };
}

/**
 * Builds the 3D Cartoon Workshop Teacher NPC with lab coat, glasses, and clipboard.
 */
export function buildTeacherNPC(): ArticulatedCharacter {
  const rig = buildStudentAvatar(
    {
      hairStyle: 'parted',
      hairColor: '#334155',
      skinTone: '#efc39b',
      shirtColor: '#f8fafc',
      hasHelmet: false,
      hasGoggles: false,
    },
    'ครูช่าง (NPC)',
    'กด [E] เพื่อขอคำแนะนำ',
    true
  );

  // Scale slightly taller than M.1 students
  rig.bodyGroup.scale.set(1.12, 1.16, 1.12);

  // Add blue workshop tie & coat lapels
  const tie = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.34, 0.03),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.55 })
  );
  tie.position.set(0, 0.92, 0.16);
  rig.bodyGroup.add(tie);

  // Teacher spectacles
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.6, roughness: 0.3 });
  [-0.085, 0.085].forEach((x) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 8, 16), glassMat);
    rim.position.set(x, 0.22, 0.245);
    rig.headGroup.add(rim);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.015, 0.015), glassMat);
  bridge.position.set(0, 0.22, 0.245);
  rig.headGroup.add(bridge);

  // Clipboard in left hand
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.32, 0.025),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7 })
  );
  board.position.set(0, -0.42, 0.14);
  board.rotation.x = -0.5;
  rig.leftArm.add(board);

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.26, 0.01),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 })
  );
  paper.position.set(0, -0.41, 0.155);
  paper.rotation.x = -0.5;
  rig.leftArm.add(paper);

  return rig;
}

/**
 * Animates walking swing vs breathing idle on any ArticulatedCharacter.
 */
export function animateCharacter(
  rig: ArticulatedCharacter,
  dt: number,
  elapsed: number,
  isMoving: boolean
): void {
  if (isMoving) {
    rig.walkCycle += dt * 9.5;
    const swing = Math.sin(rig.walkCycle) * 0.62;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.75;
    rig.rightArm.rotation.x = swing * 0.75;
    rig.bodyGroup.position.y = Math.abs(Math.sin(rig.walkCycle)) * 0.06;
  } else {
    const damp = 1 - Math.exp(-10 * dt);
    rig.leftLeg.rotation.x *= 1 - damp;
    rig.rightLeg.rotation.x *= 1 - damp;
    rig.leftArm.rotation.x *= 1 - damp;
    rig.rightArm.rotation.x *= 1 - damp;
    rig.bodyGroup.position.y = Math.sin(elapsed * 2.4) * 0.018;
  }
}
