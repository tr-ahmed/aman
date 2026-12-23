"use client";

import React, { createContext, startTransition, useCallback, useContext, useEffect, useState } from "react";
import type {
  Appointment,
  AppointmentStatus,
  AttendanceLog,
  Bed,
  BedStatus,
  BiometricDevice,
  BloodRequest,
  BloodUnit,
  CashierShiftClosure,
  CssdCycle,
  DemoUser,
  DentalToothRecord,
  Department,
  DepartmentRequisition,
  DietaryOrderType,
  EmergencyCase,
  HisState,
  HospitalSettings,
  IcuMetrics,
  InpatientAdmission,
  InsuranceCompany,
  Invoice,
  InvoiceItem,
  LabOrder,
  LabServiceItem,
  LabTestResultItem,
  LeaveRequest,
  MedicalEncounter,
  MedicalEquipment,
  MedicalSupplyItem,
  Patient,
  PatientAttachment,
  PettyCashExpense,
  PharmacyDrug,
  PharmacyReturn,
  PhysioPlan,
  PrescriptionItem,
  PurchaseOrder,
  RadiologyOrder,
  RadiologyServiceItem,
  RoleDefinition,
  RolePermissions,
  StaffMember,
  StockBatch,
  StockMovement,
  SurgeryCase,
  SystemUser,
  UserRole,
  VitalsRecord,
} from "@/types/his";
import { SEED_HIS_STATE } from "@/data/seedData";
import { DEMO_USERS } from "@/data/catalogs";
import { API_CONFIG, setAuthToken } from "@/services/httpClient";
import { hisApi } from "@/services/hisApi";

const STORAGE_KEY = "aman_elhayat_his_state_v2";
const RBAC_MODE_KEY = "alaman_his_rbac_strict";

export interface ToastMessage {
  id: string;
  type: "success" | "warning" | "info" | "error";
  title: string;
  description?: string;
}

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function todayStr(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function nextSequentialCode(existing: string[], prefix: string, baseStart: number): string {
  const maxNum = existing.reduce((max, code) => {
    const match = code.match(/(\d+)$/);
    if (!match) return max;
    const val = parseInt(match[1], 10);
    return Number.isFinite(val) && val > max ? val : max;
  }, baseStart - 1);
  return `${prefix}${maxNum + 1}`;
}

function buildAutoInvoice(
  prev: HisState,
  params: {
    patientId: string;
    doctorId?: string;
    appointmentId?: string;
    departmentName: string;
    items: Omit<InvoiceItem, "id">[];
    discount?: number;
    paymentStatus?: "paid" | "unpaid" | "insurance";
    seqOffset?: number;
  }
): Invoice {
  const pat = prev.patients.find((p) => p.id === params.patientId);
  const insCompany = pat?.insuranceCompanyId
    ? prev.insuranceCompanies.find((c) => c.id === pat.insuranceCompanyId)
    : undefined;
  const activeCoveragePercent =
    insCompany && insCompany.status === "active"
      ? (pat?.insuranceCoveragePercent ?? insCompany.defaultCoveragePercent)
      : 0;
  const subtotal = params.items.reduce((s, i) => s + i.total, 0);
  const discount = params.discount ?? 0;
  const net = Math.max(0, subtotal - discount);
  const useInsurance =
    params.paymentStatus === "insurance" ||
    (params.paymentStatus === undefined && activeCoveragePercent > 0);
  const coverage = useInsurance ? activeCoveragePercent : 0;
  const insuranceCovered = Math.round((net * coverage) / 100);
  const patientDue = Math.max(0, net - insuranceCovered);
  const paidAmount = params.paymentStatus === "paid" || params.paymentStatus === "insurance" ? patientDue : 0;
  const status: Invoice["status"] =
    paidAmount >= patientDue ? "paid" : paidAmount > 0 ? "partial" : "unpaid";

  const existingNumbers = prev.invoices.map((i) => i.invoiceNumber);
  const maxNum = existingNumbers.reduce((max, code) => {
    const match = code.match(/(\d+)$/);
    const val = match ? parseInt(match[1], 10) : 0;
    return val > max ? val : max;
  }, 9000);

  return {
    id: makeId("inv"),
    invoiceNumber: `INV-2026-${maxNum + 1 + (params.seqOffset ?? 0)}`,
    patientId: params.patientId,
    doctorId: params.doctorId,
    appointmentId: params.appointmentId,
    departmentName: params.departmentName,
    createdAt: nowStamp(),
    items: params.items.map((item) => ({ ...item, id: makeId("ii") })),
    subtotal,
    discount,
    insuranceCovered,
    patientDue,
    paidAmount,
    paymentMethod: coverage > 0 ? "insurance" : "cash",
    status,
    cashierName: prev.currentUser.name,
  };
}

interface HisContextValue {
  state: HisState;
  rbacStrictMode: boolean;
  toggleRbacStrictMode: () => void;
  setRbacStrictMode: (strict: boolean) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage["type"], title: string, description?: string) => void;
  // User / Demo Controls
  switchUserByRole: (role: UserRole) => void;
  setCurrentUser: (user: DemoUser) => void;
  resetDemoData: () => void;
  // Patients & Reception
  registerPatient: (data: Omit<Patient, "id" | "mrn" | "createdAt">) => Patient;
  updatePatient: (patientId: string, patch: Partial<Patient>) => void;
  bookAppointment: (data: {
    patientId: string;
    departmentId: string;
    doctorId: string;
    timeSlot: string;
    visitType: Appointment["visitType"];
    paymentStatus: Appointment["paymentStatus"];
    fee: number;
    notes?: string;
  }) => Appointment;
  updateAppointmentStatus: (appointmentId: string, status: AppointmentStatus) => void;
  // Triage & Vitals
  recordVitals: (data: Omit<VitalsRecord, "id" | "recordedAt" | "recordedBy" | "bmi">) => void;
  // OPD / EMR
  saveEncounter: (data: {
    appointmentId?: string;
    patientId: string;
    doctorId: string;
    departmentId: string;
    chiefComplaint: string;
    historyOfPresentIllness: string;
    physicalExam: string;
    icd10Code: string;
    diagnosisEn: string;
    diagnosisAr: string;
    treatmentPlan: string;
    prescriptions: PrescriptionItem[];
    followUpDate?: string;
    disposition: MedicalEncounter["disposition"];
    dentalRecords?: DentalToothRecord[];
    requestedLabTests?: Omit<LabTestResultItem, "id" | "value" | "flag">[];
    requestedRadiology?: { modality: RadiologyOrder["modality"]; bodyPart: string; studyName: string; price: number }[];
  }) => MedicalEncounter;
  // Emergency
  createEmergencyCase: (data: {
    patientId: string;
    triageLevel: EmergencyCase["triageLevel"];
    chiefComplaint: string;
    vitalsSummary: string;
    bedNumber: string;
    assignedDoctorId: string;
  }) => void;
  updateEmergencyCase: (id: string, patch: Partial<EmergencyCase>) => void;
  transferErToInpatient: (data: {
    erCaseId: string;
    bedId: string;
    attendingDoctorId: string;
    diagnosis: string;
  }) => void;
  // Inpatient & ICU
  admitPatient: (data: {
    patientId: string;
    bedId: string;
    attendingDoctorId: string;
    departmentId: string;
    diagnosis: string;
  }) => void;
  transferAdmissionBed: (admissionId: string, newBedId: string) => void;
  dischargeAdmission: (admissionId: string, summary: string) => void;
  toggleMarOrder: (admissionId: string, marId: string) => void;
  addMarOrder: (admissionId: string, drugName: string, dose: string, scheduleTime: string) => void;
  addProgressNote: (admissionId: string, note: string, authorRole: "طبيب" | "تمريض") => void;
  updateBedStatus: (bedId: string, status: BedStatus) => void;
  updateIcuMetrics: (admissionId: string, metrics: Partial<IcuMetrics>) => void;
  // Surgery OR
  scheduleSurgery: (data: Omit<SurgeryCase, "id" | "surgeryNumber" | "status" | "preOpChecklist">) => void;
  updateSurgeryStatus: (surgeryId: string, status: SurgeryCase["status"], postOpNotes?: string) => void;
  toggleSurgeryChecklist: (surgeryId: string, key: keyof SurgeryCase["preOpChecklist"]) => void;
  // Laboratory LIS
  createLabOrder: (data: {
    patientId: string;
    doctorId: string;
    source: LabOrder["source"];
    priority: LabOrder["priority"];
    tests: Omit<LabTestResultItem, "id" | "value" | "flag">[];
  }) => void;
  updateLabOrderStatus: (orderId: string, status: LabOrder["status"]) => void;
  saveLabResults: (orderId: string, tests: LabTestResultItem[], verify: boolean) => void;
  // Radiology RIS
  createRadiologyOrder: (data: {
    patientId: string;
    doctorId: string;
    source: RadiologyOrder["source"];
    modality: RadiologyOrder["modality"];
    bodyPart: string;
    studyName: string;
    priority: RadiologyOrder["priority"];
    price: number;
  }) => void;
  updateRadiologyStatus: (orderId: string, status: RadiologyOrder["status"]) => void;
  saveRadiologyReport: (orderId: string, findings: string, impression: string) => void;
  // Pharmacy & Inventory
  dispenseOrder: (orderId: string) => void;
  createDirectDispense: (patientId: string, items: PrescriptionItem[]) => void;
  restockDrug: (drugId: string, addQty: number) => void;
  addDrug: (drug: Omit<PharmacyDrug, "id">) => void;
  updateDrug: (drugId: string, patch: Partial<PharmacyDrug>) => void;
  // Billing & Insurance
  payInvoice: (invoiceId: string, amount: number, method: Invoice["paymentMethod"]) => void;
  createInvoice: (data: {
    patientId: string;
    doctorId?: string;
    departmentName: string;
    items: Omit<InvoiceItem, "id">[];
    discount: number;
    paymentMethod: Invoice["paymentMethod"];
    paidAmount: number;
  }) => void;
  addInsuranceCompany: (company: Omit<InsuranceCompany, "id">) => void;
  updateInsuranceCompany: (companyId: string, patch: Partial<InsuranceCompany>) => void;
  toggleInsuranceStatus: (companyId: string) => void;
  // Dynamic Service Catalogs & Pricing
  addLabService: (service: LabServiceItem) => void;
  updateLabServicePrice: (code: string, price: number) => void;
  addRadiologyService: (service: Omit<RadiologyServiceItem, "id">) => void;
  updateRadiologyServicePrice: (id: string, price: number) => void;
  updateBedDailyRate: (bedId: string, dailyRate: number) => void;
  addBed: (bed: Omit<Bed, "id" | "status" | "currentAdmissionId">) => void;
  deleteBed: (bedId: string) => void;
  // HR & Settings
  addStaffMember: (member: Omit<StaffMember, "id">) => void;
  updateStaffMember: (staffId: string, patch: Partial<StaffMember>) => void;
  toggleStaffAttendance: (staffId: string) => void;
  addDepartment: (dept: Omit<Department, "id">) => void;
  deleteDepartment: (deptId: string) => void;
  toggleDepartmentActive: (deptId: string) => void;
  updateDepartmentFee: (deptId: string, fee: number, syncDoctors?: boolean) => void;
  updateHospitalSettings: (settings: HospitalSettings) => void;
  // Blood Bank
  addBloodUnit: (unit: Omit<BloodUnit, "id" | "bagNumber" | "status">) => void;
  createBloodRequest: (req: Omit<BloodRequest, "id" | "requestNumber" | "status" | "createdAt">) => void;
  updateBloodRequestStatus: (reqId: string, status: BloodRequest["status"], bagNumber?: string) => void;
  // Medical Supplies & Procurement
  addMedicalSupply: (item: Omit<MedicalSupplyItem, "id">) => void;
  createRequisition: (data: { departmentName: string; supplyId: string; quantity: number }) => void;
  fulfillRequisition: (reqId: string) => void;
  createPurchaseOrder: (data: { supplier: string; supplyId: string; quantity: number; expectedDate: string }) => void;
  receivePurchaseOrder: (poId: string) => void;
  // Biomedical Equipment & CSSD
  addEquipment: (eq: Omit<MedicalEquipment, "id">) => void;
  updateEquipmentStatus: (eqId: string, status: MedicalEquipment["status"], notes?: string) => void;
  logEquipmentMaintenance: (eqId: string, nextPmDate: string, notes: string) => void;
  addCssdCycle: (cycle: Omit<CssdCycle, "id" | "cycleNumber" | "timestamp">) => void;
  updateCssdStatus: (cycleId: string, status: CssdCycle["status"], bio?: CssdCycle["biologicalIndicator"]) => void;
  // Physiotherapy & Rehab
  createPhysioPlan: (plan: Omit<PhysioPlan, "id" | "planNumber" | "completedSessions" | "status" | "sessions">) => void;
  recordPhysioSession: (
    planId: string,
    data: { modalities: string; painBefore: number; painAfter: number; notes: string; nextSessionDate: string }
  ) => void;
  // Patient Attachments, Cashier Z-Report & Inpatient Diet
  addPatientAttachment: (att: Omit<PatientAttachment, "id" | "uploadedBy" | "uploadedAt">) => void;
  deletePatientAttachment: (attId: string) => void;
  addPettyCashExpense: (exp: Omit<PettyCashExpense, "id" | "recordedBy" | "timestamp">) => void;
  closeCashierShift: (data: Omit<CashierShiftClosure, "id" | "shiftCode" | "closedAt" | "cashierName">) => CashierShiftClosure;
  updateAdmissionDiet: (admissionId: string, dietaryOrder: DietaryOrderType) => void;
  // Users, Roles & Permissions Management
  addSystemUser: (user: Omit<SystemUser, "id" | "createdAt" | "lastLogin">) => void;
  updateSystemUser: (userId: string, patch: Partial<SystemUser>) => void;
  toggleSystemUserActive: (userId: string) => void;
  resetSystemUserPassword: (userId: string) => string;
  addRoleDefinition: (role: Omit<RoleDefinition, "id" | "isSystemRole">) => void;
  updateRolePermissions: (roleId: string, permissions: Partial<RolePermissions>) => void;
  toggleRoleRoute: (roleId: string, route: string) => void;
  setRoleRoutes: (roleId: string, routes: string[]) => void;
  deleteCustomRole: (roleId: string) => void;
  // Pharmacy Returns, Inventory Stock Card & HR Leaves
  recordDrugReturn: (data: { drugId: string; quantity: number; rxNumber?: string; reason: string }) => void;
  addDrugBatch: (drugId: string, batch: Omit<StockBatch, "id" | "receivedDate">) => void;
  addSupplyBatch: (supplyId: string, batch: Omit<StockBatch, "id" | "receivedDate">) => void;
  adjustSupplyStock: (data: {
    supplyId: string;
    type: StockMovement["type"];
    quantity: number;
    party: string;
    notes?: string;
  }) => void;
  createLeaveRequest: (data: Omit<LeaveRequest, "id" | "status" | "reviewedBy">) => void;
  updateLeaveRequestStatus: (leaveId: string, status: "approved" | "rejected") => void;
  recordAttendancePunch: (
    staffId: string,
    type: "in" | "out",
    source?: AttendanceLog["source"],
    deviceName?: string
  ) => void;
  addBiometricDevice: (device: Omit<BiometricDevice, "id" | "status" | "lastSyncAt">) => void;
  syncBiometricDevice: (deviceId: string) => void;
  importAttendanceRecords: (
    records: { employeeCode: string; date: string; checkIn?: string; checkOut?: string }[]
  ) => number;
  // Production Auth & ASP.NET API Sync
  apiSyncStatus: "mock" | "syncing" | "connected" | "error";
  syncWithBackend: () => Promise<void>;
  logout: () => void;
}

const HisContext = createContext<HisContextValue | null>(null);

export function HisProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<HisState>(SEED_HIS_STATE);
  const [rbacStrictMode, setRbacStrictModeState] = useState<boolean>(true);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [apiSyncStatus, setApiSyncStatus] = useState<"mock" | "syncing" | "connected" | "error">(
    API_CONFIG.useMock ? "mock" : "syncing"
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as HisState;
        if (parsed && parsed.patients && parsed.departments && parsed.settings) {
          startTransition(() => {
            const migratedSettings = {
              ...parsed.settings,
              address:
                parsed.settings.address === "شارع التسعين الشمالي، التجمع الخامس، القاهرة" ||
                parsed.settings.address === "محافظة بني سويف"
                  ? "بني سويف برج الحياة أمام معرض شباب مصر"
                  : parsed.settings.address,
              phone:
                parsed.settings.phone === "02-27451890"
                  ? "01025220512"
                  : parsed.settings.phone,
              hotline:
                parsed.settings.hotline === "16988"
                  ? "01101533999"
                  : parsed.settings.hotline,
            };

            const seedDeptById = new Map(
              SEED_HIS_STATE.departments.map((d) => [d.id, d])
            );
            const cleanedSavedDepts = parsed.departments
              .filter((d) => d.id !== "dept-ped")
              .map((d) =>
                seedDeptById.has(d.id) && d.type === "clinic"
                  ? { ...d, nameAr: seedDeptById.get(d.id)!.nameAr, nameEn: seedDeptById.get(d.id)!.nameEn }
                  : d
              );
            const existingDeptIds = new Set(cleanedSavedDepts.map((d) => d.id));
            const mergedDepartments = [
              ...cleanedSavedDepts,
              ...SEED_HIS_STATE.departments.filter((d) => !existingDeptIds.has(d.id)),
            ];

            const savedStaff = (parsed.staff ?? []).map((s) =>
              s.id === "st-doc-3" && s.departmentId === "dept-ped"
                ? SEED_HIS_STATE.staff.find((sd) => sd.id === "st-doc-3") ?? s
                : s
            );
            const existingStaffIds = new Set(savedStaff.map((s) => s.id));
            const mergedStaff = [
              ...savedStaff,
              ...SEED_HIS_STATE.staff.filter((s) => !existingStaffIds.has(s.id)),
            ];

            const migratedAppointments = (parsed.appointments ?? []).map((a) =>
              a.departmentId === "dept-ped" ? { ...a, departmentId: "dept-ent" } : a
            );

            setState({
              ...SEED_HIS_STATE,
              ...parsed,
              settings: migratedSettings,
              departments: mergedDepartments,
              staff: mergedStaff,
              appointments: migratedAppointments,
              labCatalog: parsed.labCatalog ?? SEED_HIS_STATE.labCatalog,
              radiologyCatalog: parsed.radiologyCatalog ?? SEED_HIS_STATE.radiologyCatalog,
              bloodUnits: parsed.bloodUnits ?? SEED_HIS_STATE.bloodUnits,
              bloodRequests: parsed.bloodRequests ?? SEED_HIS_STATE.bloodRequests,
              medicalSupplies: parsed.medicalSupplies ?? SEED_HIS_STATE.medicalSupplies,
              requisitions: parsed.requisitions ?? SEED_HIS_STATE.requisitions,
              purchaseOrders: parsed.purchaseOrders ?? SEED_HIS_STATE.purchaseOrders,
              equipment: parsed.equipment ?? SEED_HIS_STATE.equipment,
              cssdCycles: parsed.cssdCycles ?? SEED_HIS_STATE.cssdCycles,
              physioPlans: parsed.physioPlans ?? SEED_HIS_STATE.physioPlans,
              patientAttachments: parsed.patientAttachments ?? SEED_HIS_STATE.patientAttachments,
              pettyCashExpenses: parsed.pettyCashExpenses ?? SEED_HIS_STATE.pettyCashExpenses,
              shiftClosures: parsed.shiftClosures ?? SEED_HIS_STATE.shiftClosures,
              systemUsers: parsed.systemUsers ?? SEED_HIS_STATE.systemUsers,
              roles: parsed.roles ?? SEED_HIS_STATE.roles,
              pharmacyReturns: parsed.pharmacyReturns ?? SEED_HIS_STATE.pharmacyReturns,
              stockMovements: parsed.stockMovements ?? SEED_HIS_STATE.stockMovements,
              leaveRequests: parsed.leaveRequests ?? SEED_HIS_STATE.leaveRequests,
              biometricDevices: parsed.biometricDevices ?? SEED_HIS_STATE.biometricDevices,
              attendanceLogs: parsed.attendanceLogs ?? SEED_HIS_STATE.attendanceLogs,
            });
          });
        }
      }
      const savedRbac = window.localStorage.getItem(RBAC_MODE_KEY);
      if (savedRbac === "false") {
        startTransition(() => {
          setRbacStrictModeState(false);
        });
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    startTransition(() => {
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const setRbacStrictMode = useCallback((strict: boolean) => {
    setRbacStrictModeState(strict);
    try {
      window.localStorage.setItem(RBAC_MODE_KEY, String(strict));
    } catch {
      // Ignore
    }
  }, []);

  const toggleRbacStrictMode = useCallback(() => {
    setRbacStrictModeState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(RBAC_MODE_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((type: ToastMessage["type"], title: string, description?: string) => {
    const id = makeId("toast");
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const inferAuditMeta = (module: string, action: string) => {
    const text = `${module} ${action}`;
    if (
      text.includes("صلاحيات") ||
      text.includes("إعدادات") ||
      text.includes("تبديل") ||
      text.includes("دخول") ||
      text.includes("تسعير") ||
      text.includes("أسعار")
    ) {
      return { severity: "security" as const, category: "security" as const };
    }
    if (
      text.includes("فاتورة") ||
      text.includes("خزنة") ||
      text.includes("تحصيل") ||
      text.includes("وردية") ||
      text.includes("عهدة") ||
      text.includes("تأمين") ||
      text.includes("مالي")
    ) {
      return {
        severity: text.includes("إقفال") || text.includes("خصم") ? ("warning" as const) : ("info" as const),
        category: "financial" as const,
      };
    }
    if (
      text.includes("طوارئ") ||
      text.includes("عناية") ||
      text.includes("عملية") ||
      text.includes("دم") ||
      text.includes("خروج")
    ) {
      return { severity: "critical" as const, category: "clinical" as const };
    }
    if (
      text.includes("صيدلية") ||
      text.includes("مخزن") ||
      text.includes("دواء") ||
      text.includes("مشتريات")
    ) {
      return { severity: "warning" as const, category: "inventory" as const };
    }
    if (
      text.includes("عياد") ||
      text.includes("معمل") ||
      text.includes("أشعة") ||
      text.includes("تمريض") ||
      text.includes("مريض") ||
      text.includes("علاج طبيعي")
    ) {
      return { severity: "info" as const, category: "clinical" as const };
    }
    return { severity: "info" as const, category: "operations" as const };
  };

  const appendAudit = (prev: HisState, module: string, action: string, details: string) => {
    const meta = inferAuditMeta(module, action);
    return [
      {
        id: makeId("aud"),
        timestamp: nowStamp(),
        userName: prev.currentUser.name,
        userRole: prev.currentUser.role,
        module,
        action,
        details,
        severity: meta.severity,
        category: meta.category,
        ipAddress: "192.168.10.24 • محطة داخلية",
      },
      ...prev.auditLogs.slice(0, 299),
    ];
  };

  const switchUserByRole = useCallback(
    (role: UserRole) => {
      const found = DEMO_USERS.find((u) => u.role === role) ?? DEMO_USERS[0];
      setState((prev) => ({
        ...prev,
        currentUser: found,
        auditLogs: appendAudit(
          prev,
          "الأمان والصلاحيات",
          "تبديل جلسة المستخدم",
          `انتقال الجلسة من (${prev.currentUser.name}) إلى (${found.name} - ${found.title})`
        ),
      }));
      notify("info", `تم التبديل إلى حساب: ${found.name}`, found.title);
    },
    [notify]
  );

  const setCurrentUser = useCallback((user: DemoUser) => {
    setState((prev) => ({ ...prev, currentUser: user }));
  }, []);

  const resetDemoData = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setState(SEED_HIS_STATE);
    notify("success", "تمت إعادة ضبط بيانات الديمو بنجاح", "جميع الأقسام عادت للبيانات الافتراضية.");
  }, [notify]);

  const registerPatient: HisContextValue["registerPatient"] = useCallback(
    (data) => {
      const mrn = nextSequentialCode(
        state.patients.map((p) => p.mrn),
        "MRN-2026-",
        1001
      );
      const newPatient: Patient = {
        ...data,
        id: makeId("pat"),
        mrn,
        createdAt: todayStr(),
      };
      setState((prev) => ({
        ...prev,
        patients: [newPatient, ...prev.patients],
        auditLogs: appendAudit(prev, "الاستقبال", "تسجيل مريض جديد", `${newPatient.fullName} (${newPatient.mrn})`),
      }));
      notify("success", "تم تسجيل المريض بنجاح", `رقم الملف الطبي: ${newPatient.mrn}`);
      return newPatient;
    },
    [state.patients, notify]
  );

  const updatePatient: HisContextValue["updatePatient"] = useCallback(
    (patientId, patch) => {
      setState((prev) => {
        const target = prev.patients.find((p) => p.id === patientId);
        return {
          ...prev,
          patients: prev.patients.map((p) => (p.id === patientId ? { ...p, ...patch } : p)),
          auditLogs: appendAudit(
            prev,
            "سجل المرضى (MPI)",
            "تحديث بيانات مريض",
            `${patch.fullName ?? target?.fullName ?? ""} (${target?.mrn ?? ""})`
          ),
        };
      });
      notify("success", "تم تحديث بيانات المريض بنجاح");
    },
    [notify]
  );

  const bookAppointment: HisContextValue["bookAppointment"] = useCallback(
    (data) => {
      const dept = state.departments.find((d) => d.id === data.departmentId);
      const sameDeptCount = state.appointments.filter((a) => a.departmentId === data.departmentId).length + 1;
      const prefix = (dept?.code ?? "A").slice(0, 1);
      const queueNumber = `${prefix}-${String(sameDeptCount).padStart(2, "0")}`;

      const newApt: Appointment = {
        id: makeId("apt"),
        queueNumber,
        patientId: data.patientId,
        departmentId: data.departmentId,
        doctorId: data.doctorId,
        date: todayStr(),
        timeSlot: data.timeSlot,
        visitType: data.visitType,
        status: "arrived",
        paymentStatus: data.paymentStatus,
        fee: data.fee,
        notes: data.notes,
        createdAt: nowStamp(),
      };

      setState((prev) => {
        const patient = prev.patients.find((p) => p.id === data.patientId);
        const doctor = prev.staff.find((s) => s.id === data.doctorId);
        const autoInvoice = buildAutoInvoice(prev, {
          patientId: data.patientId,
          doctorId: data.doctorId,
          appointmentId: newApt.id,
          departmentName: dept?.nameAr ?? "العيادات الخارجية",
          items: [
            {
              serviceName: `${data.visitType} — ${dept?.nameAr ?? ""} (${doctor?.name ?? ""})`,
              category: "عيادات",
              quantity: 1,
              unitPrice: data.fee,
              total: data.fee,
            },
          ],
          paymentStatus: data.paymentStatus,
        });

        return {
          ...prev,
          appointments: [newApt, ...prev.appointments],
          invoices: data.fee > 0 ? [autoInvoice, ...prev.invoices] : prev.invoices,
          auditLogs: appendAudit(
            prev,
            "الاستقبال",
            "حجز كشف وإصدار دور",
            `${patient?.fullName ?? ""} — دور ${queueNumber} (${dept?.nameAr ?? ""})`
          ),
        };
      });

      notify(
        "success",
        `تم حجز الدور ${queueNumber}`,
        data.fee > 0
          ? "المريض أُضيف لطابور الفرز والعيادة وأُصدرت الفاتورة تلقائياً."
          : "المريض أُضيف لطابور الفرز والعيادة (استشارة مجانية)."
      );
      return newApt;
    },
    [state.departments, state.appointments, notify]
  );

  const updateAppointmentStatus: HisContextValue["updateAppointmentStatus"] = useCallback(
    (appointmentId, status) => {
      setState((prev) => {
        const apt = prev.appointments.find((a) => a.id === appointmentId);
        const pat = prev.patients.find((p) => p.id === apt?.patientId);
        return {
          ...prev,
          appointments: prev.appointments.map((a) => (a.id === appointmentId ? { ...a, status } : a)),
          auditLogs: appendAudit(
            prev,
            "طابور العيادات",
            "تحديث حالة موعد",
            `${apt?.queueNumber ?? ""} (${pat?.fullName ?? ""}) ← ${status}`
          ),
        };
      });
    },
    []
  );

  const recordVitals: HisContextValue["recordVitals"] = useCallback(
    (data) => {
      const heightM = data.heightCm > 0 ? data.heightCm / 100 : 1.7;
      const bmi = Number((data.weightKg / (heightM * heightM)).toFixed(1));

      setState((prev) => {
        const pat = prev.patients.find((p) => p.id === data.patientId);
        const record: VitalsRecord = {
          ...data,
          id: makeId("vit"),
          recordedAt: nowStamp(),
          recordedBy: prev.currentUser.name,
          bmi,
        };
        return {
          ...prev,
          vitals: [record, ...prev.vitals],
          appointments: data.appointmentId
            ? prev.appointments.map((a) =>
                a.id === data.appointmentId && (a.status === "arrived" || a.status === "booked")
                  ? { ...a, status: "triaged" }
                  : a
              )
            : prev.appointments,
          auditLogs: appendAudit(
            prev,
            "التمريض والفرز",
            "تسجيل علامات حيوية",
            `${pat?.fullName ?? ""} — BP ${data.bpSystolic}/${data.bpDiastolic}, HR ${data.heartRate}, Temp ${data.temperature}°C`
          ),
        };
      });

      notify("success", "تم حفظ العلامات الحيوية", "تم تحويل المريض فوراً لقائمة الطبيب الجاهزة للكشف.");
    },
    [notify]
  );

  const saveEncounter: HisContextValue["saveEncounter"] = useCallback(
    (data) => {
      const encounter: MedicalEncounter = {
        id: makeId("enc"),
        appointmentId: data.appointmentId,
        patientId: data.patientId,
        doctorId: data.doctorId,
        departmentId: data.departmentId,
        date: nowStamp(),
        chiefComplaint: data.chiefComplaint,
        historyOfPresentIllness: data.historyOfPresentIllness,
        physicalExam: data.physicalExam,
        icd10Code: data.icd10Code,
        diagnosisEn: data.diagnosisEn,
        diagnosisAr: data.diagnosisAr,
        treatmentPlan: data.treatmentPlan,
        prescriptions: data.prescriptions,
        followUpDate: data.followUpDate,
        disposition: data.disposition,
        dentalRecords: data.dentalRecords,
      };

      const flowNotes: string[] = [];

      setState((prev) => {
        let nextInvoices = [...prev.invoices];
        let invoiceSeqOffset = 0;

        // 1) Pharmacy Dispense Order
        const nextDispense = [...prev.dispenseOrders];
        if (data.prescriptions.length > 0) {
          const totalAmount = data.prescriptions.reduce((acc, item) => {
            const drug = prev.drugs.find((d) => d.id === item.drugId || d.brandName === item.drugName);
            return acc + (drug?.unitPrice ?? 85);
          }, 0);
          const rxNumber = nextSequentialCode(
            prev.dispenseOrders.map((d) => d.rxNumber),
            "RX-2026-",
            801
          );
          nextDispense.unshift({
            id: makeId("dsp"),
            rxNumber,
            patientId: data.patientId,
            doctorId: data.doctorId,
            createdAt: nowStamp(),
            status: "pending",
            items: data.prescriptions,
            totalAmount,
          });
        }

        // 2) Laboratory LIS Order + Auto Invoice
        const nextLab = [...prev.labOrders];
        if (data.requestedLabTests && data.requestedLabTests.length > 0) {
          const orderNumber = nextSequentialCode(
            prev.labOrders.map((l) => l.orderNumber),
            "LAB-2026-",
            501
          );
          const seqDigits = orderNumber.split("-").pop() ?? "501";
          nextLab.unshift({
            id: makeId("lab"),
            orderNumber,
            barcode: `${todayStr().replace(/-/g, "")}${seqDigits}`,
            patientId: data.patientId,
            doctorId: data.doctorId,
            source: "OPD",
            createdAt: nowStamp(),
            priority: "routine",
            status: "ordered",
            tests: data.requestedLabTests.map((t) => ({
              ...t,
              id: makeId("lt"),
              value: "",
              flag: "pending",
            })),
          });
          const labInv = buildAutoInvoice(prev, {
            patientId: data.patientId,
            doctorId: data.doctorId,
            departmentName: "المعمل المركزي (LIS)",
            items: data.requestedLabTests.map((t) => ({
              serviceName: `تحليل معملي: ${t.testName}`,
              category: "معمل",
              quantity: 1,
              unitPrice: t.price,
              total: t.price,
            })),
            seqOffset: invoiceSeqOffset++,
          });
          nextInvoices = [labInv, ...nextInvoices];
        }

        // 3) Radiology RIS Orders + Auto Invoice
        const nextRad = [...prev.radiologyOrders];
        if (data.requestedRadiology && data.requestedRadiology.length > 0) {
          data.requestedRadiology.forEach((rad) => {
            const orderNumber = nextSequentialCode(
              nextRad.map((r) => r.orderNumber),
              "RAD-2026-",
              201
            );
            nextRad.unshift({
              id: makeId("rad"),
              orderNumber,
              patientId: data.patientId,
              doctorId: data.doctorId,
              source: "OPD",
              modality: rad.modality,
              bodyPart: rad.bodyPart,
              studyName: rad.studyName,
              createdAt: nowStamp(),
              priority: "routine",
              status: "ordered",
              price: rad.price,
            });
          });
          const radInv = buildAutoInvoice(prev, {
            patientId: data.patientId,
            doctorId: data.doctorId,
            departmentName: "الأشعة التشخيصية (RIS)",
            items: data.requestedRadiology.map((r) => ({
              serviceName: `فحص أشعة (${r.modality}): ${r.studyName}`,
              category: "أشعة",
              quantity: 1,
              unitPrice: r.price,
              total: r.price,
            })),
            seqOffset: invoiceSeqOffset++,
          });
          nextInvoices = [radInv, ...nextInvoices];
        }

        // 4) Disposition Auto-Routing (IPD / ICU / OR / ER)
        let nextBeds = prev.beds;
        let nextAdmissions = prev.admissions;
        let nextSurgeries = prev.surgeries;
        let nextEmergency = prev.emergencyCases;

        if (data.disposition === "admit_ipd" || data.disposition === "admit_icu") {
          const wantIcu = data.disposition === "admit_icu";
          const availBed = prev.beds.find((b) =>
            b.status === "available" &&
            (wantIcu ? b.wardType === "icu" || b.wardType === "nicu" : b.wardType !== "icu" && b.wardType !== "nicu")
          );
          if (availBed) {
            const admNumber = nextSequentialCode(
              prev.admissions.map((a) => a.admissionNumber),
              "ADM-2026-",
              301
            );
            const newAdm: InpatientAdmission = {
              id: makeId("adm"),
              admissionNumber: admNumber,
              patientId: data.patientId,
              bedId: availBed.id,
              attendingDoctorId: data.doctorId,
              departmentId: wantIcu ? "dept-icu" : data.departmentId,
              admissionDate: todayStr(),
              diagnosis: `${data.diagnosisAr} (${data.icd10Code})`,
              status: "admitted",
              marOrders: [],
              progressNotes: [
                {
                  id: makeId("pn"),
                  timestamp: nowStamp(),
                  authorName: prev.currentUser.name,
                  authorRole: "طبيب",
                  note: `تحويل مباشر من العيادة للتنويم بالسرير ${availBed.bedNumber} — ${data.diagnosisAr}`,
                },
              ],
              icuMetrics: wantIcu
                ? {
                    ventilatorMode: "Room Air / Monitor",
                    fio2Percent: 28,
                    peep: 0,
                    gcsScore: 15,
                    intakeMl: 500,
                    outputMl: 450,
                    heartRate: 84,
                    mapPressure: 86,
                    spO2: 97,
                    alertLevel: "watch",
                  }
                : undefined,
            };
            nextAdmissions = [newAdm, ...prev.admissions];
            nextBeds = prev.beds.map((b) =>
              b.id === availBed.id ? { ...b, status: "occupied", currentAdmissionId: newAdm.id } : b
            );
          }
        } else if (data.disposition === "schedule_or") {
          const surgeryNumber = nextSequentialCode(
            prev.surgeries.map((s) => s.surgeryNumber),
            "OR-2026-",
            112
          );
          const orDept = prev.departments.find((d) => d.type === "or");
          const newSurgery: SurgeryCase = {
            id: makeId("srg"),
            surgeryNumber,
            patientId: data.patientId,
            procedureName: `تدخل جراحي: ${data.diagnosisAr} (${data.diagnosisEn})`,
            orRoom: "OR-2 (الجراحة العامة)",
            surgeonId: data.doctorId,
            anesthesiologistName: "د. رامي التهامي",
            scheduledDate: todayStr(),
            scheduledTime: "06:00 م",
            durationMinutes: 60,
            priority: "urgent",
            status: "scheduled",
            preOpChecklist: {
              consentSigned: false,
              fastingConfirmed: false,
              labsReviewed: false,
              siteMarked: false,
              anesthesiaCleared: false,
              bloodTyped: false,
            },
            estimatedFee: orDept?.defaultFee || 12000,
          };
          nextSurgeries = [newSurgery, ...prev.surgeries];
        } else if (data.disposition === "er_observation") {
          const erNumber = nextSequentialCode(
            prev.emergencyCases.map((e) => e.erNumber),
            "ER-2026-0",
            41
          );
          const newEr: EmergencyCase = {
            id: makeId("er"),
            erNumber,
            patientId: data.patientId,
            arrivalTime: nowStamp(),
            triageLevel: 3,
            chiefComplaint: `${data.chiefComplaint} — تحويل ملاحظة من العيادة`,
            vitalsSummary: "تحويل من العيادات الخارجية للملاحظة",
            bedNumber: `ER-0${(prev.emergencyCases.length % 6) + 2} (Obs)`,
            assignedDoctorId: data.doctorId,
            status: "observation",
            interventions: ["تحويل من العيادة للملاحظة والمتابعة"],
          };
          nextEmergency = [newEr, ...prev.emergencyCases];
        }

        const pat = prev.patients.find((p) => p.id === data.patientId);
        return {
          ...prev,
          encounters: [encounter, ...prev.encounters],
          dispenseOrders: nextDispense,
          labOrders: nextLab,
          radiologyOrders: nextRad,
          invoices: nextInvoices,
          beds: nextBeds,
          admissions: nextAdmissions,
          surgeries: nextSurgeries,
          emergencyCases: nextEmergency,
          appointments: data.appointmentId
            ? prev.appointments.map((a) => (a.id === data.appointmentId ? { ...a, status: "completed" } : a))
            : prev.appointments,
          auditLogs: appendAudit(
            prev,
            "العيادات والملف الطبي",
            "حفظ كشف وروشتة إلكترونية",
            `${pat?.fullName ?? ""} — ${data.icd10Code} ${data.diagnosisAr}`
          ),
        };
      });

      if (data.prescriptions.length > 0) flowNotes.push("أُرسلت الروشتة للصيدلية");
      if (data.requestedLabTests?.length) flowNotes.push("أُرسلت التحاليل للمعمل وفُوترت");
      if (data.requestedRadiology?.length) flowNotes.push("أُرسلت الأشعة للقسم وفُوترت");
      if (data.disposition === "admit_ipd") flowNotes.push("تم تخصيص سرير تنويم بالقسم الداخلي");
      if (data.disposition === "admit_icu") flowNotes.push("تم حجز سرير بالعناية المركزة ICU");
      if (data.disposition === "schedule_or") flowNotes.push("تمت جدولة الحالة في غرف العمليات");
      if (data.disposition === "er_observation") flowNotes.push("تم تحويل الحالة لملاحظة الطوارئ");

      notify("success", "تم اعتماد الكشف والملف الطبي بنجاح", flowNotes.join(" • ") || "تم تحديث سجل المريض.");
      return encounter;
    },
    [notify]
  );

  const createEmergencyCase: HisContextValue["createEmergencyCase"] = useCallback(
    (data) => {
      setState((prev) => {
        const pat = prev.patients.find((p) => p.id === data.patientId);
        const erNumber = nextSequentialCode(
          prev.emergencyCases.map((e) => e.erNumber),
          "ER-2026-0",
          41
        );
        const newCase: EmergencyCase = {
          id: makeId("er"),
          erNumber,
          patientId: data.patientId,
          arrivalTime: nowStamp(),
          triageLevel: data.triageLevel,
          chiefComplaint: data.chiefComplaint,
          vitalsSummary: data.vitalsSummary,
          bedNumber: data.bedNumber,
          assignedDoctorId: data.assignedDoctorId,
          status: "waiting",
          interventions: ["تقييم أولي بالفرز الطارئ"],
        };
        const erDept = prev.departments.find((d) => d.type === "emergency");
        const erFee = erDept?.defaultFee || 400;
        const erInv = buildAutoInvoice(prev, {
          patientId: data.patientId,
          doctorId: data.assignedDoctorId,
          departmentName: erDept?.nameAr ?? "قسم الطوارئ والاستقبال الحرج",
          items: [
            {
              serviceName: `كشف وفتح ملف طوارئ (${erNumber} — ESI ${data.triageLevel})`,
              category: "طوارئ",
              quantity: 1,
              unitPrice: erFee,
              total: erFee,
            },
          ],
        });
        return {
          ...prev,
          emergencyCases: [newCase, ...prev.emergencyCases],
          invoices: [erInv, ...prev.invoices],
          auditLogs: appendAudit(
            prev,
            "الطوارئ",
            "تسجيل حالة طوارئ",
            `${newCase.erNumber} — ${pat?.fullName ?? ""} (ESI Level ${data.triageLevel})`
          ),
        };
      });
      notify("warning", "تم تسجيل حالة طوارئ جديدة", "ظهرت الحالة فوراً في لوحة الطوارئ وأُصدرت فاتورة الطوارئ.");
    },
    [notify]
  );

  const updateEmergencyCase: HisContextValue["updateEmergencyCase"] = useCallback(
    (id, patch) => {
      setState((prev) => {
        const target = prev.emergencyCases.find((c) => c.id === id);
        return {
          ...prev,
          emergencyCases: prev.emergencyCases.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          auditLogs: appendAudit(
            prev,
            "الطوارئ",
            "تحديث حالة طوارئ",
            `${target?.erNumber ?? id} — ${patch.status ? `الحالة: ${patch.status}` : "إضافة تدخل طبي"}`
          ),
        };
      });
      notify("info", "تم تحديث حالة الطوارئ");
    },
    [notify]
  );

  const transferErToInpatient: HisContextValue["transferErToInpatient"] = useCallback(
    ({ erCaseId, bedId, attendingDoctorId, diagnosis }) => {
      setState((prev) => {
        const erCase = prev.emergencyCases.find((c) => c.id === erCaseId);
        const bed = prev.beds.find((b) => b.id === bedId);
        if (!erCase || !bed) return prev;
        const isIcu = bed.wardType === "icu" || bed.wardType === "nicu";
        const admNumber = nextSequentialCode(
          prev.admissions.map((a) => a.admissionNumber),
          "ADM-2026-",
          301
        );
        const adm: InpatientAdmission = {
          id: makeId("adm"),
          admissionNumber: admNumber,
          patientId: erCase.patientId,
          bedId: bed.id,
          attendingDoctorId,
          departmentId: isIcu ? "dept-icu" : "dept-ipd",
          admissionDate: todayStr(),
          diagnosis,
          status: "admitted",
          marOrders: [],
          progressNotes: [
            {
              id: makeId("pn"),
              timestamp: nowStamp(),
              authorName: prev.currentUser.name,
              authorRole: "طبيب",
              note: `تحويل من الطوارئ (${erCase.erNumber}) إلى السرير ${bed.bedNumber} — ${diagnosis}`,
            },
          ],
          icuMetrics: isIcu
            ? {
                ventilatorMode: "Oxygen Mask / Monitor",
                fio2Percent: 35,
                peep: 4,
                gcsScore: 14,
                intakeMl: 600,
                outputMl: 500,
                heartRate: 94,
                mapPressure: 85,
                spO2: 96,
                alertLevel: erCase.triageLevel <= 2 ? "critical" : "watch",
              }
            : undefined,
        };
        return {
          ...prev,
          emergencyCases: prev.emergencyCases.map((c) =>
            c.id === erCaseId
              ? {
                  ...c,
                  status: "admitted",
                  dispositionNotes: `تم التحويل للسرير ${bed.bedNumber} (${admNumber})`,
                  interventions: [...c.interventions, `تحويل للتنويم: سرير ${bed.bedNumber}`],
                }
              : c
          ),
          admissions: [adm, ...prev.admissions],
          beds: prev.beds.map((b) =>
            b.id === bed.id ? { ...b, status: "occupied", currentAdmissionId: adm.id } : b
          ),
          auditLogs: appendAudit(
            prev,
            "الطوارئ",
            "تحويل للتنويم الداخلي/العناية",
            `${erCase.erNumber} ← سرير ${bed.bedNumber} (${admNumber})`
          ),
        };
      });
      notify("success", "تم تحويل مريض الطوارئ للتنويم بنجاح", "تم حجز السرير وإنشاء ملف التنويم فوراً.");
    },
    [notify]
  );

  const admitPatient: HisContextValue["admitPatient"] = useCallback(
    (data) => {
      setState((prev) => {
        const bed = prev.beds.find((b) => b.id === data.bedId);
        const pat = prev.patients.find((p) => p.id === data.patientId);
        const isIcu = bed?.wardType === "icu" || bed?.wardType === "nicu";
        const admNumber = nextSequentialCode(
          prev.admissions.map((a) => a.admissionNumber),
          "ADM-2026-",
          301
        );
        const adm: InpatientAdmission = {
          id: makeId("adm"),
          admissionNumber: admNumber,
          patientId: data.patientId,
          bedId: data.bedId,
          attendingDoctorId: data.attendingDoctorId,
          departmentId: isIcu ? "dept-icu" : data.departmentId,
          admissionDate: todayStr(),
          diagnosis: data.diagnosis,
          status: "admitted",
          marOrders: [],
          progressNotes: [
            {
              id: makeId("pn"),
              timestamp: nowStamp(),
              authorName: prev.currentUser.name,
              authorRole: "طبيب",
              note: `تم تنويم المريض بالسرير ${bed?.bedNumber ?? ""} — التشخيص: ${data.diagnosis}`,
            },
          ],
          icuMetrics: isIcu
            ? {
                ventilatorMode: "Room Air / Monitor",
                fio2Percent: 21,
                peep: 0,
                gcsScore: 15,
                intakeMl: 500,
                outputMl: 450,
                heartRate: 82,
                mapPressure: 86,
                spO2: 98,
                alertLevel: "stable",
              }
            : undefined,
        };
        return {
          ...prev,
          admissions: [adm, ...prev.admissions],
          beds: prev.beds.map((b) =>
            b.id === data.bedId ? { ...b, status: "occupied", currentAdmissionId: adm.id } : b
          ),
          auditLogs: appendAudit(
            prev,
            isIcu ? "العناية المركزة" : "الأقسام الداخلية",
            "دخول مريض (Admission)",
            `${adm.admissionNumber} — ${pat?.fullName ?? ""} • سرير ${bed?.bedNumber ?? ""}`
          ),
        };
      });
      notify("success", "تم تنويم المريض وتخصيص السرير بنجاح");
    },
    [notify]
  );

  const dischargeAdmission: HisContextValue["dischargeAdmission"] = useCallback(
    (admissionId, summary) => {
      setState((prev) => {
        const target = prev.admissions.find((a) => a.id === admissionId);
        const bed = prev.beds.find((b) => b.id === target?.bedId);
        const pat = prev.patients.find((p) => p.id === target?.patientId);

        let nextInvoices = prev.invoices;
        if (target && bed) {
          const start = new Date(target.admissionDate).getTime();
          const end = new Date(todayStr()).getTime();
          const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) || 1);
          const stayInv = buildAutoInvoice(prev, {
            patientId: target.patientId,
            doctorId: target.attendingDoctorId,
            departmentName: bed.wardType === "icu" || bed.wardType === "nicu" ? "العناية المركزة (ICU)" : "الأقسام الداخلية (IPD)",
            items: [
              {
                serviceName: `إقامة داخلية (${days} يوم — ${bed.wardName} / سرير ${bed.bedNumber})`,
                category: "إقامة",
                quantity: days,
                unitPrice: bed.dailyRate,
                total: days * bed.dailyRate,
              },
            ],
          });
          nextInvoices = [stayInv, ...prev.invoices];
        }

        return {
          ...prev,
          admissions: prev.admissions.map((a) =>
            a.id === admissionId
              ? { ...a, status: "discharged", dischargeDate: todayStr(), dischargeSummary: summary }
              : a
          ),
          beds: prev.beds.map((b) =>
            b.id === target?.bedId ? { ...b, status: "cleaning", currentAdmissionId: undefined } : b
          ),
          invoices: nextInvoices,
          auditLogs: appendAudit(
            prev,
            "الأقسام الداخلية",
            "خروج مريض (Discharge)",
            `${target?.admissionNumber ?? ""} (${pat?.fullName ?? ""}) — إصدار فاتورة الإقامة وتحويل السرير للتعقيم`
          ),
        };
      });
      notify("success", "تم تسجيل خروج المريض بنجاح", "تم إصدار فاتورة الإقامة بالخزنة وتحويل السرير للتعقيم.");
    },
    [notify]
  );

  const transferAdmissionBed: HisContextValue["transferAdmissionBed"] = useCallback(
    (admissionId, newBedId) => {
      setState((prev) => {
        const target = prev.admissions.find((a) => a.id === admissionId);
        const newBed = prev.beds.find((b) => b.id === newBedId);
        if (!target || !newBed || newBed.status !== "available") return prev;
        const oldBed = prev.beds.find((b) => b.id === target.bedId);
        const pat = prev.patients.find((p) => p.id === target.patientId);
        return {
          ...prev,
          admissions: prev.admissions.map((a) =>
            a.id === admissionId ? { ...a, bedId: newBedId } : a
          ),
          beds: prev.beds.map((b) => {
            if (b.id === target.bedId) {
              return { ...b, status: "cleaning", currentAdmissionId: undefined };
            }
            if (b.id === newBedId) {
              return { ...b, status: "occupied", currentAdmissionId: admissionId };
            }
            return b;
          }),
          auditLogs: appendAudit(
            prev,
            "الأقسام الداخلية",
            "نقل سرير مريض (Bed Transfer)",
            `نقل المريض (${pat?.fullName ?? ""}) من السرير ${oldBed?.bedNumber ?? ""} إلى السرير ${newBed.bedNumber} (${newBed.wardName})`
          ),
        };
      });
      notify("success", "تم نقل المريض للسرير الجديد بنجاح", "تم تحويل السرير السابق لحالة التعقيم تلقائياً.");
    },
    [notify]
  );

  const toggleMarOrder: HisContextValue["toggleMarOrder"] = useCallback((admissionId, marId) => {
    setState((prev) => {
      const adm = prev.admissions.find((a) => a.id === admissionId);
      const mar = adm?.marOrders.find((m) => m.id === marId);
      const nextAdmin = !mar?.administered;
      return {
        ...prev,
        admissions: prev.admissions.map((a) =>
          a.id === admissionId
            ? {
                ...a,
                marOrders: a.marOrders.map((m) =>
                  m.id === marId
                    ? {
                        ...m,
                        administered: !m.administered,
                        administeredBy: !m.administered ? prev.currentUser.name : undefined,
                        administeredAt: !m.administered ? nowStamp().slice(11) : undefined,
                      }
                    : m
                ),
              }
            : a
        ),
        auditLogs: appendAudit(
          prev,
          "التمريض الداخلي (MAR)",
          nextAdmin ? "تأكيد إعطاء جرعة" : "إلغاء علامة جرعة",
          `${adm?.admissionNumber ?? ""} — ${mar?.drugName ?? ""}`
        ),
      };
    });
  }, []);

  const addMarOrder: HisContextValue["addMarOrder"] = useCallback(
    (admissionId, drugName, dose, scheduleTime) => {
      setState((prev) => ({
        ...prev,
        admissions: prev.admissions.map((a) =>
          a.id === admissionId
            ? {
                ...a,
                marOrders: [...a.marOrders, { id: makeId("mar"), drugName, dose, scheduleTime, administered: false }],
              }
            : a
        ),
      }));
      notify("success", "تمت إضافة جرعة دوائية لخطة التمريض (MAR)");
    },
    [notify]
  );

  const addProgressNote: HisContextValue["addProgressNote"] = useCallback(
    (admissionId, note, authorRole) => {
      setState((prev) => ({
        ...prev,
        admissions: prev.admissions.map((a) =>
          a.id === admissionId
            ? {
                ...a,
                progressNotes: [
                  { id: makeId("pn"), timestamp: nowStamp(), authorName: prev.currentUser.name, authorRole, note },
                  ...a.progressNotes,
                ],
              }
            : a
        ),
      }));
      notify("success", "تمت إضافة ملاحظة المرور اليومي");
    },
    [notify]
  );

  const updateBedStatus: HisContextValue["updateBedStatus"] = useCallback(
    (bedId, status) => {
      setState((prev) => ({
        ...prev,
        beds: prev.beds.map((b) => (b.id === bedId ? { ...b, status } : b)),
      }));
      notify("info", "تم تحديث حالة السرير");
    },
    [notify]
  );

  const updateIcuMetrics: HisContextValue["updateIcuMetrics"] = useCallback(
    (admissionId, metrics) => {
      setState((prev) => ({
        ...prev,
        admissions: prev.admissions.map((a) =>
          a.id === admissionId && a.icuMetrics
            ? { ...a, icuMetrics: { ...a.icuMetrics, ...metrics } }
            : a
        ),
      }));
      notify("success", "تم تحديث قراءات جهاز العناية المركزة");
    },
    [notify]
  );

  const scheduleSurgery: HisContextValue["scheduleSurgery"] = useCallback(
    (data) => {
      setState((prev) => {
        const surgeryNumber = nextSequentialCode(
          prev.surgeries.map((s) => s.surgeryNumber),
          "OR-2026-",
          112
        );
        const srg: SurgeryCase = {
          ...data,
          id: makeId("srg"),
          surgeryNumber,
          status: "scheduled",
          preOpChecklist: {
            consentSigned: false,
            fastingConfirmed: false,
            labsReviewed: false,
            siteMarked: false,
            anesthesiaCleared: false,
            bloodTyped: false,
          },
        };
        return {
          ...prev,
          surgeries: [srg, ...prev.surgeries],
          auditLogs: appendAudit(prev, "غرف العمليات", "جدولة عملية جراحية", `${srg.surgeryNumber} — ${srg.procedureName}`),
        };
      });
      notify("success", "تم حجز غرفة العمليات وجدولة الجراحة بنجاح");
    },
    [notify]
  );

  const updateSurgeryStatus: HisContextValue["updateSurgeryStatus"] = useCallback(
    (surgeryId, status, postOpNotes) => {
      let billedOnComplete = false;
      setState((prev) => {
        const target = prev.surgeries.find((s) => s.id === surgeryId);
        let nextInvoices = prev.invoices;
        if (target && status === "completed" && target.status !== "completed" && target.estimatedFee > 0) {
          billedOnComplete = true;
          const srgInv = buildAutoInvoice(prev, {
            patientId: target.patientId,
            doctorId: target.surgeonId,
            departmentName: `غرف العمليات (${target.orRoom})`,
            items: [
              {
                serviceName: `عملية جراحية (${target.surgeryNumber}): ${target.procedureName}`,
                category: "عمليات",
                quantity: 1,
                unitPrice: target.estimatedFee,
                total: target.estimatedFee,
              },
            ],
          });
          nextInvoices = [srgInv, ...prev.invoices];
        }
        return {
          ...prev,
          surgeries: prev.surgeries.map((s) =>
            s.id === surgeryId ? { ...s, status, ...(postOpNotes !== undefined ? { postOpNotes } : {}) } : s
          ),
          invoices: nextInvoices,
          auditLogs: appendAudit(
            prev,
            "غرف العمليات",
            "تحديث حالة عملية جراحية",
            `${target?.surgeryNumber ?? surgeryId} ← ${status}`
          ),
        };
      });
      notify(
        "success",
        "تم تحديث حالة العملية الجراحية",
        billedOnComplete ? "تم إصدار فاتورة العملية تلقائياً في الخزنة والحسابات." : undefined
      );
    },
    [notify]
  );

  const toggleSurgeryChecklist: HisContextValue["toggleSurgeryChecklist"] = useCallback((surgeryId, key) => {
    setState((prev) => ({
      ...prev,
      surgeries: prev.surgeries.map((s) =>
        s.id === surgeryId
          ? { ...s, preOpChecklist: { ...s.preOpChecklist, [key]: !s.preOpChecklist[key] } }
          : s
      ),
    }));
  }, []);

  const createLabOrder: HisContextValue["createLabOrder"] = useCallback(
    (data) => {
      setState((prev) => {
        const orderNumber = nextSequentialCode(
          prev.labOrders.map((l) => l.orderNumber),
          "LAB-2026-",
          501
        );
        const seqDigits = orderNumber.split("-").pop() ?? "501";
        const order: LabOrder = {
          id: makeId("lab"),
          orderNumber,
          barcode: `${todayStr().replace(/-/g, "")}${seqDigits}`,
          patientId: data.patientId,
          doctorId: data.doctorId,
          source: data.source,
          createdAt: nowStamp(),
          priority: data.priority,
          status: "ordered",
          tests: data.tests.map((t) => ({ ...t, id: makeId("lt"), value: "", flag: "pending" })),
        };
        const labInv = buildAutoInvoice(prev, {
          patientId: data.patientId,
          doctorId: data.doctorId,
          departmentName: "المعمل المركزي (LIS)",
          items: data.tests.map((t) => ({
            serviceName: `تحليل معملي: ${t.testName}`,
            category: "معمل",
            quantity: 1,
            unitPrice: t.price,
            total: t.price,
          })),
        });
        return {
          ...prev,
          labOrders: [order, ...prev.labOrders],
          invoices: [labInv, ...prev.invoices],
          auditLogs: appendAudit(
            prev,
            "المعمل (LIS)",
            "إصدار طلب تحاليل",
            `${order.orderNumber} (${order.tests.length} تحاليل) + فاتورة تلقائية`
          ),
        };
      });
      notify("success", "تم إنشاء طلب المعمل وتوليد الباركود بنجاح", "تم إصدار فاتورة التحاليل بالخزنة تلقائياً.");
    },
    [notify]
  );

  const updateLabOrderStatus: HisContextValue["updateLabOrderStatus"] = useCallback(
    (orderId, status) => {
      setState((prev) => {
        const target = prev.labOrders.find((o) => o.id === orderId);
        return {
          ...prev,
          labOrders: prev.labOrders.map((o) => (o.id === orderId ? { ...o, status } : o)),
          auditLogs: appendAudit(
            prev,
            "المعمل (LIS)",
            "تحديث حالة عينة",
            `${target?.orderNumber ?? orderId} ← ${status}`
          ),
        };
      });
      notify("info", "تم تحديث حالة عينة المعمل");
    },
    [notify]
  );

  const saveLabResults: HisContextValue["saveLabResults"] = useCallback(
    (orderId, tests, verify) => {
      setState((prev) => {
        const target = prev.labOrders.find((o) => o.id === orderId);
        return {
          ...prev,
          labOrders: prev.labOrders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  tests,
                  status: verify ? "completed" : "in_progress",
                  verifiedBy: verify ? prev.currentUser.name : o.verifiedBy,
                  verifiedAt: verify ? nowStamp() : o.verifiedAt,
                }
              : o
          ),
          auditLogs: verify
            ? appendAudit(
                prev,
                "المعمل (LIS)",
                "اعتماد نتائج تحاليل",
                `اعتماد ${target?.orderNumber ?? orderId} وإظهارها بملف المريض والطبيب`
              )
            : prev.auditLogs,
        };
      });
      notify("success", verify ? "تم اعتماد النتائج ونشرها في ملف المريض والطبيب" : "تم حفظ مسودة النتائج");
    },
    [notify]
  );

  const createRadiologyOrder: HisContextValue["createRadiologyOrder"] = useCallback(
    (data) => {
      setState((prev) => {
        const orderNumber = nextSequentialCode(
          prev.radiologyOrders.map((r) => r.orderNumber),
          "RAD-2026-",
          201
        );
        const order: RadiologyOrder = {
          id: makeId("rad"),
          orderNumber,
          ...data,
          createdAt: nowStamp(),
          status: "ordered",
        };
        const radInv = buildAutoInvoice(prev, {
          patientId: data.patientId,
          doctorId: data.doctorId,
          departmentName: "الأشعة التشخيصية (RIS)",
          items: [
            {
              serviceName: `فحص أشعة (${data.modality}): ${data.studyName}`,
              category: "أشعة",
              quantity: 1,
              unitPrice: data.price,
              total: data.price,
            },
          ],
        });
        return {
          ...prev,
          radiologyOrders: [order, ...prev.radiologyOrders],
          invoices: [radInv, ...prev.invoices],
          auditLogs: appendAudit(
            prev,
            "الأشعة (RIS)",
            "طلب فحص أشعة",
            `${order.orderNumber} — ${order.studyName}`
          ),
        };
      });
      notify("success", "تم إرسال طلب الأشعة بنجاح", "أُصدرت فاتورة الفحص بالخزنة تلقائياً.");
    },
    [notify]
  );

  const updateRadiologyStatus: HisContextValue["updateRadiologyStatus"] = useCallback(
    (orderId, status) => {
      setState((prev) => {
        const target = prev.radiologyOrders.find((r) => r.id === orderId);
        return {
          ...prev,
          radiologyOrders: prev.radiologyOrders.map((o) => (o.id === orderId ? { ...o, status } : o)),
          auditLogs: appendAudit(
            prev,
            "الأشعة (RIS)",
            "تحديث حالة فحص",
            `${target?.orderNumber ?? orderId} ← ${status}`
          ),
        };
      });
      notify("info", "تم تحديث حالة فحص الأشعة");
    },
    [notify]
  );

  const saveRadiologyReport: HisContextValue["saveRadiologyReport"] = useCallback(
    (orderId, findings, impression) => {
      setState((prev) => {
        const target = prev.radiologyOrders.find((r) => r.id === orderId);
        return {
          ...prev,
          radiologyOrders: prev.radiologyOrders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: "reported",
                  reportFindings: findings,
                  reportImpression: impression,
                  radiologistName: prev.currentUser.name,
                  reportedAt: nowStamp(),
                }
              : o
          ),
          auditLogs: appendAudit(
            prev,
            "الأشعة (RIS)",
            "اعتماد تقرير أشعة",
            `اعتماد التقرير ${target?.orderNumber ?? orderId} (${target?.studyName ?? ""})`
          ),
        };
      });
      notify("success", "تم اعتماد تقرير الأشعة وإرساله لملف المريض");
    },
    [notify]
  );

  const dispenseOrder: HisContextValue["dispenseOrder"] = useCallback(
    (orderId) => {
      setState((prev) => {
        const target = prev.dispenseOrders.find((d) => d.id === orderId);
        if (!target || target.status === "dispensed") return prev;

        const updatedDrugs = prev.drugs.map((drug) => {
          const matchCount = target.items.filter(
            (i) => i.drugId === drug.id || i.drugName.toLowerCase() === drug.brandName.toLowerCase()
          ).length;
          return matchCount > 0 ? { ...drug, stockQty: Math.max(0, drug.stockQty - matchCount) } : drug;
        });

        const pharmInvoice = buildAutoInvoice(prev, {
          patientId: target.patientId,
          doctorId: target.doctorId,
          departmentName: "الصيدلية الإكلينيكية",
          items: target.items.map((item) => {
            const drug = prev.drugs.find((d) => d.id === item.drugId || d.brandName === item.drugName);
            const price = drug?.unitPrice ?? 85;
            return {
              serviceName: `صرف دواء: ${item.drugName} (${item.dosage})`,
              category: "صيدلية",
              quantity: 1,
              unitPrice: price,
              total: price,
            };
          }),
        });

        return {
          ...prev,
          drugs: updatedDrugs,
          dispenseOrders: prev.dispenseOrders.map((d) =>
            d.id === orderId
              ? { ...d, status: "dispensed", dispensedBy: prev.currentUser.name, dispensedAt: nowStamp() }
              : d
          ),
          invoices: [pharmInvoice, ...prev.invoices],
          auditLogs: appendAudit(
            prev,
            "الصيدلية",
            "صرف روشتة إلكترونية",
            `${target.rxNumber} — خصم من المخزن وإصدار فاتورة ${pharmInvoice.invoiceNumber}`
          ),
        };
      });
      notify("success", "تم صرف الروشتة بنجاح", "تم خصم الكميات من المخزن وإصدار فاتورة الصيدلية بالخزنة.");
    },
    [notify]
  );

  const createDirectDispense: HisContextValue["createDirectDispense"] = useCallback(
    (patientId, items) => {
      if (items.length === 0) return;
      setState((prev) => {
        const totalAmount = items.reduce((acc, item) => {
          const drug = prev.drugs.find((d) => d.id === item.drugId || d.brandName === item.drugName);
          return acc + (drug?.unitPrice ?? 85);
        }, 0);
        const rxNumber = nextSequentialCode(
          prev.dispenseOrders.map((d) => d.rxNumber),
          "RX-2026-",
          801
        );
        const updatedDrugs = prev.drugs.map((drug) => {
          const matchCount = items.filter((i) => i.drugId === drug.id).length;
          return matchCount > 0 ? { ...drug, stockQty: Math.max(0, drug.stockQty - matchCount) } : drug;
        });
        const pharmInvoice = buildAutoInvoice(prev, {
          patientId,
          departmentName: "الصيدلية الإكلينيكية (صرف مباشر)",
          items: items.map((item) => {
            const drug = prev.drugs.find((d) => d.id === item.drugId);
            const price = drug?.unitPrice ?? 85;
            return {
              serviceName: `صرف مباشر: ${item.drugName}`,
              category: "صيدلية",
              quantity: 1,
              unitPrice: price,
              total: price,
            };
          }),
        });
        return {
          ...prev,
          drugs: updatedDrugs,
          dispenseOrders: [
            {
              id: makeId("dsp"),
              rxNumber,
              patientId,
              doctorId: prev.currentUser.doctorId ?? "st-doc-1",
              createdAt: nowStamp(),
              status: "dispensed",
              items,
              totalAmount,
              dispensedBy: prev.currentUser.name,
              dispensedAt: nowStamp(),
            },
            ...prev.dispenseOrders,
          ],
          invoices: [pharmInvoice, ...prev.invoices],
          auditLogs: appendAudit(
            prev,
            "الصيدلية",
            "صرف دواء مباشر",
            `${rxNumber} — ${items.length} أصناف • فاتورة ${pharmInvoice.invoiceNumber}`
          ),
        };
      });
      notify("success", "تم الصرف المباشر وإصدار الفاتورة بنجاح");
    },
    [notify]
  );

  const restockDrug: HisContextValue["restockDrug"] = useCallback(
    (drugId, addQty) => {
      setState((prev) => {
        const drug = prev.drugs.find((d) => d.id === drugId);
        return {
          ...prev,
          drugs: prev.drugs.map((d) => (d.id === drugId ? { ...d, stockQty: d.stockQty + addQty } : d)),
          auditLogs: appendAudit(
            prev,
            "المخازن الطبية",
            "توريد رصيد دوائي",
            `إضافة ${addQty} عبوة للصنف ${drug?.brandName ?? drugId}`
          ),
        };
      });
      notify("success", "تم توريد الكمية للمخزن بنجاح");
    },
    [notify]
  );

  const addDrug: HisContextValue["addDrug"] = useCallback(
    (drug) => {
      setState((prev) => ({
        ...prev,
        drugs: [{ ...drug, id: makeId("drg") }, ...prev.drugs],
        auditLogs: appendAudit(prev, "الصيدلية", "إضافة صنف دوائي جديد", `${drug.brandName} (${drug.strength})`),
      }));
      notify("success", "تمت إضافة الصنف الدوائي بنجاح");
    },
    [notify]
  );

  const updateDrug: HisContextValue["updateDrug"] = useCallback(
    (drugId, patch) => {
      setState((prev) => {
        const target = prev.drugs.find((d) => d.id === drugId);
        const nextDrugs = prev.drugs.map((d) => (d.id === drugId ? { ...d, ...patch } : d));
        // Recalculate pending dispense orders when a drug price changes
        const nextDispense =
          patch.unitPrice !== undefined
            ? prev.dispenseOrders.map((ord) => {
                if (ord.status !== "pending") return ord;
                const totalAmount = ord.items.reduce((acc, item) => {
                  const found = nextDrugs.find(
                    (d) => d.id === item.drugId || d.brandName === item.drugName
                  );
                  return acc + (found?.unitPrice ?? 85);
                }, 0);
                return { ...ord, totalAmount };
              })
            : prev.dispenseOrders;

        return {
          ...prev,
          drugs: nextDrugs,
          dispenseOrders: nextDispense,
          auditLogs: appendAudit(
            prev,
            "الصيدلية",
            "تعديل بيانات وسعر صنف",
            `${patch.brandName ?? target?.brandName ?? drugId}${patch.unitPrice !== undefined ? ` — السعر: ${patch.unitPrice}` : ""}`
          ),
        };
      });
      notify("success", "تم تحديث بيانات الصنف وتزامن الأسعار في الروشتات المعلقة");
    },
    [notify]
  );

  const payInvoice: HisContextValue["payInvoice"] = useCallback(
    (invoiceId, amount, method) => {
      setState((prev) => {
        const target = prev.invoices.find((i) => i.id === invoiceId);
        let becamePaid = false;
        const nextInvoices = prev.invoices.map((inv) => {
          if (inv.id !== invoiceId) return inv;
          const nextPaid = Math.min(inv.patientDue, inv.paidAmount + amount);
          const nextStatus: Invoice["status"] =
            nextPaid >= inv.patientDue ? "paid" : nextPaid > 0 ? "partial" : "unpaid";
          if (nextStatus === "paid") becamePaid = true;
          return {
            ...inv,
            paidAmount: nextPaid,
            paymentMethod: method,
            status: nextStatus,
            cashierName: prev.currentUser.name,
          };
        });
        // Propagate full payment status back to linked appointment in Reception
        const nextAppointments: Appointment[] =
          becamePaid && target?.appointmentId
            ? prev.appointments.map((apt) =>
                apt.id === target.appointmentId
                  ? {
                      ...apt,
                      paymentStatus: (target.insuranceCovered > 0 ? "insurance" : "paid") as Appointment["paymentStatus"],
                    }
                  : apt
              )
            : prev.appointments;

        return {
          ...prev,
          invoices: nextInvoices,
          appointments: nextAppointments,
          auditLogs: appendAudit(
            prev,
            "الخزنة والحسابات",
            "تحصيل دفعة فاتورة",
            `تحصيل ${amount} ${prev.settings.currency} للفاتورة ${target?.invoiceNumber ?? invoiceId}`
          ),
        };
      });
      notify("success", "تم تسجيل التحصيل بنجاح", `تم استلام مبلغ ${amount} وتحديث الفاتورة وحالة الحجز.`);
    },
    [notify]
  );

  const createInvoice: HisContextValue["createInvoice"] = useCallback(
    (data) => {
      setState((prev) => {
        const pat = prev.patients.find((p) => p.id === data.patientId);
        const insCompany = pat?.insuranceCompanyId
          ? prev.insuranceCompanies.find((c) => c.id === pat.insuranceCompanyId)
          : undefined;
        const activeCoverage =
          insCompany && insCompany.status === "active" ? (pat?.insuranceCoveragePercent ?? 0) : 0;
        const subtotal = data.items.reduce((s, i) => s + i.total, 0);
        const net = Math.max(0, subtotal - data.discount);
        const insuranceCovered =
          data.paymentMethod === "insurance" || data.paymentMethod === "mixed"
            ? Math.round((net * activeCoverage) / 100)
            : 0;
        const patientDue = Math.max(0, net - insuranceCovered);
        const paid = Math.min(patientDue, data.paidAmount);
        const status: Invoice["status"] =
          paid >= patientDue ? "paid" : paid > 0 ? "partial" : "unpaid";

        const invoiceNumber = nextSequentialCode(
          prev.invoices.map((i) => i.invoiceNumber),
          "INV-2026-",
          9001
        );

        const inv: Invoice = {
          id: makeId("inv"),
          invoiceNumber,
          patientId: data.patientId,
          doctorId: data.doctorId,
          departmentName: data.departmentName,
          createdAt: nowStamp(),
          items: data.items.map((i) => ({ ...i, id: makeId("ii") })),
          subtotal,
          discount: data.discount,
          insuranceCovered,
          patientDue,
          paidAmount: paid,
          paymentMethod: data.paymentMethod,
          status,
          cashierName: prev.currentUser.name,
        };
        return {
          ...prev,
          invoices: [inv, ...prev.invoices],
          auditLogs: appendAudit(
            prev,
            "الخزنة والحسابات",
            "إصدار فاتورة جديدة",
            `${inv.invoiceNumber} — إجمالي ${subtotal} ${prev.settings.currency}`
          ),
        };
      });
      notify("success", "تم إصدار الفاتورة بنجاح");
    },
    [notify]
  );

  const addInsuranceCompany: HisContextValue["addInsuranceCompany"] = useCallback(
    (company) => {
      setState((prev) => ({
        ...prev,
        insuranceCompanies: [{ ...company, id: makeId("ins") }, ...prev.insuranceCompanies],
        auditLogs: appendAudit(prev, "التعاقدات والتأمين", "إضافة شركة تأمين", `${company.name} (${company.defaultCoveragePercent}%)`),
      }));
      notify("success", "تمت إضافة شركة التأمين والتعاقد بنجاح");
    },
    [notify]
  );

  const updateInsuranceCompany: HisContextValue["updateInsuranceCompany"] = useCallback(
    (companyId, patch) => {
      setState((prev) => {
        const target = prev.insuranceCompanies.find((c) => c.id === companyId);
        const nextCompanies = prev.insuranceCompanies.map((c) =>
          c.id === companyId ? { ...c, ...patch } : c
        );
        const nextPatients =
          patch.defaultCoveragePercent !== undefined
            ? prev.patients.map((p) =>
                p.insuranceCompanyId === companyId
                  ? { ...p, insuranceCoveragePercent: patch.defaultCoveragePercent! }
                  : p
              )
            : prev.patients;
        return {
          ...prev,
          insuranceCompanies: nextCompanies,
          patients: nextPatients,
          auditLogs: appendAudit(
            prev,
            "التعاقدات والتأمين",
            "تحديث نسب وتعاقد تأمين",
            `${patch.name ?? target?.name ?? companyId} — تغطية ${patch.defaultCoveragePercent ?? target?.defaultCoveragePercent}%`
          ),
        };
      });
      notify("success", "تم تحديث التعاقد التأميني وتزامن نسبة التغطية مع جميع المرضى المنتفعين");
    },
    [notify]
  );

  const toggleInsuranceStatus: HisContextValue["toggleInsuranceStatus"] = useCallback(
    (companyId) => {
      setState((prev) => {
        const target = prev.insuranceCompanies.find((c) => c.id === companyId);
        const nextStatus = target?.status === "active" ? "suspended" : "active";
        return {
          ...prev,
          insuranceCompanies: prev.insuranceCompanies.map((c) =>
            c.id === companyId ? { ...c, status: nextStatus } : c
          ),
          auditLogs: appendAudit(
            prev,
            "التعاقدات والتأمين",
            "تغيير حالة تعاقد",
            `${target?.name ?? companyId} ← ${nextStatus === "active" ? "ساري" : "موقوف"}`
          ),
        };
      });
      notify("info", "تم تحديث حالة التعاقد التأميني");
    },
    [notify]
  );

  const addLabService: HisContextValue["addLabService"] = useCallback(
    (service) => {
      setState((prev) => ({
        ...prev,
        labCatalog: [...prev.labCatalog, service],
        auditLogs: appendAudit(prev, "قائمة الأسعار والخدمات", "إضافة تحليل معملي", `${service.name} — ${service.price} ${prev.settings.currency}`),
      }));
      notify("success", "تمت إضافة التحليل لقائمة أسعار المعمل والعيادات");
    },
    [notify]
  );

  const updateLabServicePrice: HisContextValue["updateLabServicePrice"] = useCallback(
    (code, price) => {
      setState((prev) => {
        const target = prev.labCatalog.find((t) => t.code === code);
        return {
          ...prev,
          labCatalog: prev.labCatalog.map((t) => (t.code === code ? { ...t, price } : t)),
          auditLogs: appendAudit(prev, "قائمة الأسعار والخدمات", "تحديث سعر تحليل", `${target?.name ?? code} ← ${price} ${prev.settings.currency}`),
        };
      });
      notify("success", "تم تحديث سعر التحليل وتطبيقه فوراً على العيادات والمعمل والفواتير");
    },
    [notify]
  );

  const addRadiologyService: HisContextValue["addRadiologyService"] = useCallback(
    (service) => {
      setState((prev) => ({
        ...prev,
        radiologyCatalog: [...prev.radiologyCatalog, { ...service, id: makeId("rad-srv") }],
        auditLogs: appendAudit(prev, "قائمة الأسعار والخدمات", "إضافة فحص أشعة", `${service.studyName} — ${service.price} ${prev.settings.currency}`),
      }));
      notify("success", "تمت إضافة فحص الأشعة لقائمة الأسعار بنجاح");
    },
    [notify]
  );

  const updateRadiologyServicePrice: HisContextValue["updateRadiologyServicePrice"] = useCallback(
    (id, price) => {
      setState((prev) => {
        const target = prev.radiologyCatalog.find((r) => r.id === id);
        return {
          ...prev,
          radiologyCatalog: prev.radiologyCatalog.map((r) => (r.id === id ? { ...r, price } : r)),
          auditLogs: appendAudit(prev, "قائمة الأسعار والخدمات", "تحديث سعر فحص أشعة", `${target?.studyName ?? id} ← ${price} ${prev.settings.currency}`),
        };
      });
      notify("success", "تم تحديث سعر فحص الأشعة وتطبيقه فوراً على العيادات والأشعة والفواتير");
    },
    [notify]
  );

  const updateBedDailyRate: HisContextValue["updateBedDailyRate"] = useCallback(
    (bedId, dailyRate) => {
      setState((prev) => {
        const bed = prev.beds.find((b) => b.id === bedId);
        return {
          ...prev,
          beds: prev.beds.map((b) => (b.id === bedId ? { ...b, dailyRate } : b)),
          auditLogs: appendAudit(prev, "قائمة الأسعار والخدمات", "تحديث سعر إقامة سرير", `${bed?.bedNumber ?? bedId} ← ${dailyRate} ${prev.settings.currency}/يوم`),
        };
      });
      notify("success", "تم تحديث تسعيرة السرير اليومية وتطبيقها على الداخلي وفواتير الخروج");
    },
    [notify]
  );

  const addBed: HisContextValue["addBed"] = useCallback(
    (bed) => {
      setState((prev) => ({
        ...prev,
        beds: [...prev.beds, { ...bed, id: makeId("bed"), status: "available" }],
        auditLogs: appendAudit(
          prev,
          "الأقسام الداخلية والأسرة",
          "إضافة سرير جديد",
          `إضافة السرير ${bed.bedNumber} — ${bed.wardName} (${bed.floor}) بسعر ${bed.dailyRate} ${prev.settings.currency}/يوم`
        ),
      }));
      notify("success", `تمت إضافة السرير ${bed.bedNumber} بنجاح`);
    },
    [notify]
  );

  const deleteBed: HisContextValue["deleteBed"] = useCallback(
    (bedId) => {
      let blocked = false;
      setState((prev) => {
        const target = prev.beds.find((b) => b.id === bedId);
        if (!target) return prev;
        if (target.status === "occupied") {
          blocked = true;
          return prev;
        }
        return {
          ...prev,
          beds: prev.beds.filter((b) => b.id !== bedId),
          auditLogs: appendAudit(
            prev,
            "الأقسام الداخلية والأسرة",
            "حذف سرير",
            `حذف السرير ${target.bedNumber} (${target.wardName})`
          ),
        };
      });
      if (blocked) {
        notify("warning", "لا يمكن حذف سرير مشغول بمريض حالياً", "قم بتسجيل خروج المريض أو نقله لسرير آخر أولاً.");
      } else {
        notify("info", "تم حذف السرير من خريطة المستشفى");
      }
    },
    [notify]
  );

  const addStaffMember: HisContextValue["addStaffMember"] = useCallback(
    (member) => {
      setState((prev) => ({
        ...prev,
        staff: [{ ...member, id: makeId("st") }, ...prev.staff],
        auditLogs: appendAudit(prev, "الموارد البشرية", "إضافة موظف/طبيب", `${member.name} — ${member.jobTitle}`),
      }));
      notify("success", "تمت إضافة العضو الجديد لطاقم المستشفى");
    },
    [notify]
  );

  const updateStaffMember: HisContextValue["updateStaffMember"] = useCallback(
    (staffId, patch) => {
      setState((prev) => {
        const target = prev.staff.find((s) => s.id === staffId);
        return {
          ...prev,
          staff: prev.staff.map((s) => (s.id === staffId ? { ...s, ...patch } : s)),
          auditLogs: appendAudit(
            prev,
            "الموارد البشرية",
            "تعديل بيانات موظف/طبيب",
            `${patch.name ?? target?.name ?? staffId}`
          ),
        };
      });
      notify("success", "تم تحديث بيانات العضو بنجاح");
    },
    [notify]
  );

  const toggleStaffAttendance: HisContextValue["toggleStaffAttendance"] = useCallback((staffId) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => {
        if (s.id !== staffId) return s;
        const next =
          s.attendanceStatus === "present"
            ? "on_leave"
            : s.attendanceStatus === "on_leave"
              ? "off_duty"
              : "present";
        return { ...s, attendanceStatus: next };
      }),
    }));
  }, []);

  const addDepartment: HisContextValue["addDepartment"] = useCallback(
    (dept) => {
      setState((prev) => ({
        ...prev,
        departments: [...prev.departments, { ...dept, id: makeId("dept") }],
        auditLogs: appendAudit(prev, "الإعدادات", "إضافة قسم/عيادة", `${dept.nameAr} (${dept.code})`),
      }));
      notify("success", "تمت إضافة القسم الجديد بنجاح");
    },
    [notify]
  );

  const deleteDepartment: HisContextValue["deleteDepartment"] = useCallback(
    (deptId) => {
      let blockedReason = "";
      setState((prev) => {
        const target = prev.departments.find((d) => d.id === deptId);
        if (!target) return prev;
        const hasActiveApts = prev.appointments.some(
          (a) => a.departmentId === deptId && a.status !== "completed" && a.status !== "cancelled"
        );
        const hasActiveAdmissions = prev.admissions.some(
          (a) => a.departmentId === deptId && a.status === "admitted"
        );
        if (hasActiveApts || hasActiveAdmissions) {
          blockedReason = "يوجد مواعيد أو حالات منوّمة نشطة على هذا القسم حالياً";
          return prev;
        }
        return {
          ...prev,
          departments: prev.departments.filter((d) => d.id !== deptId),
          auditLogs: appendAudit(
            prev,
            "الإعدادات",
            "حذف قسم/عيادة",
            `حذف القسم (${target.nameAr} - ${target.code})`
          ),
        };
      });
      if (blockedReason) {
        notify("warning", "تعذر حذف القسم حالياً", `${blockedReason} — يمكنك إيقافه مؤقتاً بدلاً من الحذف.`);
      } else {
        notify("info", "تم حذف القسم بنجاح");
      }
    },
    [notify]
  );

  const toggleDepartmentActive: HisContextValue["toggleDepartmentActive"] = useCallback(
    (deptId) => {
      setState((prev) => ({
        ...prev,
        departments: prev.departments.map((d) => (d.id === deptId ? { ...d, isActive: !d.isActive } : d)),
      }));
      notify("info", "تم تحديث حالة القسم");
    },
    [notify]
  );

  const updateDepartmentFee: HisContextValue["updateDepartmentFee"] = useCallback(
    (deptId, fee, syncDoctors = true) => {
      setState((prev) => {
        const dept = prev.departments.find((d) => d.id === deptId);
        return {
          ...prev,
          departments: prev.departments.map((d) => (d.id === deptId ? { ...d, defaultFee: fee } : d)),
          staff: syncDoctors
            ? prev.staff.map((s) =>
                s.departmentId === deptId && (s.role === "doctor" || s.role === "emergency")
                  ? { ...s, consultationFee: fee }
                  : s
              )
            : prev.staff,
          auditLogs: appendAudit(
            prev,
            "قائمة الأسعار والخدمات",
            "تحديث تسعيرة قسم/عيادة",
            `${dept?.nameAr ?? deptId} ← ${fee} ${prev.settings.currency}`
          ),
        };
      });
      notify("success", "تم تحديث تسعيرة القسم وتطبيقها فوراً على الاستقبال والأطباء");
    },
    [notify]
  );

  const updateHospitalSettings: HisContextValue["updateHospitalSettings"] = useCallback(
    (settings) => {
      setState((prev) => ({
        ...prev,
        settings,
        auditLogs: appendAudit(prev, "الإعدادات", "تحديث بيانات المستشفى", `تحديث الهوية إلى: ${settings.nameAr}`),
      }));
      notify("success", "تم حفظ إعدادات المستشفى", "تم تحديث الاسم والبيانات على جميع الروشتات والتقارير.");
    },
    [notify]
  );

  // ---- Blood Bank Actions ----
  const addBloodUnit: HisContextValue["addBloodUnit"] = useCallback(
    (unit) => {
      setState((prev) => {
        const bagNumber = nextSequentialCode(
          prev.bloodUnits.map((b) => b.bagNumber),
          "BB-2026-",
          401
        );
        const created: BloodUnit = { ...unit, id: makeId("bb"), bagNumber, status: "available" };
        return {
          ...prev,
          bloodUnits: [created, ...prev.bloodUnits],
          auditLogs: appendAudit(prev, "بنك الدم", "تسجيل كيس دم جديد", `${bagNumber} — فصيلة ${unit.bloodGroup} (${unit.component})`),
        };
      });
      notify("success", "تم تسجيل كيس الدم وإضافته للرصيد المتاح");
    },
    [notify]
  );

  const createBloodRequest: HisContextValue["createBloodRequest"] = useCallback(
    (req) => {
      setState((prev) => {
        const requestNumber = nextSequentialCode(
          prev.bloodRequests.map((r) => r.requestNumber),
          "BRQ-2026-",
          101
        );
        const created: BloodRequest = {
          ...req,
          id: makeId("bbr"),
          requestNumber,
          status: "requested",
          createdAt: nowStamp(),
        };
        const pat = prev.patients.find((p) => p.id === req.patientId);
        return {
          ...prev,
          bloodRequests: [created, ...prev.bloodRequests],
          auditLogs: appendAudit(
            prev,
            "بنك الدم",
            "طلب صرف دم / توافق",
            `${requestNumber} للمريض ${pat?.fullName ?? ""} (${req.bloodGroup})`
          ),
        };
      });
      notify("warning", "تم إرسال طلب الدم إلى بنك الدم لعمل التوافق (Cross-Match)");
    },
    [notify]
  );

  const updateBloodRequestStatus: HisContextValue["updateBloodRequestStatus"] = useCallback(
    (reqId, status, bagNumber) => {
      setState((prev) => {
        const target = prev.bloodRequests.find((r) => r.id === reqId);
        if (!target) return prev;
        const matchedBag =
          bagNumber ??
          target.assignedBagNumber ??
          prev.bloodUnits.find((b) => b.bloodGroup === target.bloodGroup && b.status === "available")
            ?.bagNumber;

        const nextUnits = prev.bloodUnits.map((u) => {
          if (u.bagNumber !== matchedBag) return u;
          if (status === "cross_matched") return { ...u, status: "reserved" as const };
          if (status === "issued") return { ...u, status: "issued" as const };
          if (status === "cancelled") return { ...u, status: "available" as const };
          return u;
        });

        const nextInvoices = [...prev.invoices];
        if (status === "issued" && target.status !== "issued") {
          const unitFee = 850 * target.unitsRequested;
          nextInvoices.unshift(
            buildAutoInvoice(prev, {
              patientId: target.patientId,
              doctorId: target.doctorId,
              departmentName: "بنك الدم المركزي",
              items: [
                {
                  serviceName: `صرف وتوافق دم (${target.bloodGroup} — ${target.component})`,
                  category: "بنك دم",
                  quantity: target.unitsRequested,
                  unitPrice: 850,
                  total: unitFee,
                },
              ],
              paymentStatus: "unpaid",
            })
          );
        }

        return {
          ...prev,
          bloodUnits: nextUnits,
          invoices: nextInvoices,
          bloodRequests: prev.bloodRequests.map((r) =>
            r.id === reqId ? { ...r, status, assignedBagNumber: matchedBag } : r
          ),
          auditLogs: appendAudit(
            prev,
            "بنك الدم",
            status === "issued" ? "صرف كيس دم وإصدار فاتورة" : "تحديث حالة طلب دم",
            `${target.requestNumber} → ${status} ${matchedBag ? `(${matchedBag})` : ""}`
          ),
        };
      });
      notify("success", status === "issued" ? "تم صرف الدم وخصم الكيس وإصدار الفاتورة" : "تم تحديث حالة طلب بنك الدم");
    },
    [notify]
  );

  // ---- Medical Supplies & Procurement Actions ----
  const addMedicalSupply: HisContextValue["addMedicalSupply"] = useCallback(
    (item) => {
      setState((prev) => ({
        ...prev,
        medicalSupplies: [{ ...item, id: makeId("sup") }, ...prev.medicalSupplies],
        auditLogs: appendAudit(prev, "المخازن الطبية", "إضافة مستلزم طبي", `${item.nameAr} (${item.sku})`),
      }));
      notify("success", "تمت إضافة الصنف إلى المخزن الطبي بنجاح");
    },
    [notify]
  );

  const createRequisition: HisContextValue["createRequisition"] = useCallback(
    (data) => {
      setState((prev) => {
        const supply = prev.medicalSupplies.find((s) => s.id === data.supplyId);
        if (!supply) return prev;
        const reqNumber = nextSequentialCode(
          prev.requisitions.map((r) => r.reqNumber),
          "REQ-2026-",
          201
        );
        const created: DepartmentRequisition = {
          id: makeId("req"),
          reqNumber,
          departmentName: data.departmentName,
          requestedBy: prev.currentUser.name,
          supplyId: supply.id,
          supplyName: supply.nameAr,
          quantity: data.quantity,
          status: "pending",
          createdAt: nowStamp(),
        };
        return {
          ...prev,
          requisitions: [created, ...prev.requisitions],
          auditLogs: appendAudit(prev, "المخازن الطبية", "طلب صرف قسم", `${reqNumber} — ${data.departmentName} (${data.quantity} ${supply.unit})`),
        };
      });
      notify("success", "تم تسجيل طلب الصرف للقسم");
    },
    [notify]
  );

  const fulfillRequisition: HisContextValue["fulfillRequisition"] = useCallback(
    (reqId) => {
      setState((prev) => {
        const req = prev.requisitions.find((r) => r.id === reqId);
        if (!req || req.status === "fulfilled") return prev;
        return {
          ...prev,
          requisitions: prev.requisitions.map((r) =>
            r.id === reqId ? { ...r, status: "fulfilled" } : r
          ),
          medicalSupplies: prev.medicalSupplies.map((s) =>
            s.id === req.supplyId ? { ...s, stockQty: Math.max(0, s.stockQty - req.quantity) } : s
          ),
          stockMovements: [
            {
              id: makeId("mv"),
              supplyId: req.supplyId,
              supplyName: req.supplyName,
              type: "out" as const,
              quantity: req.quantity,
              reference: req.reqNumber,
              party: req.departmentName,
              performedBy: prev.currentUser.name,
              timestamp: nowStamp(),
              notes: `صرف داخلي بطلب ${req.requestedBy}`,
            },
            ...prev.stockMovements,
          ],
          auditLogs: appendAudit(prev, "المخازن الطبية", "تنفيذ إذن صرف", `صرف ${req.quantity} من ${req.supplyName} إلى ${req.departmentName}`),
        };
      });
      notify("success", "تم صرف الطلب وخصم الكمية من رصيد المخزن");
    },
    [notify]
  );

  const createPurchaseOrder: HisContextValue["createPurchaseOrder"] = useCallback(
    (data) => {
      setState((prev) => {
        const supply = prev.medicalSupplies.find((s) => s.id === data.supplyId);
        if (!supply) return prev;
        const poNumber = nextSequentialCode(
          prev.purchaseOrders.map((p) => p.poNumber),
          "PO-2026-",
          701
        );
        const created: PurchaseOrder = {
          id: makeId("po"),
          poNumber,
          supplier: data.supplier || supply.supplier,
          supplyId: supply.id,
          supplyName: supply.nameAr,
          quantity: data.quantity,
          totalCost: data.quantity * supply.unitCost,
          status: "ordered",
          createdAt: todayStr(),
          expectedDate: data.expectedDate,
        };
        return {
          ...prev,
          purchaseOrders: [created, ...prev.purchaseOrders],
          auditLogs: appendAudit(prev, "المشتريات", "إصدار أمر شراء (PO)", `${poNumber} — ${supply.nameAr} × ${data.quantity}`),
        };
      });
      notify("success", "تم إصدار أمر الشراء وإرساله للمورد");
    },
    [notify]
  );

  const receivePurchaseOrder: HisContextValue["receivePurchaseOrder"] = useCallback(
    (poId) => {
      setState((prev) => {
        const po = prev.purchaseOrders.find((p) => p.id === poId);
        if (!po || po.status === "received") return prev;
        return {
          ...prev,
          purchaseOrders: prev.purchaseOrders.map((p) =>
            p.id === poId ? { ...p, status: "received" } : p
          ),
          medicalSupplies: prev.medicalSupplies.map((s) =>
            s.id === po.supplyId ? { ...s, stockQty: s.stockQty + po.quantity } : s
          ),
          stockMovements: [
            {
              id: makeId("mv"),
              supplyId: po.supplyId,
              supplyName: po.supplyName,
              type: "in" as const,
              quantity: po.quantity,
              reference: po.poNumber,
              party: po.supplier,
              performedBy: prev.currentUser.name,
              timestamp: nowStamp(),
              notes: "استلام أمر شراء رسمي",
            },
            ...prev.stockMovements,
          ],
          auditLogs: appendAudit(prev, "المخازن الطبية", "استلام أمر شراء", `توريد ${po.quantity} من ${po.supplyName} (${po.poNumber})`),
        };
      });
      notify("success", "تم استلام التوريد وإضافة الكمية لرصيد المخزن");
    },
    [notify]
  );

  // ---- Biomedical Equipment & CSSD Actions ----
  const addEquipment: HisContextValue["addEquipment"] = useCallback(
    (eq) => {
      setState((prev) => ({
        ...prev,
        equipment: [{ ...eq, id: makeId("eq") }, ...prev.equipment],
        auditLogs: appendAudit(prev, "الهندسة الطبية", "تسجيل جهاز طبي", `${eq.assetCode} — ${eq.name}`),
      }));
      notify("success", "تمت إضافة الجهاز الطبي لسجل الأصول");
    },
    [notify]
  );

  const updateEquipmentStatus: HisContextValue["updateEquipmentStatus"] = useCallback(
    (eqId, status, notes) => {
      setState((prev) => ({
        ...prev,
        equipment: prev.equipment.map((e) =>
          e.id === eqId ? { ...e, status, ...(notes !== undefined ? { notes } : {}) } : e
        ),
        auditLogs: appendAudit(prev, "الهندسة الطبية", "تحديث حالة جهاز طبي", `${eqId} → ${status}`),
      }));
      notify("info", "تم تحديث حالة الجهاز الطبي");
    },
    [notify]
  );

  const logEquipmentMaintenance: HisContextValue["logEquipmentMaintenance"] = useCallback(
    (eqId, nextPmDate, notes) => {
      setState((prev) => ({
        ...prev,
        equipment: prev.equipment.map((e) =>
          e.id === eqId
            ? { ...e, status: "operational", lastPmDate: todayStr(), nextPmDate, notes }
            : e
        ),
        auditLogs: appendAudit(prev, "الهندسة الطبية", "اعتماد صيانة ومعايرة جهاز", `${eqId} — الصيانة القادمة ${nextPmDate}`),
      }));
      notify("success", "تم تسجيل الصيانة وإعادة الجهاز للعمل بكفاءة");
    },
    [notify]
  );

  const addCssdCycle: HisContextValue["addCssdCycle"] = useCallback(
    (cycle) => {
      setState((prev) => {
        const cycleNumber = nextSequentialCode(
          prev.cssdCycles.map((c) => c.cycleNumber),
          "CYC-2026-",
          901
        );
        const created: CssdCycle = {
          ...cycle,
          id: makeId("cssd"),
          cycleNumber,
          timestamp: nowStamp(),
        };
        return {
          ...prev,
          cssdCycles: [created, ...prev.cssdCycles],
          auditLogs: appendAudit(prev, "التعقيم المركزي CSSD", "بدء دورة تعقيم", `${cycleNumber} — ${cycle.trayName}`),
        };
      });
      notify("success", "تم بدء دورة التعقيم المركزي وتسجيلها");
    },
    [notify]
  );

  const updateCssdStatus: HisContextValue["updateCssdStatus"] = useCallback(
    (cycleId, status, bio) => {
      setState((prev) => ({
        ...prev,
        cssdCycles: prev.cssdCycles.map((c) =>
          c.id === cycleId
            ? { ...c, status, ...(bio ? { biologicalIndicator: bio } : {}) }
            : c
        ),
      }));
      notify("success", "تم تحديث حالة دورة التعقيم");
    },
    [notify]
  );

  // ---- Physiotherapy & Rehab Actions ----
  const createPhysioPlan: HisContextValue["createPhysioPlan"] = useCallback(
    (plan) => {
      setState((prev) => {
        const planNumber = nextSequentialCode(
          prev.physioPlans.map((p) => p.planNumber),
          "PHY-2026-",
          301
        );
        const created: PhysioPlan = {
          ...plan,
          id: makeId("phy"),
          planNumber,
          completedSessions: 0,
          status: "active",
          sessions: [],
        };
        const pat = prev.patients.find((p) => p.id === plan.patientId);
        return {
          ...prev,
          physioPlans: [created, ...prev.physioPlans],
          auditLogs: appendAudit(prev, "العلاج الطبيعي", "فتح خطة تأهيل", `${planNumber} — ${pat?.fullName ?? ""} (${plan.totalSessions} جلسة)`),
        };
      });
      notify("success", "تم إنشاء خطة العلاج الطبيعي والتأهيل بنجاح");
    },
    [notify]
  );

  const recordPhysioSession: HisContextValue["recordPhysioSession"] = useCallback(
    (planId, data) => {
      setState((prev) => {
        const plan = prev.physioPlans.find((p) => p.id === planId);
        if (!plan) return prev;
        const nextCount = plan.completedSessions + 1;
        const completed = nextCount >= plan.totalSessions;
        const sessionLog = {
          id: makeId("ps"),
          sessionNumber: nextCount,
          date: todayStr(),
          therapistName: plan.therapistName,
          modalities: data.modalities,
          painBefore: data.painBefore,
          painAfter: data.painAfter,
          notes: data.notes,
        };
        const autoInv = buildAutoInvoice(prev, {
          patientId: plan.patientId,
          doctorId: plan.referringDoctorId,
          departmentName: "قسم العلاج الطبيعي والتأهيل",
          items: [
            {
              serviceName: `جلسة علاج طبيعي رقم ${nextCount} (${plan.planNumber})`,
              category: "علاج طبيعي",
              quantity: 1,
              unitPrice: plan.sessionPrice,
              total: plan.sessionPrice,
            },
          ],
          paymentStatus: "unpaid",
        });

        return {
          ...prev,
          physioPlans: prev.physioPlans.map((p) =>
            p.id === planId
              ? {
                  ...p,
                  completedSessions: nextCount,
                  status: completed ? "completed" : "active",
                  nextSessionDate: data.nextSessionDate,
                  sessions: [sessionLog, ...p.sessions],
                }
              : p
          ),
          invoices: [autoInv, ...prev.invoices],
          auditLogs: appendAudit(
            prev,
            "العلاج الطبيعي",
            "تسجيل جلسة علاج طبيعي",
            `${plan.planNumber} — جلسة ${nextCount}/${plan.totalSessions} + إصدار فاتورة`
          ),
        };
      });
      notify("success", "تم تسجيل الجلسة وإصدار فاتورة العلاج الطبيعي تلقائياً");
    },
    [notify]
  );

  // ---- Patient Attachments, Cashier Z-Report & Inpatient Diet ----
  const addPatientAttachment: HisContextValue["addPatientAttachment"] = useCallback(
    (att) => {
      setState((prev) => ({
        ...prev,
        patientAttachments: [
          {
            ...att,
            id: makeId("att"),
            uploadedBy: prev.currentUser.name,
            uploadedAt: nowStamp(),
          },
          ...prev.patientAttachments,
        ],
        auditLogs: appendAudit(prev, "سجل المرضى", "إرفاق مستند لملف مريض", `${att.title} (${att.fileName})`),
      }));
      notify("success", "تم حفظ المرفق في ملف المريض بنجاح");
    },
    [notify]
  );

  const deletePatientAttachment: HisContextValue["deletePatientAttachment"] = useCallback(
    (attId) => {
      setState((prev) => ({
        ...prev,
        patientAttachments: prev.patientAttachments.filter((a) => a.id !== attId),
      }));
      notify("info", "تم حذف المرفق");
    },
    [notify]
  );

  const addPettyCashExpense: HisContextValue["addPettyCashExpense"] = useCallback(
    (exp) => {
      setState((prev) => ({
        ...prev,
        pettyCashExpenses: [
          {
            ...exp,
            id: makeId("exp"),
            recordedBy: prev.currentUser.name,
            timestamp: nowStamp(),
          },
          ...prev.pettyCashExpenses,
        ],
        auditLogs: appendAudit(prev, "الخزنة", "تسجيل مصروف نثري", `${exp.title} — ${exp.amount} ${prev.settings.currency}`),
      }));
      notify("success", "تم تسجيل المصروف النثري وخصمه من صافي الخزنة");
    },
    [notify]
  );

  const closeCashierShift: HisContextValue["closeCashierShift"] = useCallback(
    (data) => {
      const shiftCode = nextSequentialCode(
        state.shiftClosures.map((s) => s.shiftCode),
        "ZRP-2026-",
        101
      );
      const record: CashierShiftClosure = {
        ...data,
        id: makeId("shf"),
        shiftCode,
        closedAt: nowStamp(),
        cashierName: state.currentUser.name,
      };
      setState((prev) => ({
        ...prev,
        shiftClosures: [record, ...prev.shiftClosures],
        auditLogs: appendAudit(
          prev,
          "الخزنة والحسابات",
          "إقفال وردية كاشير (Z-Report)",
          `${shiftCode} — صافي نقدي فعلي ${data.actualCountedCash} ${prev.settings.currency} (فارق: ${data.variance})`
        ),
      }));
      notify("success", `تم اعتماد إقفال الوردية (${shiftCode}) بنجاح`);
      return record;
    },
    [state.shiftClosures, state.currentUser.name, notify]
  );

  const updateAdmissionDiet: HisContextValue["updateAdmissionDiet"] = useCallback(
    (admissionId, dietaryOrder) => {
      setState((prev) => ({
        ...prev,
        admissions: prev.admissions.map((a) =>
          a.id === admissionId ? { ...a, dietaryOrder } : a
        ),
        auditLogs: appendAudit(prev, "الأقسام الداخلية", "تحديث نظام التغذية", `${admissionId} → ${dietaryOrder}`),
      }));
      notify("success", `تم تحديث أمر التغذية إلى: ${dietaryOrder}`);
    },
    [notify]
  );

  // ---- Users, Roles & Permissions Management ----
  const addSystemUser = useCallback(
    (user: Omit<SystemUser, "id" | "createdAt" | "lastLogin">) => {
      const newUser: SystemUser = {
        ...user,
        id: makeId("usr"),
        createdAt: todayStr(),
        lastLogin: "لم يسجل دخول بعد",
      };
      setState((prev) => ({
        ...prev,
        systemUsers: [newUser, ...prev.systemUsers],
        auditLogs: appendAudit(
          prev,
          "المستخدمون والصلاحيات",
          "إنشاء حساب مستخدم جديد",
          `إنشاء حساب (${newUser.fullName} - ${newUser.username}) بدور (${newUser.roleId})`
        ),
      }));
      notify("success", `تم إنشاء حساب المستخدم: ${newUser.fullName}`);
    },
    [notify]
  );

  const updateSystemUser = useCallback(
    (userId: string, patch: Partial<SystemUser>) => {
      setState((prev) => {
        const target = prev.systemUsers.find((u) => u.id === userId);
        return {
          ...prev,
          systemUsers: prev.systemUsers.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
          auditLogs: appendAudit(
            prev,
            "المستخدمون والصلاحيات",
            "تعديل بيانات مستخدم",
            `تحديث بيانات الحساب (${target?.fullName ?? userId})`
          ),
        };
      });
      notify("success", "تم تحديث بيانات المستخدم بنجاح");
    },
    [notify]
  );

  const toggleSystemUserActive = useCallback(
    (userId: string) => {
      setState((prev) => {
        const target = prev.systemUsers.find((u) => u.id === userId);
        if (!target) return prev;
        const nextActive = !target.isActive;
        return {
          ...prev,
          systemUsers: prev.systemUsers.map((u) =>
            u.id === userId ? { ...u, isActive: nextActive } : u
          ),
          auditLogs: appendAudit(
            prev,
            "المستخدمون والصلاحيات",
            nextActive ? "تفعيل حساب مستخدم" : "إيقاف حساب مستخدم",
            `${nextActive ? "إعادة تفعيل" : "تعليق"} حساب (${target.fullName} - ${target.username})`
          ),
        };
      });
      notify("info", "تم تحديث حالة الحساب");
    },
    [notify]
  );

  const resetSystemUserPassword = useCallback(
    (userId: string) => {
      const tempPass = `Aman@${Math.floor(1000 + Math.random() * 9000)}`;
      setState((prev) => {
        const target = prev.systemUsers.find((u) => u.id === userId);
        return {
          ...prev,
          auditLogs: appendAudit(
            prev,
            "المستخدمون والصلاحيات",
            "إعادة تعيين كلمة المرور",
            `إصدار كلمة مرور مؤقتة لحساب (${target?.fullName ?? userId})`
          ),
        };
      });
      notify("success", "تم إصدار كلمة مرور مؤقتة جديدة", `كلمة المرور المؤقتة: ${tempPass}`);
      return tempPass;
    },
    [notify]
  );

  const addRoleDefinition = useCallback(
    (role: Omit<RoleDefinition, "id" | "isSystemRole">) => {
      const newRole: RoleDefinition = {
        ...role,
        id: `role-${role.code.toLowerCase().replace(/[^a-z0-9]/g, "") || Date.now()}`,
        isSystemRole: false,
      };
      setState((prev) => ({
        ...prev,
        roles: [...prev.roles, newRole],
        auditLogs: appendAudit(
          prev,
          "الأمان والصلاحيات",
          "إنشاء دور وظيفي جديد",
          `إضافة الدور (${newRole.nameAr} - ${newRole.code}) بعدد ${newRole.allowedRoutes.length} شاشة`
        ),
      }));
      notify("success", `تم إنشاء الدور الجديد: ${newRole.nameAr}`);
    },
    [notify]
  );

  const updateRolePermissions = useCallback(
    (roleId: string, permissions: Partial<RolePermissions>) => {
      setState((prev) => {
        const target = prev.roles.find((r) => r.id === roleId);
        return {
          ...prev,
          roles: prev.roles.map((r) =>
            r.id === roleId ? { ...r, permissions: { ...r.permissions, ...permissions } } : r
          ),
          auditLogs: appendAudit(
            prev,
            "الأمان والصلاحيات",
            "تعديل صلاحيات دور وظيفي",
            `تحديث صلاحيات الإجراءات للدور (${target?.nameAr ?? roleId})`
          ),
        };
      });
    },
    []
  );

  const toggleRoleRoute = useCallback((roleId: string, route: string) => {
    setState((prev) => {
      const target = prev.roles.find((r) => r.id === roleId);
      if (!target) return prev;
      const exists = target.allowedRoutes.includes(route);
      const nextRoutes = exists
        ? target.allowedRoutes.filter((x) => x !== route)
        : [...target.allowedRoutes, route];
      return {
        ...prev,
        roles: prev.roles.map((r) => (r.id === roleId ? { ...r, allowedRoutes: nextRoutes } : r)),
        auditLogs: appendAudit(
          prev,
          "الأمان والصلاحيات",
          exists ? "سحب صلاحية شاشة" : "منح صلاحية شاشة",
          `${exists ? "إزالة" : "إضافة"} الوصول للمسار (${route}) للدور (${target.nameAr})`
        ),
      };
    });
  }, []);

  const setRoleRoutes = useCallback(
    (roleId: string, routes: string[]) => {
      setState((prev) => {
        const target = prev.roles.find((r) => r.id === roleId);
        return {
          ...prev,
          roles: prev.roles.map((r) => (r.id === roleId ? { ...r, allowedRoutes: routes } : r)),
          auditLogs: appendAudit(
            prev,
            "الأمان والصلاحيات",
            "تحديث شاشات الدور بالكامل",
            `تعيين ${routes.length} شاشة مسموح بها للدور (${target?.nameAr ?? roleId})`
          ),
        };
      });
      notify("success", "تم تحديث صلاحيات الشاشات للدور بنجاح");
    },
    [notify]
  );

  const deleteCustomRole = useCallback(
    (roleId: string) => {
      setState((prev) => {
        const target = prev.roles.find((r) => r.id === roleId);
        if (!target || target.isSystemRole) return prev;
        return {
          ...prev,
          roles: prev.roles.filter((r) => r.id !== roleId),
          auditLogs: appendAudit(
            prev,
            "الأمان والصلاحيات",
            "حذف دور مخصص",
            `حذف الدور المخصص (${target.nameAr})`
          ),
        };
      });
      notify("info", "تم حذف الدور المخصص");
    },
    [notify]
  );

  // ---- Pharmacy Returns, Inventory Stock Card & HR Leaves ----
  const recordDrugReturn: HisContextValue["recordDrugReturn"] = useCallback(
    (data) => {
      setState((prev) => {
        const drug = prev.drugs.find((d) => d.id === data.drugId);
        if (!drug || data.quantity <= 0) return prev;
        const maxRet = prev.pharmacyReturns.reduce((m, r) => {
          const match = r.returnNumber.match(/(\d+)$/);
          const n = match ? parseInt(match[1], 10) : 0;
          return n > m ? n : m;
        }, 0);
        const returnNumber = `RET-2026-${String(maxRet + 1).padStart(3, "0")}`;
        const refundAmount = drug.unitPrice * data.quantity;
        const entry: PharmacyReturn = {
          id: makeId("ret"),
          returnNumber,
          rxNumber: data.rxNumber?.trim() || undefined,
          drugId: drug.id,
          drugName: `${drug.brandName} ${drug.strength}`,
          quantity: data.quantity,
          refundAmount,
          reason: data.reason.trim() || "مرتجع صيدلية",
          processedBy: prev.currentUser.name,
          timestamp: nowStamp(),
        };
        return {
          ...prev,
          drugs: prev.drugs.map((d) =>
            d.id === drug.id ? { ...d, stockQty: d.stockQty + data.quantity } : d
          ),
          pharmacyReturns: [entry, ...prev.pharmacyReturns],
          auditLogs: appendAudit(
            prev,
            "الصيدلية",
            "تسجيل مرتجع دواء",
            `${returnNumber} — إرجاع ${data.quantity} × ${drug.brandName} (قيمة ${refundAmount} ${prev.settings.currency})`
          ),
        };
      });
      notify("success", "تم تسجيل مرتجع الدواء وإضافة الكمية لرصيد المخزن");
    },
    [notify]
  );

  const addDrugBatch: HisContextValue["addDrugBatch"] = useCallback(
    (drugId, batch) => {
      setState((prev) => {
        const target = prev.drugs.find((d) => d.id === drugId);
        if (!target || batch.quantity <= 0) return prev;
        const existingBatches: StockBatch[] =
          target.batches && target.batches.length > 0
            ? target.batches
            : [
                {
                  id: makeId("bat"),
                  batchNumber: target.batchNumber || "B-INIT",
                  expiryDate: target.expiryDate,
                  quantity: target.stockQty,
                  receivedDate: "2026-10-01",
                  supplier: target.supplier,
                },
              ];
        const newBatch: StockBatch = {
          ...batch,
          id: makeId("bat"),
          receivedDate: todayStr(),
          supplier: batch.supplier?.trim() || target.supplier,
        };
        const merged = [...existingBatches, newBatch].sort((a, b) =>
          a.expiryDate.localeCompare(b.expiryDate)
        );
        const earliestActive = merged.find((b) => b.quantity > 0) ?? merged[0];
        return {
          ...prev,
          drugs: prev.drugs.map((d) =>
            d.id === drugId
              ? {
                  ...d,
                  stockQty: d.stockQty + batch.quantity,
                  batchNumber: earliestActive.batchNumber,
                  expiryDate: earliestActive.expiryDate,
                  batches: merged,
                }
              : d
          ),
          auditLogs: appendAudit(
            prev,
            "الصيدلية",
            "إضافة تشغيلة دواء (Batch)",
            `${target.brandName} — تشغيلة ${batch.batchNumber} (كمية +${batch.quantity} • صلاحية ${batch.expiryDate})`
          ),
        };
      });
      notify("success", `تمت إضافة التشغيلة ${batch.batchNumber} وترتيب الصرف بنظام FEFO`);
    },
    [notify]
  );

  const addSupplyBatch: HisContextValue["addSupplyBatch"] = useCallback(
    (supplyId, batch) => {
      setState((prev) => {
        const target = prev.medicalSupplies.find((s) => s.id === supplyId);
        if (!target || batch.quantity <= 0) return prev;
        const existingBatches: StockBatch[] =
          target.batches && target.batches.length > 0
            ? target.batches
            : [
                {
                  id: makeId("sbat"),
                  batchNumber: `LOT-${target.sku}`,
                  expiryDate: "2027-08-30",
                  quantity: target.stockQty,
                  receivedDate: "2026-10-01",
                  supplier: target.supplier,
                },
              ];
        const newBatch: StockBatch = {
          ...batch,
          id: makeId("sbat"),
          receivedDate: todayStr(),
          supplier: batch.supplier?.trim() || target.supplier,
        };
        const merged = [...existingBatches, newBatch].sort((a, b) =>
          a.expiryDate.localeCompare(b.expiryDate)
        );
        const movement: StockMovement = {
          id: makeId("mv"),
          supplyId: target.id,
          supplyName: target.nameAr,
          type: "in",
          quantity: batch.quantity,
          reference: batch.batchNumber,
          party: newBatch.supplier || target.supplier,
          performedBy: prev.currentUser.name,
          timestamp: nowStamp(),
          notes: `توريد تشغيلة جديدة — صلاحية ${batch.expiryDate}`,
        };
        return {
          ...prev,
          medicalSupplies: prev.medicalSupplies.map((s) =>
            s.id === supplyId
              ? { ...s, stockQty: s.stockQty + batch.quantity, batches: merged }
              : s
          ),
          stockMovements: [movement, ...prev.stockMovements],
          auditLogs: appendAudit(
            prev,
            "المخازن الطبية",
            "إضافة تشغيلة مستلزمات (Batch)",
            `${target.nameAr} — تشغيلة ${batch.batchNumber} (كمية +${batch.quantity} • صلاحية ${batch.expiryDate})`
          ),
        };
      });
      notify("success", `تمت إضافة التشغيلة ${batch.batchNumber} لمخزن المستلزمات الطبية`);
    },
    [notify]
  );

  const adjustSupplyStock: HisContextValue["adjustSupplyStock"] = useCallback(
    (data) => {
      setState((prev) => {
        const supply = prev.medicalSupplies.find((s) => s.id === data.supplyId);
        if (!supply || data.quantity <= 0) return prev;
        const delta = data.type === "in" ? data.quantity : -data.quantity;
        const movement: StockMovement = {
          id: makeId("mv"),
          supplyId: supply.id,
          supplyName: supply.nameAr,
          type: data.type,
          quantity: data.quantity,
          reference: `ADJ-${Date.now().toString().slice(-4)}`,
          party: data.party.trim() || "تسوية جردية داخلية",
          performedBy: prev.currentUser.name,
          timestamp: nowStamp(),
          notes: data.notes?.trim() || undefined,
        };
        return {
          ...prev,
          medicalSupplies: prev.medicalSupplies.map((s) =>
            s.id === supply.id ? { ...s, stockQty: Math.max(0, s.stockQty + delta) } : s
          ),
          stockMovements: [movement, ...prev.stockMovements],
          auditLogs: appendAudit(
            prev,
            "المخازن الطبية",
            data.type === "waste" ? "تسجيل هالك مخزني" : "تسوية رصيد صنف",
            `${supply.nameAr} (${delta > 0 ? `+${delta}` : delta}) — ${data.notes || data.party}`
          ),
        };
      });
      notify("success", "تم تسجيل حركة الصنف وتحديث الرصيد بنجاح");
    },
    [notify]
  );

  const createLeaveRequest: HisContextValue["createLeaveRequest"] = useCallback(
    (data) => {
      const created: LeaveRequest = {
        ...data,
        id: makeId("lv"),
        status: "pending",
      };
      setState((prev) => ({
        ...prev,
        leaveRequests: [created, ...prev.leaveRequests],
        auditLogs: appendAudit(
          prev,
          "الموارد البشرية",
          "تقديم طلب إجازة",
          `${data.staffName} — إجازة ${data.leaveType} (${data.days} أيام: ${data.fromDate} إلى ${data.toDate})`
        ),
      }));
      notify("success", `تم تسجيل طلب الإجازة لـ ${data.staffName}`);
    },
    [notify]
  );

  const updateLeaveRequestStatus: HisContextValue["updateLeaveRequestStatus"] = useCallback(
    (leaveId, status) => {
      setState((prev) => {
        const target = prev.leaveRequests.find((l) => l.id === leaveId);
        if (!target) return prev;
        return {
          ...prev,
          leaveRequests: prev.leaveRequests.map((l) =>
            l.id === leaveId ? { ...l, status, reviewedBy: prev.currentUser.name } : l
          ),
          staff:
            status === "approved"
              ? prev.staff.map((s) =>
                  s.id === target.staffId ? { ...s, attendanceStatus: "on_leave" } : s
                )
              : prev.staff,
          auditLogs: appendAudit(
            prev,
            "الموارد البشرية",
            status === "approved" ? "اعتماد طلب إجازة" : "رفض طلب إجازة",
            `${target.staffName} — إجازة ${target.leaveType} (${target.days} يوم)`
          ),
        };
      });
      notify("info", status === "approved" ? "تم اعتماد الإجازة وتحديث حالة الموظف" : "تم رفض طلب الإجازة");
    },
    [notify]
  );

  const recordAttendancePunch: HisContextValue["recordAttendancePunch"] = useCallback(
    (staffId, type, source = "manual", deviceName) => {
      setState((prev) => {
        const member = prev.staff.find((s) => s.id === staffId);
        if (!member) return prev;
        const today = todayStr();
        const nowTime = nowStamp().slice(11); // HH:MM
        const [h, m] = nowTime.split(":").map(Number);
        const nowMins = (h || 0) * 60 + (m || 0);
        const shiftStartMins = member.shift.includes("مسائي")
          ? 16 * 60
          : member.shift.includes("ليلي")
          ? 0
          : 8 * 60;
        const shiftEndMins = member.shift.includes("مسائي")
          ? 24 * 60
          : member.shift.includes("ليلي")
          ? 8 * 60
          : 16 * 60;

        const existing = prev.attendanceLogs.find(
          (l) => l.staffId === staffId && l.date === today
        );

        let nextLogs: AttendanceLog[];
        if (existing) {
          nextLogs = prev.attendanceLogs.map((l) => {
            if (l.id !== existing.id) return l;
            if (type === "in") {
              const late = Math.max(0, nowMins - shiftStartMins);
              return {
                ...l,
                checkIn: nowTime,
                lateMinutes: late,
                source,
                deviceName: deviceName ?? l.deviceName,
                status: late > 10 ? "late" : "present",
              };
            }
            const overtime = Math.max(0, nowMins - shiftEndMins);
            return {
              ...l,
              checkOut: nowTime,
              overtimeMinutes: overtime,
              source,
              deviceName: deviceName ?? l.deviceName,
            };
          });
        } else {
          const late = type === "in" ? Math.max(0, nowMins - shiftStartMins) : 0;
          const overtime = type === "out" ? Math.max(0, nowMins - shiftEndMins) : 0;
          const created: AttendanceLog = {
            id: makeId("att"),
            staffId: member.id,
            staffName: member.name,
            employeeCode: member.employeeCode,
            date: today,
            shift: member.shift,
            checkIn: type === "in" ? nowTime : undefined,
            checkOut: type === "out" ? nowTime : undefined,
            lateMinutes: late,
            overtimeMinutes: overtime,
            source,
            deviceName,
            status: late > 10 ? "late" : "present",
          };
          nextLogs = [created, ...prev.attendanceLogs];
        }

        return {
          ...prev,
          attendanceLogs: nextLogs,
          staff: prev.staff.map((s) =>
            s.id === staffId
              ? { ...s, attendanceStatus: type === "in" ? "present" : "off_duty" }
              : s
          ),
          auditLogs: appendAudit(
            prev,
            "الموارد البشرية",
            type === "in" ? "تسجيل حضور (Check-In)" : "تسجيل انصراف (Check-Out)",
            `${member.name} (${nowTime}) — المصدر: ${deviceName ?? (source === "biometric" ? "جهاز البصمة" : "يدوي")}`
          ),
        };
      });
      notify(
        "success",
        type === "in" ? "تم تسجيل الحضور بنجاح" : "تم تسجيل الانصراف وحساب الإضافي بنجاح"
      );
    },
    [notify]
  );

  const addBiometricDevice: HisContextValue["addBiometricDevice"] = useCallback(
    (device) => {
      const created: BiometricDevice = {
        ...device,
        id: makeId("bio"),
        status: "online",
        lastSyncAt: nowStamp(),
      };
      setState((prev) => ({
        ...prev,
        biometricDevices: [created, ...prev.biometricDevices],
        auditLogs: appendAudit(
          prev,
          "الموارد البشرية",
          "إضافة جهاز بصمة",
          `ربط جهاز (${created.name}) على ${created.ipAddress}:${created.port} (${created.protocol})`
        ),
      }));
      notify("success", `تم ربط جهاز البصمة: ${created.name}`);
    },
    [notify]
  );

  const syncBiometricDevice: HisContextValue["syncBiometricDevice"] = useCallback(
    (deviceId) => {
      let syncedCount = 0;
      setState((prev) => {
        const device = prev.biometricDevices.find((d) => d.id === deviceId);
        if (!device) return prev;
        const today = todayStr();
        const existingStaffIds = new Set(
          prev.attendanceLogs.filter((l) => l.date === today).map((l) => l.staffId)
        );
        const newLogs: AttendanceLog[] = [];
        prev.staff
          .filter((s) => s.attendanceStatus === "present" && !existingStaffIds.has(s.id))
          .slice(0, 4)
          .forEach((s, idx) => {
            const late = idx === 2 ? 14 : 0;
            const checkIn = late > 0 ? "08:14" : `07:${50 + idx * 2}`;
            newLogs.push({
              id: makeId("att"),
              staffId: s.id,
              staffName: s.name,
              employeeCode: s.employeeCode,
              date: today,
              shift: s.shift,
              checkIn,
              lateMinutes: late,
              overtimeMinutes: 0,
              source: "biometric",
              deviceName: device.brand + " (" + device.ipAddress + ")",
              status: late > 10 ? "late" : "present",
            });
          });
        syncedCount = newLogs.length;
        return {
          ...prev,
          biometricDevices: prev.biometricDevices.map((d) =>
            d.id === deviceId ? { ...d, status: "online", lastSyncAt: nowStamp() } : d
          ),
          attendanceLogs: [...newLogs, ...prev.attendanceLogs],
          auditLogs: appendAudit(
            prev,
            "الموارد البشرية",
            "مزامنة جهاز البصمة",
            `سحب ${syncedCount} حركة حضور من جهاز (${device.name} - ${device.ipAddress})`
          ),
        };
      });
      notify(
        "success",
        "تمت مزامنة جهاز البصمة بنجاح",
        syncedCount > 0
          ? `تم استيراد ${syncedCount} بصمة حضور جديدة وتحديث السجل اليومي.`
          : "جميع بصمات اليوم محدّثة بالفعل."
      );
    },
    [notify]
  );

  const importAttendanceRecords: HisContextValue["importAttendanceRecords"] = useCallback(
    (records) => {
      let imported = 0;
      setState((prev) => {
        const added: AttendanceLog[] = [];
        records.forEach((rec) => {
          const member = prev.staff.find(
            (s) => s.employeeCode.toLowerCase() === rec.employeeCode.trim().toLowerCase()
          );
          if (!member) return;
          added.push({
            id: makeId("att"),
            staffId: member.id,
            staffName: member.name,
            employeeCode: member.employeeCode,
            date: rec.date || todayStr(),
            shift: member.shift,
            checkIn: rec.checkIn,
            checkOut: rec.checkOut,
            lateMinutes: 0,
            overtimeMinutes: 0,
            source: "csv_import",
            deviceName: "ملف بصمة USB/CSV",
            status: "present",
          });
        });
        imported = added.length;
        if (imported === 0) return prev;
        return {
          ...prev,
          attendanceLogs: [...added, ...prev.attendanceLogs],
          auditLogs: appendAudit(
            prev,
            "الموارد البشرية",
            "استيراد ملف بصمة (CSV/DAT)",
            `تم استيراد ${imported} سجل حضور وانصراف من ملف جهاز البصمة`
          ),
        };
      });
      if (imported > 0) {
        notify("success", `تم استيراد ${imported} حركة حضور من ملف البصمة بنجاح`);
      } else {
        notify("warning", "لم يتم مطابقة أي كود موظف في الملف", "تأكد من وجود عمود كود الموظف مثل EMP-101.");
      }
      return imported;
    },
    [notify]
  );

  // ---- Production ASP.NET Core Sync & Auth Logout ----
  const syncWithBackend = useCallback(async () => {
    if (API_CONFIG.useMock) {
      setApiSyncStatus("mock");
      notify("info", "النظام يعمل حالياً بوضع الديمو المحلي", "لتفعيل الربط مع ASP.NET Core اضبط NEXT_PUBLIC_USE_MOCK=false");
      return;
    }
    setApiSyncStatus("syncing");
    try {
      const [settingsRes, patientsRes, aptRes, staffRes] = await Promise.all([
        hisApi.settings.get(),
        hisApi.patients.list({ pageNumber: 1, pageSize: 100 }),
        hisApi.appointments.list(),
        hisApi.hr.listStaff(),
      ]);
      setState((prev) => ({
        ...prev,
        settings: settingsRes.data ?? prev.settings,
        patients: patientsRes.data?.items ?? prev.patients,
        appointments: aptRes.data ?? prev.appointments,
        staff: staffRes.data ?? prev.staff,
      }));
      setApiSyncStatus("connected");
      notify("success", "تمت المزامنة بنجاح مع ASP.NET Core Web API");
    } catch (err) {
      setApiSyncStatus("error");
      notify(
        "error",
        "تعذّر الاتصال بسيرفر ASP.NET Core",
        err instanceof Error ? err.message : "تأكد من تشغيل الـ API وتفعيل CORS"
      );
    }
  }, [notify]);

  const logout = useCallback(() => {
    setAuthToken(null);
    try {
      window.sessionStorage.removeItem("aman_his_auth");
      window.localStorage.removeItem("aman_his_auth");
    } catch {
      // ignore
    }
    notify("info", "تم تسجيل الخروج بنجاح");
  }, [notify]);

  return (
    <HisContext.Provider
      value={{
        state,
        rbacStrictMode,
        toggleRbacStrictMode,
        setRbacStrictMode,
        toasts,
        dismissToast,
        notify,
        switchUserByRole,
        setCurrentUser,
        resetDemoData,
        registerPatient,
        updatePatient,
        bookAppointment,
        updateAppointmentStatus,
        recordVitals,
        saveEncounter,
        createEmergencyCase,
        updateEmergencyCase,
        transferErToInpatient,
        admitPatient,
        transferAdmissionBed,
        dischargeAdmission,
        toggleMarOrder,
        addMarOrder,
        addProgressNote,
        updateBedStatus,
        updateIcuMetrics,
        scheduleSurgery,
        updateSurgeryStatus,
        toggleSurgeryChecklist,
        createLabOrder,
        updateLabOrderStatus,
        saveLabResults,
        createRadiologyOrder,
        updateRadiologyStatus,
        saveRadiologyReport,
        dispenseOrder,
        createDirectDispense,
        restockDrug,
        addDrug,
        updateDrug,
        payInvoice,
        createInvoice,
        addInsuranceCompany,
        updateInsuranceCompany,
        toggleInsuranceStatus,
        addLabService,
        updateLabServicePrice,
        addRadiologyService,
        updateRadiologyServicePrice,
        updateBedDailyRate,
        addBed,
        deleteBed,
        addStaffMember,
        updateStaffMember,
        toggleStaffAttendance,
        addDepartment,
        deleteDepartment,
        toggleDepartmentActive,
        updateDepartmentFee,
        updateHospitalSettings,
        addBloodUnit,
        createBloodRequest,
        updateBloodRequestStatus,
        addMedicalSupply,
        createRequisition,
        fulfillRequisition,
        createPurchaseOrder,
        receivePurchaseOrder,
        addEquipment,
        updateEquipmentStatus,
        logEquipmentMaintenance,
        addCssdCycle,
        updateCssdStatus,
        createPhysioPlan,
        recordPhysioSession,
        addPatientAttachment,
        deletePatientAttachment,
        addPettyCashExpense,
        closeCashierShift,
        updateAdmissionDiet,
        addSystemUser,
        updateSystemUser,
        toggleSystemUserActive,
        resetSystemUserPassword,
        addRoleDefinition,
        updateRolePermissions,
        toggleRoleRoute,
        setRoleRoutes,
        deleteCustomRole,
        recordDrugReturn,
        addDrugBatch,
        addSupplyBatch,
        adjustSupplyStock,
        createLeaveRequest,
        updateLeaveRequestStatus,
        recordAttendancePunch,
        addBiometricDevice,
        syncBiometricDevice,
        importAttendanceRecords,
        apiSyncStatus,
        syncWithBackend,
        logout,
      }}
    >
      {children}
    </HisContext.Provider>
  );
}

export function useHis() {
  const ctx = useContext(HisContext);
  if (!ctx) throw new Error("useHis must be used inside HisProvider");
  return ctx;
}
