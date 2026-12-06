import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
  onSnapshot,
} from 'firebase/firestore';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import firebaseConfigJson from '../../../firebase-applet-config.json';
import { db } from '../firebase';
import {
  AdminUser,
  AuditLog,
  Captain,
  CaptainApprovalRecord,
  Complaint,
  CreateUserPayload,
  Customer,
  FinancialSummary,
  Order,
  OrderStatus,
  Rating,
  Restaurant,
  RestaurantSettlement,
  RestaurantSettlementBatch,
  SystemConfiguration,
  SystemNotification,
  UserAccount,
  UserAccountStatus,
  UserRole,
  Wallet,
  WalletAccount,
  WalletTransaction,
  RoleRequest,
} from '../../types';

// Firestore collection names
export const COLLECTIONS = {
  USERS: 'users',
  ORDERS: 'orders',
  CAPTAINS: 'captains',
  CAPTAIN_APPROVALS: 'captain_approvals',
  RESTAURANTS: 'restaurants',
  CUSTOMERS: 'customers',
  COMPLAINTS: 'complaints',
  RATINGS: 'ratings',
  WALLETS: 'wallets',
  WALLET_TRANSACTIONS: 'wallet_transactions',
  SETTLEMENTS: 'settlements',
  NOTIFICATIONS: 'notifications',
  AUDIT_LOGS: 'audit_logs',
  SYSTEM_CONFIG: 'system_config',
  ADMIN_USERS: 'admin_users',
  ROLE_REQUESTS: 'role_requests',
};

// In-Memory fallback caches to ensure ultra-fast UX while syncing with Firestore
// Caches start empty: the dashboard only ever shows what Firestore actually returned.
let usersCache: UserAccount[] = [];
let ordersCache: Order[] = [];
let captainsCache: Captain[] = [];
let captainApprovalsCache: CaptainApprovalRecord[] = [];
let restaurantsCache: Restaurant[] = [];
let customersCache: Customer[] = [];
let complaintsCache: Complaint[] = [];
let ratingsCache: Rating[] = [];
let walletsCache: Wallet[] = [];
let transactionsCache: WalletTransaction[] = [];
let settlementsCache: RestaurantSettlement[] = [];
let notificationsCache: SystemNotification[] = [];
let auditLogsCache: AuditLog[] = [];
const emptySystemConfig: SystemConfiguration = {
  deliveryFeePerKm: 0,
  baseFare: 0,
  minimumOrderAmount: 0,
  minDeliveryFare: 0,
  maxDeliveryRadiusKm: 0,
  orderCancellationTimeoutMinutes: 0,
  captainCommissionRatePercent: 0,
  restaurantDefaultCommissionPercent: 0,
  surgeMultiplier: 1,
  maintenanceMode: false,
  isMaintenanceMode: false,
  autoAssignCaptains: false,
  operationalZones: [],
  currency: 'EGP',
  operatingCities: [],
  lastUpdatedBy: '',
  lastUpdatedAt: '',
};
let configCache: SystemConfiguration = { ...emptySystemConfig };
let adminUsersCache: AdminUser[] = [];

let isInitialized = false;
let initializationPromise: Promise<void> | null = null;

/**
 * Ensures connection is active without mutating or seeding fake role requests or fake users.
 */
export async function initializeFirestoreDatabase(): Promise<void> {
  if (isInitialized) return;
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    try {
      // Read existing config if present
      const configDoc = await getDoc(doc(db, COLLECTIONS.SYSTEM_CONFIG, 'global'));
      if (configDoc.exists()) {
        configCache = configDoc.data() as SystemConfiguration;
      }
      isInitialized = true;
    } catch (err) {
      isInitialized = true;
    }
  })();

  return initializationPromise;
}

// Auto-trigger initialization
initializeFirestoreDatabase();

/**
 * Record an audit log entry in Firestore
 */
export const recordAuditLog = async (
  action: string,
  resource: AuditLog['resource'],
  resourceId: string,
  resourceName: string,
  prev: string | undefined,
  next: string | undefined,
  severity: AuditLog['severity'] = 'INFO',
  adminInfo?: { id: string; name: string; role: string }
) => {
  const newLog: AuditLog = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    adminId: adminInfo?.id || 'admin',
    adminName: adminInfo?.name || 'مشرف النظام',
    adminRole: adminInfo?.role || 'ADMIN',
    action,
    resource,
    resourceId,
    resourceName,
    previousValue: prev,
    newValue: next,
    ipAddress: '197.38.112.44 (لوحة التحكم المركزية)',
    userAgent: 'DROVA Web Admin v2.4 (React/TS Firestore Live)',
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
    severity,
  };

  auditLogsCache = [newLog, ...auditLogsCache];

  try {
    await setDoc(doc(db, COLLECTIONS.AUDIT_LOGS, newLog.id), newLog);
  } catch (e) {
    console.error('Failed to write audit log to Firestore:', e);
  }

  return newLog;
};

// ==========================================
// 1. Orders API Service
// ==========================================
/**
 * Firestore documents written by other clients (or by hand) may miss fields the UI assumes.
 * Normalise every order on read so a single incomplete document cannot break a whole page.
 */
function normalizeOrder(raw: any): Order {
  const customer = raw?.customer ?? {};
  const restaurant = raw?.restaurant ?? {};
  const captain = raw?.captain;
  return {
    id: raw?.id ?? '',
    orderNumber: raw?.orderNumber ?? '',
    customer: {
      name: customer.name ?? '',
      phone: customer.phone ?? '',
      address: customer.address ?? '',
    },
    restaurant: {
      id: restaurant.id ?? '',
      name: restaurant.name ?? '',
      nameAr: restaurant.nameAr ?? restaurant.name ?? '',
    },
    captain: captain
      ? { id: captain.id ?? '', name: captain.name ?? '', phone: captain.phone ?? '' }
      : undefined,
    items: Array.isArray(raw?.items)
      ? raw.items.map((it: any) => ({
          id: it?.id ?? '',
          name: it?.name || it?.nameAr || '',
          quantity: Number(it?.quantity ?? 1) || 0,
          unitPrice: Number(it?.unitPrice ?? it?.price ?? 0) || 0,
          options: Array.isArray(it?.options) ? it.options : undefined,
          notes: it?.notes ?? it?.note ?? undefined,
        }))
      : [],
    subtotal: Number(raw?.subtotal ?? 0),
    deliveryFee: Number(raw?.deliveryFee ?? 0),
    serviceFee: Number(raw?.serviceFee ?? 0),
    tax: Number(raw?.tax ?? 0),
    discount: Number(raw?.discount ?? 0),
    totalAmount: Number(raw?.totalAmount ?? raw?.totalEgp ?? 0),
    paymentMethod: raw?.paymentMethod ?? 'CASH',
    paymentStatus: raw?.paymentStatus ?? 'PENDING',
    status: raw?.status ?? 'pending',
    timeline: Array.isArray(raw?.timeline) ? raw.timeline : [],
    deliveryDistanceKm: Number(raw?.deliveryDistanceKm ?? 0),
    estimatedDeliveryMinutes: Number(raw?.estimatedDeliveryMinutes ?? 0),
    cancellationReason: raw?.cancellationReason,
    rejectionReason: raw?.rejectionReason,
    specialInstructions: raw?.specialInstructions,
    createdAt: raw?.createdAt ?? '',
    updatedAt: raw?.updatedAt ?? '',
  } as Order;
}

/** Firestore rejects `undefined` values; drop them before writing a document. */
function stripUndefined<T extends Record<string, any>>(value: T): T {
  const out: Record<string, any> = {};
  Object.entries(value).forEach(([key, val]) => {
    if (val !== undefined) out[key] = val;
  });
  return out as T;
}

export const ordersApi = {
  async getOrders(params?: {
    search?: string;
    status?: string;
    restaurantId?: string;
    captainId?: string;
    customerId?: string;
    paymentMethod?: string;
  }): Promise<Order[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.ORDERS));
      if (!snap.empty) {
        ordersCache = snap.docs.map((d) => normalizeOrder({ ...d.data(), id: d.id }));
      }
    } catch (e) {
      console.warn('Error fetching orders from Firestore:', e);
    }

    let list = [...ordersCache];
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customer.name.toLowerCase().includes(q) ||
          o.customer.phone.includes(q) ||
          o.restaurant.nameAr.toLowerCase().includes(q) ||
          o.restaurant.name.toLowerCase().includes(q) ||
          (o.captain?.name && o.captain.name.toLowerCase().includes(q))
      );
    }
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((o) => o.status === params.status);
    }
    if (params?.paymentMethod && params.paymentMethod !== 'ALL') {
      list = list.filter((o) => o.paymentMethod === params.paymentMethod);
    }
    return list;
  },

  async getOrderById(id: string): Promise<Order | null> {
    await initializeFirestoreDatabase();
    try {
      const docRef = doc(db, COLLECTIONS.ORDERS, id);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return normalizeOrder({ ...snap.data(), id: snap.id });
      }
    } catch (e) {
      console.warn('Error fetching order by ID from Firestore:', e);
    }
    return ordersCache.find((o) => o.id === id || o.orderNumber === id) || null;
  },

  async updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    note?: string,
    adminName: string = 'مدير العمليات'
  ): Promise<Order> {
    await initializeFirestoreDatabase();
    const existing = await this.getOrderById(orderId);
    if (!existing) throw new Error('Order not found');

    const prevStatus = existing.status;
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    const updatedOrder: Order = {
      ...existing,
      status: newStatus,
      updatedAt: nowTime,
      timeline: [
        ...existing.timeline,
        {
          status: newStatus,
          timestamp: nowTime,
          note: note || `تم تحديث الحالة إلى ${newStatus}`,
          updatedBy: adminName,
        },
      ],
    };

    const idx = ordersCache.findIndex((o) => o.id === orderId);
    if (idx !== -1) ordersCache[idx] = updatedOrder;

    try {
      await setDoc(doc(db, COLLECTIONS.ORDERS, orderId), stripUndefined(updatedOrder));
    } catch (e: any) {
      console.error('Failed to update order status in Firestore:', e);
      const rollbackIdx = ordersCache.findIndex((o) => o.id === orderId);
      if (rollbackIdx !== -1) ordersCache[rollbackIdx] = existing;
      throw new Error(`لم يتم حفظ الحالة الجديدة في Firestore: ${e?.message || e}`);
    }

    await recordAuditLog(
      'UPDATE_ORDER_STATUS',
      'ORDER',
      orderId,
      `طلب #${updatedOrder.orderNumber}`,
      prevStatus,
      newStatus,
      'INFO'
    );

    return updatedOrder;
  },

  async assignCaptainToOrder(
    orderId: string,
    captainId: string,
    adminName: string = 'مدير العمليات'
  ): Promise<Order> {
    await initializeFirestoreDatabase();
    const existingOrder = await this.getOrderById(orderId);
    if (!existingOrder) throw new Error('Order not found');

    const captain = captainsCache.find((c) => c.id === captainId);
    if (!captain) throw new Error('Captain not found');

    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    const updatedOrder: Order = {
      ...existingOrder,
      status: 'assigned',
      captain: {
        id: captain.id,
        name: captain.fullName,
        phone: captain.phone,
        vehicleType: captain.vehicleType,
        plateNumber: captain.vehiclePlate,
        rating: captain.rating,
      },
      updatedAt: nowTime,
      timeline: [
        ...existingOrder.timeline,
        {
          status: 'assigned',
          timestamp: nowTime,
          note: `تم تعيين الكابتن ${captain.fullName} (${captain.captainCode}) بواسطة الإدارة`,
          updatedBy: adminName,
        },
      ],
    };

    const idx = ordersCache.findIndex((o) => o.id === orderId);
    if (idx !== -1) ordersCache[idx] = updatedOrder;

    try {
      await setDoc(doc(db, COLLECTIONS.ORDERS, orderId), stripUndefined(updatedOrder));
    } catch (e) {
      console.error('Failed to assign captain to order in Firestore:', e);
    }

    await recordAuditLog(
      'ASSIGN_CAPTAIN',
      'ORDER',
      orderId,
      `طلب #${existingOrder.orderNumber}`,
      existingOrder.captain?.name || 'غير معيّن',
      captain.fullName,
      'INFO'
    );

    return updatedOrder;
  },

  async cancelOrder(
    orderId: string,
    reason: string,
    adminName: string = 'مدير العمليات'
  ): Promise<Order> {
    await initializeFirestoreDatabase();
    const existingOrder = await this.getOrderById(orderId);
    if (!existingOrder) throw new Error('Order not found');

    const prevStatus = existingOrder.status;
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    const updatedOrder: Order = {
      ...existingOrder,
      status: 'cancelled',
      cancellationReason: reason,
      updatedAt: nowTime,
      timeline: [
        ...existingOrder.timeline,
        {
          status: 'cancelled',
          timestamp: nowTime,
          note: `تم إلغاء الطلب من الإدارة. السبب: ${reason}`,
          updatedBy: adminName,
        },
      ],
    };

    const idx = ordersCache.findIndex((o) => o.id === orderId);
    if (idx !== -1) ordersCache[idx] = updatedOrder;

    try {
      await setDoc(doc(db, COLLECTIONS.ORDERS, orderId), stripUndefined(updatedOrder));
    } catch (e) {
      console.error('Failed to cancel order in Firestore:', e);
    }

    await recordAuditLog(
      'CANCEL_ORDER',
      'ORDER',
      orderId,
      `طلب #${existingOrder.orderNumber}`,
      prevStatus,
      `CANCELLED (${reason})`,
      'WARNING'
    );

    return updatedOrder;
  },

  async assignCaptain(
    orderId: string,
    captainId: string,
    adminName: string = 'مدير العمليات'
  ): Promise<Order> {
    return this.assignCaptainToOrder(orderId, captainId, adminName);
  },
};

// ==========================================
// 2. Captains API Service
// ==========================================
export const captainsApi = {
  async getCaptains(params?: {
    search?: string;
    kycStatus?: string;
    shiftMode?: string;
    isOnline?: boolean;
    city?: string;
  }): Promise<Captain[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.CAPTAINS));
      if (!snap.empty) {
        captainsCache = snap.docs.map((d) => d.data() as Captain);
      }
    } catch (e) {
      console.warn('Error fetching captains from Firestore:', e);
    }

    let list = [...captainsCache];
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.captainCode.toLowerCase().includes(q) ||
          c.nationalId.includes(q) ||
          c.vehiclePlate.includes(q)
      );
    }
    if (params?.kycStatus && params.kycStatus !== 'ALL') {
      list = list.filter((c) => c.kycStatus === params.kycStatus);
    }
    if (params?.shiftMode && params.shiftMode !== 'ALL') {
      list = list.filter((c) => c.shiftMode === params.shiftMode);
    }
    if (params?.isOnline !== undefined) {
      list = list.filter((c) => c.isOnline === params.isOnline);
    }
    if (params?.city && params.city !== 'ALL') {
      list = list.filter((c) => c.city.includes(params.city!));
    }
    return list;
  },

  async getCaptainById(id: string): Promise<Captain | null> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.CAPTAINS, id));
      if (snap.exists()) return snap.data() as Captain;
    } catch (e) {
      console.warn('Error fetching captain by ID from Firestore:', e);
    }
    return captainsCache.find((c) => c.id === id || c.captainCode === id) || null;
  },

  async toggleCaptainOnline(captainId: string): Promise<Captain> {
    await initializeFirestoreDatabase();
    const c = await this.getCaptainById(captainId);
    if (!c) throw new Error('Captain not found');

    const updated: Captain = {
      ...c,
      isOnline: !c.isOnline,
      lastActiveAt: new Date().toISOString().substring(0, 16).replace('T', ' '),
    };

    const idx = captainsCache.findIndex((item) => item.id === captainId);
    if (idx !== -1) captainsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.CAPTAINS, captainId), updated);
    } catch (e) {
      console.error('Failed to toggle captain online in Firestore:', e);
    }

    await recordAuditLog(
      'TOGGLE_CAPTAIN_ONLINE',
      'CAPTAIN',
      captainId,
      c.fullName,
      c.isOnline ? 'ONLINE' : 'OFFLINE',
      updated.isOnline ? 'ONLINE' : 'OFFLINE',
      'INFO'
    );

    return updated;
  },

  async updateCaptainShiftMode(captainId: string, mode: 'FREE' | 'SHIFT'): Promise<Captain> {
    await initializeFirestoreDatabase();
    const c = await this.getCaptainById(captainId);
    if (!c) throw new Error('Captain not found');

    const prevMode = c.shiftMode;
    const updated: Captain = { ...c, shiftMode: mode };

    const idx = captainsCache.findIndex((item) => item.id === captainId);
    if (idx !== -1) captainsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.CAPTAINS, captainId), updated);
    } catch (e) {
      console.error('Failed to update captain shift mode in Firestore:', e);
    }

    await recordAuditLog(
      'UPDATE_CAPTAIN_SHIFT_MODE',
      'CAPTAIN',
      captainId,
      c.fullName,
      prevMode,
      mode,
      'INFO'
    );

    return updated;
  },

  async updateCaptainKycStatus(
    captainId: string,
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED',
    reason?: string,
    adminName: string = 'مدير العمليات'
  ): Promise<Captain> {
    await initializeFirestoreDatabase();
    const c = await this.getCaptainById(captainId);
    if (!c) throw new Error('Captain not found');

    const prevStatus = c.kycStatus;
    const updated: Captain = {
      ...c,
      kycStatus: status,
      rejectionReason: reason || undefined,
    };

    const idx = captainsCache.findIndex((item) => item.id === captainId);
    if (idx !== -1) captainsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.CAPTAINS, captainId), updated);
    } catch (e) {
      console.error('Failed to update captain KYC in Firestore:', e);
    }

    await recordAuditLog(
      'UPDATE_CAPTAIN_KYC',
      'CAPTAIN',
      captainId,
      c.fullName,
      prevStatus,
      status,
      status === 'REJECTED' || status === 'SUSPENDED' ? 'WARNING' : 'INFO'
    );

    return updated;
  },

  async toggleCaptainStatus(captainId: string, targetStatus?: 'APPROVED' | 'SUSPENDED' | 'PENDING' | 'REJECTED'): Promise<Captain> {
    if (targetStatus) {
      return this.updateCaptainKycStatus(captainId, targetStatus);
    }
    return this.toggleCaptainOnline(captainId);
  },
};

// ==========================================
// 3. Captain Approvals (KYC Verification) API Service
// ==========================================
export const captainApprovalsApi = {
  async getApprovals(status?: string): Promise<CaptainApprovalRecord[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.CAPTAIN_APPROVALS));
      if (!snap.empty) {
        captainApprovalsCache = snap.docs.map((d) => d.data() as CaptainApprovalRecord);
      }
    } catch (e) {
      console.warn('Error fetching captain approvals from Firestore:', e);
    }

    if (!status || status === 'ALL') return [...captainApprovalsCache];
    return captainApprovalsCache.filter((a) => a.status === status);
  },

  async approveCaptain(
    approvalId: string,
    note?: string,
    adminName: string = 'مدير التوثيق'
  ): Promise<CaptainApprovalRecord> {
    await initializeFirestoreDatabase();
    const idx = captainApprovalsCache.findIndex((a) => a.id === approvalId);
    if (idx === -1) throw new Error('Approval record not found');

    const record = captainApprovalsCache[idx];
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    const updatedRecord: CaptainApprovalRecord = {
      ...record,
      status: 'APPROVED',
      reviewedBy: adminName,
      reviewedAt: nowTime,
      notes: note,
      auditHistory: [
        ...record.auditHistory,
        {
          action: 'APPROVED_DOCUMENTS',
          adminName,
          timestamp: nowTime,
          note: note || 'تمت مراجعة الوثائق والموافقة على اعتماد الكابتن',
        },
      ],
    };

    captainApprovalsCache[idx] = updatedRecord;

    // Update approval in Firestore
    try {
      await setDoc(doc(db, COLLECTIONS.CAPTAIN_APPROVALS, approvalId), updatedRecord);
    } catch (e) {
      console.error('Failed to update approval in Firestore:', e);
    }

    // Update Captain record
    await captainsApi.updateCaptainKycStatus(record.captainId, 'APPROVED', undefined, adminName);

    await recordAuditLog(
      'APPROVE_CAPTAIN_KYC',
      'CAPTAIN',
      record.captainId,
      record.captainName,
      'PENDING',
      'APPROVED',
      'INFO'
    );

    return updatedRecord;
  },

  async rejectCaptain(
    approvalId: string,
    reason: string,
    adminName: string = 'مدير التوثيق'
  ): Promise<CaptainApprovalRecord> {
    await initializeFirestoreDatabase();
    const idx = captainApprovalsCache.findIndex((a) => a.id === approvalId);
    if (idx === -1) throw new Error('Approval record not found');

    const record = captainApprovalsCache[idx];
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    const updatedRecord: CaptainApprovalRecord = {
      ...record,
      status: 'REJECTED',
      reviewedBy: adminName,
      reviewedAt: nowTime,
      rejectionReason: reason,
      auditHistory: [
        ...record.auditHistory,
        {
          action: 'REJECTED_DOCUMENTS',
          adminName,
          timestamp: nowTime,
          note: `سبب الرفض: ${reason}`,
        },
      ],
    };

    captainApprovalsCache[idx] = updatedRecord;

    try {
      await setDoc(doc(db, COLLECTIONS.CAPTAIN_APPROVALS, approvalId), updatedRecord);
    } catch (e) {
      console.error('Failed to reject approval in Firestore:', e);
    }

    // Update Captain record
    await captainsApi.updateCaptainKycStatus(record.captainId, 'REJECTED', reason, adminName);

    await recordAuditLog(
      'REJECT_CAPTAIN_KYC',
      'CAPTAIN',
      record.captainId,
      record.captainName,
      'PENDING',
      `REJECTED (${reason})`,
      'WARNING'
    );

    return updatedRecord;
  },
};

// ==========================================
// 4. Restaurants & Menu Items API Service
// ==========================================
export const restaurantsApi = {
  async getRestaurants(params?: {
    search?: string;
    city?: string;
    isOpen?: boolean;
    category?: string;
  }): Promise<Restaurant[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.RESTAURANTS));
      if (!snap.empty) {
        restaurantsCache = snap.docs.map((d) => d.data() as Restaurant);
      }
    } catch (e) {
      console.warn('Error fetching restaurants from Firestore:', e);
    }

    let list = [...restaurantsCache];
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.nameAr.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.phone.includes(q)
      );
    }
    if (params?.isOpen !== undefined) {
      list = list.filter((r) => r.isOpen === params.isOpen);
    }
    if (params?.city && params.city !== 'ALL') {
      list = list.filter((r) => r.city.includes(params.city!));
    }
    return list;
  },

  async getRestaurantById(id: string): Promise<Restaurant | null> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.RESTAURANTS, id));
      if (snap.exists()) return snap.data() as Restaurant;
    } catch (e) {
      console.warn('Error fetching restaurant by ID from Firestore:', e);
    }
    return restaurantsCache.find((r) => r.id === id || r.code === id) || null;
  },

  async toggleRestaurantOpen(id: string): Promise<Restaurant> {
    await initializeFirestoreDatabase();
    const r = await this.getRestaurantById(id);
    if (!r) throw new Error('Restaurant not found');

    const updated: Restaurant = { ...r, isOpen: !r.isOpen };
    const idx = restaurantsCache.findIndex((item) => item.id === id);
    if (idx !== -1) restaurantsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.RESTAURANTS, id), updated);
    } catch (e) {
      console.error('Failed to toggle restaurant status in Firestore:', e);
    }

    await recordAuditLog(
      'TOGGLE_RESTAURANT_STATUS',
      'RESTAURANT',
      id,
      r.nameAr,
      r.isOpen ? 'OPEN' : 'CLOSED',
      updated.isOpen ? 'OPEN' : 'CLOSED',
      'INFO'
    );

    return updated;
  },

  async toggleMenuItemAvailable(restaurantId: string, itemId: string): Promise<Restaurant> {
    await initializeFirestoreDatabase();
    const r = await this.getRestaurantById(restaurantId);
    if (!r) throw new Error('Restaurant not found');

    const itemIdx = r.menuItems.findIndex((m) => m.id === itemId);
    if (itemIdx === -1) throw new Error('Menu item not found');

    const currentAvailable = r.menuItems[itemIdx].isAvailable;
    const updatedMenuItems = [...r.menuItems];
    updatedMenuItems[itemIdx] = {
      ...updatedMenuItems[itemIdx],
      isAvailable: !currentAvailable,
    };

    const updatedRestaurant: Restaurant = {
      ...r,
      menuItems: updatedMenuItems,
    };

    const idx = restaurantsCache.findIndex((item) => item.id === restaurantId);
    if (idx !== -1) restaurantsCache[idx] = updatedRestaurant;

    try {
      await setDoc(doc(db, COLLECTIONS.RESTAURANTS, restaurantId), updatedRestaurant);
    } catch (e) {
      console.error('Failed to toggle menu item in Firestore:', e);
    }

    await recordAuditLog(
      'TOGGLE_MENU_ITEM_AVAILABILITY',
      'RESTAURANT',
      restaurantId,
      `${r.nameAr} - ${updatedMenuItems[itemIdx].nameAr}`,
      currentAvailable ? 'AVAILABLE' : 'OUT_OF_STOCK',
      !currentAvailable ? 'AVAILABLE' : 'OUT_OF_STOCK',
      'INFO'
    );

    return updatedRestaurant;
  },

  async updateCommissionRate(
    restaurantId: string,
    newRate: number,
    adminName: string = 'مدير العمليات'
  ): Promise<Restaurant> {
    await initializeFirestoreDatabase();
    const r = await this.getRestaurantById(restaurantId);
    if (!r) throw new Error('Restaurant not found');

    const prevRate = r.commissionRate;
    const updated: Restaurant = { ...r, commissionRate: newRate };

    const idx = restaurantsCache.findIndex((item) => item.id === restaurantId);
    if (idx !== -1) restaurantsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.RESTAURANTS, restaurantId), updated);
    } catch (e) {
      console.error('Failed to update commission rate in Firestore:', e);
    }

    await recordAuditLog(
      'UPDATE_RESTAURANT_COMMISSION',
      'RESTAURANT',
      restaurantId,
      r.nameAr,
      `${prevRate * 100}%`,
      `${newRate * 100}%`,
      'WARNING'
    );

    return updated;
  },

  async toggleOpenStatus(id: string): Promise<Restaurant> {
    return this.toggleRestaurantOpen(id);
  },

  async toggleItemAvailability(restaurantId: string, itemId: string): Promise<Restaurant> {
    return this.toggleMenuItemAvailable(restaurantId, itemId);
  },
};

// ==========================================
// 5. Customers API Service
// ==========================================
export const customersApi = {
  async getCustomers(params?: { search?: string; status?: string }): Promise<Customer[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.CUSTOMERS));
      if (!snap.empty) {
        customersCache = snap.docs.map((d) => d.data() as Customer);
      }
    } catch (e) {
      console.warn('Error fetching customers from Firestore:', e);
    }

    let list = [...customersCache];
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.customerCode.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
      );
    }
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((c) => c.status === params.status);
    }
    return list;
  },

  async getCustomerById(id: string): Promise<Customer | null> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.CUSTOMERS, id));
      if (snap.exists()) return snap.data() as Customer;
    } catch (e) {
      console.warn('Error fetching customer by ID from Firestore:', e);
    }
    return customersCache.find((c) => c.id === id || c.customerCode === id) || null;
  },

  async updateCustomerStatus(
    customerId: string,
    status: 'ACTIVE' | 'BLOCKED' | 'WARNED',
    reason?: string,
    adminName: string = 'مدير الدعم'
  ): Promise<Customer> {
    await initializeFirestoreDatabase();
    const c = await this.getCustomerById(customerId);
    if (!c) throw new Error('Customer not found');

    const prevStatus = c.status;
    const updated: Customer = { ...c, status };

    const idx = customersCache.findIndex((item) => item.id === customerId);
    if (idx !== -1) customersCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.CUSTOMERS, customerId), updated);
    } catch (e) {
      console.error('Failed to update customer status in Firestore:', e);
    }

    await recordAuditLog(
      'UPDATE_CUSTOMER_STATUS',
      'CUSTOMER',
      customerId,
      c.fullName,
      prevStatus,
      `${status}${reason ? ` (${reason})` : ''}`,
      status === 'BLOCKED' ? 'CRITICAL' : 'INFO'
    );

    return updated;
  },
};

// ==========================================
// 6. Complaints & Support API Service
// ==========================================
export const complaintsApi = {
  async getComplaints(params?: {
    search?: string;
    status?: string;
    priority?: string;
    category?: string;
  }): Promise<Complaint[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.COMPLAINTS));
      if (!snap.empty) {
        complaintsCache = snap.docs.map((d) => d.data() as Complaint);
      }
    } catch (e) {
      console.warn('Error fetching complaints from Firestore:', e);
    }

    let list = [...complaintsCache];
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (c) =>
          c.ticketNumber.toLowerCase().includes(q) ||
          c.complainantName.toLowerCase().includes(q) ||
          c.complainantPhone.includes(q) ||
          c.subject.toLowerCase().includes(q) ||
          (c.orderNumber && c.orderNumber.toLowerCase().includes(q))
      );
    }
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((c) => c.status === params.status);
    }
    if (params?.priority && params.priority !== 'ALL') {
      list = list.filter((c) => c.priority === params.priority);
    }
    return list;
  },

  async getComplaintById(id: string): Promise<Complaint | null> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.COMPLAINTS, id));
      if (snap.exists()) return snap.data() as Complaint;
    } catch (e) {
      console.warn('Error fetching complaint by ID from Firestore:', e);
    }
    return complaintsCache.find((c) => c.id === id || c.ticketNumber === id) || null;
  },

  async addMessageToComplaint(
    complaintId: string,
    message: string,
    senderName: string = 'فريق دعم دروڤا'
  ): Promise<Complaint> {
    await initializeFirestoreDatabase();
    const c = await this.getComplaintById(complaintId);
    if (!c) throw new Error('Complaint not found');

    const newMessage = {
      id: `msg-${Date.now()}`,
      senderType: 'ADMIN' as const,
      senderName,
      message,
      timestamp: new Date().toISOString().substring(0, 16).replace('T', ' '),
    };

    const updated: Complaint = {
      ...c,
      messages: [...c.messages, newMessage],
      updatedAt: new Date().toISOString().substring(0, 16).replace('T', ' '),
    };

    const idx = complaintsCache.findIndex((item) => item.id === complaintId);
    if (idx !== -1) complaintsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.COMPLAINTS, complaintId), updated);
    } catch (e) {
      console.error('Failed to add message to complaint in Firestore:', e);
    }

    return updated;
  },

  async addInternalNote(
    complaintId: string,
    note: string,
    adminName: string = 'أحمد مراد'
  ): Promise<Complaint> {
    await initializeFirestoreDatabase();
    const c = await this.getComplaintById(complaintId);
    if (!c) throw new Error('Complaint not found');

    const newNote = {
      id: `note-${Date.now()}`,
      adminName,
      note,
      timestamp: new Date().toISOString().substring(0, 16).replace('T', ' '),
    };

    const updated: Complaint = {
      ...c,
      internalNotes: [...c.internalNotes, newNote],
      updatedAt: new Date().toISOString().substring(0, 16).replace('T', ' '),
    };

    const idx = complaintsCache.findIndex((item) => item.id === complaintId);
    if (idx !== -1) complaintsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.COMPLAINTS, complaintId), updated);
    } catch (e) {
      console.error('Failed to add internal note to Firestore:', e);
    }

    return updated;
  },

  async updateComplaintStatus(
    complaintId: string,
    status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED',
    resolutionOrAdmin?: string | { summary: string; actionTaken: string; refundedAmount?: number },
    adminName: string = 'مدير الدعم'
  ): Promise<Complaint> {
    await initializeFirestoreDatabase();
    const c = await this.getComplaintById(complaintId);
    if (!c) throw new Error('Complaint not found');

    const prevStatus = c.status;
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    let updated: Complaint = {
      ...c,
      status,
      updatedAt: nowTime,
    };

    if (typeof resolutionOrAdmin === 'object' && resolutionOrAdmin !== null) {
      updated = {
        ...updated,
        status: 'RESOLVED',
        resolution: {
          ...resolutionOrAdmin,
          resolvedBy: adminName,
          resolvedAt: nowTime,
        },
      };
    }

    const idx = complaintsCache.findIndex((item) => item.id === complaintId);
    if (idx !== -1) complaintsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.COMPLAINTS, complaintId), updated);
    } catch (e) {
      console.error('Failed to update complaint status in Firestore:', e);
    }

    await recordAuditLog(
      'UPDATE_COMPLAINT_STATUS',
      'COMPLAINT',
      complaintId,
      `تذكرة #${c.ticketNumber}`,
      prevStatus,
      status,
      'INFO'
    );

    return updated;
  },

  async addMessage(complaintId: string, message: string, senderName: string = 'فريق دعم دروڤا'): Promise<Complaint> {
    return this.addMessageToComplaint(complaintId, message, senderName);
  },

  async resolveComplaint(
    complaintId: string,
    resolution: { summary: string; actionTaken: string; refundedAmount?: number },
    adminName: string = 'مدير الدعم'
  ): Promise<Complaint> {
    return this.updateComplaintStatus(complaintId, 'RESOLVED', resolution, adminName);
  },
};

// ==========================================
// 7. Ratings & Feedback API Service
// ==========================================
export const ratingsApi = {
  async getRatings(params?: {
    search?: string;
    ratedPartyType?: string;
    type?: string;
    minScore?: number;
    maxScore?: number;
  }): Promise<Rating[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.RATINGS));
      if (!snap.empty) {
        ratingsCache = snap.docs.map((d) => d.data() as Rating);
      }
    } catch (e) {
      console.warn('Error fetching ratings from Firestore:', e);
    }

    let list = [...ratingsCache];
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (r) =>
          r.orderNumber.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.ratedPartyName.toLowerCase().includes(q) ||
          (r.comment && r.comment.toLowerCase().includes(q))
      );
    }
    const filterType = params?.ratedPartyType || params?.type;
    if (filterType && filterType !== 'ALL') {
      list = list.filter((r) => r.ratedPartyType === filterType);
    }
    if (params?.minScore !== undefined) {
      list = list.filter((r) => r.ratingScore >= params.minScore!);
    }
    return list;
  },

  async addAdminResponse(
    ratingId: string,
    responseText: string,
    adminName: string = 'فريق الجودة'
  ): Promise<Rating> {
    await initializeFirestoreDatabase();
    const idx = ratingsCache.findIndex((r) => r.id === ratingId);
    if (idx === -1) throw new Error('Rating not found');

    const updated: Rating = {
      ...ratingsCache[idx],
      adminResponse: responseText,
    };

    ratingsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.RATINGS, ratingId), updated);
    } catch (e) {
      console.error('Failed to add admin response in Firestore:', e);
    }

    await recordAuditLog(
      'RESPOND_TO_RATING',
      'CUSTOMER',
      ratingId,
      `تقييم الطلب #${updated.orderNumber}`,
      undefined,
      responseText,
      'INFO'
    );

    return updated;
  },
};

// ==========================================
// 8. Finance & Wallets API Service
// ==========================================
export const financeApi = {
  async getSummary(): Promise<FinancialSummary> {
    await initializeFirestoreDatabase();
    const grossMerchandiseValue = ordersCache.reduce((acc, o) => acc + o.totalAmount, 0);
    const totalDeliveryFees = ordersCache.reduce((acc, o) => acc + o.deliveryFee, 0);
    const totalRestaurantCommissions = ordersCache.reduce((acc, o) => acc + o.subtotal * 0.15, 0);
    const platformNetRevenue = totalRestaurantCommissions + ordersCache.reduce((acc, o) => acc + o.serviceFee, 0);
    const totalCaptainEarnings = totalDeliveryFees * (configCache.captainCommissionRatePercent / 100);
    const pendingRestaurantSettlements = restaurantsCache.reduce((acc, r) => acc + r.pendingSettlement, 0);
    const settledAmount = restaurantsCache.reduce((acc, r) => acc + r.totalSettled, 0);

    return {
      grossMerchandiseValue,
      totalDeliveryFees,
      totalRestaurantCommissions,
      platformNetRevenue,
      totalCaptainEarnings,
      pendingRestaurantSettlements,
      settledAmount,
    };
  },

  async getWallets(typeFilter: string = 'ALL', search?: string): Promise<WalletAccount[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.WALLETS));
      if (!snap.empty) {
        walletsCache = snap.docs.map((d) => d.data() as Wallet);
      }
    } catch (e) {
      console.warn('Error fetching wallets from Firestore:', e);
    }

    let list = walletsCache.map((w) => ({
      id: w.id,
      accountNumber: `WLT-${w.id.replace('wal-', '').padStart(5, '0')}`,
      ownerType: w.ownerType,
      ownerName: w.ownerName,
      phone: w.ownerPhone,
      balance: w.balance,
      lastActivity: w.lastUpdated,
    }));

    if (typeFilter && typeFilter !== 'ALL') {
      list = list.filter((w) => w.ownerType === typeFilter);
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (w) =>
          w.ownerName.toLowerCase().includes(q) ||
          w.phone.includes(q) ||
          w.accountNumber.toLowerCase().includes(q)
      );
    }
    return list;
  },

  async getTransactions(params?: { search?: string; type?: string; walletId?: string }): Promise<WalletTransaction[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.WALLET_TRANSACTIONS));
      if (!snap.empty) {
        transactionsCache = snap.docs.map((d) => d.data() as WalletTransaction);
      }
    } catch (e) {
      console.warn('Error fetching transactions from Firestore:', e);
    }

    let list = [...transactionsCache];
    if (params?.walletId) {
      list = list.filter((t) => t.walletId === params.walletId);
    }
    if (params?.type && params.type !== 'ALL') {
      list = list.filter((t) => t.type === params.type);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (t) =>
          t.txNumber.toLowerCase().includes(q) ||
          t.ownerName.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      );
    }
    return list;
  },

  async adjustWalletBalance(
    walletId: string,
    amount: number,
    type: 'CREDIT' | 'DEBIT' = 'CREDIT',
    reason: string = 'تعديل إداري',
    adminName: string = 'يوسف الدسوقي (مدير المالية)'
  ): Promise<WalletAccount> {
    await initializeFirestoreDatabase();
    const wIdx = walletsCache.findIndex((w) => w.id === walletId);
    if (wIdx === -1) throw new Error('Wallet not found');

    const wallet = walletsCache[wIdx];
    const prevBalance = wallet.balance;
    const delta = type === 'CREDIT' ? Math.abs(amount) : -Math.abs(amount);
    const newBalance = prevBalance + delta;
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txNumber: `TXN-${Math.floor(10000 + Math.random() * 90000)}`,
      walletId,
      ownerType: wallet.ownerType,
      ownerName: wallet.ownerName,
      type: type === 'CREDIT' ? 'MANUAL_CREDIT' : 'MANUAL_DEBIT',
      amount: delta,
      previousBalance: prevBalance,
      newBalance,
      referenceType: 'MANUAL_ADMIN',
      description: `تعديل يدوي من الإدارة: ${reason}`,
      status: 'COMPLETED',
      processedBy: adminName,
      createdAt: nowTime,
    };

    const updatedWallet: Wallet = {
      ...wallet,
      balance: newBalance,
      totalCredited: delta > 0 ? wallet.totalCredited + delta : wallet.totalCredited,
      totalDebited: delta < 0 ? wallet.totalDebited + Math.abs(delta) : wallet.totalDebited,
      lastUpdated: nowTime,
    };

    walletsCache[wIdx] = updatedWallet;
    transactionsCache = [newTx, ...transactionsCache];

    try {
      await setDoc(doc(db, COLLECTIONS.WALLETS, walletId), updatedWallet);
      await setDoc(doc(db, COLLECTIONS.WALLET_TRANSACTIONS, newTx.id), newTx);
    } catch (e) {
      console.error('Failed to update wallet balance in Firestore:', e);
    }

    await recordAuditLog(
      type === 'CREDIT' ? 'MANUAL_WALLET_CREDIT' : 'MANUAL_WALLET_DEBIT',
      'WALLET',
      walletId,
      wallet.ownerName,
      `${prevBalance} EGP`,
      `Balance: ${newBalance} EGP (المبلغ: ${delta} EGP - السبب: ${reason})`,
      'CRITICAL'
    );

    return {
      id: wallet.id,
      accountNumber: `WLT-${wallet.id.replace('wal-', '').padStart(5, '0')}`,
      ownerType: wallet.ownerType,
      ownerName: wallet.ownerName,
      phone: wallet.ownerPhone,
      balance: newBalance,
      lastActivity: nowTime,
    };
  },

  async getSettlements(): Promise<RestaurantSettlementBatch[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.SETTLEMENTS));
      if (!snap.empty) {
        settlementsCache = snap.docs.map((d) => d.data() as RestaurantSettlement);
      }
    } catch (e) {
      console.warn('Error fetching settlements from Firestore:', e);
    }

    return settlementsCache.map((s) => ({
      id: s.id,
      batchNumber: s.settlementNumber,
      restaurantId: s.restaurantId,
      restaurantNameAr: s.restaurantName,
      period: `${s.periodStart} إلى ${s.periodEnd}`,
      ordersCount: s.ordersCount,
      grossSalesAmount: s.grossSales,
      commissionDeducted: s.commissionAmount,
      netPayoutAmount: s.netPayout,
      bankDetails: s.bankDetails,
      status: s.status === 'PENDING_APPROVAL' ? 'PENDING' : s.status === 'PAID' ? 'PAID' : 'APPROVED',
      bankReferenceNumber: s.transferReference,
      approvedAt: s.approvedAt,
    }));
  },

  async approveSettlement(settlementId: string, adminName: string = 'يوسف الدسوقي'): Promise<RestaurantSettlementBatch> {
    await initializeFirestoreDatabase();
    const idx = settlementsCache.findIndex((s) => s.id === settlementId);
    if (idx === -1) throw new Error('Settlement not found');

    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');
    const updated: RestaurantSettlement = {
      ...settlementsCache[idx],
      status: 'PROCESSING',
      approvedBy: adminName,
      approvedAt: nowTime,
    };

    settlementsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.SETTLEMENTS, settlementId), updated);
    } catch (e) {
      console.error('Failed to approve settlement in Firestore:', e);
    }

    await recordAuditLog(
      'APPROVE_RESTAURANT_SETTLEMENT',
      'SETTLEMENT',
      settlementId,
      `${updated.restaurantName} (#${updated.settlementNumber})`,
      'PENDING_APPROVAL',
      `APPROVED (المبلغ: ${updated.netPayout} EGP)`,
      'CRITICAL'
    );

    return {
      id: updated.id,
      batchNumber: updated.settlementNumber,
      restaurantId: updated.restaurantId,
      restaurantNameAr: updated.restaurantName,
      period: `${updated.periodStart} إلى ${updated.periodEnd}`,
      ordersCount: updated.ordersCount,
      grossSalesAmount: updated.grossSales,
      commissionDeducted: updated.commissionAmount,
      netPayoutAmount: updated.netPayout,
      bankDetails: updated.bankDetails,
      status: 'APPROVED',
      approvedAt: updated.approvedAt,
    };
  },

  async markSettlementPaid(settlementId: string, refNumber: string, adminName: string = 'يوسف الدسوقي'): Promise<RestaurantSettlementBatch> {
    await initializeFirestoreDatabase();
    const idx = settlementsCache.findIndex((s) => s.id === settlementId);
    if (idx === -1) throw new Error('Settlement not found');

    const updated: RestaurantSettlement = {
      ...settlementsCache[idx],
      status: 'PAID',
      transferReference: refNumber,
    };

    settlementsCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.SETTLEMENTS, settlementId), updated);
    } catch (e) {
      console.error('Failed to mark settlement paid in Firestore:', e);
    }

    await recordAuditLog(
      'MARK_SETTLEMENT_PAID',
      'SETTLEMENT',
      settlementId,
      `${updated.restaurantName} (#${updated.settlementNumber})`,
      'PROCESSING',
      `PAID (رقم الحوالة: ${refNumber})`,
      'CRITICAL'
    );

    return {
      id: updated.id,
      batchNumber: updated.settlementNumber,
      restaurantId: updated.restaurantId,
      restaurantNameAr: updated.restaurantName,
      period: `${updated.periodStart} إلى ${updated.periodEnd}`,
      ordersCount: updated.ordersCount,
      grossSalesAmount: updated.grossSales,
      commissionDeducted: updated.commissionAmount,
      netPayoutAmount: updated.netPayout,
      bankDetails: updated.bankDetails,
      status: 'PAID',
      bankReferenceNumber: refNumber,
    };
  },
};

// ==========================================
// 9. Notifications API Service
// ==========================================
export const notificationsApi = {
  async getNotifications(): Promise<SystemNotification[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.NOTIFICATIONS));
      if (!snap.empty) {
        notificationsCache = snap.docs.map((d) => ({ ...(d.data() as SystemNotification), id: d.id }));
      }
    } catch (e) {
      console.warn('Error fetching notifications from Firestore:', e);
    }
    return [...notificationsCache];
  },

  async sendBroadcast(params: {
    title: string;
    body: string;
    targetAudience: 'ALL' | 'CUSTOMERS' | 'CAPTAINS' | 'RESTAURANTS';
  }): Promise<SystemNotification> {
    await initializeFirestoreDatabase();
    const targetGroup =
      params.targetAudience === 'CAPTAINS'
        ? 'ALL_CAPTAINS'
        : params.targetAudience === 'CUSTOMERS'
        ? 'ALL_CUSTOMERS'
        : params.targetAudience === 'RESTAURANTS'
        ? 'ALL_RESTAURANTS'
        : 'ALL_CAPTAINS';

    const newNotif: SystemNotification = {
      id: `notif-${Date.now()}`,
      title: params.title,
      body: params.body,
      targetGroup,
      type: 'SYSTEM_ALERT',
      isRead: false,
      sentAt: new Date().toISOString().substring(0, 16).replace('T', ' '),
      sentBy: 'إدارة دروڤا',
    };

    notificationsCache = [newNotif, ...notificationsCache];

    try {
      await setDoc(doc(db, COLLECTIONS.NOTIFICATIONS, newNotif.id), newNotif);
    } catch (e: any) {
      console.error('Failed to write notification to Firestore:', e);
      notificationsCache = notificationsCache.filter((n) => n.id !== newNotif.id);
      throw new Error(`لم يتم إرسال الإشعار إلى Firestore: ${e?.message || e}`);
    }

    await recordAuditLog(
      'SEND_SYSTEM_NOTIFICATION',
      'ADMIN_USER',
      newNotif.id,
      `إشعار: ${params.title}`,
      undefined,
      `الفئة: ${params.targetAudience}`,
      'INFO'
    );

    return newNotif;
  },

  async markAsRead(id: string): Promise<void> {
    await initializeFirestoreDatabase();
    const idx = notificationsCache.findIndex((n) => n.id === id);
    if (idx !== -1) {
      notificationsCache[idx] = { ...notificationsCache[idx], isRead: true };
      try {
        await updateDoc(doc(db, COLLECTIONS.NOTIFICATIONS, id), { isRead: true });
      } catch (e) {
        console.error('Failed to mark notification as read in Firestore:', e);
      }
    }
  },
};

// ==========================================
// 10. Audit Logs API Service
// ==========================================
export const auditLogsApi = {
  async getLogs(params?: {
    search?: string;
    resource?: string;
    severity?: string;
    limit?: number;
  }): Promise<AuditLog[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.AUDIT_LOGS));
      if (!snap.empty) {
        auditLogsCache = snap.docs.map((d) => d.data() as AuditLog);
      }
    } catch (e) {
      console.warn('Error fetching audit logs from Firestore:', e);
    }

    let list = [...auditLogsCache];
    if (params?.resource && params.resource !== 'ALL') {
      list = list.filter((l) => l.resource === params.resource);
    }
    if (params?.severity && params.severity !== 'ALL') {
      list = list.filter((l) => l.severity === params.severity);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (l) =>
          l.action.toLowerCase().includes(q) ||
          l.adminName.toLowerCase().includes(q) ||
          l.resourceName.toLowerCase().includes(q)
      );
    }
    return list.slice(0, params?.limit || 100);
  },

  async createLog(entry: Omit<AuditLog, 'id' | 'timestamp' | 'ipAddress' | 'userAgent'>): Promise<AuditLog> {
    return recordAuditLog(
      entry.action,
      entry.resource,
      entry.resourceId,
      entry.resourceName,
      entry.previousValue,
      entry.newValue,
      entry.severity,
      { id: entry.adminId, name: entry.adminName, role: entry.adminRole }
    );
  },
};

export const auditApi = auditLogsApi;

// ==========================================
// 11. System Configuration API Service
// ==========================================
export const systemConfigApi = {
  async getConfig(): Promise<SystemConfiguration> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.SYSTEM_CONFIG, 'global'));
      if (snap.exists()) {
        configCache = snap.data() as SystemConfiguration;
      }
    } catch (e) {
      console.warn('Error fetching system config from Firestore:', e);
    }
    return { ...configCache };
  },

  async updateConfig(
    updatedFields: Partial<SystemConfiguration>,
    adminName: string = 'م. طارق الخولي'
  ): Promise<SystemConfiguration> {
    await initializeFirestoreDatabase();
    const prev = { ...configCache };
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    configCache = {
      ...configCache,
      ...updatedFields,
      lastUpdatedBy: adminName,
      lastUpdatedAt: nowTime,
    };

    try {
      await setDoc(doc(db, COLLECTIONS.SYSTEM_CONFIG, 'global'), configCache);
    } catch (e) {
      console.error('Failed to update system config in Firestore:', e);
    }

    await recordAuditLog(
      'UPDATE_SYSTEM_CONFIG',
      'SYSTEM_CONFIG',
      'global',
      'إعدادات التسعير والتشغيل العامة',
      JSON.stringify(prev).substring(0, 100),
      JSON.stringify(configCache).substring(0, 100),
      'CRITICAL'
    );

    return { ...configCache };
  },
};

// ==========================================
// 12. Admin Users & RBAC API Service
// ==========================================
export const adminUsersApi = {
  async getAdmins(): Promise<AdminUser[]> {
    await initializeFirestoreDatabase();
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.ADMIN_USERS));
      if (!snap.empty) {
        adminUsersCache = snap.docs.map((d) => d.data() as AdminUser);
      }
    } catch (e) {
      console.warn('Error fetching admin users from Firestore:', e);
    }
    return [...adminUsersCache];
  },

  async createAdmin(adminData: Omit<AdminUser, 'id' | 'createdAt'>): Promise<AdminUser> {
    await initializeFirestoreDatabase();
    const newAdmin: AdminUser = {
      ...adminData,
      id: `adm-${Date.now()}`,
      createdAt: new Date().toISOString().substring(0, 10),
    };

    adminUsersCache = [...adminUsersCache, newAdmin];

    try {
      await setDoc(doc(db, COLLECTIONS.ADMIN_USERS, newAdmin.id), stripUndefined(newAdmin));
    } catch (e: any) {
      console.error('Failed to create admin user in Firestore:', e);
      adminUsersCache = adminUsersCache.filter((a) => a.id !== newAdmin.id);
      throw new Error(`لم يتم حفظ المشرف الجديد في Firestore: ${e?.message || e}`);
    }

    await recordAuditLog(
      'CREATE_ADMIN_USER',
      'ADMIN_USER',
      newAdmin.id,
      newAdmin.fullName,
      undefined,
      `الدور: ${newAdmin.role}`,
      'CRITICAL'
    );

    return newAdmin;
  },

  async updateAdminRole(
    adminId: string,
    role: AdminUser['role'],
    permissions: string[],
    adminName: string = 'م. طارق الخولي'
  ): Promise<AdminUser> {
    await initializeFirestoreDatabase();
    const idx = adminUsersCache.findIndex((a) => a.id === adminId);
    if (idx === -1) throw new Error('Admin user not found');

    const prevRole = adminUsersCache[idx].role;
    const updated: AdminUser = {
      ...adminUsersCache[idx],
      role,
      permissions,
    };

    adminUsersCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.ADMIN_USERS, adminId), updated);
    } catch (e) {
      console.error('Failed to update admin role in Firestore:', e);
    }

    await recordAuditLog(
      'UPDATE_ADMIN_ROLE_PERMISSIONS',
      'ADMIN_USER',
      adminId,
      updated.fullName,
      prevRole,
      `Role: ${role}`,
      'CRITICAL'
    );

    return updated;
  },
};

// ==========================================
// 15. USERS & ACCOUNTS API (Central Management)
// ==========================================

export async function createFirebaseAuthUser(email: string, password?: string): Promise<string> {
  const secondaryAppName = `SecondaryAuth_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  let secondaryApp: any = null;
  try {
    const firebaseConfig = {
      apiKey: firebaseConfigJson.apiKey,
      authDomain: firebaseConfigJson.authDomain,
      projectId: firebaseConfigJson.projectId,
      storageBucket: firebaseConfigJson.storageBucket,
      messagingSenderId: firebaseConfigJson.messagingSenderId,
      appId: firebaseConfigJson.appId,
    };
    secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
    const secondaryAuth = getAuth(secondaryApp);
    const generatedPassword =
      password && password.trim().length >= 6
        ? password
        : `Drova_${Math.random().toString(36).substring(2, 8)}!2026`;
    const userCredential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email,
      generatedPassword
    );
    const uid = userCredential.user.uid;
    await signOut(secondaryAuth);
    return uid;
  } catch (err: any) {
    console.warn('Firebase Auth user creation note:', err.message);
    if (err.code === 'auth/email-already-in-use') {
      return `usr_${email.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`;
    }
    return `usr_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  } finally {
    if (secondaryApp) {
      try {
        await deleteApp(secondaryApp);
      } catch (e) {
        // cleanup
      }
    }
  }
}

export const usersApi = {
  async getUsers(params?: { search?: string; role?: string; status?: string }): Promise<UserAccount[]> {
    try {
      const q = collection(db, COLLECTIONS.USERS);
      const snap = await getDocs(q);
      usersCache = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: data.uid || d.id,
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone || '',
          role: data.role || 'CUSTOMER',
          status: data.status || 'ACTIVE',
          city: data.city || '',
          zone: data.zone || '',
          authProvider: data.authProvider || 'EMAIL_PASSWORD',
          avatarUrl: data.avatarUrl,
          createdAt: data.createdAt || '',
          updatedAt: data.updatedAt || '',
          lastLoginAt: data.lastLoginAt || '',
          customerProfile: data.customerProfile,
          captainProfile: data.captainProfile,
          restaurantProfile: data.restaurantProfile,
          adminRole: data.adminRole,
        } as UserAccount;
      });
    } catch (e) {
      console.warn('Error reading users from Firestore:', e);
      usersCache = [];
    }

    let list = [...usersCache];
    if (params?.search) {
      const s = params.search.toLowerCase().trim();
      list = list.filter(
        (u) =>
          u.fullName.toLowerCase().includes(s) ||
          u.email.toLowerCase().includes(s) ||
          u.phone.toLowerCase().includes(s) ||
          u.uid.toLowerCase().includes(s) ||
          (u.city && u.city.toLowerCase().includes(s))
      );
    }
    if (params?.role && params.role !== 'ALL') {
      list = list.filter((u) => u.role === params.role);
    }
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((u) => u.status === params.status);
    }

    return list.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
  },

  async getUserById(id: string): Promise<UserAccount | null> {
    await initializeFirestoreDatabase();
    const cached = usersCache.find((u) => u.id === id || u.uid === id);
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.USERS, id));
      if (snap.exists()) {
        const data = { id: snap.id, ...snap.data() } as UserAccount;
        const idx = usersCache.findIndex((u) => u.id === id);
        if (idx !== -1) usersCache[idx] = data;
        else usersCache.push(data);
        return data;
      }
    } catch (e) {
      console.warn('Failed to load user from Firestore:', e);
    }
    return cached || null;
  },

  async createUser(payload: CreateUserPayload, adminName: string = 'م. طارق الخولي'): Promise<UserAccount> {
    await initializeFirestoreDatabase();
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');
    const nowDate = new Date().toISOString().substring(0, 10);

    // 1. Create real Firebase Authentication UID
    const authUid = await createFirebaseAuthUser(payload.email, payload.password);

    // 2. Initialize Base User Account
    const newUser: UserAccount = {
      id: authUid,
      uid: authUid,
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      role: payload.role,
      status: 'ACTIVE',
      city: payload.city || 'القاهرة الكبرى',
      zone: payload.zone || 'القاهرة الجديدة والتجمع',
      authProvider: payload.role === 'CUSTOMER' ? 'PHONE' : 'EMAIL_PASSWORD',
      createdAt: nowTime,
      updatedAt: nowTime,
      lastLoginAt: 'لم يسجل دخول بعد',
    };

    // 3. Role-specific domain entity provisioning
    if (payload.role === 'CUSTOMER') {
      const customerCode = `CUST-${Math.floor(10000 + Math.random() * 90000)}`;
      const customerEntity: Customer = {
        id: authUid,
        customerCode,
        fullName: payload.fullName,
        phone: payload.phone,
        email: payload.email,
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        city: payload.city || 'القاهرة الكبرى',
        defaultAddress: payload.zone ? `${payload.city || 'القاهرة الكبرى'} - ${payload.zone}` : 'التجمع الخامس',
        totalOrders: 0,
        totalSpent: 0,
        walletBalance: 0,
        rating: 5.0,
        status: 'ACTIVE',
        complaintsCount: 0,
        joinedAt: nowDate,
        lastOrderAt: 'لا يوجد طلبات بعد',
      };

      newUser.customerProfile = {
        customerCode,
        totalOrdersCount: 0,
        walletBalance: 0,
      };

      customersCache.unshift(customerEntity);
      try {
        await setDoc(doc(db, COLLECTIONS.CUSTOMERS, authUid), customerEntity);
      } catch (e) {
        console.error('Failed to create customer entity in Firestore:', e);
      }

      // Provision initial customer wallet
      const walletId = `wal-cust-${authUid}`;
      const newWallet: Wallet = {
        id: walletId,
        ownerId: authUid,
        ownerType: 'CUSTOMER',
        ownerName: payload.fullName,
        ownerPhone: payload.phone,
        balance: 0,
        heldBalance: 0,
        totalCredited: 0,
        totalDebited: 0,
        currency: 'EGP',
        lastUpdated: nowTime,
      };
      walletsCache.unshift(newWallet);
      try {
        await setDoc(doc(db, COLLECTIONS.WALLETS, walletId), newWallet);
      } catch (e) {}

    } else if (payload.role === 'CAPTAIN') {
      const captainCode = `CAP-${Math.floor(1000 + Math.random() * 9000)}`;
      const captainRecord: Captain = {
        id: authUid,
        captainCode,
        fullName: payload.fullName,
        phone: payload.phone,
        nationalId: payload.nationalId || '29801010101234',
        city: payload.city || 'القاهرة الكبرى',
        zone: payload.zone || 'القاهرة الجديدة والتجمع',
        vehicleType: payload.vehicleType || 'MOTORCYCLE',
        vehiclePlate: payload.vehiclePlate || 'ط ص ق ١٢٣٤',
        vehicleModel: payload.vehicleModel || 'Dayun Boxer 2024',
        isOnline: false,
        shiftMode: 'FREE',
        rating: 5.0,
        totalOrders: 0,
        acceptanceRate: 100,
        completionRate: 100,
        walletBalance: 0,
        todayEarnings: 0,
        totalEarnings: 0,
        kycStatus: 'PENDING',
        documents: {
          nationalIdFront: 'https://images.unsplash.com/photo-1628157582853-a796fa650a6a?w=600&auto=format&fit=crop&q=80',
          nationalIdBack: 'https://images.unsplash.com/photo-1628157582853-a796fa650a6a?w=600&auto=format&fit=crop&q=80',
          drivingLicense: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
          vehicleLicense: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
          criminalRecord: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop&q=80',
          avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        },
        joinedAt: nowDate,
        lastActiveAt: 'لم يتصل بعد',
      };

      newUser.captainProfile = {
        captainCode,
        vehicleType: captainRecord.vehicleType,
        vehiclePlate: captainRecord.vehiclePlate,
        kycStatus: 'PENDING',
        shiftMode: 'FREE',
        isOnline: false,
        enabledForOrders: false,
      };

      captainsCache.unshift(captainRecord);
      try {
        await setDoc(doc(db, COLLECTIONS.CAPTAINS, authUid), captainRecord);
      } catch (e) {
        console.error('Failed to create captain entity in Firestore:', e);
      }

      // Add KYC Approval record to approvals queue
      const approvalRecord: CaptainApprovalRecord = {
        id: `appr-${authUid}`,
        captainId: authUid,
        captainName: payload.fullName,
        phone: payload.phone,
        nationalId: captainRecord.nationalId,
        vehicleType: captainRecord.vehicleType,
        vehiclePlate: captainRecord.vehiclePlate,
        city: captainRecord.city,
        zone: captainRecord.zone,
        status: 'PENDING',
        submittedAt: nowTime,
        documents: captainRecord.documents,
        auditHistory: [
          {
            action: 'SUBMITTED',
            adminName: adminName,
            timestamp: nowTime,
            note: 'تم إنشاء حساب الكابتن وإرسال الوثائق للفحص والمراجعة',
          },
        ],
      };
      captainApprovalsCache.unshift(approvalRecord);
      try {
        await setDoc(doc(db, COLLECTIONS.CAPTAIN_APPROVALS, approvalRecord.id), approvalRecord);
      } catch (e) {}

      // Provision initial captain wallet
      const walletId = `wal-capt-${authUid}`;
      const newWallet: Wallet = {
        id: walletId,
        ownerId: authUid,
        ownerType: 'CAPTAIN',
        ownerName: payload.fullName,
        ownerPhone: payload.phone,
        balance: 0,
        heldBalance: 0,
        totalCredited: 0,
        totalDebited: 0,
        currency: 'EGP',
        lastUpdated: nowTime,
      };
      walletsCache.unshift(newWallet);
      try {
        await setDoc(doc(db, COLLECTIONS.WALLETS, walletId), newWallet);
      } catch (e) {}

    } else if (payload.role === 'RESTAURANT') {
      const restCode = `RST-${Math.floor(100 + Math.random() * 900)}`;
      const restRecord: Restaurant = {
        id: authUid,
        code: restCode,
        name: payload.restaurantNameEn || payload.fullName,
        nameAr: payload.restaurantNameAr || payload.fullName,
        logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=300&auto=format&fit=crop&q=80',
        coverImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000&auto=format&fit=crop&q=80',
        phone: payload.phone,
        email: payload.email,
        city: payload.city || 'القاهرة الكبرى',
        zone: payload.zone || 'القاهرة الجديدة والتجمع',
        address: payload.address || 'شارع التسعين، التجمع الخامس',
        category: [payload.cuisineType || 'مأكولات متنوعة'],
        isOpen: true,
        autoAccept: true,
        rating: 5.0,
        totalOrders: 0,
        commissionRate: payload.commissionRate ? payload.commissionRate / 100 : 0.15,
        pendingSettlement: 0,
        totalSettled: 0,
        workingHours: { open: '09:00', close: '02:00' },
        managerName: payload.fullName,
        managerPhone: payload.phone,
        categories: [{ id: 'cat-main', nameAr: 'الأطباق الرئيسية', nameEn: 'Main Dishes', itemsCount: 1 }],
        menuItems: [
          {
            id: `item-${Date.now()}-1`,
            categoryId: 'cat-main',
            nameAr: 'الوجبة الخاصة المميزة',
            nameEn: 'Special Drova Platter',
            description: 'وجبة مميزة طازجة محضرة بأجود المكونات',
            price: 140,
            imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&auto=format&fit=crop&q=80',
            isAvailable: true,
            preparationTimeMin: 20,
          },
        ],
        createdAt: nowDate,
      };

      newUser.restaurantProfile = {
        code: restCode,
        nameAr: restRecord.nameAr,
        nameEn: restRecord.name,
        cuisineType: payload.cuisineType || 'مأكولات متنوعة',
        address: restRecord.address,
        isOpen: true,
      };

      restaurantsCache.unshift(restRecord);
      try {
        await setDoc(doc(db, COLLECTIONS.RESTAURANTS, authUid), restRecord);
      } catch (e) {
        console.error('Failed to create restaurant entity in Firestore:', e);
      }

      // Provision restaurant wallet
      const walletId = `wal-rest-${authUid}`;
      const newWallet: Wallet = {
        id: walletId,
        ownerId: authUid,
        ownerType: 'RESTAURANT',
        ownerName: restRecord.nameAr,
        ownerPhone: payload.phone,
        balance: 0,
        heldBalance: 0,
        totalCredited: 0,
        totalDebited: 0,
        currency: 'EGP',
        lastUpdated: nowTime,
      };
      walletsCache.unshift(newWallet);
      try {
        await setDoc(doc(db, COLLECTIONS.WALLETS, walletId), newWallet);
      } catch (e) {}

    } else if (payload.role === 'ADMIN') {
      const newAdmin: AdminUser = {
        id: authUid,
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
        role: payload.adminRole || 'SUPPORT_AGENT',
        permissions: payload.adminRole === 'SUPER_ADMIN' ? ['ALL_PERMISSIONS'] : ['ORDERS_VIEW', 'COMPLAINTS_MANAGE'],
        isActive: true,
        lastLoginAt: 'لم يسجل دخول بعد',
        createdAt: nowDate,
      };
      adminUsersCache.unshift(newAdmin);
      try {
        await setDoc(doc(db, COLLECTIONS.ADMIN_USERS, authUid), newAdmin);
      } catch (e) {}
    }

    // 4. Save User Account to Firestore
    usersCache.unshift(newUser);
    try {
      await setDoc(doc(db, COLLECTIONS.USERS, authUid), newUser);
    } catch (e) {
      console.error('Failed to create user account in Firestore:', e);
    }

    // 5. Audit Log
    await recordAuditLog(
      'CREATE_USER_ACCOUNT',
      'USER_ACCOUNT' as any,
      authUid,
      `${newUser.fullName} (${newUser.role})`,
      'Non-existent',
      `Firebase Auth UID: ${authUid} | Role: ${newUser.role}`,
      'CRITICAL'
    );

    return newUser;
  },

  async updateUserStatus(
    uid: string,
    status: UserAccountStatus,
    reason?: string,
    adminName: string = 'م. طارق الخولي'
  ): Promise<UserAccount> {
    await initializeFirestoreDatabase();
    const user = await this.getUserById(uid);
    if (!user) throw new Error('User not found');

    const prevStatus = user.status;
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    const updated: UserAccount = {
      ...user,
      status,
      updatedAt: nowTime,
      notes: reason ? `${user.notes ? user.notes + ' | ' : ''}${reason}` : user.notes,
    };

    const idx = usersCache.findIndex((u) => u.id === uid || u.uid === uid);
    if (idx !== -1) usersCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.USERS, uid), updated);
    } catch (e) {
      console.error('Failed to update user status in Firestore:', e);
    }

    // Update matching domain records
    if (user.role === 'CAPTAIN') {
      const captIdx = captainsCache.findIndex((c) => c.id === uid);
      if (captIdx !== -1) {
        captainsCache[captIdx].kycStatus = status === 'ACTIVE' ? 'APPROVED' : 'SUSPENDED';
        try {
          await updateDoc(doc(db, COLLECTIONS.CAPTAINS, uid), {
            kycStatus: captainsCache[captIdx].kycStatus,
            isOnline: status === 'ACTIVE' ? captainsCache[captIdx].isOnline : false,
          });
        } catch (e) {}
      }
    } else if (user.role === 'CUSTOMER') {
      const custIdx = customersCache.findIndex((c) => c.id === uid);
      if (custIdx !== -1) {
        const custStatus: 'ACTIVE' | 'BLOCKED' | 'WARNED' = status === 'ACTIVE' ? 'ACTIVE' : 'BLOCKED';
        customersCache[custIdx].status = custStatus;
        try {
          await updateDoc(doc(db, COLLECTIONS.CUSTOMERS, uid), { status: custStatus });
        } catch (e) {}
      }
    }

    await recordAuditLog(
      'UPDATE_USER_ACCOUNT_STATUS',
      'USER_ACCOUNT' as any,
      uid,
      `${user.fullName} (${user.role})`,
      `Status: ${prevStatus}`,
      `Status: ${status} ${reason ? `(Reason: ${reason})` : ''}`,
      'WARNING'
    );

    return updated;
  },

  async updateUserProfile(
    uid: string,
    data: { fullName?: string; phone?: string; email?: string; city?: string; zone?: string },
    adminName: string = 'م. طارق الخولي'
  ): Promise<UserAccount> {
    await initializeFirestoreDatabase();
    const user = await this.getUserById(uid);
    if (!user) throw new Error('User not found');

    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');
    const updated: UserAccount = {
      ...user,
      fullName: data.fullName ?? user.fullName,
      phone: data.phone ?? user.phone,
      email: data.email ?? user.email,
      city: data.city ?? user.city,
      zone: data.zone ?? user.zone,
      updatedAt: nowTime,
    };

    const idx = usersCache.findIndex((u) => u.id === uid || u.uid === uid);
    if (idx !== -1) usersCache[idx] = updated;

    try {
      await setDoc(doc(db, COLLECTIONS.USERS, uid), updated);
    } catch (e) {
      console.error('Failed to update user profile in Firestore:', e);
    }

    // Also update domain entity
    if (user.role === 'CUSTOMER') {
      const custIdx = customersCache.findIndex((c) => c.id === uid);
      if (custIdx !== -1) {
        customersCache[custIdx].fullName = updated.fullName;
        customersCache[custIdx].phone = updated.phone;
        customersCache[custIdx].email = updated.email;
        if (data.city) customersCache[custIdx].city = data.city;
        if (data.zone) customersCache[custIdx].defaultAddress = `${data.city || customersCache[custIdx].city} - ${data.zone}`;
        try {
          await setDoc(doc(db, COLLECTIONS.CUSTOMERS, uid), customersCache[custIdx]);
        } catch (e) {}
      }
    } else if (user.role === 'CAPTAIN') {
      const captIdx = captainsCache.findIndex((c) => c.id === uid);
      if (captIdx !== -1) {
        captainsCache[captIdx].fullName = updated.fullName;
        captainsCache[captIdx].phone = updated.phone;
        if (data.city) captainsCache[captIdx].city = data.city;
        if (data.zone) captainsCache[captIdx].zone = data.zone;
        try {
          await setDoc(doc(db, COLLECTIONS.CAPTAINS, uid), captainsCache[captIdx]);
        } catch (e) {}
      }
    } else if (user.role === 'RESTAURANT') {
      const restIdx = restaurantsCache.findIndex((r) => r.id === uid);
      if (restIdx !== -1) {
        restaurantsCache[restIdx].phone = updated.phone;
        restaurantsCache[restIdx].email = updated.email;
        if (data.city) restaurantsCache[restIdx].city = data.city;
        if (data.zone) restaurantsCache[restIdx].zone = data.zone;
        try {
          await setDoc(doc(db, COLLECTIONS.RESTAURANTS, uid), restaurantsCache[restIdx]);
        } catch (e) {}
      }
    }

    await recordAuditLog(
      'UPDATE_USER_PROFILE',
      'USER_ACCOUNT' as any,
      uid,
      `${updated.fullName} (${updated.role})`,
      `Name: ${user.fullName}, Phone: ${user.phone}`,
      `Updated by ${adminName}`,
      'INFO'
    );

    return updated;
  },
};

// ==========================================
// 16. ROLE REQUESTS API (Pure Firestore Real-Data Integration)
// ==========================================
export const roleRequestsApi = {
  /**
   * Real-time listener for Firestore role_requests collection
   */
  subscribeToRoleRequests(
    callback: (requests: RoleRequest[]) => void,
    onError?: (err: Error) => void
  ): () => void {
    const colRef = collection(db, COLLECTIONS.ROLE_REQUESTS);
    return onSnapshot(
      colRef,
      (snap) => {
        const list: RoleRequest[] = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            id: d.id,
            requesterUid: data.requesterUid || d.id,
            requestedRole: data.requestedRole || data.role,
            email: data.email || '',
            fullName: data.fullName || data.name || '',
            phone: data.phone || '',
            status: data.status || 'PENDING',
            rejectionReason: data.rejectionReason,
            metadata: data.metadata || {},
            createdAt: data.createdAt || '',
            updatedAt: data.updatedAt || '',
            reviewedBy: data.reviewedBy,
            reviewedAt: data.reviewedAt,
          });
        });
        list.sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA;
        });
        callback(list);
      },
      (err) => {
        console.error('Real-time role_requests listener error:', err);
        if (onError) onError(err);
      }
    );
  },

  /**
   * Fetches real role_requests directly from Firestore (no mock fallback).
   */
  async getRoleRequests(status?: string): Promise<RoleRequest[]> {
    try {
      const colRef = collection(db, COLLECTIONS.ROLE_REQUESTS);
      const snap = await getDocs(colRef);
      const list: RoleRequest[] = [];
      
      snap.forEach((d) => {
        const data = d.data();
        list.push({
          id: d.id,
          requesterUid: data.requesterUid || d.id,
          requestedRole: data.requestedRole || data.role,
          email: data.email || '',
          fullName: data.fullName || data.name || '',
          phone: data.phone || '',
          status: data.status || 'PENDING',
          rejectionReason: data.rejectionReason,
          metadata: data.metadata || {},
          createdAt: data.createdAt || '',
          updatedAt: data.updatedAt || '',
          reviewedBy: data.reviewedBy,
          reviewedAt: data.reviewedAt,
        });
      });

      const sorted = list.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });

      if (!status || status === 'ALL') {
        return sorted;
      }
      return sorted.filter((r) => r.status === status);
    } catch (e) {
      console.error('Error loading role_requests from Firestore:', e);
      return [];
    }
  },

  /**
   * Approves role request atomically: updates role_requests/{id} to APPROVED and provisions/updates users/{requesterUid}
   */
  async approveRoleRequest(
    requestId: string,
    adminName: string = 'مدير العمليات والنظام'
  ): Promise<RoleRequest> {
    const reqRef = doc(db, COLLECTIONS.ROLE_REQUESTS, requestId);
    const reqSnap = await getDoc(reqRef);
    if (!reqSnap.exists()) {
      throw new Error(`Role request ${requestId} not found in Firestore`);
    }

    const reqData = reqSnap.data();
    const requesterUid = reqData.requesterUid || reqData.uid || requestId;
    const requestedRole: UserRole = (reqData.requestedRole || reqData.role || 'RESTAURANT') as UserRole;
    const email = reqData.email || '';
    const fullName = reqData.fullName || reqData.name || 'مستخدم دروڤا';
    const phone = reqData.phone || '+201000000000';
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');
    const nowDate = new Date().toISOString().substring(0, 10);

    const updatedRequest: RoleRequest = {
      id: requestId,
      requesterUid,
      requestedRole: requestedRole as any,
      email,
      fullName,
      phone,
      status: 'APPROVED',
      rejectionReason: undefined,
      metadata: reqData.metadata || {},
      createdAt: reqData.createdAt || nowTime,
      updatedAt: nowTime,
      reviewedBy: adminName,
      reviewedAt: nowTime,
    };

    // 1. Prepare User document in Firestore
    const userRef = doc(db, COLLECTIONS.USERS, requesterUid);
    const existingUserSnap = await getDoc(userRef);
    let existingUserData: Partial<UserAccount> = {};
    if (existingUserSnap.exists()) {
      existingUserData = existingUserSnap.data() as UserAccount;
    }

    const userDoc: UserAccount = {
      id: requesterUid,
      uid: requesterUid,
      fullName: fullName || existingUserData.fullName || 'مستخدم دروڤا',
      email: email || existingUserData.email || '',
      phone: phone || existingUserData.phone || '',
      role: requestedRole,
      status: 'ACTIVE',
      city: reqData.city || existingUserData.city || 'القاهرة الكبرى',
      zone: reqData.zone || existingUserData.zone || 'القاهرة الجديدة والتجمع',
      authProvider: existingUserData.authProvider || 'EMAIL_PASSWORD',
      createdAt: existingUserData.createdAt || nowTime,
      updatedAt: nowTime,
      lastLoginAt: existingUserData.lastLoginAt || 'لم يسجل دخول بعد',
    };

    const batch = writeBatch(db);

    // Update role request status
    batch.set(reqRef, updatedRequest, { merge: true });

    // Update user profile with new role
    if (requestedRole === 'RESTAURANT') {
      const restCode = `RST-${Math.floor(100 + Math.random() * 900)}`;
      userDoc.restaurantProfile = {
        code: restCode,
        nameAr: fullName,
        nameEn: reqData.restaurantNameEn || 'Partner Restaurant',
        cuisineType: reqData.cuisineType || 'مأكولات متنوعة ووجبات سريعة',
        address: reqData.address || 'القاهرة الجديدة',
        isOpen: true,
      };

      const restDoc: Restaurant = {
        id: requesterUid,
        code: restCode,
        name: reqData.restaurantNameEn || fullName,
        nameAr: fullName,
        logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=300&auto=format&fit=crop&q=80',
        coverImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000&auto=format&fit=crop&q=80',
        phone: phone,
        email: email,
        city: userDoc.city || 'القاهرة الكبرى',
        zone: userDoc.zone || 'القاهرة الجديدة والتجمع',
        address: reqData.address || 'القاهرة الجديدة، التجمع الخامس',
        category: [reqData.cuisineType || 'مأكولات متنوعة'],
        isOpen: true,
        autoAccept: true,
        rating: 5.0,
        totalOrders: 0,
        commissionRate: 0.15,
        pendingSettlement: 0,
        totalSettled: 0,
        workingHours: { open: '09:00', close: '02:00' },
        managerName: fullName,
        managerPhone: phone,
        categories: [{ id: 'cat-main', nameAr: 'الأطباق الرئيسية', nameEn: 'Main Dishes', itemsCount: 1 }],
        menuItems: [
          {
            id: `item-${Date.now()}-1`,
            categoryId: 'cat-main',
            nameAr: 'الوجبة الخاصة المميزة',
            nameEn: 'Special Drova Platter',
            description: 'وجبة مميزة طازجة محضرة بأجود المكونات',
            price: 140,
            imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&auto=format&fit=crop&q=80',
            isAvailable: true,
            preparationTimeMin: 20,
          },
        ],
        createdAt: nowDate,
      };

      batch.set(doc(db, COLLECTIONS.RESTAURANTS, requesterUid), restDoc, { merge: true });

      const walletDoc: Wallet = {
        id: `wal-rest-${requesterUid}`,
        ownerId: requesterUid,
        ownerType: 'RESTAURANT',
        ownerName: fullName,
        ownerPhone: phone,
        balance: 0,
        heldBalance: 0,
        totalCredited: 0,
        totalDebited: 0,
        currency: 'EGP',
        lastUpdated: nowTime,
      };
      batch.set(doc(db, COLLECTIONS.WALLETS, walletDoc.id), walletDoc, { merge: true });
    } else if (requestedRole === 'CAPTAIN') {
      const captainCode = `CAP-${Math.floor(1000 + Math.random() * 9000)}`;
      userDoc.captainProfile = {
        captainCode,
        vehicleType: reqData.vehicleType || 'MOTORCYCLE',
        vehiclePlate: reqData.vehiclePlate || 'ط ص ق ١٢٣٤',
        kycStatus: 'APPROVED',
        shiftMode: 'FREE',
        isOnline: true,
        enabledForOrders: true,
      };

      const captainDoc: Captain = {
        id: requesterUid,
        captainCode,
        fullName: fullName,
        phone: phone,
        nationalId: reqData.nationalId || '29801010101234',
        city: userDoc.city || 'القاهرة الكبرى',
        zone: userDoc.zone || 'القاهرة الجديدة والتجمع',
        vehicleType: reqData.vehicleType || 'MOTORCYCLE',
        vehiclePlate: reqData.vehiclePlate || 'ط ص ق ١٢٣٤',
        vehicleModel: reqData.vehicleModel || 'Dayun Boxer 2024',
        isOnline: true,
        shiftMode: 'FREE',
        rating: 5.0,
        totalOrders: 0,
        acceptanceRate: 100,
        completionRate: 100,
        walletBalance: 0,
        todayEarnings: 0,
        totalEarnings: 0,
        kycStatus: 'APPROVED',
        documents: {
          nationalIdFront: 'https://images.unsplash.com/photo-1628157582853-a796fa650a6a?w=600&auto=format&fit=crop&q=80',
          nationalIdBack: 'https://images.unsplash.com/photo-1628157582853-a796fa650a6a?w=600&auto=format&fit=crop&q=80',
          drivingLicense: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
          vehicleLicense: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
          criminalRecord: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop&q=80',
          avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        },
        joinedAt: nowDate,
        lastActiveAt: 'الآن (متصل)',
      };

      batch.set(doc(db, COLLECTIONS.CAPTAINS, requesterUid), captainDoc, { merge: true });

      const walletDoc: Wallet = {
        id: `wal-capt-${requesterUid}`,
        ownerId: requesterUid,
        ownerType: 'CAPTAIN',
        ownerName: fullName,
        ownerPhone: phone,
        balance: 0,
        heldBalance: 0,
        totalCredited: 0,
        totalDebited: 0,
        currency: 'EGP',
        lastUpdated: nowTime,
      };
      batch.set(doc(db, COLLECTIONS.WALLETS, walletDoc.id), walletDoc, { merge: true });
    }

    // Write user document
    batch.set(userRef, userDoc, { merge: true });

    // Commit atomic batch
    await batch.commit();

    // Audit Log
    await recordAuditLog(
      'APPROVE_ROLE_REQUEST',
      'USER_ACCOUNT' as any,
      requesterUid,
      `${fullName} (${requestedRole})`,
      'PENDING_ROLE_REQUEST',
      `APPROVED -> Role: ${requestedRole} in Firestore /users/${requesterUid}`,
      'CRITICAL'
    );

    return updatedRequest;
  },

  /**
   * Rejects role request with reason
   */
  async rejectRoleRequest(
    requestId: string,
    reason: string,
    adminName: string = 'مدير العمليات والنظام'
  ): Promise<RoleRequest> {
    const reqRef = doc(db, COLLECTIONS.ROLE_REQUESTS, requestId);
    const reqSnap = await getDoc(reqRef);
    if (!reqSnap.exists()) {
      throw new Error(`Role request ${requestId} not found in Firestore`);
    }

    const reqData = reqSnap.data();
    const nowTime = new Date().toISOString().substring(0, 16).replace('T', ' ');

    const updatedRequest: RoleRequest = {
      id: requestId,
      requesterUid: reqData.requesterUid || reqData.uid || requestId,
      requestedRole: (reqData.requestedRole || reqData.role || 'RESTAURANT') as any,
      email: reqData.email || '',
      fullName: reqData.fullName || reqData.name || 'مستخدم دروڤا',
      phone: reqData.phone || '',
      status: 'REJECTED',
      rejectionReason: reason || 'تم الرفض بواسطة الإدارة بعد التدقيق',
      metadata: reqData.metadata || {},
      createdAt: reqData.createdAt || nowTime,
      updatedAt: nowTime,
      reviewedBy: adminName,
      reviewedAt: nowTime,
    };

    await setDoc(reqRef, updatedRequest, { merge: true });

    await recordAuditLog(
      'REJECT_ROLE_REQUEST',
      'USER_ACCOUNT' as any,
      requestId,
      `${updatedRequest.fullName} (${updatedRequest.requestedRole})`,
      'PENDING',
      `REJECTED -> Reason: ${reason}`,
      'WARNING'
    );

    return updatedRequest;
  },
};

export const configApi = systemConfigApi;


