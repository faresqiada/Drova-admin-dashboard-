import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle,
  Flag,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  Star,
  Truck,
  User,
} from 'lucide-react';
import { Rating } from '../types';
import { useToast } from '../context/ToastContext';
import { ratingsApi } from '../services/api';

export const RatingsPage: React.FC = () => {
  const { success, error } = useToast();
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [respondingRatingId, setRespondingRatingId] = useState<string | null>(null);
  const [responseText, setResponseText] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const list = await ratingsApi.getRatings({ search: searchQuery, type: typeFilter });
      setRatings(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [typeFilter]);

  const handleSaveResponse = async (ratingId: string) => {
    if (!responseText.trim()) return;
    try {
      const updated = await ratingsApi.addAdminResponse(ratingId, responseText.trim());
      setRatings((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setRespondingRatingId(null);
      setResponseText('');
      success('تم نشر رد الإدارة على التقييم بنجاح');
    } catch (err: any) {
      error('فشل حفظ الرد', err.message);
    }
  };

  const avgRating = ratings.length > 0 ? (ratings.reduce((acc, r) => acc + r.ratingScore, 0) / ratings.length).toFixed(2) : '5.0';

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">تقييمات ومراجعات الجودة</h2>
          <p className="text-xs text-slate-400">متابعة رضا العملاء عن أداء الكباتن وجودة وجبات المطاعم</p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block mb-1">متوسط التقييم العام</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black text-amber-400">★ {avgRating}</span>
              <span className="text-xs text-slate-500">من 5.0</span>
            </div>
          </div>
          <Award className="w-8 h-8 text-amber-400/30" />
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block mb-1">تقييمات الكباتن</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black text-teal-400">★ 4.90</span>
              <span className="text-xs text-slate-500">معدل مرتفع</span>
            </div>
          </div>
          <Truck className="w-8 h-8 text-teal-400/30" />
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block mb-1">تقييمات المطاعم</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black text-sky-400">★ 4.75</span>
              <span className="text-xs text-slate-500">جيد جداً</span>
            </div>
          </div>
          <Star className="w-8 h-8 text-sky-400/30" />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث برقم الطلب، اسم العميل، اسم المطعم أو الكابتن..."
            className="w-full px-4 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="w-full md:w-48">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-3 py-2.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200"
          >
            <option value="ALL">جميع الأطراف المقيّمة</option>
            <option value="CAPTAIN">تقييمات الكباتن فقط</option>
            <option value="RESTAURANT">تقييمات المطاعم فقط</option>
          </select>
        </div>

        <button
          onClick={loadData}
          className="px-5 py-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-colors shrink-0"
        >
          بحث
        </button>
      </div>

      {/* Ratings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ratings.map((rating) => (
          <div
            key={rating.id}
            className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3.5 hover:border-slate-700 transition-all"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-amber-400 font-black text-sm">
                    {'★'.repeat(rating.ratingScore)}
                    {'☆'.repeat(5 - rating.ratingScore)}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-400">({rating.ratingScore} / 5)</span>
                </div>
                <h4 className="text-sm font-bold text-slate-200 mt-1">
                  المقيّم: <span className="text-amber-400">{rating.ratedPartyName}</span> (
                  {rating.ratedPartyType === 'CAPTAIN' ? 'كابتن' : 'مطعم'})
                </h4>
              </div>

              <span className="font-mono text-xs text-slate-500">{rating.createdAt}</span>
            </div>

            {rating.comment && (
              <p className="text-xs text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 leading-relaxed">
                "{rating.comment}"
              </p>
            )}

            {/* Tags */}
            {rating.tags && rating.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {rating.tags.map((tag, i) => (
                  <span
                    key={i}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Admin Response if exists */}
            {rating.adminResponse && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 space-y-1">
                <span className="font-bold block text-amber-400">رد إدارة دروڤا:</span>
                <p>{rating.adminResponse}</p>
              </div>
            )}

            {/* Actions footer */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] text-teal-400">طلب #{rating.orderNumber}</span>
              {!rating.adminResponse && (
                <button
                  onClick={() => {
                    setRespondingRatingId(rating.id);
                    setResponseText('');
                  }}
                  className="text-amber-400 hover:underline font-semibold flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>الرد الإداري</span>
                </button>
              )}
            </div>

            {/* Inline reply field */}
            {respondingRatingId === rating.id && (
              <div className="pt-2 space-y-2">
                <textarea
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="اكتب رد المنصة الرسمي على العميل..."
                  className="w-full h-16 p-2 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-200 resize-none"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleSaveResponse(rating.id)}
                    className="px-3 py-1 bg-amber-500 text-slate-950 font-bold rounded-lg text-xs"
                  >
                    نشر الرد
                  </button>
                  <button
                    onClick={() => setRespondingRatingId(null)}
                    className="px-3 py-1 bg-slate-800 text-slate-300 rounded-lg text-xs"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
