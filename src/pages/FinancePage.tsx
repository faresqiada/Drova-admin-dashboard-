import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Download,
  FileSpreadsheet,
  PieChart,
  RefreshCw,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { MetricCard } from '../components/common/MetricCard';
import { ChartTrend } from '../components/common/ChartTrend';
import { FinancialSummary, Order, Restaurant } from '../types';
import { useToast } from '../context/ToastContext';
import { financeApi, ordersApi, restaurantsApi } from '../services/api';

export const FinancePage: React.FC = () => {
  const { info } = useToast();
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [finSum, ords, rsts] = await Promise.all([
        financeApi.getSummary(),
        ordersApi.getOrders(),
        restaurantsApi.getRestaurants(),
      ]);
      setSummary(finSum);
      setOrders(ords);
      setRestaurants(rsts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const revenueMonthlyTrend = [
    { label: 'يناير', value: 185000, secondaryValue: 28000 },
    { label: 'فبراير', value: 240000, secondaryValue: 36000 },
    { label: 'مارس', value: 310000, secondaryValue: 47000 },
    { label: 'أبريل', value: 395000, secondaryValue: 59000 },
    { label: 'مايو', value: 480000, secondaryValue: 72000 },
    { label: 'يونيو', value: 620000, secondaryValue: 94000 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">التقارير والمؤشرات المالية المركزية</h2>
          <p className="text-xs text-slate-400">
            متابعة إجمالي حجم التداول (GMV)، عمولات دروڤا، مستحقات الكباتن، وحصص المطاعم
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => info('تم تجهيز التقرير المالي الشامل للتحميل')}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>تصدير الميزانية العمومية Excel</span>
          </button>
          <button
            onClick={loadData}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="إجمالي حجم التداول (GMV)"
          value={`${(summary?.grossMerchandiseValue ?? 0).toLocaleString('ar-EG')} ج.م`}
          subtitle="قيمة كل الطلبات عبر التطبيق"
          icon={DollarSign}
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/10"
        />

        <MetricCard
          title="صافي إيرادات دروڤا (Net Revenue)"
          value={`${(summary?.platformNetRevenue ?? 0).toLocaleString('ar-EG')} ج.م`}
          subtitle="عمولات المطاعم + رسوم المنصة"
          icon={TrendingUp}
          iconColor="text-amber-400"
          iconBg="bg-amber-500/10"
        />

        <MetricCard
          title="إجمالي أرباح الكباتن المسددة"
          value={`${(summary?.totalCaptainEarnings ?? 0).toLocaleString('ar-EG')} ج.م`}
          subtitle="رسوم التوصيل الموزعة للمناديب"
          icon={Truck}
          iconColor="text-teal-400"
          iconBg="bg-teal-500/10"
        />

        <MetricCard
          title="تسويات المطاعم المعلقة"
          value={`${(summary?.pendingRestaurantSettlements ?? 0).toLocaleString('ar-EG')} ج.م`}
          subtitle="بانتظار الإيداع والتحويل البنكي"
          icon={Building2}
          iconColor="text-rose-400"
          iconBg="bg-rose-500/10"
        />
      </div>

      {/* Financial Split Breakdown Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <PieChart className="w-4 h-4 text-amber-400" />
            <span>تفاصيل وتوزيع الإيرادات (Financial Breakdown)</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300">عمولات المطاعم المحصلة (15% - 20%):</span>
              <span className="font-mono font-bold text-amber-400 text-sm">
                {(summary?.totalRestaurantCommissions ?? 0).toLocaleString('ar-EG')} ج.م
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300">رسوم التوصيل الإجمالية المحصلة (7 ج.م/كم):</span>
              <span className="font-mono font-bold text-teal-400 text-sm">
                {(summary?.totalDeliveryFees ?? 0).toLocaleString('ar-EG')} ج.م
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300">إجمالي مستحقات الشركاء (المطاعم):</span>
              <span className="font-mono font-bold text-slate-200 text-sm">
                {(
                  (summary?.grossMerchandiseValue ?? 0) - (summary?.totalRestaurantCommissions ?? 0)
                ).toLocaleString('ar-EG')}{' '}
                ج.م
              </span>
            </div>
          </div>
        </div>

        {/* Chart */}
        <ChartTrend
          title="تطور الإيرادات الشهرية لـ DROVA"
          data={revenueMonthlyTrend}
          primaryColor="#f59e0b"
          secondaryColor="#10b981"
          primaryLabel="حجم التداول (GMV)"
          secondaryLabel="صافي أرباح المنصة"
          unit="ج.م"
          height={220}
        />
      </div>

      {/* Recent High-Value Orders */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-100">سجل المعاملات والطلبات الكبرى</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                <th className="pb-3 px-3">رقم الطلب</th>
                <th className="pb-3 px-3">المطعم</th>
                <th className="pb-3 px-3">العميل</th>
                <th className="pb-3 px-3">قيمة الأكل</th>
                <th className="pb-3 px-3">رسوم التوصيل</th>
                <th className="pb-3 px-3">عمولة دروڤا</th>
                <th className="pb-3 px-3">الإجمالي</th>
                <th className="pb-3 px-3">طريقة الدفع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {orders.slice(0, 5).map((o) => (
                <tr key={o.id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-3 font-mono font-bold text-amber-400">{o.orderNumber}</td>
                  <td className="py-3 px-3 text-slate-200">{o.restaurant.nameAr}</td>
                  <td className="py-3 px-3 text-slate-300">{o.customer.name}</td>
                  <td className="py-3 px-3 font-mono text-slate-300">{o.subtotal.toLocaleString('ar-EG')} ج.م</td>
                  <td className="py-3 px-3 font-mono text-teal-400">{o.deliveryFee.toLocaleString('ar-EG')} ج.م</td>
                  <td className="py-3 px-3 font-mono font-bold text-amber-400">
                    {(o.subtotal * 0.15).toLocaleString('ar-EG')} ج.م
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-100">
                    {o.totalAmount.toLocaleString('ar-EG')} ج.م
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                      {o.paymentMethod === 'CASH' ? 'كاش' : o.paymentMethod === 'CREDIT_CARD' ? 'فيزا' : 'محفظة'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
