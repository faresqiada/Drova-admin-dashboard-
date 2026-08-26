import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertOctagon,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Image as ImageIcon,
  Maximize2,
  MessageSquare,
  Package,
  Phone,
  RefreshCw,
  Search,
  Send,
  Shield,
  User,
  X,
} from 'lucide-react';
import { Complaint } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ImageLightbox } from '../components/common/ImageLightbox';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useToast } from '../context/ToastContext';
import { complaintsApi } from '../services/api';

interface ComplaintsPageProps {
  initialSelectedComplaint?: Complaint | null;
  onClearInitialComplaint?: () => void;
}

export const ComplaintsPage: React.FC<ComplaintsPageProps> = ({
  initialSelectedComplaint,
  onClearInitialComplaint,
}) => {
  const { confirm } = useConfirmDialog();
  const { success, error } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(
    initialSelectedComplaint || null
  );
  const [replyMessage, setReplyMessage] = useState('');
  const [internalNoteText, setInternalNoteText] = useState('');
  const [lightboxImg, setLightboxImg] = useState<{ url: string; title: string } | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const list = await complaintsApi.getComplaints({
        search: searchQuery,
        status: statusFilter,
        category: categoryFilter,
      });
      setComplaints(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, categoryFilter]);

  useEffect(() => {
    if (initialSelectedComplaint) {
      setSelectedComplaint(initialSelectedComplaint);
    }
  }, [initialSelectedComplaint]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint || !replyMessage.trim()) return;

    try {
      const updated = await complaintsApi.addMessage(selectedComplaint.id, replyMessage.trim());
      setComplaints((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setSelectedComplaint(updated);
      setReplyMessage('');
      success('تم إرسال الرد للعميل بنجاح');
    } catch (err: any) {
      error('فشل إرسال الرد', err.message);
    }
  };

  const handleAddInternalNote = async () => {
    if (!selectedComplaint || !internalNoteText.trim()) return;

    try {
      const updated = await complaintsApi.addInternalNote(selectedComplaint.id, internalNoteText.trim());
      setComplaints((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setSelectedComplaint(updated);
      setInternalNoteText('');
      success('تمت إضافة الملاحظة الداخلية لفريق العمليات');
    } catch (err: any) {
      error('فشل إضافة الملاحظة', err.message);
    }
  };

  const handleResolveComplaint = () => {
    if (!selectedComplaint) return;
    confirm({
      title: 'حل التذكرة وتعويض العميل',
      description: `سيتم اعتماد حل الشكوى #${selectedComplaint.ticketNumber} وإغلاقها أو تحويلها إلى محلولة. يرجى توثيق الإجراء المتخذ.`,
      confirmLabel: 'تأكيد حل الشكوى',
      level: 'APPROVAL',
      requireReasonInput: true,
      reasonPlaceholder: 'الإجراء المتخذ: (مثال: تم إيداع 85 ج.م في محفظة العميل تعويضاً عن صنف ناقص...)',
      onConfirm: async (reason) => {
        try {
          const updated = await complaintsApi.updateComplaintStatus(selectedComplaint.id, 'RESOLVED', {
            summary: 'تم التحقق من المشكلة وحلها بما يرضي الأطراف',
            actionTaken: reason || 'تم التسوية والتعويض في المحفظة',
          });
          setComplaints((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
          setSelectedComplaint(updated);
          success('تم حل تذكرة الشكوى بنجاح');
        } catch (err: any) {
          error('فشل حل الشكوى', err.message);
        }
      },
    });
  };

  const categories = [
    { id: 'ALL', label: 'جميع التصنيفات' },
    { id: 'MISSING_ITEMS', label: 'أصناف ناقصة' },
    { id: 'ORDER_DELAY', label: 'تأخير في التوصيل' },
    { id: 'DAMAGED_ITEMS', label: 'تلف في الطعام' },
    { id: 'CAPTAIN_BEHAVIOR', label: 'سلوك الكابتن' },
    { id: 'RESTAURANT_BEHAVIOR', label: 'سلوك المطعم' },
    { id: 'PAYMENT_ISSUE', label: 'مشكلة في الدفع' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">نظام إدارة الشكاوى والنزاعات</h2>
          <p className="text-xs text-slate-400">متابعة تذاكر الدعم، تسوية الخلافات، ومرفقات الصور للتحقق</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث برقم التذكرة (CMP-7741)، رقم الطلب، أو اسم صاحب الشكوى..."
              className="w-full px-4 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="w-full md:w-44">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200"
            >
              <option value="ALL">جميع الحالات</option>
              <option value="OPEN">مفتوحة</option>
              <option value="IN_REVIEW">قيد المتابعة</option>
              <option value="RESOLVED">تم الحل</option>
              <option value="CLOSED">مغلقة</option>
            </select>
          </div>

          <div className="w-full md:w-44">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={loadData}
            className="px-5 py-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-colors shrink-0"
          >
            تصفية
          </button>
        </div>
      </div>

      {/* Main Layout: List on Left, Case Workspace on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Complaints List (5 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          {complaints.map((cmp) => {
            const isSelected = selectedComplaint?.id === cmp.id;
            return (
              <div
                key={cmp.id}
                onClick={() => setSelectedComplaint(cmp)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                  isSelected
                    ? 'bg-slate-800/90 border-amber-500/80 shadow-lg shadow-amber-500/10'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-amber-400">{cmp.ticketNumber}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {cmp.complainantType === 'CUSTOMER' ? 'عميل' : 'كابتن'}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-200 mt-1 line-clamp-1">{cmp.subject}</h4>
                  </div>
                  <StatusBadge status={cmp.status} size="sm" type="complaint" />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                  <span className="truncate max-w-[140px]">{cmp.complainantName}</span>
                  {cmp.orderNumber && (
                    <span className="font-mono text-[11px] text-teal-400">طلب: {cmp.orderNumber}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Complaint Case File (7 Cols) */}
        <div className="lg:col-span-7">
          {selectedComplaint ? (
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-black text-amber-400">{selectedComplaint.ticketNumber}</span>
                    <StatusBadge status={selectedComplaint.status} size="sm" type="complaint" />
                  </div>
                  <h3 className="text-base font-bold text-slate-100">{selectedComplaint.subject}</h3>
                  <p className="text-xs text-slate-400">
                    الشاكي: <strong className="text-slate-200">{selectedComplaint.complainantName}</strong> (
                    {selectedComplaint.complainantPhone}) | ضد: {selectedComplaint.againstParty}
                  </p>
                </div>

                {selectedComplaint.status !== 'RESOLVED' && selectedComplaint.status !== 'CLOSED' && (
                  <button
                    onClick={handleResolveComplaint}
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors shadow-lg shadow-emerald-500/20 shrink-0"
                  >
                    حل التذكرة والتعويض
                  </button>
                )}
              </div>

              {/* Description */}
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                {selectedComplaint.description}
              </div>

              {/* Image Attachments Only */}
              {selectedComplaint.attachments.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-amber-400" />
                    <span>مرفقات الصور للتحقق (صور الفاتورة / الصنف)</span>
                  </h4>
                  <div className="flex flex-wrap gap-3">
                    {selectedComplaint.attachments.map((imgUrl, i) => (
                      <div
                        key={i}
                        onClick={() =>
                          setLightboxImg({
                            url: imgUrl,
                            title: `مرفق شكوى #${selectedComplaint.ticketNumber} - صورة ${i + 1}`,
                          })
                        }
                        className="group relative w-24 h-24 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 cursor-pointer hover:border-amber-500 transition-all"
                      >
                        <img src={imgUrl} alt="مرفق" className="w-full h-full object-cover group-hover:scale-105 transition-all" />
                        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Maximize2 className="w-4 h-4 text-amber-400" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Resolution Banner if resolved */}
              {selectedComplaint.resolution && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1 text-xs">
                  <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    تم حل الشكوى بواسطة {selectedComplaint.resolution.resolvedBy}
                  </span>
                  <p className="text-slate-200">{selectedComplaint.resolution.actionTaken}</p>
                </div>
              )}

              {/* Conversation Log */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">سجل المحادثة مع الشاكي</h4>
                <div className="space-y-3 max-h-56 overflow-y-auto p-3 rounded-2xl bg-slate-950/40 border border-slate-800">
                  {selectedComplaint.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-xl text-xs max-w-[85%] space-y-1 ${
                        msg.senderType === 'ADMIN'
                          ? 'mr-auto bg-amber-500/15 border border-amber-500/30 text-amber-100'
                          : 'ml-auto bg-slate-800 border border-slate-700 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 text-[10px] text-slate-400">
                        <span className="font-bold">{msg.senderName}</span>
                        <span className="font-mono">{msg.timestamp}</span>
                      </div>
                      <p className="leading-relaxed">{msg.message}</p>
                    </div>
                  ))}
                </div>

                {/* Reply Form */}
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder="اكتب رسالة الرد للشاكي..."
                    className="flex-1 px-4 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال</span>
                  </button>
                </form>
              </div>

              {/* Internal Notes */}
              <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  ملاحظات فريق العمليات الداخلية (خاصة بالمشرفين)
                </h4>
                <div className="space-y-2">
                  {selectedComplaint.internalNotes.map((note) => (
                    <div key={note.id} className="text-xs p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <strong className="text-amber-400">{note.adminName}</strong>
                        <span className="font-mono">{note.timestamp}</span>
                      </div>
                      <p className="text-slate-300">{note.note}</p>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={internalNoteText}
                    onChange={(e) => setInternalNoteText(e.target.value)}
                    placeholder="إضافة ملاحظة داخلية جديدة للمشرفين..."
                    className="flex-1 px-3 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded-lg text-slate-200 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddInternalNote}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg"
                  >
                    حفظ الملاحظة
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex items-center justify-center p-8 rounded-3xl bg-slate-900/60 border border-slate-800 border-dashed text-slate-400 text-xs">
              اختر إحدى تذاكر الشكاوى من القائمة لمعاينة التفاصيل، الرد على العميل، أو صرف التعويضات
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
