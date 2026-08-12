export type Role = "NURSE" | "FAMILY" | "OWNER";
export type VisitStatus = "SCHEDULED" | "COMPLETED" | "MISSED" | "RESCHEDULED";
export type InvoiceStatus = "PENDING" | "PAID" | "OVERDUE";

// The two service tiers Santeplis sells. Gold is home-visit care with pay-per-use supplies.
// Platinum adds a hospital-partnership fast track and a 24/7 emergency line, all supplies included.
export type ServicePlanTier = "GOLD" | "PLATINUM";

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: Role;
  name: string;
  locale: string;
  phone?: string;
  createdAt: string;
}

export interface Patient {
  id: string;
  fullName: string;
  dob: string;
  address: string;
  town: string;
  conditions: string; // comma separated
  carePlan: {
    trackBP: boolean;
    trackGlucose: boolean;
    trackWound: boolean;
    trackWeight: boolean;
    bpSystolicMax: number;
    bpDiastolicMax: number;
    glucoseMax: number;
    glucoseMin: number;
  };
  emergencyContact: string;
  emergencyPhone: string;
  photoUrl?: string;
  // Numéro de Carte d'Identification Nationale (CIN/CINU, issued by Haiti's ONI) — an administrative
  // record kept for identity verification purposes; not shown on the family portal or public reports.
  cin?: string;
  monthlyFee: number;
  currency: string;
  createdAt: string;
  active: boolean;
  nurseId: string;
  // Who (which Santeplis advisor) assigned the current caregiver, and when — surfaced to the
  // paying family member abroad so the assignment itself is auditable, not just the caregiver's bio.
  assignedByAdvisorId?: string;
  assignedAt?: string;
  // Which service tier this patient is enrolled in — drives the monthly fee and whether the
  // hospital-partnership / 24-7 emergency features are available (see lib/servicePlans.ts).
  servicePlan: ServicePlanTier;
  planAssignedByAdvisorId?: string;
  planAssignedAt?: string;
}

// A caregiver's verifiable professional identity — shown to the family member abroad so they can
// confirm exactly who is providing care, not just take the agency's word for it.
export interface CaregiverProfile {
  id: string;
  userId: string; // links to a User with role NURSE
  photoUrl: string;
  credentialTitle: string; // e.g. "Infirmière Diplômée d'État (IDE)"
  licenseNumber: string; // Ministère de la Santé Publique et de la Population nursing license/registration number
  // Numéro de Carte d'Identification Nationale (CIN/CINU, issued by Haiti's ONI) — identity
  // verification on file with the advisor; not shown on the family portal, unlike the credentials below.
  cin?: string;
  school: string;
  graduationYear: number;
  yearsExperience: number;
  languages: string[];
  bio: string;
  diplomaUrl: string; // scanned diploma/certificate on file
  verifiedByUserId: string; // Santeplis advisor (OWNER) who verified the credentials
  verifiedAt: string;
}

export type TimeOffType = "VACATION" | "SICK" | "OTHER";

// Tracked per caregiver so an advisor can see availability and factor time off into a fair
// performance read (e.g. fewer visits in a period because of an approved vacation, not neglect).
export interface CaregiverTimeOff {
  id: string;
  userId: string; // the nurse
  type: TimeOffType;
  startDate: string;
  endDate: string;
  note?: string;
  createdAt: string;
}

export type InventoryCategory =
  | "DIAGNOSTIC"
  | "PPE"
  | "HYGIENE_ANTISEPSIS"
  | "WOUND_CARE"
  | "SOLUTIONS"
  | "INJECTION"
  | "MEDICATION_MGMT"
  | "SAFETY_WASTE";

// The stock-room catalog. `durable` equipment (a stethoscope, a BP monitor) lives in a caregiver's
// bag and is tracked for accountability but never billed per use; consumables (gloves, gauze) are
// decremented from the caregiver's bag and billed to the patient's family when used.
export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  unit: string;
  unitCost: number;
  durable: boolean;
  reorderThreshold: number;
  centralStockQty: number;
  createdAt: string;
}

// What's currently in a given caregiver's bag, distributed there by the advisor from central stock.
export interface CaregiverStockItem {
  id: string;
  nurseId: string;
  itemId: string;
  quantity: number;
}

export type StockTransactionType =
  | "RESTOCK_CENTRAL"
  | "DISTRIBUTE_TO_CAREGIVER"
  | "RETURN_TO_CENTRAL"
  | "USE_ON_PATIENT"
  | "ADJUSTMENT";

// Full movement history for every unit of stock — restocked centrally, handed to a caregiver's bag,
// returned, or consumed on a patient — so the advisor can audit where anything went.
export interface StockTransaction {
  id: string;
  itemId: string;
  type: StockTransactionType;
  quantity: number;
  nurseId?: string;
  patientId?: string;
  visitId?: string;
  note?: string;
  performedByUserId: string;
  createdAt: string;
}

// A consumable used on a patient because they didn't have their own supply — billed to the family
// paying for the patient's care, per Santeplis policy.
export interface SupplyUsage {
  id: string;
  visitId: string;
  patientId: string;
  nurseId: string;
  itemId: string;
  quantity: number;
  unitCost: number; // snapshot of the catalog price at the time of use
  totalCost: number;
  billed: boolean;
  invoiceId?: string;
  createdAt: string;
}

export interface FamilyLink {
  id: string;
  userId: string;
  patientId: string;
  relationship: string;
  canPay: boolean;
  country: string;
}

export interface Visit {
  id: string;
  patientId: string;
  nurseId: string;
  scheduledAt: string;
  status: VisitStatus;
  checkInAt?: string;
  checkOutAt?: string;
  createdAt: string;
}

export interface MedicationGiven {
  name: string;
  dosage: string;
  given: boolean;
}

export interface VisitNote {
  id: string;
  visitId: string;
  // Vitals
  bpSystolic?: number;
  bpDiastolic?: number;
  glucose?: number;
  temperature?: number;
  weight?: number;
  pulse?: number;
  respiratoryRate?: number;
  spo2?: number;
  woundAssessment?: string;
  // Medication checklist
  medicationsGiven: MedicationGiven[];
  medReviewed: boolean;
  medSideEffects: boolean;
  medSupplySufficient: boolean;
  // Follow-up / preventive checklist (adapted for a low-resource home-visit setting in Haiti)
  followUpFallRisk: boolean;
  followUpNutritionHydration: boolean;
  followUpHygieneWaterSafety: boolean;
  followUpTBScreen: boolean;
  followUpHomeSafety: boolean;
  followUpCaregiverEducation: boolean;
  followUpNextVisitConfirmed: boolean;
  referralNeeded: boolean;
  referralDetail?: string;
  // Assessment
  painScale?: number;
  mobilityNotes?: string;
  moodNotes?: string;
  narrative?: string;
  abnormalFlag: boolean;
  abnormalDetail?: string;
  // Record-keeping: exact moment the checklist was completed and signed off, for administrator oversight.
  recordedAt: string;
  createdAt: string;
}

export interface Photo {
  id: string;
  visitId?: string;
  patientId: string;
  url: string;
  caption?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  patientId: string;
  periodStart: string;
  periodEnd: string;
  narrative: string;
  token: string;
  tokenExpiresAt: string;
  sentAt?: string; // set once the report has been emailed
  whatsappSentAt?: string; // set once the report has also been sent via WhatsApp
  createdAt: string;
}

export interface InvoiceLineItem {
  label: string;
  amount: number;
}

export interface Invoice {
  id: string;
  patientId: string;
  periodLabel: string;
  baseFee: number;
  supplyItems: InvoiceLineItem[];
  total: number;
  currency: string;
  status: InvoiceStatus;
  dueDate: string;
  paidAt?: string;
  // Which family member paid, and with which of their own saved payment methods — different
  // invoices for the same patient can legitimately be settled by different family members over time.
  paidByUserId?: string;
  paidByPaymentMethodId?: string;
  createdAt: string;
}

export type PaymentMethodType = "CARD" | "PAYPAL";
export type PaymentMethodAddedVia = "ONLINE_SELF_SERVICE" | "ADVISOR_PHONE";
export type PaymentMethodStatus = "ACTIVE" | "REMOVED";

// A saved payment method funding one patient's billing account. Only ever the last 4 digits of a
// card (or a masked PayPal email) are stored — the same "we never touch the full number" model a
// real processor's tokenization gives you — so there is nothing sensitive here to leak even if
// someone who shouldn't see it did. `ownerUserId` is the family member it belongs to; a second
// family member paying for the same patient gets their own separate PaymentMethod record, and each
// only ever sees their own (see assertPaymentMethodAccess in lib/billingActions.ts).
export interface PaymentMethod {
  id: string;
  patientId: string;
  ownerUserId: string;
  type: PaymentMethodType;
  brand?: string; // e.g. "Visa", "Mastercard" — CARD only
  last4?: string; // CARD only
  expMonth?: number;
  expYear?: number;
  cardholderName?: string;
  paypalEmailMasked?: string; // e.g. "n***@example.fr" — PAYPAL only
  addedVia: PaymentMethodAddedVia;
  addedByUserId: string; // the family member themself, or the advisor who entered it over the phone
  status: PaymentMethodStatus;
  createdAt: string;
}

export type BillingAccountStatus = "ACTIVE" | "CLOSED";

// Exactly one per patient — the shared billing relationship that one or more family members' saved
// payment methods fund, kept open ("billable") until the advisor closes it when care ends.
export interface BillingAccount {
  id: string;
  patientId: string;
  status: BillingAccountStatus;
  createdAt: string;
  closedAt?: string;
}

export type AdmissionRequestStatus = "REQUESTED" | "HOSPITAL_NOTIFIED" | "ADMITTED" | "CANCELLED";

// Platinum-only: the caregiver, during or right after a visit, asks the partner hospital to admit
// the patient as soon as possible. This is logged as its own record — separate from a message or an
// audit line — so the advisor and family can see exactly when it was requested, by whom, for what
// reason, and what happened next.
export interface HospitalAdmissionRequest {
  id: string;
  patientId: string;
  requestedByUserId: string;
  visitId?: string;
  hospitalName: string;
  reason: string;
  status: AdmissionRequestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  patientId: string;
  senderId: string;
  senderName: string;
  senderRole: Role;
  body: string;
  createdAt: string;
}

export interface MedicationSchedule {
  id: string;
  patientId: string;
  name: string;
  dosage: string;
  frequency: string;
  refillDate?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string;
}

export interface EmailLogEntry {
  id: string;
  toEmail: string;
  toName: string;
  patientId: string;
  reportId: string;
  subject: string;
  body: string;
  sentAt: string;
}

export interface WhatsAppLogEntry {
  id: string;
  toPhone: string;
  toName: string;
  patientId: string;
  reportId: string;
  message: string;
  sentAt: string;
}

export type PlanInterest = "GOLD" | "PLATINUM" | "UNSURE";

// A visitor's reaction to the mockup — submitted anonymously or with a name, from the public
// /feedback page. No account needed; this is meant for friends trying the demo, not patients.
export interface FeedbackEntry {
  id: string;
  name?: string;
  email?: string;
  planInterest: PlanInterest;
  rating: number; // 1-5
  comments: string;
  createdAt: string;
}

export interface DB {
  schemaVersion: number;
  users: User[];
  patients: Patient[];
  familyLinks: FamilyLink[];
  visits: Visit[];
  visitNotes: VisitNote[];
  photos: Photo[];
  reports: Report[];
  invoices: Invoice[];
  messages: Message[];
  medicationSchedules: MedicationSchedule[];
  auditLogs: AuditLog[];
  emailLog: EmailLogEntry[];
  whatsappLog: WhatsAppLogEntry[];
  caregiverProfiles: CaregiverProfile[];
  caregiverTimeOff: CaregiverTimeOff[];
  inventoryItems: InventoryItem[];
  caregiverStock: CaregiverStockItem[];
  stockTransactions: StockTransaction[];
  supplyUsages: SupplyUsage[];
  billingAccounts: BillingAccount[];
  paymentMethods: PaymentMethod[];
  hospitalAdmissionRequests: HospitalAdmissionRequest[];
  feedbackEntries: FeedbackEntry[];
}
