import { Award, CheckCircle2, RotateCcw, Star, Trophy, Users, XCircle } from 'lucide-react';
import { LEARNING_TAKEAWAYS } from '../data/workshopData';
import type { LeaderboardEntry, Medal } from '../types/game';
import { soundEngine } from '../utils/audio';

interface SummaryScreenProps {
  playerName: string;
  roomCode: string;
  totalScore: number;
  maxScore: number;
  completedMissions: number;
  correctAnswers: number;
  wrongAnswers: number;
  medals: Medal[];
  leaderboard: LeaderboardEntry[];
  onPlayAgain: () => void;
  onReturnToWorkshop: () => void;
}

function getGradeInfo(percent: number): {
  label: string;
  colorClass: string;
  stars: number;
  feedback: string;
} {
  if (percent >= 90) {
    return {
      label: 'ยอดเยี่ยม',
      colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-300',
      stars: 5,
      feedback: 'ยอดเยี่ยมมาก! นักเรียนมีความเข้าใจเรื่องเครื่องมือช่างและความปลอดภัยในระดับดีเยี่ยม',
    };
  }
  if (percent >= 80) {
    return {
      label: 'ดีมาก',
      colorClass: 'text-sky-700 bg-sky-50 border-sky-300',
      stars: 4,
      feedback: 'เก่งมาก! นักเรียนสามารถเลือกและอธิบายหน้าที่ของเครื่องมือช่างได้อย่างแม่นยำ',
    };
  }
  if (percent >= 70) {
    return {
      label: 'ดี',
      colorClass: 'text-indigo-700 bg-indigo-50 border-indigo-300',
      stars: 3,
      feedback: 'ทำได้ดี! ลองทบทวนข้อที่พลาดเพิ่มเติมอีกเล็กน้อยเพื่อก้าวสู่ระดับดีมาก',
    };
  }
  if (percent >= 60) {
    return {
      label: 'พอใช้',
      colorClass: 'text-amber-800 bg-amber-50 border-amber-300',
      stars: 2,
      feedback: 'ผ่านเกณฑ์พื้นฐานแล้ว แนะนำให้ทบทวนหน้าที่และข้อควรระวังของแต่ละเครื่องมืออีกครั้ง',
    };
  }
  return {
    label: 'ควรทบทวนบทเรียน',
    colorClass: 'text-red-700 bg-red-50 border-red-300',
    stars: 1,
    feedback: 'ลองกลับไปสำรวจเครื่องมือทั้ง 8 ชนิดและอ่านป้ายความปลอดภัยใหม่อีกครั้งแล้วมาท้าทายใหม่นะ!',
  };
}

export default function SummaryScreen({
  playerName,
  roomCode,
  totalScore,
  maxScore,
  completedMissions,
  correctAnswers,
  wrongAnswers,
  medals,
  leaderboard,
  onPlayAgain,
  onReturnToWorkshop,
}: SummaryScreenProps) {
  const percent = Math.round((totalScore / maxScore) * 100);
  const grade = getGradeInfo(percent);

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto workshop-scroll bg-slate-100 text-slate-900 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Summary Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500">
                3D WORKSHOP ADVENTURE · สรุปผลการเรียนรู้ห้อง {roomCode}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                ยินดีด้วย, {playerName}!
              </h1>
              <p className="text-sm text-slate-600">{grade.feedback}</p>
              <div className="flex items-center gap-1 pt-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-6 h-6 ${
                      n <= grade.stars ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className={`rounded-2xl border px-6 py-4 text-center shrink-0 ${grade.colorClass}`}>
              <div className="text-xs font-medium opacity-80">ระดับความสำเร็จ</div>
              <div className="font-display text-2xl sm:text-3xl font-bold mt-0.5">{grade.label}</div>
              <div className="font-num text-sm font-bold mt-1">
                {totalScore} / {maxScore} คะแนน ({percent}%)
              </div>
            </div>
          </div>

          {/* 4 KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-200">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <div className="text-xs text-slate-500">คะแนนรวมทั้งหมด</div>
              <div className="font-num text-2xl font-bold text-sky-700 mt-1">{totalScore}</div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <div className="text-xs text-slate-500">ภารกิจที่สำเร็จ</div>
              <div className="font-num text-2xl font-bold text-slate-900 mt-1">{completedMissions} / 4</div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                ตอบถูกทั้งหมด
              </div>
              <div className="font-num text-2xl font-bold text-emerald-700 mt-1">{correctAnswers} ข้อ</div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5 text-red-600" />
                ตอบผิดทั้งหมด
              </div>
              <div className="font-num text-2xl font-bold text-red-600 mt-1">{wrongAnswers} ข้อ</div>
            </div>
          </div>
        </div>

        {/* Middle Row: Medals + Takeaways + Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Medals & Key Takeaways */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
                <Award className="w-5 h-5 text-amber-500" />
                เหรียญรางวัลที่ได้รับ
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {medals.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                      m.earned
                        ? 'bg-amber-50/70 border-amber-300'
                        : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <Trophy
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        m.earned ? 'text-amber-600' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <div className="text-sm font-bold text-slate-900">{m.title}</div>
                      <div className="text-xs text-slate-600 mt-0.5">{m.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900 mb-3">ความรู้สำคัญที่ได้รับจากการปฏิบัติภารกิจ</h2>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5 leading-relaxed">
                {LEARNING_TAKEAWAYS.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Live Classroom Leaderboard */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-600" />
                ตารางอันดับคะแนนห้อง {roomCode}
              </h2>
              <span className="text-xs text-slate-500 font-num">{leaderboard.length} คน</span>
            </div>

            <div className="space-y-2 flex-1">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm ${
                    entry.isSelf
                      ? 'bg-sky-50 border-sky-400 font-semibold'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-num font-bold w-6 text-slate-500">#{idx + 1}</span>
                    <span className="truncate text-slate-900">
                      {entry.name} {entry.isSelf ? '(คุณ)' : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-slate-500 font-num">{entry.completedMissions}/4 ด่าน</span>
                    <span className="font-num font-bold text-sky-700">{entry.score} คะแนน</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Grade Scale Reference */}
            <div className="mt-5 pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
              <div className="font-semibold text-slate-700">เกณฑ์ระดับผลการเรียนรู้:</div>
              <div>90–100% ยอดเยี่ยม · 80–89% ดีมาก · 70–79% ดี · 60–69% พอใช้ · ต่ำกว่า 60% ควรทบทวน</div>
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pb-4">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onReturnToWorkshop();
            }}
            className="px-6 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm cursor-pointer"
          >
            กลับไปเดินสำรวจห้องปฏิบัติการต่อ
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playMissionUnlock();
              onPlayAgain();
            }}
            className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>เล่นใหม่อีกครั้ง</span>
          </button>
        </div>
      </div>
    </div>
  );
}
