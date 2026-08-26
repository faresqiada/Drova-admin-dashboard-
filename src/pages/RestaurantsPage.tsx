import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle,
  Clock,
  DollarSign,
  Edit,
  Mail,
  MapPin,
  Package,
  Phone,
  Power,
  ToggleLeft,
  ToggleRight,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { Restaurant } from '../types';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useToast } from '../context/ToastContext';
import { restaurantsApi } from '../services/api';

interface RestaurantDetailModalProps {
  restaurant: Restaurant | null;
  onClose: () => void;
  onRestaurantUpdated: (updated: Restaurant) => void;
}

export const RestaurantDetailModal: React.FC<RestaurantDetailModalProps> = ({
  restaurant,
  onClose,
  onRestaurantUpdated,
}) => {
  const { confirm } = useConfirmDialog();
  const { success, error } = useToast();
  const [activeTab, setActiveTab] = useState<'INFO' | 'MENU' | 'FINANCE'>('MENU');

  if (!restaurant) return null;

  const handleToggleOpen = () => {
    confirm({
      title: restaurant.isOpen ? 'إغلاق استقبال الطلبات للمطعم' : 'فتح استقبال الطلبات للمطعم',
      description: restaurant.isOpen
        ? `سيتم إيقاف ظهور مطعم "${restaurant.nameAr}" في تطبيق العملاء مؤقتاً.`
        : `سيتم فتح المطعم وبدء استقبال وتوجيه الطلبات فوراً.`,
      confirmLabel: restaurant.isOpen ? 'إغلاق المطعم' : 'فتح المطعم',
      level: 'ADMIN',
      onConfirm: async () => {
        try {
          const updated = await restaurantsApi.toggleOpenStatus(restaurant.id);
          onRestaurantUpdated(updated);
          success(restaurant.isOpen ? 'تم إغلاق المطعم مؤقتاً' : 'تم فتح المطعم واستقبال الطلبات');
        } catch (err: any) {
          error('فشل تعديل حالة المطعم', err.message);
        }
      },
    });
  };

  const handleToggleItem = async (itemId: string, itemName: string, currentAvailable: boolean) => {
    try {
      const updated = await restaurantsApi.toggleItemAvailability(restaurant.id, itemId);
      onRestaurantUpdated(updated);
      success(currentAvailable ? `تم إيقاف صنف "${itemName}" (نفد المخزون)` : `تم تفعيل صنف "${itemName}"`);
    } catch (err: any) {
      error('فشل تعديل حالة الصنف', err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Cover & Header */}
        <div className="relative h-40 bg-slate-950 overflow-hidden shrink-0">
          <img src={restaurant.coverImage} alt={restaurant.nameAr} className="w-full h-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent" />

          <button
            onClick={onClose}
            className="absolute top-4 left-4 p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 transition-colors z-10"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Logo & Title */}
          <div className="absolute bottom-4 right-6 flex items-end gap-4">
            <img
              src={restaurant.logo}
              alt={restaurant.nameAr}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-700 shadow-xl bg-slate-900"
            />
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-xl font-black text-slate-100">{restaurant.nameAr}</h3>
                <span className="text-xs font-mono text-slate-400">({restaurant.name})</span>
              </div>
              <p className="text-xs text-amber-400 font-semibold">{restaurant.category.join(' • ')}</p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-4 px-6 border-b border-slate-800 bg-slate-950/40 text-xs font-bold">
          <button
            onClick={() => setActiveTab('MENU')}
            className={`py-3.5 border-b-2 transition-colors ${
              activeTab === 'MENU'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            إدارة قائمة الطعام والأصناف ({restaurant.menuItems.length})
          </button>
          <button
            onClick={() => setActiveTab('INFO')}
            className={`py-3.5 border-b-2 transition-colors ${
              activeTab === 'INFO'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            بيانات الفرع والتشغيل
          </button>
          <button
            onClick={() => setActiveTab('FINANCE')}
            className={`py-3.5 border-b-2 transition-colors ${
              activeTab === 'FINANCE'
                ? 'border-amber-500 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            العمولات والتسويات البنكية
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'MENU' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-100">أصناف المنيو وتوافر المخزون</h4>
                  <p className="text-xs text-slate-400">يمكنك تعطيل الصنف فوراً عند نفاده من المطبخ</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {restaurant.menuItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <img src={item.imageUrl} alt={item.nameAr} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <h5 className="text-xs font-bold text-slate-200 truncate">{item.nameAr}</h5>
                        <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{item.description}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="font-mono font-bold text-amber-400 text-xs">
                            {item.price.toLocaleString('ar-EG')} ج.م
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            ⏱ {item.preparationTimeMin} دقيقة
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleItem(item.id, item.nameAr, item.isAvailable)}
                      className={`p-1 rounded-lg text-xs font-bold shrink-0 transition-colors ${
                        item.isAvailable
                          ? 'text-emerald-400 hover:bg-emerald-950/50'
                          : 'text-rose-400 hover:bg-rose-950/50'
                      }`}
                      title={item.isAvailable ? 'الصنف متوفر (اضغط للتعطيل)' : 'الصنف غير متاح (اضغط للتفعيل)'}
                    >
                      {item.isAvailable ? (
                        <ToggleRight className="w-7 h-7 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-7 h-7 text-slate-600" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'INFO' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-amber-400">العنوان والموقع</span>
                  <p className="text-sm font-bold text-slate-200">{restaurant.address}</p>
                  <p className="text-xs text-slate-400">
                    {restaurant.city} - منطقة {restaurant.zone}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-sky-400">ساعات العمل والتشغيل</span>
                  <p className="text-sm font-bold text-slate-200">
                    من {restaurant.workingHours.open} حتى {restaurant.workingHours.close}
                  </p>
                  <p className="text-xs text-slate-400">
                    القبول التلقائي للطلبات:{' '}
                    <strong className="text-emerald-400">{restaurant.autoAccept ? 'مفعل' : 'يدوي'}</strong>
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-teal-400">المدير المسؤول</span>
                  <p className="text-sm font-bold text-slate-200">{restaurant.managerName}</p>
                  <p className="text-xs text-slate-400 font-mono" dir="ltr">
                    {restaurant.managerPhone}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-purple-400">بيانات الاتصال بالمطعم</span>
                  <p className="text-xs text-slate-300 font-mono" dir="ltr">
                    {restaurant.phone}
                  </p>
                  <p className="text-xs text-slate-400 font-mono">{restaurant.email}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'FINANCE' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-center">
                  <span className="text-xs text-slate-400 block mb-1">نسبة عمولة دروڤا</span>
                  <span className="text-2xl font-black text-amber-400">{restaurant.commissionRate * 100}%</span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-center">
                  <span className="text-xs text-slate-400 block mb-1">مستحقات معلقة للتسوية</span>
                  <span className="text-2xl font-black text-emerald-400">
                    {restaurant.pendingSettlement.toLocaleString('ar-EG')} ج.م
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-center">
                  <span className="text-xs text-slate-400 block mb-1">إجمالي ما تم تسويته</span>
                  <span className="text-2xl font-black text-slate-200">
                    {restaurant.totalSettled.toLocaleString('ar-EG')} ج.م
                  </span>
                </div>
              </div>

              {restaurant.bankAccount && (
                <div className="p-5 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    الحساب البنكي المسجل للتحويل
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400">اسم البنك:</span>
                      <span className="font-bold text-slate-200 block mt-0.5">{restaurant.bankAccount.bankName}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">اسم صاحب الحساب:</span>
                      <span className="font-bold text-slate-200 block mt-0.5">{restaurant.bankAccount.accountHolder}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-400">الآيبان الدولي (IBAN):</span>
                      <span className="font-mono font-bold text-amber-400 block mt-0.5" dir="ltr">
                        {restaurant.bankAccount.iban}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 px-6 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={handleToggleOpen}
            className={`px-4 py-2 text-xs font-bold rounded-xl border transition-colors flex items-center gap-2 ${
              restaurant.isOpen
                ? 'bg-rose-600/20 text-rose-300 border-rose-500/30 hover:bg-rose-600/30'
                : 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30 hover:bg-emerald-600/30'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{restaurant.isOpen ? 'إغلاق المطعم مؤقتاً' : 'فتح واستقبال الطلبات'}</span>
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
  );
};

export const RestaurantsPage: React.FC = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const list = await restaurantsApi.getRestaurants({ search: searchQuery });
      setRestaurants(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100">المطاعم والشركاء التجاريين</h2>
          <p className="text-xs text-slate-400">إدارة شبكة المطاعم، قوائم الطعام، والعمولات التسويقية</p>
        </div>
      </div>

      {/* Grid of Restaurants */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {restaurants.map((rst) => (
          <div
            key={rst.id}
            onClick={() => setSelectedRestaurant(rst)}
            className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden hover:border-slate-700 transition-all cursor-pointer group shadow-lg shadow-black/20"
          >
            <div className="relative h-36 bg-slate-950 overflow-hidden">
              <img
                src={rst.coverImage}
                alt={rst.nameAr}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-60"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/30 to-transparent" />

              <div className="absolute top-3 left-3">
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                    rst.isOpen
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  }`}
                >
                  {rst.isOpen ? 'مفتوح لاستقبال الطلبات' : 'مغلق حالياً'}
                </span>
              </div>

              <img
                src={rst.logo}
                alt={rst.nameAr}
                className="absolute bottom-3 right-4 w-12 h-12 rounded-xl object-cover border-2 border-slate-700 shadow-md bg-slate-900"
              />
            </div>

            <div className="p-5 space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-100">{rst.nameAr}</h3>
                  <span className="text-amber-400 font-bold text-xs">★ {rst.rating}</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5 truncate">{rst.category.join(' • ')}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                <div>
                  <span className="text-slate-500 text-[11px] block">عمولة دروڤا:</span>
                  <span className="font-bold text-amber-400 font-mono">{rst.commissionRate * 100}%</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] block">إجمالي الطلبات:</span>
                  <span className="font-bold text-slate-200 font-mono">{rst.totalOrders} طلب</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  {rst.city} ({rst.zone})
                </span>
                <span className="text-amber-400 font-semibold group-hover:underline">إدارة المنيو &larr;</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selectedRestaurant && (
        <RestaurantDetailModal
          restaurant={selectedRestaurant}
          onClose={() => setSelectedRestaurant(null)}
          onRestaurantUpdated={(upd) => {
            setRestaurants((prev) => prev.map((r) => (r.id === upd.id ? upd : r)));
            setSelectedRestaurant(upd);
          }}
        />
      )}
    </div>
  );
};
