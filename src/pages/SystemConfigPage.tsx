import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building,
  Check,
  CheckCircle,
  Clock,
  DollarSign,
  Globe,
  Lock,
  MapPin,
  Power,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Truck,
  Zap,
} from 'lucide-react';
import { SystemConfiguration } from '../types';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useToast } from '../context/ToastContext';
import { configApi } from '../services/api';

export const SystemConfigPage: React.FC = () => {
  const { confirm } = useConfirmDialog();
  const { success, error } = useToast();
  const [config, setConfig] = useState<SystemConfiguration | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Editable Form States
  const [deliveryFeePerKm, setDeliveryFeePerKm] = useState<number>(7.0);
  const [baseFare, setBaseFare] = useState<number>(15.0);
  const [minimumOrderAmount, setMinimumOrderAmount] = useState<number>(50.0);
  const [captainCommissionRatePercent, setCaptainCommissionRatePercent] = useState<number>(80);
  const [surgeMultiplier, setSurgeMultiplier] = useState<number>(1.0);
  const [autoAssignCaptains, setAutoAssignCaptains] = useState<boolean>(true);
  const [maintenanceMode, setMaintenanceMode] = useState<boolean>(false);
  const [zones, setZones] = useState<
    Array<{ id: string; nameAr: string; nameEn: string; isActive: boolean }>
  >([]);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const cfg = await configApi.getConfig();
      setConfig(cfg);
      setDeliveryFeePerKm(cfg.deliveryFeePerKm);
      setBaseFare(cfg.baseFare);
      setMinimumOrderAmount(cfg.minimumOrderAmount);
      setCaptainCommissionRatePercent(cfg.captainCommissionRatePercent);
      setSurgeMultiplier(cfg.surgeMultiplier);
      setAutoAssignCaptains(cfg.autoAssignCaptains);
      setMaintenanceMode(cfg.maintenanceMode);
      setZones(cfg.operationalZones);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleToggleZone = (zoneId: string) => {
    setZones((prev) =>
      prev.map((z) => (z.id === zoneId ? { ...z, isActive: !z.isActive } : z))
    );
  };

  const handleSave = () => {
    confirm({
      title: 'حفظ وتحديث إعدادات المنصة المركزية',
      description: `سيتم تطبيق تسعيرة التوصيل الجديدة (${deliveryFeePerKm} ج.م/كم) وكافة التغييرات على خوادم DROVA وتوثيق الإجراء في سجل العمليات.`,
      confirmLabel: 'تأكيد وحفظ الإعدادات',
      level: 'ADMIN',
      requireReasonInput: true,
      reasonPlaceholder: 'سبب تعديل التسعيرة أو الإعدادات...',
      onConfirm: async (reason) => {
        try {
          setSaving(true);
          const updated = await configApi.updateConfig({
            deliveryFeePerKm,
            baseFare,
            minimumOrderAmount,
            captainCommissionRatePercent,
            surgeMultiplier,
            autoAssignCaptains,
            maintenanceMode,
            operationalZones: zones,
          });
          setConfig(updated);
          success('تم حفظ وتحديث إعدادات النظام بنجاح');
        } catch (err: any) {
          error('فشل حفظ الإعدادات', err.message);
        } finally {
          setSaving(false);
        }
      },
    });
  };

  if (loading || !config) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">إعدادات النظام والتعرفة (Platform Configuration)</h2>
          <p className="text-xs text-slate-400">
            التحكم في تسعيرة التوصيل للكيلومتر، نسبة المناديب، ومناطق التغطية الجغرافية
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2.5 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-lg shadow-amber-500/20 flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>حفظ التعديلات في النظام</span>
        </button>
      </div>

      {/* 1. Core Pricing Settings (Highlighting the 7.0 EGP/km standard) */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">معادلة تسعير التوصيل والأرباح</h3>
              <p className="text-xs text-slate-400">حساب أجرة المشوار تلقائياً بناءً على مسافة الكيلومترات</p>
            </div>
          </div>

          <div className="px-3 py-1 rounded-xl bg-slate-950 border border-amber-500/30 text-xs font-mono text-amber-400 font-bold">
            السعر القياسي: 7 EGP / km
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Rate per KM */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
            <label className="text-xs font-bold text-slate-300 block">سعر التوصيل لكل كيلومتر (ج.م / كم):</label>
            <div className="relative">
              <input
                type="number"
                step="0.5"
                min="1"
                value={deliveryFeePerKm}
                onChange={(e) => setDeliveryFeePerKm(parseFloat(e.target.value) || 0)}
                className="w-full p-2.5 text-base font-mono font-black bg-slate-900 border border-slate-700 rounded-xl text-amber-400 focus:outline-none focus:border-amber-500"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">ج.م/كم</span>
            </div>
            <p className="text-[10px] text-slate-400">محددة افتراضياً بـ 7.0 ج.م لكل 1 كم</p>
          </div>

          {/* Base Fare */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
            <label className="text-xs font-bold text-slate-300 block">فتح العداد / الأجرة الأساسية:</label>
            <div className="relative">
              <input
                type="number"
                step="1"
                min="0"
                value={baseFare}
                onChange={(e) => setBaseFare(parseFloat(e.target.value) || 0)}
                className="w-full p-2.5 text-base font-mono font-black bg-slate-900 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">ج.م</span>
            </div>
            <p className="text-[10px] text-slate-400">رسوم بدء طلب التوصيل الثابتة</p>
          </div>

          {/* Captain Share */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
            <label className="text-xs font-bold text-slate-300 block">نسبة الكابتن من رسوم التوصيل (%):</label>
            <div className="relative">
              <input
                type="number"
                step="1"
                min="50"
                max="100"
                value={captainCommissionRatePercent}
                onChange={(e) => setCaptainCommissionRatePercent(parseInt(e.target.value) || 0)}
                className="w-full p-2.5 text-base font-mono font-black bg-slate-900 border border-slate-700 rounded-xl text-teal-400 focus:outline-none focus:border-amber-500"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">%</span>
            </div>
            <p className="text-[10px] text-slate-400">حصة المندوب المحولة لمحفظته</p>
          </div>

          {/* Surge multiplier */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
            <label className="text-xs font-bold text-slate-300 block">معامل الذروة (Surge Pricing):</label>
            <div className="relative">
              <input
                type="number"
                step="0.1"
                min="1.0"
                max="3.0"
                value={surgeMultiplier}
                onChange={(e) => setSurgeMultiplier(parseFloat(e.target.value) || 1.0)}
                className="w-full p-2.5 text-base font-mono font-black bg-slate-900 border border-slate-700 rounded-xl text-sky-400 focus:outline-none focus:border-amber-500"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">X</span>
            </div>
            <p className="text-[10px] text-slate-400">مضاعف السعر عند المطر أو الطوارئ</p>
          </div>
        </div>
      </div>

      {/* 2. Operational & Automation Switches */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>التوزيع الآلي الذكي للطلبات (Auto-Dispatch)</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            عند تفعيل هذه الميزة، يقوم نظام DROVA بتحديد أقرب كابتن متاح جغرافياً وإرسال الطلب له تلقائياً فور تجهيزه
            من المطعم دون تدخل بشري من غرفة العمليات.
          </p>
          <div className="pt-2 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200">حالة التوزيع الآلي:</span>
            <button
              onClick={() => setAutoAssignCaptains(!autoAssignCaptains)}
              className="flex items-center gap-2 text-xs font-bold"
            >
              {autoAssignCaptains ? (
                <ToggleRight className="w-8 h-8 text-emerald-400" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-slate-600" />
              )}
            </button>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Power className="w-4 h-4 text-rose-400" />
            <span>وضع الصيانة الطارئة (Maintenance Mode)</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            إيقاف مؤقت لكافة تطبيقات العملاء والمناديب وعرض شاشة الصيانة المجدولة. لا تقم بتفعيل هذا الخيار إلا أثناء
            الترقيات البرمجية الحرجة.
          </p>
          <div className="pt-2 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200">وضع الصيانة:</span>
            <button
              onClick={() => setMaintenanceMode(!maintenanceMode)}
              className="flex items-center gap-2 text-xs font-bold"
            >
              {maintenanceMode ? (
                <ToggleRight className="w-8 h-8 text-rose-400" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-slate-600" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Operational Coverage Zones */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">نطاقات ومناطق التغطية الجغرافية النشطة</h3>
              <p className="text-xs text-slate-400">تفعيل أو إيقاف استقبال الطلبات في مناطق محددة</p>
            </div>
          </div>

          <span className="text-xs text-slate-400 font-semibold">
            {zones.filter((z) => z.isActive).length} مناطق نشطة
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {zones.map((zone) => (
            <div
              key={zone.id}
              onClick={() => handleToggleZone(zone.id)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                zone.isActive
                  ? 'bg-slate-950/80 border-slate-700 hover:border-amber-500/60'
                  : 'bg-slate-950/30 border-slate-800/40 opacity-60'
              }`}
            >
              <div>
                <p className="text-xs font-bold text-slate-200">{zone.nameAr}</p>
                <span className="text-[10px] font-mono text-slate-400">{zone.nameEn}</span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    zone.isActive
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {zone.isActive ? 'مفعلة' : 'متوقفة'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
