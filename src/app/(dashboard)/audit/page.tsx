"use client";

import React, { startTransition, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpLeft,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  Filter,
  History,
  List,
  Lock,
  Printer,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { ROLE_LABELS } from "@/data/catalogs";
import { API_CONFIG } from "@/services/httpClient";
import type { AuditCategory, AuditLogEntry, AuditSeverity, UserRole } from "@/types/his";
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  btnPrimary,
  btnSecondary,
  inputCls,
} from "@/components/ui/UiKit";
import { HospitalLogo } from "@/components/brand/HospitalLogo";

type EnrichedAudit = AuditLogEntry & {
  resolvedSeverity: AuditSeverity;
  resolvedCategory: AuditCategory;
  resolvedIp: string;
};

const SEVERITY_META: Record<
  AuditSeverity,
  { label: string; variant: "slate" | "amber" | "rose" | "indigo" }
> = {
  info: { label: "عادي (Info)", variant: "slate" },
  warning: { label: "تنبيه (Warning)", variant: "amber" },
  critical: { label: "حرج (Critical)", variant: "rose" },
  security: { label: "أمان وصلاحيات", variant: "indigo" },
};

const CATEGORY_META: Record<
  AuditCategory,
  { label: string; variant: "teal" | "emerald" | "amber" | "indigo" | "sky" }
> = {
  clinical: { label: "إكلينيكي وطبي", variant: "teal" },
  financial: { label: "مالي وخزنة", variant: "emerald" },
  inventory: { label: "صيدلية ومخازن", variant: "amber" },
  security: { label: "أمان وصلاحيات", variant: "indigo" },
  operations: { label: "تشغيل وإدارة", variant: "sky" },
};

function resolveEntry(entry: AuditLogEntry): EnrichedAudit {
  const text = `${entry.module} ${entry.action} ${entry.details}`;
  let resolvedCategory: AuditCategory = entry.category ?? "operations";
  let resolvedSeverity: AuditSeverity = entry.severity ?? "info";

  if (!entry.category) {
    if (
      text.includes("صلاحيات") ||
      text.includes("إعدادات") ||
      text.includes("تبديل") ||
      text.includes("تسعير") ||
      text.includes("دخول")
    ) {
      resolvedCategory = "security";
    } else if (
      text.includes("فاتورة") ||
      text.includes("خزنة") ||
      text.includes("تحصيل") ||
      text.includes("وردية") ||
      text.includes("تأمين") ||
      text.includes("عهدة")
    ) {
      resolvedCategory = "financial";
    } else if (
      text.includes("صيدلية") ||
      text.includes("مخزن") ||
      text.includes("دواء") ||
      text.includes("مشتريات")
    ) {
      resolvedCategory = "inventory";
    } else if (
      text.includes("عياد") ||
      text.includes("معمل") ||
      text.includes("أشعة") ||
      text.includes("طوارئ") ||
      text.includes("عناية") ||
      text.includes("عملية") ||
      text.includes("مريض") ||
      text.includes("تمريض") ||
      text.includes("دم")
    ) {
      resolvedCategory = "clinical";
    }
  }

  if (!entry.severity) {
    if (resolvedCategory === "security") resolvedSeverity = "security";
    else if (
      text.includes("طوارئ") ||
      text.includes("عناية") ||
      text.includes("عملية") ||
      text.includes("دم") ||
      text.includes("خروج")
    ) {
      resolvedSeverity = "critical";
    } else if (
      resolvedCategory === "inventory" ||
      text.includes("إقفال") ||
      text.includes("خصم")
    ) {
      resolvedSeverity = "warning";
    }
  }

  return {
    ...entry,
    resolvedSeverity,
    resolvedCategory,
    resolvedIp: entry.ipAddress ?? "192.168.10.24 • محطة داخلية",
  };
}

interface AuditCheckItem {
  id: string;
  title: string;
  domain: string;
  status: "pass" | "warn" | "fail";
  score: number;
  summary: string;
  recommendation: string;
  href: string;
  actionLabel: string;
}

export default function AuditPage() {
  const { state, rbacStrictMode, setRbacStrictMode, notify } = useHis();

  const [activeTab, setActiveTab] = useState<"trail" | "health">("trail");
  const [viewMode, setViewMode] = useState<"table" | "timeline">("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [selectedEvent, setSelectedEvent] = useState<EnrichedAudit | null>(null);
  const [auditDateStr, setAuditDateStr] = useState<string>("2026-12-23");

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    startTransition(() => {
      setAuditDateStr(today);
    });
  }, []);

  const enrichedLogs = useMemo(() => state.auditLogs.map(resolveEntry), [state.auditLogs]);

  const availableModules = useMemo(
    () => Array.from(new Set(enrichedLogs.map((l) => l.module))),
    [enrichedLogs]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedLogs.filter((log) => {
      if (categoryFilter !== "all" && log.resolvedCategory !== categoryFilter) return false;
      if (severityFilter !== "all" && log.resolvedSeverity !== severityFilter) return false;
      if (roleFilter !== "all" && log.userRole !== roleFilter) return false;
      if (moduleFilter !== "all" && log.module !== moduleFilter) return false;
      if (q) {
        const hay = `${log.id} ${log.userName} ${log.module} ${log.action} ${log.details} ${log.timestamp}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedLogs, searchQuery, categoryFilter, severityFilter, roleFilter, moduleFilter]);

  const logCounts = useMemo(
    () => ({
      total: enrichedLogs.length,
      security: enrichedLogs.filter((l) => l.resolvedSeverity === "security").length,
      critical: enrichedLogs.filter((l) => l.resolvedSeverity === "critical").length,
      financial: enrichedLogs.filter((l) => l.resolvedCategory === "financial").length,
      clinical: enrichedLogs.filter((l) => l.resolvedCategory === "clinical").length,
    }),
    [enrichedLogs]
  );

  // ==================== AUTOMATED LIVE SYSTEM HEALTH AUDIT ====================
  const healthChecks = useMemo<AuditCheckItem[]>(() => {
    // 1. RBAC Enforcement
    const rbacCheck: AuditCheckItem = {
      id: "rbac",
      title: "تفعيل صلاحيات الأدوار الصارمة (RBAC Enforcement)",
      domain: "الأمان والصلاحيات",
      status: rbacStrictMode ? "pass" : "warn",
      score: rbacStrictMode ? 100 : 60,
      summary: rbacStrictMode
        ? "الوضع الصارم مُفعّل — كل مستخدم يصل فقط للشاشات المصرح بها لدوره."
        : "النظام يعمل بوضع العرض المفتوح — يُنصح بتفعيل الوضع الصارم قبل التشغيل الفعلي.",
      recommendation: rbacStrictMode
        ? "استمر في مراجعة صلاحيات المستخدمين شهرياً."
        : "فعّل وضع الصلاحيات الصارم من زر الأمان أو من صفحة الإعدادات.",
      href: "/settings",
      actionLabel: "مراجعة الصلاحيات",
    };

    // 2. Patient Data Integrity (Duplicate National IDs / Missing Emergency Contact)
    const nationalIds = state.patients.map((p) => p.nationalId).filter(Boolean);
    const duplicateNids = nationalIds.length - new Set(nationalIds).size;
    const missingEmergency = state.patients.filter(
      (p) => !p.emergencyContactPhone || p.emergencyContactPhone.trim().length < 8
    ).length;
    const mpiStatus: AuditCheckItem["status"] =
      duplicateNids > 0 ? "fail" : missingEmergency > 0 ? "warn" : "pass";
    const mpiCheck: AuditCheckItem = {
      id: "mpi",
      title: "سلامة سجل المرضى الموحد (MPI Data Integrity)",
      domain: "البيانات الإكلينيكية",
      status: mpiStatus,
      score: mpiStatus === "pass" ? 100 : mpiStatus === "warn" ? 80 : 45,
      summary: `إجمالي ${state.patients.length} ملف مريض • تكرار الرقم القومي: ${duplicateNids} • ملفات ناقصة رقم طوارئ: ${missingEmergency}.`,
      recommendation:
        mpiStatus === "pass"
          ? "سجل المرضى سليم بالكامل وخالٍ من التكرار."
          : "راجع الملفات التي تحتوي على تكرار أو بيانات اتصال طوارئ ناقصة.",
      href: "/patients",
      actionLabel: "فتح سجل المرضى",
    };

    // 3. WHO Surgical Safety Checklist Compliance
    const totalChecks = state.surgeries.length * 6;
    const doneChecks = state.surgeries.reduce(
      (s, c) => s + Object.values(c.preOpChecklist).filter(Boolean).length,
      0
    );
    const whoPct = totalChecks ? Math.round((doneChecks / totalChecks) * 100) : 100;
    const whoCheck: AuditCheckItem = {
      id: "who",
      title: "الالتزام بقائمة أمان الجراحة (WHO Checklist)",
      domain: "الجودة وسلامة المرضى (GAHAR)",
      status: whoPct >= 85 ? "pass" : whoPct >= 60 ? "warn" : "fail",
      score: whoPct,
      summary: `نسبة استيفاء بنود ما قبل الجراحة ${whoPct}% عبر ${state.surgeries.length} عملية مجدولة/نشطة.`,
      recommendation:
        whoPct >= 85
          ? "نسبة التزام ممتازة ومتوافقة مع معايير اعتماد GAHAR."
          : "تأكد من استكمال توقيع الإقرارات وفحص الصيام ومراجعة التحاليل قبل دخول العمليات.",
      href: "/surgery",
      actionLabel: "مراجعة العمليات",
    };

    // 4. Pharmacy Stock & Near-Expiry Safety
    const lowDrugs = state.drugs.filter((d) => d.stockQty <= d.reorderLevel).length;
    const refYear = Number(auditDateStr.slice(0, 4)) || 2026;
    const refMonth = Number(auditDateStr.slice(5, 7)) || 12;
    const limDate = new Date(refYear, refMonth + 5, 28);
    const limitStr = `${limDate.getFullYear()}-${String(limDate.getMonth() + 1).padStart(2, "0")}-${String(limDate.getDate()).padStart(2, "0")}`;
    const nearExp = state.drugs.filter((d) => d.expiryDate <= limitStr).length;
    const pharmStatus: AuditCheckItem["status"] =
      lowDrugs > 3 || nearExp > 2 ? "fail" : lowDrugs > 0 || nearExp > 0 ? "warn" : "pass";
    const pharmCheck: AuditCheckItem = {
      id: "pharmacy",
      title: "تدقيق مخزون الصيدلية وصلاحية الأدوية",
      domain: "الصيدلية وسلامة الدواء",
      status: pharmStatus,
      score: pharmStatus === "pass" ? 100 : pharmStatus === "warn" ? 78 : 50,
      summary: `أصناف تحت حد الطلب: ${lowDrugs} • أصناف قريبة الصلاحية (6 شهور): ${nearExp} من إجمالي ${state.drugs.length} صنف.`,
      recommendation:
        pharmStatus === "pass"
          ? "أرصدة الصيدلية وتواريخ الصلاحية ضمن الحدود الآمنة."
          : "أصدر أوامر شراء للنواقص وفعّل قاعدة FEFO لصرف الأصناف الأقرب صلاحية أولاً.",
      href: "/pharmacy",
      actionLabel: "فحص الصيدلية",
    };

    // 5. Blood Bank Screening & Expiry
    const unscreenedOrExpired = state.bloodUnits.filter(
      (b) => b.screeningStatus !== "cleared" || b.status === "expired"
    ).length;
    const bloodCheck: AuditCheckItem = {
      id: "blood",
      title: "أمان وسلامة فحوصات بنك الدم",
      domain: "بنك الدم",
      status: unscreenedOrExpired === 0 ? "pass" : "warn",
      score: unscreenedOrExpired === 0 ? 100 : 75,
      summary: `إجمالي أكياس الدم: ${state.bloodUnits.length} • أكياس قيد الفحص أو منتهية: ${unscreenedOrExpired}.`,
      recommendation:
        unscreenedOrExpired === 0
          ? "جميع الأكياس المتاحة مفحوصة وسليمة وجاهزة للصرف."
          : "اعزل الأكياس المنتهية واستكمل الفحص الفيروسي للأكياس المعلقة.",
      href: "/blood-bank",
      actionLabel: "فتح بنك الدم",
    };

    // 6. Financial & Cashier Shift Variance
    const unpaidInvoices = state.invoices.filter((i) => i.status !== "paid").length;
    const totalVariance = state.shiftClosures.reduce((s, c) => s + Math.abs(c.variance), 0);
    const finStatus: AuditCheckItem["status"] =
      totalVariance > 500 ? "fail" : unpaidInvoices > 0 || totalVariance > 0 ? "warn" : "pass";
    const finCheck: AuditCheckItem = {
      id: "finance",
      title: "التدقيق المالي وإقفال ورديات الخزينة",
      domain: "المالية والخزنة",
      status: finStatus,
      score: finStatus === "pass" ? 100 : finStatus === "warn" ? 82 : 55,
      summary: `فواتير غير مسددة بالكامل: ${unpaidInvoices} • إجمالي فروقات جرد الورديات: ${totalVariance.toLocaleString("en-US")} ${state.settings.currency}.`,
      recommendation:
        finStatus === "pass"
          ? "تطابق تام في الخزنة وجميع الفواتير مسددة."
          : "راجع الفواتير المفتوحة وتأكد من إقفال وردية الخزينة (Z-Report) يومياً.",
      href: "/billing",
      actionLabel: "مراجعة الخزنة",
    };

    // 7. Biomedical Equipment & CSSD Sterilization
    const faultyDevices = state.equipment.filter((e) => e.status === "faulty").length;
    const failedCssd = state.cssdCycles.filter((c) => c.biologicalIndicator === "failed").length;
    const bioStatus: AuditCheckItem["status"] =
      failedCssd > 0 || faultyDevices > 0 ? "fail" : "pass";
    const bioCheck: AuditCheckItem = {
      id: "biomed",
      title: "جاهزية الأجهزة الطبية وسلامة التعقيم (CSSD)",
      domain: "الهندسة الطبية والتعقيم",
      status: bioStatus,
      score: bioStatus === "pass" ? 100 : 60,
      summary: `أجهزة بها أعطال: ${faultyDevices} من ${state.equipment.length} • دورات تعقيم فاشلة: ${failedCssd}.`,
      recommendation:
        bioStatus === "pass"
          ? "جميع الأجهزة الطبية في حالة تشغيلية سليمة ومؤشرات التعقيم ناجحة."
          : "تواصل فوراً مع قسم الصيانة الطبية لمعالجة الأجهزة المعطلة.",
      href: "/assets",
      actionLabel: "فحص الأجهزة والتعقيم",
    };

    // 8. Backend API & Audit Logging Persistence
    const apiCheck: AuditCheckItem = {
      id: "api",
      title: "حالة الربط مع الخادم (ASP.NET Core Web API)",
      domain: "البنية التحتية",
      status: API_CONFIG.useMock ? "warn" : "pass",
      score: API_CONFIG.useMock ? 80 : 100,
      summary: API_CONFIG.useMock
        ? `يعمل بوضع العرض التفاعلي (Local Demo Mode) • سجل التدقيق يسجل حتى 300 حدث لحظياً.`
        : `متصل بالخادم الفعلي: ${API_CONFIG.baseUrl}`,
      recommendation: API_CONFIG.useMock
        ? "عند الانتقال للإنتاج اضبط NEXT_PUBLIC_USE_MOCK=false وربط قاعدة البيانات."
        : "الاتصال بالباك إند مفعل ويعمل بشكل سليم.",
      href: "/settings",
      actionLabel: "إعدادات الربط",
    };

    return [rbacCheck, mpiCheck, whoCheck, pharmCheck, bloodCheck, finCheck, bioCheck, apiCheck];
  }, [
    rbacStrictMode,
    state.patients,
    state.surgeries,
    state.drugs,
    state.bloodUnits,
    state.invoices,
    state.shiftClosures,
    state.equipment,
    state.cssdCycles,
    state.settings.currency,
    auditDateStr,
  ]);

  const overallAuditScore = useMemo(() => {
    if (!healthChecks.length) return 100;
    return Math.round(healthChecks.reduce((s, c) => s + c.score, 0) / healthChecks.length);
  }, [healthChecks]);

  const exportAuditCsv = () => {
    const header = ["رقم الحدث", "التاريخ والوقت", "المستخدم", "الدور الوظيفي", "التصنيف", "مستوى الأهمية", "القسم", "الإجراء", "التفاصيل", "محطة العمل"];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.timestamp,
      l.userName,
      ROLE_LABELS[l.userRole] ?? l.userRole,
      CATEGORY_META[l.resolvedCategory].label,
      SEVERITY_META[l.resolvedSeverity].label,
      l.module,
      l.action,
      l.details,
      l.resolvedIp,
    ]);
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aman-his-audit-log-${auditDateStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("success", `تم تصدير ${filteredLogs.length} سجل تدقيق بصيغة Excel (CSV)`);
  };

  return (
    <div className="space-y-6">
      {/* Official A4 Print Header */}
      <div className="print-only pb-4 mb-4 border-b-2 border-teal-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <HospitalLogo variant="mark" className="w-14 h-14 p-1" />
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">{state.settings.nameAr}</h2>
              <p className="text-xs font-bold text-teal-700">{state.settings.nameEn}</p>
              <p className="text-[11px] text-slate-500">ترخيص وزارة الصحة: {state.settings.licenseNumber}</p>
            </div>
          </div>
          <div className="text-left text-xs text-slate-600 space-y-0.5">
            <p className="font-extrabold text-sm text-slate-900">
              {activeTab === "trail"
                ? "سجل التدقيق والرقابة الرسمي (Official Audit Trail)"
                : "تقرير فحص وتدقيق سلامة النظام (System Compliance Audit)"}
            </p>
            <p>تاريخ التقرير: <span className="font-mono">{auditDateStr}</span></p>
            <p>عدد السجلات المعروضة: <span className="font-mono font-bold">{filteredLogs.length}</span></p>
          </div>
        </div>
      </div>

      <PageHeader
        title="سجل التدقيق وأوديت سلامة النظام (Audit Trail & Compliance)"
        subtitle="تتبع كامل ومنظم لكل حركة طبية ومالية وإدارية في النظام، مع فحص آلي فوري لسلامة البيانات والامتثال لمعايير GAHAR"
        actions={
          <>
            <button type="button" onClick={exportAuditCsv} className={btnSecondary}>
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              تصدير السجل Excel (CSV)
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimary}>
              <Printer className="w-4 h-4" />
              طباعة التقرير (A4)
            </button>
          </>
        }
      />

      {/* Primary Section Switcher */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("trail")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              activeTab === "trail"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <History className="w-4 h-4" />
            سجل التدقيق المنظم ({logCounts.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("health")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              activeTab === "health"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            فحص وأوديت سلامة السيستم ({overallAuditScore}%)
          </button>
        </div>

        {activeTab === "trail" && (
          <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === "table"
                  ? "bg-teal-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              جدول منظم
            </button>
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === "timeline"
                  ? "bg-teal-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              الخط الزمني
            </button>
          </div>
        )}
      </div>

      {/* ==================== TAB 1: ORGANIZED AUDIT TRAIL ==================== */}
      {activeTab === "trail" && (
        <div className="space-y-5">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <AuditKpi label="إجمالي السجلات" value={logCounts.total} tone="slate" />
            <AuditKpi label="أحداث الأمان والصلاحيات" value={logCounts.security} tone="indigo" />
            <AuditKpi label="عمليات حرجة" value={logCounts.critical} tone="rose" />
            <AuditKpi label="حركات مالية وخزنة" value={logCounts.financial} tone="emerald" />
            <AuditKpi label="حركات طبية وإكلينيكية" value={logCounts.clinical} tone="teal" />
          </div>

          {/* Multi-Filter Toolbar */}
          <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                <Filter className="w-4 h-4 text-teal-600" />
                تصفية وبحث متقدم في سجل التدقيق
              </div>
              {(searchQuery ||
                categoryFilter !== "all" ||
                severityFilter !== "all" ||
                roleFilter !== "all" ||
                moduleFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setCategoryFilter("all");
                    setSeverityFilter("all");
                    setRoleFilter("all");
                    setModuleFilter("all");
                  }}
                  className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  إعادة تعيين الفلاتر
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث بالمستخدم، الإجراء، أو التفاصيل..."
                  className={`${inputCls} pr-9 text-xs`}
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={`${inputCls} text-xs`}
              >
                <option value="all">كل التصنيفات</option>
                {(Object.keys(CATEGORY_META) as AuditCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>

              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className={`${inputCls} text-xs`}
              >
                <option value="all">كل مستويات الأهمية</option>
                {(Object.keys(SEVERITY_META) as AuditSeverity[]).map((sev) => (
                  <option key={sev} value={sev}>
                    {SEVERITY_META[sev].label}
                  </option>
                ))}
              </select>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className={`${inputCls} text-xs`}
              >
                <option value="all">كل الأدوار الوظيفية</option>
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>

              <select
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                className={`${inputCls} text-xs`}
              >
                <option value="all">كل الأقسام ({availableModules.length})</option>
                {availableModules.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* VIEW 1: STRUCTURED TABLE */}
          {viewMode === "table" ? (
            <Card
              title={`سجل الأحداث والعمليات (${filteredLogs.length} سجل)`}
              subtitle="مرتب زمنياً من الأحدث إلى الأقدم — اضغط على أي صف لعرض البطاقة الجنائية الكاملة للحدث"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2.5 px-2">الوقت والتاريخ</th>
                      <th className="py-2.5 px-2">الأهمية</th>
                      <th className="py-2.5 px-2">التصنيف</th>
                      <th className="py-2.5 px-2">المستخدم والدور</th>
                      <th className="py-2.5 px-2">القسم والإجراء</th>
                      <th className="py-2.5 px-2">التفاصيل</th>
                      <th className="py-2.5 px-2 text-center no-print">معاينة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredLogs.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedEvent(log)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-pointer"
                      >
                        <td className="py-2.5 px-2 font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-nowrap" dir="ltr">
                          {log.timestamp}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <Badge variant={SEVERITY_META[log.resolvedSeverity].variant}>
                            {SEVERITY_META[log.resolvedSeverity].label}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <Badge variant={CATEGORY_META[log.resolvedCategory].variant}>
                            {CATEGORY_META[log.resolvedCategory].label}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-2">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{log.userName}</p>
                          <p className="text-[11px] text-slate-500">{ROLE_LABELS[log.userRole] ?? log.userRole}</p>
                        </td>
                        <td className="py-2.5 px-2">
                          <p className="font-bold text-teal-700 dark:text-teal-400">{log.action}</p>
                          <p className="text-[11px] text-slate-500">{log.module}</p>
                        </td>
                        <td className="py-2.5 px-2 text-slate-700 dark:text-slate-300 max-w-xs">
                          <p className="line-clamp-2">{log.details}</p>
                        </td>
                        <td className="py-2.5 px-2 text-center no-print">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEvent(log);
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-teal-600"
                            title="عرض التفاصيل الكاملة"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredLogs.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          لا توجد سجلات مطابقة لمعايير البحث الحالية
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            /* VIEW 2: CHRONOLOGICAL TIMELINE */
            <Card title={`الخط الزمني لسجل التدقيق (${filteredLogs.length} حدث)`}>
              <div className="relative pr-6 space-y-4 before:content-[''] before:absolute before:right-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                {filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    onClick={() => setSelectedEvent(log)}
                    className="relative p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-teal-400 transition cursor-pointer"
                  >
                    <span
                      className={`absolute -right-[21px] top-4 w-3 h-3 rounded-full ring-4 ring-white dark:ring-slate-900 ${
                        log.resolvedSeverity === "critical"
                          ? "bg-rose-500"
                          : log.resolvedSeverity === "security"
                          ? "bg-indigo-500"
                          : log.resolvedSeverity === "warning"
                          ? "bg-amber-500"
                          : "bg-teal-500"
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={SEVERITY_META[log.resolvedSeverity].variant}>
                          {SEVERITY_META[log.resolvedSeverity].label}
                        </Badge>
                        <Badge variant={CATEGORY_META[log.resolvedCategory].variant}>
                          {CATEGORY_META[log.resolvedCategory].label}
                        </Badge>
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                          {log.action}
                        </span>
                        <span className="text-xs text-slate-500">• {log.module}</span>
                      </div>
                      <span className="text-xs font-mono text-slate-500" dir="ltr">
                        {log.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-2">{log.details}</p>
                    <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center justify-between text-[11px] text-slate-500">
                      <span>
                        بواسطة: <strong className="text-slate-800 dark:text-slate-200">{log.userName}</strong> ({ROLE_LABELS[log.userRole] ?? log.userRole})
                      </span>
                      <span className="font-mono">{log.resolvedIp}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ==================== TAB 2: LIVE SYSTEM HEALTH AUDIT ==================== */}
      {activeTab === "health" && (
        <div className="space-y-5">
          {/* Overall Score Banner */}
          <Card>
            <div className="flex flex-col md:flex-row items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div
                  className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center font-mono font-extrabold text-2xl border-2 ${
                    overallAuditScore >= 85
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-400"
                      : overallAuditScore >= 70
                      ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-400"
                      : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-400"
                  }`}
                >
                  {overallAuditScore}%
                  <span className="text-[10px] font-sans font-bold">التقييم</span>
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                    نتيجة الفحص الآلي لسلامة وامتثال النظام (HIS Compliance Audit)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    فحص لحظي لـ 8 محاور أساسية: الصلاحيات، سلامة ملفات المرضى، معايير الجراحة WHO، الصيدلية، بنك الدم، الخزنة، الأجهزة الطبية، والربط بالخادم.
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge variant="emerald">
                      مطابق: {healthChecks.filter((c) => c.status === "pass").length}
                    </Badge>
                    <Badge variant="amber">
                      تحذيرات: {healthChecks.filter((c) => c.status === "warn").length}
                    </Badge>
                    <Badge variant="rose">
                      يتطلب إجراء: {healthChecks.filter((c) => c.status === "fail").length}
                    </Badge>
                  </div>
                </div>
              </div>

              {!rbacStrictMode && (
                <button
                  type="button"
                  onClick={() => {
                    setRbacStrictMode(true);
                    notify("success", "تم تفعيل وضع الصلاحيات الصارم (RBAC Strict Mode)");
                  }}
                  className={`${btnPrimary} no-print shrink-0`}
                >
                  <Lock className="w-4 h-4" />
                  تفعيل الصلاحيات الصارمة الآن
                </button>
              )}
            </div>
          </Card>

          {/* 8 Audit Check Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {healthChecks.map((check) => (
              <div
                key={check.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {check.status === "pass" ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      ) : check.status === "warn" ? (
                        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                      )}
                      <div>
                        <p className="text-[11px] font-bold text-slate-400">{check.domain}</p>
                        <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                          {check.title}
                        </h4>
                      </div>
                    </div>
                    <Badge
                      variant={
                        check.status === "pass"
                          ? "emerald"
                          : check.status === "warn"
                          ? "amber"
                          : "rose"
                      }
                    >
                      {check.score}%
                    </Badge>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {check.summary}
                  </p>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-400">
                    <strong className="text-slate-800 dark:text-slate-200">التوصية: </strong>
                    {check.recommendation}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 no-print">
                  <div className="w-32 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        check.status === "pass"
                          ? "bg-emerald-500"
                          : check.status === "warn"
                          ? "bg-amber-500"
                          : "bg-rose-500"
                      }`}
                      style={{ width: `${check.score}%` }}
                    />
                  </div>
                  <Link
                    href={check.href}
                    className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    {check.actionLabel}
                    <ArrowUpLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Forensic Event Details Modal */}
      <Modal
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title="البطاقة التفصيلية لحدث التدقيق (Audit Event Inspector)"
        maxWidth="max-w-xl"
      >
        {selectedEvent && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-teal-600" />
                <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                  {selectedEvent.id}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant={SEVERITY_META[selectedEvent.resolvedSeverity].variant}>
                  {SEVERITY_META[selectedEvent.resolvedSeverity].label}
                </Badge>
                <Badge variant={CATEGORY_META[selectedEvent.resolvedCategory].variant}>
                  {CATEGORY_META[selectedEvent.resolvedCategory].label}
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <InfoCell label="التاريخ والوقت" value={selectedEvent.timestamp} mono />
              <InfoCell label="محطة العمل / IP" value={selectedEvent.resolvedIp} mono />
              <InfoCell label="المستخدم المنفذ" value={selectedEvent.userName} />
              <InfoCell
                label="الدور الوظيفي (RBAC)"
                value={ROLE_LABELS[selectedEvent.userRole] ?? selectedEvent.userRole}
              />
              <InfoCell label="القسم / الوحدة" value={selectedEvent.module} />
              <InfoCell label="نوع الإجراء" value={selectedEvent.action} />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <p className="text-[11px] font-bold text-slate-500 mb-1">التفاصيل الكاملة للحدث:</p>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                {selectedEvent.details}
              </p>
            </div>

            <div className="flex justify-end gap-2 no-print pt-2">
              <button type="button" onClick={() => window.print()} className={btnSecondary}>
                <Printer className="w-4 h-4" />
                طباعة الحدث (A4)
              </button>
              <button type="button" onClick={() => setSelectedEvent(null)} className={btnPrimary}>
                إغلاق
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Official A4 Print Footer */}
      <div className="print-only pt-6 mt-6 border-t border-slate-300 text-xs text-slate-600">
        <div className="grid grid-cols-3 gap-6 text-center">
          <div>
            <p className="font-bold text-slate-800">مسؤول أمن المعلومات والتدقيق</p>
            <p className="mt-6 border-t border-slate-400 pt-1">التوقيع</p>
          </div>
          <div>
            <p className="font-bold text-slate-800">مدير الجودة والامتثال (GAHAR)</p>
            <p className="mt-6 border-t border-slate-400 pt-1">التوقيع</p>
          </div>
          <div>
            <p className="font-bold text-slate-800">اعتماد / المدير العام للمستشفى</p>
            <p className="mt-6 border-t border-slate-400 pt-1">الختم والتوقيع</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function AuditKpi({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "slate" | "indigo" | "rose" | "emerald" | "teal";
}) {
  const toneCls: Record<string, string> = {
    slate: "text-slate-900 dark:text-slate-100",
    indigo: "text-indigo-600 dark:text-indigo-400",
    rose: "text-rose-600 dark:text-rose-400",
    emerald: "text-emerald-600 dark:text-emerald-400",
    teal: "text-teal-700 dark:text-teal-400",
  };
  return (
    <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`text-2xl font-extrabold font-mono mt-1 ${toneCls[tone]}`}>{value}</p>
    </div>
  );
}

function InfoCell({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70">
      <p className="text-[10px] font-bold text-slate-400">{label}</p>
      <p className={`text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5 ${mono ? "font-mono" : ""}`}>
        {value}
      </p>
    </div>
  );
}
