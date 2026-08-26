export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready_for_pickup'
  | 'assigned'
  | 'picked_up'
  | 'on_the_way'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  options?: string[];
  notes?: string;
}

export interface OrderCustomer {
  id: string;
  name: string;
  phone: string;
  address: string;
  buildingFloor?: string;
  coordinates?: { lat: number; lng: number };
}

export interface OrderRestaurant {
  id: string;
  name: string;
  nameAr: string;
  phone: string;
  address: string;
  branch: string;
  coordinates?: { lat: number; lng: number };
}

export interface OrderCaptain {
  id: string;
  name: string;
  phone: string;
  vehicleType: 'MOTORCYCLE' | 'SCOOTER' | 'CAR' | 'BICYCLE';
  plateNumber: string;
  avatarUrl?: string;
  rating: number;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  timestamp: string;
  note?: string;
  updatedBy?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customer: OrderCustomer;
  restaurant: OrderRestaurant;
  captain?: OrderCaptain;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  tax: number;
  discount: number;
  totalAmount: number;
  paymentMethod: 'CASH' | 'WALLET' | 'CREDIT_CARD' | 'FAWRY';
  paymentStatus: 'PAID' | 'PENDING' | 'REFUNDED';
  status: OrderStatus;
  timeline: OrderTimelineEvent[];
  deliveryDistanceKm: number;
  estimatedDeliveryMinutes: number;
  cancellationReason?: string;
  rejectionReason?: string;
  specialInstructions?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CaptainDocuments {
  nationalIdFront: string;
  nationalIdBack: string;
  drivingLicense: string;
  vehicleLicense: string;
  criminalRecord: string;
  avatarUrl: string;
}

export interface Captain {
  id: string;
  captainCode: string;
  fullName: string;
  phone: string;
  nationalId: string;
  city: string;
  zone: string;
  vehicleType: 'MOTORCYCLE' | 'SCOOTER' | 'CAR' | 'BICYCLE';
  vehiclePlate: string;
  vehicleModel: string;
  isOnline: boolean;
  shiftMode: 'FREE' | 'SHIFT';
  activeTaskId?: string;
  activeOrderNumber?: string;
  rating: number;
  totalOrders: number;
  acceptanceRate: number;
  completionRate: number;
  walletBalance: number;
  todayEarnings: number;
  totalEarnings: number;
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  documents: CaptainDocuments;
  rejectionReason?: string;
  joinedAt: string;
  lastActiveAt: string;
}

export interface CaptainApprovalAudit {
  action: string;
  adminName: string;
  timestamp: string;
  note?: string;
}

export interface CaptainApprovalRecord {
  id: string;
  captainId: string;
  captainName: string;
  phone: string;
  nationalId: string;
  vehicleType: 'MOTORCYCLE' | 'SCOOTER' | 'CAR' | 'BICYCLE';
  vehiclePlate: string;
  city: string;
  zone: string;
  submittedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  documents: CaptainDocuments;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  notes?: string;
  auditHistory: CaptainApprovalAudit[];
}

export interface MenuItem {
  id: string;
  categoryId: string;
  nameAr: string;
  nameEn: string;
  description: string;
  price: number;
  isAvailable: boolean;
  imageUrl: string;
  preparationTimeMin: number;
}

export interface MenuCategory {
  id: string;
  nameAr: string;
  nameEn: string;
  itemsCount: number;
}

export interface Restaurant {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  logo: string;
  coverImage: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  zone: string;
  category: string[];
  isOpen: boolean;
  autoAccept: boolean;
  rating: number;
  totalOrders: number;
  commissionRate: number; // e.g. 0.15 = 15%
  pendingSettlement: number;
  totalSettled: number;
  workingHours: { open: string; close: string };
  managerName: string;
  managerPhone: string;
  bankAccount?: {
    bankName: string;
    accountNumber: string;
    iban: string;
    accountHolder: string;
  };
  categories: MenuCategory[];
  menuItems: MenuItem[];
  createdAt: string;
}

export interface Customer {
  id: string;
  customerCode: string;
  fullName: string;
  phone: string;
  email: string;
  avatarUrl: string;
  city: string;
  defaultAddress: string;
  totalOrders: number;
  totalSpent: number;
  walletBalance: number;
  rating: number;
  status: 'ACTIVE' | 'BLOCKED' | 'WARNED';
  complaintsCount: number;
  joinedAt: string;
  lastOrderAt: string;
}

export interface ComplaintMessage {
  id: string;
  senderType: 'ADMIN' | 'COMPLAINANT';
  senderName: string;
  message: string;
  timestamp: string;
  attachments?: string[];
}

export interface ComplaintInternalNote {
  id: string;
  adminName: string;
  note: string;
  timestamp: string;
}

export interface Complaint {
  id: string;
  ticketNumber: string;
  orderId?: string;
  orderNumber?: string;
  complainantType: 'CUSTOMER' | 'CAPTAIN' | 'RESTAURANT';
  complainantId: string;
  complainantName: string;
  complainantPhone: string;
  againstParty?: string;
  category:
    | 'ORDER_DELAY'
    | 'MISSING_ITEMS'
    | 'DAMAGED_ITEMS'
    | 'CAPTAIN_BEHAVIOR'
    | 'RESTAURANT_BEHAVIOR'
    | 'PAYMENT_ISSUE'
    | 'OTHER';
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  assignedAdmin?: { id: string; name: string };
  attachments: string[];
  messages: ComplaintMessage[];
  internalNotes: ComplaintInternalNote[];
  resolution?: {
    summary: string;
    actionTaken: string;
    refundedAmount?: number;
    resolvedBy: string;
    resolvedAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Rating {
  id: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  ratedPartyType: 'CAPTAIN' | 'RESTAURANT' | 'APP';
  ratedPartyId: string;
  ratedPartyName: string;
  ratingScore: number;
  tags: string[];
  comment?: string;
  createdAt: string;
  isFlagged: boolean;
  adminResponse?: string;
}

export interface Wallet {
  id: string;
  ownerType: 'CUSTOMER' | 'CAPTAIN' | 'RESTAURANT';
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  balance: number;
  currency: string;
  heldBalance: number;
  totalCredited: number;
  totalDebited: number;
  lastUpdated: string;
}

export interface WalletTransaction {
  id: string;
  txNumber: string;
  walletId: string;
  ownerType: 'CUSTOMER' | 'CAPTAIN' | 'RESTAURANT';
  ownerName: string;
  type:
    | 'DELIVERY_EARNING'
    | 'COMMISSION_DEDUCTION'
    | 'ORDER_PAYMENT'
    | 'REFUND'
    | 'PAYOUT'
    | 'MANUAL_CREDIT'
    | 'MANUAL_DEBIT'
    | 'CASH_COLLECTION';
  amount: number;
  previousBalance: number;
  newBalance: number;
  referenceId?: string;
  referenceType?: 'ORDER' | 'SETTLEMENT' | 'MANUAL_ADMIN';
  description: string;
  status: 'COMPLETED' | 'PENDING' | 'FAILED' | 'REVERSED';
  processedBy?: string;
  createdAt: string;
}

export interface RestaurantSettlement {
  id: string;
  settlementNumber: string;
  restaurantId: string;
  restaurantName: string;
  periodStart: string;
  periodEnd: string;
  ordersCount: number;
  grossSales: number;
  commissionAmount: number;
  commissionRate: number;
  deliveryDeductions: number;
  packagingFees: number;
  netPayout: number;
  status: 'PENDING_APPROVAL' | 'PROCESSING' | 'PAID' | 'REJECTED';
  bankDetails: {
    bankName: string;
    iban: string;
    accountHolder: string;
  };
  transferReference?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface SystemNotification {
  id: string;
  title: string;
  body: string;
  targetGroup: 'ALL_CAPTAINS' | 'ALL_CUSTOMERS' | 'ALL_RESTAURANTS' | 'SPECIFIC_USER' | 'ADMINS';
  recipientName?: string;
  recipientId?: string;
  type: 'SYSTEM_ALERT' | 'PROMOTION' | 'COMPLIANCE' | 'SECURITY' | 'ORDER_UPDATE';
  isRead: boolean;
  sentAt: string;
  sentBy: string;
}

export interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  adminRole: string;
  action: string;
  resource:
    | 'ORDER'
    | 'CAPTAIN'
    | 'RESTAURANT'
    | 'CUSTOMER'
    | 'SETTLEMENT'
    | 'WALLET'
    | 'SYSTEM_CONFIG'
    | 'COMPLAINT'
    | 'ADMIN_USER';
  resourceId: string;
  resourceName: string;
  previousValue?: string;
  newValue?: string;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
}

export type AdminRole =
  | 'SUPER_ADMIN'
  | 'OPERATIONS_MANAGER'
  | 'FINANCE_MANAGER'
  | 'SUPPORT_AGENT'
  | 'DISPATCHER';

export interface FinancialSummary {
  grossMerchandiseValue: number;
  totalDeliveryFees: number;
  totalRestaurantCommissions: number;
  platformNetRevenue: number;
  totalCaptainEarnings: number;
  pendingRestaurantSettlements: number;
  settledAmount: number;
}

export type AuditLogEntry = AuditLog;

export interface WalletAccount {
  id: string;
  accountNumber: string;
  ownerType: 'CUSTOMER' | 'CAPTAIN' | 'RESTAURANT';
  ownerName: string;
  phone: string;
  balance: number;
  lastActivity: string;
}

export interface RestaurantSettlementBatch {
  id: string;
  batchNumber: string;
  restaurantId: string;
  restaurantNameAr: string;
  period: string;
  ordersCount: number;
  grossSalesAmount: number;
  commissionDeducted: number;
  netPayoutAmount: number;
  bankDetails: {
    bankName: string;
    iban: string;
    accountHolder: string;
  };
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
  bankReferenceNumber?: string;
  approvedAt?: string;
  paidAt?: string;
}

export interface SystemOperationalZone {
  id: string;
  nameAr: string;
  nameEn: string;
  isActive: boolean;
}

export interface SystemConfiguration {
  deliveryFeePerKm: number; // e.g. 7 EGP/km
  baseFare: number; // e.g. 15 EGP
  minimumOrderAmount: number;
  minDeliveryFare: number; // e.g. 20 EGP
  maxDeliveryRadiusKm: number; // e.g. 25 km
  orderCancellationTimeoutMinutes: number; // e.g. 5 min
  captainCommissionRatePercent: number; // e.g. 80% to captain
  restaurantDefaultCommissionPercent: number; // e.g. 15%
  surgeMultiplier: number; // e.g. 1.0x
  maintenanceMode: boolean;
  isMaintenanceMode: boolean;
  autoAssignCaptains: boolean;
  operationalZones: SystemOperationalZone[];
  currency: string;
  operatingCities: string[];
  lastUpdatedBy: string;
  lastUpdatedAt: string;
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string;
  role: 'ADMIN' | 'SUPER_ADMIN' | 'OPERATIONS_MANAGER' | 'FINANCE_MANAGER' | 'SUPPORT_AGENT' | 'DISPATCHER';
  permissions: string[];
  isActive: boolean;
  lastLoginAt: string;
  createdAt: string;
}

export type UserRole = 'CUSTOMER' | 'CAPTAIN' | 'RESTAURANT' | 'ADMIN';
export type UserAccountStatus = 'ACTIVE' | 'DISABLED' | 'SUSPENDED' | 'PENDING';

export interface UserAccount {
  id: string;
  uid: string;
  email: string;
  phone: string;
  fullName: string;
  role: UserRole;
  status: UserAccountStatus;
  avatarUrl?: string;
  city?: string;
  zone?: string;
  authProvider?: 'EMAIL_PASSWORD' | 'GOOGLE' | 'PHONE';
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  notes?: string;
  // Specific entity references
  captainProfile?: {
    captainCode: string;
    vehicleType: string;
    vehiclePlate: string;
    kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
    shiftMode: 'FREE' | 'SHIFT';
    isOnline: boolean;
    enabledForOrders: boolean;
  };
  restaurantProfile?: {
    code: string;
    nameAr: string;
    nameEn: string;
    cuisineType: string;
    address: string;
    isOpen: boolean;
  };
  customerProfile?: {
    customerCode: string;
    totalOrdersCount: number;
    walletBalance: number;
  };
}

export interface CreateUserPayload {
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  password?: string;
  city?: string;
  zone?: string;
  // Extra fields for Captain
  vehicleType?: 'MOTORCYCLE' | 'SCOOTER' | 'CAR' | 'BICYCLE';
  vehiclePlate?: string;
  vehicleModel?: string;
  nationalId?: string;
  // Extra fields for Restaurant
  restaurantNameAr?: string;
  restaurantNameEn?: string;
  cuisineType?: string;
  address?: string;
  commissionRate?: number;
  // Admin fields
  adminRole?: 'SUPER_ADMIN' | 'OPERATIONS_MANAGER' | 'FINANCE_MANAGER' | 'SUPPORT_AGENT' | 'DISPATCHER';
}

export interface RoleRequest {
  id: string;
  requesterUid: string;
  requestedRole: 'RESTAURANT' | 'CAPTAIN' | 'CUSTOMER';
  email: string;
  fullName: string;
  phone?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export type NavigationPage =
  | 'overview'
  | 'users'
  | 'orders'
  | 'restaurants'
  | 'captains'
  | 'customers'
  | 'approvals'
  | 'complaints'
  | 'ratings'
  | 'finance'
  | 'wallets'
  | 'settlements'
  | 'notifications'
  | 'audit'
  | 'config'
  | 'admins';
