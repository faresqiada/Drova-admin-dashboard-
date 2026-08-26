import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  MapPin,
  Maximize2,
  Phone,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Truck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { CaptainApprovalRecord } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ImageLightbox } from '../components/common/ImageLightbox';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useToast } from '../context/ToastContext';
import { captainApprovalsApi } from '../services/api';

interface CaptainApprovalsPageProps {
  initialSelectedApproval?: CaptainApprovalRecord | null;
  onClearInitialApproval?: () => void;
}

export const CaptainApprovalsPage: React.FC<CaptainApprovalsPageProps> = ({
  initialSelectedApproval,
  onClearInitialApproval,
}) => {
  const { confirm } = useConfirmDialog();
  const { success, error } = useToast();
  const [approvals, setApprovals] = useState<CaptainApprovalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING');
  const [selectedRecord, setSelectedRecord] = useState<CaptainApprovalRecord | null>(
    initialSelectedApproval || null
  );
  const [lightboxImg, setLightboxImg] = useState<{ url: string; title: string } | null>(null);

  const loadApprovals = async () => {
    try {
      setLoading(true);
      const list = await captainApprovalsApi.getApprovals(activeTab);
      setApprovals(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals();
  }, [activeTab]);

  useEffect(() => {
    if (initialSelectedApproval) {
      setSelectedRecord(initialSelectedApproval);
    }
  }, [initialSelectedApproval]);

  const handleApprove = (record: CaptainApprovalRecord) => {
    confirm({
      title: 'اعتماد وتفعيل حساب الكابتن',
      description: `هل قمت بمراجعة وتدقيق بطاقة الرقم القومي ورخصة القيادة ورخصة المركبة والفيش الجنائي للكابتن ${record.captainName} والتأكد من سريانها؟`,
      confirmLabel: 'اعتماد وتفعيل الكابتن فوراً',
      level: 'APPROVAL',
      onConfirm: async () => {
        try {
          const updated = await captainApprovalsApi.approveCaptain(record.id);
          setApprovals((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
          setSelectedRecord(updated);
          success('تم اعتماد وتفعيل الكابتن بنجاح، وتم إرسال إشعار للمندوب');
        } catch (err: any) {
          error('فشل الاعتماد', err.message);
        }
      },
    });
  };

  const handleReject = (record: CaptainApprovalRecord) => {
    confirm({
      title: 'رفض طلب توثيق الكابتن',
      description: `سيتم رفض طلب الكابتن ${record.captainName} مع إرسال سبب الرفض عبر رسالة نصية SMS ليتمكن من تصحيح المستندات وإعادة رفعها.`,
      confirmLabel: 'تأكيد الرفض',
      level: 'DANGEROUS',
      requireReasonInput: true,
      reasonPlaceholder: 'مثال: رخصة القيادة منتهية الصلاحية / صورة الفيش الجنائي غير واضحة...',
      onConfirm: async (reason) => {
        try {
          const updated = await captainApprovalsApi.rejectCaptain(record.id, reason || 'المستندات غير مطابقة');
          setApprovals((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
          setSelectedRecord(updated);
          success('تم رفض الطلب وتوثيق السبب في سجل الرقابة');
        } catch (err: any) {
          error('فشل رفض الطلب', err.message);
        }
      },
    });
  };

  const pendingCount = approvals.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">محطة توثيق واعتماد الكباتن (KYC Verification)</h2>
          <p className="text-xs text-slate-400">
            فحص وتدقيق الرخص الجنائية والمرورية وبطاقات الهوية قبل منح الإذن بالعمل الميداني
          </p>
        </div>

        <button
          onClick={loadApprovals}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors self-start"
          title="تحديث"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'PENDING', label: 'طلبات معلقة للتدقيق', badge: pendingCount },
          { id: 'APPROVED', label: 'كباتن معتمدين' },
          { id: 'REJECTED', label: 'طلبات مرفوضة' },
          { id: 'ALL', label: 'السجل الكامل' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                isActive
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive ? 'bg-slate-950 text-amber-400' : 'bg-rose-500 text-white animate-pulse'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Grid: Left is List, Right is Document Inspection Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Approvals List (5 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          {approvals.length === 0 ? (
            <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-xs">
              <FileCheck2 className="w-8 h-8 mx-auto mb-2 text-slate-600" />
              <span>لا توجد طلبات في هذا القسم حالياً</span>
            </div>
          ) : (
            approvals.map((appr) => {
              const isSelected = selectedRecord?.id === appr.id;
              return (
                <div
                  key={appr.id}
                  onClick={() => setSelectedRecord(appr)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                    isSelected
                      ? 'bg-slate-800/90 border-amber-500/80 shadow-lg shadow-amber-500/10'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={appr.documents.avatarUrl}
                        alt={appr.captainName}
                        className="w-11 h-11 rounded-xl object-cover border border-slate-700"
                      />
                      <div>
                        <h4 className="text-sm font-bold text-slate-100">{appr.captainName}</h4>
                        <span className="font-mono text-xs text-slate-400">{appr.vehiclePlate}</span>
                      </div>
                    </div>
                    <StatusBadge status={appr.status} size="sm" type="kyc" />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-400" />
                      {appr.city} - {appr.zone}
                    </span>
                    <span className="font-mono text-[11px]">{appr.submittedAt}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Document Inspection & Decision Pane (7 Cols) */}
        <div className="lg:col-span-7">
          {selectedRecord ? (
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
              {/* Header Info */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-slate-100">{selectedRecord.captainName}</h3>
                    <StatusBadge status={selectedRecord.status} size="sm" type="kyc" />
                  </div>
                  <p className="text-xs text-slate-400">
                    الرقم القومي: <span className="font-mono text-slate-200">{selectedRecord.nationalId}</span> | الهاتف:{' '}
                    <span className="font-mono text-slate-200" dir="ltr">
                      {selectedRecord.phone}
                    </span>
                  </p>
                </div>

                {selectedRecord.status === 'PENDING' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleReject(selectedRecord)}
                      className="px-3.5 py-2 text-xs font-bold rounded-xl bg-rose-600/20 text-rose-300 border border-rose-500/30 hover:bg-rose-600/30 transition-colors flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>رفض الطلب</span>
                    </button>
                    <button
                      onClick={() => handleApprove(selectedRecord)}
                      className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors shadow-lg shadow-emerald-500/20 flex items-center gap-1.5"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>اعتماد وتفعيل</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Rejection Note if Rejected */}
              {selectedRecord.rejectionReason && (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-1">
                  <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" />
                    سبب الرفض الموجه للكابتن:
                  </span>
                  <p className="text-xs text-slate-200">{selectedRecord.rejectionReason}</p>
                </div>
              )}

              {/* Documents Grid for Inspection */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    مستندات التوثيق الرسمية المرفوعة (اضغط للمعاينة والتكبير)
                  </h4>
                  <span className="text-[11px] text-amber-400 font-semibold">5 مستندات</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { label: 'بطاقة الرقم القومي (الوجه الأمامي)', url: selectedRecord.documents.nationalIdFront },
                    { label: 'بطاقة الرقم القومي (الوجه الخلفي)', url: selectedRecord.documents.nationalIdBack },
                    { label: 'رخصة القيادة المهنية / الخاصة', url: selectedRecord.documents.drivingLicense },
                    { label: 'رخصة تسيير المركبة', url: selectedRecord.documents.vehicleLicense },
                    { label: 'صحيفة الحالة الجنائية (فيش وتشبيه حديث)', url: selectedRecord.documents.criminalRecord },
                  ].map((doc, idx) => (
                    <div
                      key={idx}
                      onClick={() => setLightboxImg({ url: doc.url, title: doc.label })}
                      className="group p-3 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-amber-500/60 cursor-pointer transition-all space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200 truncate">{doc.label}</span>
                        <Maximize2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-400 transition-colors" />
                      </div>
                      <div className="h-32 rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
                        <img
                          src={doc.url}
                          alt={doc.label}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Trail */}
              <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">سجل عمليات التوثيق (Audit)</h4>
                <div className="space-y-2">
                  {selectedRecord.auditHistory.map((h, i) => (
                    <div key={i} className="text-xs flex items-center justify-between text-slate-300">
                      <span>
                        <strong className="text-amber-400">{h.adminName}:</strong> {h.note}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">{h.timestamp}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex items-center justify-center p-8 rounded-3xl bg-slate-900/60 border border-slate-800 border-dashed text-slate-400 text-xs">
              يرجى اختيار أحد طلبات التوثيق من القائمة لمعاينة وفحص المستندات واتخاذ القرار
            </div>
          )}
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
    </div>
  );
};
