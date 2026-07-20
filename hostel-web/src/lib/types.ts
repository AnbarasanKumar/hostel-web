export type Role = "SUPER_ADMIN" | "ADMIN" | "WARDEN" | "TENANT";
export type HostelType = "AC" | "NON_AC";
export type TenantStatus = "Active" | "Checked_Out" | "Absconded"; 
export type EBStatus = "Pending" | "Billed" | "Paid";
export type PaymentStatus = "PENDING" | "PAID" | "PARTIAL";
export type PaymentMode = "CASH" | "UPI";
export type IdProofType = "AADHAR" | "PAN" | "VOTER_ID" | "DRIVING_LICENSE" | "PASSPORT";
export type ComplaintStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";
export type PaymentTxnStatus = "PENDING_VERIFICATION" | "APPROVED" | "REJECTED";


export interface PaymentTransaction {
  id: number;
  rentId: number;
  rentMonth: number;
  rentYear: number;
  tenantId: number;
  tenantName: string;
  tenantPhone?: string;
  roomNumber?: string;
  branchName?: string;
  amount: number;
  paymentMode: PaymentMode;
  transactionId?: string;
  proofDocument?: string;
  status: PaymentTxnStatus;
  submittedByRole: string;
  submittedByName: string;
  submittedAt: string;
  verifiedByName?: string;
  verifiedAt?: string;
  remarks?: string;
}


// ── FRAUD DETECTION TYPES ─────────────────────────────────────────────
export interface FraudRecord {
  tenantId: number;
  branchName: string;
  matchedOn: "phone" | "idProofNumber" | "phone & idProofNumber";
  branchContact?: string;
  status: TenantStatus;
  pendingAmount: number;
  checkInDate: string;
  checkOutDate: string | null;
  reason: string | null;
}

export interface FraudCheckResponse {
  fraud: boolean;
  records: FraudRecord[];
}
// ─────────────────────────────────────────────────────────────────────

export interface User {
  id: number;
  email: string;
  role: Role;
  branch: Branch;
  branchId?: number | null;
  unitName?: string;
  name?: string;
  phone?: string;
  password?: string;
  // ─── Hierarchical RBAC: permissions currently granted to this user ──
  // SUPER_ADMIN => full catalog (backend populates every value).
  permissions?: string[];
  // ─────────────────────────────────────────────────────────────────
}

// ── Payload for registerUser() / updateUser() in lib/store.ts ─────────
// Kept separate from AdminRequest, which is the SUPER_ADMIN -> ADMIN-only
// creation payload (email/password/active only, no role/branch).
export interface RegisterUserRequest {
  name: string;
  phone: string;
  email: string;
  password?: string;
  role: "ADMIN" | "WARDEN" | "TENANT";
  branchId: number | null;
  // Optional initial grant — must be a subset of what the creator holds;
  // validated server-side. Omit to create with no permissions.
  permissions?: PermissionName[];
}
// ─────────────────────────────────────────────────────────────────────

export interface Admin {
  id: number;
  email: string;
  active: boolean;
  role: Role;
  name?: string;
  phone?: string;
  // ─── Assigned hostel (SUPER_ADMIN → ADMIN scoping) ──────────
  hostelId?: number | null;
  hostelName?: string | null;
  // ─── Hierarchical RBAC: permissions granted by SUPER_ADMIN ──
  permissions?: string[];
}

// ── Hierarchical RBAC (permission catalog / assignment) ────────────────
export type PermissionName =
  | "MANAGE_HOSTELS" | "MANAGE_BRANCHES" | "MANAGE_ROOMS" | "MANAGE_FLAT"
  | "MANAGE_WARDENS" | "MANAGE_TENANTS"
  | "MANAGE_PAYMENTS" | "VIEW_PAYMENTS" | "MANAGE_RENTS"
  | "MANAGE_ANNOUNCEMENTS" | "MANAGE_FOOD_TIMETABLE" | "MANAGE_RULES_REGULATIONS" | "MANAGE_EB_READINGS" | "MANAGE_COMPLAINTS"
  | "VIEW_DASHBOARD" | "VIEW_REPORTS";

/** One row of the permission matrix — `granted` is contextual to the endpoint that returned it. */
export interface PermissionCatalogItem {
  name: PermissionName;
  label: string;
  module: string;
  granted: boolean;
}

export interface UserPermissionsResponse {
  userId: number;
  email: string;
  name?: string;
  role: Role;
  catalog: PermissionCatalogItem[];
}
// ─────────────────────────────────────────────────────────────────────

export interface AdminRequest {
  name?: string;
  phone?: string;
  email: string;
  password: string;
  active?: boolean;
  hostelId?: number | null;
  permissions?: PermissionName[];
}

export interface AdminPageResponse {
  content: Admin[];
  totalElements: number;
  totalPages: number;
}

export interface FoodTimetable {
  id: number;
  dayName: string;
  breakfast: string;
  lunch: string;
  dinner: string;
  branchId?: number;
}

export interface FoodTimetableRequest {
  dayName: string;
  breakfast: string;
  lunch: string;
  dinner: string;
  branchId?: number;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  createdBy: string;
  createdAt: string;
  branchId?: number | null;
  branchName?: string | null; 
}

export interface AnnouncementRequest {
  title: string;
  content: string;
  createdBy: string;
  branchId?: number | null; 
}

export interface RuleRegulation {
  id: number;
  title: string;
  description: string;
  category?: string | null;
  published: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt?: string | null;
  branchId?: number | null;
  branchName?: string | null;
}

export interface RuleRegulationRequest {
  title: string;
  description: string;
  category?: string | null;
  published?: boolean;
  createdBy: string;
  branchId?: number | null;
}

export interface WhatsAppShare {
  tenantName: string;
  phone: string;
  whatsappUrl: string;
}

export interface Complaint {
  id: number;
  subject: string;
  description: string;
  status: ComplaintStatus;
  createdAt: string;
  tenantId: number;
  tenantName?: string;
  roomNumber?: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  role: Role;
  message?: string;
  branchId?: number;
  email?: string;
  name?: string;
  phone?: string;
  unitName?: string;
  userId?: number;
  hostelId?: number | null;
  hostelName?: string | null;
  /** ADMIN-only: true when this hostel's subscription end date has passed. */
  subscriptionExpired?: boolean | null;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  role: string;
  branchId?: number;
}

export type HostelStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export interface Hostel {
  id: number;
  name: string;
  address: string;
  city?: string;
  phone?: string;
  email?: string;
  status?: HostelStatus;
  branchCount?: number;
  tenantCount?: number;
  planId?: number | null;    // NEW — backend's HostelResponse already returns this
  planName?: string | null;  // NEW
}

export interface HostelRequest {
  name: string;
  address: string;
  city?: string;
  phone?: string;
  email?: string;
}

// ── Merged Hostel + Admin (single /super-admin/hostels screen) ─────────
export interface HostelAdmin {
  id: number;
  name: string;
  address: string;
  city?: string;
  phone?: string;
  email?: string;
  status?: HostelStatus;
  branchCount?: number;
  planId?: number | null;
  planName?: string | null;
  totalRooms?: number;
  totalBeds?: number;
  occupiedBeds?: number;
  /** Bed capacity entered on the Add/Edit form — distinct from totalBeds
   *  above, which is the count of beds actually created under rooms. */
  capacityBeds?: number;
  /** Subscription duration in months — 1, 3, or 12. */
  durationMonths?: number;
  /** URL of the uploaded hostel document (registration certificate, agreement, etc.), if any. */
  documentUrl?: string | null;
  /**
   * Price per bed (INR), set directly on the Add/Edit Hostel + Admin form —
   * independent of planId/planName above. "Total Price" on this screen is
   * computed client-side as capacityBeds * bedPrice.
   */
  bedPrice?: number | null;
  // ── Assigned admin (null/undefined if none assigned yet) ──
  adminId?: number | null;
  adminName?: string | null;
  adminPhone?: string | null;
  adminEmail?: string | null;
  adminActive?: boolean;
  permissions?: string[];
}

export interface HostelAdminRequest {
  name: string;
  address: string;
  city: string;
  /** Total bed capacity being set up for this hostel. */
  totalBeds: number;
  /** Subscription duration in months — 1 (1 Month), 3 (3 Months), 12 (1 Year). */
  durationMonths: number;
  /**
   * Price per bed (INR), set directly on this form — decoupled from the
   * Plans/Subscriptions module. Optional: omit/0 to leave no price set.
   * Total Price shown on the Hostels screen = totalBeds * bedPrice.
   */
  bedPrice?: number;
  /** Supporting document (registration certificate, agreement, etc.). Only present
   *  when submitting as FormData — plain JSON submissions omit this field. */
  document?: File;
  adminName: string;
  adminPhone: string;
  adminEmail: string;
  /** Required on create; leave blank on update to keep the current password. */
  adminPassword?: string;
}

export interface HostelAdminPageResponse {
  content: HostelAdmin[];
  totalElements: number;
  totalPages: number;
}

export interface SuperAdminDashboard {
  totalHostels: number;
  activeHostels: number;
  inactiveHostels: number;
  suspendedHostels: number;
  totalAdmins: number;
  activeAdmins: number;
  totalTenants: number;
  totalBranches: number;
  hostelsOverview: {
    id: number;
    name: string;
    city?: string;
    tenantCount: number;
    branchCount: number;
    status: HostelStatus;
  }[];
}

export interface Branch {
  id: number;
  unitName: string;
  location: string;
  phone?:   string;
  hostelId?:   number;
  hostelName?: string;
  /** This branch's OPTIONAL split of the parent hostel's total capacityBeds.
   *  Undefined/null = no individual cap set for this branch — it's still
   *  bound by the hostel-wide cap, just not an individual per-branch one. */
  capacityBeds?: number | null;
  /** Live counts from the backend — rooms/beds that already exist under this branch. */
  roomCount?: number;
  bedCount?: number;
  /** Of bedCount beds, how many are currently occupied. */
  occupiedBedCount?: number;
}

export interface BranchRequest {
  unitName: string;
  location: string;
  phone?:   string;
  hostelId: number;
  /** Optional bed-capacity allocation for this branch, out of the hostel's
   *  total. Omit/null to leave this branch without an individual cap. */
  capacityBeds?: number | null;
}

export interface Room {
  id: number;
  roomNumber: string;
  hostelType: HostelType;
  totalBeds: number;
  rentPerBed: number;
  unitId: number;
  unitName?: string;
  flatId?: number | null;
  flatName?: string | null;
  beds?: Bed[];
  occupiedBeds?: number;
  availableBeds?: number;
}

export interface Bed {
  id: number;
  isOccupied: boolean;
  bedNumber: number;
  roomId: number;
}

export interface Flat {
  id: number;
  flatNumber: string;
  branchId: number;
  branchName?: string;
}

export interface FlatRequest {
  flatNumber: string;
  branchId: number;
}

export interface Tenant {
  id: number;
  name: string;
  phone: string;
  email: string;
  idProofType: IdProofType;
  idProofNumber: string;
  idProofDocument?: string | null;
  tenantPhoto?: string | null; 
  roomId: number;
  bedId: number;
  advance: number;
  monthlyRent: number;
  joinReading: number;
  checkoutReading: number | null;
  acJoinReading: number | null;
  acCheckoutReading: number | null;
  checkInDate: string;
  checkOutDate: string | null;
  status: TenantStatus;
  fraudCheck?: FraudCheckResponse | null;
  // ─── NEW: hostel/branch context, populated by the backend so tenants
  // can be grouped by hostel (Super Admin dashboard / Hostels page) ──
  hostelId?: number | null;
  hostelName?: string | null;
  branchId?: number | null;
  branchName?: string | null;
}

export interface TenantRequest {
  name: string;
  phone: string;
  email?: string;
  idProofType: IdProofType;
  idProofNumber: string;
  idProofDocument?: File | null;
  tenantPhoto?: string | null; 
  roomId: number;
  bedId: number;
  joinReading: number;
  acJoinReading: number | null;
  advance: number;
  monthlyRent: number;
  checkInDate: string;
}

export interface EBReading {
  id?: number;
  flatId?: number;
  roomId?: number;
  branchId?: number | null;
  branchName?: string | null;
  month: number;
  year: number;
  previousReading: number;
  currentReading: number;
  acPreviousReading?: number;
  acCurrentReading?: number;
  unitsConsumed?: number;
  acUnits?: number;
  ebRate?: number;
  ebAmount?: number;
  isCheckout?: boolean;
  status?: EBStatus;
}

export interface TenantEBBill {
  tenantId: number;
  tenantName: string;
  roomId: number;
  roomNumber: string;
  flatId?: number;
  flatNumber?: string;
  previousReading: number;
  currentReading: number;
  acPreviousReading: number;
  acCurrentReading: number;
  unitsConsumed: number;
  amount: number;
}

export interface Rent {
  id: number;
  tenantId: number;
  tenantName?: string;
  roomId: number;
  rentMonth: number;
  rentYear: number;
  rentAmount: number;
  ebAmount: number;
  paidAmount?: number;
  pendingAmount?: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  paymentMode: PaymentMode | null;
  paymentDate: string | null;
}

export interface RoomReport {
  roomNumber: string;
  hostelType: HostelType;
  previousReading: number;
  currentReading: number;
  unitsConsumed: number;
  totalEBAmount: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
}

export interface MemberReport {
  tenantName: string;
  roomNumber: string;
  individualEBAmount: number;
  month: number;
  year: number;
}

export interface CheckoutSummary {
  tenant: Tenant;
  roomNumber: string;
  pendingRents: Rent[];
  totalRentDue: number;
  totalEBDue: number;
  advancePaid: number;
  netPayable: number;
}

export const DEFAULT_EB_RATE = 13;

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const ID_PROOF_TYPES: IdProofType[] = [
  "AADHAR", "PAN", "VOTER_ID", "DRIVING_LICENSE", "PASSPORT"
];

export const PAYMENT_MODES: PaymentMode[] = ["CASH", "UPI"];

// ── Responsible contact (for "no permissions assigned" screen) ────────
export interface ResponsibleContact {
  name: string;
  phone: string | null;
  role: "SUPER_ADMIN" | "ADMIN" | "WARDEN";
}
// ─────────────────────────────────────────────────────────────────────

// ── Notification / Messaging module ────────────────────────────────────
export type NotificationType =
  | "CHECK_IN"
  | "CHECK_OUT"
  | "EB_READING"
  | "ANNOUNCEMENT"
  | "RULE_REGULATION"
  | "COMPLAINT"
  | "FOOD_TIMETABLE"
  | "PAYMENT_REMINDER"
  | "PAYMENT_DUE"
  | "PAYMENT_SUBMITTED"
  | "PAYMENT_CONFIRMATION"
  | "PAYMENT_REJECTED";

export interface AppNotification {
  id: number;
  branchId?: number | null;
  branchName?: string | null;
  recipientRole: Role;
  recipientId?: number | null;
  type: NotificationType;
  typeLabel: string;
  title: string;
  message: string;
  referenceId?: number | null;
  isRead: boolean;
  createdBy?: string | null;
  createdAt: string;
}

export interface NotificationRequest {
  title: string;
  message: string;
  recipientRoles?: Role[];
  branchIds?: number[];
}
// ─────────────────────────────────────────────────────────────────────

export interface Plan {
  id: number;
  name: string;
  price: number;
  billingPeriod: string;
  durationLabel: string;
  description?: string;
  hostelLimit: number;        // mandatory now
  branchLimit: number | null; // null = unlimited branches/hostel
  bedLimit: number | null;    // NEW — the only optional/unlimited limit
  features: string[];
  status: "Active" | "Inactive";
  colorHex?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlanRequest {
  name: string;
  price: number;
  billingPeriod: string;
  /** Optional — auto-derived from billingPeriod server-side if omitted. */
  durationLabel?: string;
  description?: string;
  /** Optional — fixed at 1 server-side (Admin<->Hostel is always 1:1). */
  hostelLimit?: number;
  /** Optional — null/omitted = unlimited branches per hostel. */
  branchLimit?: number | null;
  /** null = unlimited beds per hostel on this plan. */
  bedLimit: number | null;
  features?: string[];
  /** Optional on create (defaults "Active"); use the table's toggle to change it later. */
  status?: "Active" | "Inactive";
  colorHex?: string;
}

export interface PlanPageResponse {
  content: Plan[];
  totalElements: number;
  totalPages: number;
}

/* ── Subscriptions (Hostel/Admin <-> Plan, with billing history) ────────── */

export type SubscriptionDisplayStatus = "Active" | "Expiring Soon" | "Expired" | "Cancelled";
export type SubscriptionPaymentStatus = "Paid" | "Pending" | "Partial";

export interface Subscription {
  id: number;
  hostelId: number;
  hostelName: string;
  hostelCity?: string;
  adminId?: number | null;
  adminName?: string | null;
  adminEmail?: string | null;
  planId: number;
  planName: string;
  colorHex?: string;
  startDate: string;
  endDate: string;
  status: SubscriptionDisplayStatus;
  paymentStatus: SubscriptionPaymentStatus;
  amount: number;
  billingPeriod: string;
  nextRenewalDate: string;
  daysToRenewal: number;
}

export interface SubscriptionRequest {
  hostelId?: number;
  planId: number;
  paymentStatus?: SubscriptionPaymentStatus;
  transactionId?: string;
}

export interface SubscriptionSummary {
  totalSubscriptions: number;
  activeSubscriptions: number;
  expiringSoon: number;
  expired: number;
  totalRevenueThisMonth: number;
}

export interface SubscriptionPayment {
  id: number;
  planName: string;
  amount: number;
  periodStart: string;
  periodEnd: string;
  type: "NEW" | "RENEWAL" | "PLAN_CHANGE";
  paymentStatus: SubscriptionPaymentStatus;
  transactionId?: string;
  paidAt: string;
  recordedBy?: string;
}

export interface SubscriptionPageResponse {
  content: Subscription[];
  totalElements: number;
  totalPages: number;
}