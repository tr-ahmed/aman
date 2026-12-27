"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  Clock,
  FlaskConical,
  Heart,
  HeartPulse,
  Moon,
  Phone,
  Pill,
  Printer,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  X,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useTheme } from "@/store/ThemeContext";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { DeterministicQrSvg } from "@/components/patients/PatientPortalQrModal";

const QUEUE_STEPS = [
  { key: "booked", label: "حجز" },
  { key: "arrived", label: "وصول" },
  { key: "triaged", label: "فرز" },
  { key: "in_consultation", label: "العيادة" },
  { key: "completed", label: "تم" },
];

const FEEDBACK_TAGS = [
  "الطبيب ممتاز ومتعاون",
  "سرعة الاستقبال والحجز",
  "وضوح نتائج التحاليل",
  "نظافة وتنظيم المستشفى",
];

/** Flat-vector minimalist medical illustrations matching the clean Dribbble/reference aesthetic */
function PortalHeroIllustration({ variant }: { variant: "profile" | "trends" | "lifestyle" }) {
  if (variant === "profile") {
    return (
      <svg viewBox="0 0 260 170" className="w-56 h-36 mx-auto" aria-hidden="true">
        {/* Soft pastel mint organic blob */}
        <path
          d="M62 28 C105 8, 178 14, 206 54 C232 92, 212 146, 162 154 C112 162, 48 148, 36 106 C24 64, 28 44, 62 28 Z"
          className="fill-[#e6f7ee] dark:fill-emerald-950/50"
        />
        {/* Ground line */}
        <line x1="42" y1="150" x2="218" y2="150" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" strokeLinecap="round" />
        {/* 3 Hexagonal floating health badges */}
        <g className="fill-white dark:fill-slate-800 stroke-emerald-200 dark:stroke-emerald-800" strokeWidth="1.5">
          <polygon points="74,40 88,48 88,64 74,72 60,64 60,48" />
          <polygon points="74,80 88,88 88,104 74,112 60,104 60,88" />
          <polygon points="74,120 88,128 88,144 74,152 60,144 60,128" />
        </g>
        <path d="M74 61 C74 61 68 57 68 53 C68 51 70 50 71.5 50 C72.8 50 73.6 50.8 74 51.6 C74.4 50.8 75.2 50 76.5 50 C78 50 79.5 51 79.5 53 C79.5 57 74 61 74 61 Z" fill="#16a34a" />
        <circle cx="74" cy="93" r="4" fill="#16a34a" />
        <path d="M68 103 C68 99.5 79.5 99.5 79.5 103" fill="#16a34a" />
        <path d="M74 130 C71 130 69 132 69 135 C69 139 74 143 74 143 C74 143 79 139 79 135 C79 132 77 130 74 130 Z" fill="#16a34a" />
        {/* Stylized patient silhouette */}
        <circle cx="148" cy="52" r="11" className="fill-[#1e293b] dark:fill-slate-200" />
        <rect x="136" y="66" width="24" height="32" rx="10" className="fill-slate-200 dark:fill-slate-700" />
        <path d="M139 98 L134 148 L143 148 L148 112 L153 148 L162 148 L157 98 Z" className="fill-[#1e293b] dark:fill-slate-300" />
        {/* Decorative green leaf */}
        <path d="M190 150 C186 128, 200 112, 212 118 C222 124, 214 148, 194 150 Z" fill="#22c55e" />
      </svg>
    );
  }

  if (variant === "trends") {
    return (
      <svg viewBox="0 0 260 170" className="w-56 h-36 mx-auto" aria-hidden="true">
        <path
          d="M52 34 C94 10, 174 12, 210 48 C236 74, 224 142, 172 152 C116 162, 46 146, 36 102 C28 66, 32 46, 52 34 Z"
          className="fill-[#e6f7ee] dark:fill-emerald-950/50"
        />
        {/* Large vibrant green heart with white ECG pulse */}
        <path
          d="M148 76 C148 76 120 58 120 39 C120 29 128 22 137 22 C143 22 146 26 148 29 C150 26 153 22 159 22 C168 22 176 29 176 39 C176 58 148 76 148 76 Z"
          fill="#16a34a"
        />
        <polyline
          points="127,44 137,44 142,34 147,54 152,38 156,44 168,44"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Two clean flat doctors */}
        <circle cx="96" cy="64" r="9" className="fill-[#1e293b] dark:fill-slate-200" />
        <rect x="85" y="76" width="22" height="44" rx="8" className="fill-white dark:fill-slate-800 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1.5" />
        <rect x="91" y="120" width="5" height="28" rx="2" fill="#16a34a" />
        <rect x="98" y="120" width="5" height="28" rx="2" fill="#16a34a" />

        <circle cx="188" cy="70" r="8.5" className="fill-[#1e293b] dark:fill-slate-200" />
        <rect x="178" y="81" width="20" height="40" rx="8" className="fill-white dark:fill-slate-800 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1.5" />
        <rect x="184" y="121" width="4.5" height="27" rx="2" className="fill-[#1e293b] dark:fill-slate-300" />
        <rect x="190" y="121" width="4.5" height="27" rx="2" className="fill-[#1e293b] dark:fill-slate-300" />

        {/* Potted plant */}
        <path d="M52 128 L66 128 L63 149 L55 149 Z" className="fill-[#334155] dark:fill-slate-600" />
        <path d="M59 128 C52 114, 46 112, 42 118 C48 122, 54 126, 59 128 Z" fill="#16a34a" />
        <path d="M59 128 C66 112, 72 110, 76 116 C70 122, 64 126, 59 128 Z" fill="#22c55e" />
        <line x1="36" y1="150" x2="224" y2="150" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 260 170" className="w-56 h-36 mx-auto" aria-hidden="true">
      <path
        d="M70 26 C116 10, 182 18, 206 58 C230 98, 206 146, 158 152 C110 158, 52 146, 40 104 C28 62, 34 40, 70 26 Z"
        className="fill-[#e6f7ee] dark:fill-emerald-950/50"
      />
      {/* Checklist card */}
      <rect x="52" y="42" width="66" height="86" rx="10" className="fill-white dark:fill-slate-800 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1.5" />
      <rect x="62" y="56" width="38" height="5" rx="2.5" fill="#16a34a" />
      <rect x="62" y="70" width="46" height="5" rx="2.5" className="fill-slate-200 dark:fill-slate-600" />
      <rect x="62" y="84" width="32" height="5" rx="2.5" fill="#22c55e" />
      <rect x="62" y="98" width="42" height="5" rx="2.5" className="fill-slate-200 dark:fill-slate-600" />
      <rect x="62" y="112" width="28" height="5" rx="2.5" fill="#16a34a" />
      {/* Circular progress rings */}
      <circle cx="176" cy="54" r="18" fill="none" className="stroke-emerald-100 dark:stroke-emerald-950" strokeWidth="4" />
      <circle cx="176" cy="54" r="18" fill="none" stroke="#16a34a" strokeWidth="4" strokeDasharray="82 113" strokeLinecap="round" />
      <circle cx="152" cy="96" r="9" className="fill-[#1e293b] dark:fill-slate-200" />
      <path d="M144 108 L166 108 L162 128 L142 128 Z" fill="#16a34a" />
      <path d="M148 128 L138 148 M158 128 L174 148" className="stroke-[#1e293b] dark:stroke-slate-300" strokeWidth="6" strokeLinecap="round" />
      <line x1="36" y1="150" x2="224" y2="150" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const ONBOARDING_SLIDES = [
  {
    variant: "profile" as const,
    title: "ملفك الصحي الموحد",
    subtitle: "كل بياناتك الطبية وفصيلة دمك وتأمينك وحساسيتك في بطاقة رقمية واحدة آمنة دائماً معك.",
  },
  {
    variant: "trends" as const,
    title: "متابعة الدور والنتائج لحظياً",
    subtitle: "راقب رقم دورك بالعيادة ونتائج المعمل والأشعة فور اعتمادها بدون انتظار أو أوراق.",
  },
  {
    variant: "lifestyle" as const,
    title: "مؤشر التزامك العلاجي",
    subtitle: "سجّل جرعات أدويتك اليومية بضغطة زر وتابع نسبة التزامك لتحقيق أفضل تعافٍ صحي.",
  },
];

function ZeroAppPatientPortalContent() {
  const params = useParams();
  const rawId = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";
  const { state } = useHis();
  const { isDark, toggleTheme } = useTheme();

  const patient =
    state.patients.find((p) => p.id === rawId || p.mrn.toLowerCase() === rawId.toLowerCase()) ??
    state.patients[0];

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [showQrSheet, setShowQrSheet] = useState(false);
  const [activeTab, setActiveTab] = useState<"queue" | "meds" | "results" | "rate">("queue");
  const [takenDoses, setTakenDoses] = useState<string[]>([]);
  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(["الطبيب ممتاز ومتعاون"]);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const patientAppointments = useMemo(
    () =>
      patient
        ? state.appointments.filter((a) => a.patientId === patient.id && a.status !== "cancelled")
        : [],
    [patient, state.appointments]
  );
  const activeApt = patientAppointments[0];
  const activeDept = activeApt
    ? state.departments.find((d) => d.id === activeApt.departmentId)
    : undefined;
  const activeDoc = activeApt
    ? state.staff.find((s) => s.id === activeApt.doctorId)
    : undefined;

  const patientPrescriptions = useMemo(() => {
    if (!patient) return [];
    const fromEncounters = state.encounters
      .filter((e) => e.patientId === patient.id)
      .flatMap((e) => e.prescriptions);
    const fromDispense = state.dispenseOrders
      .filter((d) => d.patientId === patient.id)
      .flatMap((d) => d.items);
    const seen = new Set<string>();
    return [...fromDispense, ...fromEncounters].filter((rx) => {
      if (seen.has(rx.drugName)) return false;
      seen.add(rx.drugName);
      return true;
    });
  }, [patient, state.encounters, state.dispenseOrders]);

  const patientLabs = useMemo(
    () => (patient ? state.labOrders.filter((l) => l.patientId === patient.id) : []),
    [patient, state.labOrders]
  );

  const patientRads = useMemo(
    () => (patient ? state.radiologyOrders.filter((r) => r.patientId === patient.id) : []),
    [patient, state.radiologyOrders]
  );

  const insurance = patient?.insuranceCompanyId
    ? state.insuranceCompanies.find((i) => i.id === patient.insuranceCompanyId)
    : undefined;

  const currentStepIdx = activeApt
    ? Math.max(
        0,
        QUEUE_STEPS.findIndex((s) => s.key === activeApt.status)
      )
    : 0;

  const adherencePct =
    patientPrescriptions.length > 0
      ? Math.round((takenDoses.length / patientPrescriptions.length) * 100)
      : 100;

  const toggleDose = (key: string) =>
    setTakenDoses((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );

  if (!patient) return null;

  const portalPath = `/patient-portal/${patient.id}`;
  const currentSlide = ONBOARDING_SLIDES[slideIdx];
  const slideProgressDash = Math.round(((slideIdx + 1) / ONBOARDING_SLIDES.length) * 176);

  return (
    <div className="min-h-screen bg-[#f4f6f8] dark:bg-[#090d16] py-0 sm:py-8 px-0 sm:px-4 flex flex-col items-center transition-colors">
      {/* Clean Mobile-App Shell (Pure White Minimalist Phone Frame on Desktop, Fullscreen on Mobile) */}
      <div className="w-full max-w-[440px] min-h-screen sm:min-h-[820px] bg-white dark:bg-[#0f172a] sm:rounded-[38px] sm:shadow-[0_24px_70px_-18px_rgba(15,23,42,0.14)] dark:sm:shadow-[0_24px_70px_-18px_rgba(0,0,0,0.7)] sm:border border-slate-200/70 dark:border-slate-800 flex flex-col overflow-hidden transition-colors">
        {/* Minimal App Top Bar */}
        <header className="px-5 pt-4 pb-3 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <HospitalLogo variant="mark" className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                {state.settings.nameAr}
              </p>
              <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                بوابة المريض الذكية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSlideIdx(0);
                setShowOnboarding((v) => !v);
              }}
              title="جولة سريعة في البوابة"
              className="p-2 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowQrSheet(true)}
              title="بطاقة QR الخاصة بك"
              className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-600 transition cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="تبديل المظهر"
              className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-amber-300 transition cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              href="/patients"
              title="العودة للنظام"
              className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 transition"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </header>

        {/* OPTIONAL INTERACTIVE 3-SLIDE ONBOARDING WALKTHROUGH (Exact Reference Style!) */}
        {showOnboarding ? (
          <div className="flex-1 px-7 py-10 flex flex-col items-center justify-between text-center">
            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={() => setShowOnboarding(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-6 my-auto">
              <PortalHeroIllustration variant={currentSlide.variant} />
              <div className="space-y-2.5 max-w-[290px] mx-auto">
                <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  {currentSlide.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-6">
                  {currentSlide.subtitle}
                </p>
              </div>
            </div>

            {/* Signature Circular Emerald Arrow Button with Progress Ring + Skip */}
            <div className="flex flex-col items-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  if (slideIdx < ONBOARDING_SLIDES.length - 1) {
                    setSlideIdx((i) => i + 1);
                  } else {
                    setShowOnboarding(false);
                  }
                }}
                aria-label="التالي"
                className="relative w-16 h-16 flex items-center justify-center group cursor-pointer"
              >
                <svg className="absolute inset-0 w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    fill="none"
                    className="stroke-emerald-100 dark:stroke-emerald-950"
                    strokeWidth="3"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    fill="none"
                    stroke="#16a34a"
                    strokeWidth="3"
                    strokeDasharray={`${slideProgressDash} 176`}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                  />
                </svg>
                <span className="w-11 h-11 rounded-full bg-[#16a34a] group-hover:bg-[#15803d] text-white flex items-center justify-center shadow-md shadow-emerald-600/30 transition">
                  <ArrowLeft className="w-5 h-5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowOnboarding(false)}
                className="text-xs font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
              >
                تخطي
              </button>
            </div>
          </div>
        ) : (
          /* MAIN PURE-WHITE CLEAN HEALTH PORTAL VIEW */
          <main className="flex-1 px-5 py-5 space-y-5 overflow-y-auto">
            {/* Minimal Vector Hero + Clean Patient Identity */}
            <section className="text-center space-y-3">
              <PortalHeroIllustration
                variant={
                  activeTab === "meds"
                    ? "lifestyle"
                    : activeTab === "results"
                      ? "trends"
                      : "profile"
                }
              />

              <div>
                <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  {patient.fullName}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {patient.mrn}
                  </span>{" "}
                  • فصيلة {patient.bloodGroup}
                  {insurance ? ` • ${insurance.name}` : ""}
                </p>
              </div>

              {/* Clean Pastel Health Pills */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {patient.allergies.length > 0 ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold">
                    <AlertTriangle className="w-3 h-3" />
                    حساسية: {patient.allergies.join(" • ")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                    <ShieldCheck className="w-3 h-3" />
                    لا توجد حساسية مسجلة
                  </span>
                )}
              </div>
            </section>

            {/* Clean Minimal Segmented Tabs */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 no-print">
              {[
                { id: "queue", label: "دوري", icon: CalendarCheck },
                { id: "meds", label: `أدويتي`, icon: Pill },
                { id: "results", label: `النتائج`, icon: FlaskConical },
                { id: "rate", label: "تقييم", icon: Star },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as typeof activeTab)}
                    className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      active
                        ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: LIVE QUEUE TRACKER (Minimalist Ring Style) */}
            {activeTab === "queue" && (
              <section className="rounded-3xl border border-slate-100 dark:border-slate-800 bg-[#fafdfb] dark:bg-slate-900/60 p-5 space-y-5">
                {activeApt ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          {activeApt.status === "completed"
                            ? "اكتمل الكشف"
                            : activeApt.status === "in_consultation"
                              ? "دورك الآن"
                              : "انتظار ~12 دقيقة"}
                        </span>
                        <h2 className="text-base font-black text-slate-900 dark:text-white">
                          {activeDept?.nameAr}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {activeDoc?.name} • {activeApt.timeSlot}
                        </p>
                      </div>

                      {/* Circular Queue Badge with Emerald Ring */}
                      <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                        <svg className="absolute inset-0 w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                          <circle
                            cx="40"
                            cy="40"
                            r="35"
                            fill="none"
                            className="stroke-emerald-100 dark:stroke-emerald-950"
                            strokeWidth="4"
                          />
                          <circle
                            cx="40"
                            cy="40"
                            r="35"
                            fill="none"
                            stroke="#16a34a"
                            strokeWidth="4"
                            strokeDasharray={`${Math.round(((currentStepIdx + 1) / 5) * 220)} 220`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="text-center">
                          <span className="block text-[9px] font-bold text-slate-400">الدور</span>
                          <span className="font-mono text-lg font-black text-emerald-700 dark:text-emerald-400">
                            {activeApt.queueNumber}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Clean 5-Step Journey */}
                    <div className="grid grid-cols-5 gap-1 text-center pt-1">
                      {QUEUE_STEPS.map((st, idx) => {
                        const done = idx <= currentStepIdx;
                        return (
                          <div key={st.key} className="flex flex-col items-center gap-1.5">
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold transition ${
                                done
                                  ? "bg-[#16a34a] text-white"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                              }`}
                            >
                              {done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                            </span>
                            <span
                              className={`text-[10px] font-bold ${
                                done
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-slate-400"
                              }`}
                            >
                              {st.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="py-6 text-center space-y-2">
                    <CalendarCheck className="w-8 h-8 text-emerald-600 mx-auto" />
                    <p className="text-sm font-bold text-slate-800 dark:text-white">
                      لا توجد حجوزات نشطة اليوم
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* TAB 2: MEDICATION & LIFESTYLE ADHERENCE SCORE */}
            {activeTab === "meds" && (
              <section className="rounded-3xl border border-slate-100 dark:border-slate-800 bg-[#fafdfb] dark:bg-slate-900/60 p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-black text-slate-900 dark:text-white">
                      مؤشر التزامك العلاجي اليوم
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      اضغط على الدواء لتسجيل تناول الجرعة
                    </p>
                  </div>
                  <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                    <svg className="absolute inset-0 w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                      <circle cx="28" cy="28" r="23" fill="none" className="stroke-emerald-100 dark:stroke-emerald-950" strokeWidth="4" />
                      <circle
                        cx="28"
                        cy="28"
                        r="23"
                        fill="none"
                        stroke="#16a34a"
                        strokeWidth="4"
                        strokeDasharray={`${Math.round((adherencePct / 100) * 145)} 145`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="font-mono text-xs font-black text-emerald-700 dark:text-emerald-400">
                      {adherencePct}%
                    </span>
                  </div>
                </div>

                {patientPrescriptions.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    لا توجد روشتات نشطة حالياً.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {patientPrescriptions.map((rx) => {
                      const taken = takenDoses.includes(rx.id);
                      return (
                        <button
                          key={rx.id}
                          type="button"
                          onClick={() => toggleDose(rx.id)}
                          className={`w-full p-3.5 rounded-2xl border text-right flex items-center justify-between gap-3 transition cursor-pointer ${
                            taken
                              ? "bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800"
                              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-emerald-300"
                          }`}
                        >
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-bold ${
                                taken
                                  ? "text-emerald-800 dark:text-emerald-200 line-through"
                                  : "text-slate-900 dark:text-white"
                              }`}
                              dir="ltr"
                            >
                              {rx.drugName}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {rx.dosage} • {rx.frequency} • {rx.duration}
                            </p>
                          </div>
                          <span
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${
                              taken
                                ? "bg-[#16a34a] text-white"
                                : "border-2 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            <Check className="w-4 h-4 stroke-[2.5]" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 3: LAB & RADIOLOGY RESULTS */}
            {activeTab === "results" && (
              <section className="space-y-3.5">
                <div className="rounded-3xl border border-slate-100 dark:border-slate-800 bg-[#fafdfb] dark:bg-slate-900/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <FlaskConical className="w-4 h-4 text-emerald-600" />
                      نتائج المعمل ({patientLabs.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer no-print"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      حفظ PDF
                    </button>
                  </div>
                  {patientLabs.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">لا توجد تحاليل مسجلة.</p>
                  ) : (
                    patientLabs.map((lab) => (
                      <div
                        key={lab.id}
                        className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                            {lab.orderNumber}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold">
                            {lab.status === "completed" ? "معتمدة" : "قيد التحليل"}
                          </span>
                        </div>
                        {lab.tests.map((t) => (
                          <div
                            key={t.testCode}
                            className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100 dark:border-slate-800"
                            dir="ltr"
                          >
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {t.testName}
                            </span>
                            <span
                              className={`font-mono font-bold ${
                                t.flag === "high" || t.flag === "critical"
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}
                            >
                              {t.value ? `${t.value} ${t.unit}` : "Pending"}
                            </span>
                          </div>
                        ))}
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-3xl border border-slate-100 dark:border-slate-800 bg-[#fafdfb] dark:bg-slate-900/60 p-4 space-y-2.5">
                  <h2 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <ScanLine className="w-4 h-4 text-emerald-600" />
                    تقارير الأشعة ({patientRads.length})
                  </h2>
                  {patientRads.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">لا توجد فحوصات أشعة مسجلة.</p>
                  ) : (
                    patientRads.map((rad) => (
                      <div
                        key={rad.id}
                        className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-1"
                      >
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {rad.studyName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed" dir="ltr">
                          {rad.reportImpression ?? "جاري إعداد التقرير الطبي..."}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {/* TAB 4: CLEAN 5-STAR RATING WITH CIRCULAR EMERALD SUBMIT BUTTON */}
            {activeTab === "rate" && (
              <section className="rounded-3xl border border-slate-100 dark:border-slate-800 bg-[#fafdfb] dark:bg-slate-900/60 p-5 text-center space-y-4">
                {feedbackSent ? (
                  <div className="py-5 space-y-2">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 flex items-center justify-center mx-auto">
                      <HeartPulse className="w-6 h-6" />
                    </div>
                    <h2 className="text-base font-black text-slate-900 dark:text-white">
                      شكراً لتقييمك!
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      تم إرسال تقييمك ({rating}/5 نجوم) بنجاح.
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <h2 className="text-sm font-black text-slate-900 dark:text-white">
                        كيف كانت تجربتك اليوم؟
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        رأيك يساعدنا على تقديم رعاية أفضل
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="p-1 transition hover:scale-110 cursor-pointer"
                        >
                          <Star
                            className={`w-7 h-7 ${
                              star <= rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-200 dark:text-slate-700"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {FEEDBACK_TAGS.map((tag) => {
                        const active = selectedTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleTag(tag)}
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                              active
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                    <div className="pt-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setFeedbackSent(true)}
                        className="px-8 py-2.5 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-extrabold shadow-md shadow-emerald-600/25 transition cursor-pointer"
                      >
                        إرسال التقييم
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}
          </main>
        )}

        {/* Clean Minimal Footer */}
        <footer className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1 font-semibold">
            <Heart className="w-3.5 h-3.5 text-emerald-500" />
            {state.settings.nameAr}
          </span>
          <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 dark:text-emerald-400">
            <Phone className="w-3 h-3" />
            {state.settings.hotline}
          </span>
        </footer>
      </div>

      {/* QR Code Bottom Sheet / Modal */}
      {showQrSheet && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowQrSheet(false)}
        >
          <div
            className="w-full max-w-xs rounded-[28px] bg-white dark:bg-slate-900 p-6 text-center space-y-4 shadow-2xl border border-slate-200/80 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-black text-slate-900 dark:text-white">
                كود QR لملفك الطبي
              </p>
              <button
                type="button"
                onClick={() => setShowQrSheet(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex justify-center">
              <DeterministicQrSvg value={portalPath} size={184} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {patient.fullName}
              </p>
              <p className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {patient.mrn}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ZeroAppPatientPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f4f6f8] dark:bg-[#090d16] text-sm font-bold text-emerald-700 dark:text-emerald-400">
          جاري تحميل بوابة المريض الذكية...
        </div>
      }
    >
      <ZeroAppPatientPortalContent />
    </Suspense>
  );
}
