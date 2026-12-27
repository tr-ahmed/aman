"use client";

import React, { startTransition, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BedDouble,
  Building2,
  CalendarRange,
  FileSpreadsheet,
  FlaskConical,
  Pill,
  Printer,
  Stethoscope,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useHis } from "@/store/HisContext";
import { useTheme } from "@/store/ThemeContext";
import { Badge, Card, PageHeader, btnPrimary, btnSecondary, inputCls } from "@/components/ui/UiKit";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { TimeBoundReportsPanel, isDateInRange } from "@/components/reports/TimeBoundReportsPanel";

type ReportTab =
  | "ledgers"
  | "executive"
  | "clinical"
  | "operations"
  | "diagnostics"
  | "financial"
  | "pharmacy";

type PeriodFilter = "all" | "quarter" | "month" | "week" | "today" | "custom";

const HISTORICAL_MONTHS = [
  { month: "يوليو", opd: 420, ipd: 58, revenue: 315000 },
  { month: "أغسطس", opd: 465, ipd: 64, revenue: 358000 },
  { month: "سبتمبر", opd: 510, ipd: 72, revenue: 402000 },
  { month: "أكتوبر", opd: 548, ipd: 79, revenue: 446000 },
  { month: "نوفمبر", opd: 590, ipd: 85, revenue: 489000 },
];

const CHART_COLORS = [
  "#0d9488",
  "#0284c7",
  "#6366f1",
  "#f59e0b",
  "#ec4899",
  "#10b981",
  "#8b5cf6",
  "#ef4444",
];

const REPORT_TABS: { id: ReportTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "ledgers", label: "التقارير الزمنية التفصيلية (Date-Range Ledgers)", shortLabel: "كشوفات زمنية", icon: CalendarRange },
  { id: "executive", label: "الملخص التنفيذي (Executive BI)", shortLabel: "تنفيذي", icon: BarChart3 },
  { id: "clinical", label: "الإحصاءات الطبية والطوارئ (Clinical & ER)", shortLabel: "طبي وطوارئ", icon: Stethoscope },
  { id: "operations", label: "إشغال الأسرّة والعمليات (BOR & OR)", shortLabel: "أسرّة وعمليات", icon: BedDouble },
  { id: "diagnostics", label: "المعمل والأشعة وبنك الدم (Diagnostics)", shortLabel: "معمل وأشعة ودم", icon: FlaskConical },
  { id: "financial", label: "المالية وإنتاجية الأطباء والتأمين (Finance)", shortLabel: "مالية وأطباء", icon: Wallet },
  { id: "pharmacy", label: "الصيدلية والمخزون الطبي (Pharmacy & Stock)", shortLabel: "صيدلية ومخزون", icon: Pill },
];

const WARD_LABELS: Record<string, string> = {
  general: "داخلي عام",
  private: "غرف خاصة",
  vip: "أجنحة VIP",
  icu: "العناية المركزة (ICU)",
  nicu: "حضّانات الأطفال (NICU)",
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "نقدي (Cash)",
  card: "بطاقة بنكية (Card)",
  transfer: "تحويل بنكي",
  insurance: "تأمين طبي",
  mixed: "دفع مختلط",
};

const ESI_META: Record<number, { label: string; color: string }> = {
  1: { label: "ESI-1 إنعاش فوري", color: "#ef4444" },
  2: { label: "ESI-2 طارئ حرج", color: "#f97316" },
  3: { label: "ESI-3 عاجل", color: "#f59e0b" },
  4: { label: "ESI-4 شبه عاجل", color: "#10b981" },
  5: { label: "ESI-5 غير عاجل", color: "#0ea5e9" },
};

export default function ReportsPage() {
  const { state, notify } = useHis();
  const { isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<ReportTab>("ledgers");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [reportDateStr, setReportDateStr] = useState<string>("2026-12-23");

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    startTransition(() => {
      setReportDateStr(today);
    });
  }, []);

  const applyPeriodPreset = (preset: PeriodFilter) => {
    setPeriodFilter(preset);
    if (preset === "all") {
      setFromDate("");
      setToDate("");
      return;
    }
    const base = new Date(reportDateStr + "T12:00:00");
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const endIso = fmt(base);
    if (preset === "today") {
      setFromDate(endIso);
      setToDate(endIso);
    } else if (preset === "week") {
      const start = new Date(base);
      start.setDate(start.getDate() - 6);
      setFromDate(fmt(start));
      setToDate(endIso);
    } else if (preset === "month") {
      const start = new Date(base.getFullYear(), base.getMonth(), 1);
      setFromDate(fmt(start));
      setToDate(endIso);
    } else if (preset === "quarter") {
      const start = new Date(base);
      start.setMonth(start.getMonth() - 3);
      setFromDate(fmt(start));
      setToDate(endIso);
    }
  };

  const periodLabel =
    fromDate || toDate
      ? `من ${fromDate || "البداية"} إلى ${toDate || reportDateStr}`
      : "الفترة الكاملة (الكل)";

  const selectedDeptObj = state.departments.find((d) => d.id === deptFilter);
  const activeTabMeta = REPORT_TABS.find((t) => t.id === activeTab) ?? REPORT_TABS[0];

  const gridStroke = isDark ? "#1e293b" : "#e2e8f0";
  const tickColor = isDark ? "#94a3b8" : "#475569";
  const tooltipStyle = {
    borderRadius: "12px",
    border: `1px solid ${isDark ? "#334155" : "#e2e8f0"}`,
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    color: isDark ? "#f1f5f9" : "#0f172a",
    fontSize: "12px",
  };

  // Filtered subsets strictly bounded by [fromDate, toDate] + department filter
  const filteredAppointments = useMemo(
    () =>
      state.appointments.filter(
        (a) =>
          isDateInRange(a.date || a.createdAt, fromDate, toDate) &&
          (deptFilter === "all" || a.departmentId === deptFilter)
      ),
    [state.appointments, deptFilter, fromDate, toDate]
  );

  const filteredEncounters = useMemo(
    () =>
      state.encounters.filter(
        (e) =>
          isDateInRange(e.date, fromDate, toDate) &&
          (deptFilter === "all" || e.departmentId === deptFilter)
      ),
    [state.encounters, deptFilter, fromDate, toDate]
  );

  const filteredInvoices = useMemo(
    () =>
      state.invoices.filter(
        (i) =>
          isDateInRange(i.createdAt, fromDate, toDate) &&
          (deptFilter === "all" || i.departmentName === selectedDeptObj?.nameAr)
      ),
    [state.invoices, deptFilter, selectedDeptObj, fromDate, toDate]
  );

  // ==================== 1. EXECUTIVE METRICS ====================
  const liveTotalRevenue = filteredInvoices.reduce((sum, i) => sum + i.subtotal, 0);
  const totalCollected = filteredInvoices.reduce((s, i) => s + i.paidAmount, 0);
  const totalInsurance = filteredInvoices.reduce((s, i) => s + i.insuranceCovered, 0);
  const totalOutstanding = filteredInvoices.reduce(
    (s, i) => s + Math.max(0, i.patientDue - i.paidAmount),
    0
  );

  const occupiedBeds = state.beds.filter((b) => b.status === "occupied").length;
  const bedOccupancyRate = state.beds.length
    ? Math.round((occupiedBeds / state.beds.length) * 100)
    : 0;

  const monthlyTrend = useMemo(
    () => [
      ...HISTORICAL_MONTHS,
      {
        month: "ديسمبر (حي)",
        opd: 635 + filteredAppointments.length,
        ipd: 90 + state.admissions.length,
        revenue: 520000 + liveTotalRevenue,
      },
    ],
    [filteredAppointments.length, state.admissions.length, liveTotalRevenue]
  );

  const revenueByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    filteredInvoices.forEach((inv) => {
      inv.items.forEach((item) => {
        map[item.category] = (map[item.category] ?? 0) + item.total;
      });
    });
    return Object.entries(map)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredInvoices]);

  const genderStats = useMemo(() => {
    const male = state.patients.filter((p) => p.gender === "male").length;
    const female = state.patients.filter((p) => p.gender === "female").length;
    return [
      { name: "ذكور", value: male, color: "#0284c7" },
      { name: "إناث", value: female, color: "#ec4899" },
    ];
  }, [state.patients]);

  const ageGroupStats = useMemo(() => {
    const brackets = [
      { group: "أطفال (0-17)", count: 0 },
      { group: "شباب (18-35)", count: 0 },
      { group: "بالغون (36-55)", count: 0 },
      { group: "كبار سن (+56)", count: 0 },
    ];
    state.patients.forEach((p) => {
      if (p.age <= 17) brackets[0].count += 1;
      else if (p.age <= 35) brackets[1].count += 1;
      else if (p.age <= 55) brackets[2].count += 1;
      else brackets[3].count += 1;
    });
    return brackets;
  }, [state.patients]);

  // ==================== 2. CLINICAL & ER METRICS ====================
  const topDiagnoses = useMemo(() => {
    const map: Record<string, { code: string; nameAr: string; nameEn: string; count: number }> = {};
    filteredEncounters.forEach((enc) => {
      const key = enc.icd10Code || "N/A";
      if (!map[key]) {
        map[key] = {
          code: key,
          nameAr: enc.diagnosisAr,
          nameEn: enc.diagnosisEn,
          count: 0,
        };
      }
      map[key].count += 1;
    });
    const list = Object.values(map).sort((a, b) => b.count - a.count);
    const total = list.reduce((s, x) => s + x.count, 0) || 1;
    return list.map((item) => ({
      ...item,
      percent: Math.round((item.count / total) * 100),
    }));
  }, [filteredEncounters]);

  const opdByDepartment = useMemo(() => {
    return state.departments
      .filter((d) => d.type === "clinic")
      .map((dept) => {
        const deptAppts = state.appointments.filter((a) => a.departmentId === dept.id);
        return {
          department: dept.nameAr.replace("عيادة ", ""),
          total: deptAppts.length,
          newVisit: deptAppts.filter((a) => a.visitType === "كشف جديد").length,
          followUp: deptAppts.filter((a) => a.visitType === "متابعة" || a.visitType === "استشارة").length,
          completed: deptAppts.filter((a) => a.status === "completed").length,
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [state.departments, state.appointments]);

  const erTriageStats = useMemo(() => {
    return [1, 2, 3, 4, 5].map((lvl) => ({
      level: ESI_META[lvl].label,
      count: state.emergencyCases.filter((e) => e.triageLevel === lvl).length,
      color: ESI_META[lvl].color,
    }));
  }, [state.emergencyCases]);

  const erAdmissionRate = state.emergencyCases.length
    ? Math.round(
        (state.emergencyCases.filter((e) => e.status === "admitted").length /
          state.emergencyCases.length) *
          100
      )
    : 0;

  // Quality & Patient Safety KPIs (GAHAR)
  const whoChecklistCompliance = useMemo(() => {
    if (!state.surgeries.length) return 100;
    const totalChecks = state.surgeries.length * 6;
    const doneChecks = state.surgeries.reduce((sum, s) => {
      const vals = Object.values(s.preOpChecklist);
      return sum + vals.filter(Boolean).length;
    }, 0);
    return Math.round((doneChecks / totalChecks) * 100);
  }, [state.surgeries]);

  const cssdPassRate = useMemo(() => {
    const evaluated = state.cssdCycles.filter((c) => c.biologicalIndicator !== "pending");
    if (!evaluated.length) return 100;
    const passed = evaluated.filter((c) => c.biologicalIndicator === "passed").length;
    return Math.round((passed / evaluated.length) * 100);
  }, [state.cssdCycles]);

  const avgPhysioPainDrop = useMemo(() => {
    const allSessions = state.physioPlans.flatMap((p) => p.sessions);
    if (!allSessions.length) return 0;
    const drop = allSessions.reduce((s, x) => s + (x.painBefore - x.painAfter), 0);
    return +(drop / allSessions.length).toFixed(1);
  }, [state.physioPlans]);

  // ==================== 3. OPERATIONS, BEDS & OR METRICS ====================
  const bedsByWardType = useMemo(() => {
    const types = ["general", "private", "vip", "icu", "nicu"];
    return types.map((wt) => {
      const wardBeds = state.beds.filter((b) => b.wardType === wt);
      const occ = wardBeds.filter((b) => b.status === "occupied").length;
      const avail = wardBeds.filter((b) => b.status === "available").length;
      const clean = wardBeds.filter((b) => b.status === "cleaning" || b.status === "maintenance").length;
      const bor = wardBeds.length ? Math.round((occ / wardBeds.length) * 100) : 0;
      return {
        wardType: wt,
        name: WARD_LABELS[wt] ?? wt,
        total: wardBeds.length,
        occupied: occ,
        available: avail,
        cleaning: clean,
        bor,
      };
    });
  }, [state.beds]);

  const surgeryStats = useMemo(() => {
    const total = state.surgeries.length;
    const completed = state.surgeries.filter((s) => s.status === "completed").length;
    const inProgress = state.surgeries.filter((s) => s.status === "in_progress").length;
    const scheduled = state.surgeries.filter((s) => s.status === "scheduled" || s.status === "pre_op").length;
    const cancelled = state.surgeries.filter((s) => s.status === "cancelled").length;
    const totalMinutes = state.surgeries.reduce((sum, s) => sum + s.durationMinutes, 0);
    const totalEstRevenue = state.surgeries.reduce((sum, s) => sum + s.estimatedFee, 0);
    const byPriority = [
      { name: "مجدولة (Elective)", count: state.surgeries.filter((s) => s.priority === "elective").length, color: "#0ea5e9" },
      { name: "عاجلة (Urgent)", count: state.surgeries.filter((s) => s.priority === "urgent").length, color: "#f59e0b" },
      { name: "طارئة (Emergency)", count: state.surgeries.filter((s) => s.priority === "emergency").length, color: "#ef4444" },
    ];
    return { total, completed, inProgress, scheduled, cancelled, totalMinutes, totalEstRevenue, byPriority };
  }, [state.surgeries]);

  const equipmentReadiness = useMemo(() => {
    const total = state.equipment.length;
    const operational = state.equipment.filter((e) => e.status === "operational").length;
    const maintenance = state.equipment.filter((e) => e.status === "maintenance").length;
    const faulty = state.equipment.filter((e) => e.status === "faulty").length;
    return {
      total,
      operational,
      maintenance,
      faulty,
      uptimePercent: total ? Math.round((operational / total) * 100) : 100,
    };
  }, [state.equipment]);

  // ==================== 4. DIAGNOSTICS & BLOOD BANK METRICS ====================
  const labStats = useMemo(() => {
    const allTests = state.labOrders.flatMap((o) => o.tests);
    const completedOrders = state.labOrders.filter((o) => o.status === "completed").length;
    const criticalFlags = allTests.filter((t) => t.flag === "critical").length;
    const abnormalFlags = allTests.filter((t) => t.flag === "high" || t.flag === "low").length;
    const testFreq: Record<string, { code: string; name: string; category: string; count: number; revenue: number }> = {};
    allTests.forEach((t) => {
      if (!testFreq[t.testCode]) {
        testFreq[t.testCode] = { code: t.testCode, name: t.testName, category: t.category, count: 0, revenue: 0 };
      }
      testFreq[t.testCode].count += 1;
      testFreq[t.testCode].revenue += t.price;
    });
    const topTests = Object.values(testFreq).sort((a, b) => b.count - a.count);
    const bySource = ["OPD", "ER", "IPD", "ICU"].map((src) => ({
      source: src,
      count: state.labOrders.filter((o) => o.source === src).length,
    }));
    return {
      totalOrders: state.labOrders.length,
      completedOrders,
      completionRate: state.labOrders.length ? Math.round((completedOrders / state.labOrders.length) * 100) : 0,
      totalTests: allTests.length,
      criticalFlags,
      abnormalFlags,
      topTests,
      bySource,
    };
  }, [state.labOrders]);

  const radStats = useMemo(() => {
    const modalities = ["X-Ray", "CT", "MRI", "Ultrasound", "Echo"] as const;
    const byModality = modalities.map((mod) => {
      const items = state.radiologyOrders.filter((r) => r.modality === mod);
      return {
        modality: mod,
        count: items.length,
        revenue: items.reduce((s, r) => s + r.price, 0),
      };
    });
    const reported = state.radiologyOrders.filter((r) => r.status === "reported").length;
    const totalRevenue = state.radiologyOrders.reduce((s, r) => s + r.price, 0);
    return {
      total: state.radiologyOrders.length,
      reported,
      reportRate: state.radiologyOrders.length ? Math.round((reported / state.radiologyOrders.length) * 100) : 0,
      totalRevenue,
      byModality,
    };
  }, [state.radiologyOrders]);

  const bloodStats = useMemo(() => {
    const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
    const byGroup = groups.map((g) => ({
      group: g,
      available: state.bloodUnits.filter((u) => u.bloodGroup === g && u.status === "available").length,
      issued: state.bloodUnits.filter((u) => u.bloodGroup === g && u.status === "issued").length,
    }));
    const available = state.bloodUnits.filter((u) => u.status === "available").length;
    const issued = state.bloodUnits.filter((u) => u.status === "issued").length;
    const expired = state.bloodUnits.filter((u) => u.status === "expired").length;
    const fulfilledReqs = state.bloodRequests.filter((r) => r.status === "issued").length;
    return { byGroup, available, issued, expired, totalRequests: state.bloodRequests.length, fulfilledReqs };
  }, [state.bloodUnits, state.bloodRequests]);

  // ==================== 5. FINANCIAL, DOCTORS & INSURANCE METRICS ====================
  const doctorProductivity = useMemo(() => {
    const doctors = state.staff.filter((s) => s.role === "doctor");
    return doctors
      .map((doc) => {
        const visits = state.appointments.filter((a) => a.doctorId === doc.id).length;
        const surgeries = state.surgeries.filter((s) => s.surgeonId === doc.id).length;
        const docInvoices = state.invoices.filter((i) => i.doctorId === doc.id);
        const grossRevenue =
          docInvoices.reduce((sum, i) => sum + i.subtotal, 0) +
          state.surgeries
            .filter((s) => s.surgeonId === doc.id && s.status !== "cancelled")
            .reduce((sum, s) => sum + s.estimatedFee, 0);
        const doctorShare = Math.round((grossRevenue * doc.doctorSharePercent) / 100);
        const hospitalShare = grossRevenue - doctorShare;
        return {
          id: doc.id,
          name: doc.name,
          specialty: doc.specialty ?? doc.jobTitle,
          visits,
          surgeries,
          sharePercent: doc.doctorSharePercent,
          grossRevenue,
          doctorShare,
          hospitalShare,
        };
      })
      .sort((a, b) => b.grossRevenue - a.grossRevenue);
  }, [state.staff, state.appointments, state.surgeries, state.invoices]);

  const paymentMethodStats = useMemo(() => {
    const map: Record<string, { method: string; label: string; amount: number; count: number }> = {};
    filteredInvoices.forEach((inv) => {
      if (!map[inv.paymentMethod]) {
        map[inv.paymentMethod] = {
          method: inv.paymentMethod,
          label: PAYMENT_METHOD_LABELS[inv.paymentMethod] ?? inv.paymentMethod,
          amount: 0,
          count: 0,
        };
      }
      map[inv.paymentMethod].amount += inv.paidAmount || inv.insuranceCovered;
      map[inv.paymentMethod].count += 1;
    });
    return Object.values(map).sort((a, b) => b.amount - a.amount);
  }, [filteredInvoices]);

  const totalPettyCash = state.pettyCashExpenses.reduce((s, e) => s + e.amount, 0);

  // ==================== 6. PHARMACY & INVENTORY METRICS ====================
  const pharmacyStats = useMemo(() => {
    const totalValue = state.drugs.reduce((s, d) => s + d.stockQty * d.unitPrice, 0);
    const lowStock = state.drugs.filter((d) => d.stockQty <= d.reorderLevel);
    // Near expiry: expiryDate <= 6 months after reportDateStr (lexicographical YYYY-MM-DD check)
    const refYear = Number(reportDateStr.slice(0, 4)) || 2026;
    const refMonth = Number(reportDateStr.slice(5, 7)) || 12;
    const targetDate = new Date(refYear, refMonth + 5, 28);
    const sixMonthsLimit = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, "0")}-${String(targetDate.getDate()).padStart(2, "0")}`;
    const nearExpiry = state.drugs.filter((d) => d.expiryDate <= sixMonthsLimit);

    const catMap: Record<string, { category: string; value: number; qty: number }> = {};
    state.drugs.forEach((d) => {
      if (!catMap[d.category]) catMap[d.category] = { category: d.category, value: 0, qty: 0 };
      catMap[d.category].value += d.stockQty * d.unitPrice;
      catMap[d.category].qty += d.stockQty;
    });
    const byCategory = Object.values(catMap).sort((a, b) => b.value - a.value);

    const dispensedCount = state.dispenseOrders.filter((o) => o.status === "dispensed").length;
    const dispensedRevenue = state.dispenseOrders
      .filter((o) => o.status === "dispensed")
      .reduce((s, o) => s + o.totalAmount, 0);

    const suppliesValue = state.medicalSupplies.reduce((s, m) => s + m.stockQty * m.unitCost, 0);
    const lowSupplies = state.medicalSupplies.filter((m) => m.stockQty <= m.reorderLevel);
    const pendingReqs = state.requisitions.filter((r) => r.status === "pending").length;
    const activePOValue = state.purchaseOrders
      .filter((po) => po.status !== "received")
      .reduce((s, po) => s + po.totalCost, 0);

    return {
      totalValue,
      lowStock,
      nearExpiry,
      byCategory,
      dispensedCount,
      pendingRx: state.dispenseOrders.length - dispensedCount,
      dispensedRevenue,
      suppliesValue,
      lowSupplies,
      pendingReqs,
      activePOValue,
    };
  }, [state.drugs, state.dispenseOrders, state.medicalSupplies, state.requisitions, state.purchaseOrders, reportDateStr]);

  // ==================== SMART CSV EXPORT PER ACTIVE TAB ====================
  const exportActiveReportCsv = () => {
    const filename = `aman-his-${activeTab}-${reportDateStr}.csv`;
    let rows: (string | number)[][] = [];

    if (activeTab === "executive") {
      rows = [
        ["الشهر", "تردد العيادات OPD", "الدخول الداخلي IPD", "الإيراد المجمع"],
        ...monthlyTrend.map((m) => [m.month, m.opd, m.ipd, m.revenue]),
      ];
    } else if (activeTab === "clinical") {
      rows = [
        ["كود ICD-10", "التشخيص بالعربية", "التشخيص بالإنجليزية", "عدد الحالات", "النسبة %"],
        ...topDiagnoses.map((d) => [d.code, d.nameAr, d.nameEn, d.count, `${d.percent}%`]),
      ];
    } else if (activeTab === "operations") {
      rows = [
        ["نوع القسم", "إجمالي الأسرّة", "مشغول", "متاح", "تعقيم/صيانة", "معدل الإشغال BOR %"],
        ...bedsByWardType.map((w) => [w.name, w.total, w.occupied, w.available, w.cleaning, `${w.bor}%`]),
      ];
    } else if (activeTab === "diagnostics") {
      rows = [
        ["كود التحليل", "اسم التحليل", "التصنيف", "عدد الطلبات", "الإيراد"],
        ...labStats.topTests.map((t) => [t.code, t.name, t.category, t.count, t.revenue]),
      ];
    } else if (activeTab === "financial") {
      rows = [
        ["الطبيب", "التخصص", "الكشوفات", "العمليات", "إجمالي الإيراد", "نسبة الطبيب %", "مستحق الطبيب", "حصة المستشفى"],
        ...doctorProductivity.map((d) => [
          d.name,
          d.specialty,
          d.visits,
          d.surgeries,
          d.grossRevenue,
          `${d.sharePercent}%`,
          d.doctorShare,
          d.hospitalShare,
        ]),
      ];
    } else if (activeTab === "pharmacy") {
      rows = [
        ["الكود", "الاسم التجاري", "التصنيف", "الرصيد", "حد الطلب", "سعر الوحدة", "تاريخ الصلاحية", "القيمة الإجمالية"],
        ...state.drugs.map((d) => [
          d.code,
          d.brandName,
          d.category,
          d.stockQty,
          d.reorderLevel,
          d.unitPrice,
          d.expiryDate,
          d.stockQty * d.unitPrice,
        ]),
      ];
    }

    const csv =
      "\uFEFF" +
      rows
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify("success", `تم تصدير "${activeTabMeta.shortLabel}" بصيغة Excel (CSV) بنجاح`);
  };

  // Auto-detect Landscape orientation for wide multi-column statistical & ledger reports
  const isAutoLandscape =
    activeTab === "ledgers" ||
    activeTab === "financial" ||
    activeTab === "pharmacy" ||
    activeTab === "operations" ||
    activeTab === "clinical";
  const printOrientation: "landscape" | "portrait" = isAutoLandscape ? "landscape" : "portrait";

  return (
    <div className="report-print-root space-y-6">
      <style>{`@media print { @page { size: A4 ${printOrientation}; margin: 0; } }`}</style>

      {/* Balanced 3-Column Compact Official Print Header (Logo & Report Title Centered + Info Left/Right) */}
      <div className="print-only pb-2.5 mb-3 border-b-2 border-slate-900">
        <div className="grid grid-cols-12 items-center gap-3">
          {/* Right: Hospital Identity */}
          <div className="col-span-4 text-right space-y-0.5">
            <h2 className="text-base font-black text-slate-950 leading-tight">
              {state.settings.nameAr}
            </h2>
            <p className="text-[11px] font-bold text-slate-700">{state.settings.nameEn}</p>
            <p className="text-[10px] text-slate-600 leading-tight">{state.settings.address}</p>
            <p className="text-[10px] font-bold text-slate-700">
              الخط الساخن: {state.settings.hotline} • ترخيص: {state.settings.licenseNumber}
            </p>
          </div>

          {/* Center: Hospital Logo + Report Title */}
          <div className="col-span-4 flex flex-col items-center justify-center text-center space-y-1">
            <HospitalLogo variant="mark" className="w-12 h-12 p-0 shadow-none border-0" />
            <div className="px-4 py-1 rounded-md border-[1.5px] border-slate-900 bg-slate-50 w-full">
              <h3 className="text-xs font-black text-slate-950 leading-snug">
                {activeTabMeta.label}
              </h3>
            </div>
          </div>

          {/* Left: Structured Report Metadata Box */}
          <div className="col-span-4">
            <div className="border border-slate-900 rounded-sm p-2 text-[10px] space-y-1 bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-dotted border-slate-400 pb-0.5">
                <span className="font-bold text-slate-600">الفترة الزمنية:</span>
                <span className="font-extrabold text-slate-950">{periodLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-dotted border-slate-400 pb-0.5">
                <span className="font-bold text-slate-600">القسم / النطاق:</span>
                <span className="font-extrabold text-slate-950">
                  {selectedDeptObj?.nameAr ?? "جميع الأقسام"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-600">تاريخ الطباعة:</span>
                <span className="font-mono font-extrabold text-slate-950" dir="ltr">
                  {reportDateStr}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <PageHeader
        title="مركز التقارير الإحصائية وتحليلات الأعمال (Hospital BI Hub)"
        actions={
          <>
            <button type="button" onClick={exportActiveReportCsv} className={btnSecondary}>
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              تصدير Excel (CSV)
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimary}>
              <Printer className="w-4 h-4" />
              طباعة التقرير ({printOrientation === "landscape" ? "A4 أفقي تلقائي" : "A4 رأسي"})
            </button>
          </>
        }
      />

      {/* Global Filter Bar & Report Category Tabs */}
      <div className="no-print space-y-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Quick Period Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 px-1">فترات سريعة:</span>
              {(
                [
                  { id: "today", label: "اليوم" },
                  { id: "week", label: "آخر 7 أيام" },
                  { id: "month", label: "هذا الشهر" },
                  { id: "quarter", label: "آخر 3 شهور" },
                  { id: "all", label: "الكل" },
                ] as { id: PeriodFilter; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPeriodPreset(p.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    periodFilter === p.id
                      ? "bg-teal-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Department Filter */}
            <div className="flex items-center gap-2 min-w-[210px]">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className={`${inputCls} py-1.5 text-xs`}
              >
                <option value="all">جميع أقسام المستشفى</option>
                {state.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameAr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Custom Exact From / To Date Range Picker */}
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                تحديد فترة مخصصة:
              </span>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500">من تاريخ:</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPeriodFilter("custom");
                }}
                className={`${inputCls} py-1.5 text-xs font-mono w-40`}
                dir="ltr"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500">إلى تاريخ:</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPeriodFilter("custom");
                }}
                className={`${inputCls} py-1.5 text-xs font-mono w-40`}
                dir="ltr"
              />
            </div>
            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={() => applyPeriodPreset("all")}
                className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
              >
                مسح التاريخ (عرض الكل)
              </button>
            )}
          </div>
        </div>

        {/* 7 Report Tabs */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
          {REPORT_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                  isActive
                    ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-600"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================== TAB 0: TIME-BOUND DETAILED LEDGERS ==================== */}
      {activeTab === "ledgers" && (
        <TimeBoundReportsPanel
          state={state}
          fromDate={fromDate}
          toDate={toDate}
          deptFilter={deptFilter}
          onNotify={notify}
        />
      )}

      {/* ==================== TAB 1: EXECUTIVE BI ==================== */}
      {activeTab === "executive" && (
        <div className="space-y-5">
          {/* 8 Executive KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KpiBox label="إجمالي المرضى المسجلين" value={state.patients.length} tone="slate" />
            <KpiBox label="الكشوفات والملفات الطبية" value={filteredEncounters.length} tone="teal" />
            <KpiBox label="معدل إشغال الأسرّة (BOR)" value={`${bedOccupancyRate}%`} sub={`${occupiedBeds} / ${state.beds.length} سرير`} tone="indigo" />
            <KpiBox label="فحوصات المعمل والأشعة" value={state.labOrders.length + state.radiologyOrders.length} tone="sky" />
            <KpiBox label="التحصيل النقدي بالخزنة" value={`${totalCollected.toLocaleString("en-US")} ${state.settings.currency}`} tone="emerald" />
            <KpiBox label="مطالبات شركات التأمين" value={`${totalInsurance.toLocaleString("en-US")} ${state.settings.currency}`} tone="sky" />
            <KpiBox label="متبقي على المرضى (آجل)" value={`${totalOutstanding.toLocaleString("en-US")} ${state.settings.currency}`} tone="amber" />
            <KpiBox label="قيمة مخزون الصيدلية" value={`${pharmacyStats.totalValue.toLocaleString("en-US")} ${state.settings.currency}`} tone="teal" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card title="تطور الإيرادات الشهرية (نصف سنوي)" subtitle={`الإيراد المجمع بعملة (${state.settings.currency})`}>
              <div className="h-72 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: tickColor }} />
                    <YAxis tick={{ fontSize: 12, fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="الإيراد"
                      stroke="#0d9488"
                      fill={isDark ? "#115e59" : "#99f6e4"}
                      fillOpacity={0.55}
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="توزيع الإيرادات حسب نوع الخدمة">
              <div className="h-72 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueByCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="category" tick={{ fontSize: 12, fill: tickColor }} />
                    <YAxis tick={{ fontSize: 12, fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="amount" name="القيمة" fill="#0ea5e9" radius={[8, 8, 0, 0]} barSize={36}>
                      {revenueByCategory.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Patient Demographics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card title="التوزيع الديموغرافي للمرضى حسب الفئة العمرية">
              <div className="h-60 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ageGroupStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="group" tick={{ fontSize: 11, fill: tickColor }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="عدد المرضى" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="توزيع المرضى حسب النوع (ذكور / إناث)">
              <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
                <div className="h-56 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={genderStats}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={4}
                      >
                        {genderStats.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3">
                  {genderStats.map((g) => {
                    const pct = state.patients.length
                      ? Math.round((g.value / state.patients.length) * 100)
                      : 0;
                    return (
                      <div
                        key={g.name}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: g.color }} />
                          <span className="font-bold text-sm text-slate-800 dark:text-slate-100">{g.name}</span>
                        </div>
                        <div className="text-left">
                          <span className="font-mono font-extrabold text-slate-900 dark:text-slate-100">{g.value}</span>
                          <span className="text-xs text-slate-500 mr-1.5">({pct}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: CLINICAL, MORBIDITY & ER ==================== */}
      {activeTab === "clinical" && (
        <div className="space-y-5">
          {/* Quality & Patient Safety KPIs (GAHAR) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KpiBox
              label="التزام قائمة أمان الجراحة (WHO)"
              value={`${whoChecklistCompliance}%`}
              sub="معيار اعتماد GAHAR"
              tone="emerald"
            />
            <KpiBox
              label="نجاح دورات التعقيم (CSSD)"
              value={`${cssdPassRate}%`}
              sub="المؤشر البيولوجي"
              tone="teal"
            />
            <KpiBox
              label="نسبة دخول الحالات من الطوارئ"
              value={`${erAdmissionRate}%`}
              sub={`${state.emergencyCases.length} حالة طوارئ`}
              tone="amber"
            />
            <KpiBox
              label="متوسط تحسن الألم (علاج طبيعي)"
              value={`-${avgPhysioPainDrop} نقطة`}
              sub="مقياس VAS (0-10)"
              tone="sky"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Top ICD-10 Diagnoses */}
            <Card
              title="أكثر الأمراض والتشخيصات شيوعاً (Top ICD-10 Morbidity)"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 px-2">ICD-10</th>
                      <th className="py-2 px-2">التشخيص</th>
                      <th className="py-2 px-2 text-center">الحالات</th>
                      <th className="py-2 px-2 text-left">النسبة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {topDiagnoses.map((d) => (
                      <tr key={d.code}>
                        <td className="py-2.5 px-2 font-mono font-bold text-teal-700 dark:text-teal-400">
                          {d.code}
                        </td>
                        <td className="py-2.5 px-2">
                          <p className="font-bold text-slate-800 dark:text-slate-100">{d.nameAr}</p>
                          <p className="text-[11px] text-slate-500">{d.nameEn}</p>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-900 dark:text-slate-100">
                          {d.count}
                        </td>
                        <td className="py-2.5 px-2 text-left">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                              <div className="h-full bg-teal-600 rounded-full" style={{ width: `${d.percent}%` }} />
                            </div>
                            <span className="font-mono font-bold w-8 text-left">{d.percent}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {topDiagnoses.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-400">
                          لا توجد تشخيصات مسجلة في هذا القسم حالياً
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* ER Triage Distribution */}
            <Card
              title="إحصائية فرز الطوارئ حسب درجة الخطورة (ESI Triage 1-5)"
            >
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={erTriageStats} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} />
                    <YAxis dataKey="level" type="category" width={125} tick={{ fontSize: 11, fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="عدد الحالات" radius={[0, 8, 8, 0]} barSize={22}>
                      {erTriageStats.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* OPD Visits by Department */}
          <Card title="إحصائية تردد العيادات الخارجية (OPD Visits Breakdown)">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3">العيادة / التخصص</th>
                    <th className="py-2 px-3 text-center">إجمالي التردد</th>
                    <th className="py-2 px-3 text-center">كشف جديد</th>
                    <th className="py-2 px-3 text-center">متابعة / استشارة</th>
                    <th className="py-2 px-3 text-center">تم إنهاء الكشف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {opdByDepartment.map((row) => (
                    <tr key={row.department}>
                      <td className="py-2.5 px-3 font-bold text-slate-800 dark:text-slate-100">{row.department}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-extrabold text-teal-700 dark:text-teal-400">{row.total}</td>
                      <td className="py-2.5 px-3 text-center font-mono">{row.newVisit}</td>
                      <td className="py-2.5 px-3 text-center font-mono">{row.followUp}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-emerald-600 dark:text-emerald-400 font-bold">{row.completed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ==================== TAB 3: OPERATIONS, BEDS & OR ==================== */}
      {activeTab === "operations" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KpiBox label="معدل إشغال الأسرّة الكلي (BOR)" value={`${bedOccupancyRate}%`} sub={`${occupiedBeds} مشغول من ${state.beds.length}`} tone="indigo" />
            <KpiBox label="متوسط مدة الإقامة (ALOS)" value="3.4 يوم" sub={`${state.admissions.length} حالة دخول`} tone="teal" />
            <KpiBox label="إجمالي العمليات الجراحية" value={surgeryStats.total} sub={`${surgeryStats.totalMinutes} دقيقة تشغيل OR`} tone="sky" />
            <KpiBox label="جاهزية الأجهزة الطبية" value={`${equipmentReadiness.uptimePercent}%`} sub={`${equipmentReadiness.operational} / ${equipmentReadiness.total} جهاز سليم`} tone="emerald" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card title="معدل إشغال الأسرّة حسب نوع القسم (BOR by Ward)">
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bedsByWardType}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: tickColor }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: tickColor }} unit="%" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="bor" name="نسبة الإشغال %" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="توزيع العمليات الجراحية حسب درجة الاستعجال">
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={surgeryStats.byPriority}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: tickColor }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="عدد العمليات" radius={[8, 8, 0, 0]} barSize={44}>
                      {surgeryStats.byPriority.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Detailed Ward Occupancy Table */}
          <Card title="الجدول التفصيلي للطاقة الاستيعابية للأسرّة (Ward Capacity Table)">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3">نوع القسم</th>
                    <th className="py-2 px-3 text-center">إجمالي الأسرّة</th>
                    <th className="py-2 px-3 text-center">مشغول</th>
                    <th className="py-2 px-3 text-center">متاح</th>
                    <th className="py-2 px-3 text-center">تعقيم / صيانة</th>
                    <th className="py-2 px-3 text-left">معدل الإشغال (BOR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bedsByWardType.map((w) => (
                    <tr key={w.wardType}>
                      <td className="py-2.5 px-3 font-bold text-slate-800 dark:text-slate-100">{w.name}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold">{w.total}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-rose-600 dark:text-rose-400 font-bold">{w.occupied}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-emerald-600 dark:text-emerald-400 font-bold">{w.available}</td>
                      <td className="py-2.5 px-3 text-center font-mono text-amber-600 dark:text-amber-400">{w.cleaning}</td>
                      <td className="py-2.5 px-3 text-left">
                        <Badge variant={w.bor >= 80 ? "rose" : w.bor >= 50 ? "amber" : "emerald"}>
                          {w.bor}%
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ==================== TAB 4: DIAGNOSTICS & BLOOD BANK ==================== */}
      {activeTab === "diagnostics" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KpiBox label="نسبة إنجاز تحاليل المعمل" value={`${labStats.completionRate}%`} sub={`${labStats.completedOrders} / ${labStats.totalOrders} طلب`} tone="teal" />
            <KpiBox label="نتائج معمل حرجة (Critical)" value={labStats.criticalFlags} sub={`+${labStats.abnormalFlags} نتيجة غير طبيعية`} tone="amber" />
            <KpiBox label="تقارير الأشعة المعتمدة" value={`${radStats.reportRate}%`} sub={`${radStats.reported} / ${radStats.total} فحص`} tone="sky" />
            <KpiBox label="أكياس الدم المتاحة حالياً" value={bloodStats.available} sub={`${bloodStats.issued} منصرف • ${bloodStats.expired} منتهي`} tone="indigo" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card title="حجم فحوصات الأشعة حسب الجهاز (Radiology Modality Volume)">
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={radStats.byModality}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="modality" tick={{ fontSize: 12, fill: tickColor }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="عدد الفحوصات" fill="#0284c7" radius={[8, 8, 0, 0]} barSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="رصيد واستهلاك بنك الدم حسب الفصيلة (Blood Bank Stock)">
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bloodStats.byGroup}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="group" tick={{ fontSize: 12, fill: tickColor }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="available" name="متاح" fill="#10b981" radius={[6, 6, 0, 0]} barSize={18} />
                    <Bar dataKey="issued" name="منصرف" fill="#ef4444" radius={[6, 6, 0, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Top Requested Lab Tests */}
          <Card title="التحاليل المعملية الأكثر طلباً وإيراداً (Top Lab Tests Volume)">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3">الكود</th>
                    <th className="py-2 px-3">اسم التحليل</th>
                    <th className="py-2 px-3">التصنيف</th>
                    <th className="py-2 px-3 text-center">عدد الطلبات</th>
                    <th className="py-2 px-3 text-left">إجمالي الإيراد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {labStats.topTests.map((t) => (
                    <tr key={t.code}>
                      <td className="py-2.5 px-3 font-mono font-bold text-teal-700 dark:text-teal-400">{t.code}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-800 dark:text-slate-100">{t.name}</td>
                      <td className="py-2.5 px-3 text-slate-500">{t.category}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold">{t.count}</td>
                      <td className="py-2.5 px-3 text-left font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {t.revenue.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ==================== TAB 5: FINANCIAL, DOCTORS & INSURANCE ==================== */}
      {activeTab === "financial" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KpiBox label="إجمالي الفواتير الصادرة" value={`${liveTotalRevenue.toLocaleString("en-US")} ${state.settings.currency}`} tone="teal" />
            <KpiBox label="التحصيل النقدي والبطاقات" value={`${totalCollected.toLocaleString("en-US")} ${state.settings.currency}`} tone="emerald" />
            <KpiBox label="إجمالي مطالبات التأمين" value={`${totalInsurance.toLocaleString("en-US")} ${state.settings.currency}`} tone="sky" />
            <KpiBox label="مصروفات العهدة والنثريات" value={`${totalPettyCash.toLocaleString("en-US")} ${state.settings.currency}`} tone="amber" />
          </div>

          {/* Doctor Productivity & Revenue Share */}
          <Card
            title="تقرير إنتاجية الأطباء وحصصهم المالية (Doctor Productivity & Revenue Share)"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3">الطبيب</th>
                    <th className="py-2 px-3">التخصص</th>
                    <th className="py-2 px-3 text-center">الكشوفات</th>
                    <th className="py-2 px-3 text-center">العمليات</th>
                    <th className="py-2 px-3 text-center">نسبة الطبيب</th>
                    <th className="py-2 px-3 text-left">إجمالي الإيراد</th>
                    <th className="py-2 px-3 text-left">مستحق الطبيب</th>
                    <th className="py-2 px-3 text-left">صافي المستشفى</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {doctorProductivity.map((doc) => (
                    <tr key={doc.id}>
                      <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100">{doc.name}</td>
                      <td className="py-2.5 px-3 text-slate-500">{doc.specialty}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold">{doc.visits}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold">{doc.surgeries}</td>
                      <td className="py-2.5 px-3 text-center font-mono">{doc.sharePercent}%</td>
                      <td className="py-2.5 px-3 text-left font-mono font-bold">
                        {doc.grossRevenue.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                      <td className="py-2.5 px-3 text-left font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {doc.doctorShare.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                      <td className="py-2.5 px-3 text-left font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {doc.hospitalShare.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Insurance Aging & Claims */}
            <Card title="مطالبات شركات التأمين والتعاقدات (Insurance Claims Aging)">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 px-2">شركة التأمين</th>
                      <th className="py-2 px-2 text-center">التغطية</th>
                      <th className="py-2 px-2 text-center">المرضى</th>
                      <th className="py-2 px-2 text-left">مطالبات معلقة</th>
                      <th className="py-2 px-2 text-center">الحالة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.insuranceCompanies.map((ins) => (
                      <tr key={ins.id}>
                        <td className="py-2.5 px-2 font-bold text-slate-800 dark:text-slate-100">{ins.name}</td>
                        <td className="py-2.5 px-2 text-center font-mono">{ins.defaultCoveragePercent}%</td>
                        <td className="py-2.5 px-2 text-center font-mono">{ins.activePatientsCount}</td>
                        <td className="py-2.5 px-2 text-left font-mono font-bold text-sky-700 dark:text-sky-400">
                          {ins.pendingClaimsAmount.toLocaleString("en-US")} {state.settings.currency}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <Badge variant={ins.status === "active" ? "emerald" : "rose"}>
                            {ins.status === "active" ? "ساري" : "موقوف"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Payment Methods Breakdown */}
            <Card title="توزيع التحصيل حسب طريقة الدفع (Payment Methods)">
              <div className="h-60 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={paymentMethodStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickColor }} />
                    <YAxis tick={{ fontSize: 12, fill: tickColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="amount" name="الإجمالي" fill="#10b981" radius={[8, 8, 0, 0]} barSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ==================== TAB 6: PHARMACY & INVENTORY ==================== */}
      {activeTab === "pharmacy" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KpiBox label="قيمة مخزون الصيدلية" value={`${pharmacyStats.totalValue.toLocaleString("en-US")} ${state.settings.currency}`} tone="teal" />
            <KpiBox label="أصناف تحت حد الطلب (نواقص)" value={pharmacyStats.lowStock.length + pharmacyStats.lowSupplies.length} sub="أدوية + مستلزمات" tone="amber" />
            <KpiBox label="أدوية قريبة الصلاحية (6 شهور)" value={pharmacyStats.nearExpiry.length} tone="indigo" />
            <KpiBox label="قيمة مخزون المستلزمات الطبية" value={`${pharmacyStats.suppliesValue.toLocaleString("en-US")} ${state.settings.currency}`} sub={`${pharmacyStats.pendingReqs} طلب صرف معلق`} tone="sky" />
          </div>

          <Card title="تقييم مخزون الصيدلية حسب التصنيف الدوائي (Stock Valuation by Category)">
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pharmacyStats.byCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: tickColor }} />
                  <YAxis tick={{ fontSize: 12, fill: tickColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" name="القيمة المالية" fill="#0d9488" radius={[8, 8, 0, 0]} barSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="تنبيهات النواقص وقرب انتهاء الصلاحية (Low Stock & Near-Expiry Audit)">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3">الكود</th>
                    <th className="py-2 px-3">الصنف الدوائي</th>
                    <th className="py-2 px-3 text-center">الرصيد الحالي</th>
                    <th className="py-2 px-3 text-center">حد الطلب</th>
                    <th className="py-2 px-3 text-center">تاريخ الصلاحية</th>
                    <th className="py-2 px-3 text-left">القيمة المعرضة للخطر</th>
                    <th className="py-2 px-3 text-center">التنبيه</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.drugs
                    .filter(
                      (d) =>
                        d.stockQty <= d.reorderLevel ||
                        pharmacyStats.nearExpiry.some((n) => n.id === d.id)
                    )
                    .map((d) => {
                      const isLow = d.stockQty <= d.reorderLevel;
                      const isNear = pharmacyStats.nearExpiry.some((n) => n.id === d.id);
                      return (
                        <tr key={d.id}>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-600 dark:text-slate-300">{d.code}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100">
                            {d.brandName} <span className="text-slate-400 font-normal">({d.strength})</span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold">{d.stockQty}</td>
                          <td className="py-2.5 px-3 text-center font-mono text-slate-500">{d.reorderLevel}</td>
                          <td className="py-2.5 px-3 text-center font-mono">{d.expiryDate}</td>
                          <td className="py-2.5 px-3 text-left font-mono font-bold">
                            {(d.stockQty * d.unitPrice).toLocaleString("en-US")} {state.settings.currency}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {isLow && <Badge variant="rose">نقص مخزون</Badge>}
                              {isNear && <Badge variant="amber">قرب صلاحية</Badge>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Official A4 Print Footer */}
      <div className="print-only pt-6 mt-6 border-t border-slate-300 text-xs text-slate-600">
        <div className="grid grid-cols-3 gap-6 text-center">
          <div>
            <p className="font-bold text-slate-800">إعداد / وحدة الإحصاء والمعلومات</p>
            <p className="mt-6 border-t border-slate-400 pt-1">التوقيع</p>
          </div>
          <div>
            <p className="font-bold text-slate-800">مراجعة / المدير المالي والإداري</p>
            <p className="mt-6 border-t border-slate-400 pt-1">التوقيع</p>
          </div>
          <div>
            <p className="font-bold text-slate-800">اعتماد / المدير الطبي للمستشفى</p>
            <p className="mt-6 border-t border-slate-400 pt-1">الختم والتوقيع</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiBox({
  label,
  value,
  sub,
  tone = "slate",
}: {
  label: string;
  value: string | number;
  sub?: string;
  tone?: "slate" | "teal" | "emerald" | "sky" | "indigo" | "amber";
}) {
  const toneText: Record<string, string> = {
    slate: "text-slate-900 dark:text-slate-100",
    teal: "text-teal-700 dark:text-teal-400",
    emerald: "text-emerald-700 dark:text-emerald-400",
    sky: "text-sky-700 dark:text-sky-400",
    indigo: "text-indigo-700 dark:text-indigo-400",
    amber: "text-amber-700 dark:text-amber-400",
  };
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`text-xl sm:text-2xl font-extrabold mt-1 font-mono ${toneText[tone]}`}>
        {value}
      </p>
      {sub && <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );
}
