"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Radio,
  ShieldAlert,
  Siren,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import {
  SEPSIS_SIX_BUNDLE,
  type AcvpuLevel,
  type News2Evaluation,
  type RadarPatientEntry,
} from "@/utils/news2SepsisEngine";

const ACVPU_OPTIONS: { value: AcvpuLevel; label: string; short: string }[] = [
  { value: "A", label: "واعٍ (Alert)", short: "A" },
  { value: "C", label: "ارتباك جديد (Confusion)", short: "C" },
  { value: "V", label: "يستجيب للصوت (Voice)", short: "V" },
  { value: "P", label: "يستجيب للألم (Pain)", short: "P" },
  { value: "U", label: "فاقد للوعي (Unresponsive)", short: "U" },
];

export function TriageNews2RadarCard({
  evaluation,
  onSupplementalO2,
  onToggleO2,
  acvpu,
  onChangeAcvpu,
  onEscalateEr,
}: {
  evaluation: News2Evaluation;
  onSupplementalO2: boolean;
  onToggleO2: () => void;
  acvpu: AcvpuLevel;
  onChangeAcvpu: (level: AcvpuLevel) => void;
  onEscalateEr?: () => void;
}) {
  const [checkedBundle, setCheckedBundle] = useState<string[]>([]);
  const [showBundle, setShowBundle] = useState(false);

  const toggleStep = (id: string) =>
    setCheckedBundle((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const theme = {
    low: {
      border: "border-emerald-200 dark:border-emerald-800/80",
      bg: "bg-gradient-to-l from-emerald-50/90 via-teal-50/50 to-white dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900",
      badge: "bg-emerald-600 text-white",
      ring: "bg-emerald-500",
    },
    low_medium: {
      border: "border-amber-300 dark:border-amber-700/80",
      bg: "bg-gradient-to-l from-amber-50/90 via-orange-50/40 to-white dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900",
      badge: "bg-amber-500 text-white",
      ring: "bg-amber-500",
    },
    medium: {
      border: "border-orange-400 dark:border-orange-700/80",
      bg: "bg-gradient-to-l from-orange-50/95 via-amber-50/50 to-white dark:from-orange-950/50 dark:via-slate-900 dark:to-slate-900",
      badge: "bg-orange-600 text-white animate-pulse",
      ring: "bg-orange-500",
    },
    high: {
      border: "border-rose-500 dark:border-rose-700",
      bg: "bg-gradient-to-l from-rose-50/95 via-rose-50/50 to-white dark:from-rose-950/60 dark:via-slate-900 dark:to-slate-900",
      badge: "bg-rose-600 text-white animate-pulse",
      ring: "bg-rose-600",
    },
  }[evaluation.riskLevel];

  return (
    <div
      className={`rounded-[22px] border-2 p-4 sm:p-5 shadow-[0_12px_30px_-12px_rgba(13,148,136,0.16)] transition-all space-y-4 ${theme.border} ${theme.bg}`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200/70 dark:border-slate-700">
            <span className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${theme.ring} ${evaluation.riskLevel !== "low" ? "animate-ping" : ""}`} />
            <span className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${theme.ring}`} />
            <Radio className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                رادار التدهور المبكر (NEWS2 + Sepsis qSOFA)
              </p>
              <span className={`text-xs font-black px-3 py-0.5 rounded-full tabular-nums ${theme.badge}`}>
                NEWS2: {evaluation.totalScore} / 20
              </span>
              <span
                className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full tabular-nums ${
                  evaluation.qSofaScore >= 2
                    ? "bg-rose-600 text-white animate-pulse"
                    : "bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                }`}
              >
                qSOFA: {evaluation.qSofaScore} / 3
              </span>
            </div>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-1">
              {evaluation.riskLabelAr} — <span className="font-medium">{evaluation.monitoringFrequencyAr}</span>
            </p>
          </div>
        </div>

        {(evaluation.riskLevel === "high" || evaluation.sepsisSuspected) && onEscalateEr && (
          <button
            type="button"
            onClick={onEscalateEr}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-l from-rose-600 to-red-600 hover:opacity-95 text-white text-xs font-extrabold shadow-md shadow-rose-600/35 transition cursor-pointer"
          >
            <Siren className="w-4 h-4 animate-bounce" />
            <span>إطلاق Code Red وتحويل للطوارئ</span>
          </button>
        )}
      </div>

      {/* Interactive NEWS2 Clinical Inputs: Supplemental O2 + ACVPU */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
        <div className="md:col-span-4 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            هل المريض على أكسجين تكميلي؟
          </span>
          <button
            type="button"
            onClick={onToggleO2}
            className={`px-3 py-1 rounded-full text-xs font-extrabold transition cursor-pointer ${
              onSupplementalO2
                ? "bg-rose-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
            }`}
          >
            {onSupplementalO2 ? "نعم (+2)" : "لا (0)"}
          </button>
        </div>

        <div className="md:col-span-8 flex flex-wrap items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 ml-1">
            درجة الوعي (ACVPU):
          </span>
          {ACVPU_OPTIONS.map((opt) => {
            const active = acvpu === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeAcvpu(opt.value)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? opt.value === "A"
                      ? "bg-teal-600 text-white shadow-xs"
                      : "bg-rose-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Parameter Breakdown Chips */}
      <div className="flex flex-wrap gap-1.5">
        {evaluation.breakdown.map((b) => (
          <span
            key={b.key}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              b.points >= 3
                ? "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-800"
                : b.points === 2
                  ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-800"
                  : b.points === 1
                    ? "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800"
                    : "bg-white/80 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700"
            }`}
          >
            <span>{b.labelAr}:</span>
            <span className="font-mono font-extrabold">{b.valueLabel}</span>
            {b.points > 0 && (
              <span className="px-1.5 rounded-full bg-black/10 dark:bg-white/15 font-mono text-[10px]">
                +{b.points}
              </span>
            )}
          </span>
        ))}
      </div>

      {/* Clinical Protocol Action & Sepsis-6 Alert */}
      <div className="p-3 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 space-y-2">
        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Stethoscope className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <span>التوصية الإكلينيكية (GAHAR): {evaluation.clinicalActionAr}</span>
        </p>

        {evaluation.sepsisSuspected && (
          <div className="pt-2 border-t border-rose-200/80 dark:border-rose-900/60 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                {evaluation.sepsisReasonAr}
              </p>
              <button
                type="button"
                onClick={() => setShowBundle((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/70 px-3 py-1 rounded-full cursor-pointer"
              >
                <span>بروتوكول Sepsis-6 ({checkedBundle.length}/6)</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showBundle ? "rotate-180" : ""}`} />
              </button>
            </div>

            {showBundle && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {SEPSIS_SIX_BUNDLE.map((step) => {
                  const done = checkedBundle.includes(step.id);
                  return (
                    <label
                      key={step.id}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] font-bold cursor-pointer transition ${
                        done
                          ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 line-through"
                          : "bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleStep(step.id)}
                        className="accent-teal-600 cursor-pointer"
                      />
                      <span>{step.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function HospitalDeteriorationRadarBanner({
  entries,
  onTriggerRrt,
  compact = false,
}: {
  entries: RadarPatientEntry[];
  onTriggerRrt: (entry: RadarPatientEntry) => void;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  const [triggeredIds, setTriggeredIds] = useState<string[]>([]);

  const highRiskCount = entries.filter(
    (e) => e.evaluation.riskLevel === "high" || e.evaluation.sepsisSuspected
  ).length;
  const mediumRiskCount = entries.filter(
    (e) => e.evaluation.riskLevel === "medium" || e.evaluation.riskLevel === "low_medium"
  ).length;

  const handleRrtClick = (entry: RadarPatientEntry) => {
    setTriggeredIds((prev) => (prev.includes(entry.id) ? prev : [...prev, entry.id]));
    onTriggerRrt(entry);
  };

  return (
    <div
      className={`rounded-[24px] border-2 p-4 sm:p-5 shadow-[0_14px_36px_-12px_rgba(13,148,136,0.16)] transition-all ${
        highRiskCount > 0
          ? "border-rose-400/90 dark:border-rose-800 bg-gradient-to-l from-rose-50/90 via-white to-teal-50/40 dark:from-rose-950/40 dark:via-[#0f172a] dark:to-[#0f172a]"
          : "border-teal-200/90 dark:border-teal-900/70 bg-gradient-to-l from-teal-50/80 via-white to-emerald-50/40 dark:from-teal-950/30 dark:via-[#0f172a] dark:to-[#0f172a]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0 ${
              highRiskCount > 0
                ? "bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-500/35"
                : "bg-gradient-to-br from-[#14b8a6] to-[#0f766e] shadow-teal-500/30"
            }`}
          >
            <Radio className={`w-5 h-5 ${highRiskCount > 0 ? "animate-pulse" : ""}`} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                رادار التدهور المبكر للمرضى (Live NEWS2 & Sepsis Radar)
              </h2>
              {highRiskCount > 0 ? (
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-600 text-white animate-pulse">
                  {highRiskCount} حالة حرجة تتطلب استجابة فورية
                </span>
              ) : (
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
                  جميع الحالات مستقرة
                </span>
              )}
              {mediumRiskCount > 0 && (
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                  {mediumRiskCount} تحت المراقبة
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              مراقبة لحظية تلقائية لجميع مرضى الداخلي والعناية المركزة وفق معيار NEWS2 العالمي وبروتوكول Sepsis-6
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-400 transition cursor-pointer"
        >
          <span>{expanded ? "إخفاء التفاصيل" : `عرض الرادار (${entries.length})`}</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      </div>

      {expanded && (
        <div className={`mt-4 grid grid-cols-1 ${compact ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3"} gap-3`}>
          {entries.map((entry) => {
            const ev = entry.evaluation;
            const isHigh = ev.riskLevel === "high" || ev.sepsisSuspected;
            const isMed = ev.riskLevel === "medium" || ev.riskLevel === "low_medium";
            const isTriggered = triggeredIds.includes(entry.id);

            return (
              <div
                key={entry.id}
                className={`p-3.5 rounded-2xl border bg-white/95 dark:bg-slate-900/90 flex flex-col justify-between gap-3 transition ${
                  isHigh
                    ? "border-rose-300 dark:border-rose-800 shadow-sm shadow-rose-500/10"
                    : isMed
                      ? "border-amber-300 dark:border-amber-800"
                      : "border-slate-200/80 dark:border-slate-800"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={entry.href}
                        className="text-sm font-extrabold text-slate-900 dark:text-white hover:text-teal-700 dark:hover:text-teal-400 truncate block"
                      >
                        {entry.patientName}
                      </Link>
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                        {entry.locationLabel} • {entry.mrn}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`text-xs font-black px-2.5 py-0.5 rounded-full tabular-nums ${
                          isHigh
                            ? "bg-rose-600 text-white"
                            : isMed
                              ? "bg-amber-500 text-white"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                        }`}
                      >
                        NEWS2: {ev.totalScore}
                      </span>
                    </div>
                  </div>

                  {/* Abnormal Vitals Chips */}
                  <div className="flex flex-wrap gap-1">
                    {ev.breakdown
                      .filter((b) => b.points > 0)
                      .slice(0, 4)
                      .map((b) => (
                        <span
                          key={b.key}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            b.points >= 3
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                          }`}
                        >
                          {b.labelAr}: {b.valueLabel}
                        </span>
                      ))}
                    {ev.breakdown.every((b) => b.points === 0) && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        علامات حيوية طبيعية
                      </span>
                    )}
                    {ev.sepsisSuspected && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        اشتباه Sepsis (qSOFA {ev.qSofaScore})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                    {ev.monitoringFrequencyAr}
                  </span>

                  {isHigh ? (
                    <button
                      type="button"
                      onClick={() => handleRrtClick(entry)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold transition shrink-0 cursor-pointer ${
                        isTriggered
                          ? "bg-emerald-600 text-white"
                          : "bg-gradient-to-l from-rose-600 to-red-600 hover:opacity-95 text-white shadow-sm shadow-rose-600/30"
                      }`}
                    >
                      {isTriggered ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>تم استدعاء RRT</span>
                        </>
                      ) : (
                        <>
                          <Siren className="w-3.5 h-3.5" />
                          <span>نداء استجابة RRT</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <Link
                      href={entry.href}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline shrink-0"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>متابعة الملف</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
