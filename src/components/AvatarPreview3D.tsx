import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AvatarConfig } from '../types/game';
import { buildStudentAvatar, animateCharacter, type ArticulatedCharacter } from '../three/avatarBuilder';
import { disposeObject3D, isSoftwareGl, scheduleAfterDraw } from '../utils/webgl';

interface AvatarPreview3DProps {
  avatar: AvatarConfig;
  playerName: string;
}

export default function AvatarPreview3D({ avatar, playerName }: AvatarPreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const avatarGroupRef = useRef<THREE.Group | null>(null);
  const rigRef = useRef<ArticulatedCharacter | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e2e8f0');

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 360;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(0, 1.45, 3.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3-point studio lighting
    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0xcbd5e1, 0.85);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ed, 1.5);
    key.position.set(3, 5, 4);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xbae6fd, 0.7);
    rim.position.set(-3, 3, -3);
    scene.add(rim);

    // Pedestal base
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.16, 32),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.35 })
    );
    pedestal.position.y = -0.08;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const pedestalTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 0.02, 32),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4, metalness: 0.15 })
    );
    pedestalTop.position.y = 0.005;
    pedestalTop.receiveShadow = true;
    scene.add(pedestalTop);

    const holder = new THREE.Group();
    scene.add(holder);
    avatarGroupRef.current = holder;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.95, 0);
    controls.enablePan = false;
    controls.minDistance = 2.1;
    controls.maxDistance = 5.0;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.update();

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (rigRef.current) {
        animateCharacter(rigRef.current, dt, elapsed, false);
        holder.rotation.y = Math.sin(elapsed * 0.45) * 0.25;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          frameId = id;
        }, 90);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      avatarGroupRef.current = null;
      rigRef.current = null;
    };
  }, []);

  // Rebuild avatar mesh whenever customization options change
  useEffect(() => {
    const holder = avatarGroupRef.current;
    if (!holder) return;

    while (holder.children.length > 0) {
      const child = holder.children[0];
      holder.remove(child);
      disposeObject3D(child);
    }

    const rig = buildStudentAvatar(avatar, playerName.trim() || 'นักเรียน ม.1', undefined, false);
    holder.add(rig.root);
    rigRef.current = rig;
  }, [avatar, playerName]);

  return (
    <div className="relative w-full h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-300 bg-slate-200">
      <div ref={mountRef} className="w-full h-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-medium text-slate-700 bg-white/90 px-3 py-1.5 rounded-lg border border-slate-200">
        <span>ลากเพื่อหมุนดูตัวละคร 360°</span>
        <span className="text-sky-700 font-semibold">
          {avatar.hasHelmet && avatar.hasGoggles ? 'อุปกรณ์ป้องกันครบถ้วน' : 'แนะนำสวมหมวกและแว่นนิรภัย'}
        </span>
      </div>
    </div>
  );
}
