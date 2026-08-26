import React, { useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileCheck,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react';
import { RestaurantSettlementBatch } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useToast } from '../context/ToastContext';
import { financeApi } from '../services/api';

export const SettlementsPage: React.FC = () => {
  const { confirm } = useConfirmDialog();
  const { success, error, info } = useToast();
  const [settlements, setSettlements] = useState<RestaurantSettlementBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBatch, setSelectedBatch] = useState<RestaurantSettlementBatch | null>(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [bankRefInput, setBankRefInput] = useState('');

  const loadSettlements = async () => {
    try {
      setLoading(true);
      const list = await financeApi.getSettlements();
      setSettlements(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettlements();
  }, []);

  const handleApprove = (batch: RestaurantSettlementBatch) => {
    confirm({
      title: 'اعتماد دفعة التسوية المالية',
      description: `هل تود اعتماد دفعة التسوية رقم ${batch.batchNumber} لمطعم ${batch.restaurantNameAr} بقيمة ${batch.netPayoutAmount} ج.م للتحويل البنكي؟`,
      confirmLabel: 'اعتماد الدفعة',
      level: 'FINANCIAL',
      onConfirm: async () => {
        try {
          const updated = await financeApi.approveSettlement(batch.id);
          setSettlements((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
          success('تم اعتماد دفعة التسوية المالية بنجاح');
        } catch (err: any) {
          error('فشل الاعتماد', err.message);
        }
      },
    });
  };

  const handleOpenPayModal = (batch: RestaurantSettlementBatch) => {
    setSelectedBatch(batch);
    setBankRefInput(`CIB-TRX-${Math.floor(100000 + Math.random() * 900000)}`);
    setIsPayModalOpen(true);
  };

  const handleConfirmPaid = async () => {
    if (!selectedBatch || !bankRefInput.trim()) return;

    try {
      const updated = await financeApi.markSettlementPaid(selectedBatch.id, bankRefInput.trim());
      setSettlements((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setIsPayModalOpen(false);
      success('تم تسجيل الحوالة البنكية وتحديث حالة التسوية إلى مدفوعة');
    } catch (err: any) {
      error('فشل تسجيل الحوالة', err.message);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">تسويات مستحقات المطاعم الشريكة</h2>
          <p className="text-xs text-slate-400">
            حسابات دورية أسبوعية/شهرية، خصم عمولات المنصة، وأوامر الصرف والتحويل البنكي
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => info('تم تصدير كشف التسويات بصيغة PDF')}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>تصدير كشف التحويلات</span>
          </button>
          <button
            onClick={loadSettlements}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Settlements Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-bold">
                <th className="py-3.5 px-4">رقم الدفعة</th>
                <th className="py-3.5 px-4">المطعم الشريك</th>
                <th className="py-3.5 px-4">فترة التسوية</th>
                <th className="py-3.5 px-4">الطلبات</th>
                <th className="py-3.5 px-4">إجمالي المبيعات</th>
                <th className="py-3.5 px-4">عمولة دروڤا</th>
                <th className="py-3.5 px-4">صافي التحويل للمطعم</th>
                <th className="py-3.5 px-4">الحساب البنكي (IBAN)</th>
                <th className="py-3.5 px-4">الحالة</th>
                <th className="py-3.5 px-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {settlements.map((batch) => (
                <tr key={batch.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{batch.batchNumber}</td>

                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-200">{batch.restaurantNameAr}</p>
                    <span className="text-[10px] text-slate-400">فرع التجمع / المعادي</span>
                  </td>

                  <td className="py-3.5 px-4 font-mono text-slate-300">{batch.period}</td>

                  <td className="py-3.5 px-4 font-mono font-bold text-slate-300">{batch.ordersCount} طلب</td>

                  <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                    {batch.grossSalesAmount.toLocaleString('ar-EG')} ج.م
                  </td>

                  <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                    -{batch.commissionDeducted.toLocaleString('ar-EG')} ج.م
                  </td>

                  <td className="py-3.5 px-4 font-mono font-extrabold text-sm text-emerald-400">
                    {batch.netPayoutAmount.toLocaleString('ar-EG')} ج.م
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-300">{batch.bankDetails.bankName}</p>
                    <span className="font-mono text-[10px] text-slate-400" dir="ltr">
                      {batch.bankDetails.iban}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <StatusBadge status={batch.status} size="sm" type="settlement" />
                    {batch.bankReferenceNumber && (
                      <span className="block font-mono text-[10px] text-emerald-400/80 mt-1">
                        مرجع: {batch.bankReferenceNumber}
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    {batch.status === 'PENDING' && (
                      <button
                        onClick={() => handleApprove(batch)}
                        className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px] transition-colors"
                      >
                        اعتماد الدفعة
                      </button>
                    )}

                    {batch.status === 'APPROVED' && (
                      <button
                        onClick={() => handleOpenPayModal(batch)}
                        className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-[11px] transition-colors"
                      >
                        توثيق التحويل
                      </button>
                    )}

                    {batch.status === 'PAID' && (
                      <span className="text-[11px] font-bold text-slate-500">تم التحويل</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pay Modal */}
      {isPayModalOpen && selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-slate-100">توثيق التحويل البنكي للمطعم</h3>
              </div>
              <button
                onClick={() => setIsPayModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <p className="text-slate-400">
                  المطعم: <strong className="text-slate-200">{selectedBatch.restaurantNameAr}</strong>
                </p>
                <p className="text-slate-400">
                  المبلغ الصافي المحول:{' '}
                  <strong className="text-emerald-400 font-mono text-sm">
                    {selectedBatch.netPayoutAmount.toLocaleString('ar-EG')} ج.م
                  </strong>
                </p>
                <p className="text-slate-400">
                  البنك: <span className="text-slate-300">{selectedBatch.bankDetails.bankName}</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">
                  رقم الإشعار / مرجع الحوالة البنكية (Bank Transfer Reference):
                </label>
                <input
                  type="text"
                  value={bankRefInput}
                  onChange={(e) => setBankRefInput(e.target.value)}
                  placeholder="مثال: CIB-TXN-8849202"
                  className="w-full p-2.5 text-xs font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="p-4 px-6 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={handleConfirmPaid}
                disabled={!bankRefInput.trim()}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors disabled:opacity-40"
              >
                تأكيد وتسجيل الحوالة
              </button>
              <button
                onClick={() => setIsPayModalOpen(false)}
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
