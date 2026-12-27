// Revenue Leakage Detector & Insurance Claim Rejection Shield Engine (RCM Intelligence)

import type { HisState, Invoice, InvoiceItem } from "@/types/his";

export interface LeakageItem {
  id: string;
  patientId: string;
  patientName: string;
  mrn: string;
  doctorId?: string;
  sourceDepartment: string;
  serviceName: string;
  category: InvoiceItem["category"];
  amount: number;
  reasonAr: string;
}

export interface ClaimAuditIssue {
  id: string;
  severity: "critical" | "warning";
  titleAr: string;
  fixAr: string;
}

export interface InsuranceClaimAudit {
  invoice: Invoice;
  patientName: string;
  mrn: string;
  companyName: string;
  policyNumber?: string;
  icd10Code?: string;
  readinessScore: number; // 0 - 100
  status: "clean" | "at_risk" | "high_rejection";
  issues: ClaimAuditIssue[];
}

export interface RevenueShieldReport {
  leakages: LeakageItem[];
  totalLeakedAmount: number;
  claimAudits: InsuranceClaimAudit[];
  cleanClaimRate: number;
  atRiskClaimsAmount: number;
}

export function analyzeRevenueAndClaims(state: HisState): RevenueShieldReport {
  const leakages: LeakageItem[] = [];

  // Helper: concatenate all billed item descriptions for a patient
  const getPatientBilledText = (patientId: string) =>
    state.invoices
      .filter((inv) => inv.patientId === patientId)
      .flatMap((inv) => [inv.departmentName, ...inv.items.map((it) => `${it.serviceName} ${it.category}`)])
      .join(" ")
      .toLowerCase();

  // 1. Detect Unbilled Radiology Studies
  for (const rad of state.radiologyOrders) {
    const pat = state.patients.find((p) => p.id === rad.patientId);
    if (!pat) continue;
    const billed = getPatientBilledText(pat.id);
    const isBilled =
      billed.includes(rad.studyName.toLowerCase().slice(0, 10)) ||
      billed.includes(rad.modality.toLowerCase()) ||
      billed.includes("أشعة");
    if (!isBilled && rad.price > 0) {
      leakages.push({
        id: `leak-rad-${rad.id}`,
        patientId: pat.id,
        patientName: pat.fullName,
        mrn: pat.mrn,
        doctorId: rad.doctorId,
        sourceDepartment: "قسم الأشعة التشخيصية (RIS)",
        serviceName: `فحص أشعة (${rad.modality}): ${rad.studyName}`,
        category: "أشعة",
        amount: rad.price,
        reasonAr: `تم طلب/تنفيذ فحص الأشعة (${rad.orderNumber}) ولم يُدرج في أي فاتورة للمريض.`,
      });
    }
  }

  // 2. Detect Unbilled Lab Orders
  for (const lab of state.labOrders) {
    const pat = state.patients.find((p) => p.id === lab.patientId);
    if (!pat) continue;
    const billed = getPatientBilledText(pat.id);
    const isBilled =
      billed.includes("معمل") ||
      billed.includes("تحاليل") ||
      billed.includes(lab.orderNumber.toLowerCase());
    const labTotal = lab.tests.reduce((sum, t) => sum + t.price, 0);
    if (!isBilled && labTotal > 0) {
      leakages.push({
        id: `leak-lab-${lab.id}`,
        patientId: pat.id,
        patientName: pat.fullName,
        mrn: pat.mrn,
        doctorId: lab.doctorId,
        sourceDepartment: "المعمل المركزي (LIS)",
        serviceName: `باقة تحاليل معملية (${lab.orderNumber}): ${lab.tests.map((t) => t.testCode).join(" + ")}`,
        category: "معمل",
        amount: labTotal,
        reasonAr: `طلب معمل (${lab.tests.length} تحاليل) مسجّل بالنظام بدون فاتورة مقابلة.`,
      });
    }
  }

  // 3. Detect Unbilled Surgeries (OR)
  for (const surg of state.surgeries) {
    const pat = state.patients.find((p) => p.id === surg.patientId);
    if (!pat) continue;
    const billed = getPatientBilledText(pat.id);
    const isBilled =
      billed.includes("عمليات") ||
      billed.includes("جراح") ||
      billed.includes(surg.procedureName.toLowerCase().slice(0, 10));
    const surgPrice = 12000;
    if (!isBilled) {
      leakages.push({
        id: `leak-surg-${surg.id}`,
        patientId: pat.id,
        patientName: pat.fullName,
        mrn: pat.mrn,
        doctorId: surg.surgeonId,
        sourceDepartment: "غرف العمليات والجراحة (OR)",
        serviceName: `عملية جراحية (${surg.orRoom}): ${surg.procedureName}`,
        category: "عمليات",
        amount: surgPrice,
        reasonAr: `عملية مجدولة/جارية بغرفة ${surg.orRoom} ولم تُصدر لها فاتورة عمليات بعد.`,
      });
    }
  }

  // 4. Detect Unbilled Emergency Cases (ER)
  for (const er of state.emergencyCases) {
    const pat = state.patients.find((p) => p.id === er.patientId);
    if (!pat) continue;
    const billed = getPatientBilledText(pat.id);
    const isBilled = billed.includes("طوارئ") || billed.includes(er.erNumber.toLowerCase());
    if (!isBilled) {
      leakages.push({
        id: `leak-er-${er.id}`,
        patientId: pat.id,
        patientName: pat.fullName,
        mrn: pat.mrn,
        doctorId: er.assignedDoctorId,
        sourceDepartment: "قسم الطوارئ (ER)",
        serviceName: `فتح ملف وكشف طوارئ (${er.erNumber}) — ${er.bedNumber}`,
        category: "طوارئ",
        amount: 400,
        reasonAr: `حالة طوارئ مسجّلة ومستفيدة من سرير ${er.bedNumber} بدون قيد مالي.`,
      });
    }
  }

  // 5. Detect Unbilled Pharmacy Dispenses
  for (const dsp of state.dispenseOrders) {
    const pat = state.patients.find((p) => p.id === dsp.patientId);
    if (!pat) continue;
    const billed = getPatientBilledText(pat.id);
    const isBilled = billed.includes("صيدلية") || billed.includes(dsp.rxNumber.toLowerCase());
    if (!isBilled && dsp.totalAmount > 0) {
      leakages.push({
        id: `leak-rx-${dsp.id}`,
        patientId: pat.id,
        patientName: pat.fullName,
        mrn: pat.mrn,
        doctorId: dsp.doctorId,
        sourceDepartment: "الصيدلية الإكلينيكية",
        serviceName: `صرف روشتة دوائية (${dsp.rxNumber}) — ${dsp.items.length} أصناف`,
        category: "صيدلية",
        amount: dsp.totalAmount,
        reasonAr: `روشتة دوائية (${dsp.rxNumber}) لم تُربط بفاتورة تحصيل حتى الآن.`,
      });
    }
  }

  // Sort highest financial impact first
  leakages.sort((a, b) => b.amount - a.amount);
  const totalLeakedAmount = leakages.reduce((sum, l) => sum + l.amount, 0);

  // 6. Audit Insurance Claims Before Submission
  const insuranceInvoices = state.invoices.filter((inv) => inv.insuranceCovered > 0);
  const claimAudits: InsuranceClaimAudit[] = insuranceInvoices.map((inv) => {
    const pat = state.patients.find((p) => p.id === inv.patientId);
    const company = pat?.insuranceCompanyId
      ? state.insuranceCompanies.find((c) => c.id === pat.insuranceCompanyId)
      : undefined;
    const enc = state.encounters.find((e) => e.patientId === inv.patientId && e.icd10Code);

    const issues: ClaimAuditIssue[] = [];

    if (!enc?.icd10Code) {
      issues.push({
        id: `iss-icd-${inv.id}`,
        severity: "critical",
        titleAr: "كود التشخيص الدولي (ICD-10) غير مرفق بالمطالبة",
        fixAr: "اربط الفاتورة بتشخيص الطبيب (ICD-10) قبل إرسالها لتفادي الرفض الآلي من شركة التأمين.",
      });
    }

    const requiresPreAuth =
      inv.subtotal >= 1500 ||
      inv.items.some(
        (it) =>
          it.category === "عمليات" ||
          it.category === "إقامة" ||
          it.serviceName.toLowerCase().includes("mri") ||
          it.serviceName.toLowerCase().includes("ct")
      );
    if (requiresPreAuth) {
      issues.push({
        id: `iss-preauth-${inv.id}`,
        severity: "warning",
        titleAr: "المطالبة تتجاوز حد الموافقة المسبقة (Pre-Authorization Required)",
        fixAr: "تأكد من إرفاق رقم الموافقة المسبقة وتقرير الطبيب الاستشاري قبل الرفع على بوابة التأمين.",
      });
    }

    if (!pat?.insurancePolicyNumber) {
      issues.push({
        id: `iss-pol-${inv.id}`,
        severity: "critical",
        titleAr: "رقم بوليصة التأمين غير مسجل بملف المريض",
        fixAr: "استكمل رقم الكارنيه وصورة بطاقة التأمين في سجل المريض الموحد.",
      });
    }

    if (company && company.status !== "active") {
      issues.push({
        id: `iss-comp-${inv.id}`,
        severity: "critical",
        titleAr: `تعاقد شركة ${company.name} موقوف حالياً`,
        fixAr: "تحويل الفاتورة للدفع النقدي أو تجديد التعاقد قبل إرسال المطالبة.",
      });
    }

    const critCount = issues.filter((i) => i.severity === "critical").length;
    const warnCount = issues.filter((i) => i.severity === "warning").length;
    const readinessScore = Math.max(25, 100 - critCount * 35 - warnCount * 15);
    const status: InsuranceClaimAudit["status"] =
      critCount > 0 ? "high_rejection" : warnCount > 0 ? "at_risk" : "clean";

    return {
      invoice: inv,
      patientName: pat?.fullName ?? "مريض",
      mrn: pat?.mrn ?? "",
      companyName: company?.name ?? "تأمين طبي",
      policyNumber: pat?.insurancePolicyNumber,
      icd10Code: enc?.icd10Code,
      readinessScore,
      status,
      issues,
    };
  });

  const cleanCount = claimAudits.filter((c) => c.status === "clean").length;
  const cleanClaimRate =
    claimAudits.length > 0 ? Math.round((cleanCount / claimAudits.length) * 100) : 100;
  const atRiskClaimsAmount = claimAudits
    .filter((c) => c.status !== "clean")
    .reduce((sum, c) => sum + c.invoice.insuranceCovered, 0);

  return {
    leakages,
    totalLeakedAmount,
    claimAudits,
    cleanClaimRate,
    atRiskClaimsAmount,
  };
}
