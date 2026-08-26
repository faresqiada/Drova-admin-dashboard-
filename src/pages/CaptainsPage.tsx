import React, { useState, useEffect } from 'react';
import {
  Award,
  Calendar,
  CheckCircle,
  FileCheck2,
  Lock,
  MapPin,
  Maximize2,
  Phone,
  Power,
  Shield,
  Truck,
  Unlock,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { Captain } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ImageLightbox } from '../components/common/ImageLightbox';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useToast } from '../context/ToastContext';
import { captainsApi } from '../services/api';

interface CaptainDetailModalProps {
  captain: Captain | null;
  onClose: () => void;
  onCaptainUpdated: (updatedCaptain: Captain) => void;
}

export const CaptainDetailModal: React.FC<CaptainDetailModalProps> = ({
  captain,
  onClose,
  onCaptainUpdated,
}) => {
  const { confirm } = useConfirmDialog();
  const { success, error } = useToast();
  const [lightboxImg, setLightboxImg] = useState<{ url: string; title: string } | null>(null);

  if (!captain) return null;

  const handleToggleSuspend = () => {
    const isSuspended = captain.kycStatus === 'SUSPENDED';
    confirm({
      title: isSuspended ? 'إلغاء إيقاف الكابتن' : 'إيقاف حساب الكابتن مؤقتاً',
      description: isSuspended
        ? `هل تريد إعادة تفعيل حساب الكابتن ${captain.fullName} للعمل واستقبال الطلبات؟`
        : `سيتم منع الكابتن ${captain.fullName} من الاتصال بالنظام واستقبال طلبات جديدة فوراً.`,
      confirmLabel: isSuspended ? 'إلغاء الإيقاف والتفعيل' : 'تأكيد إيقاف الكابتن',
      level: isSuspended ? 'APPROVAL' : 'DANGEROUS',
      requireReasonInput: !isSuspended,
      reasonPlaceholder: 'سبب الإيقاف (مخالفة سلوكية، شكاوى متكررة...)',
      onConfirm: async (reason) => {
        try {
          const updated = await captainsApi.toggleCaptainStatus(
            captain.id,
            isSuspended ? 'APPROVED' : 'SUSPENDED'
          );
          onCaptainUpdated(updated);
          success(isSuspended ? 'تم إعادة تفعيل الحساب' : 'تم إيقاف حساب الكابتن');
        } catch (err: any) {
          error('فشل تغيير حالة الكابتن', err.message);
        }
      },
    });
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
        <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <img
                src={captain.documents.avatarUrl}
                alt={captain.fullName}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-slate-700 shadow-md"
              />
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-black text-slate-100">{captain.fullName}</h3>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                    {captain.captainCode}
                  </span>
                  <StatusBadge status={captain.kycStatus} size="sm" type="kyc" />
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    {captain.city} - {captain.zone}
                  </span>
                  <span>•</span>
                  <span className="font-mono" dir="ltr">
                    {captain.phone}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Live Operational State Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-1">حالة الاتصال الحالية</span>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      captain.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                    }`}
                  />
                  <span className="text-xs font-bold text-slate-200">
                    {captain.isOnline ? 'متصل الآن (Online)' : 'غير متصل'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-1">نمط العمل</span>
                <StatusBadge status={captain.shiftMode} size="sm" type="shift" />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-1">المهمة النشطة حالياً</span>
                <span className="text-xs font-bold font-mono text-amber-400">
                  {captain.activeOrderNumber || 'لا توجد مهمة'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] text-slate-400 block mb-1">رصيد المحفظة الحالي</span>
                <span className="text-xs font-bold font-mono text-emerald-400">
                  {captain.walletBalance.toLocaleString('ar-EG')} ج.م
                </span>
              </div>
            </div>

            {/* Performance Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 text-center">
                <span className="text-xl font-extrabold text-amber-400">★ {captain.rating}</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">التقييم العام</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 text-center">
                <span className="text-xl font-extrabold text-slate-100">{captain.totalOrders}</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">إجمالي الطلبات المسلمة</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 text-center">
                <span className="text-xl font-extrabold text-emerald-400">{captain.acceptanceRate}%</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">نسبة قبول الطلبات</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 text-center">
                <span className="text-xl font-extrabold text-sky-400">{captain.completionRate}%</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">نسبة إكمال المهام</span>
              </div>
            </div>

            {/* Vehicle & Identity Details */}
            <div className="p-5 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">بيانات المركبة والرقم القومي</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block">نوع المركبة والموديل:</span>
                  <span className="font-bold text-slate-200 mt-0.5 block">
                    {captain.vehicleType} - {captain.vehicleModel}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">رقم اللوحة المعدنية:</span>
                  <span className="font-mono font-bold text-amber-400 mt-0.5 block">{captain.vehiclePlate}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">الرقم القومي:</span>
                  <span className="font-mono text-slate-200 mt-0.5 block">{captain.nationalId}</span>
                </div>
              </div>
            </div>

            {/* Document Previews */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                المستندات ووثائق التوثيق (KYC)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { title: 'بطاقة الرقم القومي (وجه)', url: captain.documents.nationalIdFront },
                  { title: 'بطاقة الرقم القومي (ظهر)', url: captain.documents.nationalIdBack },
                  { title: 'رخصة القيادة', url: captain.documents.drivingLicense },
                  { title: 'رخصة تسيير المركبة', url: captain.documents.vehicleLicense },
                ].map((doc, idx) => (
                  <div
                    key={idx}
                    onClick={() => setLightboxImg({ url: doc.url, title: doc.title })}
                    className="group relative rounded-xl border border-slate-800 overflow-hidden bg-slate-950 cursor-pointer hover:border-amber-500/50 transition-all"
                  >
                    <img src={doc.url} alt={doc.title} className="w-full h-24 object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent flex items-end p-2">
                      <span className="text-[11px] font-semibold text-slate-200 truncate">{doc.title}</span>
                    </div>
                    <div className="absolute top-2 left-2 p-1 rounded-md bg-slate-900/80 text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 px-6 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
            <button
              onClick={handleToggleSuspend}
              className={`px-4 py-2 text-xs font-bold rounded-xl border transition-colors flex items-center gap-1.5 ${
                captain.kycStatus === 'SUSPENDED'
                  ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30 hover:bg-emerald-600/30'
                  : 'bg-rose-600/20 text-rose-300 border-rose-500/30 hover:bg-rose-600/30'
              }`}
            >
              {captain.kycStatus === 'SUSPENDED' ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>{captain.kycStatus === 'SUSPENDED' ? 'إلغاء إيقاف الحساب' : 'إيقاف مؤقت للحساب'}</span>
            </button>

            <button
              onClick={onClose}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>

      {lightboxImg && (
        <ImageLightbox
          isOpen={true}
          imageUrl={lightboxImg.url}
          title={lightboxImg.title}
          onClose={() => setLightboxImg(null)}
        />
      )}
    </>
  );
};

export const CaptainsPage: React.FC = () => {
  const [captains, setCaptains] = useState<Captain[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [kycFilter, setKycFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');
  const [selectedCaptain, setSelectedCaptain] = useState<Captain | null>(null);

  const loadCaptains = async () => {
    try {
      setLoading(true);
      const list = await captainsApi.getCaptains({
        search: searchQuery,
        kycStatus: kycFilter,
        shiftMode: shiftFilter,
      });
      setCaptains(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCaptains();
  }, [kycFilter, shiftFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadCaptains();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">إدارة كباتن ومناديب التوصيل</h2>
          <p className="text-xs text-slate-400">متابعة الأسطول الميداني، حالات التواجد، الأرباح، والتقييمات</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث باسم الكابتن، كود الكابتن (CPT-1042)، رقم الهاتف، أو رقم اللوحة..."
              className="w-full px-4 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="w-full md:w-44">
            <select
              value={kycFilter}
              onChange={(e) => setKycFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200"
            >
              <option value="ALL">جميع حالات التوثيق</option>
              <option value="APPROVED">معتمد ونشط</option>
              <option value="PENDING">قيد المراجعة</option>
              <option value="SUSPENDED">موقوف مؤقتاً</option>
            </select>
          </div>

          <div className="w-full md:w-44">
            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200"
            >
              <option value="ALL">جميع أنماط العمل</option>
              <option value="SHIFT">شيفت / دوام</option>
              <option value="FREE">عمل حر</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-colors shrink-0"
          >
            تصفية
          </button>
        </form>
      </div>

      {/* Captains Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-bold">
                <th className="py-3.5 px-4">الكابتن</th>
                <th className="py-3.5 px-4">الاتصال / النمط</th>
                <th className="py-3.5 px-4">المركبة واللوحة</th>
                <th className="py-3.5 px-4">المنطقة والمدينة</th>
                <th className="py-3.5 px-4">المهمة النشطة</th>
                <th className="py-3.5 px-4">التقييم والطلبات</th>
                <th className="py-3.5 px-4">أرباح اليوم</th>
                <th className="py-3.5 px-4">رصيد المحفظة</th>
                <th className="py-3.5 px-4">حالة التوثيق</th>
                <th className="py-3.5 px-4 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {captains.map((cpt) => (
                <tr
                  key={cpt.id}
                  onClick={() => setSelectedCaptain(cpt)}
                  className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={cpt.documents.avatarUrl}
                        alt={cpt.fullName}
                        className="w-9 h-9 rounded-xl object-cover border border-slate-700"
                      />
                      <div>
                        <p className="font-bold text-slate-200">{cpt.fullName}</p>
                        <span className="text-[10px] font-mono text-slate-400">{cpt.captainCode}</span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          cpt.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                        }`}
                      />
                      <span className="text-slate-200">{cpt.isOnline ? 'متصل' : 'غير متصل'}</span>
                    </div>
                    <StatusBadge status={cpt.shiftMode} size="sm" type="shift" />
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-mono font-bold text-slate-200">{cpt.vehiclePlate}</p>
                    <span className="text-[10px] text-slate-400">{cpt.vehicleType}</span>
                  </td>

                  <td className="py-3.5 px-4 text-slate-300">
                    <p>{cpt.city}</p>
                    <span className="text-[10px] text-slate-500">{cpt.zone}</span>
                  </td>

                  <td className="py-3.5 px-4 font-mono font-bold">
                    {cpt.activeOrderNumber ? (
                      <span className="text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                        {cpt.activeOrderNumber}
                      </span>
                    ) : (
                      <span className="text-slate-500 text-[11px]">متاح</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-bold text-amber-400">★ {cpt.rating || '-'}</span>
                    <span className="text-[10px] text-slate-400 block">{cpt.totalOrders} طلب</span>
                  </td>

                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                    {cpt.todayEarnings.toLocaleString('ar-EG')} ج.م
                  </td>

                  <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                    {cpt.walletBalance.toLocaleString('ar-EG')} ج.م
                  </td>

                  <td className="py-3.5 px-4">
                    <StatusBadge status={cpt.kycStatus} size="sm" type="kyc" />
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCaptain(cpt);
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

      {selectedCaptain && (
        <CaptainDetailModal
          captain={selectedCaptain}
          onClose={() => setSelectedCaptain(null)}
          onCaptainUpdated={(upd) => {
            setCaptains((prev) => prev.map((c) => (c.id === upd.id ? upd : c)));
            setSelectedCaptain(upd);
          }}
        />
      )}
    </div>
  );
};
