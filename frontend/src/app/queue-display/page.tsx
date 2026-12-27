"use client";

import React, { startTransition, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Building2,
  Clock,
  Maximize2,
  Minimize2,
  Moon,
  Sparkles,
  Stethoscope,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useTheme } from "@/store/ThemeContext";
import { HospitalLogo } from "@/components/brand/HospitalLogo";

function playHospitalChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [
      { freq: 659.25, start: 0, dur: 0.28 }, // E5
      { freq: 523.25, start: 0.26, dur: 0.48 }, // C5
    ];
    notes.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    });
  } catch {
    // Audio blocked by browser policy
  }
}

export default function FullScreenQueueDisplayPage() {
  const { state, updateAppointmentStatus, notify } = useHis();
  const { isDark, toggleTheme } = useTheme();

  const [clockText, setClockText] = useState("--:--");
  const [dateText, setDateText] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastCalledId, setLastCalledId] = useState<string | null>(null);
  const [pulseHighlight, setPulseHighlight] = useState(false);
  const pulseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      startTransition(() => {
        setClockText(
          now.toLocaleTimeString("ar-EG", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
        setDateText(
          now.toLocaleDateString("ar-EG", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })
        );
      });
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    return () => {
      if (pulseTimeoutRef.current) clearTimeout(pulseTimeoutRef.current);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      notify("info", "اضغط F11 لتبديل ملء الشاشة من المتصفح");
    }
  }, [notify]);

  const clinicDepts = state.departments.filter((d) => d.type === "clinic");
  const scopedAppointments = state.appointments.filter((a) =>
    deptFilter === "all" ? true : a.departmentId === deptFilter
  );

  const inConsultation = scopedAppointments.filter((a) => a.status === "in_consultation");
  const waitingReady = scopedAppointments.filter(
    (a) => a.status === "triaged" || a.status === "arrived"
  );

  // Determine the Hero Spotlight ticket (most recently called or first active in consultation)
  const heroApt =
    inConsultation.find((a) => a.id === lastCalledId) ?? inConsultation[0] ?? null;
  const otherActive = heroApt
    ? inConsultation.filter((a) => a.id !== heroApt.id)
    : [];

  const callNextPatient = () => {
    const next = waitingReady[0];
    if (!next) {
      notify("info", "لا يوجد مرضى في قائمة الانتظار حالياً");
      return;
    }
    updateAppointmentStatus(next.id, "in_consultation");
    setLastCalledId(next.id);
    setPulseHighlight(true);
    if (soundEnabled) playHospitalChime();

    if (pulseTimeoutRef.current) clearTimeout(pulseTimeoutRef.current);
    pulseTimeoutRef.current = setTimeout(() => setPulseHighlight(false), 3500);

    const pat = state.patients.find((p) => p.id === next.patientId);
    const dept = state.departments.find((d) => d.id === next.departmentId);
    notify(
      "success",
      `نداء الدور رقم ${next.queueNumber}`,
      `${pat?.fullName ?? ""} — التوجه إلى ${dept?.nameAr ?? ""}`
    );
  };

  const heroDept = heroApt
    ? state.departments.find((d) => d.id === heroApt.departmentId)
    : null;
  const heroDoc = heroApt
    ? state.staff.find((s) => s.id === heroApt.doctorId)
    : null;
  const heroPatient = heroApt
    ? state.patients.find((p) => p.id === heroApt.patientId)
    : null;

  return (
    <div className="min-h-screen lg:h-screen w-full flex flex-col bg-[#f1f5f9] dark:bg-[#070d19] text-slate-900 dark:text-slate-100 transition-colors duration-200 overflow-x-hidden lg:overflow-hidden select-none">
      {/* Top Modern TV Header Bar */}
      <header className="shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200/90 dark:border-slate-800 px-5 sm:px-8 py-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Left: Hospital Branding */}
          <div className="flex items-center gap-3.5">
            <HospitalLogo variant="mark" className="w-12 h-12 sm:w-14 sm:h-14 p-1.5 shadow-sm" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {state.settings.nameAr}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  بث مباشر للنداء
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {dateText || "نظام تنظيم الأدوار والعيادات الخارجية"} •{" "}
                <span className="text-teal-700 dark:text-teal-400 font-bold">
                  {deptFilter === "all"
                    ? "جميع العيادات التخصصية"
                    : clinicDepts.find((d) => d.id === deptFilter)?.nameAr}
                </span>
              </p>
            </div>
          </div>

          {/* Right: Live Clock + Sleek TV Controls */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* Digital Clock Pill */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span className="font-mono text-base sm:text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
                {clockText}
              </span>
            </div>

            {/* Clinic Filter */}
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 focus:border-teal-500 focus:outline-none cursor-pointer"
            >
              <option value="all">كل العيادات</option>
              {clinicDepts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nameAr}
                </option>
              ))}
            </select>

            {/* Call Next Button */}
            <button
              type="button"
              onClick={callNextPatient}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-[0.98] px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-sm shadow-teal-600/25 transition cursor-pointer"
            >
              <BellRing className="w-4 h-4" />
              <span>استدعاء الدور التالي</span>
            </button>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              title={soundEnabled ? "كتم جرس النداء" : "تفعيل جرس النداء"}
              className={`p-2.5 rounded-xl border transition cursor-pointer ${
                soundEnabled
                  ? "bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400"
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "المود الفاتح" : "المود الليلي"}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Fullscreen API Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة الكامل (TV Fullscreen)"}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span className="hidden xl:inline">تصغير</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span className="hidden xl:inline">ملء الشاشة</span>
                </>
              )}
            </button>

            {/* Return to HIS Dashboard */}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 hover:border-teal-300 transition"
            >
              <ArrowRight className="w-4 h-4" />
              <span className="hidden sm:inline">العودة للنظام</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Split Display Stage */}
      <main className="flex-1 min-h-0 p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-y-auto lg:overflow-hidden">
        {/* RIGHT (PRIMARY): Now Serving Spotlight + Active Rooms */}
        <section className="lg:col-span-8 flex flex-col gap-5 min-h-0">
          {/* Hero Spotlight Card */}
          <div
            className={`relative rounded-3xl overflow-hidden border transition-all duration-500 ${
              pulseHighlight
                ? "ring-4 ring-teal-400/50 scale-[1.008] border-teal-400 shadow-2xl shadow-teal-500/20"
                : "border-teal-200/80 dark:border-teal-800/70 shadow-lg shadow-slate-900/5 dark:shadow-none"
            } bg-gradient-to-bl from-teal-600 via-teal-700 to-emerald-800 text-white p-6 sm:p-8 flex-1 flex flex-col justify-between min-h-[280px]`}
          >
            {/* Subtle decorative geometric rings */}
            <div className="pointer-events-none absolute -left-20 -top-20 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -right-16 -bottom-24 w-80 h-80 rounded-full bg-emerald-300/15 blur-3xl" />

            <div className="relative flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur border border-white/20 text-xs sm:text-sm font-extrabold">
                <Volume2 className="w-4 h-4 text-emerald-200 animate-pulse" />
                <span>النداء الحالي — NOW SERVING</span>
              </div>
              {heroDept && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/15 border border-white/15 text-xs sm:text-sm font-bold">
                  <Building2 className="w-4 h-4 text-teal-200" />
                  <span>
                    {heroDept.floor} • غرفة {heroDept.roomRange}
                  </span>
                </div>
              )}
            </div>

            {heroApt && heroDept ? (
              <div className="relative my-auto py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-6">
                {/* Giant Queue Number */}
                <div className="md:col-span-5 flex flex-col items-center justify-center rounded-3xl bg-white/12 backdrop-blur-md border border-white/20 py-7 px-4 shadow-inner">
                  <span className="text-xs font-bold text-teal-100 tracking-widest uppercase">
                    رقم التذكرة • TICKET NO.
                  </span>
                  <span className="text-6xl sm:text-8xl font-black font-mono tracking-tight leading-none mt-2 tabular-nums drop-shadow-sm">
                    {heroApt.queueNumber}
                  </span>
                </div>

                {/* Clinic & Doctor Details */}
                <div className="md:col-span-7 space-y-3 text-center md:text-right">
                  <p className="text-xs font-bold text-emerald-200">يرجى التوجه فوراً إلى</p>
                  <h2 className="text-3xl sm:text-4xl font-black leading-tight">
                    {heroDept.nameAr}
                  </h2>
                  <p className="text-base sm:text-xl font-bold text-teal-50 flex items-center justify-center md:justify-start gap-2">
                    <Stethoscope className="w-5 h-5 text-emerald-200 shrink-0" />
                    <span>{heroDoc?.name}</span>
                  </p>
                  {heroPatient && (
                    <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-2">
                      <span className="px-3.5 py-1.5 rounded-xl bg-white/15 border border-white/20 text-sm font-bold">
                        المريض: {heroPatient.fullName.split(" ").slice(0, 2).join(" ")}
                      </span>
                      <span className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-teal-100">
                        {heroApt.visitType}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="relative my-auto py-12 text-center space-y-2">
                <Sparkles className="w-10 h-10 text-teal-200 mx-auto opacity-80" />
                <p className="text-xl font-extrabold">في انتظار استدعاء الدور التالي</p>
                <p className="text-sm text-teal-100">
                  اضغط على &quot;استدعاء الدور التالي&quot; من الشريط العلوي لبدء النداء
                </p>
              </div>
            )}

            <div className="relative pt-3 border-t border-white/15 flex items-center justify-between text-xs text-teal-100/90">
              <span>يرجى إبراز تذكرة الدور عند الدخول للعيادة</span>
              <span className="font-mono font-bold">
                {heroDept ? `${heroDept.nameEn} • ${heroDept.code}` : "READY"}
              </span>
            </div>
          </div>

          {/* Other Currently Active Clinics Row */}
          <div className="shrink-0 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                عيادات نشطة أخرى حالياً ({otherActive.length})
              </h3>
              <span className="text-xs font-semibold text-slate-400">تحديث تلقائي</span>
            </div>

            {otherActive.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-5 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>جميع العيادات الأخرى جاهزة لاستقبال الأدوار القادمة من قائمة الانتظار.</span>
                <span className="font-mono text-teal-700 dark:text-teal-400 font-bold">
                  {clinicDepts.length} عيادة متاحة
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {otherActive.slice(0, 3).map((apt) => {
                  const dept = state.departments.find((d) => d.id === apt.departmentId);
                  const doc = state.staff.find((s) => s.id === apt.doctorId);
                  return (
                    <div
                      key={apt.id}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {dept?.nameAr}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {doc?.name}
                        </p>
                        <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 mt-1">
                          {dept?.floor} • غرفة {dept?.roomRange}
                        </p>
                      </div>
                      <div className="px-4 py-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 text-center shrink-0">
                        <span className="block text-[9px] font-bold text-teal-600 dark:text-teal-400">
                          الدور
                        </span>
                        <span className="font-mono text-2xl font-black text-teal-800 dark:text-teal-300 tabular-nums">
                          {apt.queueNumber}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* LEFT (SIDE BOARD): Upcoming Waiting Queue */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col min-h-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/40 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  قائمة الانتظار القادمة
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  مرتّبة حسب الأولوية والفرز الطبي
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 font-mono text-sm font-black text-teal-700 dark:text-teal-300 tabular-nums">
              {waitingReady.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {waitingReady.length === 0 ? (
              <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center text-slate-400 p-6">
                <Clock className="w-10 h-10 mb-2 opacity-40" />
                <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                  لا توجد أدوار في الانتظار حالياً
                </p>
                <p className="text-xs mt-1">سيظهر أي حجز جديد من الاستقبال هنا تلقائياً.</p>
              </div>
            ) : (
              waitingReady.map((apt, idx) => {
                const dept = state.departments.find((d) => d.id === apt.departmentId);
                const doc = state.staff.find((s) => s.id === apt.doctorId);
                const isNext = idx === 0;
                const estMinutes = (idx + 1) * 7;

                return (
                  <div
                    key={apt.id}
                    className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                      isNext
                        ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 shadow-xs"
                        : "bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-18 py-2 rounded-xl text-center font-mono text-xl font-black tabular-nums shrink-0 ${
                          isNext
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                        }`}
                      >
                        {apt.queueNumber}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {dept?.nameAr}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {doc?.name}
                        </p>
                      </div>
                    </div>

                    <div className="text-left shrink-0">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                          isNext
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                        }`}
                      >
                        {isNext ? "الدور التالي" : `#${idx + 1}`}
                      </span>
                      <p className="text-[11px] text-slate-400 font-semibold mt-1">
                        ~{estMinutes} دقيقة
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </main>

      {/* Bottom Sleek Hospital Info & Stats Footer */}
      <footer className="shrink-0 bg-white dark:bg-slate-900 border-t border-slate-200/90 dark:border-slate-800 px-5 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300 font-semibold">
          <span className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400 font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            {state.settings.taglineAr}
          </span>
          <span className="hidden md:inline text-slate-300 dark:text-slate-700">|</span>
          <span className="hidden md:inline text-slate-500 dark:text-slate-400">
            نتمنى لكم الشفاء العاجل — للاستفسار يرجى التوجه لمكتب الاستقبال
          </span>
        </div>

        <div className="flex items-center gap-3 font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300">
            داخل العيادات: {inConsultation.length}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
            في الانتظار: {waitingReady.length}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono">
            Hotline: {state.settings.hotline}
          </span>
        </div>
      </footer>
    </div>
  );
}
