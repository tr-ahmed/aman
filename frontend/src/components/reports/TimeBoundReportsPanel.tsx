"use client";

import React, { useMemo, useState } from "react";
import {
  BedDouble,
  CalendarCheck,
  FileSpreadsheet,
  FlaskConical,
  Pill,
  Printer,
  Scissors,
  Users,
  Wallet,
} from "lucide-react";
import type { HisState } from "@/types/his";
import { Badge, Card, btnPrimary, btnSecondary } from "@/components/ui/UiKit";

export type LedgerReportType =
  | "invoices"
  | "appointments"
  | "admissions"
  | "surgeries"
  | "diagnostics"
  | "pharmacy"
  | "patients";

const LEDGER_OPTIONS: {
  id: LedgerReportType;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "invoices", label: "كشف الفواتير والإيرادات", desc: "تفصيل كل فاتورة، التأمين، المسدد والمتبقي", icon: Wallet },
  { id: "appointments", label: "كشف تردد العيادات والحجوزات", desc: "الحجوزات، الأطباء، نوع الزيارة والحالة", icon: CalendarCheck },
  { id: "admissions", label: "كشف الدخول والخروج الداخلي", desc: "حالات التنويم، الأسرّة، التشخيص وتاريخ الخروج", icon: BedDouble },
  { id: "surgeries", label: "كشف العمليات الجراحية", desc: "غرف العمليات، الجراحين، المدة والتكلفة التقديرية", icon: Scissors },
  { id: "diagnostics", label: "كشف المعمل والأشعة", desc: "جميع طلبات التحاليل والأشعة خلال الفترة", icon: FlaskConical },
  { id: "pharmacy", label: "كشف صرف الصيدلية", desc: "الروشتات المصروفة والمعلقة وقيمتها", icon: Pill },
  { id: "patients", label: "كشف تسجيل المرضى الجدد", desc: "المرضى المسجلين خلال الفترة ببياناتهم الأساسية", icon: Users },
];

const PAYMENT_LABELS: Record<string, string> = {
  cash: "نقدي",
  card: "بطاقة",
  transfer: "تحويل",
  insurance: "تأمين",
  mixed: "مختلط",
};

const APPT_STATUS_LABELS: Record<string, string> = {
  booked: "محجوز",
  arrived: "وصل",
  triaged: "تم الفرز",
  in_consultation: "بالعيادة",
  completed: "مكتمل",
  cancelled: "ملغي",
};

const SURGERY_STATUS_LABELS: Record<string, string> = {
  scheduled: "مجدولة",
  pre_op: "تحضير",
  in_progress: "جارية",
  recovery: "إفاقة",
  completed: "مكتملة",
  cancelled: "ملغاة",
};

export function extractIsoDate(raw?: string): string {
  if (!raw) return "";
  const match = raw.match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : "";
}

export function isDateInRange(raw: string | undefined, fromDate: string, toDate: string): boolean {
  const iso = extractIsoDate(raw);
  if (!iso) return true;
  if (fromDate && iso < fromDate) return false;
  if (toDate && iso > toDate) return false;
  return true;
}

export function TimeBoundReportsPanel({
  state,
  fromDate,
  toDate,
  deptFilter,
  onNotify,
}: {
  state: HisState;
  fromDate: string;
  toDate: string;
  deptFilter: string;
  onNotify: (type: "success" | "info" | "warning" | "error", title: string) => void;
}) {
  const [ledgerType, setLedgerType] = useState<LedgerReportType>("invoices");

  const selectedDept = state.departments.find((d) => d.id === deptFilter);
  const currency = state.settings.currency;

  const getPatientName = (id: string) =>
    state.patients.find((p) => p.id === id)?.fullName ?? "غير معروف";
  const getDoctorName = (id?: string) =>
    id ? state.staff.find((s) => s.id === id)?.name ?? "—" : "—";
  const getDeptName = (id?: string) =>
    id ? state.departments.find((d) => d.id === id)?.nameAr ?? "—" : "—";

  // Filtered datasets strictly bounded by [fromDate, toDate] and optional deptFilter
  const invoices = useMemo(
    () =>
      state.invoices.filter(
        (i) =>
          isDateInRange(i.createdAt, fromDate, toDate) &&
          (deptFilter === "all" || i.departmentName === selectedDept?.nameAr)
      ),
    [state.invoices, fromDate, toDate, deptFilter, selectedDept]
  );

  const appointments = useMemo(
    () =>
      state.appointments.filter(
        (a) =>
          isDateInRange(a.date || a.createdAt, fromDate, toDate) &&
          (deptFilter === "all" || a.departmentId === deptFilter)
      ),
    [state.appointments, fromDate, toDate, deptFilter]
  );

  const admissions = useMemo(
    () =>
      state.admissions.filter(
        (a) =>
          isDateInRange(a.admissionDate, fromDate, toDate) &&
          (deptFilter === "all" || a.departmentId === deptFilter)
      ),
    [state.admissions, fromDate, toDate, deptFilter]
  );

  const surgeries = useMemo(
    () => state.surgeries.filter((s) => isDateInRange(s.scheduledDate, fromDate, toDate)),
    [state.surgeries, fromDate, toDate]
  );

  const diagnostics = useMemo(() => {
    const findPat = (id: string) =>
      state.patients.find((p) => p.id === id)?.fullName ?? "غير معروف";
    const labs = state.labOrders
      .filter((o) => isDateInRange(o.createdAt, fromDate, toDate))
      .map((o) => ({
        id: o.id,
        date: o.createdAt,
        orderNumber: o.orderNumber,
        type: "معمل (LIS)",
        patientName: findPat(o.patientId),
        source: o.source,
        priority: o.priority,
        summary: o.tests.map((t) => t.testName).join(" + "),
        price: o.tests.reduce((s, t) => s + t.price, 0),
        status: o.status === "completed" ? "مكتمل" : "قيد التنفيذ",
      }));
    const rads = state.radiologyOrders
      .filter((r) => isDateInRange(r.createdAt, fromDate, toDate))
      .map((r) => ({
        id: r.id,
        date: r.createdAt,
        orderNumber: r.orderNumber,
        type: `أشعة (${r.modality})`,
        patientName: findPat(r.patientId),
        source: r.source,
        priority: r.priority,
        summary: r.studyName,
        price: r.price,
        status: r.status === "reported" ? "تم التقرير" : "قيد التنفيذ",
      }));
    return [...labs, ...rads].sort((a, b) => b.date.localeCompare(a.date));
  }, [state.labOrders, state.radiologyOrders, state.patients, fromDate, toDate]);

  const dispenseOrders = useMemo(
    () => state.dispenseOrders.filter((d) => isDateInRange(d.createdAt, fromDate, toDate)),
    [state.dispenseOrders, fromDate, toDate]
  );

  const patients = useMemo(
    () => state.patients.filter((p) => isDateInRange(p.createdAt, fromDate, toDate)),
    [state.patients, fromDate, toDate]
  );

  // Totals
  const invSubtotal = invoices.reduce((s, i) => s + i.subtotal, 0);
  const invInsurance = invoices.reduce((s, i) => s + i.insuranceCovered, 0);
  const invPaid = invoices.reduce((s, i) => s + i.paidAmount, 0);
  const invRemaining = invoices.reduce((s, i) => s + Math.max(0, i.patientDue - i.paidAmount), 0);

  const apptTotalFees = appointments.reduce((s, a) => s + a.fee, 0);
  const surgTotalMinutes = surgeries.reduce((s, c) => s + c.durationMinutes, 0);
  const surgTotalFees = surgeries.reduce((s, c) => s + c.estimatedFee, 0);
  const diagTotalPrice = diagnostics.reduce((s, d) => s + d.price, 0);
  const pharmTotalAmount = dispenseOrders.reduce((s, o) => s + o.totalAmount, 0);

  const activeMeta = LEDGER_OPTIONS.find((o) => o.id === ledgerType) ?? LEDGER_OPTIONS[0];

  const exportLedgerCsv = () => {
    let rows: (string | number)[][] = [];
    if (ledgerType === "invoices") {
      rows = [
        ["#", "التاريخ", "رقم الفاتورة", "المريض", "القسم", "طريقة الدفع", "الإجمالي", "التأمين", "المسدد", "المتبقي", "الحالة"],
        ...invoices.map((i, idx) => [
          idx + 1,
          i.createdAt,
          i.invoiceNumber,
          getPatientName(i.patientId),
          i.departmentName,
          PAYMENT_LABELS[i.paymentMethod] ?? i.paymentMethod,
          i.subtotal,
          i.insuranceCovered,
          i.paidAmount,
          Math.max(0, i.patientDue - i.paidAmount),
          i.status === "paid" ? "مسددة" : i.status === "partial" ? "جزئي" : "غير مسددة",
        ]),
      ];
    } else if (ledgerType === "appointments") {
      rows = [
        ["#", "التاريخ", "الوقت", "رقم الدور", "المريض", "القسم", "الطبيب", "نوع الزيارة", "الرسوم", "الحالة"],
        ...appointments.map((a, idx) => [
          idx + 1,
          a.date,
          a.timeSlot,
          a.queueNumber,
          getPatientName(a.patientId),
          getDeptName(a.departmentId),
          getDoctorName(a.doctorId),
          a.visitType,
          a.fee,
          APPT_STATUS_LABELS[a.status] ?? a.status,
        ]),
      ];
    } else if (ledgerType === "admissions") {
      rows = [
        ["#", "رقم الدخول", "تاريخ الدخول", "تاريخ الخروج", "المريض", "القسم", "الطبيب المعالج", "التشخيص", "الحالة"],
        ...admissions.map((a, idx) => [
          idx + 1,
          a.admissionNumber,
          a.admissionDate,
          a.dischargeDate ?? "مقيم حالياً",
          getPatientName(a.patientId),
          getDeptName(a.departmentId),
          getDoctorName(a.attendingDoctorId),
          a.diagnosis,
          a.status === "admitted" ? "مقيم" : "خرج",
        ]),
      ];
    } else if (ledgerType === "surgeries") {
      rows = [
        ["#", "رقم العملية", "التاريخ", "العملية", "غرفة العمليات", "الجراح", "المدة (دقيقة)", "التكلفة التقديرية", "الحالة"],
        ...surgeries.map((s, idx) => [
          idx + 1,
          s.surgeryNumber,
          `${s.scheduledDate} ${s.scheduledTime}`,
          s.procedureName,
          s.orRoom,
          getDoctorName(s.surgeonId),
          s.durationMinutes,
          s.estimatedFee,
          SURGERY_STATUS_LABELS[s.status] ?? s.status,
        ]),
      ];
    } else if (ledgerType === "diagnostics") {
      rows = [
        ["#", "التاريخ", "رقم الطلب", "النوع", "المريض", "المصدر", "الفحوصات", "القيمة", "الحالة"],
        ...diagnostics.map((d, idx) => [
          idx + 1,
          d.date,
          d.orderNumber,
          d.type,
          d.patientName,
          d.source,
          d.summary,
          d.price,
          d.status,
        ]),
      ];
    } else if (ledgerType === "pharmacy") {
      rows = [
        ["#", "التاريخ", "رقم الروشتة", "المريض", "الطبيب", "عدد الأصناف", "الإجمالي", "الصيدلي", "الحالة"],
        ...dispenseOrders.map((o, idx) => [
          idx + 1,
          o.createdAt,
          o.rxNumber,
          getPatientName(o.patientId),
          getDoctorName(o.doctorId),
          o.items.length,
          o.totalAmount,
          o.dispensedBy ?? "—",
          o.status === "dispensed" ? "تم الصرف" : "قيد الانتظار",
        ]),
      ];
    } else {
      rows = [
        ["#", "تاريخ التسجيل", "MRN", "الاسم الكامل", "الرقم القومي", "السن", "النوع", "الموبايل", "الفصيلة"],
        ...patients.map((p, idx) => [
          idx + 1,
          p.createdAt,
          p.mrn,
          p.fullName,
          p.nationalId,
          p.age,
          p.gender === "male" ? "ذكر" : "أنثى",
          p.phone,
          p.bloodGroup,
        ]),
      ];
    }

    const csv =
      "\uFEFF" +
      rows
        .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aman-his-${ledgerType}-${fromDate || "start"}-to-${toDate || "end"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("success", `تم تصدير "${activeMeta.label}" للفترة المحددة بنجاح`);
  };

  const currentCount =
    ledgerType === "invoices"
      ? invoices.length
      : ledgerType === "appointments"
      ? appointments.length
      : ledgerType === "admissions"
      ? admissions.length
      : ledgerType === "surgeries"
      ? surgeries.length
      : ledgerType === "diagnostics"
      ? diagnostics.length
      : ledgerType === "pharmacy"
      ? dispenseOrders.length
      : patients.length;

  return (
    <div className="space-y-5">
      {/* Ledger Type Selector Grid */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {LEDGER_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = ledgerType === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLedgerType(opt.id)}
              className={`p-3 rounded-2xl border text-right transition cursor-pointer flex flex-col gap-1.5 ${
                active
                  ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-teal-400"
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? "text-white" : "text-teal-600 dark:text-teal-400"}`} />
              <span className="text-xs font-extrabold leading-snug">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Period Banner & Export Actions */}
      <Card
        title={`${activeMeta.label} — كشف زمني تفصيلي`}
        subtitle={`الفترة المحددة: من (${fromDate || "البداية"}) إلى (${toDate || "اليوم"}) • القسم: ${selectedDept?.nameAr ?? "جميع الأقسام"} • إجمالي السجلات: ${currentCount}`}
        action={
          <div className="no-print flex items-center gap-2">
            <button type="button" onClick={exportLedgerCsv} className={btnSecondary}>
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              تصدير الكشف Excel
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimary}>
              <Printer className="w-4 h-4" />
              طباعة الكشف (A4 أفقي تلقائي)
            </button>
          </div>
        }
      >
        {/* 1. INVOICES LEDGER */}
        {ledgerType === "invoices" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">التاريخ</th>
                  <th className="py-2 px-2">رقم الفاتورة</th>
                  <th className="py-2 px-2">المريض</th>
                  <th className="py-2 px-2">القسم</th>
                  <th className="py-2 px-2">الدفع</th>
                  <th className="py-2 px-2 text-left">الإجمالي</th>
                  <th className="py-2 px-2 text-left">التأمين</th>
                  <th className="py-2 px-2 text-left">المسدد</th>
                  <th className="py-2 px-2 text-left">المتبقي</th>
                  <th className="py-2 px-2 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {invoices.map((inv, idx) => {
                  const rem = Math.max(0, inv.patientDue - inv.paidAmount);
                  return (
                    <tr key={inv.id}>
                      <td className="py-2 px-2 font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-2 px-2 font-mono text-[11px]" dir="ltr">{inv.createdAt}</td>
                      <td className="py-2 px-2 font-mono font-bold text-teal-700 dark:text-teal-400">{inv.invoiceNumber}</td>
                      <td className="py-2 px-2 font-bold text-slate-900 dark:text-slate-100">{getPatientName(inv.patientId)}</td>
                      <td className="py-2 px-2 text-slate-600 dark:text-slate-300">{inv.departmentName}</td>
                      <td className="py-2 px-2">{PAYMENT_LABELS[inv.paymentMethod] ?? inv.paymentMethod}</td>
                      <td className="py-2 px-2 text-left font-mono font-bold">{inv.subtotal.toLocaleString("en-US")}</td>
                      <td className="py-2 px-2 text-left font-mono text-sky-700 dark:text-sky-400">{inv.insuranceCovered.toLocaleString("en-US")}</td>
                      <td className="py-2 px-2 text-left font-mono text-emerald-700 dark:text-emerald-400 font-bold">{inv.paidAmount.toLocaleString("en-US")}</td>
                      <td className="py-2 px-2 text-left font-mono text-rose-600 dark:text-rose-400">{rem.toLocaleString("en-US")}</td>
                      <td className="py-2 px-2 text-center">
                        <Badge variant={inv.status === "paid" ? "emerald" : inv.status === "partial" ? "amber" : "rose"}>
                          {inv.status === "paid" ? "مسددة" : inv.status === "partial" ? "جزئي" : "مفتوحة"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
                {invoices.length === 0 && <EmptyLedgerRow cols={11} />}
              </tbody>
              {invoices.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-extrabold">
                    <td colSpan={6} className="py-2.5 px-2 text-slate-900 dark:text-slate-100">
                      الإجمالي الكلي للفترة ({invoices.length} فاتورة)
                    </td>
                    <td className="py-2.5 px-2 text-left font-mono">{invSubtotal.toLocaleString("en-US")} {currency}</td>
                    <td className="py-2.5 px-2 text-left font-mono text-sky-700 dark:text-sky-400">{invInsurance.toLocaleString("en-US")}</td>
                    <td className="py-2.5 px-2 text-left font-mono text-emerald-700 dark:text-emerald-400">{invPaid.toLocaleString("en-US")}</td>
                    <td className="py-2.5 px-2 text-left font-mono text-rose-600 dark:text-rose-400">{invRemaining.toLocaleString("en-US")}</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* 2. APPOINTMENTS LEDGER */}
        {ledgerType === "appointments" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">التاريخ والوقت</th>
                  <th className="py-2 px-2">رقم الدور</th>
                  <th className="py-2 px-2">المريض</th>
                  <th className="py-2 px-2">العيادة</th>
                  <th className="py-2 px-2">الطبيب</th>
                  <th className="py-2 px-2">نوع الزيارة</th>
                  <th className="py-2 px-2 text-left">الرسوم</th>
                  <th className="py-2 px-2 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {appointments.map((a, idx) => (
                  <tr key={a.id}>
                    <td className="py-2 px-2 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2 px-2 font-mono text-[11px]" dir="ltr">{a.date} • {a.timeSlot}</td>
                    <td className="py-2 px-2 font-mono font-bold text-teal-700 dark:text-teal-400">{a.queueNumber}</td>
                    <td className="py-2 px-2 font-bold text-slate-900 dark:text-slate-100">{getPatientName(a.patientId)}</td>
                    <td className="py-2 px-2">{getDeptName(a.departmentId)}</td>
                    <td className="py-2 px-2">{getDoctorName(a.doctorId)}</td>
                    <td className="py-2 px-2">{a.visitType}</td>
                    <td className="py-2 px-2 text-left font-mono font-bold">{a.fee.toLocaleString("en-US")} {currency}</td>
                    <td className="py-2 px-2 text-center">
                      <Badge variant={a.status === "completed" ? "emerald" : a.status === "cancelled" ? "rose" : "sky"}>
                        {APPT_STATUS_LABELS[a.status] ?? a.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {appointments.length === 0 && <EmptyLedgerRow cols={9} />}
              </tbody>
              {appointments.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-extrabold">
                    <td colSpan={7} className="py-2.5 px-2">إجمالي الحجوزات خلال الفترة ({appointments.length} كشف)</td>
                    <td className="py-2.5 px-2 text-left font-mono text-teal-700 dark:text-teal-400">{apptTotalFees.toLocaleString("en-US")} {currency}</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* 3. ADMISSIONS LEDGER */}
        {ledgerType === "admissions" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">رقم الدخول</th>
                  <th className="py-2 px-2">تاريخ الدخول</th>
                  <th className="py-2 px-2">تاريخ الخروج</th>
                  <th className="py-2 px-2">المريض</th>
                  <th className="py-2 px-2">القسم</th>
                  <th className="py-2 px-2">الطبيب المعالج</th>
                  <th className="py-2 px-2">التشخيص</th>
                  <th className="py-2 px-2 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {admissions.map((adm, idx) => (
                  <tr key={adm.id}>
                    <td className="py-2 px-2 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2 px-2 font-mono font-bold text-indigo-700 dark:text-indigo-400">{adm.admissionNumber}</td>
                    <td className="py-2 px-2 font-mono text-[11px]" dir="ltr">{adm.admissionDate}</td>
                    <td className="py-2 px-2 font-mono text-[11px]" dir="ltr">{adm.dischargeDate ?? "مقيم حالياً"}</td>
                    <td className="py-2 px-2 font-bold text-slate-900 dark:text-slate-100">{getPatientName(adm.patientId)}</td>
                    <td className="py-2 px-2">{getDeptName(adm.departmentId)}</td>
                    <td className="py-2 px-2">{getDoctorName(adm.attendingDoctorId)}</td>
                    <td className="py-2 px-2">{adm.diagnosis}</td>
                    <td className="py-2 px-2 text-center">
                      <Badge variant={adm.status === "admitted" ? "amber" : "emerald"}>
                        {adm.status === "admitted" ? "مقيم" : "خرج"}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {admissions.length === 0 && <EmptyLedgerRow cols={9} />}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. SURGERIES LEDGER */}
        {ledgerType === "surgeries" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">رقم العملية</th>
                  <th className="py-2 px-2">التاريخ والوقت</th>
                  <th className="py-2 px-2">المريض</th>
                  <th className="py-2 px-2">اسم العملية</th>
                  <th className="py-2 px-2">غرفة OR</th>
                  <th className="py-2 px-2">الجراح</th>
                  <th className="py-2 px-2 text-center">المدة</th>
                  <th className="py-2 px-2 text-left">التكلفة</th>
                  <th className="py-2 px-2 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {surgeries.map((s, idx) => (
                  <tr key={s.id}>
                    <td className="py-2 px-2 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2 px-2 font-mono font-bold text-teal-700 dark:text-teal-400">{s.surgeryNumber}</td>
                    <td className="py-2 px-2 font-mono text-[11px]" dir="ltr">{s.scheduledDate} {s.scheduledTime}</td>
                    <td className="py-2 px-2 font-bold text-slate-900 dark:text-slate-100">{getPatientName(s.patientId)}</td>
                    <td className="py-2 px-2 font-medium">{s.procedureName}</td>
                    <td className="py-2 px-2">{s.orRoom}</td>
                    <td className="py-2 px-2">{getDoctorName(s.surgeonId)}</td>
                    <td className="py-2 px-2 text-center font-mono">{s.durationMinutes} د</td>
                    <td className="py-2 px-2 text-left font-mono font-bold">{s.estimatedFee.toLocaleString("en-US")} {currency}</td>
                    <td className="py-2 px-2 text-center">
                      <Badge variant={s.status === "completed" ? "emerald" : s.status === "cancelled" ? "rose" : "indigo"}>
                        {SURGERY_STATUS_LABELS[s.status] ?? s.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {surgeries.length === 0 && <EmptyLedgerRow cols={10} />}
              </tbody>
              {surgeries.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-extrabold">
                    <td colSpan={7} className="py-2.5 px-2">إجمالي العمليات خلال الفترة ({surgeries.length} عملية)</td>
                    <td className="py-2.5 px-2 text-center font-mono">{surgTotalMinutes} دقيقة</td>
                    <td className="py-2.5 px-2 text-left font-mono text-emerald-700 dark:text-emerald-400">{surgTotalFees.toLocaleString("en-US")} {currency}</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* 5. DIAGNOSTICS LEDGER */}
        {ledgerType === "diagnostics" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">التاريخ</th>
                  <th className="py-2 px-2">رقم الطلب</th>
                  <th className="py-2 px-2">القسم</th>
                  <th className="py-2 px-2">المريض</th>
                  <th className="py-2 px-2">المصدر</th>
                  <th className="py-2 px-2">الفحوصات المطلوبة</th>
                  <th className="py-2 px-2 text-left">القيمة</th>
                  <th className="py-2 px-2 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {diagnostics.map((d, idx) => (
                  <tr key={d.id}>
                    <td className="py-2 px-2 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2 px-2 font-mono text-[11px]" dir="ltr">{d.date}</td>
                    <td className="py-2 px-2 font-mono font-bold text-sky-700 dark:text-sky-400">{d.orderNumber}</td>
                    <td className="py-2 px-2 font-bold">{d.type}</td>
                    <td className="py-2 px-2 font-bold text-slate-900 dark:text-slate-100">{d.patientName}</td>
                    <td className="py-2 px-2 font-mono">{d.source}</td>
                    <td className="py-2 px-2 max-w-xs truncate">{d.summary}</td>
                    <td className="py-2 px-2 text-left font-mono font-bold">{d.price.toLocaleString("en-US")} {currency}</td>
                    <td className="py-2 px-2 text-center">
                      <Badge variant={d.status === "مكتمل" || d.status === "تم التقرير" ? "emerald" : "amber"}>
                        {d.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {diagnostics.length === 0 && <EmptyLedgerRow cols={9} />}
              </tbody>
              {diagnostics.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-extrabold">
                    <td colSpan={7} className="py-2.5 px-2">إجمالي طلبات المعمل والأشعة ({diagnostics.length} طلب)</td>
                    <td className="py-2.5 px-2 text-left font-mono text-teal-700 dark:text-teal-400">{diagTotalPrice.toLocaleString("en-US")} {currency}</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* 6. PHARMACY DISPENSE LEDGER */}
        {ledgerType === "pharmacy" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">التاريخ</th>
                  <th className="py-2 px-2">رقم الروشتة</th>
                  <th className="py-2 px-2">المريض</th>
                  <th className="py-2 px-2">الطبيب</th>
                  <th className="py-2 px-2 text-center">الأصناف</th>
                  <th className="py-2 px-2 text-left">القيمة</th>
                  <th className="py-2 px-2 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dispenseOrders.map((o, idx) => (
                  <tr key={o.id}>
                    <td className="py-2 px-2 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2 px-2 font-mono text-[11px]" dir="ltr">{o.createdAt}</td>
                    <td className="py-2 px-2 font-mono font-bold text-teal-700 dark:text-teal-400">{o.rxNumber}</td>
                    <td className="py-2 px-2 font-bold text-slate-900 dark:text-slate-100">{getPatientName(o.patientId)}</td>
                    <td className="py-2 px-2">{getDoctorName(o.doctorId)}</td>
                    <td className="py-2 px-2 text-center font-mono">{o.items.length}</td>
                    <td className="py-2 px-2 text-left font-mono font-bold">{o.totalAmount.toLocaleString("en-US")} {currency}</td>
                    <td className="py-2 px-2 text-center">
                      <Badge variant={o.status === "dispensed" ? "emerald" : "amber"}>
                        {o.status === "dispensed" ? "تم الصرف" : "قيد الانتظار"}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {dispenseOrders.length === 0 && <EmptyLedgerRow cols={8} />}
              </tbody>
              {dispenseOrders.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-extrabold">
                    <td colSpan={6} className="py-2.5 px-2">إجمالي صرف الصيدلية ({dispenseOrders.length} روشتة)</td>
                    <td className="py-2.5 px-2 text-left font-mono text-emerald-700 dark:text-emerald-400">{pharmTotalAmount.toLocaleString("en-US")} {currency}</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* 7. NEW PATIENTS REGISTER */}
        {ledgerType === "patients" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">تاريخ التسجيل</th>
                  <th className="py-2 px-2">MRN</th>
                  <th className="py-2 px-2">اسم المريض</th>
                  <th className="py-2 px-2">الرقم القومي</th>
                  <th className="py-2 px-2 text-center">السن / النوع</th>
                  <th className="py-2 px-2">الموبايل</th>
                  <th className="py-2 px-2 text-center">الفصيلة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {patients.map((p, idx) => (
                  <tr key={p.id}>
                    <td className="py-2 px-2 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2 px-2 font-mono text-[11px]" dir="ltr">{p.createdAt}</td>
                    <td className="py-2 px-2 font-mono font-bold text-teal-700 dark:text-teal-400">{p.mrn}</td>
                    <td className="py-2 px-2 font-bold text-slate-900 dark:text-slate-100">{p.fullName}</td>
                    <td className="py-2 px-2 font-mono">{p.nationalId}</td>
                    <td className="py-2 px-2 text-center">{p.age} سنة • {p.gender === "male" ? "ذكر" : "أنثى"}</td>
                    <td className="py-2 px-2 font-mono" dir="ltr">{p.phone}</td>
                    <td className="py-2 px-2 text-center">
                      <Badge variant="rose">{p.bloodGroup}</Badge>
                    </td>
                  </tr>
                ))}
                {patients.length === 0 && <EmptyLedgerRow cols={8} />}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function EmptyLedgerRow({ cols }: { cols: number }) {
  return (
    <tr>
      <td colSpan={cols} className="py-10 text-center text-slate-400">
        لا توجد سجلات مطابقة في الفترة الزمنية المحددة — جرّب توسيع نطاق التاريخ من الشريط العلوي
      </td>
    </tr>
  );
}
