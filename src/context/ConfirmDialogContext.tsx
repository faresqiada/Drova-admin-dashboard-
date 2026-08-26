import React, { createContext, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';

export type ActionSecurityLevel = 'READ_ONLY' | 'ADMIN' | 'DANGEROUS' | 'APPROVAL' | 'FINANCIAL';

interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  level?: ActionSecurityLevel;
  requireReasonInput?: boolean;
  reasonPlaceholder?: string;
  onConfirm: (reason?: string) => Promise<void> | void;
}

interface ConfirmDialogContextType {
  confirm: (options: ConfirmOptions) => void;
}

const ConfirmDialogContext = createContext<ConfirmDialogContextType | undefined>(undefined);

export const ConfirmDialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = (opts: ConfirmOptions) => {
    setOptions(opts);
    setReason('');
    setError(null);
    setIsOpen(true);
  };

  const handleClose = () => {
    if (loading) return;
    setIsOpen(false);
    setOptions(null);
    setReason('');
    setError(null);
  };

  const handleConfirm = async () => {
    if (!options) return;
    if (options.requireReasonInput && !reason.trim()) {
      setError('يرجى كتابة سبب العملية للمتابعة وسجل الرقابة');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await options.onConfirm(reason.trim());
      setIsOpen(false);
      setOptions(null);
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء تنفيذ العملية');
    } finally {
      setLoading(false);
    }
  };

  const getLevelBadge = (level?: ActionSecurityLevel) => {
    switch (level) {
      case 'FINANCIAL':
        return {
          icon: ShieldAlert,
          title: 'عملية مالية حساسة',
          badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
          btnClass: 'bg-emerald-600 hover:bg-emerald-500 text-white',
        };
      case 'DANGEROUS':
        return {
          icon: AlertTriangle,
          title: 'إجراء خطير / إيقاف',
          badgeClass: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
          btnClass: 'bg-rose-600 hover:bg-rose-500 text-white',
        };
      case 'APPROVAL':
        return {
          icon: CheckCircle2,
          title: 'إجراء اعتماد وتفعيل',
          badgeClass: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
          btnClass: 'bg-sky-600 hover:bg-sky-500 text-white',
        };
      default:
        return {
          icon: ShieldAlert,
          title: 'إجراء إداري رسمي',
          badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
          btnClass: 'bg-amber-600 hover:bg-amber-500 text-white',
        };
    }
  };

  const currentLevelConfig = getLevelBadge(options?.level);
  const LevelIcon = currentLevelConfig.icon;

  return (
    <ConfirmDialogContext.Provider value={{ confirm }}>
      {children}

      {isOpen && options && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-800/80 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-slate-800/80 text-amber-400 border border-slate-700/50">
                  <LevelIcon className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-100">{options.title}</h3>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${currentLevelConfig.badgeClass}`}
                    >
                      {currentLevelConfig.title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">سيتم تسجيل هذه العملية في سجل الرقابة الإدارية</p>
                </div>
              </div>
              <button
                onClick={handleClose}
                disabled={loading}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-300 leading-relaxed">{options.description}</p>

              {options.requireReasonInput && (
                <div className="space-y-1.5 pt-2">
                  <label className="text-xs font-semibold text-slate-300 block">
                    سبب الإجراء (إلزامي للتوثيق الإداري) <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={options.reasonPlaceholder || 'اكتب سبب القرار أو الملاحظة الإدارية...'}
                    className="w-full h-24 px-3.5 py-2.5 text-sm bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 resize-none"
                  />
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 px-6 bg-slate-950/60 border-t border-slate-800/80 flex items-center justify-end gap-3">
              <button
                onClick={handleClose}
                disabled={loading}
                className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-slate-100 hover:bg-slate-800/60 rounded-xl transition-colors"
              >
                {options.cancelLabel || 'إلغاء'}
              </button>
              <button
                onClick={handleConfirm}
                disabled={loading}
                className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all shadow-lg flex items-center gap-2 ${currentLevelConfig.btnClass}`}
              >
                {loading && <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                <span>{options.confirmLabel || 'تأكيد العملية'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmDialogContext.Provider>
  );
};

export const useConfirmDialog = () => {
  const ctx = useContext(ConfirmDialogContext);
  if (!ctx) throw new Error('useConfirmDialog must be used within ConfirmDialogProvider');
  return ctx;
};
