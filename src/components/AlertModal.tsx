import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { AlertModalData } from '../types/game';
import { soundEngine } from '../utils/audio';

interface AlertModalProps {
  alert: AlertModalData | null;
  onClose: () => void;
}

export default function AlertModal({ alert, onClose }: AlertModalProps) {
  if (!alert) return null;

  const iconMap = {
    success: <CheckCircle2 className="w-12 h-12 text-emerald-600" />,
    error: <XCircle className="w-12 h-12 text-red-600" />,
    warning: <AlertTriangle className="w-12 h-12 text-amber-600" />,
    info: <Info className="w-12 h-12 text-sky-600" />,
  };

  const btnStyleMap = {
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    error: 'bg-red-600 hover:bg-red-700 text-white',
    warning: 'bg-amber-500 hover:bg-amber-600 text-slate-950',
    info: 'bg-sky-600 hover:bg-sky-700 text-white',
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl p-6 text-center space-y-4">
        <div className="flex justify-center">{iconMap[alert.type]}</div>
        <h3 className="text-xl font-bold text-slate-900">{alert.title}</h3>
        <p className="text-sm text-slate-700 leading-relaxed">{alert.message}</p>
        {alert.detail && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 leading-relaxed text-left">
            {alert.detail}
          </div>
        )}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className={`w-full py-2.5 px-5 rounded-xl font-semibold text-sm transition-colors cursor-pointer ${btnStyleMap[alert.type]}`}
          >
            {alert.confirmLabel || 'ตกลง'}
          </button>
        </div>
      </div>
    </div>
  );
}
