import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  AvatarConfig,
  NearbyInteractable,
  PlayerPositionState,
  RemotePlayer,
  ToolId,
} from '../types/game';
import { TOOL_MAP } from '../data/workshopData';
import { animateCharacter, buildStudentAvatar, type ArticulatedCharacter } from '../three/avatarBuilder';
import { buildWorkshopWorld, type AABB, type WorkshopWorld } from '../three/workshopScene';
import { soundEngine } from '../utils/audio';
import { disposeObject3D, isSoftwareGl, scheduleAfterDraw } from '../utils/webgl';

// Pre-allocated math helpers (zero GC inside animation loop)
const _moveVec = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camLook = new THREE.Vector3();

export type CameraMode = 'normal' | 'high' | 'close';

interface WorkshopViewport3DProps {
  playerName: string;
  avatar: AvatarConfig;
  discoveredTools: ToolId[];
  unlockedMission: number;
  paused: boolean;
  modalOpen: boolean;
  cameraMode: CameraMode;
  joystickRef: React.MutableRefObject<{ x: number; y: number }>;
  remotePlayersRef: React.MutableRefObject<Map<string, RemotePlayer>>;
  onSceneReady: () => void;
  onNearbyChange: (nearby: NearbyInteractable | null) => void;
  onInteract: (target: NearbyInteractable) => void;
  onPlayerMove: (pos: PlayerPositionState, isMoving: boolean) => void;
}

interface RemoteAvatarRuntime {
  rig: ArticulatedCharacter;
  avatarSignature: string;
  targetX: number;
  targetZ: number;
  targetRotY: number;
  isMoving: boolean;
}

function collidesWithAny(x: number, z: number, radius: number, colliders: AABB[]): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
      return true;
    }
  }
  return false;
}

function shortestAngleDelta(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export default function WorkshopViewport3D({
  playerName,
  avatar,
  discoveredTools,
  unlockedMission,
  paused,
  modalOpen,
  cameraMode,
  joystickRef,
  remotePlayersRef,
  onSceneReady,
  onNearbyChange,
  onInteract,
  onPlayerMove,
}: WorkshopViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Sync latest React props into refs so WebGL scene never re-initializes on UI updates
  const discoveredSetRef = useRef<Set<ToolId>>(new Set(discoveredTools));
  const unlockedMissionRef = useRef(unlockedMission);
  const pausedRef = useRef(paused);
  const modalOpenRef = useRef(modalOpen);
  const cameraModeRef = useRef<CameraMode>(cameraMode);
  const nearbyRef = useRef<NearbyInteractable | null>(null);

  const callbacksRef = useRef({
    onSceneReady,
    onNearbyChange,
    onInteract,
    onPlayerMove,
  });
  callbacksRef.current = { onSceneReady, onNearbyChange, onInteract, onPlayerMove };

  useEffect(() => {
    discoveredSetRef.current = new Set(discoveredTools);
  }, [discoveredTools]);

  useEffect(() => {
    unlockedMissionRef.current = unlockedMission;
  }, [unlockedMission]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    modalOpenRef.current = modalOpen;
  }, [modalOpen]);

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  // Ref for player avatar group so we can update appearance without resetting position
  const playerHolderRef = useRef<THREE.Group | null>(null);
  const playerRigRef = useRef<ArticulatedCharacter | null>(null);

  useEffect(() => {
    const holder = playerHolderRef.current;
    if (!holder) return;
    while (holder.children.length > 0) {
      const ch = holder.children[0];
      holder.remove(ch);
      disposeObject3D(ch);
    }
    const rig = buildStudentAvatar(avatar, playerName || 'นักเรียน ม.1', 'คุณ', true);
    holder.add(rig.root);
    playerRigRef.current = rig;
  }, [avatar, playerName]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dbeafe');
    scene.fog = new THREE.Fog('#dbeafe', 36, 78);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(54, w / h, 0.1, 100);
    camera.position.set(0, 5.4, 11.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    // Mandatory studio environment map via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Balanced 3-point + Hemisphere lighting rig
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0xd6d3d1, 0.85);
    hemi.position.set(0, 14, 0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.45);
    keyLight.position.set(9, 15, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -15;
    keyLight.shadow.camera.right = 15;
    keyLight.shadow.camera.top = 15;
    keyLight.shadow.camera.bottom = -15;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
    fillLight.position.set(-10, 8, -7);
    scene.add(fillLight);

    // Build 3D Workshop World
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const world: WorkshopWorld = buildWorkshopWorld(maxAniso);
    scene.add(world.group);

    // Player root container
    const playerRoot = new THREE.Group();
    playerRoot.position.set(0, 0, 5.8);
    playerRoot.rotation.y = Math.PI; // Facing north toward Teacher & workbenches
    scene.add(playerRoot);

    const playerHolder = new THREE.Group();
    playerRoot.add(playerHolder);
    playerHolderRef.current = playerHolder;

    const initialRig = buildStudentAvatar(avatar, playerName || 'นักเรียน ม.1', 'คุณ', true);
    playerHolder.add(initialRig.root);
    playerRigRef.current = initialRig;

    // Remote multiplayer classmates group
    const remoteGroup = new THREE.Group();
    scene.add(remoteGroup);
    const remoteRigs = new Map<string, RemoteAvatarRuntime>();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Keyboard input handling
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore keys when typing in inputs
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      keys[e.code] = true;

      if (e.code === 'KeyE' && !pausedRef.current && !modalOpenRef.current) {
        if (nearbyRef.current) {
          soundEngine.playClick();
          callbacksRef.current.onInteract(nearbyRef.current);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    const onBlur = () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    // Notify React that 3D scene is ready
    callbacksRef.current.onSceneReady();

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastHudPosTime = 0;
    let lastNearbyKey = '';

    const syncRemotePlayers = (dt: number, elapsed: number) => {
      const latestMap = remotePlayersRef.current;

      // Remove disconnected players
      for (const [id, rt] of remoteRigs.entries()) {
        if (!latestMap.has(id)) {
          remoteGroup.remove(rt.rig.root);
          disposeObject3D(rt.rig.root);
          remoteRigs.delete(id);
        }
      }

      // Add or update active players
      for (const [id, rp] of latestMap.entries()) {
        const sig = JSON.stringify(rp.avatar) + '|' + rp.name;
        let rt = remoteRigs.get(id);
        if (!rt || rt.avatarSignature !== sig) {
          if (rt) {
            remoteGroup.remove(rt.rig.root);
            disposeObject3D(rt.rig.root);
          }
          const rig = buildStudentAvatar(rp.avatar, rp.name, `ด่าน ${rp.currentMission}`, true);
          rig.root.position.set(rp.x, 0, rp.z);
          rig.root.rotation.y = rp.rotY;
          remoteGroup.add(rig.root);
          rt = {
            rig,
            avatarSignature: sig,
            targetX: rp.x,
            targetZ: rp.z,
            targetRotY: rp.rotY,
            isMoving: rp.isMoving,
          };
          remoteRigs.set(id, rt);
        } else {
          rt.targetX = rp.x;
          rt.targetZ = rp.z;
          rt.targetRotY = rp.rotY;
          rt.isMoving = rp.isMoving;
        }

        // Smoothly damp remote avatar position & yaw
        rt.rig.root.position.x = THREE.MathUtils.damp(rt.rig.root.position.x, rt.targetX, 9, dt);
        rt.rig.root.position.z = THREE.MathUtils.damp(rt.rig.root.position.z, rt.targetZ, 9, dt);
        const dyaw = shortestAngleDelta(rt.rig.root.rotation.y, rt.targetRotY);
        rt.rig.root.rotation.y += dyaw * (1 - Math.exp(-10 * dt));

        animateCharacter(rt.rig, dt, elapsed, rt.isMoving);
      }
    };

    const tick = () => {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!pausedRef.current) {
        let isMoving = false;

        // Movement input (disabled while a modal is open)
        if (!modalOpenRef.current) {
          let inputX = 0;
          let inputZ = 0;
          if (keys['KeyW'] || keys['ArrowUp']) inputZ -= 1;
          if (keys['KeyS'] || keys['ArrowDown']) inputZ += 1;
          if (keys['KeyA'] || keys['ArrowLeft']) inputX -= 1;
          if (keys['KeyD'] || keys['ArrowRight']) inputX += 1;

          // Blend mobile virtual joystick
          if (Math.abs(joystickRef.current.x) > 0.08 || Math.abs(joystickRef.current.y) > 0.08) {
            inputX += joystickRef.current.x;
            inputZ += joystickRef.current.y;
          }

          _moveVec.set(inputX, 0, inputZ);
          if (_moveVec.lengthSq() > 0.01) {
            if (_moveVec.length() > 1) _moveVec.normalize();
            const speed = 5.4;
            const dx = _moveVec.x * speed * dt;
            const dz = _moveVec.z * speed * dt;
            const radius = 0.42;

            const nextX = THREE.MathUtils.clamp(
              playerRoot.position.x + dx,
              world.bounds.minX,
              world.bounds.maxX
            );
            if (!collidesWithAny(nextX, playerRoot.position.z, radius, world.colliders)) {
              playerRoot.position.x = nextX;
            }

            const nextZ = THREE.MathUtils.clamp(
              playerRoot.position.z + dz,
              world.bounds.minZ,
              world.bounds.maxZ
            );
            if (!collidesWithAny(playerRoot.position.x, nextZ, radius, world.colliders)) {
              playerRoot.position.z = nextZ;
            }

            const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
            playerRoot.rotation.y += shortestAngleDelta(playerRoot.rotation.y, targetYaw) * (1 - Math.exp(-12 * dt));
            isMoving = true;
            soundEngine.playFootstep();
          }
        }

        // Animate local student character
        if (playerRigRef.current) {
          animateCharacter(playerRigRef.current, dt, elapsed, isMoving);
        }

        // Animate Teacher NPC (friendly idle & gentle waving right hand)
        animateCharacter(world.teacherRig, dt, elapsed, false);
        world.teacherRig.rightArm.rotation.z = -0.35 + Math.sin(elapsed * 3.1) * 0.14;

        // Animate 8 3D tool stations & color-code discovered vs undiscovered
        const discoveredSet = discoveredSetRef.current;
        for (let i = 0; i < world.toolStations.length; i++) {
          const st = world.toolStations[i];
          st.toolGroup.rotation.y += dt * 0.85;
          st.toolGroup.position.y = st.baseY + Math.sin(elapsed * 2.2 + i) * 0.07;
          st.beaconMesh.rotation.y = elapsed * 1.6 + i;
          st.beaconMesh.position.y = 2.38 + Math.sin(elapsed * 2.5 + i) * 0.06;

          const done = discoveredSet.has(st.id);
          const targetColor = done ? 0x059669 : 0xf59e0b;
          if (st.ringMat.color.getHex() !== targetColor) {
            st.ringMat.color.setHex(targetColor);
            const bm = st.beaconMesh.material as THREE.MeshStandardMaterial;
            bm.color.setHex(targetColor);
            bm.emissive.setHex(targetColor);
          }
        }

        // Practice bench ring color based on Mission 3 unlock
        world.practiceRingMat.color.setHex(unlockedMissionRef.current >= 3 ? 0x0284c7 : 0x64748b);

        // Update remote multiplayer classmates
        syncRemotePlayers(dt, elapsed);

        // Proximity detection for Tools, Teacher NPC, Practice Workbench, Safety Board
        let closest: NearbyInteractable | null = null;
        const px = playerRoot.position.x;
        const pz = playerRoot.position.z;

        for (let i = 0; i < world.toolStations.length; i++) {
          const st = world.toolStations[i];
          const dist = Math.hypot(px - st.position.x, pz - st.position.z);
          if (dist < 2.6 && (!closest || dist < closest.distance)) {
            const info = TOOL_MAP[st.id];
            closest = {
              type: 'tool',
              id: st.id,
              label: info.nameTh,
              sublabel: discoveredSet.has(st.id) ? 'ดูข้อมูลและหมุนโมเดล 3 มิติ' : 'สำรวจเครื่องมือ (+10 คะแนน)',
              distance: dist,
            };
          }
        }

        const teacherDist = Math.hypot(px - world.teacherPos.x, pz - world.teacherPos.z);
        if (teacherDist < 2.9 && (!closest || teacherDist < closest.distance)) {
          closest = {
            type: 'teacher',
            id: 'teacher',
            label: 'ครูช่าง (NPC)',
            sublabel: 'รับคำแนะนำภารกิจและหลักความปลอดภัย',
            distance: teacherDist,
          };
        }

        const benchDist = Math.hypot(px - world.practiceBenchPos.x, pz - world.practiceBenchPos.z);
        if (benchDist < 3.0 && (!closest || benchDist < closest.distance)) {
          closest = {
            type: 'workbench',
            id: 'workbench',
            label: 'โต๊ะฝึกปฏิบัติงานช่าง',
            sublabel:
              unlockedMissionRef.current >= 3
                ? 'ทำภารกิจที่ 3: เลือกเครื่องมือให้เหมาะกับงาน'
                : 'ปลดล็อกเมื่อผ่านภารกิจที่ 2',
            distance: benchDist,
          };
        }

        const safetyDist = Math.hypot(px - world.safetyBoardPos.x, pz - world.safetyBoardPos.z);
        if (safetyDist < 2.6 && (!closest || safetyDist < closest.distance)) {
          closest = {
            type: 'safetyboard',
            id: 'safetyboard',
            label: 'ป้ายกฎความปลอดภัย 6 ข้อ',
            sublabel: 'อ่านหลักการใช้เครื่องมือช่างอย่างปลอดภัย',
            distance: safetyDist,
          };
        }

        const nextKey = closest ? `${closest.type}:${closest.id}:${closest.sublabel}` : '';
        if (nextKey !== lastNearbyKey) {
          lastNearbyKey = nextKey;
          nearbyRef.current = closest;
          callbacksRef.current.onNearbyChange(closest);
        }

        // Smooth Third-Person Chase Camera with exponential damping (unobstructed in all 3 modes)
        const mode = cameraModeRef.current;
        const camHeight = mode === 'high' ? 9.0 : mode === 'close' ? 3.3 : 5.4;
        const camBack = mode === 'high' ? 8.2 : mode === 'close' ? 4.3 : 6.0;

        _camDesired.set(
          THREE.MathUtils.clamp(playerRoot.position.x * 0.9, -10.8, 10.8),
          camHeight,
          THREE.MathUtils.clamp(playerRoot.position.z + camBack, -4.5, 14.8)
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 6.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 6.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 6.5, dt);

        _camLook.set(playerRoot.position.x, 1.35, playerRoot.position.z - 0.6);
        camera.lookAt(_camLook);

        // Emit position to HUD minimap & multiplayer at ~15Hz
        const now = performance.now();
        if (now - lastHudPosTime > 65) {
          lastHudPosTime = now;
          callbacksRef.current.onPlayerMove(
            {
              x: playerRoot.position.x,
              z: playerRoot.position.z,
              rotY: playerRoot.rotation.y,
            },
            isMoving
          );
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          frameId = id;
        }, 80);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      playerHolderRef.current = null;
      playerRigRef.current = null;
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/90 text-white p-6">
          <div className="max-w-md text-center space-y-2">
            <h3 className="text-xl font-bold">กำลังกู้คืนระบบกราฟิก 3 มิติ...</h3>
            <p className="text-sm text-slate-300">
              เบราว์เซอร์พักการทำงานของ WebGL ชั่วคราว กรุณารอสักครู่หรือรีเฟรชหน้าเว็บหากฉากไม่แสดงผล
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
