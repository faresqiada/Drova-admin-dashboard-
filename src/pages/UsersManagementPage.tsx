import React, { useEffect, useState, useMemo } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck2,
  Filter,
  Key,
  Layers,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Truck,
  User,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { CreateUserPayload, NavigationPage, RoleRequest, UserAccount, UserAccountStatus, UserRole } from '../types';
import { roleRequestsApi, usersApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useConfirmDialog } from '../context/ConfirmDialogContext';
import { useAdminAuth } from '../context/AdminAuthContext';

interface UsersManagementPageProps {
  onNavigate?: (page: NavigationPage) => void;
}

export const UsersManagementPage: React.FC<UsersManagementPageProps> = ({ onNavigate }) => {
  const { addToast } = useToast();
  const { confirmAction } = useConfirmDialog();
  const {
    currentAdmin,
    firebaseUser,
    firebaseUid,
    userDocRole,
    isAdminVerified,
    authStatus,
    authErrorMessage,
    loginWithCredentials,
    loginWithGoogle,
    logout,
    recheckUserDoc,
  } = useAdminAuth();

  const [activeMainTab, setActiveMainTab] = useState<'USERS' | 'ROLE_REQUESTS'>('USERS');

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [allRoleRequests, setAllRoleRequests] = useState<RoleRequest[]>([]);
  const [selectedRequestTab, setSelectedRequestTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING');
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [firestorePermissionError, setFirestorePermissionError] = useState<string | null>(null);
  const [selectedRoleRequestForInspect, setSelectedRoleRequestForInspect] = useState<RoleRequest | null>(null);
  const [isProcessingRequest, setIsProcessingRequest] = useState(false);

  // Admin login credentials inside role requests page if unauthenticated
  const [adminLoginEmail, setAdminLoginEmail] = useState('');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isLoggingInGoogle, setIsLoggingInGoogle] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedUserForDetails, setSelectedUserForDetails] = useState<UserAccount | null>(null);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<UserAccount | null>(null);
  const [selectedUserForSimulation, setSelectedUserForSimulation] = useState<UserAccount | null>(null);

  // Create Form State
  const [createRole, setCreateRole] = useState<UserRole>('CUSTOMER');
  const [createFullName, setCreateFullName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPhone, setCreatePhone] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createCity, setCreateCity] = useState('القاهرة الكبرى');
  const [createZone, setCreateZone] = useState('القاهرة الجديدة والتجمع');
  // Captain Extra
  const [createVehicleType, setCreateVehicleType] = useState<'MOTORCYCLE' | 'SCOOTER' | 'CAR' | 'BICYCLE'>('MOTORCYCLE');
  const [createVehiclePlate, setCreateVehiclePlate] = useState('');
  const [createVehicleModel, setCreateVehicleModel] = useState('');
  const [createNationalId, setCreateNationalId] = useState('');
  // Restaurant Extra
  const [createRestNameAr, setCreateRestNameAr] = useState('');
  const [createRestNameEn, setCreateRestNameEn] = useState('');
  const [createCuisineType, setCreateCuisineType] = useState('مأكولات متنوعة ووجبات سريعة');
  const [createRestAddress, setCreateRestAddress] = useState('');
  const [createCommissionRate, setCreateCommissionRate] = useState<number>(15);
  // Admin Extra
  const [createAdminRole, setCreateAdminRole] = useState<'SUPER_ADMIN' | 'OPERATIONS_MANAGER' | 'FINANCE_MANAGER' | 'SUPPORT_AGENT' | 'DISPATCHER'>('SUPPORT_AGENT');

  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);

  // Edit Form State
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editZone, setEditZone] = useState('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Load Users
  const loadUsers = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const data = await usersApi.getUsers({
        search: searchQuery,
        role: selectedRole,
        status: selectedStatus,
      });
      setUsers(data);
    } catch (e) {
      addToast('فشل تحميل قائمة المستخدمين', 'error');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Real-time Firestore Listener for role_requests (Runs when admin permission is verified)
  useEffect(() => {
    if (!isAdminVerified) {
      setAllRoleRequests([]);
      setIsLoadingRequests(false);
      return;
    }

    setIsLoadingRequests(true);
    const unsubscribe = roleRequestsApi.subscribeToRoleRequests(
      (data) => {
        setAllRoleRequests(data);
        setIsLoadingRequests(false);
        setFirestorePermissionError(null);
      },
      (err: any) => {
        console.error('Role requests stream error:', err);
        setFirestorePermissionError(
          `خطأ في الوصول إلى طلبات الترقية من Firestore: ${err?.message || 'يتطلب الوصول صلاحيات Admin معتمدة في Firestore Rules.'}`
        );
        setIsLoadingRequests(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [isAdminVerified]);

  useEffect(() => {
    loadUsers();
  }, [selectedRole, selectedStatus]);

  const displayedRoleRequests = useMemo(() => {
    if (selectedRequestTab === 'ALL') return allRoleRequests;
    return allRoleRequests.filter((r) => r.status === selectedRequestTab);
  }, [allRoleRequests, selectedRequestTab]);

  // Handle Approve Role Request
  const handleApproveRoleRequest = (req: RoleRequest) => {
    confirmAction({
      title: `اعتماد طلب ترقية الدور (${req.requestedRole === 'RESTAURANT' ? 'مطعم شريك' : 'كابتن توصيل'})`,
      message: `هل أنت متأكد من اعتماد طلب المستخدم "${req.fullName}" (${req.email}) وتحديث دوره في Firestore إلى ${req.requestedRole}؟`,
      confirmText: 'اعتماد وتفعيل الدور فوراً',
      confirmVariant: 'primary',
      onConfirm: async () => {
        setIsProcessingRequest(true);
        try {
          await roleRequestsApi.approveRoleRequest(req.id, currentAdmin?.fullName || firebaseUser?.email || 'المشرف');
          setSelectedRoleRequestForInspect(null);
          addToast(`تم اعتماد وتحديث الدور إلى ${req.requestedRole} في Firestore بنجاح`, 'success');
          await loadUsers();
        } catch (e: any) {
          addToast(`فشل الاعتماد: ${e?.message || 'خطأ غير متوقع'}`, 'error');
        } finally {
          setIsProcessingRequest(false);
        }
      },
    });
  };

  // Handle Reject Role Request
  const handleRejectRoleRequest = (req: RoleRequest) => {
    confirmAction({
      title: 'رفض طلب ترقية الدور',
      message: `هل أنت متأكد من رفض طلب "${req.fullName}" (${req.requestedRole})؟ يرجى توضيح سبب الرفض في السجل.`,
      confirmText: 'تأكيد الرفض',
      confirmVariant: 'danger',
      onConfirm: async () => {
        setIsProcessingRequest(true);
        try {
          await roleRequestsApi.rejectRoleRequest(req.id, 'المستندات أو المتطلبات غير مكتملة', currentAdmin?.fullName || firebaseUser?.email || 'المشرف');
          setSelectedRoleRequestForInspect(null);
          addToast('تم رفض الطلب وتوثيق السبب في Firestore', 'info');
        } catch (e: any) {
          addToast(`فشل رفض الطلب: ${e?.message || 'خطأ غير متوقع'}`, 'error');
        } finally {
          setIsProcessingRequest(false);
        }
      },
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers();
  };

  // Copy UID helper
  const copyToClipboard = (text: string, label = 'Firebase UID') => {
    navigator.clipboard.writeText(text);
    addToast(`تم نسخ ${label} إلى الحافظة`, 'info');
  };

  // Create User Handler
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createFullName.trim() || !createEmail.trim() || !createPhone.trim()) {
      addToast('يرجى ملء جميع الحقول الإلزامية (الاسم، البريد، الهاتف)', 'error');
      return;
    }

    setIsSubmittingCreate(true);
    try {
      const payload: CreateUserPayload = {
        role: createRole,
        fullName: createFullName.trim(),
        email: createEmail.trim(),
        phone: createPhone.trim(),
        password: createPassword.trim() || undefined,
        city: createCity,
        zone: createZone,
        // Captain fields
        vehicleType: createVehicleType,
        vehiclePlate: createVehiclePlate.trim() || 'ط ص ق ١٢٣٤',
        vehicleModel: createVehicleModel.trim() || 'Dayun Boxer 2024',
        nationalId: createNationalId.trim() || '29801010101234',
        // Restaurant fields
        restaurantNameAr: createRestNameAr.trim() || createFullName.trim(),
        restaurantNameEn: createRestNameEn.trim() || 'New Partner Restaurant',
        cuisineType: createCuisineType,
        address: createRestAddress.trim() || 'شارع التسعين، التجمع الخامس',
        commissionRate: createCommissionRate,
        // Admin fields
        adminRole: createAdminRole,
      };

      const adminName = currentAdmin?.fullName || firebaseUser?.email || 'المشرف';
      const newUser = await usersApi.createUser(payload, adminName);

      addToast(
        `تم إنشاء حساب ${getRoleLabel(newUser.role)} بنجاح مع ربط Firebase UID: ${newUser.uid.substring(0, 10)}...`,
        'success'
      );

      // Reset form
      setCreateFullName('');
      setCreateEmail('');
      setCreatePhone('');
      setCreatePassword('');
      setCreateVehiclePlate('');
      setCreateVehicleModel('');
      setCreateNationalId('');
      setCreateRestNameAr('');
      setCreateRestNameEn('');
      setCreateRestAddress('');
      setIsCreateModalOpen(false);

      // Reload
      await loadUsers();
    } catch (e: any) {
      addToast(`فشل إنشاء الحساب: ${e?.message || 'خطأ غير متوقع'}`, 'error');
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  // Toggle User Status
  const handleToggleStatus = (user: UserAccount) => {
    const isCurrentlyActive = user.status === 'ACTIVE';
    const nextStatus: UserAccountStatus = isCurrentlyActive ? 'DISABLED' : 'ACTIVE';
    const actionWord = isCurrentlyActive ? 'تعطيل' : 'تفعيل';

    confirmAction({
      title: `${actionWord} حساب المستخدم`,
      message: `هل أنت متأكد من رغبتك في ${actionWord} حساب "${user.fullName}" (${getRoleLabel(user.role)})؟ ${
        isCurrentlyActive
          ? 'لن يتمكن المستخدم من تسجيل الدخول أو استقبال وتمرير الطلبات.'
          : 'سيتمكن المستخدم من الوصول للنظام مجددًا.'
      }`,
      confirmText: actionWord,
      confirmVariant: isCurrentlyActive ? 'danger' : 'primary',
      onConfirm: async () => {
        try {
          const adminName = currentAdmin?.fullName || firebaseUser?.email || 'المشرف';
          const updated = await usersApi.updateUserStatus(
            user.uid,
            nextStatus,
            `تم تغيير الحالة بواسطة ${adminName}`,
            adminName
          );
          setUsers((prev) => prev.map((u) => (u.uid === user.uid ? updated : u)));
          if (selectedUserForDetails?.uid === user.uid) {
            setSelectedUserForDetails(updated);
          }
          addToast(`تم ${actionWord} الحساب بنجاح`, 'success');
        } catch (e) {
          addToast('فشل تعديل حالة الحساب', 'error');
        }
      },
    });
  };

  // Open Edit Modal
  const handleOpenEdit = (user: UserAccount) => {
    setSelectedUserForEdit(user);
    setEditFullName(user.fullName);
    setEditPhone(user.phone);
    setEditEmail(user.email);
    setEditCity(user.city || 'القاهرة الكبرى');
    setEditZone(user.zone || 'القاهرة الجديدة والتجمع');
  };

  // Submit Edit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForEdit) return;

    setIsSubmittingEdit(true);
    try {
      const adminName = currentAdmin?.fullName || firebaseUser?.email || 'المشرف';
      const updated = await usersApi.updateUserProfile(
        selectedUserForEdit.uid,
        {
          fullName: editFullName.trim(),
          phone: editPhone.trim(),
          email: editEmail.trim(),
          city: editCity.trim(),
          zone: editZone.trim(),
        },
        adminName
      );

      setUsers((prev) => prev.map((u) => (u.uid === updated.uid ? updated : u)));
      if (selectedUserForDetails?.uid === updated.uid) {
        setSelectedUserForDetails(updated);
      }
      setSelectedUserForEdit(null);
      addToast('تم تحديث بيانات الملف الشخصي بنجاح في Firestore', 'success');
    } catch (e) {
      addToast('فشل تحديث البيانات', 'error');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'CUSTOMER':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 text-xs font-bold">
            <User className="w-3.5 h-3.5" />
            عميل (Customer)
          </span>
        );
      case 'CAPTAIN':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-bold">
            <Truck className="w-3.5 h-3.5" />
            كابتن توصيل (Captain)
          </span>
        );
      case 'RESTAURANT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold">
            <Building2 className="w-3.5 h-3.5" />
            مطعم شريك (Restaurant)
          </span>
        );
      case 'ADMIN':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20 text-xs font-bold">
            <Shield className="w-3.5 h-3.5" />
            مشرف نظام (Admin)
          </span>
        );
    }
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'CUSTOMER':
        return 'عميل';
      case 'CAPTAIN':
        return 'كابتن توصيل';
      case 'RESTAURANT':
        return 'مطعم شريك';
      case 'ADMIN':
        return 'مشرف نظام';
    }
  };

  const getStatusBadge = (status: UserAccountStatus) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            نشط (Active)
          </span>
        );
      case 'DISABLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30 text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
            معطل (Disabled)
          </span>
        );
      case 'SUSPENDED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            موقوف مؤقتًا
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/30 text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
            قيد الفحص (Pending)
          </span>
        );
    }
  };

  // Stats Counters
  const totalCount = users.length;
  const customersCount = users.filter((u) => u.role === 'CUSTOMER').length;
  const captainsCount = users.filter((u) => u.role === 'CAPTAIN').length;
  const restaurantsCount = users.filter((u) => u.role === 'RESTAURANT').length;
  const activeCount = users.filter((u) => u.status === 'ACTIVE').length;
  const pendingRoleRequestsCount = allRoleRequests.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Top Header & Overview Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-100 flex items-center gap-2">
                إدارة المستخدمين وطلبات الاعتماد
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Firebase Auth & Firestore
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                اعتماد طلبات تسجيل المطاعم والكباتن المباشرة من Firestore، وإنشاء وإدارة الحسابات وتوليد الـ Firebase UID.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              loadUsers(true);
            }}
            disabled={isRefreshing || isLoadingRequests}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition border border-slate-700"
            title="تحديث البيانات من Firestore"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing || isLoadingRequests ? 'animate-spin text-amber-400' : ''}`} />
            <span>تحديث</span>
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition active:scale-95"
          >
            <UserPlus className="w-4 h-4" />
            <span>إنشاء حساب مستخدم جديد</span>
          </button>
        </div>
      </div>

      {/* Top Primary Navigation Tabs: Users Accounts vs Role Requests Approvals */}
      <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveMainTab('USERS')}
          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeMainTab === 'USERS'
              ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>قاعدة بيانات المستخدمين ({totalCount})</span>
        </button>

        <button
          onClick={() => setActiveMainTab('ROLE_REQUESTS')}
          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all relative ${
            activeMainTab === 'ROLE_REQUESTS'
              ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <FileCheck2 className="w-4 h-4" />
          <span>طلبات اعتماد التسجيل (role_requests)</span>
          {pendingRoleRequestsCount > 0 && (
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                activeMainTab === 'ROLE_REQUESTS'
                  ? 'bg-slate-950 text-amber-400'
                  : 'bg-rose-500 text-white animate-pulse'
              }`}
            >
              {pendingRoleRequestsCount} معلق
            </span>
          )}
        </button>
      </div>

      {activeMainTab === 'ROLE_REQUESTS' ? (
        /* ======================================================== */
        /* ROLE REQUESTS SECTION (Pure Firestore role_requests)     */
        /* ======================================================== */
        <div className="space-y-6">
          {/* 1. Auth Status: Checking */}
          {authStatus === 'CHECKING' && (
            <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-8 text-center space-y-3">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-amber-500" />
              <h3 className="text-sm font-bold text-slate-200">جاري التحقق من صلاحيات المشرف في Firebase...</h3>
              <p className="text-xs text-slate-400">
                يتم قراءة وثيقة المستخدم <code className="font-mono text-amber-300">users/{'{UID}'}</code> والتحقق من دور <code className="font-mono text-emerald-400">ADMIN</code>.
              </p>
            </div>
          )}

          {/* 2. Auth Status: Unauthenticated */}
          {authStatus === 'UNAUTHENTICATED' && (
            <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-6 sm:p-8 space-y-6 max-w-xl mx-auto shadow-2xl">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">تسجيل دخول المشرف (Firebase Admin Authentication)</h3>
                  <p className="text-xs text-slate-400">يتطلب الوصول إلى طلبات الترقية جلسة مسجلة بحساب يملك دور ADMIN</p>
                </div>
              </div>

              {authErrorMessage && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authErrorMessage}</span>
                </div>
              )}

              {/* Primary Google Sign-In Flow */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={async () => {
                    setIsLoggingInGoogle(true);
                    try {
                      await loginWithGoogle();
                      addToast('تم تسجيل الدخول بحساب Google والتحقق من الصلاحيات بنجاح', 'success');
                    } catch (err: any) {
                      if (err?.code !== 'auth/popup-closed-by-user') {
                        addToast(err?.message || 'فشل تسجيل الدخول عبر Google', 'error');
                      }
                    } finally {
                      setIsLoggingInGoogle(false);
                    }
                  }}
                  disabled={isLoggingInGoogle || isLoggingIn}
                  className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs transition flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg disabled:opacity-50 active:scale-[0.99]"
                >
                  {isLoggingInGoogle ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-slate-700" />
                      <span>جاري تسجيل الدخول عبر Google...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
                      <span>المتابعة وتسجيل الدخول بحساب Google (Sign in with Google)</span>
                    </>
                  )}
                </button>
                <p className="text-[11px] text-center text-slate-400">
                  مخصص لحسابات المشرفين المسجلة عبر موفر Google (مثل qiada2022@gmail.com)
                </p>
              </div>

              {/* Divider */}
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-800"></div>
                <span className="flex-shrink mx-3 text-[11px] text-slate-500 font-medium">
                  أو تسجيل الدخول بالبريد وكلمة المرور
                </span>
                <div className="flex-grow border-t border-slate-800"></div>
              </div>

              {/* Email / Password Form */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!adminLoginEmail || !adminLoginPassword) {
                    addToast('يرجى إدخال البريد الإلكتروني وكلمة المرور', 'error');
                    return;
                  }
                  setIsLoggingIn(true);
                  try {
                    await loginWithCredentials(adminLoginEmail, adminLoginPassword);
                    addToast('تم تسجيل الدخول والتحقق من صلاحية المشرف بنجاح', 'success');
                  } catch (err: any) {
                    addToast(err?.message || 'فشل تسجيل الدخول', 'error');
                  } finally {
                    setIsLoggingIn(false);
                  }
                }}
                className="space-y-4 text-xs"
              >
                <div>
                  <label className="block text-slate-300 font-bold mb-1.5">بريد المشرف الإلكتروني</label>
                  <input
                    type="email"
                    value={adminLoginEmail}
                    onChange={(e) => setAdminLoginEmail(e.target.value)}
                    placeholder="أدخل بريد المشرف المسجل في Firebase"
                    required
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1.5">كلمة المرور</label>
                  <input
                    type="password"
                    value={adminLoginPassword}
                    onChange={(e) => setAdminLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn || isLoggingInGoogle}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 disabled:opacity-50"
                >
                  {isLoggingIn ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>جاري التحقق وتسجيل الدخول...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>تسجيل الدخول بالبريد وكلمة المرور</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* 3. Auth Status: Access Denied */}
          {authStatus === 'ACCESS_DENIED' && (
            <div className="bg-slate-900/90 rounded-2xl border border-rose-500/30 p-6 sm:p-8 space-y-5 max-w-2xl mx-auto shadow-2xl">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">تم رفض الوصول: صلاحيات المشرف غير متوفرة</h3>
                  <p className="text-xs text-rose-400 font-medium">Access Denied: Missing ADMIN Role in users/{'{UID}'}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-900">
                  <span className="text-slate-400">معرف المستخدم المسجل (Authenticated UID):</span>
                  <span className="font-mono text-amber-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {firebaseUid || 'غير متوفر'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-900">
                  <span className="text-slate-400">البريد الإلكتروني:</span>
                  <span className="font-mono text-slate-200">{firebaseUser?.email || 'بدون بريد'}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-900">
                  <span className="text-slate-400">الدور المسجل في Firestore (users/{'{UID}'}.role):</span>
                  <span className="font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                    {userDocRole || 'غير موجود'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-400">الشرط المطلوب للوصول:</span>
                  <span className="font-mono font-bold text-emerald-400">role == "ADMIN"</span>
                </div>
              </div>

              {authErrorMessage && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {authErrorMessage}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => recheckUserDoc()}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>إعادة فحص الصلاحيات</span>
                </button>
                <button
                  onClick={() => logout()}
                  className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-bold transition"
                >
                  تسجيل الخروج / تبديل الحساب
                </button>
              </div>
            </div>
          )}

          {/* 4. Auth Status: Authenticated Admin */}
          {isAdminVerified && (
            <>
              {/* Admin Session Verified Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    تم التحقق من صلاحية المشرف: <strong className="text-slate-100">{firebaseUser?.email || currentAdmin?.fullName || 'مشرف النظام'}</strong> (UID: <code className="font-mono text-amber-300">{firebaseUid}</code> | الدور: <code className="font-mono text-emerald-300">{userDocRole}</code>)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => recheckUserDoc()}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 transition text-[11px] font-bold"
                  >
                    تحديث الجلسة
                  </button>
                  <button
                    onClick={() => logout()}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition text-[11px]"
                  >
                    خروج
                  </button>
                </div>
              </div>

              {firestorePermissionError && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center gap-3 text-xs">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-rose-400" />
                  <span>{firestorePermissionError}</span>
                </div>
              )}

              {/* Sub Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
                <div className="flex items-center gap-2">
                  {[
                    { id: 'PENDING', label: 'طلبات معلقة للتدقيق (PENDING)', count: allRoleRequests.filter((r) => r.status === 'PENDING').length },
                    { id: 'APPROVED', label: 'تمت الموافقة (APPROVED)', count: allRoleRequests.filter((r) => r.status === 'APPROVED').length },
                    { id: 'REJECTED', label: 'مرفوضة (REJECTED)', count: allRoleRequests.filter((r) => r.status === 'REJECTED').length },
                    { id: 'ALL', label: 'جميع الطلبات', count: allRoleRequests.length },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setSelectedRequestTab(tab.id as any)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                        selectedRequestTab === tab.id
                          ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedRequestTab === tab.id ? 'bg-slate-950 text-amber-400' : 'bg-slate-900 text-slate-400'}`}>
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="text-xs text-slate-400 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>قراءة وتحديث حقيقي ومباشر من Collection: <code className="font-mono text-amber-300">role_requests</code></span>
                </div>
              </div>

              {/* Role Requests Table */}
              <div className="bg-slate-900/90 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3.5 px-4">مقدم الطلب (Applicant)</th>
                        <th className="py-3.5 px-4">الدور المطلوب (Requested Role)</th>
                        <th className="py-3.5 px-4">Firebase UID (requesterUid)</th>
                        <th className="py-3.5 px-4">الحالة (Status)</th>
                        <th className="py-3.5 px-4">تاريخ الإنشاء (createdAt)</th>
                        <th className="py-3.5 px-4">آخر تحديث (updatedAt)</th>
                        <th className="py-3.5 px-4 text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-xs">
                      {isLoadingRequests ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-400">
                            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-amber-500 mb-2" />
                            جاري تحميل طلبات التسجيل من Firestore...
                          </td>
                        </tr>
                      ) : displayedRoleRequests.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-400">
                            <FileCheck2 className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                            لا توجد طلبات تسجيل في هذا القسم حالياً.
                          </td>
                        </tr>
                      ) : (
                        displayedRoleRequests.map((req) => (
                          <tr key={req.id} className="hover:bg-slate-800/40 transition group">
                            {/* Requester info */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-200 shrink-0">
                                  {req.fullName?.charAt(0) || 'U'}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-200 truncate">{req.fullName || '—'}</p>
                                  <p className="text-[11px] text-slate-400 truncate">{req.email || '—'}</p>
                                  {req.phone && <p className="text-[10px] text-slate-500 font-mono dir-ltr">{req.phone}</p>}
                                </div>
                              </div>
                            </td>

                            {/* Requested Role */}
                            <td className="py-3.5 px-4">
                              {req.requestedRole === 'RESTAURANT' ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold">
                                  <Building2 className="w-3.5 h-3.5" />
                                  مطعم شريك (RESTAURANT)
                                </span>
                              ) : req.requestedRole === 'CAPTAIN' ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-bold">
                                  <Truck className="w-3.5 h-3.5" />
                                  كابتن توصيل (CAPTAIN)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 text-xs font-bold">
                                  <User className="w-3.5 h-3.5" />
                                  عميل (CUSTOMER)
                                </span>
                              )}
                            </td>

                            {/* Requester UID */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-300 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-slate-800 max-w-[200px]">
                                <span className="truncate">{req.requesterUid}</span>
                                <button
                                  onClick={() => copyToClipboard(req.requesterUid, 'requesterUid')}
                                  className="hover:text-amber-400 transition shrink-0"
                                  title="نسخ requesterUid"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                            </td>

                            {/* Status */}
                            <td className="py-3.5 px-4">
                              {req.status === 'PENDING' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold animate-pulse">
                                  <Clock className="w-3 h-3" />
                                  قيد المراجعة (PENDING)
                                </span>
                              ) : req.status === 'APPROVED' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  معتمد (APPROVED)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30 text-xs font-bold">
                                  <XCircle className="w-3 h-3" />
                                  مرفوض (REJECTED)
                                </span>
                              )}
                            </td>

                            {/* Created At */}
                            <td className="py-3.5 px-4 text-slate-400 text-[11px] font-mono">
                              {req.createdAt || '—'}
                            </td>

                            {/* Updated At */}
                            <td className="py-3.5 px-4 text-slate-400 text-[11px] font-mono">
                              {req.updatedAt || req.createdAt || '—'}
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-2">
                                {/* Inspect Details Button */}
                                <button
                                  onClick={() => setSelectedRoleRequestForInspect(req)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1"
                                  title="عرض تفاصيل الطلب"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>التفاصيل</span>
                                </button>

                                {req.status === 'PENDING' && (
                                  <>
                                    <button
                                      onClick={() => handleApproveRoleRequest(req)}
                                      disabled={!isAdminVerified || isProcessingRequest}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition active:scale-95 flex items-center gap-1"
                                      title={!isAdminVerified ? 'يتطلب تأكيد صلاحية المشرف في Firebase' : 'اعتماد الطلب وتحديث الدور في Firestore'}
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>APPROVE</span>
                                    </button>

                                    <button
                                      onClick={() => handleRejectRoleRequest(req)}
                                      disabled={!isAdminVerified || isProcessingRequest}
                                      className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed text-rose-400 border border-rose-500/30 text-xs font-bold transition active:scale-95 flex items-center gap-1"
                                      title={!isAdminVerified ? 'يتطلب تأكيد صلاحية المشرف في Firebase' : 'رفض الطلب'}
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      <span>REJECT</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        /* ======================================================== */
        /* USERS DIRECT DIRECTORY SECTION                           */
        /* ======================================================== */
        <>
          {/* Metric Cards Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 font-medium">إجمالي الحسابات</p>
                <p className="text-2xl font-black text-slate-100 mt-1">{totalCount}</p>
                <span className="text-[11px] text-emerald-400 font-semibold">{activeCount} حساب نشط</span>
              </div>
              <div className="p-3 bg-slate-800/60 rounded-xl text-slate-300">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 font-medium">العملاء (Customers)</p>
                <p className="text-2xl font-black text-sky-400 mt-1">{customersCount}</p>
                <span className="text-[11px] text-slate-500 font-semibold">تطبيق العميل</span>
              </div>
              <div className="p-3 bg-sky-500/10 rounded-xl text-sky-400 border border-sky-500/20">
                <User className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 font-medium">الكباتن (Captains)</p>
                <p className="text-2xl font-black text-amber-400 mt-1">{captainsCount}</p>
                <span className="text-[11px] text-slate-500 font-semibold">أسطول التوصيل</span>
              </div>
              <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400 border border-amber-500/20">
                <Truck className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 font-medium">المطاعم (Restaurants)</p>
                <p className="text-2xl font-black text-emerald-400 mt-1">{restaurantsCount}</p>
                <span className="text-[11px] text-slate-500 font-semibold">الشركاء التجاريين</span>
              </div>
              <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                <Building2 className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Filter and Search Bar */}
          <div className="bg-slate-900/70 p-4 rounded-2xl border border-slate-800/80 flex flex-col md:flex-row gap-3 items-center justify-between">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
              <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم، البريد، رقم الهاتف، أو الـ Firebase UID..."
                className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pr-10 pl-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/80 transition"
              />
            </form>

            <div className="flex items-center gap-2.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
              {/* Role Filter */}
              <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-700/80 rounded-xl px-2.5 py-1.5 shrink-0">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
                >
                  <option value="ALL" className="bg-slate-900 text-slate-200">جميع الأدوار (All Roles)</option>
                  <option value="CUSTOMER" className="bg-slate-900 text-slate-200">العملاء (Customer)</option>
                  <option value="CAPTAIN" className="bg-slate-900 text-slate-200">الكباتن (Captain)</option>
                  <option value="RESTAURANT" className="bg-slate-900 text-slate-200">المطاعم (Restaurant)</option>
                  <option value="ADMIN" className="bg-slate-900 text-slate-200">المشرفين (Admin)</option>
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-700/80 rounded-xl px-2.5 py-1.5 shrink-0">
                <span className="text-xs text-slate-400">الحالة:</span>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
                >
                  <option value="ALL" className="bg-slate-900 text-slate-200">الكل</option>
                  <option value="ACTIVE" className="bg-slate-900 text-slate-200">نشط (Active)</option>
                  <option value="DISABLED" className="bg-slate-900 text-slate-200">معطل (Disabled)</option>
                  <option value="PENDING" className="bg-slate-900 text-slate-200">قيد المراجعة</option>
                </select>
              </div>
            </div>
          </div>

          {/* Users Table */}
          <div className="bg-slate-900/90 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4">المستخدم (User Profile)</th>
                    <th className="py-3.5 px-4">الاتصال</th>
                    <th className="py-3.5 px-4">الدور (Role)</th>
                    <th className="py-3.5 px-4">الحالة (Status)</th>
                    <th className="py-3.5 px-4">Firebase UID</th>
                    <th className="py-3.5 px-4">تاريخ الإنشاء</th>
                    <th className="py-3.5 px-4 text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-amber-500 mb-2" />
                        جاري تحميل المستخدمين من Firestore...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <UserX className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                        لم يتم العثور على أي مستخدمين مطابقين للبحث أو الفلتر.
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.uid} className="hover:bg-slate-800/40 transition group">
                        {/* User info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-200 shrink-0 overflow-hidden">
                              {user.avatarUrl ? (
                                <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
                              ) : (
                                user.fullName.charAt(0)
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-200 truncate">{user.fullName}</p>
                              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <span className="font-mono text-slate-300 dir-ltr inline-block text-[11px]">{user.phone}</span>
                            {user.city && <p className="text-[11px] text-slate-500">{user.city}</p>}
                          </div>
                        </td>

                        {/* Role */}
                        <td className="py-3.5 px-4">{getRoleBadge(user.role)}</td>

                        {/* Status */}
                        <td className="py-3.5 px-4">{getStatusBadge(user.status)}</td>

                        {/* Firebase UID */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400 bg-slate-950/60 px-2 py-1 rounded-lg border border-slate-800/60 max-w-[170px]">
                            <span className="truncate">{user.uid}</span>
                            <button
                              onClick={() => copyToClipboard(user.uid, 'Firebase UID')}
                              className="hover:text-amber-400 transition shrink-0"
                              title="نسخ Firebase UID"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </td>

                        {/* Created date */}
                        <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                          {user.createdAt || '2026-08-24'}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Details */}
                            <button
                              onClick={() => setSelectedUserForDetails(user)}
                              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                              title="عرض التفاصيل الكاملة"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit */}
                            <button
                              onClick={() => handleOpenEdit(user)}
                              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition"
                              title="تعديل بيانات الملف"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            {/* Toggle Active / Disabled */}
                            <button
                              onClick={() => handleToggleStatus(user)}
                              className={`p-1.5 rounded-lg transition ${
                                user.status === 'ACTIVE'
                                  ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400'
                                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400'
                              }`}
                              title={user.status === 'ACTIVE' ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                            >
                              {user.status === 'ACTIVE' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                            </button>

                            {/* Portal Simulator */}
                            <button
                              onClick={() => setSelectedUserForSimulation(user)}
                              className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 transition border border-amber-500/20"
                              title="اختبار تجربة الدخول بالدور المخصص (Portal Simulator)"
                            >
                              <Smartphone className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Role Request Inspection Modal */}
      {selectedRoleRequestForInspect && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">تفاصيل طلب الترقية والاعتماد</h3>
                  <p className="text-xs text-slate-400 font-mono">ID: {selectedRoleRequestForInspect.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedRoleRequestForInspect(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">الاسم الكامل:</span>
                  <span className="font-bold text-slate-200">{selectedRoleRequestForInspect.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">البريد الإلكتروني:</span>
                  <span className="font-mono text-slate-200">{selectedRoleRequestForInspect.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">رقم الهاتف:</span>
                  <span className="font-mono text-slate-200">{selectedRoleRequestForInspect.phone || 'غير مسجل'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">requesterUid:</span>
                  <span className="font-mono text-[11px] text-amber-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800 truncate max-w-[200px]">
                    {selectedRoleRequestForInspect.requesterUid}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">الدور المطلوب:</span>
                  <span className="font-black text-emerald-400">{selectedRoleRequestForInspect.requestedRole}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">الحالة:</span>
                  <span className="font-bold">{selectedRoleRequestForInspect.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">تاريخ الإنشاء:</span>
                  <span className="font-mono text-slate-300">{selectedRoleRequestForInspect.createdAt}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">آخر تحديث:</span>
                  <span className="font-mono text-slate-300">{selectedRoleRequestForInspect.updatedAt}</span>
                </div>
              </div>

              {selectedRoleRequestForInspect.metadata && Object.keys(selectedRoleRequestForInspect.metadata).length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <p className="font-bold text-slate-300 mb-1">البيانات الإضافية والمستندات (Metadata):</p>
                  <div className="space-y-1.5 font-mono text-[11px]">
                    {Object.entries(selectedRoleRequestForInspect.metadata).map(([k, v]) => (
                      <div key={k} className="flex justify-between items-start gap-2 border-b border-slate-900 pb-1">
                        <span className="text-slate-400 font-sans">{k}:</span>
                        <span className="text-slate-200 text-left dir-ltr break-all">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedRoleRequestForInspect.rejectionReason && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">
                  <p className="font-bold mb-1">سبب الرفض المسجل:</p>
                  <p>{selectedRoleRequestForInspect.rejectionReason}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setSelectedRoleRequestForInspect(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                إغلاق
              </button>
              {selectedRoleRequestForInspect.status === 'PENDING' && (
                <>
                  <button
                    onClick={() => handleRejectRoleRequest(selectedRoleRequestForInspect)}
                    disabled={isProcessingRequest}
                    className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold"
                  >
                    رفض الطلب
                  </button>
                  <button
                    onClick={() => handleApproveRoleRequest(selectedRoleRequestForInspect)}
                    disabled={isProcessingRequest}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/20"
                  >
                    اعتماد وتفعيل الدور
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. CREATE USER MODAL (With Real Auth & Firestore Links) */}
      {/* ======================================================== */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">إنشاء حساب مستخدم رسمي جديد</h3>
                  <p className="text-xs text-slate-400">
                    سيتم إنشاء مستخدم Firebase Authentication فعلي وربط الـ UID بملف Firestore.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4">
              {/* Role Selection Tabs */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">نوع الدور والحساب (User Role):</label>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateRole('CUSTOMER')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                      createRole === 'CUSTOMER'
                        ? 'bg-sky-500/20 border-sky-500 text-sky-300 shadow-md shadow-sky-500/10'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <User className="w-4 h-4" />
                    <span>عميل</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreateRole('CAPTAIN')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                      createRole === 'CAPTAIN'
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-md shadow-amber-500/10'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Truck className="w-4 h-4" />
                    <span>كابتن</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreateRole('RESTAURANT')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                      createRole === 'RESTAURANT'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/10'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>مطعم شريك</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreateRole('ADMIN')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                      createRole === 'ADMIN'
                        ? 'bg-purple-500/20 border-purple-500 text-purple-300 shadow-md shadow-purple-500/10'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Shield className="w-4 h-4" />
                    <span>مشرف</span>
                  </button>
                </div>
              </div>

              {/* General Account Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    الاسم الكامل (Display Name) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={createFullName}
                    onChange={(e) => setCreateFullName(e.target.value)}
                    placeholder="مثال: يوسف أحمد السعيد"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    البريد الإلكتروني للتوثيق <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={createEmail}
                    onChange={(e) => setCreateEmail(e.target.value)}
                    placeholder="user@drova.delivery أو example@domain.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500 dir-ltr text-right"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    رقم الهاتف المحمول <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={createPhone}
                    onChange={(e) => setCreatePhone(e.target.value)}
                    placeholder="+20 100 123 4567"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500 dir-ltr text-right"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    كلمة المرور (اختياري - سيتم توليد كلمة آمنة تلقائيًا إذا تركت فارغة)
                  </label>
                  <input
                    type="password"
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder="٦ أحرف على الأقل"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">المدينة الرئيسية</label>
                  <select
                    value={createCity}
                    onChange={(e) => setCreateCity(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="القاهرة الكبرى">القاهرة الكبرى</option>
                    <option value="الجيزة">الجيزة</option>
                    <option value="الإسكندرية">الإسكندرية</option>
                    <option value="الشيخ زايد و6 أكتوبر">الشيخ زايد و6 أكتوبر</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">منطقة العمل / النطاق</label>
                  <select
                    value={createZone}
                    onChange={(e) => setCreateZone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="القاهرة الجديدة والتجمع">القاهرة الجديدة والتجمع</option>
                    <option value="مدينة نصر ومصر الجديدة">مدينة نصر ومصر الجديدة</option>
                    <option value="المعادي ودار السلام">المعادي ودار السلام</option>
                    <option value="الشيخ زايد و6 أكتوبر">الشيخ زايد و6 أكتوبر</option>
                    <option value="الدقي والمهندسين والزمالك">الدقي والمهندسين والزمالك</option>
                  </select>
                </div>
              </div>

              {/* Role-Specific Additional Fields */}
              {createRole === 'CAPTAIN' && (
                <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                    <Truck className="w-4 h-4" />
                    <span>بيانات الكابتن والأسطول (تجهيز ملف KYC):</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">نوع المركبة</label>
                      <select
                        value={createVehicleType}
                        onChange={(e) => setCreateVehicleType(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                      >
                        <option value="MOTORCYCLE">دراجة نارية (موتوسيكل)</option>
                        <option value="SCOOTER">سكوتر</option>
                        <option value="CAR">سيارة ملاكي</option>
                        <option value="BICYCLE">عجلة / دراجة</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">رقم اللوحة</label>
                      <input
                        type="text"
                        value={createVehiclePlate}
                        onChange={(e) => setCreateVehiclePlate(e.target.value)}
                        placeholder="ط ص ق ٥٨٩١"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">الرقم القومي (14 رقم)</label>
                      <input
                        type="text"
                        value={createNationalId}
                        onChange={(e) => setCreateNationalId(e.target.value)}
                        placeholder="29801010101234"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-amber-300/80">
                    * سيتم إنشاء ملف الكابتن بحالة <strong>PENDING_APPROVAL</strong> ومغلق عن استقبال الطلبات حتى مراجعة وثائق الـ KYC.
                  </p>
                </div>
              )}

              {createRole === 'RESTAURANT' && (
                <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                    <Building2 className="w-4 h-4" />
                    <span>بيانات الشريك التجاري (المطعم):</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">اسم المطعم بالعربية</label>
                      <input
                        type="text"
                        value={createRestNameAr}
                        onChange={(e) => setCreateRestNameAr(e.target.value)}
                        placeholder="مثال: مطعم شاورما الريم"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">نوع المأكولات / المطبخ</label>
                      <input
                        type="text"
                        value={createCuisineType}
                        onChange={(e) => setCreateCuisineType(e.target.value)}
                        placeholder="مأكولات سورية وشاورما"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-slate-400 mb-1">العنوان التفصيلي للفرع</label>
                      <input
                        type="text"
                        value={createRestAddress}
                        onChange={(e) => setCreateRestAddress(e.target.value)}
                        placeholder="شارع النصر، عمارة ٤، مدينة نصر"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                      />
                    </div>
                  </div>
                </div>
              )}

              {createRole === 'ADMIN' && (
                <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-2">
                  <label className="block text-xs font-bold text-purple-400 mb-1">مستوى صلاحيات المشرف (Admin Role):</label>
                  <select
                    value={createAdminRole}
                    onChange={(e) => setCreateAdminRole(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
                  >
                    <option value="SUPER_ADMIN">مدير عام للنظام (Super Admin)</option>
                    <option value="OPERATIONS_MANAGER">مدير عمليات (Operations Manager)</option>
                    <option value="FINANCE_MANAGER">مدير مالي وتسويات (Finance Manager)</option>
                    <option value="SUPPORT_AGENT">موظف دعم وشكاوى (Support Agent)</option>
                    <option value="DISPATCHER">موجّه طلبات (Dispatcher)</option>
                  </select>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCreate}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-amber-500/20 transition disabled:opacity-50"
                >
                  {isSubmittingCreate ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>جاري إنشاء الحساب في Firebase...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>إنشاء وتوثيق الحساب</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. USER DETAILS MODAL (Full profile & links)            */}
      {/* ======================================================== */}
      {selectedUserForDetails && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-lg text-slate-200 overflow-hidden shrink-0">
                  {selectedUserForDetails.avatarUrl ? (
                    <img src={selectedUserForDetails.avatarUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    selectedUserForDetails.fullName.charAt(0)
                  )}
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-100 flex items-center gap-2">
                    {selectedUserForDetails.fullName}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    {getRoleBadge(selectedUserForDetails.role)}
                    {getStatusBadge(selectedUserForDetails.status)}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedUserForDetails(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Identity Card */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                <span className="text-slate-400 font-medium">Firebase UID:</span>
                <div className="flex items-center gap-2 font-mono text-amber-400">
                  <span>{selectedUserForDetails.uid}</span>
                  <button
                    onClick={() => copyToClipboard(selectedUserForDetails.uid, 'Firebase UID')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-amber-400 transition"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block mb-0.5">البريد الإلكتروني:</span>
                  <span className="font-semibold text-slate-200">{selectedUserForDetails.email}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">رقم الهاتف:</span>
                  <span className="font-mono text-slate-200 dir-ltr inline-block">{selectedUserForDetails.phone}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">المدينة والنطاق:</span>
                  <span className="text-slate-200">{selectedUserForDetails.city || 'القاهرة الكبرى'} - {selectedUserForDetails.zone || 'الرئيسي'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">طريقة التوثيق الأساسية:</span>
                  <span className="text-slate-200 font-mono">{selectedUserForDetails.authProvider || 'EMAIL_PASSWORD'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">تاريخ التسجيل:</span>
                  <span className="text-slate-200">{selectedUserForDetails.createdAt}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">آخر نشاط / دخول:</span>
                  <span className="text-slate-200">{selectedUserForDetails.lastLoginAt || 'لم يسجل دخول بعد'}</span>
                </div>
              </div>
            </div>

            {/* Role Profile Summary */}
            {selectedUserForDetails.captainProfile && (
              <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-2 text-xs">
                <p className="font-bold text-amber-400">ملف الكابتن المرتبط:</p>
                <div className="grid grid-cols-2 gap-2 text-slate-300">
                  <div>كود الكابتن: <strong className="text-slate-100">{selectedUserForDetails.captainProfile.captainCode}</strong></div>
                  <div>لوحة المركبة: <strong className="text-slate-100">{selectedUserForDetails.captainProfile.vehiclePlate}</strong></div>
                  <div>حالة التوثيق (KYC): <strong className="text-amber-400">{selectedUserForDetails.captainProfile.kycStatus}</strong></div>
                  <div>وضع الوردية: <strong className="text-slate-100">{selectedUserForDetails.captainProfile.shiftMode}</strong></div>
                </div>
              </div>
            )}

            {selectedUserForDetails.restaurantProfile && (
              <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-2 text-xs">
                <p className="font-bold text-emerald-400">ملف المطعم الشريك:</p>
                <div className="grid grid-cols-2 gap-2 text-slate-300">
                  <div>كود المطعم: <strong className="text-slate-100">{selectedUserForDetails.restaurantProfile.code}</strong></div>
                  <div>اسم المطعم: <strong className="text-slate-100">{selectedUserForDetails.restaurantProfile.nameAr}</strong></div>
                  <div>المطبخ: <strong className="text-slate-100">{selectedUserForDetails.restaurantProfile.cuisineType}</strong></div>
                  <div>استقبال الطلبات: <strong className="text-emerald-400">{selectedUserForDetails.restaurantProfile.isOpen ? 'مفتوح' : 'مغلق'}</strong></div>
                </div>
              </div>
            )}

            {/* Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const u = selectedUserForDetails;
                    setSelectedUserForDetails(null);
                    handleOpenEdit(u);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>تعديل البيانات</span>
                </button>

                <button
                  onClick={() => handleToggleStatus(selectedUserForDetails)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    selectedUserForDetails.status === 'ACTIVE'
                      ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20'
                      : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20'
                  }`}
                >
                  {selectedUserForDetails.status === 'ACTIVE' ? (
                    <>
                      <UserX className="w-3.5 h-3.5" />
                      <span>تعطيل الحساب</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>إعادة تفعيل الحساب</span>
                    </>
                  )}
                </button>
              </div>

              <button
                onClick={() => {
                  const u = selectedUserForDetails;
                  setSelectedUserForDetails(null);
                  setSelectedUserForSimulation(u);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black hover:bg-amber-400 transition"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>محاكي واجهة الدور (Portal Simulator)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. EDIT USER PROFILE MODAL                               */}
      {/* ======================================================== */}
      {selectedUserForEdit && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-slate-100">تعديل بيانات الملف الشخصي</h3>
              </div>
              <button
                onClick={() => setSelectedUserForEdit(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">رقم الهاتف</label>
                <input
                  type="text"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500 dir-ltr text-right"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500 dir-ltr text-right"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">المدينة</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">المنطقة</label>
                  <input
                    type="text"
                    value={editZone}
                    onChange={(e) => setEditZone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedUserForEdit(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEdit}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black hover:bg-amber-400 disabled:opacity-50"
                >
                  {isSubmittingEdit ? 'جاري الحفظ...' : 'حفظ التعديلات في Firestore'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. MULTI-ROLE PORTAL SIMULATOR / LOGIN EXPERIENCE TESTER  */}
      {/* ======================================================== */}
      {selectedUserForSimulation && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700/90 rounded-2xl max-w-3xl w-full p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-100 flex items-center gap-2">
                    اختبار تجربة الدخول والـ Dashboard المخصصة لكل دور
                  </h3>
                  <p className="text-xs text-slate-400">
                    التحقق من أن تسجيل الدخول بحساب <strong>{selectedUserForSimulation.fullName}</strong> يفتح واجهة{' '}
                    <span className="text-amber-400 font-bold">{getRoleLabel(selectedUserForSimulation.role)}</span> حصريًا دون أي Role Switch يدوي.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUserForSimulation(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Portal Live View Simulation Container */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
              {/* Authenticated Header Bar */}
              <div className="flex items-center justify-between bg-slate-900 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-slate-200">
                    تم التوثيق بواسطة Firebase Auth UID: <span className="font-mono text-amber-400">{selectedUserForSimulation.uid.substring(0, 16)}...</span>
                  </span>
                </div>
                {getRoleBadge(selectedUserForSimulation.role)}
              </div>

              {/* Portal Specific Layout */}
              {selectedUserForSimulation.role === 'CUSTOMER' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-sky-950/30 border border-sky-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <User className="w-5 h-5 text-sky-400" />
                        <h4 className="text-sm font-bold text-sky-200">واجهة تطبيق العميل (Drova Customer App)</h4>
                      </div>
                      <span className="text-xs font-mono text-sky-300">CUST-{selectedUserForSimulation.customerProfile?.customerCode || '10021'}</span>
                    </div>
                    <p className="text-xs text-slate-300">
                      مرحبًا بك <strong>{selectedUserForSimulation.fullName}</strong>! يمكنك الآن تصفح المطاعم المتاحة، إضافة الوجبات للسلة، ومتابعة تتبع طلباتك لحظة بلحظة.
                    </p>
                    <div className="grid grid-cols-3 gap-2.5 pt-2">
                      <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-center">
                        <p className="text-[11px] text-slate-400">رصيد المحفظة</p>
                        <p className="text-base font-black text-emerald-400 mt-0.5">
                          {selectedUserForSimulation.customerProfile?.walletBalance || 0} ج.م
                        </p>
                      </div>
                      <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-center">
                        <p className="text-[11px] text-slate-400">إجمالي الطلبات</p>
                        <p className="text-base font-black text-sky-400 mt-0.5">
                          {selectedUserForSimulation.customerProfile?.totalOrdersCount || 0}
                        </p>
                      </div>
                      <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-center">
                        <p className="text-[11px] text-slate-400">طريقة الدفع الافتراضية</p>
                        <p className="text-xs font-bold text-slate-200 mt-1">كاش / فوري</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedUserForSimulation.role === 'CAPTAIN' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Truck className="w-5 h-5 text-amber-400" />
                        <h4 className="text-sm font-bold text-amber-200">واجهة كابتن دروڤا (Drova Captain Portal)</h4>
                      </div>
                      <span className="text-xs font-mono text-amber-300">
                        {selectedUserForSimulation.captainProfile?.captainCode || 'CAP-2041'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      لوحة قيادة الكابتن <strong>{selectedUserForSimulation.fullName}</strong> لاستقبال مهام التوصيل، الملاحة الجغرافية للعملاء، وتسليم الطلبات.
                    </p>
                    <div className="grid grid-cols-3 gap-2.5 pt-2">
                      <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-center">
                        <p className="text-[11px] text-slate-400">حالة التوثيق (KYC)</p>
                        <p className="text-xs font-bold text-amber-400 mt-1">
                          {selectedUserForSimulation.captainProfile?.kycStatus === 'APPROVED' ? 'معتمد 🟢' : 'قيد المراجعة ⏳'}
                        </p>
                      </div>
                      <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-center">
                        <p className="text-[11px] text-slate-400">المركبة واللوحة</p>
                        <p className="text-xs font-bold text-slate-200 mt-1 truncate">
                          {selectedUserForSimulation.captainProfile?.vehiclePlate || 'ط ص ق ٥٨٩١'}
                        </p>
                      </div>
                      <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-center">
                        <p className="text-[11px] text-slate-400">تسعيرة الكيلومتر</p>
                        <p className="text-xs font-black text-emerald-400 mt-1">7.0 ج.م / كم</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedUserForSimulation.role === 'RESTAURANT' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-emerald-400" />
                        <h4 className="text-sm font-bold text-emerald-200">بوابة إدارة المطعم الشريك (Drova Restaurant Merchant Hub)</h4>
                      </div>
                      <span className="text-xs font-mono text-emerald-300">
                        {selectedUserForSimulation.restaurantProfile?.code || 'RST-101'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      بوابة الشريك لمطعم <strong>{selectedUserForSimulation.restaurantProfile?.nameAr || selectedUserForSimulation.fullName}</strong> لإدارة قائمة الطعام، استقبال طلبات المطبخ، وتتبع التسويات المالية.
                    </p>
                    <div className="grid grid-cols-3 gap-2.5 pt-2">
                      <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-center">
                        <p className="text-[11px] text-slate-400">استقبال الطلبات</p>
                        <p className="text-xs font-bold text-emerald-400 mt-1">مفتوح ومستعد ⚡</p>
                      </div>
                      <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-center">
                        <p className="text-[11px] text-slate-400">نسبة العمولة</p>
                        <p className="text-xs font-black text-amber-400 mt-1">15%</p>
                      </div>
                      <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-center">
                        <p className="text-[11px] text-slate-400">دورة التسوية</p>
                        <p className="text-xs font-bold text-slate-200 mt-1">تحويل بنكي IBAN</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedUserForSimulation.role === 'ADMIN' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/30 space-y-3">
                    <div className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-purple-400" />
                      <h4 className="text-sm font-bold text-purple-200">لوحة تحكم المشرف (DROVA Central Operations)</h4>
                    </div>
                    <p className="text-xs text-slate-300">
                      حساب إداري بصلاحيات كاملة لإدارة الأسطول، المطاعم، الشكاوى، التسويات المالية وإعدادات الأسعار.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end">
              <button
                onClick={() => setSelectedUserForSimulation(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
              >
                إغلاق المحاكي
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
