import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Hammer,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  MISSION3_SCENARIOS,
  QUIZ_BANK,
  SAFETY_RULES,
  TEACHER_GUIDANCE,
  TOOL_MAP,
  WORKSHOP_TOOLS,
} from '../data/workshopData';
import type { ToolId } from '../types/game';
import { ToolCanvas3D } from './ToolInspector3D';
import { soundEngine } from '../utils/audio';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ===========================
   1. Teacher NPC Guidance Modal
   =========================== */
interface TeacherDialogModalProps {
  currentMission: number;
  discoveredCount: number;
  hasFullPPE: boolean;
  onAction: () => void;
  onClose: () => void;
}

export function TeacherDialogModal({
  currentMission,
  discoveredCount,
  hasFullPPE,
  onAction,
  onClose,
}: TeacherDialogModalProps) {
  const guide = TEACHER_GUIDANCE[Math.min(4, Math.max(1, currentMission))];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-2xl bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-sky-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-sky-100">คำแนะนำจากครูผู้สอน (NPC)</div>
              <h2 className="text-lg font-bold">{guide.title}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-sm leading-relaxed">
          <p className="text-base font-semibold text-slate-900">{guide.greeting}</p>
          <p className="text-slate-700">{guide.objective}</p>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
            <div className="font-semibold text-slate-800">ขั้นตอนการปฏิบัติภารกิจ:</div>
            <ol className="list-decimal pl-5 space-y-1.5 text-slate-700">
              {guide.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-amber-950 flex gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-amber-900">ข้อแนะนำด้านความปลอดภัย</div>
              <p className="text-xs text-amber-900/90 mt-0.5">{guide.safetyNote}</p>
              {!hasFullPPE && (
                <p className="text-xs text-red-700 font-medium mt-1">
                  หมายเหตุ: ตัวละครของคุณยังสวมหมวกหรือแว่นนิรภัยไม่ครบ สามารถปรับเพิ่มได้ที่เมนูหลัก
                </p>
              )}
            </div>
          </div>

          {currentMission === 1 && (
            <div className="text-xs text-slate-500 flex items-center justify-between pt-1">
              <span>ความก้าวหน้าการสำรวจปัจจุบัน</span>
              <span className="font-num font-bold text-slate-800">{discoveredCount} / 8 ชนิด</span>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onAction();
            }}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
          >
            {guide.actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===========================
   2. Safety Rules Board Modal
   =========================== */
export function SafetyBoardModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-amber-500 text-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6" />
            <h2 className="text-lg sm:text-xl font-bold">หลักความปลอดภัยในการใช้เครื่องมือช่าง (ม.1)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-950/10 hover:bg-slate-950/20 flex items-center justify-center cursor-pointer"
            aria-label="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto workshop-scroll grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SAFETY_RULES.map((rule) => (
            <div key={rule.number} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="font-num text-sm font-bold text-sky-700">{rule.number}.</span>
                <h3 className="text-sm font-bold text-slate-900">{rule.title}</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{rule.desc}</p>
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
          >
            รับทราบและปฏิบัติตามกฎ
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===========================
   3. Tool Catalog Modal
   =========================== */
export function ToolCatalogModal({
  discoveredTools,
  onSelectTool,
  onClose,
}: {
  discoveredTools: ToolId[];
  onSelectTool: (toolId: ToolId) => void;
  onClose: () => void;
}) {
  const discoveredSet = new Set(discoveredTools);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-lg font-bold">สมุดบันทึกเครื่องมือช่าง (8 ชนิด)</h2>
              <div className="text-xs text-slate-300">
                สำรวจแล้ว {discoveredTools.length} / 8 ชนิด — คลิกเครื่องมือที่สำรวจแล้วเพื่อทบทวนโมเดล 3 มิติ
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto workshop-scroll grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WORKSHOP_TOOLS.map((tool) => {
            const found = discoveredSet.has(tool.id);
            return (
              <button
                key={tool.id}
                type="button"
                disabled={!found}
                onClick={() => {
                  soundEngine.playClick();
                  onSelectTool(tool.id);
                }}
                className={`text-left rounded-xl border p-4 transition-colors ${
                  found
                    ? 'bg-white border-emerald-300 hover:bg-emerald-50/50 cursor-pointer'
                    : 'bg-slate-50 border-slate-200 opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 text-sm">
                    {found ? tool.nameTh : '??? (ยังไม่สำรวจ)'}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      found ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {found ? 'สำรวจแล้ว' : tool.stationLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {found ? tool.shortFunction : 'เดินไปที่ตำแหน่งนี้ในห้องช่างแล้วกด E เพื่อสำรวจ'}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ===========================
   4. Mission 2: Tool-to-Function Matching (8 items × 10 pts)
   =========================== */
interface Mission2ModalProps {
  onComplete: (earnedScore: number, correct: number, wrong: number) => void;
  onClose: () => void;
}

export function Mission2MatchingModal({ onComplete, onClose }: Mission2ModalProps) {
  const questions = useMemo(() => {
    const order = shuffleArray(WORKSHOP_TOOLS);
    return order.map((tool) => {
      const distractors = shuffleArray(WORKSHOP_TOOLS.filter((t) => t.id !== tool.id)).slice(0, 3);
      const options = shuffleArray([tool, ...distractors]).map((t) => ({
        toolId: t.id,
        label: t.shortFunction,
      }));
      return { tool, options };
    });
  }, []);

  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<ToolId | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);

  const current = questions[index];
  const answered = selectedId !== null;
  const isRight = selectedId === current.tool.id;

  const handleSelect = (choiceToolId: ToolId) => {
    if (answered) return;
    setSelectedId(choiceToolId);
    if (choiceToolId === current.tool.id) {
      soundEngine.playCorrect();
      setCorrectCount((c) => c + 1);
    } else {
      soundEngine.playWrong();
      setWrongCount((w) => w + 1);
    }
  };

  const handleNext = () => {
    soundEngine.playClick();
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelectedId(null);
    } else {
      onComplete(correctCount * 10, correctCount, wrongCount);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[92vh] bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-amber-400 font-medium">
              ภารกิจที่ 2 · ข้อที่ {index + 1} / {questions.length} · 10 คะแนนต่อข้อ
            </div>
            <h2 className="text-lg sm:text-xl font-bold">จับคู่เครื่องมือช่างกับหน้าที่</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress strip */}
        <div className="h-1.5 bg-slate-200 w-full">
          <div
            className="h-full bg-amber-500 transition-all duration-300"
            style={{ width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%` }}
          />
        </div>

        <div className="p-5 overflow-y-auto workshop-scroll grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* 3D Model of tool being asked */}
          <div className="md:col-span-5 space-y-2">
            <ToolCanvas3D toolId={current.tool.id} heightClass="h-56 md:h-64" interactive />
            <div className="text-center">
              <div className="text-lg font-bold text-slate-900">{current.tool.nameTh}</div>
              <div className="text-xs text-slate-500">{current.tool.categoryTh}</div>
            </div>
          </div>

          {/* Options */}
          <div className="md:col-span-7 space-y-3">
            <div className="text-sm font-semibold text-slate-800">
              เครื่องมือช่างนี้มีหน้าที่หลักตรงกับข้อใด?
            </div>

            <div className="space-y-2.5">
              {current.options.map((opt, idx) => {
                let style = 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50';
                if (answered) {
                  if (opt.toolId === current.tool.id) {
                    style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                  } else if (opt.toolId === selectedId) {
                    style = 'bg-red-50 border-red-400 text-red-900';
                  } else {
                    style = 'bg-slate-50 border-slate-200 text-slate-400';
                  }
                }

                return (
                  <button
                    key={opt.toolId}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelect(opt.toolId)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-start gap-3 ${style} ${
                      answered ? 'cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    <span className="font-num font-bold text-xs mt-0.5 text-slate-500">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="flex-1">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {answered && (
              <div
                className={`rounded-xl p-3.5 border text-sm ${
                  isRight
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-red-50 border-red-300 text-red-950'
                }`}
              >
                <div className="flex items-center gap-2 font-bold mb-1">
                  {isRight ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>ถูกต้อง! รับ +10 คะแนน</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-red-600" />
                      <span>ยังไม่ถูกต้อง — มาดูคำอธิบายเพิ่มเติมกัน</span>
                    </>
                  )}
                </div>
                <p className="text-xs leading-relaxed opacity-90">{current.tool.functionDesc}</p>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-600 font-num">
            ตอบถูก <span className="font-bold text-emerald-700">{correctCount}</span> · ผิด{' '}
            <span className="font-bold text-red-600">{wrongCount}</span>
          </div>
          <button
            type="button"
            disabled={!answered}
            onClick={handleNext}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              answered
                ? 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {index + 1 < questions.length ? 'ข้อถัดไป' : 'เสร็จสิ้นภารกิจที่ 2'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===========================
   5. Mission 3: Select Right Tool for Scenario (5 tasks × 20 pts)
   =========================== */
interface Mission3ModalProps {
  onComplete: (earnedScore: number, correct: number, wrong: number) => void;
  onClose: () => void;
}

export function Mission3ScenarioModal({ onComplete, onClose }: Mission3ModalProps) {
  const [index, setIndex] = useState(0);
  const [pickedTool, setPickedTool] = useState<ToolId | null>(null);
  const [safetyConfirmed, setSafetyConfirmed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);

  const scenario = MISSION3_SCENARIOS[index];
  const isRight = pickedTool === scenario.correctToolId;

  const handleApplyTool = () => {
    if (!pickedTool || !safetyConfirmed || submitted) return;
    setSubmitted(true);
    if (pickedTool === scenario.correctToolId) {
      soundEngine.playCorrect();
      setCorrectCount((c) => c + 1);
    } else {
      soundEngine.playWrong();
      setWrongCount((w) => w + 1);
    }
  };

  const handleNext = () => {
    soundEngine.playClick();
    if (index + 1 < MISSION3_SCENARIOS.length) {
      setIndex((i) => i + 1);
      setPickedTool(null);
      setSafetyConfirmed(false);
      setSubmitted(false);
    } else {
      onComplete(correctCount * 20, correctCount, wrongCount);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-emerald-700 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Hammer className="w-6 h-6 text-amber-300 shrink-0" />
            <div>
              <div className="text-xs text-emerald-100">
                ภารกิจที่ 3 · สถานการณ์ที่ {index + 1} / {MISSION3_SCENARIOS.length} · 20 คะแนนต่อสถานการณ์
              </div>
              <h2 className="text-lg sm:text-xl font-bold">เลือกเครื่องมือให้เหมาะกับงาน (โต๊ะฝึกปฏิบัติ)</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="h-1.5 bg-slate-200 w-full">
          <div
            className="h-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${((index + (submitted ? 1 : 0)) / MISSION3_SCENARIOS.length) * 100}%` }}
          />
        </div>

        <div className="p-5 overflow-y-auto workshop-scroll space-y-5">
          {/* Scenario Card */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">{scenario.title}</h3>
              <span className="text-xs font-medium text-sky-700">
                ชิ้นงานบนโต๊ะ: {scenario.workpieceName}
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{scenario.situation}</p>
          </div>

          {/* 8-Tool Workshop Rack Selection */}
          <div>
            <div className="text-sm font-semibold text-slate-800 mb-2.5">
              ขั้นตอนที่ 1: เลือกหยิบเครื่องมือจากชั้นวางให้เหมาะกับงานนี้
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {WORKSHOP_TOOLS.map((tool) => {
                const selected = pickedTool === tool.id;
                let style = 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50';
                if (submitted) {
                  if (tool.id === scenario.correctToolId) {
                    style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                  } else if (selected) {
                    style = 'bg-red-50 border-red-400 text-red-900';
                  } else {
                    style = 'bg-slate-50 border-slate-200 text-slate-400';
                  }
                } else if (selected) {
                  style = 'bg-sky-50 border-sky-600 text-sky-950 ring-2 ring-sky-200 font-semibold';
                }

                return (
                  <button
                    key={tool.id}
                    type="button"
                    disabled={submitted}
                    onClick={() => {
                      soundEngine.playClick();
                      setPickedTool(tool.id);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors ${style} ${
                      submitted ? 'cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    <div className="text-sm font-semibold truncate">{tool.nameTh}</div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">{tool.categoryTh}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Safety Check Step */}
          <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 space-y-2.5">
            <div className="text-sm font-semibold text-amber-950 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-700" />
              <span>ขั้นตอนที่ 2: ตรวจสอบความปลอดภัยก่อนเริ่มงาน</span>
            </div>
            <p className="text-xs text-amber-900">{scenario.safetyCheckQuestion}</p>
            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                disabled={submitted}
                checked={safetyConfirmed}
                onChange={(e) => {
                  soundEngine.playClick();
                  setSafetyConfirmed(e.target.checked);
                }}
                className="mt-0.5 w-4 h-4 accent-emerald-600 rounded"
              />
              <span className="text-xs font-medium text-slate-800 leading-relaxed">
                ยืนยันการปฏิบัติอย่างปลอดภัย: {scenario.safetyCheckTip}
              </span>
            </label>
          </div>

          {/* Feedback */}
          {submitted && (
            <div
              className={`rounded-xl p-4 border text-sm ${
                isRight
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-red-50 border-red-300 text-red-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold mb-1">
                {isRight ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>เลือกเครื่องมือได้เหมาะสมมาก! รับ +20 คะแนน</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-red-600" />
                    <span>
                      ยังไม่ตรงกับงานนี้ — เครื่องมือที่เหมาะสมคือ "{TOOL_MAP[scenario.correctToolId].nameTh}"
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs leading-relaxed opacity-90">{scenario.explanation}</p>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-600 font-num">
            สำเร็จ <span className="font-bold text-emerald-700">{correctCount}</span> · พลาด{' '}
            <span className="font-bold text-red-600">{wrongCount}</span>
          </div>
          {!submitted ? (
            <button
              type="button"
              disabled={!pickedTool || !safetyConfirmed}
              onClick={handleApplyTool}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                pickedTool && safetyConfirmed
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              ยืนยันนำเครื่องมือไปจับคู่กับงาน
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
            >
              {index + 1 < MISSION3_SCENARIOS.length ? 'สถานการณ์ถัดไป' : 'เสร็จสิ้นภารกิจที่ 3'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ===========================
   6. Mission 4: 10-Question Randomized Quiz (10 × 10 pts)
   =========================== */
interface Mission4ModalProps {
  onComplete: (earnedScore: number, correct: number, wrong: number) => void;
  onClose: () => void;
}

export function Mission4QuizModal({ onComplete, onClose }: Mission4ModalProps) {
  // Randomize both question order and option order on every run
  const randomizedQuiz = useMemo(() => {
    return shuffleArray(QUIZ_BANK)
      .slice(0, 10)
      .map((q) => {
        const indexedOptions = q.options.map((text, idx) => ({
          text,
          isCorrect: idx === q.correctIndex,
        }));
        return {
          ...q,
          shuffledOptions: shuffleArray(indexedOptions),
        };
      });
  }, []);

  const [index, setIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);

  const current = randomizedQuiz[index];
  const answered = selectedIdx !== null;
  const isRight = answered && current.shuffledOptions[selectedIdx].isCorrect;

  const handlePick = (optIdx: number) => {
    if (answered) return;
    setSelectedIdx(optIdx);
    if (current.shuffledOptions[optIdx].isCorrect) {
      soundEngine.playCorrect();
      setCorrectCount((c) => c + 1);
    } else {
      soundEngine.playWrong();
      setWrongCount((w) => w + 1);
    }
  };

  const handleNext = () => {
    soundEngine.playClick();
    if (index + 1 < randomizedQuiz.length) {
      setIndex((i) => i + 1);
      setSelectedIdx(null);
    } else {
      onComplete(correctCount * 10, correctCount, wrongCount);
    }
  };

  const categoryLabels: Record<string, string> = {
    classification: 'การจำแนกประเภท',
    function: 'หน้าที่ของเครื่องมือ',
    application: 'การเลือกใช้งาน',
    safety: 'ความปลอดภัย',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[92vh] bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-indigo-700 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ClipboardCheck className="w-6 h-6 text-amber-300 shrink-0" />
            <div>
              <div className="text-xs text-indigo-100">
                ภารกิจที่ 4: นักช่างมืออาชีพ · ข้อที่ {index + 1} / {randomizedQuiz.length} ·{' '}
                {categoryLabels[current.category]}
              </div>
              <h2 className="text-lg sm:text-xl font-bold">แบบทดสอบท้ายเกม (สุ่มคำถามและตัวเลือก)</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="h-1.5 bg-slate-200 w-full">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${((index + (answered ? 1 : 0)) / randomizedQuiz.length) * 100}%` }}
          />
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto workshop-scroll space-y-4">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
            {index + 1}. {current.question}
          </h3>

          <div className="space-y-2.5">
            {current.shuffledOptions.map((opt, optIdx) => {
              let style = 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50';
              if (answered) {
                if (opt.isCorrect) {
                  style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                } else if (optIdx === selectedIdx) {
                  style = 'bg-red-50 border-red-400 text-red-900';
                } else {
                  style = 'bg-slate-50 border-slate-200 text-slate-400';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={answered}
                  onClick={() => handlePick(optIdx)}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-start gap-3 ${style} ${
                    answered ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span className="font-num font-bold text-xs mt-0.5 text-slate-500">
                    {['ก', 'ข', 'ค', 'ง'][optIdx]}.
                  </span>
                  <span className="flex-1 leading-relaxed">{opt.text}</span>
                </button>
              );
            })}
          </div>

          {answered && (
            <div
              className={`rounded-xl p-4 border text-sm ${
                isRight
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-red-50 border-red-300 text-red-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold mb-1">
                {isRight ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>ตอบถูกต้อง! รับ +10 คะแนน</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-red-600" />
                    <span>ยังไม่ถูกต้อง — อ่านคำอธิบายเฉลย</span>
                  </>
                )}
              </div>
              <p className="text-xs leading-relaxed opacity-90">{current.explanation}</p>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-600 font-num">
            คะแนนแบบทดสอบ: <span className="font-bold text-indigo-700">{correctCount * 10} / 100</span>
          </div>
          <button
            type="button"
            disabled={!answered}
            onClick={handleNext}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              answered
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {index + 1 < randomizedQuiz.length ? 'ข้อถัดไป' : 'ดูหน้าจอสรุปผลการเรียนรู้'}
          </button>
        </div>
      </div>
    </div>
  );
}
