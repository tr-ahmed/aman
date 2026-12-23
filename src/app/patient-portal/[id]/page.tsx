"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FlaskConical,
  HeartPulse,
  Moon,
  Phone,
  Pill,
  Printer,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useTheme } from "@/store/ThemeContext";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { DeterministicQrSvg } from "@/components/patients/PatientPortalQrModal";

const QUEUE_STEPS = [
  { key: "booked", label: "تم الحجز" },
  { key: "arrived", label: "وصل الاستقبال" },
  { key: "triaged", label: "تم الفرز" },
  { key: "in_consultation", label: "داخل العيادة" },
  { key: "completed", label: "تم الكشف" },
];

const FEEDBACK_TAGS = [
  "الطبيب ممتاز ومتعاون",
  "سرعة الاستقبال والحجز",
  "وضوح نتائج التحاليل",
  "نظافة وتنظيم المستشفى",
];

function ZeroAppPatientPortalContent() {
  const params = useParams();
  const rawId = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";
  const { state } = useHis();
  const { isDark, toggleTheme } = useTheme();

  const patient =
    state.patients.find((p) => p.id === rawId || p.mrn.toLowerCase() === rawId.toLowerCase()) ??
    state.patients[0];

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

  return (
    <div className="min-h-screen bg-[#edf5f4] dark:bg-[#08101c] pb-12 transition-colors">
      {/* Top Floating Bar */}
      <div className="sticky top-0 z-30 bg-white/85 dark:bg-[#0f172a]/90 backdrop-blur-md border-b border-teal-100/80 dark:border-slate-800 px-4 py-3 no-print">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HospitalLogo variant="mark" className="w-8 h-8" />
            <div>
              <p className="text-xs font-black text-slate-900 dark:text-white leading-tight">
                {state.settings.nameAr}
              </p>
              <p className="text-[10px] font-bold text-teal-600 dark:text-teal-400">
                بوابة المريض الذكية (Zero-App)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full bg-teal-50/80 dark:bg-slate-800 text-teal-700 dark:text-amber-300 cursor-pointer"
              aria-label="تبديل المظهر"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-teal-50 dark:bg-slate-800 text-teal-700 dark:text-teal-300 text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
            <Link
              href="/patients"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>النظام</span>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-xl mx-auto px-4 pt-5 space-y-5">
        {/* Hero Digital Health Card with Signature Cloud Wave */}
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0f766e] via-[#0d9488] to-[#14b8a6] p-5 pb-10 text-white shadow-[0_20px_50px_-15px_rgba(13,148,136,0.45)]">
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-extrabold">
                <Sparkles className="w-3 h-3" />
                بطاقتك الصحية الرقمية
              </span>
              <h1 className="text-xl font-black tracking-tight">{patient.fullName}</h1>
              <p className="text-xs font-mono text-teal-100 font-bold">
                {patient.mrn} • فصيلة الدم: {patient.bloodGroup}
              </p>
              {insurance && (
                <p className="text-[11px] text-teal-50 inline-flex items-center gap-1 pt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {insurance.name} ({patient.insuranceCoveragePercent}%)
                </p>
              )}
            </div>

            <div className="shrink-0">
              <DeterministicQrSvg value={portalPath} size={96} />
            </div>
          </div>

          {patient.allergies.length > 0 && (
            <div className="relative z-10 mt-3 px-3 py-1.5 rounded-full bg-rose-600/90 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-sm">
              <AlertTriangle className="w-3.5 h-3.5" />
              حساسية مسجلة: {patient.allergies.join(" • ")}
            </div>
          )}

          {/* Soft cloud wave bottom edge */}
          <svg
            viewBox="0 0 600 54"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute bottom-0 left-0 w-full h-7 pointer-events-none"
          >
            <path
              d="M0 32 C65 10, 125 14, 185 32 C245 10, 315 8, 375 28 C435 10, 510 14, 600 30 L600 54 L0 54 Z"
              fill={isDark ? "#08101c" : "#edf5f4"}
            />
          </svg>
        </section>

        {/* Pill Navigation Tabs */}
        <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-full bg-white/95 dark:bg-[#0f172a] ring-1 ring-teal-100 dark:ring-slate-800 shadow-[0_8px_24px_-8px_rgba(13,148,136,0.16)] no-print">
          {[
            { id: "queue", label: "دوري", icon: CalendarCheck },
            { id: "meds", label: `أدويتي (${patientPrescriptions.length})`, icon: Pill },
            { id: "results", label: `النتائج (${patientLabs.length + patientRads.length})`, icon: FlaskConical },
            { id: "rate", label: "تقييم", icon: Star },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`flex items-center justify-center gap-1 py-2 px-2 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
                  active
                    ? "bg-gradient-to-l from-[#14b8a6] to-[#0f766e] text-white shadow-sm shadow-teal-600/30"
                    : "text-slate-600 dark:text-slate-300 hover:bg-teal-50/70 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: LIVE QUEUE TRACKER */}
        {activeTab === "queue" && (
          <section className="rounded-[24px] bg-white dark:bg-[#0f172a] ring-1 ring-teal-100/90 dark:ring-slate-800 p-5 shadow-[0_12px_32px_-12px_rgba(13,148,136,0.14)] space-y-5">
            {activeApt ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      رقم دورك المباشر اليوم
                    </p>
                    <p className="text-4xl font-black font-mono text-[#0d9488] dark:text-teal-400 mt-0.5">
                      {activeApt.queueNumber}
                    </p>
                  </div>
                  <div className="text-left">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-extrabold">
                      <Clock className="w-3.5 h-3.5" />
                      {activeApt.status === "completed"
                        ? "اكتمل الكشف"
                        : activeApt.status === "in_consultation"
                          ? "دورك الآن داخل العيادة"
                          : "الانتظار المتوقع ~12 دقيقة"}
                    </span>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1.5">
                      {activeDept?.nameAr}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {activeDoc?.name} • {activeApt.timeSlot}
                    </p>
                  </div>
                </div>

                {/* Live Journey Stepper */}
                <div className="pt-2">
                  <div className="grid grid-cols-5 gap-1 text-center">
                    {QUEUE_STEPS.map((st, idx) => {
                      const done = idx <= currentStepIdx;
                      return (
                        <div key={st.key} className="flex flex-col items-center gap-1.5">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition ${
                              done
                                ? "bg-gradient-to-br from-[#14b8a6] to-[#0f766e] text-white shadow-sm"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                            }`}
                          >
                            {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                          </div>
                          <span
                            className={`text-[10px] font-bold leading-tight ${
                              done
                                ? "text-teal-700 dark:text-teal-300"
                                : "text-slate-400 dark:text-slate-500"
                            }`}
                          >
                            {st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-8 text-center space-y-2">
                <CalendarCheck className="w-10 h-10 text-teal-500 mx-auto" />
                <p className="text-sm font-extrabold text-slate-800 dark:text-white">
                  لا توجد حجوزات نشطة اليوم
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  للحجز السريع تواصل مع الخط الساخن {state.settings.hotline}
                </p>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: SMART MEDICATION SCHEDULE & DOSE REMINDER */}
        {activeTab === "meds" && (
          <section className="rounded-[24px] bg-white dark:bg-[#0f172a] ring-1 ring-teal-100/90 dark:ring-slate-800 p-5 shadow-[0_12px_32px_-12px_rgba(13,148,136,0.14)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <BellRing className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  منبّه وجدول جرعات أدويتك اليومية
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  اضغط على الجرعة عند تناولها لمتابعة التزامك العلاجي
                </p>
              </div>
              <span className="text-xs font-extrabold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-full tabular-nums">
                {takenDoses.length} / {patientPrescriptions.length}
              </span>
            </div>

            {patientPrescriptions.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                لا توجد روشتات مسجلة حالياً في ملفك.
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
                          ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800"
                          : "bg-slate-50/80 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-teal-400"
                      }`}
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-black ${
                            taken
                              ? "text-emerald-800 dark:text-emerald-200 line-through"
                              : "text-slate-900 dark:text-white"
                          }`}
                          dir="ltr"
                        >
                          {rx.drugName}
                        </p>
                        <p className="text-xs text-teal-700 dark:text-teal-400 font-bold mt-0.5">
                          {rx.dosage} • {rx.frequency} • {rx.duration}
                        </p>
                        {rx.instructions && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {rx.instructions}
                          </p>
                        )}
                      </div>
                      <span
                        className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 ${
                          taken
                            ? "bg-emerald-600 text-white"
                            : "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                        }`}
                      >
                        {taken ? "تم التناول ✓" : "تأكيد الجرعة"}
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
          <section className="space-y-4">
            <div className="rounded-[24px] bg-white dark:bg-[#0f172a] ring-1 ring-teal-100/90 dark:ring-slate-800 p-5 shadow-[0_12px_32px_-12px_rgba(13,148,136,0.14)] space-y-3">
              <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <FlaskConical className="w-4 h-4 text-sky-600" />
                نتائج التحاليل الطبية ({patientLabs.length})
              </h2>
              {patientLabs.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">لا توجد تحاليل مسجلة حتى الآن.</p>
              ) : (
                patientLabs.map((lab) => (
                  <div
                    key={lab.id}
                    className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-extrabold text-teal-700 dark:text-teal-400">
                        {lab.orderNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          lab.status === "completed"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                        }`}
                      >
                        {lab.status === "completed" ? "نتيجة معتمدة" : "قيد التحليل"}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {lab.tests.map((t) => (
                        <div
                          key={t.testCode}
                          className="flex items-center justify-between text-xs py-1 border-t border-slate-200/60 dark:border-slate-700/70"
                          dir="ltr"
                        >
                          <span className="font-bold text-slate-700 dark:text-slate-200">
                            {t.testName}
                          </span>
                          <span
                            className={`font-mono font-extrabold ${
                              t.flag === "high" || t.flag === "critical"
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-emerald-700 dark:text-emerald-400"
                            }`}
                          >
                            {t.value ? `${t.value} ${t.unit}` : "Pending"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-[24px] bg-white dark:bg-[#0f172a] ring-1 ring-teal-100/90 dark:ring-slate-800 p-5 shadow-[0_12px_32px_-12px_rgba(13,148,136,0.14)] space-y-3">
              <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <ScanLine className="w-4 h-4 text-indigo-600" />
                تقارير الأشعة التشخيصية ({patientRads.length})
              </h2>
              {patientRads.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">لا توجد فحوصات أشعة مسجلة.</p>
              ) : (
                patientRads.map((rad) => (
                  <div
                    key={rad.id}
                    className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {rad.studyName}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                        {rad.modality}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed" dir="ltr">
                      {rad.reportImpression ?? "جاري إعداد التقرير من استشاري الأشعة..."}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* TAB 4: INSTANT POST-VISIT RATING */}
        {activeTab === "rate" && (
          <section className="rounded-[24px] bg-white dark:bg-[#0f172a] ring-1 ring-teal-100/90 dark:ring-slate-800 p-5 shadow-[0_12px_32px_-12px_rgba(13,148,136,0.14)] text-center space-y-4">
            {feedbackSent ? (
              <div className="py-6 space-y-2">
                <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <HeartPulse className="w-7 h-7" />
                </div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  شكراً لتقييمك يا {patient.fullName.split(" ")[0]}!
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  تم إرسال تقييمك ({rating}/5 نجوم) لإدارة جودة {state.settings.nameAr} فوراً.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    كيف كانت تجربتك اليوم في {state.settings.nameAr}؟
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    رأيك يساعدنا على تقديم رعاية طبية أفضل دائماً
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 py-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 transition hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300 dark:text-slate-700"
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap justify-center gap-2">
                  {FEEDBACK_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                          active
                            ? "bg-teal-600 text-white border-teal-600"
                            : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setFeedbackSent(true)}
                  className="w-full py-3 rounded-full bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0f766e] text-white font-extrabold text-sm shadow-md shadow-teal-600/30 hover:opacity-95 transition cursor-pointer"
                >
                  إرسال التقييم
                </button>
              </>
            )}
          </section>
        )}

        {/* Hotline Footer */}
        <footer className="text-center text-xs text-slate-500 dark:text-slate-400 pt-2 flex items-center justify-center gap-2">
          <Phone className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>الخط الساخن للطوارئ والاستفسارات:</span>
          <span className="font-mono font-extrabold text-teal-700 dark:text-teal-400">
            {state.settings.hotline}
          </span>
        </footer>
      </main>
    </div>
  );
}

export default function ZeroAppPatientPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#edf5f4] dark:bg-[#08101c] text-sm font-bold text-teal-700 dark:text-teal-400">
          جاري تحميل بوابة المريض الذكية...
        </div>
      }
    >
      <ZeroAppPatientPortalContent />
    </Suspense>
  );
}
