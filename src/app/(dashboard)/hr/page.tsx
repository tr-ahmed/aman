"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  Fingerprint,
  Plus,
  Printer,
  Stethoscope,
  UserCheck,
  UserCog,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { AttendanceBiometricPanel } from "@/components/hr/AttendanceBiometricPanel";
import { ROLE_LABELS } from "@/data/catalogs";
import type { LeaveRequest, StaffMember, UserRole } from "@/types/his";
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

const WEEK_DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

export default function HrPage() {
  const {
    state,
    addStaffMember,
    updateStaffMember,
    toggleStaffAttendance,
    createLeaveRequest,
    updateLeaveRequestStatus,
    notify,
  } = useHis();

  const [hrTab, setHrTab] = useState<"directory" | "attendance" | "roster" | "leaves" | "payroll">("directory");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [payslipRow, setPayslipRow] = useState<{
    member: StaffMember;
    doctorShare: number;
    shiftBonus: number;
    deductions: number;
    netSalary: number;
  } | null>(null);

  const [leaveForm, setLeaveForm] = useState({
    staffId: state.staff[0]?.id ?? "",
    leaveType: "سنوية" as LeaveRequest["leaveType"],
    fromDate: "2026-12-26",
    toDate: "2026-12-28",
    days: 3,
    reason: "",
  });

  const [form, setForm] = useState({
    name: "",
    role: "doctor" as UserRole,
    jobTitle: "أخصائي باطنة",
    specialty: "باطنة عامة",
    departmentId: state.departments[0]?.id ?? "dept-im",
    phone: "",
    email: "",
    shift: "صباحي (8ص - 4م)" as StaffMember["shift"],
    scheduleDays: ["السبت", "الأحد", "الثلاثاء", "الخميس"] as string[],
    consultationFee: 350,
    doctorSharePercent: 55,
    monthlySalary: 14000,
  });

  const filtered = state.staff.filter((s) =>
    roleFilter === "all" ? true : s.role === roleFilter
  );

  const totalPayroll = state.staff.reduce((sum, s) => sum + s.monthlySalary, 0);

  const payrollRows = useMemo(() => {
    return state.staff.map((member) => {
      const docInvoices = state.invoices.filter((i) => i.doctorId === member.id);
      const grossRev =
        docInvoices.reduce((s, i) => s + i.subtotal, 0) +
        state.surgeries
          .filter((sr) => sr.surgeonId === member.id && sr.status !== "cancelled")
          .reduce((s, sr) => s + sr.estimatedFee, 0);
      const doctorShare =
        member.role === "doctor" || member.role === "emergency"
          ? Math.round((grossRev * member.doctorSharePercent) / 100)
          : 0;
      const shiftBonus = member.shift.includes("ليلي") ? 1200 : member.shift.includes("مسائي") ? 600 : 0;
      const unpaidLeaveDays = state.leaveRequests
        .filter((l) => l.staffId === member.id && l.status === "approved" && l.leaveType === "بدون أجر")
        .reduce((s, l) => s + l.days, 0);
      const deductions = Math.round((member.monthlySalary / 30) * unpaidLeaveDays);
      const netSalary = member.monthlySalary + doctorShare + shiftBonus - deductions;
      return { member, doctorShare, shiftBonus, deductions, netSalary };
    });
  }, [state.staff, state.invoices, state.surgeries, state.leaveRequests]);

  const totalNetPayroll = payrollRows.reduce((s, r) => s + r.netSalary, 0);

  const exportPayrollCsv = () => {
    const header = ["الكود", "الاسم", "الوظيفة", "الراتب الأساسي", "نسبة الطبيب", "بدل الوردية", "الخصومات", "صافي الراتب"];
    const rows = payrollRows.map((r) => [
      r.member.employeeCode,
      r.member.name,
      r.member.jobTitle,
      r.member.monthlySalary,
      r.doctorShare,
      r.shiftBonus,
      r.deductions,
      r.netSalary,
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aman-his-monthly-payroll.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("success", "تم تصدير مسير الرواتب الشهري بصيغة Excel (CSV)");
  };

  const toggleDayInList = (days: string[], day: string) =>
    days.includes(day) ? days.filter((d) => d !== day) : [...days, day];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addStaffMember({
      ...form,
      employeeCode: `EMP-${801 + state.staff.length}`,
      attendanceStatus: "present",
      isActive: true,
    });
    setAddOpen(false);
    setForm((prev) => ({ ...prev, name: "", phone: "", email: "" }));
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    updateStaffMember(editingStaff.id, {
      name: editingStaff.name,
      jobTitle: editingStaff.jobTitle,
      departmentId: editingStaff.departmentId,
      shift: editingStaff.shift,
      scheduleDays: editingStaff.scheduleDays,
      consultationFee: Number(editingStaff.consultationFee),
      doctorSharePercent: Number(editingStaff.doctorSharePercent),
      monthlySalary: Number(editingStaff.monthlySalary),
      phone: editingStaff.phone,
    });
    setEditingStaff(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الموارد البشرية وجداول الأطباء والورديات (HR & Roster)"
        subtitle="دليل الكادر الطبي والتمريضي والإداري، مواعيد العيادات والنوبتجيات، الحضور، وكشف الرواتب"
        actions={
          <button type="button" onClick={() => setAddOpen(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            إضافة طبيب / موظف جديد
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="إجمالي الكادر" value={state.staff.length} icon={Users} tone="teal" />
        <StatCard
          title="الأطباء والاستشاريون"
          value={state.staff.filter((s) => s.role === "doctor" || s.role === "emergency").length}
          icon={Stethoscope}
          tone="sky"
        />
        <StatCard
          title="متواجدون بالوردية الآن"
          value={state.staff.filter((s) => s.attendanceStatus === "present").length}
          icon={UserCheck}
          tone="emerald"
        />
        <StatCard
          title="إجمالي الرواتب الأساسية"
          value={`${totalPayroll.toLocaleString("en-US")} ${state.settings.currency}`}
          icon={UserCog}
          tone="indigo"
        />
      </div>

      {/* HR 5-Tab Switcher */}
      <div className="no-print flex flex-wrap gap-2">
        {[
          { id: "directory", label: `دليل الكادر (${state.staff.length})`, icon: Users },
          { id: "attendance", label: `الحضور والانصراف والبصمة (${state.attendanceLogs.length})`, icon: Fingerprint },
          { id: "roster", label: "جدول النوبتجيات (Roster)", icon: CalendarDays },
          { id: "leaves", label: `طلبات الإجازات (${state.leaveRequests.length})`, icon: UserCheck },
          { id: "payroll", label: "مسير الرواتب (Payroll)", icon: Wallet },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setHrTab(t.id as typeof hrTab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                hrTab === t.id
                  ? "bg-teal-600 text-white shadow-sm"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {hrTab === "attendance" && <AttendanceBiometricPanel />}

      {hrTab === "directory" && (
      <Card
        title="سجل الأطباء والتمريض والموظفين"
        noPadding
        action={
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            <option value="all">جميع الوظائف ({state.staff.length})</option>
            <option value="doctor">أطباء العيادات</option>
            <option value="emergency">أطباء الطوارئ</option>
            <option value="nurse">التمريض</option>
            <option value="lab">المعمل</option>
            <option value="radiology">الأشعة</option>
            <option value="pharmacy">الصيدلية</option>
            <option value="reception">الاستقبال</option>
            <option value="cashier">الخزنة</option>
          </select>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs sm:text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">الكود والاسم</th>
                <th className="px-4 py-3">الدور والقسم</th>
                <th className="px-4 py-3">الوردية وأيام العمل</th>
                <th className="px-4 py-3">سعر الكشف / النسبة</th>
                <th className="px-4 py-3">الراتب الأساسي</th>
                <th className="px-4 py-3">الحضور</th>
                <th className="px-4 py-3">تعديل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((member) => {
                const dept = state.departments.find((d) => d.id === member.departmentId);
                return (
                  <tr key={member.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-extrabold text-slate-900 dark:text-slate-100">{member.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {member.employeeCode} • {member.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{member.jobTitle}</p>
                      <p className="text-[11px] text-teal-700 dark:text-teal-400">
                        {ROLE_LABELS[member.role]} • {dept?.nameAr}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{member.shift}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {member.scheduleDays.map((day) => (
                          <span
                            key={day}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold"
                          >
                            {day}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      {member.consultationFee > 0 ? (
                        <div>
                          <p className="font-bold text-slate-900 dark:text-slate-100">
                            {member.consultationFee} {state.settings.currency}
                          </p>
                          <p className="text-teal-700 dark:text-teal-400 font-bold">
                            نسبة {member.doctorSharePercent}%
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                      {member.monthlySalary.toLocaleString("en-US")} {state.settings.currency}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleStaffAttendance(member.id)}
                        className="cursor-pointer"
                        title="اضغط لتبديل حالة الحضور"
                      >
                        <Badge
                          variant={
                            member.attendanceStatus === "present"
                              ? "emerald"
                              : member.attendanceStatus === "on_leave"
                                ? "amber"
                                : "slate"
                          }
                        >
                          <CalendarDays className="w-3 h-3" />
                          {member.attendanceStatus === "present"
                            ? "حاضر بالوردية"
                            : member.attendanceStatus === "on_leave"
                              ? "في إجازة"
                              : "راحة أسبوعية"}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setEditingStaff({ ...member })}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="تعديل البيانات والوردية"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      )}

      {/* TAB 2: VISUAL WEEKLY SHIFT ROSTER */}
      {hrTab === "roster" && (
        <Card
          title="جدول النوبتجيات الأسبوعي البصري (Weekly Shift Roster)"
          subtitle="توزيع الأطباء والتمريض والموظفين حسب أيام الأسبوع والورديات (صباحي / مسائي / ليلي)"
          noPadding
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-3">اليوم</th>
                  <th className="px-3 py-3">الوردية الصباحية (8ص - 4م)</th>
                  <th className="px-3 py-3">الوردية المسائية (4م - 12ص)</th>
                  <th className="px-3 py-3">الوردية الليلية (12ص - 8ص)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {WEEK_DAYS.map((day) => {
                  const morning = state.staff.filter(
                    (s) => s.scheduleDays.includes(day) && s.shift.includes("صباحي")
                  );
                  const evening = state.staff.filter(
                    (s) => s.scheduleDays.includes(day) && s.shift.includes("مسائي")
                  );
                  const night = state.staff.filter(
                    (s) => s.scheduleDays.includes(day) && s.shift.includes("ليلي")
                  );
                  return (
                    <tr key={day} className="align-top hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-3 py-3 font-extrabold text-teal-800 dark:text-teal-300 whitespace-nowrap">
                        {day}
                      </td>
                      {[morning, evening, night].map((list, idx) => (
                        <td key={idx} className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {list.length > 0 ? (
                              list.map((m) => (
                                <span
                                  key={m.id}
                                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-200"
                                >
                                  {m.name} <span className="text-slate-400 font-normal">({ROLE_LABELS[m.role]})</span>
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-slate-400">—</span>
                            )}
                          </div>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: LEAVE REQUESTS */}
      {hrTab === "leaves" && (
        <Card
          title={`طلبات الإجازات (${state.leaveRequests.length})`}
          subtitle="اعتماد أي إجازة يُحدّث حالة حضور الموظف تلقائياً ويُخصم في مسير الرواتب لو بدون أجر"
          noPadding
          action={
            <button type="button" onClick={() => setLeaveOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              تقديم طلب إجازة
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-4 py-3">الموظف</th>
                  <th className="px-4 py-3">نوع الإجازة</th>
                  <th className="px-4 py-3">الفترة</th>
                  <th className="px-4 py-3 text-center">الأيام</th>
                  <th className="px-4 py-3">السبب</th>
                  <th className="px-4 py-3 text-center">الحالة / القرار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.leaveRequests.map((lv) => (
                  <tr key={lv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">{lv.staffName}</td>
                    <td className="px-4 py-3"><Badge variant="sky">{lv.leaveType}</Badge></td>
                    <td className="px-4 py-3 font-mono text-xs" dir="ltr">{lv.fromDate} → {lv.toDate}</td>
                    <td className="px-4 py-3 text-center font-mono font-bold">{lv.days}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{lv.reason}</td>
                    <td className="px-4 py-3 text-center">
                      {lv.status === "pending" ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateLeaveRequestStatus(lv.id, "approved")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            اعتماد
                          </button>
                          <button
                            type="button"
                            onClick={() => updateLeaveRequestStatus(lv.id, "rejected")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            رفض
                          </button>
                        </div>
                      ) : (
                        <Badge variant={lv.status === "approved" ? "emerald" : "rose"}>
                          {lv.status === "approved" ? `معتمدة (${lv.reviewedBy ?? ""})` : "مرفوضة"}
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 4: MONTHLY PAYROLL & A4 PAYSLIP */}
      {hrTab === "payroll" && (
        <Card
          title="مسير الرواتب الشهري (Monthly Payroll Sheet)"
          subtitle="يحسب تلقائياً: الراتب الأساسي + مستحقات نسبة الطبيب الحية + بدل النوبتجيات − الخصومات"
          noPadding
          action={
            <div className="no-print flex items-center gap-2">
              <button type="button" onClick={exportPayrollCsv} className={btnSecondary}>
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                تصدير Excel
              </button>
              <button type="button" onClick={() => window.print()} className={btnPrimary}>
                <Printer className="w-4 h-4" />
                طباعة مسير الرواتب (A4)
              </button>
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="px-3 py-3">الكود / الموظف</th>
                  <th className="px-3 py-3 text-left">الراتب الأساسي</th>
                  <th className="px-3 py-3 text-left">نسبة الطبيب</th>
                  <th className="px-3 py-3 text-left">بدل الوردية</th>
                  <th className="px-3 py-3 text-left">الخصومات</th>
                  <th className="px-3 py-3 text-left">صافي المستحق</th>
                  <th className="px-3 py-3 text-center no-print">مفردات مرتب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payrollRows.map((row) => (
                  <tr key={row.member.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{row.member.name}</p>
                      <p className="text-[11px] text-slate-500">{row.member.employeeCode} • {row.member.jobTitle}</p>
                    </td>
                    <td className="px-3 py-2.5 text-left font-mono">{row.member.monthlySalary.toLocaleString("en-US")}</td>
                    <td className="px-3 py-2.5 text-left font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                      {row.doctorShare.toLocaleString("en-US")}
                    </td>
                    <td className="px-3 py-2.5 text-left font-mono text-sky-600 dark:text-sky-400">
                      {row.shiftBonus.toLocaleString("en-US")}
                    </td>
                    <td className="px-3 py-2.5 text-left font-mono text-rose-600 dark:text-rose-400">
                      {row.deductions.toLocaleString("en-US")}
                    </td>
                    <td className="px-3 py-2.5 text-left font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                      {row.netSalary.toLocaleString("en-US")} {state.settings.currency}
                    </td>
                    <td className="px-3 py-2.5 text-center no-print">
                      <button
                        type="button"
                        onClick={() => setPayslipRow(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-teal-600 hover:text-white transition cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Payslip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-extrabold">
                  <td colSpan={5} className="px-3 py-3 text-slate-900 dark:text-slate-100">
                    إجمالي صافي مسير الرواتب الشهري ({payrollRows.length} موظف)
                  </td>
                  <td className="px-3 py-3 text-left font-mono text-emerald-700 dark:text-emerald-400">
                    {totalNetPayroll.toLocaleString("en-US")} {state.settings.currency}
                  </td>
                  <td className="no-print" />
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}

      {/* New Leave Request Modal */}
      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)} title="تقديم طلب إجازة جديد">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const st = state.staff.find((s) => s.id === leaveForm.staffId);
            if (!st) return;
            createLeaveRequest({
              staffId: st.id,
              staffName: st.name,
              leaveType: leaveForm.leaveType,
              fromDate: leaveForm.fromDate,
              toDate: leaveForm.toDate,
              days: Number(leaveForm.days) || 1,
              reason: leaveForm.reason.trim() || "طلب إجازة",
            });
            setLeaveOpen(false);
            setLeaveForm((f) => ({ ...f, reason: "" }));
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelCls}>الموظف / الطبيب *</label>
            <select
              value={leaveForm.staffId}
              onChange={(e) => setLeaveForm({ ...leaveForm, staffId: e.target.value })}
              className={inputCls}
            >
              {state.staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name} — {s.jobTitle}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>نوع الإجازة</label>
              <select
                value={leaveForm.leaveType}
                onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value as LeaveRequest["leaveType"] })}
                className={inputCls}
              >
                <option value="سنوية">سنوية</option>
                <option value="مرضية">مرضية</option>
                <option value="عارضة">عارضة</option>
                <option value="بدون أجر">بدون أجر</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>عدد الأيام</label>
              <input
                type="number"
                min={1}
                value={leaveForm.days}
                onChange={(e) => setLeaveForm({ ...leaveForm, days: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>من تاريخ</label>
              <input type="date" value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} className={inputCls} dir="ltr" />
            </div>
            <div>
              <label className={labelCls}>إلى تاريخ</label>
              <input type="date" value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} className={inputCls} dir="ltr" />
            </div>
          </div>
          <div>
            <label className={labelCls}>السبب</label>
            <input value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLeaveOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>إرسال طلب الإجازة</button>
          </div>
        </form>
      </Modal>

      {/* Individual A4 Payslip Modal */}
      <Modal
        open={Boolean(payslipRow)}
        onClose={() => setPayslipRow(null)}
        title="مفردات مرتب رسمية (Official Payslip — A4)"
        maxWidth="max-w-xl"
      >
        {payslipRow && (
          <div className="space-y-4">
            <div className="print-container bg-white text-slate-900 border-2 border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
              <div className="flex items-start justify-between border-b-2 border-teal-700 pb-3">
                <div className="flex items-center gap-3">
                  <HospitalLogo variant="mark" className="w-12 h-12" />
                  <div>
                    <h3 className="text-base font-extrabold">{state.settings.nameAr}</h3>
                    <p className="text-teal-700 font-bold">إدارة الموارد البشرية — قسيمة مفردات مرتب</p>
                  </div>
                </div>
                <div className="text-left font-mono">
                  <p className="font-extrabold text-teal-800">{payslipRow.member.employeeCode}</p>
                  <p className="text-[11px] text-slate-500">ديسمبر 2026</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div><span className="text-slate-500">الاسم:</span> <strong>{payslipRow.member.name}</strong></div>
                <div><span className="text-slate-500">الوظيفة:</span> <strong>{payslipRow.member.jobTitle}</strong></div>
                <div><span className="text-slate-500">الوردية:</span> <strong>{payslipRow.member.shift}</strong></div>
                <div><span className="text-slate-500">الدور:</span> <strong>{ROLE_LABELS[payslipRow.member.role]}</strong></div>
              </div>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                <div className="flex justify-between px-3 py-2"><span>الراتب الأساسي</span><strong className="font-mono">{payslipRow.member.monthlySalary.toLocaleString("en-US")} {state.settings.currency}</strong></div>
                <div className="flex justify-between px-3 py-2"><span>مستحق نسبة الطبيب</span><strong className="font-mono text-indigo-700">+{payslipRow.doctorShare.toLocaleString("en-US")} {state.settings.currency}</strong></div>
                <div className="flex justify-between px-3 py-2"><span>بدل الوردية والنوبتجيات</span><strong className="font-mono text-sky-700">+{payslipRow.shiftBonus.toLocaleString("en-US")} {state.settings.currency}</strong></div>
                <div className="flex justify-between px-3 py-2"><span>الخصومات والإجازات بدون أجر</span><strong className="font-mono text-rose-600">-{payslipRow.deductions.toLocaleString("en-US")} {state.settings.currency}</strong></div>
                <div className="flex justify-between px-3 py-2.5 bg-teal-50 font-extrabold text-sm"><span>صافي الراتب المستحق</span><span className="font-mono text-teal-800">{payslipRow.netSalary.toLocaleString("en-US")} {state.settings.currency}</span></div>
              </div>
            </div>
            <div className="no-print flex justify-end gap-2">
              <button type="button" onClick={() => setPayslipRow(null)} className={btnSecondary}>إغلاق</button>
              <button type="button" onClick={() => window.print()} className={btnPrimary}>
                <Printer className="w-4 h-4" />
                طباعة مفردات المرتب (A4)
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Staff Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="إضافة عضو جديد لطاقم المستشفى">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الاسم الكامل *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: د. حسام الدين طارق"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>الدور الوظيفي</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                className={inputCls}
              >
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>المسمى الوظيفي</label>
              <input
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>القسم</label>
              <select
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className={inputCls}
              >
                {state.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameAr}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>رقم الهاتف</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>البريد الإلكتروني</label>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="staff@aman-elhayat.eg"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>الوردية</label>
              <select
                value={form.shift}
                onChange={(e) => setForm({ ...form, shift: e.target.value as StaffMember["shift"] })}
                className={inputCls}
              >
                <option value="صباحي (8ص - 4م)">صباحي (8ص - 4م)</option>
                <option value="مسائي (4م - 12ص)">مسائي (4م - 12ص)</option>
                <option value="ليلي (12ص - 8ص)">ليلي (12ص - 8ص)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الراتب الشهري الأساسي ({state.settings.currency})</label>
              <input
                type="number"
                value={form.monthlySalary}
                onChange={(e) => setForm({ ...form, monthlySalary: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>سعر الكشف (للأطباء)</label>
              <input
                type="number"
                value={form.consultationFee}
                onChange={(e) => setForm({ ...form, consultationFee: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>نسبة الطبيب (%)</label>
              <input
                type="number"
                value={form.doctorSharePercent}
                onChange={(e) => setForm({ ...form, doctorSharePercent: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>أيام العمل الأسبوعية</label>
              <div className="flex flex-wrap gap-1.5">
                {WEEK_DAYS.map((day) => {
                  const active = form.scheduleDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setForm({ ...form, scheduleDays: toggleDayInList(form.scheduleDays, day) })
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        active
                          ? "bg-teal-600 text-white border-teal-600"
                          : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              حفظ وإضافة للطاقم
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Staff Modal */}
      <Modal
        open={Boolean(editingStaff)}
        onClose={() => setEditingStaff(null)}
        title={`تعديل بيانات — ${editingStaff?.name ?? ""}`}
      >
        {editingStaff && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>الاسم</label>
                <input
                  value={editingStaff.name}
                  onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>المسمى الوظيفي</label>
                <input
                  value={editingStaff.jobTitle}
                  onChange={(e) => setEditingStaff({ ...editingStaff, jobTitle: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>الوردية</label>
                <select
                  value={editingStaff.shift}
                  onChange={(e) =>
                    setEditingStaff({ ...editingStaff, shift: e.target.value as StaffMember["shift"] })
                  }
                  className={inputCls}
                >
                  <option value="صباحي (8ص - 4م)">صباحي (8ص - 4م)</option>
                  <option value="مسائي (4م - 12ص)">مسائي (4م - 12ص)</option>
                  <option value="ليلي (12ص - 8ص)">ليلي (12ص - 8ص)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>الراتب الأساسي ({state.settings.currency})</label>
                <input
                  type="number"
                  value={editingStaff.monthlySalary}
                  onChange={(e) =>
                    setEditingStaff({ ...editingStaff, monthlySalary: Number(e.target.value) })
                  }
                  className={inputCls}
                  dir="ltr"
                />
              </div>
              <div>
                <label className={labelCls}>سعر الكشف</label>
                <input
                  type="number"
                  value={editingStaff.consultationFee}
                  onChange={(e) =>
                    setEditingStaff({ ...editingStaff, consultationFee: Number(e.target.value) })
                  }
                  className={inputCls}
                  dir="ltr"
                />
              </div>
              <div>
                <label className={labelCls}>نسبة الطبيب (%)</label>
                <input
                  type="number"
                  value={editingStaff.doctorSharePercent}
                  onChange={(e) =>
                    setEditingStaff({ ...editingStaff, doctorSharePercent: Number(e.target.value) })
                  }
                  className={inputCls}
                  dir="ltr"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>أيام العمل</label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((day) => {
                    const active = editingStaff.scheduleDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setEditingStaff({
                            ...editingStaff,
                            scheduleDays: toggleDayInList(editingStaff.scheduleDays, day),
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          active
                            ? "bg-teal-600 text-white border-teal-600"
                            : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingStaff(null)} className={btnSecondary}>إلغاء</button>
              <button type="submit" className={btnPrimary}>حفظ التعديلات</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
