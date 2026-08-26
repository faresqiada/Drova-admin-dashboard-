import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle,
  Filter,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Truck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { SystemNotification } from '../types';
import { useToast } from '../context/ToastContext';
import { notificationsApi } from '../services/api';

export const NotificationsPage: React.FC = () => {
  const { success, error } = useToast();
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);

  // New notification form
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [targetAudience, setTargetAudience] = useState<'ALL' | 'CUSTOMERS' | 'CAPTAINS' | 'RESTAURANTS'>('CAPTAINS');

  const loadData = async () => {
    try {
      setLoading(true);
      const list = await notificationsApi.getNotifications();
      setNotifications(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    try {
      const created = await notificationsApi.sendBroadcast({
        title: title.trim(),
        body: body.trim(),
        targetAudience,
      });
      setNotifications([created, ...notifications]);
      setIsSendModalOpen(false);
      setTitle('');
      setBody('');
      success(`تم بث الإشعار المباشر بنجاح إلى شريحة (${targetAudience})`);
    } catch (err: any) {
      error('فشل إرسال الإشعار', err.message);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    await notificationsApi.markAsRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">مركز الإشعارات والبث المباشر (Push Center)</h2>
          <p className="text-xs text-slate-400">إرسال التنبيهات الفورية للكباتن، العروض للعملاء، وتحديثات المطاعم</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSendModalOpen(true)}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-lg shadow-amber-500/20 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>إنشاء إشعار فوري جديد</span>
          </button>
          <button
            onClick={loadData}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 divide-y divide-slate-800/80">
        {notifications.map((item) => (
          <div
            key={item.id}
            onClick={() => handleMarkAsRead(item.id)}
            className={`p-5 flex items-start justify-between gap-4 transition-colors cursor-pointer ${
              item.isRead ? 'bg-slate-900/50 opacity-80' : 'bg-slate-950/60'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`p-2.5 rounded-xl border mt-0.5 ${
                  item.targetAudience === 'CAPTAINS'
                    ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                    : item.targetAudience === 'RESTAURANTS'
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}
              >
                {item.targetAudience === 'CAPTAINS' ? (
                  <Truck className="w-5 h-5" />
                ) : item.targetAudience === 'RESTAURANTS' ? (
                  <UtensilsCrossed className="w-5 h-5" />
                ) : (
                  <Users className="w-5 h-5" />
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-100">{item.title}</h4>
                  {!item.isRead && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" title="جديد" />
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">{item.body}</p>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                  <span>
                    الجمهور المستهدف:{' '}
                    <strong className="text-slate-400">
                      {item.targetAudience === 'ALL'
                        ? 'كافة المستخدمين'
                        : item.targetAudience === 'CAPTAINS'
                        ? 'الكباتن فقط'
                        : item.targetAudience === 'RESTAURANTS'
                        ? 'المطاعم'
                        : 'العملاء'}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>المرسل: {item.sentBy}</span>
                  <span>•</span>
                  <span className="font-mono">{item.sentAt}</span>
                </div>
              </div>
            </div>

            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 border ${
                item.targetAudience === 'CAPTAINS'
                  ? 'bg-sky-500/10 text-sky-300 border-sky-500/20'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
              }`}
            >
              {item.targetAudience}
            </span>
          </div>
        ))}
      </div>

      {/* New Broadcast Modal */}
      {isSendModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-slate-100">إرسال إشعار لحظي (Broadcast)</h3>
              </div>
              <button
                onClick={() => setIsSendModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendBroadcast} className="p-5 space-y-4 text-xs">
              {/* Target Audience */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">الجمهور المستهدف بالإشعار:</label>
                <select
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="CAPTAINS">جميع الكباتن والمناديب النشطين</option>
                  <option value="CUSTOMERS">جميع العملاء والمستخدمين</option>
                  <option value="RESTAURANTS">جميع المطاعم الشريكة</option>
                  <option value="ALL">الكل (بث عام وشامل)</option>
                </select>
              </div>

              {/* Title */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">عنوان الإشعار:</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: حافز إضافي في ساعات الذروة المسائية 🚀"
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              {/* Body */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">نص الرسالة / تفاصيل الإشعار:</label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="اكتب تفاصيل التنبيه أو التعليمات..."
                  className="w-full h-24 p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500 resize-none"
                  required
                />
              </div>

              <div className="p-4 px-6 bg-slate-950/80 -mx-5 -mb-5 mt-6 border-t border-slate-800 flex items-center justify-between">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
                >
                  بث الإشعار فوراً
                </button>
                <button
                  type="button"
                  onClick={() => setIsSendModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-800 text-slate-300"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
