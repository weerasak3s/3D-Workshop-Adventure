import { useRef, useState } from 'react';
import { Hand } from 'lucide-react';
import type { NearbyInteractable } from '../types/game';
import { soundEngine } from '../utils/audio';

interface MobileControlsProps {
  joystickRef: React.MutableRefObject<{ x: number; y: number }>;
  nearby: NearbyInteractable | null;
  onInteract: (target: NearbyInteractable) => void;
}

export default function MobileControls({
  joystickRef,
  nearby,
  onInteract,
}: MobileControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnob({ x: dx, y: dy });
    joystickRef.current = {
      x: dx / maxRadius,
      y: dy / maxRadius,
    };
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    joystickRef.current = { x: 0, y: 0 };
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20 px-4 flex items-end justify-between lg:hidden">
      {/* Left Virtual Joystick */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-slate-900/75 border-2 border-slate-500/70 touch-none flex items-center justify-center"
        aria-label="จอยสติ๊กควบคุมการเดิน"
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="w-12 h-12 rounded-full bg-sky-500 border-2 border-white shadow-md"
        />
      </div>

      {/* Right Interact Button */}
      <button
        type="button"
        disabled={!nearby}
        onClick={() => {
          if (nearby) {
            soundEngine.playClick();
            onInteract(nearby);
          }
        }}
        className={`pointer-events-auto w-16 h-16 rounded-full border-2 font-display font-bold text-sm flex flex-col items-center justify-center shadow-lg transition-transform active:scale-95 ${
          nearby
            ? 'bg-amber-500 border-amber-200 text-slate-950 cursor-pointer'
            : 'bg-slate-800/70 border-slate-600 text-slate-400'
        }`}
        aria-label="ปุ่มสำรวจและโต้ตอบ"
      >
        <Hand className="w-5 h-5" />
        <span className="text-[11px] leading-none mt-0.5">สำรวจ</span>
      </button>
    </div>
  );
}
