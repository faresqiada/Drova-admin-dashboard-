import React, { useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  Menu,
  Moon,
  Search,
  Shield,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { NavigationPage, SystemNotification } from '../../types';
import { useAdminAuth } from '../../context/AdminAuthContext';

interface HeaderProps {
  currentPage: NavigationPage;
  onOpenMobileMenu: () => void;
  onGlobalSearchSelect: (type: string, id: string) => void;
  notifications: SystemNotification[];
  onNavigate: (page: NavigationPage) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onOpenMobileMenu,
  onGlobalSearchSelect,
  notifications,
  onNavigate,
}) => {
  const {
    currentAdmin,
    allAdmins,
    setCurrentAdmin,
    firebaseUid,
    userDocRole,
    isAdminVerified,
    authStatus,
    loginWithGoogle,
    logout,
  } = useAdminAuth();
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const getPageTitle = (page: NavigationPage) => {
    switch (page) {
      case 'overview':
        return { title: 'نظرة عامة والعمليات', path: 'الرئيسية / الإحصائيات' };
      case 'users':
        return { title: 'إدارة المستخدمين والحسابات (Firebase Auth & Roles)', path: 'الحسابات / المستخدمين' };
      case 'orders':
        return { title: 'إدارة وتتبع الطلبات', path: 'العمليات / الطلبات' };
      case 'restaurants':
        return { title: 'المطاعم والشركاء وقوائم الطعام', path: 'الشركاء / المطاعم' };
      case 'captains':
        return { title: 'الكباتن ومناديب التوصيل', path: 'الأسطول / الكباتن' };
      case 'customers':
        return { title: 'إدارة حسابات العملاء', path: 'المستخدمين / العملاء' };
      case 'approvals':
        return { title: 'توثيق واعتماد الكباتن (KYC)', path: 'الأمان والرقابة / التوثيق' };
      case 'complaints':
        return { title: 'الشكاوى والنزاعات والدعم', path: 'خدمة العملاء / الشكاوى' };
      case 'ratings':
        return { title: 'التقييمات وملاحظات الجودة', path: 'الجودة / التقييمات' };
      case 'finance':
        return { title: 'التقارير والإيرادات المالية', path: 'المالية / التقارير' };
      case 'wallets':
        return { title: 'المحافظ والمعاملات المالية', path: 'المالية / المحافظ' };
      case 'settlements':
        return { title: 'تسويات مستحقات المطاعم', path: 'المالية / التسويات' };
      case 'notifications':
        return { title: 'مركز الإشعارات والبث المباشر', path: 'النظام / الإشعارات' };
      case 'audit':
        return { title: 'سجل العمليات الرقابي (Audit Trail)', path: 'الأمان / سجل العمليات' };
      case 'config':
        return { title: 'إعدادات النظام وتسعير التوصيل (7 EGP/km)', path: 'النظام / الإعدادات' };
      case 'admins':
        return { title: 'إدارة المشرفين والصلاحيات', path: 'النظام / المشرفين' };
      default:
        return { title: 'لوحة التحكم', path: 'DROVA Admin' };
    }
  };

  const { title, path } = getPageTitle(currentPage);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <header className="sticky top-0 z-30 h-18 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md px-4 lg:px-8 flex items-center justify-between gap-4">
      {/* Right side: Mobile toggle & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 lg:hidden"
          aria-label="القائمة الجانبية"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <div className="text-[11px] font-medium text-amber-400 tracking-wide flex items-center gap-1.5">
            <span>{path}</span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-slate-100 truncate">{title}</h1>
        </div>
      </div>

      {/* Center/Left: Global Search + Actions */}
      <div className="flex items-center gap-3">
        {/* Live Firestore Cloud Database Indicator */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-emerald-500/30 text-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-emerald-300 font-medium">قاعدة بيانات Firestore متصلة وحيّة ⚡</span>
        </div>

        {/* Real Firebase Auth Status Indicator */}
        {isAdminVerified ? (
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-emerald-300 font-mono text-[11px] truncate max-w-[120px]" title={firebaseUid || ''}>
              {firebaseUid?.substring(0, 8)}...
            </span>
            <span className="text-emerald-400 font-bold">({userDocRole})</span>
          </div>
        ) : authStatus === 'ACCESS_DENIED' ? (
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <span className="text-rose-300 text-[11px]">غير مصرح ({userDocRole})</span>
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="text-amber-300 text-[11px]">Firebase Auth</span>
          </div>
        )}

        {/* Notifications Button & Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setIsNotifOpen(!isNotifOpen);
              setIsRoleDropdownOpen(false);
            }}
            className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-slate-100 border border-slate-700/40 relative transition-colors"
            title="الإشعارات"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-bold text-[10px] flex items-center justify-center border-2 border-slate-900 animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute left-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-slate-100">تنبيهات النظام ({notifications.length})</span>
                </div>
                <button
                  onClick={() => {
                    setIsNotifOpen(false);
                    onNavigate('notifications');
                  }}
                  className="text-[11px] text-amber-400 hover:underline"
                >
                  عرض الكل
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
                {notifications.slice(0, 4).map((n) => (
                  <div key={n.id} className="p-3.5 hover:bg-slate-800/40 transition-colors">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-200">{n.title}</span>
                      <span className="text-slate-500 text-[10px]">{n.sentAt.split(' ')[1]}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{n.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Current Admin Role Switcher (High Utility for Testing & Demonstration) */}
        <div className="relative">
          {currentAdmin ? (
            <button
              onClick={() => {
                setIsRoleDropdownOpen(!isRoleDropdownOpen);
                setIsNotifOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 transition-colors"
            >
              <img
                src={currentAdmin.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                alt={currentAdmin.fullName}
                className="w-7 h-7 rounded-full object-cover border border-slate-600"
              />
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-200">{currentAdmin.fullName}</p>
                <p className="text-[10px] text-amber-400 font-semibold">{currentAdmin.role}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
          ) : (
            <button
              onClick={() => {
                setIsRoleDropdownOpen(!isRoleDropdownOpen);
                setIsNotifOpen(false);
              }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 transition-colors text-xs font-bold text-slate-300"
            >
              <UserCheck className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">حساب المشرف</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
          )}

          {isRoleDropdownOpen && (
            <div className="absolute left-0 mt-2 w-72 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 p-2 space-y-1 animate-in fade-in zoom-in-95">
              {allAdmins.length > 0 && (
                <>
                  <div className="px-3 py-2 text-[11px] font-bold text-slate-400 border-b border-slate-800/80">
                    تبديل حساب المشرف
                  </div>

                  {allAdmins.map((adm) => {
                    const isCurrent = currentAdmin ? adm.id === currentAdmin.id : false;
                    return (
                      <button
                        key={adm.id}
                        onClick={() => {
                          setCurrentAdmin(adm);
                          setIsRoleDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs transition-colors ${
                          isCurrent
                            ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                            : 'text-slate-300 hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 text-right min-w-0">
                          <img
                            src={adm.avatarUrl}
                            alt={adm.fullName}
                            className="w-7 h-7 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold truncate">{adm.fullName}</p>
                            <p className="text-[10px] text-slate-400 truncate">{adm.role}</p>
                          </div>
                        </div>
                        {isCurrent && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                      </button>
                    );
                  })}
                </>
              )}

              <div className="pt-2 mt-2 border-t border-slate-800 space-y-1.5">
                <button
                  onClick={async () => {
                    setIsRoleDropdownOpen(false);
                    try {
                      await loginWithGoogle();
                    } catch (e) {
                      // Handled in context
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs transition"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <span>تسجيل الدخول عبر Google</span>
                </button>

                {authStatus !== 'UNAUTHENTICATED' && (
                  <button
                    onClick={() => {
                      setIsRoleDropdownOpen(false);
                      logout();
                    }}
                    className="w-full py-1.5 text-center text-xs text-rose-400 hover:text-rose-300 transition"
                  >
                    تسجيل الخروج من جلسة Firebase
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
