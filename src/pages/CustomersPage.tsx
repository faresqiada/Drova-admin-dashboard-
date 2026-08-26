import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Calendar,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  Shield,
  ShoppingBag,
  Unlock,
  User,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Customer } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useToast } from '../context/ToastContext';
import { customersApi } from '../services/api';

export const CustomersPage: React.FC = () => {
  const { confirm } = useConfirmDialog();
  const { success, error } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const list = await customersApi.getCustomers({ search: searchQuery });
      setCustomers(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleBlock = (customer: Customer) => {
    const isBlocked = customer.status === 'BLOCKED';
    confirm({
      title: isBlocked ? 'إلغاء حظر العميل' : 'حظر حساب العميل نهائياً',
      description: isBlocked
        ? `هل تريد إعادة تفعيل حساب العميل ${customer.fullName} للسماح له بطلب وجبات جديدة؟`
        : `سيتم حظر العميل ${customer.fullName} ومنعه من إنشاء أي طلبات جديدة. يرجى توثيق سبب الحظر.`,
      confirmLabel: isBlocked ? 'إلغاء الحظر وتفعيل الحساب' : 'تأكيد حظر العميل',
      level: isBlocked ? 'APPROVAL' : 'DANGEROUS',
      requireReasonInput: !isBlocked,
      reasonPlaceholder: 'سبب الحظر (إلغاءات كيدية متكررة، سوء معاملة الكباتن...)',
      onConfirm: async (reason) => {
        try {
          const updated = await customersApi.updateCustomerStatus(
            customer.id,
            isBlocked ? 'ACTIVE' : 'BLOCKED',
            reason
          );
          setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
          setSelectedCustomer(updated);
          success(isBlocked ? 'تم إلغاء حظر العميل بنجاح' : 'تم حظر حساب العميل');
        } catch (err: any) {
          error('فشل تغيير حالة العميل', err.message);
        }
      },
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">إدارة قاعدة العملاء</h2>
          <p className="text-xs text-slate-400">متابعة سجلات الطلبات، أرصدة المحافظ، والنزاعات والشكاوى</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          className="flex gap-3"
        >
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث باسم العميل، كود العميل (CST-5510)، رقم الهاتف، أو البريد الإلكتروني..."
              className="w-full px-4 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-colors shrink-0"
          >
            بحث
          </button>
        </form>
      </div>

      {/* Customers Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-bold">
                <th className="py-3.5 px-4">العميل</th>
                <th className="py-3.5 px-4">الهاتف والبريد</th>
                <th className="py-3.5 px-4">المدينة والعنوان الافتراضي</th>
                <th className="py-3.5 px-4">إجمالي الطلبات</th>
                <th className="py-3.5 px-4">إجمالي الإنفاق</th>
                <th className="py-3.5 px-4">رصيد المحفظة</th>
                <th className="py-3.5 px-4">الشكاوى</th>
                <th className="py-3.5 px-4">الحالة</th>
                <th className="py-3.5 px-4 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {customers.map((cst) => (
                <tr
                  key={cst.id}
                  onClick={() => setSelectedCustomer(cst)}
                  className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={cst.avatarUrl}
                        alt={cst.fullName}
                        className="w-9 h-9 rounded-full object-cover border border-slate-700"
                      />
                      <div>
                        <p className="font-bold text-slate-200">{cst.fullName}</p>
                        <span className="text-[10px] font-mono text-slate-400">{cst.customerCode}</span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-mono text-slate-200" dir="ltr">
                      {cst.phone}
                    </p>
                    <span className="text-[10px] text-slate-500 font-mono">{cst.email}</span>
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="text-slate-200">{cst.city}</p>
                    <span className="text-[10px] text-slate-400 truncate max-w-[200px] block">
                      {cst.defaultAddress}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 font-mono font-bold text-slate-200">{cst.totalOrders} طلب</td>

                  <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                    {cst.totalSpent.toLocaleString('ar-EG')} ج.م
                  </td>

                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                    {cst.walletBalance.toLocaleString('ar-EG')} ج.م
                  </td>

                  <td className="py-3.5 px-4">
                    {cst.complaintsCount > 0 ? (
                      <span className="text-[11px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                        {cst.complaintsCount} شكاوى
                      </span>
                    ) : (
                      <span className="text-slate-500 text-[11px]">لا يوجد</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <StatusBadge status={cst.status} size="sm" type="customer" />
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCustomer(cst);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-300 font-semibold text-[11px]"
                    >
                      الملف
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={selectedCustomer.avatarUrl}
                  alt={selectedCustomer.fullName}
                  className="w-12 h-12 rounded-full object-cover border-2 border-slate-700"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-100">{selectedCustomer.fullName}</h3>
                    <StatusBadge status={selectedCustomer.status} size="sm" type="customer" />
                  </div>
                  <p className="text-xs text-slate-400 font-mono">{selectedCustomer.customerCode}</p>
                </div>
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <span className="text-xs text-slate-400 block mb-1">رصيد المحفظة الحالي</span>
                  <span className="text-xl font-mono font-black text-emerald-400">
                    {selectedCustomer.walletBalance.toLocaleString('ar-EG')} ج.م
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <span className="text-xs text-slate-400 block mb-1">إجمالي ما تم إنفاقه</span>
                  <span className="text-xl font-mono font-black text-slate-200">
                    {selectedCustomer.totalSpent.toLocaleString('ar-EG')} ج.م
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-300">
                  <span className="text-slate-500">العنوان المسجل:</span>
                  <span>{selectedCustomer.defaultAddress}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span className="text-slate-500">تاريخ الانضمام:</span>
                  <span className="font-mono">{selectedCustomer.joinedAt}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span className="text-slate-500">آخر طلب مسجل:</span>
                  <span className="font-mono">{selectedCustomer.lastOrderAt}</span>
                </div>
              </div>
            </div>

            <div className="p-4 px-6 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={() => handleToggleBlock(selectedCustomer)}
                className={`px-4 py-2 text-xs font-bold rounded-xl border transition-colors flex items-center gap-1.5 ${
                  selectedCustomer.status === 'BLOCKED'
                    ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30 hover:bg-emerald-600/30'
                    : 'bg-rose-600/20 text-rose-300 border-rose-500/30 hover:bg-rose-600/30'
                }`}
              >
                {selectedCustomer.status === 'BLOCKED' ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                <span>{selectedCustomer.status === 'BLOCKED' ? 'إلغاء حظر الحساب' : 'حظر العميل'}</span>
              </button>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
