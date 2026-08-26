import React, { useEffect, useState } from 'react';
import { NavigationPage, Order, CaptainApprovalRecord, Complaint, SystemNotification } from './types';
import { AdminAuthProvider } from './context/AdminAuthContext';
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

export default function App() {
  return (
    <ToastProvider>
      <ConfirmDialogProvider>
        <AdminAuthProvider>
          <MainDashboard />
        </AdminAuthProvider>
      </ConfirmDialogProvider>
    </ToastProvider>
  );
}
