import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CheckCircle2, RotateCcw, ShieldAlert, Wrench, X } from 'lucide-react';
import type { ToolData, ToolId } from '../types/game';
import { createToolModel } from '../three/toolModels';
import { disposeObject3D, isSoftwareGl, scheduleAfterDraw } from '../utils/webgl';

interface ToolCanvas3DProps {
  toolId: ToolId;
  heightClass?: string;
  interactive?: boolean;
  resetSignal?: number;
}

/**
 * Reusable interactive 3D tool viewer with OrbitControls and studio PBR lighting.
 */
export function ToolCanvas3D({
  toolId,
  heightClass = 'h-72',
  interactive = true,
  resetSignal = 0,
}: ToolCanvas3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a');

    const w = container.clientWidth || 320;
    const h = container.clientHeight || 280;

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 30);
    camera.position.set(0.3, 0.55, 2.35);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x334155, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffbeb, 1.7);
    key.position.set(3, 4, 4);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.8);
    rim.position.set(-3, 2, -3);
    scene.add(rim);

    // Subtle circular turntable floor
    const gridRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.8, 36),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    gridRing.rotation.x = -Math.PI / 2;
    gridRing.position.y = -0.82;
    scene.add(gridRing);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const toolGroup = createToolModel(toolId, Math.min(maxAniso, 8));
    toolGroup.scale.setScalar(1.08);
    scene.add(toolGroup);

    let controls: OrbitControls | null = null;
    if (interactive) {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enablePan = false;
      controls.minDistance = 1.3;
      controls.maxDistance = 4.2;
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.update();
      controlsRef.current = controls;
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      toolGroup.rotation.y += dt * (interactive ? 0.48 : 0.72);
      if (controls) controls.update();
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
      const nw = container.clientWidth || 320;
      const nh = container.clientHeight || 280;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls?.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [toolId, interactive]);

  useEffect(() => {
    if (resetSignal > 0 && cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0.3, 0.55, 2.35);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [resetSignal]);

  return <div ref={mountRef} className={`w-full ${heightClass} rounded-xl overflow-hidden bg-slate-900`} />;
}

interface ToolInspectorModalProps {
  tool: ToolData;
  isDiscovered: boolean;
  discoveredCount: number;
  totalTools: number;
  onConfirmDiscover: (toolId: ToolId) => void;
  onClose: () => void;
}

export default function ToolInspectorModal({
  tool,
  isDiscovered,
  discoveredCount,
  totalTools,
  onConfirmDiscover,
  onClose,
}: ToolInspectorModalProps) {
  const resetCountRef = useRef(0);
  const resetBtn = () => {
    resetCountRef.current += 1;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{tool.categoryTh}</span>
              <span aria-hidden="true">·</span>
              <span>{tool.stationLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{tool.nameEn}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">{tool.nameTh}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto workshop-scroll p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Interactive 360 3D Model */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="relative">
              <ToolCanvas3D toolId={tool.id} heightClass="h-64 sm:h-72 lg:h-80" interactive />
              <div className="pointer-events-none absolute bottom-3 left-3 bg-slate-950/85 text-slate-100 text-xs px-2.5 py-1 rounded-md border border-slate-700">
                ลากเมาส์หรือนิ้วเพื่อหมุนดู 360° • ซูมเข้า-ออกได้
              </div>
            </div>

            {tool.isSharpOrSupervised && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-sm text-amber-950">
                <div className="flex items-center gap-2 font-semibold text-amber-900 mb-1">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700" />
                  <span>เครื่องมือมีคม — ต้องอยู่ภายใต้การดูแลของครู</span>
                </div>
                <p className="text-xs leading-relaxed text-amber-900/90">
                  นักเรียน ม.1 ควรขออนุญาตและปฏิบัติตามคำแนะนำของครูผู้สอนทุกครั้งก่อนหยิบใช้งานเครื่องมือชนิดนี้
                </p>
              </div>
            )}

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 flex items-center justify-between">
              <span>ความคืบหน้าการสำรวจเครื่องมือ</span>
              <span className="font-num font-bold text-slate-900">
                {discoveredCount} / {totalTools} ชนิด
              </span>
            </div>
          </div>

          {/* Right: Structured Thai Educational Content */}
          <div className="lg:col-span-7 space-y-4 text-sm leading-relaxed">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-1 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-sky-600" />
                ลักษณะของเครื่องมือ
              </h3>
              <p className="text-slate-700">{tool.appearance}</p>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <h3 className="text-base font-semibold text-slate-900 mb-1">หน้าที่และประโยชน์</h3>
              <p className="text-slate-700">{tool.functionDesc}</p>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <h3 className="text-base font-semibold text-slate-900 mb-1.5">ตัวอย่างการนำไปใช้งาน</h3>
              <ul className="space-y-1.5 text-slate-700 list-disc pl-5">
                {tool.usageExamples.map((ex, i) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <h3 className="text-base font-semibold text-red-700 mb-1.5 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                ข้อควรระวังในการใช้งานอย่างปลอดภัย
              </h3>
              <ul className="space-y-1.5 text-slate-700 list-disc pl-5">
                {tool.safetyPrecautions.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              resetBtn();
              onClose();
            }}
            className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            กลับไปสำรวจต่อ
          </button>

          {!isDiscovered ? (
            <button
              type="button"
              onClick={() => onConfirmDiscover(tool.id)}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              บันทึกการสำรวจ (+10 คะแนน)
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              สำรวจเครื่องมือนี้แล้ว — ปิดหน้าต่าง
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
