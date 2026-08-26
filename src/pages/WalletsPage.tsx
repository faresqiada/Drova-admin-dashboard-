import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  DollarSign,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Truck,
  User,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { WalletAccount } from '../types';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useToast } from '../context/ToastContext';
import { financeApi } from '../services/api';

export const WalletsPage: React.FC = () => {
  const { confirm } = useConfirmDialog();
  const { success, error } = useToast();
  const [wallets, setWallets] = useState<WalletAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'CUSTOMER' | 'CAPTAIN' | 'RESTAURANT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWallet, setSelectedWallet] = useState<WalletAccount | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState<number>(0);
  const [adjustType, setAdjustType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjustReason, setAdjustReason] = useState('');

  const loadWallets = async () => {
    try {
      setLoading(true);
      const list = await financeApi.getWallets(typeFilter, searchQuery);
      setWallets(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWallets();
  }, [typeFilter]);

  const handleOpenAdjust = (wallet: WalletAccount) => {
    setSelectedWallet(wallet);
    setAdjustAmount(50);
    setAdjustType('CREDIT');
    setAdjustReason('');
    setIsAdjustModalOpen(true);
  };

  const handleConfirmAdjust = () => {
    if (!selectedWallet || adjustAmount <= 0 || !adjustReason.trim()) return;

    confirm({
      title: adjustType === 'CREDIT' ? 'إيداع رصيد مالي بالمحفظة' : 'خصم رصيد مالي من المحفظة',
      description: `سيتم ${adjustType === 'CREDIT' ? 'إيداع' : 'خصم'} مبلغ ${adjustAmount} ج.م في حساب ${
        selectedWallet.ownerName
      }. سيتم تسجيل العملية في سجل التدقيق الرقابي.`,
      confirmLabel: 'تأكيد العملية المالية',
      level: 'FINANCIAL',
      onConfirm: async () => {
        try {
          const updated = await financeApi.adjustWalletBalance(
            selectedWallet.id,
            adjustAmount,
            adjustType,
            adjustReason.trim()
          );
          setWallets((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
          setIsAdjustModalOpen(false);
          success(`تم ${adjustType === 'CREDIT' ? 'إيداع' : 'خصم'} المبلغ بنجاح وتحديث المحفظة`);
        } catch (err: any) {
          error('فشلت العملية المالية', err.message);
        }
      },
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">إدارة المحافظ والمعاملات المالية</h2>
          <p className="text-xs text-slate-400">
            فحص أرصدة العملاء، مستحقات الكباتن، وإجراء التعديلات المالية والتعويضات
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث برقم الحساب، اسم المالك، رقم الهاتف..."
            className="w-full px-4 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="w-full md:w-56">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="w-full px-3 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200"
          >
            <option value="ALL">جميع أنواع الحسابات</option>
            <option value="CUSTOMER">محافظ العملاء</option>
            <option value="CAPTAIN">محافظ الكباتن</option>
            <option value="RESTAURANT">محافظ المطاعم</option>
          </select>
        </div>

        <button
          onClick={loadWallets}
          className="px-5 py-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-colors shrink-0"
        >
          بحث وتصفية
        </button>
      </div>

      {/* Wallets Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-bold">
                <th className="py-3.5 px-4">رقم المحفظة</th>
                <th className="py-3.5 px-4">صاحب الحساب</th>
                <th className="py-3.5 px-4">نوع المحفظة</th>
                <th className="py-3.5 px-4">الرصيد الحالي</th>
                <th className="py-3.5 px-4">آخر حركة مالية</th>
                <th className="py-3.5 px-4">حالة الحساب</th>
                <th className="py-3.5 px-4 text-center">إجراء مالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {wallets.map((wallet) => (
                <tr key={wallet.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{wallet.accountNumber}</td>

                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-200">{wallet.ownerName}</p>
                    <span className="text-[10px] font-mono text-slate-400" dir="ltr">
                      {wallet.phone}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold text-[11px] border border-slate-700">
                      {wallet.ownerType === 'CUSTOMER'
                        ? 'عميل'
                        : wallet.ownerType === 'CAPTAIN'
                        ? 'كابتن توصيل'
                        : 'مطعم شريك'}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 font-mono font-extrabold text-sm text-emerald-400">
                    {wallet.balance.toLocaleString('ar-EG')} ج.م
                  </td>

                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">{wallet.lastActivity}</td>

                  <td className="py-3.5 px-4">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      نشطة
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <button
                      onClick={() => handleOpenAdjust(wallet)}
                      className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition-colors"
                    >
                      تعديل الرصيد
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {isAdjustModalOpen && selectedWallet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-slate-100">تعديل رصيد المحفظة يدوياً</h3>
              </div>
              <button
                onClick={() => setIsAdjustModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <p className="text-slate-400">
                  الحساب: <strong className="text-slate-200">{selectedWallet.ownerName}</strong>
                </p>
                <p className="text-slate-400 mt-1">
                  الرصيد الحالي:{' '}
                  <strong className="text-emerald-400 font-mono">
                    {selectedWallet.balance.toLocaleString('ar-EG')} ج.م
                  </strong>
                </p>
              </div>

              {/* Adjust Type */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustType('CREDIT')}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition-colors ${
                    adjustType === 'CREDIT'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  + إيداع (Credit)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType('DEBIT')}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition-colors ${
                    adjustType === 'DEBIT'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  - خصم (Debit)
                </button>
              </div>

              {/* Amount */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">المبلغ بالجنيه المصري (EGP):</label>
                <input
                  type="number"
                  min="1"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(parseFloat(e.target.value) || 0)}
                  className="w-full p-2.5 text-sm font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Reason */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  سبب العملية المالية (مطلوب لتدقيق الرقابة):
                </label>
                <textarea
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="مثال: تعويض عن صنف ناقص في طلب DRV-84920 / مكافأة حافز شيفت..."
                  className="w-full h-20 p-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>
            </div>

            <div className="p-4 px-6 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={handleConfirmAdjust}
                disabled={adjustAmount <= 0 || !adjustReason.trim()}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors disabled:opacity-40"
              >
                تأكيد العملية
              </button>
              <button
                onClick={() => setIsAdjustModalOpen(false)}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-800 text-slate-300"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
