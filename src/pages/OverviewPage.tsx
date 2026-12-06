import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
  FileCheck2,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { MetricCard } from '../components/common/MetricCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { ChartTrend } from '../components/common/ChartTrend';
import {
  Captain,
  CaptainApprovalRecord,
  Complaint,
  NavigationPage,
  Order,
  Restaurant,
  SystemConfiguration,
} from '../types';
import {
  captainApprovalsApi,
  captainsApi,
  complaintsApi,
  configApi,
  ordersApi,
  restaurantsApi,
} from '../services/api';

interface OverviewPageProps {
  onNavigate: (page: NavigationPage) => void;
  onSelectOrder: (order: Order) => void;
  onSelectApproval: (approval: CaptainApprovalRecord) => void;
  onSelectComplaint: (complaint: Complaint) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  onNavigate,
  onSelectOrder,
  onSelectApproval,
  onSelectComplaint,
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [captains, setCaptains] = useState<Captain[]>([]);
  const [approvals, setApprovals] = useState<CaptainApprovalRecord[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [config, setConfig] = useState<SystemConfiguration | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ordList, cptList, apprList, cmpList, rstList, cfg] = await Promise.all([
        ordersApi.getOrders(),
        captainsApi.getCaptains(),
        captainApprovalsApi.getApprovals(),
        complaintsApi.getComplaints(),
        restaurantsApi.getRestaurants(),
        configApi.getConfig(),
      ]);
      setOrders(ordList);
      setCaptains(cptList);
      setApprovals(apprList);
      setComplaints(cmpList);
      setRestaurants(rstList);
      setConfig(cfg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute live KPIs
  const totalOrdersCount = orders.length;
  const activeOrders = orders.filter((o) =>
    ['pending', 'accepted', 'preparing', 'ready_for_pickup', 'assigned', 'picked_up', 'on_the_way'].includes(o.status)
  );
  const completedOrders = orders.filter((o) => o.status === 'completed' || o.status === 'delivered');
  const cancelledOrders = orders.filter((o) => o.status === 'cancelled' || o.status === 'rejected');

  const activeCaptainsCount = captains.filter((c) => c.isOnline && c.kycStatus === 'APPROVED').length;
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'PENDING').length;
  const activeRestaurantsCount = restaurants.filter((r) => r.isOpen).length;
  const openComplaintsCount = complaints.filter((c) => c.status === 'OPEN' || c.status === 'IN_REVIEW').length;

  const totalGrossRevenue = orders.reduce((acc, o) => acc + o.totalAmount, 0);
  const totalDeliveryFees = orders.reduce((acc, o) => acc + o.deliveryFee, 0);
  const captainEarnings = totalDeliveryFees * ((config?.captainCommissionRatePercent ?? 80) / 100);
  const pendingSettlementsAmount = restaurants.reduce((acc, r) => acc + r.pendingSettlement, 0);

  // Weekly trend charts: counted from the orders Firestore actually returned, never a fixed series.
  const weekdayLabels = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const lastSevenDays = (() => {
    const today = new Date();
    const days: { label: string; start: number; end: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      days.push({
        label: weekdayLabels[day.getDay()],
        start: day.getTime(),
        end: day.getTime() + 24 * 60 * 60 * 1000,
      });
    }
    return days;
  })();

  const orderTimestamp = (order: Order): number => {
    const raw = (order as unknown as { createdAt?: string }).createdAt || '';
    const parsed = Date.parse(String(raw).replace(' ', 'T'));
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const ordersTrendData = lastSevenDays.map((day) => {
    const dayOrders = orders.filter((o) => {
      const t = orderTimestamp(o);
      return t >= day.start && t < day.end;
    });
    return {
      label: day.label,
      value: dayOrders.length,
      secondaryValue: dayOrders.filter((o) => o.status === 'completed' || o.status === 'delivered').length,
    };
  });

  const revenueTrendData = lastSevenDays.map((day) => {
    const total = orders
      .filter((o) => {
        const t = orderTimestamp(o);
        return t >= day.start && t < day.end;
      })
      .reduce((acc, o) => acc + (o.totalAmount || 0), 0);
    return { label: day.label, value: total };
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Top Banner with Quick Actions & Tariff Indicator */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="text-xl font-black text-slate-100">منظومة DROVA المركزية للعمليات</h2>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            متابعة لحظية لحركة الأسطول، وتوزيع الطلبات في القاهرة الكبرى والجيزة، وإدارة التوثيق المالي والرقابي.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Tariff Pill */}
          <div className="px-4 py-2 rounded-xl bg-slate-950/70 border border-amber-500/30 flex items-center gap-2 text-xs">
            <span className="text-slate-400">تسعيرة التوصيل الحالية:</span>
            <span className="font-extrabold text-amber-400 font-mono">
              {config?.deliveryFeePerKm ?? 7.0} ج.م / كم
            </span>
          </div>

          <button
            onClick={() => onNavigate('orders')}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
          >
            <Package className="w-4 h-4" />
            <span>عرض الطلبات الحية ({activeOrders.length})</span>
          </button>

          <button
            onClick={loadData}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="تحديث البيانات"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 1. Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="الطلبات النشطة حالياً"
          value={activeOrders.length}
          subtitle={`إجمالي اليوم: ${totalOrdersCount} طلب`}
          icon={Package}
          iconColor="text-amber-400"
          iconBg="bg-amber-500/10"
          badge="مباشر"
          onClick={() => onNavigate('orders')}
        />

        <MetricCard
          title="الكباتن المتصلين الآن"
          value={activeCaptainsCount}
          subtitle={`إجمالي الأسطول: ${captains.length} كابتن`}
          icon={Truck}
          iconColor="text-sky-400"
          iconBg="bg-sky-500/10"
          onClick={() => onNavigate('captains')}
        />

        <MetricCard
          title="طلبات توثيق معلقة (KYC)"
          value={pendingApprovalsCount}
          subtitle="تحتاج لمراجعة المستندات"
          icon={FileCheck2}
          iconColor="text-rose-400"
          iconBg="bg-rose-500/10"
          badge={pendingApprovalsCount > 0 ? 'مطلوب إجراء' : undefined}
          onClick={() => onNavigate('approvals')}
        />

        <MetricCard
          title="المطاعم النشطة المفتوحة"
          value={`${activeRestaurantsCount} / ${restaurants.length}`}
          subtitle="جاهزة لاستقبال الطلبات"
          icon={Building2}
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/10"
          onClick={() => onNavigate('restaurants')}
        />
      </div>

      {/* 2. Financial Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="إجمالي قيمة المبيعات (GMV)"
          value={`${totalGrossRevenue.toLocaleString('ar-EG')} ج.م`}
          subtitle="قيمة الطلبات الإجمالية"
          icon={DollarSign}
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/10"
          onClick={() => onNavigate('finance')}
        />

        <MetricCard
          title="أرباح الكباتن من التوصيل"
          value={`${captainEarnings.toLocaleString('ar-EG')} ج.م`}
          subtitle={`حصة الكابتن (${config?.captainCommissionRatePercent ?? 80}%)`}
          icon={Wallet}
          iconColor="text-teal-400"
          iconBg="bg-teal-500/10"
          onClick={() => onNavigate('wallets')}
        />

        <MetricCard
          title="تسويات المطاعم المستحقة"
          value={`${pendingSettlementsAmount.toLocaleString('ar-EG')} ج.م`}
          subtitle="جاهزة للتحويل البنكي"
          icon={Building2}
          iconColor="text-amber-400"
          iconBg="bg-amber-500/10"
          onClick={() => onNavigate('settlements')}
        />

        <MetricCard
          title="الشكاوى المفتوحة"
          value={openComplaintsCount}
          subtitle="تتطلب رد خدمة العملاء"
          icon={AlertOctagon}
          iconColor="text-rose-400"
          iconBg="bg-rose-500/10"
          badge={openComplaintsCount > 0 ? 'تنبيه' : undefined}
          onClick={() => onNavigate('complaints')}
        />
      </div>

      {/* 3. Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartTrend
          title="معدل نمو الطلبات اليومي"
          data={ordersTrendData}
          primaryColor="#f59e0b"
          secondaryColor="#38bdf8"
          primaryLabel="إجمالي الطلبات"
          secondaryLabel="الطلبات المكتملة"
          unit="طلب"
          height={220}
        />

        <ChartTrend
          title="حركة الإيرادات اليومية (EGP)"
          data={revenueTrendData}
          primaryColor="#10b981"
          primaryLabel="المبيعات الإجمالية"
          unit="ج.م"
          height={220}
        />
      </div>

      {/* 4. Live Operational Tables Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-bold text-slate-100">أحدث الطلبات في النظام</h3>
            </div>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-amber-400 hover:underline flex items-center gap-1"
            >
              <span>عرض كل الطلبات</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="pb-3 px-3">رقم الطلب</th>
                  <th className="pb-3 px-3">العميل</th>
                  <th className="pb-3 px-3">المطعم</th>
                  <th className="pb-3 px-3">الكابتن</th>
                  <th className="pb-3 px-3">المبلغ</th>
                  <th className="pb-3 px-3">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {orders.slice(0, 5).map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => onSelectOrder(order)}
                    className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3 font-mono font-bold text-amber-400">{order.orderNumber}</td>
                    <td className="py-3 px-3 font-medium text-slate-200">{order.customer.name}</td>
                    <td className="py-3 px-3 text-slate-300">{order.restaurant.nameAr}</td>
                    <td className="py-3 px-3 text-slate-400">
                      {order.captain ? order.captain.name : <span className="text-slate-500">لم يسند بعد</span>}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-200">
                      {order.totalAmount.toLocaleString('ar-EG')} ج.م
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={order.status} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Captain KYC Approvals (1 Col) */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-rose-400" />
              <h3 className="text-sm font-bold text-slate-100">طلبات التوثيق (KYC)</h3>
            </div>
            <button
              onClick={() => onNavigate('approvals')}
              className="text-xs font-semibold text-amber-400 hover:underline"
            >
              عرض الكل
            </button>
          </div>

          <div className="space-y-3">
            {approvals.filter((a) => a.status === 'PENDING').length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">لا توجد طلبات توثيق معلقة حالياً</div>
            ) : (
              approvals
                .filter((a) => a.status === 'PENDING')
                .slice(0, 3)
                .map((appr) => (
                  <div
                    key={appr.id}
                    onClick={() => onSelectApproval(appr)}
                    className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 cursor-pointer transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-200">{appr.captainName}</p>
                      <span className="text-[10px] font-mono text-slate-400">{appr.vehiclePlate}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{appr.city}</span>
                      <span className="text-amber-400 font-semibold">مراجعة المستندات &larr;</span>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
