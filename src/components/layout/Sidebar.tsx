import React from 'react';
import {
  Activity,
  AlertOctagon,
  Award,
  Bell,
  Building2,
  CheckSquare,
  DollarSign,
  FileCheck2,
  HelpCircle,
  Layers,
  LogOut,
  Package,
  Settings,
  Shield,
  Truck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { NavigationPage } from '../../types';
import { useAdminAuth } from '../../context/AdminAuthContext';

interface SidebarProps {
  currentPage: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
  pendingApprovalsCount: number;
  openComplaintsCount: number;
  activeOrdersCount: number;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  pendingApprovalsCount,
  openComplaintsCount,
  activeOrdersCount,
  isMobileOpen,
  onCloseMobile,
}) => {
  const { currentAdmin } = useAdminAuth();

  const navSections: Array<{
    group: string;
    items: Array<{
      id: NavigationPage;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
      badgeColor?: string;
    }>;
  }> = [
    {
      group: 'العمليات الأساسية',
      items: [
        { id: 'overview', label: 'لوحة الإحصائيات', icon: Activity },
        { id: 'users', label: 'إدارة المستخدمين والحسابات', icon: UserCheck },
        {
          id: 'orders',
          label: 'إدارة الطلبات',
          icon: Package,
          badge: activeOrdersCount,
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        { id: 'restaurants', label: 'المطاعم والشركاء', icon: Building2 },
        { id: 'captains', label: 'الكباتن والمناديب', icon: Truck },
        { id: 'customers', label: 'قاعدة العملاء', icon: Users },
      ],
    },
    {
      group: 'التوثيق والشكاوى والتقييم',
      items: [
        {
          id: 'approvals',
          label: 'توثيق الكباتن (KYC)',
          icon: FileCheck2,
          badge: pendingApprovalsCount,
          badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30 animate-pulse',
        },
        {
          id: 'complaints',
          label: 'الشكاوى والنزاعات',
          icon: AlertOctagon,
          badge: openComplaintsCount,
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        { id: 'ratings', label: 'التقييمات والمراجعات', icon: Award },
      ],
    },
    {
      group: 'المالية والتسويات',
      items: [
        { id: 'finance', label: 'التقارير المالية', icon: DollarSign },
        { id: 'wallets', label: 'المحافظ والمعاملات', icon: Wallet },
        { id: 'settlements', label: 'تسويات المطاعم', icon: CheckSquare },
      ],
    },
    {
      group: 'التحكم والإدارة',
      items: [
        { id: 'notifications', label: 'مركز الإشعارات', icon: Bell },
        { id: 'audit', label: 'سجل العمليات (Audit)', icon: Shield },
        { id: 'config', label: 'إعدادات النظام والأسعار', icon: Settings },
        { id: 'admins', label: 'المشرفين والصلاحيات', icon: Users },
      ],
    },
  ];

  const handleItemClick = (pageId: NavigationPage) => {
    onNavigate(pageId);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 right-0 z-40 w-72 bg-slate-900/95 border-l border-slate-800 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-18 p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 text-slate-950 font-black text-xl tracking-wider">
              D
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg text-slate-100 tracking-wide">DROVA</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  ADMIN
                </span>
              </div>
              <p className="text-[11px] text-slate-400">لوحة التحكم والعمليات</p>
            </div>
          </div>
        </div>

        {/* Navigation Items (Scrollable) */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-6">
          {navSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {section.group}
              </div>
              <div className="space-y-0.5 pt-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleItemClick(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 group ${
                        isActive
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                          : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive ? 'text-slate-950' : 'text-slate-400 group-hover:text-amber-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>

                      {item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                            isActive
                              ? 'bg-slate-950 text-amber-400 border-slate-950'
                              : item.badgeColor || 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer / User Profile */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/40">
          <div className="flex items-center justify-between gap-3">
            {currentAdmin ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={currentAdmin.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                  alt={currentAdmin.fullName}
                  className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-200 truncate">{currentAdmin.fullName}</p>
                  <p className="text-[10px] text-amber-400 truncate">{currentAdmin.role}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 text-xs font-bold shrink-0">
                  ADM
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-400 truncate">لوحة المشرف</p>
                  <p className="text-[10px] text-slate-500 truncate">بانتظار تسجيل الدخول</p>
                </div>
              </div>
            )}

            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" title="النظام متصل" />
          </div>
        </div>
      </aside>
    </>
  );
};
