// Complete Hospital Information System (HIS) Domain DTOs
// Designed to align 1:1 with ASP.NET Core Web API JSON DTOs (camelCase)

export type UserRole =
  | "admin"
  | "reception"
  | "nurse"
  | "doctor"
  | "emergency"
  | "lab"
  | "radiology"
  | "pharmacy"
  | "cashier"
  | "hr";

export interface DemoUser {
  id: string;
  name: string;
  title: string;
  role: UserRole;
  departmentId?: string;
  doctorId?: string;
}

export interface HospitalSettings {
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  phone: string;
  hotline: string;
  address: string;
  email: string;
  licenseNumber: string;
  taxNumber: string;
  currency: string;
}

export type DepartmentType =
  | "clinic"
  | "emergency"
  | "inpatient"
  | "icu"
  | "or"
  | "diagnostic"
  | "pharmacy"
  | "admin";

export interface Department {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  type: DepartmentType;
  floor: string;
  roomRange: string;
  headDoctorName: string;
  defaultFee: number;
  isActive: boolean;
}

export interface StaffMember {
  id: string;
  employeeCode: string;
  name: string;
  role: UserRole;
  jobTitle: string;
  specialty?: string;
  departmentId: string;
  phone: string;
  email: string;
  shift: "صباحي (8ص - 4م)" | "مسائي (4م - 12ص)" | "ليلي (12ص - 8ص)";
  scheduleDays: string[];
  consultationFee: number;
  doctorSharePercent: number;
  monthlySalary: number;
  attendanceStatus: "present" | "on_leave" | "off_duty";
  isActive: boolean;
}

export interface InsuranceCompany {
  id: string;
  code: string;
  name: string;
  defaultCoveragePercent: number;
  contractEndDate: string;
  activePatientsCount: number;
  pendingClaimsAmount: number;
  status: "active" | "suspended";
}

export interface Patient {
  id: string;
  mrn: string; // Medical Record Number e.g. MRN-2026-0001
  fullName: string;
  fullNameEn?: string;
  nationalId: string;
  phone: string;
  gender: "male" | "female";
  age: number;
  dateOfBirth: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-" | "غير محدد";
  address: string;
  insuranceCompanyId?: string;
  insurancePolicyNumber?: string;
  insuranceCoveragePercent: number;
  allergies: string[];
  chronicConditions: string[];
  emergencyContactName: string;
  emergencyContactPhone: string;
  createdAt: string;
}

export type AppointmentStatus =
  | "booked"
  | "arrived"
  | "triaged"
  | "in_consultation"
  | "completed"
  | "cancelled";

export interface Appointment {
  id: string;
  queueNumber: string; // e.g. A-01
  patientId: string;
  departmentId: string;
  doctorId: string;
  date: string;
  timeSlot: string;
  visitType: "كشف جديد" | "استشارة" | "متابعة" | "إجراء طبي";
  status: AppointmentStatus;
  paymentStatus: "paid" | "unpaid" | "insurance";
  fee: number;
  notes?: string;
  createdAt: string;
}

export interface VitalsRecord {
  id: string;
  appointmentId?: string;
  patientId: string;
  recordedAt: string;
  recordedBy: string;
  bpSystolic: number;
  bpDiastolic: number;
  heartRate: number;
  temperature: number;
  spO2: number;
  respiratoryRate: number;
  weightKg: number;
  heightCm: number;
  bmi: number;
  bloodSugar?: number;
  painScore: number; // 0-10
  notes?: string;
}

export interface PrescriptionItem {
  id: string;
  drugId?: string;
  drugName: string;
  genericName: string;
  dosage: string;
  frequency: string;
  duration: string;
  route: string;
  instructions: string;
}

export type ToothCondition =
  | "healthy"
  | "caries"
  | "filled"
  | "crown"
  | "root_canal"
  | "missing"
  | "implant"
  | "extraction";

export interface DentalToothRecord {
  toothNumber: number; // FDI notation 11-48
  condition: ToothCondition;
  notes: string;
}

export interface MedicalEncounter {
  id: string;
  appointmentId?: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  date: string;
  chiefComplaint: string;
  historyOfPresentIllness: string;
  physicalExam: string;
  icd10Code: string;
  diagnosisEn: string;
  diagnosisAr: string;
  treatmentPlan: string;
  prescriptions: PrescriptionItem[];
  followUpDate?: string;
  disposition: "discharge" | "admit_ipd" | "admit_icu" | "schedule_or" | "er_observation";
  dentalRecords?: DentalToothRecord[];
}

export type EsiTriageLevel = 1 | 2 | 3 | 4 | 5;

export interface EmergencyCase {
  id: string;
  erNumber: string;
  patientId: string;
  arrivalTime: string;
  triageLevel: EsiTriageLevel;
  chiefComplaint: string;
  vitalsSummary: string;
  bedNumber: string;
  assignedDoctorId: string;
  status: "waiting" | "in_treatment" | "observation" | "admitted" | "discharged";
  interventions: string[];
  dispositionNotes?: string;
}

export type BedStatus = "available" | "occupied" | "cleaning" | "maintenance";
export type WardType = "general" | "private" | "vip" | "icu" | "nicu";

export interface Bed {
  id: string;
  wardName: string;
  wardType: WardType;
  floor: string;
  roomNumber: string;
  bedNumber: string;
  dailyRate: number;
  status: BedStatus;
  currentAdmissionId?: string;
}

export interface MarOrder {
  id: string;
  drugName: string;
  dose: string;
  scheduleTime: string;
  administered: boolean;
  administeredBy?: string;
  administeredAt?: string;
}

export interface ProgressNote {
  id: string;
  timestamp: string;
  authorName: string;
  authorRole: "طبيب" | "تمريض";
  note: string;
}

export interface IcuMetrics {
  ventilatorMode: string;
  fio2Percent: number;
  peep: number;
  gcsScore: number; // Glasgow Coma Scale 3-15
  intakeMl: number;
  outputMl: number;
  heartRate: number;
  mapPressure: number;
  spO2: number;
  alertLevel: "stable" | "watch" | "critical";
}

export type DietaryOrderType =
  | "وجبة عادية"
  | "غذاء سكري"
  | "قليل الملح (ضغط)"
  | "سوائل فقط"
  | "صائم قبل عملية (NPO)"
  | "تغذية أنبوبية";

export interface InpatientAdmission {
  id: string;
  admissionNumber: string;
  patientId: string;
  bedId: string;
  attendingDoctorId: string;
  departmentId: string;
  admissionDate: string;
  diagnosis: string;
  dietaryOrder?: DietaryOrderType;
  status: "admitted" | "discharged";
  dischargeDate?: string;
  dischargeSummary?: string;
  marOrders: MarOrder[];
  progressNotes: ProgressNote[];
  icuMetrics?: IcuMetrics;
}

export interface SurgeryCase {
  id: string;
  surgeryNumber: string;
  patientId: string;
  procedureName: string;
  orRoom: string;
  surgeonId: string;
  anesthesiologistName: string;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  priority: "elective" | "urgent" | "emergency";
  status: "scheduled" | "pre_op" | "in_progress" | "recovery" | "completed" | "cancelled";
  preOpChecklist: {
    consentSigned: boolean;
    fastingConfirmed: boolean;
    labsReviewed: boolean;
    siteMarked: boolean;
    anesthesiaCleared: boolean;
    bloodTyped: boolean;
  };
  postOpNotes?: string;
  estimatedFee: number;
}

export interface LabTestResultItem {
  id: string;
  testCode: string;
  testName: string;
  category: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: "pending" | "normal" | "high" | "low" | "critical";
  price: number;
}

export interface LabOrder {
  id: string;
  orderNumber: string;
  barcode: string;
  patientId: string;
  doctorId: string;
  source: "OPD" | "ER" | "IPD" | "ICU";
  createdAt: string;
  priority: "routine" | "urgent" | "stat";
  status: "ordered" | "sample_collected" | "in_progress" | "completed";
  tests: LabTestResultItem[];
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface RadiologyOrder {
  id: string;
  orderNumber: string;
  patientId: string;
  doctorId: string;
  source: "OPD" | "ER" | "IPD" | "ICU";
  modality: "X-Ray" | "CT" | "MRI" | "Ultrasound" | "Echo";
  bodyPart: string;
  studyName: string;
  createdAt: string;
  priority: "routine" | "urgent" | "stat";
  status: "ordered" | "scheduled" | "in_progress" | "reported";
  price: number;
  reportFindings?: string;
  reportImpression?: string;
  radiologistName?: string;
  reportedAt?: string;
}

export interface StockBatch {
  id: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  receivedDate: string;
  supplier?: string;
}

export interface PharmacyDrug {
  id: string;
  code: string;
  brandName: string;
  genericName: string;
  category: string;
  form: string;
  strength: string;
  stockQty: number;
  reorderLevel: number;
  unitPrice: number;
  expiryDate: string;
  batchNumber: string;
  supplier: string;
  batches?: StockBatch[];
}

export interface DispenseOrder {
  id: string;
  rxNumber: string;
  patientId: string;
  doctorId: string;
  createdAt: string;
  status: "pending" | "dispensed";
  items: PrescriptionItem[];
  totalAmount: number;
  dispensedBy?: string;
  dispensedAt?: string;
}

export interface InvoiceItem {
  id: string;
  serviceName: string;
  category:
    | "عيادات"
    | "معمل"
    | "أشعة"
    | "صيدلية"
    | "إقامة"
    | "عمليات"
    | "طوارئ"
    | "بنك دم"
    | "علاج طبيعي";
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  doctorId?: string;
  appointmentId?: string;
  departmentName: string;
  createdAt: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  insuranceCovered: number;
  patientDue: number;
  paidAmount: number;
  paymentMethod: "cash" | "card" | "transfer" | "insurance" | "mixed";
  status: "unpaid" | "partial" | "paid";
  cashierName: string;
}

export interface LabServiceItem {
  code: string;
  name: string;
  category: string;
  unit: string;
  referenceRange: string;
  price: number;
}

export interface RadiologyServiceItem {
  id: string;
  modality: "X-Ray" | "CT" | "MRI" | "Ultrasound" | "Echo";
  bodyPart: string;
  studyName: string;
  price: number;
}

export type BloodGroupCode = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
export type BloodComponentType = "PRBCs (كريات حمراء)" | "Whole Blood (دم كامل)" | "FFP (بلازما)" | "Platelets (صفائح)";

export interface BloodUnit {
  id: string;
  bagNumber: string;
  bloodGroup: BloodGroupCode;
  component: BloodComponentType;
  volumeMl: number;
  donorName: string;
  donorPhone: string;
  collectedDate: string;
  expiryDate: string;
  screeningStatus: "cleared" | "pending" | "quarantine";
  status: "available" | "reserved" | "issued" | "expired";
}

export interface BloodRequest {
  id: string;
  requestNumber: string;
  patientId: string;
  doctorId: string;
  departmentName: string;
  bloodGroup: BloodGroupCode;
  component: BloodComponentType;
  unitsRequested: number;
  priority: "routine" | "urgent" | "emergency";
  status: "requested" | "cross_matched" | "issued" | "cancelled";
  assignedBagNumber?: string;
  createdAt: string;
  notes?: string;
}

export interface MedicalSupplyItem {
  id: string;
  sku: string;
  nameAr: string;
  nameEn: string;
  category: "مستلزمات جراحية" | "مستهلكات تمريض" | "كيماويات معمل" | "تعقيم ووقاية" | "غازات طبية";
  unit: string;
  stockQty: number;
  reorderLevel: number;
  unitCost: number;
  supplier: string;
  warehouseLocation: string;
  batches?: StockBatch[];
}

export interface DepartmentRequisition {
  id: string;
  reqNumber: string;
  departmentName: string;
  requestedBy: string;
  supplyId: string;
  supplyName: string;
  quantity: number;
  status: "pending" | "approved" | "fulfilled" | "rejected";
  createdAt: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplier: string;
  supplyId: string;
  supplyName: string;
  quantity: number;
  totalCost: number;
  status: "draft" | "ordered" | "received";
  createdAt: string;
  expectedDate: string;
}

export interface MedicalEquipment {
  id: string;
  assetCode: string;
  name: string;
  manufacturer: string;
  serialNumber: string;
  departmentName: string;
  location: string;
  status: "operational" | "maintenance" | "faulty";
  lastPmDate: string;
  nextPmDate: string;
  warrantyUntil: string;
  notes?: string;
}

export interface CssdCycle {
  id: string;
  cycleNumber: string;
  autoclaveUnit: string;
  trayName: string;
  targetDepartment: string;
  temperatureC: number;
  durationMinutes: number;
  biologicalIndicator: "passed" | "pending" | "failed";
  status: "in_cycle" | "sterile_ready" | "dispatched";
  operatorName: string;
  timestamp: string;
}

export interface PhysioSessionLog {
  id: string;
  sessionNumber: number;
  date: string;
  therapistName: string;
  modalities: string;
  painBefore: number;
  painAfter: number;
  notes: string;
}

export interface PhysioPlan {
  id: string;
  planNumber: string;
  patientId: string;
  referringDoctorId: string;
  therapistName: string;
  diagnosis: string;
  totalSessions: number;
  completedSessions: number;
  sessionPrice: number;
  status: "active" | "completed" | "paused";
  nextSessionDate: string;
  sessions: PhysioSessionLog[];
}

export interface PatientAttachment {
  id: string;
  patientId: string;
  title: string;
  category: "بطاقة شخصية" | "كارنيه تأمين" | "تحليل خارجي" | "أشعة خارجية" | "تقرير طبي";
  fileName: string;
  fileSizeKb: number;
  dataUrl?: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface PettyCashExpense {
  id: string;
  title: string;
  category: "مستلزمات مكتبية" | "صيانة طارئة" | "ضيافة" | "نثريات تشغيل";
  amount: number;
  recordedBy: string;
  timestamp: string;
}

export interface CashierShiftClosure {
  id: string;
  shiftCode: string;
  closedAt: string;
  cashierName: string;
  cashCollected: number;
  cardCollected: number;
  transferCollected: number;
  pettyCashTotal: number;
  expectedCash: number;
  actualCountedCash: number;
  variance: number;
  notes?: string;
}

export type AuditSeverity = "info" | "warning" | "critical" | "security";
export type AuditCategory = "clinical" | "financial" | "inventory" | "security" | "operations";

export interface RolePermissions {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  print: boolean;
  export: boolean;
}

export interface RoleDefinition {
  id: string;
  code: string;
  nameAr: string;
  description: string;
  isSystemRole: boolean;
  allowedRoutes: string[];
  permissions: RolePermissions;
}

export interface SystemUser {
  id: string;
  username: string;
  fullName: string;
  title: string;
  email: string;
  phone: string;
  roleId: string;
  departmentId?: string;
  isActive: boolean;
  lastLogin: string;
  createdAt: string;
}

export interface PharmacyReturn {
  id: string;
  returnNumber: string;
  rxNumber?: string;
  drugId: string;
  drugName: string;
  quantity: number;
  refundAmount: number;
  reason: string;
  processedBy: string;
  timestamp: string;
}

export interface StockMovement {
  id: string;
  supplyId: string;
  supplyName: string;
  type: "in" | "out" | "adjustment" | "waste";
  quantity: number;
  reference: string;
  party: string;
  performedBy: string;
  timestamp: string;
  notes?: string;
}

export interface BiometricDevice {
  id: string;
  name: string;
  brand: "ZKTeco" | "Hikvision" | "Suprema" | "Anviz";
  ipAddress: string;
  port: number;
  protocol: "TCP/IP (ZK ADMS)" | "REST Webhook" | "CSV / USB Import";
  location: string;
  status: "online" | "offline";
  lastSyncAt: string;
  enrolledCount: number;
}

export interface AttendanceLog {
  id: string;
  staffId: string;
  staffName: string;
  employeeCode: string;
  date: string;
  shift: StaffMember["shift"];
  checkIn?: string;
  checkOut?: string;
  lateMinutes: number;
  overtimeMinutes: number;
  source: "biometric" | "manual" | "csv_import";
  deviceName?: string;
  status: "present" | "late" | "absent" | "on_leave";
}

export interface LeaveRequest {
  id: string;
  staffId: string;
  staffName: string;
  leaveType: "سنوية" | "مرضية" | "عارضة" | "بدون أجر";
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  reviewedBy?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userName: string;
  userRole: UserRole;
  module: string;
  action: string;
  details: string;
  severity?: AuditSeverity;
  category?: AuditCategory;
  ipAddress?: string;
}

export interface HisState {
  settings: HospitalSettings;
  currentUser: DemoUser;
  departments: Department[];
  staff: StaffMember[];
  insuranceCompanies: InsuranceCompany[];
  labCatalog: LabServiceItem[];
  radiologyCatalog: RadiologyServiceItem[];
  patients: Patient[];
  appointments: Appointment[];
  vitals: VitalsRecord[];
  encounters: MedicalEncounter[];
  emergencyCases: EmergencyCase[];
  beds: Bed[];
  admissions: InpatientAdmission[];
  surgeries: SurgeryCase[];
  labOrders: LabOrder[];
  radiologyOrders: RadiologyOrder[];
  drugs: PharmacyDrug[];
  dispenseOrders: DispenseOrder[];
  invoices: Invoice[];
  bloodUnits: BloodUnit[];
  bloodRequests: BloodRequest[];
  medicalSupplies: MedicalSupplyItem[];
  requisitions: DepartmentRequisition[];
  purchaseOrders: PurchaseOrder[];
  equipment: MedicalEquipment[];
  cssdCycles: CssdCycle[];
  physioPlans: PhysioPlan[];
  patientAttachments: PatientAttachment[];
  pettyCashExpenses: PettyCashExpense[];
  shiftClosures: CashierShiftClosure[];
  systemUsers: SystemUser[];
  roles: RoleDefinition[];
  pharmacyReturns: PharmacyReturn[];
  stockMovements: StockMovement[];
  leaveRequests: LeaveRequest[];
  biometricDevices: BiometricDevice[];
  attendanceLogs: AttendanceLog[];
  auditLogs: AuditLogEntry[];
}
