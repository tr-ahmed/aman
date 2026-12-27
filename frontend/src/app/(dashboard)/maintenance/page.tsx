"use client";

import React, { startTransition, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Send,
  Smartphone,
  Sparkles,
  UserCheck,
  Wrench,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import {
  Badge,
  Card,
  PageHeader,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

type TicketCategory = "جهاز طبي" | "تكييف وكهرباء" | "كمبيوتر وشبكة IT" | "سباكة ومرافق" | "أثاث وغرف";
type TicketPriority = "critical" | "urgent" | "normal";
type TicketStatus = "open" | "assigned" | "in_progress" | "resolved";

interface MaintenanceTicket {
  id: string;
  ticketNo: string;
  location: string;
  category: TicketCategory;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  reportedBy: string;
  assignedTo: string;
  slaTarget: string;
  createdAt: string;
  resolvedAt?: string;
}

const STORAGE_KEY = "aman_his_maintenance_tickets_v1";

const INITIAL_TICKETS: MaintenanceTicket[] = [
  {
    id: "mt-1",
    ticketNo: "MNT-2026-101",
    location: "الرعاية المركزة — الدور التاسع (سرير ICU-02)",
    category: "جهاز طبي",
    title: "تنبيه معايرة حساس الأكسجين على المونيتور",
    description: "يظهر تنبيه SpO2 Probe Calibration Required عند توصيل المريض — مطلوب فحص الحساس فوراً.",
    priority: "critical",
    status: "in_progress",
    reportedBy: "م. نهى عبد الرحمن",
    assignedTo: "م. كريم طارق (هندسة طبية)",
    slaTarget: "15 دقيقة",
    createdAt: "2026-12-24 09:40",
  },
  {
    id: "mt-2",
    ticketNo: "MNT-2026-102",
    location: "الاستقبال الرئيسي (الدور الأرضي)",
    category: "كمبيوتر وشبكة IT",
    title: "طابعة تذاكر الدور تحتاج تبديل رول وإعادة توصيل",
    description: "طابعة الكاونتر رقم 2 لا تستجيب للطباعة المباشرة بعد تغيير الورق.",
    priority: "urgent",
    status: "assigned",
    reportedBy: "أ. سارة محمود",
    assignedTo: "م. أحمد فؤاد (دعم فني IT)",
    slaTarget: "30 دقيقة",
    createdAt: "2026-12-24 10:15",
  },
  {
    id: "mt-3",
    ticketNo: "MNT-2026-103",
    location: "وحدة القسطرة القلبية (الدور السادس)",
    category: "تكييف وكهرباء",
    title: "ضبط درجة تبريد التكييف المركزي قبل حالة القسطرة",
    description: "درجة الحرارة ارتفعت إلى 24° والمطلوب ضبطها على 19° قبل بدء الحالة.",
    priority: "urgent",
    status: "open",
    reportedBy: "د. محمد مدحت",
    assignedTo: "ف. محمود حسن (تكييف وكهرباء)",
    slaTarget: "30 دقيقة",
    createdAt: "2026-12-24 11:05",
  },
  {
    id: "mt-4",
    ticketNo: "MNT-2026-104",
    location: "عيادة الباطنة (الدور الأول — غرفة 101)",
    category: "أثاث وغرف",
    title: "إصلاح مفصلة باب غرفة الكشف",
    description: "الباب يصدر صوتاً عند الفتح ويحتاج تزييت وضبط المفصلة.",
    priority: "normal",
    status: "resolved",
    reportedBy: "د. أحمد الشافعي",
    assignedTo: "ف. سامي علي (صيانة عامة)",
    slaTarget: "4 ساعات",
    createdAt: "2026-12-23 14:20",
    resolvedAt: "2026-12-23 15:05",
  },
];

function aiSuggestRouting(
  category: TicketCategory,
  location: string,
  text: string
): { technician: string; priority: TicketPriority; sla: string; reason: string } {
  const combined = `${location} ${text}`.toLowerCase();
  const isCriticalArea =
    combined.includes("رعاية") ||
    combined.includes("icu") ||
    combined.includes("قسطرة") ||
    combined.includes("عمليات") ||
    combined.includes("طوارئ") ||
    combined.includes("تنفس") ||
    combined.includes("أكسجين");

  const techByCategory: Record<TicketCategory, string> = {
    "جهاز طبي": "م. كريم طارق (هندسة طبية)",
    "تكييف وكهرباء": "ف. محمود حسن (تكييف وكهرباء)",
    "كمبيوتر وشبكة IT": "م. أحمد فؤاد (دعم فني IT)",
    "سباكة ومرافق": "ف. سامي علي (صيانة عامة)",
    "أثاث وغرف": "ف. سامي علي (صيانة عامة)",
  };

  if (isCriticalArea && (category === "جهاز طبي" || category === "تكييف وكهرباء")) {
    return {
      technician: techByCategory[category],
      priority: "critical",
      sla: "15 دقيقة",
      reason: "منطقة حرجة (رعاية/قسطرة/عمليات/طوارئ) — أولوية قصوى تلقائياً",
    };
  }
  if (category === "كمبيوتر وشبكة IT" || category === "جهاز طبي") {
    return {
      technician: techByCategory[category],
      priority: "urgent",
      sla: "30 دقيقة",
      reason: "تأثير مباشر على سير العمل السريري والاستقبال",
    };
  }
  return {
    technician: techByCategory[category],
    priority: "normal",
    sla: "4 ساعات",
    reason: "توجيه تلقائي للقسم المختص بالصيانة",
  };
}

export default function MaintenancePage() {
  const { state, notify } = useHis();

  const [tickets, setTickets] = useState<MaintenanceTicket[]>(INITIAL_TICKETS);
  const [statusFilter, setStatusFilter] = useState<"all" | TicketStatus>("all");

  // Quick Report Form
  const [location, setLocation] = useState("الرعاية المركزة — الدور التاسع");
  const [category, setCategory] = useState<TicketCategory>("جهاز طبي");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MaintenanceTicket[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          startTransition(() => setTickets(parsed));
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const persist = (next: MaintenanceTicket[]) => {
    setTickets(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const aiSuggestion = useMemo(
    () => aiSuggestRouting(category, location, `${title} ${description}`),
    [category, location, title, description]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 16);
    const created: MaintenanceTicket = {
      id: `mt-${Date.now()}`,
      ticketNo: `MNT-2026-${105 + tickets.length}`,
      location,
      category,
      title: title.trim(),
      description: description.trim() || "بلاغ عطل مُرسل من بوابة الموظفين.",
      priority: aiSuggestion.priority,
      status: "assigned",
      reportedBy: state.currentUser.name,
      assignedTo: aiSuggestion.technician,
      slaTarget: aiSuggestion.sla,
      createdAt: nowStr,
    };
    persist([created, ...tickets]);
    notify(
      "success",
      `تم تسجيل البلاغ ${created.ticketNo} وتوجيهه تلقائياً إلى ${created.assignedTo}`
    );
    setTitle("");
    setDescription("");
  };

  const advanceStatus = (ticketId: string, nextStatus: TicketStatus) => {
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 16);
    const updated = tickets.map((t) =>
      t.id === ticketId
        ? {
            ...t,
            status: nextStatus,
            resolvedAt: nextStatus === "resolved" ? nowStr : t.resolvedAt,
          }
        : t
    );
    persist(updated);
    notify("info", "تم تحديث حالة بلاغ الصيانة وإشعار مُقدّم البلاغ");
  };

  const visibleTickets = tickets.filter((t) =>
    statusFilter === "all" ? true : t.status === statusFilter
  );

  const openCount = tickets.filter((t) => t.status === "open" || t.status === "assigned").length;
  const inProgressCount = tickets.filter((t) => t.status === "in_progress").length;
  const resolvedCount = tickets.filter((t) => t.status === "resolved").length;
  const criticalCount = tickets.filter(
    (t) => t.priority === "critical" && t.status !== "resolved"
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="بلاغات الأعطال والصيانة الذكية (بديل التليجرام)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
              <Smartphone className="w-3.5 h-3.5" />
              متوافق مع الموبايل (PWA / LAN + خيار سحابي)
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs font-extrabold text-teal-800 dark:text-teal-300">
              <Sparkles className="w-3.5 h-3.5" />
              توجيه ذكي بالذكاء الاصطناعي (AI Triage)
            </span>
          </div>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="بلاغات مفتوحة وموجّهة" value={openCount} icon={Wrench} tone="amber" />
        <StatCard title="جاري الإصلاح حالياً" value={inProgressCount} icon={Clock} tone="sky" />
        <StatCard
          title="أعطال حرجة (رعاية/قسطرة)"
          value={criticalCount}
          icon={AlertTriangle}
          tone={criticalCount > 0 ? "rose" : "emerald"}
        />
        <StatCard title="بلاغات تم إصلاحها" value={resolvedCount} icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Instant 10-Second Fault Report (Mobile-First Card) */}
        <Card title="إرسال بلاغ عطل فوري (في 10 ثوانٍ)" className="xl:col-span-5">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className={labelCls}>المكان / القسم *</label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={inputCls}
              >
                <option value="الرعاية المركزة — الدور التاسع">الرعاية المركزة — الدور التاسع</option>
                <option value="مخزن الرعاية — الدور التاسع">مخزن الرعاية — الدور التاسع</option>
                <option value="وحدة القسطرة القلبية (الدور السادس)">وحدة القسطرة القلبية (الدور السادس)</option>
                <option value="وحدة المناظير (الدور الثاني)">وحدة المناظير (الدور الثاني)</option>
                <option value="غرف العمليات (OR)">غرف العمليات (OR)</option>
                <option value="الاستقبال الرئيسي (الدور الأرضي)">الاستقبال الرئيسي (الدور الأرضي)</option>
                <option value="العيادات الخارجية (القلب / الباطنة / الأسنان)">
                  العيادات الخارجية (القلب / الباطنة / الأسنان)
                </option>
                <option value="قسم الطوارئ (ER)">قسم الطوارئ (ER)</option>
                <option value="المعمل المركزي (LIS)">المعمل المركزي (LIS)</option>
                <option value="المخازن والحسابات">المخازن والحسابات</option>
              </select>
            </div>

            <div>
              <label className={labelCls}>نوع العطل *</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(
                  [
                    "جهاز طبي",
                    "تكييف وكهرباء",
                    "كمبيوتر وشبكة IT",
                    "سباكة ومرافق",
                    "أثاث وغرف",
                  ] as TicketCategory[]
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      category === cat
                        ? "border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelCls}>عنوان المشكلة / العطل *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: شاشة مونيتور السرير لا تعرض النبض..."
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>تفاصيل إضافية (اختياري)</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اكتب أي تفاصيل تساعد الفني في إحضار قطعة الغيار المناسبة..."
                className={inputCls}
              />
            </div>

            {/* AI Auto-Triage Preview */}
            <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-indigo-900 dark:text-indigo-200">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  التوجيه الذكي التلقائي (AI Routing)
                </span>
                <Badge
                  variant={
                    aiSuggestion.priority === "critical"
                      ? "rose"
                      : aiSuggestion.priority === "urgent"
                      ? "amber"
                      : "teal"
                  }
                >
                  {aiSuggestion.priority === "critical"
                    ? "حرج (SLA 15 د)"
                    : aiSuggestion.priority === "urgent"
                    ? "عاجل (SLA 30 د)"
                    : "عادي (SLA 4 س)"}
                </Badge>
              </div>
              <p className="text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                سيُوجّه فوراً إلى: {aiSuggestion.technician}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {aiSuggestion.reason}
              </p>
            </div>

            <button type="submit" className={`${btnPrimary} w-full justify-center`}>
              <Send className="w-4 h-4" />
              إرسال البلاغ وإشعار المسؤول فوراً
            </button>
          </form>
        </Card>

        {/* Right: Live Maintenance Tickets Queue */}
        <Card
          title="لوحة متابعة البلاغات والأعطال الحية"
          className="xl:col-span-7"
          action={
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: "الكل" },
                { id: "open", label: "جديد" },
                { id: "assigned", label: "موجّه" },
                { id: "in_progress", label: "جاري الإصلاح" },
                { id: "resolved", label: "تم الإصلاح" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id as typeof statusFilter)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    statusFilter === f.id
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          }
        >
          <div className="space-y-3">
            {visibleTickets.map((t) => (
              <div
                key={t.id}
                className={`p-3.5 rounded-2xl border space-y-2.5 ${
                  t.priority === "critical" && t.status !== "resolved"
                    ? "border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-black text-teal-700 dark:text-teal-400">
                        {t.ticketNo}
                      </span>
                      <Badge
                        variant={
                          t.priority === "critical"
                            ? "rose"
                            : t.priority === "urgent"
                            ? "amber"
                            : "slate"
                        }
                      >
                        {t.priority === "critical"
                          ? "حرج"
                          : t.priority === "urgent"
                          ? "عاجل"
                          : "عادي"}
                      </Badge>
                      <Badge variant="teal">{t.category}</Badge>
                      <Badge
                        variant={
                          t.status === "resolved"
                            ? "emerald"
                            : t.status === "in_progress"
                            ? "sky"
                            : "amber"
                        }
                      >
                        {t.status === "open"
                          ? "مفتوح"
                          : t.status === "assigned"
                          ? "تم التوجيه"
                          : t.status === "in_progress"
                          ? "جاري الإصلاح"
                          : "تم الإصلاح ✓"}
                      </Badge>
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 pt-0.5">
                      {t.title}
                    </h4>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">{t.createdAt}</span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.description}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 dark:text-slate-400">
                    <span>
                      <strong>المكان:</strong> {t.location}
                    </span>
                    <span>•</span>
                    <span>
                      <strong>المسؤول:</strong> {t.assignedTo}
                    </span>
                    <span>•</span>
                    <span>
                      <strong>SLA:</strong> {t.slaTarget}
                    </span>
                  </div>

                  {t.status !== "resolved" && (
                    <div className="flex items-center gap-1.5">
                      {t.status !== "in_progress" && (
                        <button
                          type="button"
                          onClick={() => advanceStatus(t.id, "in_progress")}
                          className={`${btnSecondary} py-1 px-2.5 text-[11px]`}
                        >
                          <Cpu className="w-3.5 h-3.5 text-sky-600" />
                          بدء الإصلاح
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => advanceStatus(t.id, "resolved")}
                        className="inline-flex items-center gap-1 py-1 px-2.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        تم الإصلاح
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
