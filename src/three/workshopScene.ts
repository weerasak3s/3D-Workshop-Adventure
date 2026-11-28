import * as THREE from 'three';
import { WORKSHOP_TOOLS } from '../data/workshopData';
import type { ToolId } from '../types/game';
import {
  createBannerSignTexture,
  createContactShadowTexture,
  createNametagTexture,
  createPegboardTexture,
  createSafetySignTexture,
  createWoodTexture,
  createWorkshopFloorTexture,
} from './textures';
import { createToolModel } from './toolModels';
import { buildTeacherNPC, type ArticulatedCharacter } from './avatarBuilder';

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ToolStationRuntime {
  id: ToolId;
  position: THREE.Vector3;
  toolGroup: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  beaconMesh: THREE.Mesh;
  baseY: number;
}

export interface WorkshopWorld {
  group: THREE.Group;
  colliders: AABB[];
  toolStations: ToolStationRuntime[];
  teacherRig: ArticulatedCharacter;
  teacherPos: THREE.Vector3;
  practiceBenchPos: THREE.Vector3;
  practiceRingMat: THREE.MeshBasicMaterial;
  safetyBoardPos: THREE.Vector3;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

/**
 * Builds the complete sunlit 3D Cartoon Workshop environment with workbenches,
 * pegboards, storage cabinets, safety signboards, Teacher NPC, and 8 3D tool stations.
 */
export function buildWorkshopWorld(anisotropy = 8): WorkshopWorld {
  const group = new THREE.Group();
  const colliders: AABB[] = [];
  const toolStations: ToolStationRuntime[] = [];

  const roomW = 24;
  const roomD = 20;
  const wallH = 6.2;

  const woodTex = createWoodTexture('#d89c5b', '#a86b2d', anisotropy);
  const floorTex = createWorkshopFloorTexture(anisotropy);
  const pegTex = createPegboardTexture(anisotropy);
  const contactTex = createContactShadowTexture();

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68, metalness: 0.05 });
  const steelFrameMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.65 });
  const cabinetBlueMat = new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.45, metalness: 0.35 });
  const wallMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.FrontSide,
  });
  const dadoMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.FrontSide,
  });

  // 1. Workshop Floor + subtle exterior plinth edge so cutaway South edge looks crisp
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.65, metalness: 0.08 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const floorBase = new THREE.Mesh(
    new THREE.BoxGeometry(roomW + 0.4, 0.35, roomD + 0.4),
    steelFrameMat
  );
  floorBase.position.set(0, -0.185, 0);
  group.add(floorBase);

  // Low South architectural floor curb (height 0.22m - never blocks camera)
  const southCurb = new THREE.Mesh(
    new THREE.BoxGeometry(roomW + 0.2, 0.22, 0.2),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.6, metalness: 0.2 })
  );
  southCurb.position.set(0, 0.11, roomD / 2 + 0.05);
  group.add(southCurb);

  // Safety walkway amber border strip around central work zone (offset +0.02 Y to prevent Z-fighting)
  const walkwayBorder = new THREE.Mesh(
    new THREE.RingGeometry(4.1, 4.28, 4),
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  walkwayBorder.rotation.x = -Math.PI / 2;
  walkwayBorder.rotation.z = Math.PI / 4;
  walkwayBorder.position.set(0, 0.02, 2.3);
  walkwayBorder.receiveShadow = true;
  group.add(walkwayBorder);

  // 2. Inward-facing single-sided walls (backface-culled from outside so camera is NEVER blocked!)
  const addInwardWall = (
    w: number,
    h: number,
    x: number,
    z: number,
    rotY: number,
    inwardX: number,
    inwardZ: number
  ) => {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    wall.position.set(x, h / 2, z);
    wall.rotation.y = rotY;
    wall.receiveShadow = true;
    group.add(wall);

    // Lower painted wainscot strip offset slightly inward to avoid Z-fighting
    const dado = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.3), dadoMat);
    dado.position.set(x + inwardX * 0.02, 0.65, z + inwardZ * 0.02);
    dado.rotation.y = rotY;
    dado.receiveShadow = true;
    group.add(dado);
  };

  // North wall (faces +Z into room)
  addInwardWall(roomW, wallH, 0, -roomD / 2, 0, 0, 1);
  // South wall (faces -Z into room -> 100% transparent when camera looks from +Z!)
  addInwardWall(roomW, wallH, 0, roomD / 2, Math.PI, 0, -1);
  // West wall (faces +X into room)
  addInwardWall(roomD, wallH, -roomW / 2, 0, Math.PI / 2, 1, 0);
  // East wall (faces -X into room)
  addInwardWall(roomD, wallH, roomW / 2, 0, -Math.PI / 2, -1, 0);

  // Bright modern windows mounted flush inward on West & East walls (single-sided)
  const windowFrameMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.42,
    metalness: 0.65,
    side: THREE.FrontSide,
  });
  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#bae6fd',
    emissiveIntensity: 0.38,
    roughness: 0.15,
    metalness: 0.1,
    side: THREE.FrontSide,
  });
  [-4.5, 1.5, 6.2].forEach((zPos) => {
    // West wall windows (facing +X)
    const wFrame = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), windowFrameMat);
    wFrame.position.set(-roomW / 2 + 0.03, 3.8, zPos);
    wFrame.rotation.y = Math.PI / 2;
    group.add(wFrame);

    const wGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 1.95), windowGlassMat);
    wGlass.position.set(-roomW / 2 + 0.05, 3.8, zPos);
    wGlass.rotation.y = Math.PI / 2;
    group.add(wGlass);

    // East wall windows (facing -X)
    const eFrame = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), windowFrameMat);
    eFrame.position.set(roomW / 2 - 0.03, 3.8, zPos);
    eFrame.rotation.y = -Math.PI / 2;
    group.add(eFrame);

    const eGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 1.95), windowGlassMat);
    eGlass.position.set(roomW / 2 - 0.05, 3.8, zPos);
    eGlass.rotation.y = -Math.PI / 2;
    group.add(eGlass);
  });

  // Overhead industrial ceiling trusses positioned along North ceiling only (never blocks camera)
  [-7.2, -2.8].forEach((zPos) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.6, 0.22, 0.24), steelFrameMat);
    beam.position.set(0, wallH - 0.18, zPos);
    group.add(beam);

    [-6, 0, 6].forEach((xPos) => {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.08, 0.28),
        new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: '#fef9c3',
          emissiveIntensity: 0.75,
          roughness: 0.2,
        })
      );
      lamp.position.set(xPos, wallH - 0.32, zPos);
      group.add(lamp);
    });
  });

  // 3. North Wall Welcome Banner & Safety Rules Signboard
  const bannerSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 1.8, 0.12),
    new THREE.MeshStandardMaterial({
      map: createBannerSignTexture(
        '3D WORKSHOP ADVENTURE',
        'ห้องปฏิบัติการงานช่าง ม.1 • รายวิชาการออกแบบและเทคโนโลยี',
        '#0284c7',
        anisotropy
      ),
      roughness: 0.45,
    })
  );
  bannerSign.position.set(0, 4.4, -roomD / 2 + 0.12);
  group.add(bannerSign);

  const safetyBoardPos = new THREE.Vector3(-6.2, 0, -roomD / 2 + 1.3);
  const safetyBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 2.75, 0.14),
    new THREE.MeshStandardMaterial({
      map: createSafetySignTexture(anisotropy),
      roughness: 0.4,
    })
  );
  safetyBoard.position.set(-6.2, 2.65, -roomD / 2 + 0.12);
  group.add(safetyBoard);

  // Right-side wall Pegboard Display
  const pegMat = new THREE.MeshStandardMaterial({ map: pegTex, roughness: 0.65, metalness: 0.35 });
  const pegBoardNorth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.4, 0.14), pegMat);
  pegBoardNorth.position.set(6.2, 2.65, -roomD / 2 + 0.12);
  group.add(pegBoardNorth);

  // Decorative pegboard frame border
  const pegFrame = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.6, 0.08), steelFrameMat);
  pegFrame.position.set(6.2, 2.65, -roomD / 2 + 0.08);
  group.add(pegFrame);

  // 4. Storage Cabinets (ตู้เก็บอุปกรณ์) at North corners & low tool chests at South corners
  const addStorageCabinet = (x: number, z: number, rotY: number) => {
    const cab = new THREE.Group();
    cab.position.set(x, 0, z);
    cab.rotation.y = rotY;

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.5, 0.9), cabinetBlueMat);
    body.position.y = 1.25;
    body.castShadow = true;
    body.receiveShadow = true;
    cab.add(body);

    // 2 doors + handles
    [-0.48, 0.48].forEach((dx) => {
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 2.28, 0.05),
        new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.42, metalness: 0.3 })
      );
      door.position.set(dx, 1.25, 0.46);
      cab.add(door);

      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.28, 0.08),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.22 })
      );
      handle.position.set(dx * 0.22, 1.28, 0.51);
      cab.add(handle);
    });

    // Amber top trim
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(2.06, 0.1, 0.96),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 })
    );
    trim.position.y = 2.52;
    cab.add(trim);

    group.add(cab);
    colliders.push({
      minX: x - 1.2,
      maxX: x + 1.2,
      minZ: z - 0.75,
      maxZ: z + 0.75,
    });
  };

  const addLowToolChest = (x: number, z: number) => {
    const chest = new THREE.Group();
    chest.position.set(x, 0, z);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.86, 0.82),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42, metalness: 0.3 })
    );
    body.position.y = 0.43;
    body.castShadow = true;
    body.receiveShadow = true;
    chest.add(body);

    const topMat = new THREE.Mesh(
      new THREE.BoxGeometry(1.64, 0.06, 0.86),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 })
    );
    topMat.position.y = 0.88;
    chest.add(topMat);

    group.add(chest);
    colliders.push({
      minX: x - 1.0,
      maxX: x + 1.0,
      minZ: z - 0.65,
      maxZ: z + 0.65,
    });
  };

  addStorageCabinet(-10.1, -8.8, 0);
  addStorageCabinet(10.1, -8.8, 0);
  addLowToolChest(-10.3, 8.7);
  addLowToolChest(10.3, 8.7);

  // 5. Helper to build a solid Workshop Workbench (โต๊ะปฏิบัติงานช่าง)
  const addWorkbench = (x: number, z: number, w = 2.6, d = 1.3, hasVise = true) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);

    // Contact shadow
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 0.5, d + 0.5),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.48 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.012;
    bench.add(sh);

    // 4 steel legs
    const lx = w / 2 - 0.15;
    const lz = d / 2 - 0.15;
    [
      [-lx, -lz],
      [lx, -lz],
      [-lx, lz],
      [lx, lz],
    ].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.11), steelFrameMat);
      leg.position.set(px, 0.46, pz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      bench.add(leg);
    });

    // Lower storage shelf
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.25, 0.06, d - 0.25), steelFrameMat);
    shelf.position.y = 0.26;
    shelf.receiveShadow = true;
    bench.add(shelf);

    // Thick warm butcher-block wooden top
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), woodMat);
    top.position.y = 0.96;
    top.castShadow = true;
    top.receiveShadow = true;
    bench.add(top);

    // Optional bench vise on corner
    if (hasVise) {
      const viseBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.16, 0.22),
        new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.6, roughness: 0.35 })
      );
      viseBody.position.set(w / 2 - 0.24, 1.07, d / 2 - 0.12);
      bench.add(viseBody);

      const viseHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.34, 10),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.2 })
      );
      viseHandle.rotation.z = Math.PI / 2;
      viseHandle.position.set(w / 2 - 0.24, 1.06, d / 2 + 0.06);
      bench.add(viseHandle);
    }

    group.add(bench);
    colliders.push({
      minX: x - w / 2 - 0.25,
      maxX: x + w / 2 + 0.25,
      minZ: z - d / 2 - 0.25,
      maxZ: z + d / 2 + 0.25,
    });
  };

  // 6. Build all 8 Interactive Tool Stations
  WORKSHOP_TOOLS.forEach((tool) => {
    const { x, z } = tool.position;
    const isSideRack = Math.abs(x) > 8.0;

    if (isSideRack) {
      // Side Tool Rack Pedestal with pegboard backing
      const rack = new THREE.Group();
      rack.position.set(x, 0, z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.96, 1.15), steelFrameMat);
      base.position.y = 0.48;
      base.castShadow = true;
      base.receiveShadow = true;
      rack.add(base);

      const topWood = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.1, 1.24), woodMat);
      topWood.position.y = 0.99;
      topWood.castShadow = true;
      topWood.receiveShadow = true;
      rack.add(topWood);

      // Pegboard backing facing into the room
      const backOffset = x < 0 ? -0.58 : 0.58;
      const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.65, 1.24), pegMat);
      backPanel.position.set(backOffset, 1.82, 0);
      backPanel.castShadow = true;
      rack.add(backPanel);

      group.add(rack);
      colliders.push({
        minX: x - 1.0,
        maxX: x + 1.0,
        minZ: z - 0.85,
        maxZ: z + 0.85,
      });
    } else {
      // North row workbenches
      addWorkbench(x, z, 2.5, 1.35, true);
    }

    // Floating 3D Tool Model above station
    const toolGroup = createToolModel(tool.id, anisotropy);
    const baseY = 1.58;
    toolGroup.position.set(x, baseY, z);
    toolGroup.scale.setScalar(0.88);
    group.add(toolGroup);

    // Subtle ground highlight ring (amber = undiscovered, emerald = discovered)
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.32, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.025, z);
    group.add(ring);

    // Small diamond beacon above tool
    const beaconMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      })
    );
    beaconMesh.position.set(x, 2.38, z);
    group.add(beaconMesh);

    // Station Nameplate Sprite
    const labelSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createNametagTexture(tool.nameTh, tool.categoryTh, tool.accentColor),
        transparent: true,
        depthTest: false,
      })
    );
    labelSprite.position.set(x, 2.82, z);
    labelSprite.scale.set(1.9, 0.56, 1);
    labelSprite.renderOrder = 10;
    group.add(labelSprite);

    toolStations.push({
      id: tool.id,
      position: new THREE.Vector3(x, 0, z),
      toolGroup,
      ringMat,
      beaconMesh,
      baseY,
    });
  });

  // 7. Central Mission 3 Practice Workbench (โต๊ะฝึกปฏิบัติจำลอง)
  const practiceBenchPos = new THREE.Vector3(0, 0, 2.3);
  addWorkbench(practiceBenchPos.x, practiceBenchPos.z, 3.2, 1.6, true);

  // Practice wood plank + blueprint mat + hardware box on top of the central bench
  const blueprintMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.015, 0.9),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.75 })
  );
  blueprintMat.position.set(-0.35, 1.03, 2.3);
  group.add(blueprintMat);

  const practicePlank = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.09, 0.28),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7 })
  );
  practicePlank.position.set(-0.35, 1.08, 2.3);
  practicePlank.rotation.y = 0.12;
  practicePlank.castShadow = true;
  group.add(practicePlank);

  const toolbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.32, 0.36),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42, metalness: 0.3 })
  );
  toolbox.position.set(0.95, 1.18, 2.15);
  toolbox.castShadow = true;
  group.add(toolbox);

  const practiceRingMat = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const practiceRing = new THREE.Mesh(new THREE.RingGeometry(1.85, 2.02, 32), practiceRingMat);
  practiceRing.rotation.x = -Math.PI / 2;
  practiceRing.position.set(practiceBenchPos.x, 0.026, practiceBenchPos.z);
  group.add(practiceRing);

  const benchLabel = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createNametagTexture('โต๊ะฝึกปฏิบัติงานช่าง', 'ภารกิจที่ 3 • กด [E]', '#0284c7'),
      transparent: true,
      depthTest: false,
    })
  );
  benchLabel.position.set(0, 2.25, 2.3);
  benchLabel.scale.set(2.3, 0.64, 1);
  benchLabel.renderOrder = 10;
  group.add(benchLabel);

  // 8. Teacher NPC & Briefing Podium near center-north
  const teacherPos = new THREE.Vector3(0, 0, -1.6);
  const teacherRig = buildTeacherNPC();
  teacherRig.root.position.copy(teacherPos);
  teacherRig.root.rotation.y = 0; // Facing +Z toward entering student
  group.add(teacherRig.root);

  // Teacher podium desk right beside Teacher NPC
  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.65), steelFrameMat);
  podium.position.set(1.15, 0.5, -1.75);
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  const podiumTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.72), woodMat);
  podiumTop.position.set(1.15, 1.02, -1.75);
  podiumTop.castShadow = true;
  group.add(podiumTop);

  colliders.push({
    minX: -0.5,
    maxX: 1.85,
    minZ: -2.25,
    maxZ: -1.15,
  });

  // Safety board interaction ring on floor
  const safetyRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.0, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  safetyRing.rotation.x = -Math.PI / 2;
  safetyRing.position.set(safetyBoardPos.x, 0.025, safetyBoardPos.z);
  group.add(safetyRing);

  return {
    group,
    colliders,
    toolStations,
    teacherRig,
    teacherPos,
    practiceBenchPos,
    practiceRingMat,
    safetyBoardPos,
    bounds: {
      minX: -roomW / 2 + 1.0,
      maxX: roomW / 2 - 1.0,
      minZ: -roomD / 2 + 1.0,
      maxZ: roomD / 2 - 1.0,
    },
  };
}
