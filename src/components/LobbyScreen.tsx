import { useEffect, useState } from 'react';
import { HardHat, Play, ShieldCheck, Users, Wrench } from 'lucide-react';
import type { AvatarConfig, HairStyle } from '../types/game';
import AvatarPreview3D from './AvatarPreview3D';
import { soundEngine } from '../utils/audio';

interface LobbyScreenProps {
  initialName: string;
  initialRoom: string;
  avatar: AvatarConfig;
  onAvatarChange: (next: AvatarConfig) => void;
  onStartGame: (playerName: string, roomCode: string) => void;
}

const HAIR_OPTIONS: { id: HairStyle; label: string }[] = [
  { id: 'short', label: 'ผมสั้นนักเรียน' },
  { id: 'bob', label: 'ผมบ๊อบสั้น' },
  { id: 'parted', label: 'ผมแสกข้าง' },
  { id: 'ponytail', label: 'รวบหางม้า' },
];

const HAIR_COLORS = ['#1e293b', '#451a03', '#78350f', '#3f3f46', '#1d4ed8'];
const SKIN_TONES = ['#fde0c6', '#f2c6a0', '#dca377', '#b97a4f', '#8d5524'];
const SHIRT_COLORS = [
  { hex: '#0284c7', label: 'ฟ้าช่าง' },
  { hex: '#059669', label: 'เขียวมรกต' },
  { hex: '#ea580c', label: 'ส้มเวิร์กชอป' },
  { hex: '#4f46e5', label: 'น้ำเงินเข้ม' },
  { hex: '#dc2626', label: 'แดงสด' },
  { hex: '#f8fafc', label: 'ขาวนักเรียน' },
];

const PRESET_ROOMS = ['M1-ROOM1', 'M1-ROOM2', 'M1-ROOM3'];

export default function LobbyScreen({
  initialName,
  initialRoom,
  avatar,
  onAvatarChange,
  onStartGame,
}: LobbyScreenProps) {
  const [name, setName] = useState(initialName);
  const [roomCode, setRoomCode] = useState(initialRoom);
  const [activeRooms, setActiveRooms] = useState<{ roomCode: string; playerCount: number }[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/rooms')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.rooms) setActiveRooms(data.rooms);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('กรุณากรอกชื่อ-นามสกุล หรือชื่อเล่นของนักเรียนก่อนเข้าห้องเรียน');
      return;
    }
    soundEngine.playMissionUnlock();
    onStartGame(trimmed, roomCode.trim().toUpperCase() || 'M1-ROOM1');
  };

  return (
    <div className="w-full h-full overflow-y-auto workshop-scroll bg-slate-100 text-slate-900">
      {/* Top 3-zone header */}
      <header className="w-full bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-9 h-9 rounded-lg bg-sky-600 text-white flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              3D WORKSHOP ADVENTURE
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 text-xs text-slate-500">
            <span>รายวิชาการออกแบบและเทคโนโลยี</span>
            <span aria-hidden="true">·</span>
            <span>ระดับชั้น ม.1</span>
            <span aria-hidden="true">·</span>
            <span>4 ภารกิจต่อเนื่อง</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-sky-700 whitespace-nowrap shrink-0">
            <Users className="w-4 h-4" />
            <span>ห้องเรียนออนไลน์ 3 มิติ</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            ภารกิจพิชิตเครื่องมือช่าง — เตรียมตัวก่อนเข้าห้องปฏิบัติการ
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">
            ตั้งชื่อตัวละคร เลือกรหัสห้องเรียนเพื่อเดินสำรวจร่วมกับเพื่อน และแต่งตัวพร้อมอุปกรณ์ป้องกันความปลอดภัย
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Live 3D Avatar Preview */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">ตัวอย่างตัวละคร 3 มิติ</h2>
              <span className="text-xs text-slate-500">หมุนดูได้รอบทิศทาง</span>
            </div>

            <div className="flex-1 min-h-[310px]">
              <AvatarPreview3D avatar={avatar} playerName={name || 'นักเรียน ม.1'} />
            </div>

            {/* PPE Safety Gear Toggles */}
            <div className="pt-2 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>อุปกรณ์ป้องกันส่วนบุคคล (PPE)</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onAvatarChange({ ...avatar, hasHelmet: !avatar.hasHelmet });
                  }}
                  className={`px-3 py-2.5 rounded-lg border text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    avatar.hasHelmet
                      ? 'bg-amber-50 border-amber-400 text-amber-950'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <HardHat className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="truncate">{avatar.hasHelmet ? 'สวมหมวกนิรภัย' : 'ไม่สวมหมวก'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onAvatarChange({ ...avatar, hasGoggles: !avatar.hasGoggles });
                  }}
                  className={`px-3 py-2.5 rounded-lg border text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    avatar.hasGoggles
                      ? 'bg-sky-50 border-sky-400 text-sky-950'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="truncate">{avatar.hasGoggles ? 'สวมแว่นนิรภัย' : 'ไม่สวมแว่น'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Player Info, Classroom Room, & Customization */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              {/* Name & Room */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="player-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    ชื่อผู้เล่น (นักเรียน ม.1)
                  </label>
                  <input
                    id="player-name"
                    type="text"
                    maxLength={24}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="เช่น น้องนนท์ ม.1/2"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                </div>

                <div>
                  <label htmlFor="room-code" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    รหัสห้องเรียนออนไลน์ (Room Code)
                  </label>
                  <input
                    id="room-code"
                    type="text"
                    maxLength={16}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    placeholder="M1-ROOM1"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 font-num text-sm uppercase focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Quick Classroom Room Selector */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 font-medium">ห้องเรียนด่วน:</span>
                {PRESET_ROOMS.map((code) => {
                  const found = activeRooms.find((r) => r.roomCode === code);
                  const active = roomCode === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setRoomCode(code);
                      }}
                      className={`px-3 py-1.5 rounded-md font-num font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {code} {found ? `(${found.playerCount} คน)` : ''}
                    </button>
                  );
                })}
              </div>

              <hr className="border-slate-200" />

              {/* Hair Style */}
              <div>
                <div className="text-sm font-semibold text-slate-800 mb-2">ทรงผม</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HAIR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onAvatarChange({ ...avatar, hairStyle: opt.id });
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        avatar.hairStyle === opt.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors: Hair, Skin, Shirt */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-800 mb-2">สีผม</div>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onAvatarChange({ ...avatar, hairColor: hex });
                        }}
                        aria-label={`เลือกสีผม ${hex}`}
                        style={{ backgroundColor: hex }}
                        className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                          avatar.hairColor === hex
                            ? 'border-sky-500 scale-110 ring-2 ring-sky-200'
                            : 'border-slate-300 hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-sm font-semibold text-slate-800 mb-2">สีผิว</div>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_TONES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onAvatarChange({ ...avatar, skinTone: hex });
                        }}
                        aria-label={`เลือกสีผิว ${hex}`}
                        style={{ backgroundColor: hex }}
                        className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                          avatar.skinTone === hex
                            ? 'border-sky-500 scale-110 ring-2 ring-sky-200'
                            : 'border-slate-300 hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-sm font-semibold text-slate-800 mb-2">สีชุดปฏิบัติงาน</div>
                  <div className="flex flex-wrap gap-2">
                    {SHIRT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.label}
                        onClick={() => {
                          soundEngine.playClick();
                          onAvatarChange({ ...avatar, shirtColor: c.hex });
                        }}
                        aria-label={`เลือกชุดสี ${c.label}`}
                        style={{ backgroundColor: c.hex }}
                        className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                          avatar.shirtColor === c.hex
                            ? 'border-sky-500 scale-110 ring-2 ring-sky-200'
                            : 'border-slate-300 hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* 4-Mission Road Map Preview */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="text-xs font-semibold text-slate-600 mb-2">
                  ลำดับภารกิจการเรียนรู้ (ปลดล็อกทีละด่าน)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <div className="font-num font-bold text-sky-600">ด่าน 01</div>
                    <div className="font-semibold text-slate-800 mt-0.5">สำรวจ 8 เครื่องมือ</div>
                    <div className="text-slate-500 mt-0.5">80 คะแนน</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <div className="font-num font-bold text-amber-600">ด่าน 02</div>
                    <div className="font-semibold text-slate-800 mt-0.5">จับคู่หน้าที่</div>
                    <div className="text-slate-500 mt-0.5">80 คะแนน</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <div className="font-num font-bold text-emerald-600">ด่าน 03</div>
                    <div className="font-semibold text-slate-800 mt-0.5">เลือกให้เหมาะงาน</div>
                    <div className="text-slate-500 mt-0.5">100 คะแนน</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <div className="font-num font-bold text-indigo-600">ด่าน 04</div>
                    <div className="font-semibold text-slate-800 mt-0.5">แบบทดสอบ 10 ข้อ</div>
                    <div className="text-slate-500 mt-0.5">100 คะแนน</div>
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display text-lg font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>เข้าสู่ห้องปฏิบัติการงานช่าง 3 มิติ</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
