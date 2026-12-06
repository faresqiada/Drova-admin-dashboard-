import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Filter,
  Package,
  Plus,
  RefreshCw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { Captain, Order, OrderStatus } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { OrderDetailModal } from './OrderDetailModal';
import { captainsApi, ordersApi } from '../services/api';
import { useToast } from '../context/ToastContext';

interface OrdersPageProps {
  initialSelectedOrder?: Order | null;
  onClearInitialOrder?: () => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  initialSelectedOrder,
  onClearInitialOrder,
}) => {
  const { info } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [captains, setCaptains] = useState<Captain[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<string>('ALL');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(initialSelectedOrder || null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ordList, cptList] = await Promise.all([
        ordersApi.getOrders({
          search: searchQuery,
          status: statusFilter,
          paymentMethod: paymentFilter,
        }),
        captainsApi.getCaptains(),
      ]);
      setOrders(ordList);
      setCaptains(cptList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, paymentFilter]);

  useEffect(() => {
    if (initialSelectedOrder) {
      setSelectedOrder(initialSelectedOrder);
    }
  }, [initialSelectedOrder]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleExportCsv = () => {
    if (orders.length === 0) {
      info('لا توجد طلبات لتصديرها بالفلتر الحالي');
      return;
    }

    const headers = [
      'رقم الطلب',
      'العميل',
      'هاتف العميل',
      'العنوان',
      'المطعم',
      'الكابتن',
      'المسافة (كم)',
      'المبلغ الإجمالي',
      'طريقة الدفع',
      'حالة الدفع',
      'الحالة',
      'تاريخ الإنشاء',
    ];

    const rows = orders.map((o) => [
      o.orderNumber,
      o.customer?.name ?? '',
      o.customer?.phone ?? '',
      o.customer?.address ?? '',
      o.restaurant?.nameAr || o.restaurant?.name || '',
      o.captain?.name ?? '',
      o.deliveryDistanceKm ?? '',
      o.totalAmount ?? '',
      o.paymentMethod ?? '',
      o.paymentStatus ?? '',
      o.status ?? '',
      o.createdAt ?? '',
    ]);

    const escapeCell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `drova-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    info(`تم تصدير ${orders.length} طلب إلى ملف CSV`);
  };

  const handleOrderUpdated = (updatedOrder: Order) => {
    setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
    setSelectedOrder(updatedOrder);
  };

  const statusesList: Array<{ id: string; label: string }> = [
    { id: 'ALL', label: 'جميع الحالات' },
    { id: 'pending', label: 'قيد الانتظار' },
    { id: 'accepted', label: 'مقبول' },
    { id: 'preparing', label: 'جاري التحضير' },
    { id: 'ready_for_pickup', label: 'جاهز للاستلام' },
    { id: 'assigned', label: 'مسند لكابتن' },
    { id: 'picked_up', label: 'تم الاستلام' },
    { id: 'on_the_way', label: 'في الطريق' },
    { id: 'delivered', label: 'تم التوصيل' },
    { id: 'completed', label: 'مكتمل' },
    { id: 'cancelled', label: 'ملغي' },
    { id: 'rejected', label: 'مرفوض' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">إدارة ومتابعة دورة الطلبات</h2>
          <p className="text-xs text-slate-400">تتبع حي للطلبات من التجهيز حتى التسليم وتوزيع المناديب</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>تصدير CSV</span>
          </button>
          <button
            onClick={loadData}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="تحديث"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث برقم الطلب (مثال: DRV-84920)، اسم العميل، رقم الهاتف، أو المطعم..."
              className="w-full pl-4 pr-10 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Payment Filter */}
          <div className="w-full md:w-48">
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="ALL">جميع طرق الدفع</option>
              <option value="CASH">كاش (نقداً عند الاستلام)</option>
              <option value="CREDIT_CARD">بطاقة بنكية (فيزا)</option>
              <option value="WALLET">محفظة دروڤا</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-colors shrink-0"
          >
            بحث وتصفية
          </button>
        </form>

        {/* Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {statusesList.map((st) => {
            const isSelected = statusFilter === st.id;
            return (
              <button
                key={st.id}
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1.5 rounded-xl border whitespace-nowrap transition-all text-xs ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-sm'
                    : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-bold">
                <th className="py-3.5 px-4">رقم الطلب</th>
                <th className="py-3.5 px-4">العميل والتوصيل</th>
                <th className="py-3.5 px-4">المطعم</th>
                <th className="py-3.5 px-4">الكابتن المكلف</th>
                <th className="py-3.5 px-4">المسافة / الأجرة</th>
                <th className="py-3.5 px-4">المبلغ الإجمالي</th>
                <th className="py-3.5 px-4">طريقة الدفع</th>
                <th className="py-3.5 px-4">الحالة</th>
                <th className="py-3.5 px-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <Package className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                    <p className="text-sm font-semibold">لا توجد طلبات مطابقة لمعايير البحث الحالية</p>
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                      {order.orderNumber}
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-200">{order.customer.name}</p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[180px]">{order.customer.address}</p>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-200">{order.restaurant.nameAr}</p>
                      <span className="text-[10px] text-slate-400">{order.restaurant.branch}</span>
                    </td>

                    <td className="py-3.5 px-4">
                      {order.captain ? (
                        <div>
                          <p className="font-bold text-slate-200">{order.captain.name}</p>
                          <span className="text-[10px] font-mono text-teal-400">{order.captain.plateNumber}</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-amber-400/80 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                          بانتظار كابتن
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-mono text-slate-300">{order.deliveryDistanceKm} كم</span>
                      <span className="text-[10px] text-slate-500 block">({order.deliveryFee} ج.م)</span>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-extrabold text-slate-100 whitespace-nowrap">
                      {order.totalAmount.toLocaleString('ar-EG')} ج.م
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="text-[11px] font-semibold text-slate-300">
                        {order.paymentMethod === 'CASH'
                          ? 'كاش'
                          : order.paymentMethod === 'CREDIT_CARD'
                          ? 'فيزا'
                          : 'محفظة'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={order.status} size="sm" />
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrder(order);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-300 font-semibold text-[11px] transition-colors"
                      >
                        التفاصيل
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          captains={captains}
          onClose={() => {
            setSelectedOrder(null);
            if (onClearInitialOrder) onClearInitialOrder();
          }}
          onOrderUpdated={handleOrderUpdated}
        />
      )}
    </div>
  );
};
