import type { PlayerPositionState, RemotePlayer, ToolId } from '../types/game';
import { WORKSHOP_TOOLS } from '../data/workshopData';

interface MiniMapProps {
  playerPos: PlayerPositionState;
  discoveredTools: ToolId[];
  remotePlayers: RemotePlayer[];
  unlockedMission: number;
}

const ROOM_W = 24;
const ROOM_D = 20;

function toPctX(x: number): number {
  return ((x + ROOM_W / 2) / ROOM_W) * 100;
}

function toPctY(z: number): number {
  return ((z + ROOM_D / 2) / ROOM_D) * 100;
}

export default function MiniMap({
  playerPos,
  discoveredTools,
  remotePlayers,
  unlockedMission,
}: MiniMapProps) {
  const discoveredSet = new Set(discoveredTools);
  const headingDeg = (playerPos.rotY * 180) / Math.PI;

  return (
    <div className="w-36 sm:w-44 rounded-xl bg-slate-900/92 border border-slate-700 p-2.5 text-slate-100 shadow-lg">
      <div className="flex items-center justify-between text-[11px] font-medium text-slate-300 mb-1.5">
        <span>แผนที่ห้องช่าง</span>
        <span className="font-num text-amber-400">{discoveredTools.length}/8</span>
      </div>

      <div className="relative w-full aspect-[24/20] rounded-lg bg-slate-800 border border-slate-700 overflow-hidden">
        {/* Subtle floor grid */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '20% 25%',
          }}
        />

        {/* Safety Board marker (North-West wall) */}
        <div
          title="ป้ายกฎความปลอดภัย"
          className="absolute w-2.5 h-1.5 bg-amber-400 rounded-xs -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${toPctX(-6.2)}%`, top: `${toPctY(-9.2)}%` }}
        />

        {/* Teacher NPC marker */}
        <div
          title="ครูช่าง (NPC)"
          className="absolute w-3 h-3 rounded-full bg-white border-2 border-sky-500 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${toPctX(0)}%`, top: `${toPctY(-1.6)}%` }}
        />

        {/* Practice Workbench (Mission 3) */}
        <div
          title="โต๊ะฝึกปฏิบัติภารกิจที่ 3"
          className={`absolute w-5 h-2.5 rounded-xs border -translate-x-1/2 -translate-y-1/2 ${
            unlockedMission >= 3
              ? 'bg-sky-500/80 border-sky-300'
              : 'bg-slate-600/70 border-slate-500'
          }`}
          style={{ left: `${toPctX(0)}%`, top: `${toPctY(2.3)}%` }}
        />

        {/* 8 Tool Stations */}
        {WORKSHOP_TOOLS.map((tool) => {
          const done = discoveredSet.has(tool.id);
          return (
            <div
              key={tool.id}
              title={`${tool.nameTh} (${done ? 'สำรวจแล้ว' : 'ยังไม่สำรวจ'})`}
              className={`absolute w-2.5 h-2.5 rounded-full -translate-x-1/2 -translate-y-1/2 border ${
                done
                  ? 'bg-emerald-400 border-emerald-900'
                  : 'bg-amber-400 border-amber-950'
              }`}
              style={{
                left: `${toPctX(tool.position.x)}%`,
                top: `${toPctY(tool.position.z)}%`,
              }}
            />
          );
        })}

        {/* Online Classmates */}
        {remotePlayers.map((rp) => (
          <div
            key={rp.id}
            title={rp.name}
            className="absolute w-2.5 h-2.5 rounded-full bg-violet-400 border border-white -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${toPctX(rp.x)}%`,
              top: `${toPctY(rp.z)}%`,
            }}
          />
        ))}

        {/* Local Player Arrow */}
        <div
          className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
          style={{
            left: `${toPctX(playerPos.x)}%`,
            top: `${toPctY(playerPos.z)}%`,
            transform: `translate(-50%, -50%) rotate(${180 - headingDeg}deg)`,
          }}
        >
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-sky-400 drop-shadow">
            <path d="M8 1 L14 14 L8 11 L2 14 Z" fill="currentColor" stroke="#ffffff" strokeWidth="1.2" />
          </svg>
        </div>
      </div>

      {/* Compact legend */}
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> ยังไม่พบ
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" /> พบแล้ว
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-violet-400 inline-block" /> เพื่อน
        </span>
      </div>
    </div>
  );
}
