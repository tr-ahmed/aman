// Complete ASP.NET Core Web API Endpoint Client Map (All 20 HIS Controllers)
// Ready to switch from mock mode (NEXT_PUBLIC_USE_MOCK=true) to live .NET Controllers

import { httpClient } from "./httpClient";
import type { ApiQueryParams, AuthLoginRequest, AuthLoginResponse, PagedResult } from "@/types/api";
import type {
  Appointment,
  AttendanceLog,
  AuditLogEntry,
  Bed,
  BiometricDevice,
  BloodRequest,
  BloodUnit,
  CssdCycle,
  Department,
  DepartmentRequisition,
  DispenseOrder,
  EmergencyCase,
  HospitalSettings,
  InpatientAdmission,
  InsuranceCompany,
  Invoice,
  LabOrder,
  LabServiceItem,
  MedicalEncounter,
  MedicalEquipment,
  MedicalSupplyItem,
  Patient,
  PharmacyDrug,
  PhysioPlan,
  PurchaseOrder,
  RadiologyOrder,
  RadiologyServiceItem,
  RoleDefinition,
  RolePermissions,
  StaffMember,
  SurgeryCase,
  SystemUser,
  VitalsRecord,
} from "@/types/his";

export const hisApi = {
  auth: {
    login: (dto: AuthLoginRequest) => httpClient.post<AuthLoginResponse>("/auth/login", dto),
    refresh: (refreshToken: string) =>
      httpClient.post<AuthLoginResponse>("/auth/refresh", { refreshToken }),
    logout: () => httpClient.post<void>("/auth/logout"),
    me: () => httpClient.get<AuthLoginResponse["user"]>("/auth/me"),
  },
  patients: {
    list: (params?: ApiQueryParams) => httpClient.get<PagedResult<Patient>>("/patients", params),
    getById: (id: string) => httpClient.get<Patient>(`/patients/${id}`),
    create: (dto: Omit<Patient, "id" | "mrn" | "createdAt">) =>
      httpClient.post<Patient>("/patients", dto),
    update: (id: string, dto: Partial<Patient>) => httpClient.put<Patient>(`/patients/${id}`, dto),
  },
  appointments: {
    list: (params?: ApiQueryParams) => httpClient.get<Appointment[]>("/appointments", params),
    create: (dto: Omit<Appointment, "id" | "queueNumber" | "createdAt">) =>
      httpClient.post<Appointment>("/appointments", dto),
    updateStatus: (id: string, status: Appointment["status"]) =>
      httpClient.patch<Appointment>(`/appointments/${id}/status`, { status }),
  },
  triage: {
    recordVitals: (dto: Omit<VitalsRecord, "id" | "recordedAt">) =>
      httpClient.post<VitalsRecord>("/triage/vitals", dto),
    getPatientVitals: (patientId: string) =>
      httpClient.get<VitalsRecord[]>(`/triage/patients/${patientId}/vitals`),
  },
  emr: {
    listByPatient: (patientId: string) =>
      httpClient.get<MedicalEncounter[]>(`/emr/patients/${patientId}/encounters`),
    createEncounter: (dto: Omit<MedicalEncounter, "id">) =>
      httpClient.post<MedicalEncounter>("/emr/encounters", dto),
  },
  emergency: {
    list: () => httpClient.get<EmergencyCase[]>("/emergency/cases"),
    create: (dto: Omit<EmergencyCase, "id" | "erNumber">) =>
      httpClient.post<EmergencyCase>("/emergency/cases", dto),
    updateStatus: (id: string, status: EmergencyCase["status"]) =>
      httpClient.patch<EmergencyCase>(`/emergency/cases/${id}/status`, { status }),
    transferToInpatient: (id: string, body: { bedId: string; attendingDoctorId: string; diagnosis: string }) =>
      httpClient.post<InpatientAdmission>(`/emergency/cases/${id}/transfer-inpatient`, body),
  },
  inpatient: {
    listBeds: () => httpClient.get<Bed[]>("/inpatient/beds"),
    updateBedStatus: (bedId: string, status: Bed["status"]) =>
      httpClient.patch<Bed>(`/inpatient/beds/${bedId}/status`, { status }),
    updateBedRate: (bedId: string, dailyRate: number) =>
      httpClient.patch<Bed>(`/inpatient/beds/${bedId}/rate`, { dailyRate }),
    listAdmissions: () => httpClient.get<InpatientAdmission[]>("/inpatient/admissions"),
    admit: (dto: Partial<InpatientAdmission>) =>
      httpClient.post<InpatientAdmission>("/inpatient/admissions", dto),
    discharge: (id: string, dischargeSummary: string) =>
      httpClient.post<InpatientAdmission>(`/inpatient/admissions/${id}/discharge`, {
        dischargeSummary,
      }),
    updateIcuMetrics: (admissionId: string, metrics: NonNullable<InpatientAdmission["icuMetrics"]>) =>
      httpClient.put<InpatientAdmission>(`/inpatient/admissions/${admissionId}/icu-metrics`, metrics),
  },
  surgery: {
    list: () => httpClient.get<SurgeryCase[]>("/surgery/cases"),
    schedule: (dto: Omit<SurgeryCase, "id" | "surgeryNumber">) =>
      httpClient.post<SurgeryCase>("/surgery/cases", dto),
    updateStatus: (id: string, status: SurgeryCase["status"], postOpNotes?: string) =>
      httpClient.patch<SurgeryCase>(`/surgery/cases/${id}/status`, { status, postOpNotes }),
  },
  laboratory: {
    listCatalog: () => httpClient.get<LabServiceItem[]>("/laboratory/catalog"),
    createCatalogItem: (dto: LabServiceItem) =>
      httpClient.post<LabServiceItem>("/laboratory/catalog", dto),
    updateCatalogPrice: (code: string, price: number) =>
      httpClient.patch<LabServiceItem>(`/laboratory/catalog/${code}/price`, { price }),
    listOrders: () => httpClient.get<LabOrder[]>("/laboratory/orders"),
    createOrder: (dto: Partial<LabOrder>) => httpClient.post<LabOrder>("/laboratory/orders", dto),
    updateStatus: (id: string, status: LabOrder["status"]) =>
      httpClient.patch<LabOrder>(`/laboratory/orders/${id}/status`, { status }),
    submitResults: (id: string, tests: LabOrder["tests"], verify: boolean) =>
      httpClient.put<LabOrder>(`/laboratory/orders/${id}/results`, { tests, verify }),
  },
  radiology: {
    listCatalog: () => httpClient.get<RadiologyServiceItem[]>("/radiology/catalog"),
    createCatalogItem: (dto: Omit<RadiologyServiceItem, "id">) =>
      httpClient.post<RadiologyServiceItem>("/radiology/catalog", dto),
    updateCatalogPrice: (id: string, price: number) =>
      httpClient.patch<RadiologyServiceItem>(`/radiology/catalog/${id}/price`, { price }),
    listOrders: () => httpClient.get<RadiologyOrder[]>("/radiology/orders"),
    createOrder: (dto: Partial<RadiologyOrder>) =>
      httpClient.post<RadiologyOrder>("/radiology/orders", dto),
    submitReport: (id: string, reportFindings: string, reportImpression: string) =>
      httpClient.put<RadiologyOrder>(`/radiology/orders/${id}/report`, {
        reportFindings,
        reportImpression,
      }),
  },
  pharmacy: {
    listDrugs: () => httpClient.get<PharmacyDrug[]>("/pharmacy/drugs"),
    createDrug: (dto: Omit<PharmacyDrug, "id">) =>
      httpClient.post<PharmacyDrug>("/pharmacy/drugs", dto),
    updateDrug: (id: string, dto: Partial<PharmacyDrug>) =>
      httpClient.put<PharmacyDrug>(`/pharmacy/drugs/${id}`, dto),
    restockDrug: (id: string, addQty: number) =>
      httpClient.post<PharmacyDrug>(`/pharmacy/drugs/${id}/restock`, { addQty }),
    listDispenseOrders: () => httpClient.get<DispenseOrder[]>("/pharmacy/dispense-orders"),
    dispense: (id: string) => httpClient.post<DispenseOrder>(`/pharmacy/dispense-orders/${id}/dispense`),
  },
  bloodBank: {
    listUnits: () => httpClient.get<BloodUnit[]>("/blood-bank/units"),
    addUnit: (dto: Omit<BloodUnit, "id" | "bagNumber" | "status">) =>
      httpClient.post<BloodUnit>("/blood-bank/units", dto),
    listRequests: () => httpClient.get<BloodRequest[]>("/blood-bank/requests"),
    createRequest: (dto: Omit<BloodRequest, "id" | "requestNumber" | "status" | "createdAt">) =>
      httpClient.post<BloodRequest>("/blood-bank/requests", dto),
    updateRequestStatus: (id: string, status: BloodRequest["status"], bagNumber?: string) =>
      httpClient.patch<BloodRequest>(`/blood-bank/requests/${id}/status`, { status, bagNumber }),
  },
  inventory: {
    listSupplies: () => httpClient.get<MedicalSupplyItem[]>("/inventory/supplies"),
    createSupply: (dto: Omit<MedicalSupplyItem, "id">) =>
      httpClient.post<MedicalSupplyItem>("/inventory/supplies", dto),
    listRequisitions: () => httpClient.get<DepartmentRequisition[]>("/inventory/requisitions"),
    createRequisition: (dto: { departmentName: string; supplyId: string; quantity: number }) =>
      httpClient.post<DepartmentRequisition>("/inventory/requisitions", dto),
    fulfillRequisition: (id: string) =>
      httpClient.post<DepartmentRequisition>(`/inventory/requisitions/${id}/fulfill`),
    listPurchaseOrders: () => httpClient.get<PurchaseOrder[]>("/inventory/purchase-orders"),
    createPurchaseOrder: (dto: { supplier: string; supplyId: string; quantity: number; expectedDate: string }) =>
      httpClient.post<PurchaseOrder>("/inventory/purchase-orders", dto),
    receivePurchaseOrder: (id: string) =>
      httpClient.post<PurchaseOrder>(`/inventory/purchase-orders/${id}/receive`),
  },
  assets: {
    listEquipment: () => httpClient.get<MedicalEquipment[]>("/assets/equipment"),
    createEquipment: (dto: Omit<MedicalEquipment, "id">) =>
      httpClient.post<MedicalEquipment>("/assets/equipment", dto),
    updateEquipmentStatus: (id: string, status: MedicalEquipment["status"], notes?: string) =>
      httpClient.patch<MedicalEquipment>(`/assets/equipment/${id}/status`, { status, notes }),
    logMaintenance: (id: string, nextPmDate: string, notes: string) =>
      httpClient.post<MedicalEquipment>(`/assets/equipment/${id}/maintenance`, { nextPmDate, notes }),
    listCssdCycles: () => httpClient.get<CssdCycle[]>("/assets/cssd-cycles"),
    createCssdCycle: (dto: Omit<CssdCycle, "id" | "cycleNumber" | "timestamp">) =>
      httpClient.post<CssdCycle>("/assets/cssd-cycles", dto),
    updateCssdStatus: (id: string, status: CssdCycle["status"], biologicalIndicator?: CssdCycle["biologicalIndicator"]) =>
      httpClient.patch<CssdCycle>(`/assets/cssd-cycles/${id}/status`, { status, biologicalIndicator }),
  },
  physiotherapy: {
    listPlans: () => httpClient.get<PhysioPlan[]>("/physiotherapy/plans"),
    createPlan: (dto: Omit<PhysioPlan, "id" | "planNumber" | "completedSessions" | "status" | "sessions">) =>
      httpClient.post<PhysioPlan>("/physiotherapy/plans", dto),
    recordSession: (
      planId: string,
      dto: { modalities: string; painBefore: number; painAfter: number; notes: string; nextSessionDate: string }
    ) => httpClient.post<PhysioPlan>(`/physiotherapy/plans/${planId}/sessions`, dto),
  },
  billing: {
    listInvoices: () => httpClient.get<Invoice[]>("/billing/invoices"),
    createInvoice: (dto: Partial<Invoice>) => httpClient.post<Invoice>("/billing/invoices", dto),
    payInvoice: (id: string, amount: number, method: Invoice["paymentMethod"]) =>
      httpClient.post<Invoice>(`/billing/invoices/${id}/pay`, { amount, method }),
    listInsurance: () => httpClient.get<InsuranceCompany[]>("/billing/insurance"),
    createInsurance: (dto: Omit<InsuranceCompany, "id">) =>
      httpClient.post<InsuranceCompany>("/billing/insurance", dto),
    updateInsurance: (id: string, dto: Partial<InsuranceCompany>) =>
      httpClient.put<InsuranceCompany>(`/billing/insurance/${id}`, dto),
  },
  hr: {
    listStaff: () => httpClient.get<StaffMember[]>("/hr/staff"),
    createStaff: (dto: Omit<StaffMember, "id">) => httpClient.post<StaffMember>("/hr/staff", dto),
    updateStaff: (id: string, dto: Partial<StaffMember>) =>
      httpClient.put<StaffMember>(`/hr/staff/${id}`, dto),
    listAttendance: (date?: string) =>
      httpClient.get<AttendanceLog[]>("/hr/attendance", date ? { date } : undefined),
    recordPunch: (dto: { staffId: string; type: "in" | "out"; source: AttendanceLog["source"]; deviceName?: string }) =>
      httpClient.post<AttendanceLog>("/hr/attendance/punch", dto),
    listBiometricDevices: () => httpClient.get<BiometricDevice[]>("/hr/biometric-devices"),
    syncBiometricDevice: (deviceId: string) =>
      httpClient.post<{ syncedCount: number; logs: AttendanceLog[] }>(`/hr/biometric-devices/${deviceId}/sync`),
  },
  departments: {
    list: () => httpClient.get<Department[]>("/departments"),
    create: (dto: Omit<Department, "id">) => httpClient.post<Department>("/departments", dto),
    delete: (id: string) => httpClient.delete<void>(`/departments/${id}`),
    updateFee: (id: string, defaultFee: number, syncDoctors = true) =>
      httpClient.patch<Department>(`/departments/${id}/fee`, { defaultFee, syncDoctors }),
  },
  beds: {
    create: (dto: Omit<Bed, "id" | "status" | "currentAdmissionId">) =>
      httpClient.post<Bed>("/inpatient/beds", dto),
    delete: (id: string) => httpClient.delete<void>(`/inpatient/beds/${id}`),
    transferAdmission: (admissionId: string, newBedId: string) =>
      httpClient.post<InpatientAdmission>(`/inpatient/admissions/${admissionId}/transfer-bed`, {
        newBedId,
      }),
  },
  users: {
    list: () => httpClient.get<SystemUser[]>("/users"),
    create: (dto: Omit<SystemUser, "id" | "createdAt" | "lastLogin">) =>
      httpClient.post<SystemUser>("/users", dto),
    update: (id: string, dto: Partial<SystemUser>) => httpClient.put<SystemUser>(`/users/${id}`, dto),
    toggleActive: (id: string) => httpClient.patch<SystemUser>(`/users/${id}/toggle-active`),
    resetPassword: (id: string) =>
      httpClient.post<{ temporaryPassword: string }>(`/users/${id}/reset-password`),
  },
  roles: {
    list: () => httpClient.get<RoleDefinition[]>("/roles"),
    create: (dto: Omit<RoleDefinition, "id" | "isSystemRole">) =>
      httpClient.post<RoleDefinition>("/roles", dto),
    updatePermissions: (id: string, permissions: Partial<RolePermissions>) =>
      httpClient.patch<RoleDefinition>(`/roles/${id}/permissions`, permissions),
    updateRoutes: (id: string, allowedRoutes: string[]) =>
      httpClient.patch<RoleDefinition>(`/roles/${id}/routes`, { allowedRoutes }),
    delete: (id: string) => httpClient.delete<void>(`/roles/${id}`),
  },
  accounting: {
    listJournalEntries: (params?: ApiQueryParams) =>
      httpClient.get<unknown[]>("/accounting/journal-entries", params),
    createJournalEntry: (dto: {
      date: string;
      description: string;
      department: string;
      lines: Array<{ accountCode: string; accountName: string; debit: number; credit: number; note?: string }>;
    }) => httpClient.post<unknown>("/accounting/journal-entries", dto),
    listReceivables: () => httpClient.get<unknown>("/accounting/receivables"),
  },
  maintenance: {
    listTickets: (params?: ApiQueryParams) => httpClient.get<unknown[]>("/maintenance/tickets", params),
    createTicket: (dto: {
      location: string;
      category: string;
      title: string;
      description: string;
      priority: string;
      assignedTo: string;
    }) => httpClient.post<unknown>("/maintenance/tickets", dto),
    updateTicketStatus: (id: string, status: string) =>
      httpClient.patch<unknown>(`/maintenance/tickets/${id}/status`, { status }),
  },
  adminForms: {
    listVouchers: (params?: ApiQueryParams) => httpClient.get<unknown[]>("/admin-forms/vouchers", params),
    createVoucher: (dto: Record<string, unknown>) =>
      httpClient.post<unknown>("/admin-forms/vouchers", dto),
  },
  reports: {
    ledger: (
      type: "invoices" | "appointments" | "admissions" | "surgeries" | "diagnostics" | "pharmacy" | "patients",
      params?: { fromDate?: string; toDate?: string; departmentId?: string }
    ) => httpClient.get<unknown[]>(`/reports/ledgers/${type}`, params),
  },
  settings: {
    get: () => httpClient.get<HospitalSettings>("/settings/hospital"),
    update: (dto: HospitalSettings) => httpClient.put<HospitalSettings>("/settings/hospital", dto),
    listAuditLogs: (params?: ApiQueryParams) =>
      httpClient.get<PagedResult<AuditLogEntry>>("/settings/audit-logs", params),
  },
};
