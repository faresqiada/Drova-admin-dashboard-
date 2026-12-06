import React, { useEffect, useState } from 'react';
import { NavigationPage, Order, CaptainApprovalRecord, Complaint, SystemNotification } from './types';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { ToastProvider } from './context/ToastContext';
import { ConfirmDialogProvider } from './context/ConfirmDialogContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';

// Pages
import { OverviewPage } from './pages/OverviewPage';
import { UsersManagementPage } from './pages/UsersManagementPage';
import { OrdersPage } from './pages/OrdersPage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { CaptainsPage } from './pages/CaptainsPage';
import { CaptainApprovalsPage } from './pages/CaptainApprovalsPage';
import { CustomersPage } from './pages/CustomersPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { RatingsPage } from './pages/RatingsPage';
import { FinancePage } from './pages/FinancePage';
import { WalletsPage } from './pages/WalletsPage';
import { SettlementsPage } from './pages/SettlementsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { SystemConfigPage } from './pages/SystemConfigPage';
import { AdminUsersPage } from './pages/AdminUsersPage';

// API
import {
  captainApprovalsApi,
  complaintsApi,
  notificationsApi,
  ordersApi,
} from './services/api';

function MainDashboard() {
  const [currentPage, setCurrentPage] = useState<NavigationPage>('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Live Counts & Badges
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [openComplaintsCount, setOpenComplaintsCount] = useState(0);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);

  // Deep linking / item selection between pages
  const [selectedOrderForModal, setSelectedOrderForModal] = useState<Order | null>(null);
  const [selectedApprovalForInspect, setSelectedApprovalForInspect] =
    useState<CaptainApprovalRecord | null>(null);
  const [selectedComplaintForView, setSelectedComplaintForView] = useState<Complaint | null>(null);

  const refreshBadges = async () => {
    try {
      const [apprs, cmps, ords, notifs] = await Promise.all([
        captainApprovalsApi.getApprovals('PENDING'),
        complaintsApi.getComplaints({ status: 'OPEN' }),
        ordersApi.getOrders(),
        notificationsApi.getNotifications(),
      ]);

      setPendingApprovalsCount(apprs.length);
      setOpenComplaintsCount(cmps.length);
      setActiveOrdersCount(
        ords.filter((o) =>
          [
            'pending',
            'accepted',
            'preparing',
            'ready_for_pickup',
            'assigned',
            'picked_up',
            'on_the_way',
          ].includes(o.status)
        ).length
      );
      setNotifications(notifs);
    } catch (e) {
      // Ignored in dev
    }
  };

  useEffect(() => {
    refreshBadges();
    const interval = setInterval(refreshBadges, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectOrderFromOverview = (order: Order) => {
    setSelectedOrderForModal(order);
    setCurrentPage('orders');
  };

  const handleSelectApprovalFromOverview = (approval: CaptainApprovalRecord) => {
    setSelectedApprovalForInspect(approval);
    setCurrentPage('approvals');
  };

  const handleSelectComplaintFromOverview = (complaint: Complaint) => {
    setSelectedComplaintForView(complaint);
    setCurrentPage('complaints');
  };

  const renderActivePage = () => {
    switch (currentPage) {
      case 'overview':
        return (
          <OverviewPage
            onNavigate={(page) => setCurrentPage(page)}
            onSelectOrder={handleSelectOrderFromOverview}
            onSelectApproval={handleSelectApprovalFromOverview}
            onSelectComplaint={handleSelectComplaintFromOverview}
          />
        );
      case 'users':
        return <UsersManagementPage onNavigate={(page) => setCurrentPage(page)} />;
      case 'orders':
        return (
          <OrdersPage
            initialSelectedOrder={selectedOrderForModal}
            onClearInitialOrder={() => setSelectedOrderForModal(null)}
          />
        );
      case 'restaurants':
        return <RestaurantsPage />;
      case 'captains':
        return <CaptainsPage />;
      case 'customers':
        return <CustomersPage />;
      case 'approvals':
        return (
          <CaptainApprovalsPage
            initialSelectedApproval={selectedApprovalForInspect}
            onClearInitialApproval={() => setSelectedApprovalForInspect(null)}
          />
        );
      case 'complaints':
        return (
          <ComplaintsPage
            initialSelectedComplaint={selectedComplaintForView}
            onClearInitialComplaint={() => setSelectedComplaintForView(null)}
          />
        );
      case 'ratings':
        return <RatingsPage />;
      case 'finance':
        return <FinancePage />;
      case 'wallets':
        return <WalletsPage />;
      case 'settlements':
        return <SettlementsPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'audit':
        return <AuditLogsPage />;
      case 'config':
        return <SystemConfigPage />;
      case 'admins':
        return <AdminUsersPage />;
      default:
        return (
          <OverviewPage
            onNavigate={(page) => setCurrentPage(page)}
            onSelectOrder={handleSelectOrderFromOverview}
            onSelectApproval={handleSelectApprovalFromOverview}
            onSelectComplaint={handleSelectComplaintFromOverview}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col antialiased selection:bg-amber-500 selection:text-slate-950">
      {/* Sidebar Navigation */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={(p) => setCurrentPage(p)}
        pendingApprovalsCount={pendingApprovalsCount}
        openComplaintsCount={openComplaintsCount}
        activeOrdersCount={activeOrdersCount}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area (Offset for Desktop Sidebar) */}
      <div className="lg:mr-72 flex flex-col flex-1 min-h-screen transition-all duration-300">
        <Header
          currentPage={currentPage}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onGlobalSearchSelect={(type, id) => {
            if (type === 'ORDER') {
              setCurrentPage('orders');
            } else if (type === 'CAPTAIN') {
              setCurrentPage('captains');
            } else if (type === 'RESTAURANT') {
              setCurrentPage('restaurants');
            }
          }}
          notifications={notifications}
          onNavigate={(p) => setCurrentPage(p)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-16">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
}

function AccessScreen() {
  const { authStatus, authErrorMessage, loginWithCredentials, loginWithGoogle } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const checking = authStatus === 'CHECKING';
  const denied = authStatus === 'ACCESS_DENIED';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setLocalError(null);
    try {
      await loginWithCredentials(email.trim(), password);
    } catch (err: any) {
      setLocalError(err?.message || 'فشل تسجيل الدخول. تحقق من البريد وكلمة المرور.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setLocalError(null);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setLocalError(err?.message || 'فشل تسجيل الدخول عبر Google.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-xl">
            D
          </div>
          <div>
            <h1 className="text-lg font-bold">DROVA Admin</h1>
            <p className="text-xs text-slate-400">لوحة الإدارة والعمليات</p>
          </div>
        </div>

        {checking ? (
          <p className="text-sm text-slate-300">جارٍ التحقق من صلاحيات المشرف…</p>
        ) : (
          <>
            {denied && (
              <div className="mb-4 rounded-xl border border-red-900 bg-red-950/60 p-3 text-xs text-red-200 leading-relaxed">
                تم رفض الوصول. هذا الحساب لا يملك صلاحية المشرف.
                {authErrorMessage ? <div className="mt-1 text-red-300/80">{authErrorMessage}</div> : null}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="username"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">كلمة المرور</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              {(localError || (authErrorMessage && !denied)) && (
                <p className="text-xs text-red-300 leading-relaxed">{localError || authErrorMessage}</p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-amber-500 text-slate-950 font-bold py-2.5 text-sm hover:bg-amber-400 disabled:opacity-60"
              >
                {busy ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}
              </button>
            </form>

            <button
              onClick={handleGoogle}
              disabled={busy}
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 text-slate-200 font-semibold py-2.5 text-sm hover:border-amber-500 disabled:opacity-60"
            >
              الدخول بحساب Google
            </button>

            <p className="mt-5 text-[11px] text-slate-500 leading-relaxed">
              الوصول مقصور على حسابات المشرفين. تتم كل قراءة وكتابة عبر قواعد Firestore المنشورة.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

class DashboardErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { message: string | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { message: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { message: error?.message || 'خطأ غير معروف' };
  }

  componentDidCatch(error: Error) {
    console.error('Dashboard render error:', error);
  }

  render() {
    if (this.state.message) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg rounded-2xl border border-red-900 bg-red-950/40 p-6 space-y-3">
            <h2 className="text-base font-bold text-red-200">حصل خطأ في عرض هذه الصفحة</h2>
            <p className="text-xs text-red-300/90 leading-relaxed break-words">{this.state.message}</p>
            <button
              onClick={() => this.setState({ message: null })}
              className="rounded-xl bg-amber-500 text-slate-950 font-bold px-4 py-2 text-xs"
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AuthGate() {
  const { authStatus } = useAdminAuth();
  if (authStatus === 'AUTHENTICATED_ADMIN') return <MainDashboard />;
  return <AccessScreen />;
}

export default function App() {
  return (
    <ToastProvider>
      <ConfirmDialogProvider>
        <AdminAuthProvider>
          <DashboardErrorBoundary>
            <AuthGate />
          </DashboardErrorBoundary>
        </AdminAuthProvider>
      </ConfirmDialogProvider>
    </ToastProvider>
  );
}
