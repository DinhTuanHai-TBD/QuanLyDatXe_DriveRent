import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useApp();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-[max(12px,env(safe-area-inset-top))] inset-x-3 sm:top-auto sm:left-auto sm:bottom-5 sm:right-5 z-[10050] flex flex-col gap-2 sm:w-full sm:max-w-sm pointer-events-none no-print"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          let icon = <Info className="w-4 h-4 text-sky-600 shrink-0" />;
          let iconWrapClass = 'bg-sky-50 border-sky-200/80';
          let borderClass = 'border-sky-200/90';

          if (toast.type === 'success') {
            icon = <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />;
            iconWrapClass = 'bg-emerald-50 border-emerald-200/80';
            borderClass = 'border-emerald-200/90';
          } else if (toast.type === 'error') {
            icon = <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />;
            iconWrapClass = 'bg-rose-50 border-rose-200/80';
            borderClass = 'border-rose-200/90';
          } else if (toast.type === 'warning') {
            icon = <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />;
            iconWrapClass = 'bg-amber-50 border-amber-200/80';
            borderClass = 'border-amber-200/90';
          }

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              role="status"
              className={`pointer-events-auto w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl border bg-white/95 backdrop-blur-xl shadow-[0_12px_32px_-8px_rgba(15,23,42,0.22)] ${borderClass}`}
            >
              <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${iconWrapClass}`}>
                {icon}
              </div>
              <div className="flex-1 min-w-0 text-[13px] sm:text-sm font-semibold leading-snug text-slate-800 break-words">
                {toast.message}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Đóng thông báo"
                className="w-7 h-7 -mr-1 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
