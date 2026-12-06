import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  Shield,
  Truck,
  User,
  X,
} from 'lucide-react';
import { Captain, Order, OrderStatus } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useToast } from '../context/ToastContext';
import { ordersApi } from '../services/api';

interface OrderDetailModalProps {
  order: Order | null;
  captains: Captain[];
  onClose: () => void;
  onOrderUpdated: (updatedOrder: Order) => void;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  captains,
  onClose,
  onOrderUpdated,
}) => {
  const { confirm } = useConfirmDialog();
  const { success, error } = useToast();
  const [selectedCaptainId, setSelectedCaptainId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  if (!order) return null;

  const handleStatusChange = (newStatus: OrderStatus) => {
    confirm({
      title: 'تغيير حالة الطلب',
      description: `هل أنت متأكد من تغيير حالة الطلب ${order.orderNumber} إلى "${newStatus}"؟`,
      confirmLabel: 'تحديث الحالة',
      level: 'ADMIN',
      onConfirm: async () => {
        try {
          const updated = await ordersApi.updateOrderStatus(order.id, newStatus);
          onOrderUpdated(updated);
          success('تم تحديث حالة الطلب بنجاح');
        } catch (err: any) {
          error('فشل تحديث الطلب', err.message);
        }
      },
    });
  };

  const handleCancelOrder = () => {
    confirm({
      title: 'إلغاء الطلب إدارياً',
      description: `سيتم إلغاء الطلب ${order.orderNumber} وتحويل المبالغ المستردة إن وجدت. يرجى توثيق سبب الإلغاء.`,
      confirmLabel: 'تأكيد الإلغاء',
      level: 'DANGEROUS',
      requireReasonInput: true,
      reasonPlaceholder: 'مثال: تعذر التواصل مع العميل / المطعم مغلق / بطلب من العميل',
      onConfirm: async (reason) => {
        try {
          const updated = await ordersApi.updateOrderStatus(order.id, 'cancelled', reason);
          onOrderUpdated(updated);
          success('تم إلغاء الطلب بنجاح');
        } catch (err: any) {
          error('فشل إلغاء الطلب', err.message);
        }
      },
    });
  };

  const handleAssignCaptain = async () => {
    if (!selectedCaptainId) return;
    try {
      const updated = await ordersApi.assignCaptain(order.id, selectedCaptainId);
      onOrderUpdated(updated);
      setIsAssigning(false);
      success('تم إسناد الكابتن بنجاح');
    } catch (err: any) {
      error('فشل إسناد الكابتن', err.message);
    }
  };

  const availableCaptains = captains.filter((c) => c.isOnline && c.kycStatus === 'APPROVED');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-5 px-6 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-lg font-black text-slate-100 font-mono">{order.orderNumber}</h3>
                <StatusBadge status={order.status} size="sm" />
              </div>
              <p className="text-xs text-slate-400">تاريخ الإنشاء: {order.createdAt}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Lifecycle Progress Bar */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-3">
              <span>مسار دورة الطلب</span>
              <span className="text-amber-400">المسافة المقدرة: {order.deliveryDistanceKm} كم</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  'pending',
                  'accepted',
                  'preparing',
                  'ready_for_pickup',
                  'assigned',
                  'picked_up',
                  'on_the_way',
                  'delivered',
                  'completed',
                ] as OrderStatus[]
              ).map((st, i) => {
                const isCurrent = order.status === st;
                const isPassed = order.timeline.some((t) => t.status === st);
                return (
                  <button
                    key={st}
                    onClick={() => handleStatusChange(st)}
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all ${
                      isCurrent
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-md shadow-amber-500/20'
                        : isPassed
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Columns: Customer, Restaurant, Captain */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Customer Box */}
            <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-800/80 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
                <User className="w-4 h-4" />
                <span>بيانات العميل</span>
              </div>
              <p className="text-sm font-bold text-slate-200">{order.customer.name}</p>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Phone className="w-3.5 h-3.5 text-slate-500" />
                <span dir="ltr">{order.customer.phone}</span>
              </div>
              <div className="flex items-start gap-1.5 text-xs text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <span>{order.customer.address}</span>
              </div>
              {order.customer.buildingFloor && (
                <p className="text-[11px] text-slate-400 bg-slate-900 p-2 rounded-lg border border-slate-800">
                  {order.customer.buildingFloor}
                </p>
              )}
            </div>

            {/* Restaurant Box */}
            <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-800/80 space-y-2.5">
              <div className="flex items-center gap-2 text-sky-400 text-xs font-bold">
                <Building2 className="w-4 h-4" />
                <span>بيانات المطعم</span>
              </div>
              <p className="text-sm font-bold text-slate-200">{order.restaurant.nameAr}</p>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Phone className="w-3.5 h-3.5 text-slate-500" />
                <span dir="ltr">{order.restaurant.phone}</span>
              </div>
              <div className="flex items-start gap-1.5 text-xs text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <span>{order.restaurant.address}</span>
              </div>
              <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20">
                فرع {order.restaurant.branch}
              </span>
            </div>

            {/* Captain Box */}
            <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-teal-400 text-xs font-bold">
                  <Truck className="w-4 h-4" />
                  <span>الكابتن المكلّف</span>
                </div>
                {!isAssigning && (
                  <button
                    onClick={() => setIsAssigning(true)}
                    className="text-[11px] font-semibold text-amber-400 hover:underline"
                  >
                    {order.captain ? 'تغيير' : 'إسناد كابتن'}
                  </button>
                )}
              </div>

              {isAssigning ? (
                <div className="space-y-2 pt-1">
                  <select
                    value={selectedCaptainId}
                    onChange={(e) => setSelectedCaptainId(e.target.value)}
                    className="w-full text-xs bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200"
                  >
                    <option value="">اختر كابتن متصل...</option>
                    {availableCaptains.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} - {c.vehiclePlate} ({c.zone})
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleAssignCaptain}
                      className="px-3 py-1 bg-amber-500 text-slate-950 font-bold rounded-lg text-xs"
                    >
                      تأكيد
                    </button>
                    <button
                      onClick={() => setIsAssigning(false)}
                      className="px-3 py-1 bg-slate-800 text-slate-300 rounded-lg text-xs"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              ) : order.captain ? (
                <>
                  <p className="text-sm font-bold text-slate-200">{order.captain.name}</p>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Phone className="w-3.5 h-3.5 text-slate-500" />
                    <span dir="ltr">{order.captain.phone}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="font-mono">{order.captain.plateNumber}</span>
                    <span className="text-amber-400 font-bold">★ {order.captain.rating}</span>
                  </div>
                </>
              ) : (
                <div className="p-3 text-center text-xs text-amber-400/80 bg-amber-500/5 rounded-xl border border-amber-500/20">
                  لم يتم تعيين كابتن حتى الآن
                </div>
              )}
            </div>
          </div>

          {/* Items & Financial Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Items Ordered */}
            <div className="p-5 rounded-2xl bg-slate-950/50 border border-slate-800/80 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">محتويات وأصناف الطلب</h4>
              <div className="divide-y divide-slate-800/60">
                {order.items.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-amber-400 font-bold flex items-center justify-center font-mono">
                          {item.quantity}
                        </span>
                        <span className="font-bold text-slate-200">{item.name}</span>
                      </div>
                      {item.options && item.options.length > 0 && (
                        <p className="text-[11px] text-slate-400 mr-7 mt-0.5">{item.options.join(' • ')}</p>
                      )}
                      {item.notes && (
                        <p className="text-[11px] text-amber-400/80 mr-7 mt-0.5 italic">ملاحظة: {item.notes}</p>
                      )}
                    </div>
                    <span className="font-mono font-bold text-slate-200 shrink-0">
                      {((Number(item.unitPrice) || 0) * (Number(item.quantity) || 0)).toLocaleString('ar-EG')} ج.م
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Details */}
            <div className="p-5 rounded-2xl bg-slate-950/50 border border-slate-800/80 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">الحسابات والرسوم المالية</h4>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span>قيمة المأكولات (Subtotal):</span>
                  <span className="font-mono text-slate-200">{order.subtotal.toLocaleString('ar-EG')} ج.م</span>
                </div>

                <div className="flex items-center justify-between text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span>رسوم التوصيل ({order.deliveryDistanceKm} كم × 7 ج.م):</span>
                    <span className="text-[10px] px-1 rounded bg-amber-500/10 text-amber-300 font-mono">7 EGP/km</span>
                  </div>
                  <span className="font-mono text-slate-200">{order.deliveryFee.toLocaleString('ar-EG')} ج.م</span>
                </div>

                <div className="flex items-center justify-between text-slate-400">
                  <span>رسوم الخدمة والمنصة:</span>
                  <span className="font-mono text-slate-200">{order.serviceFee.toLocaleString('ar-EG')} ج.م</span>
                </div>

                {order.discount > 0 && (
                  <div className="flex items-center justify-between text-emerald-400 font-semibold">
                    <span>الخصم والعروض:</span>
                    <span className="font-mono">-{order.discount.toLocaleString('ar-EG')} ج.م</span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-sm font-bold text-slate-100">
                  <span>الإجمالي النهائي المطلوب:</span>
                  <span className="font-mono text-amber-400 text-base">
                    {order.totalAmount.toLocaleString('ar-EG')} ج.م
                  </span>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs">
                  <span className="text-slate-400">طريقة الدفع:</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 font-bold border border-slate-700">
                    {order.paymentMethod === 'CASH'
                      ? 'دفع نقدي عند الاستلام (كاش)'
                      : order.paymentMethod === 'CREDIT_CARD'
                      ? 'بطاقة بنكية (فيزا / ماستركارد)'
                      : 'محفظة دروڤا'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="p-5 rounded-2xl bg-slate-950/50 border border-slate-800/80 space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">سجل تتبع مراحل الطلب</h4>
            <div className="relative border-r border-slate-800 pr-4 space-y-3 mr-2">
              {order.timeline.map((evt, idx) => (
                <div key={idx} className="relative text-xs">
                  <div className="absolute -right-[21px] top-1 w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-slate-950" />
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">{evt.status}</span>
                    <span className="text-[11px] text-slate-500 font-mono">{evt.timestamp}</span>
                  </div>
                  {evt.note && <p className="text-[11px] text-slate-400 mt-0.5">{evt.note}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 px-6 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={handleCancelOrder}
            disabled={order.status === 'cancelled' || order.status === 'completed'}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600/20 text-rose-300 border border-rose-500/30 hover:bg-rose-600/30 transition-colors disabled:opacity-40"
          >
            إلغاء الطلب إدارياً
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
};
