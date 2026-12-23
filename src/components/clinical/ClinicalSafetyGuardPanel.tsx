"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Baby,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Info,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { Patient, PharmacyDrug } from "@/types/his";
import {
  calculateWeightBasedDose,
  type SafetyAlert,
  type SafetyEvaluationResult,
} from "@/utils/clinicalSafetyEngine";

const CATEGORY_LABELS: Record<SafetyAlert["category"], string> = {
  allergy: "حساسية دوائية",
  ddi: "تفاعل دوائي (DDI)",
  condition: "مرض مزمن / تشخيص",
  pregnancy: "حمل ورضاعة",
  duplicate: "تكرار دوائي",
  dosing: "جرعة وعمر المريض",
};

export function ClinicalSafetyGuardPanel({
  patient,
  candidateDrug,
  evaluation,
  defaultWeightKg,
  isPregnantOrLactating,
  onTogglePregnant,
  onSwapDrug,
  onApplyCalculatedDose,
  overrideAcknowledged,
  onToggleOverride,
}: {
  patient: Patient;
  candidateDrug?: PharmacyDrug;
  evaluation: SafetyEvaluationResult;
  defaultWeightKg?: number;
  isPregnantOrLactating: boolean;
  onTogglePregnant: () => void;
  onSwapDrug?: (drugId: string) => void;
  onApplyCalculatedDose?: (dosage: string, frequency: string, instructions: string) => void;
  overrideAcknowledged?: boolean;
  onToggleOverride?: () => void;
}) {
  const isPediatric = patient.age < 15;
  const showPregnancyToggle = patient.gender === "female" && patient.age >= 14 && patient.age <= 52;

  const [calcOpen, setCalcOpen] = useState(isPediatric);
  const [weightInput, setWeightInput] = useState<string>(
    String(defaultWeightKg ?? (isPediatric ? Math.max(10, patient.age * 3 + 4) : 75))
  );

  const parsedWeight = Number(weightInput) || 0;
  const doseCalc = useMemo(
    () => calculateWeightBasedDose(candidateDrug, parsedWeight, patient.age),
    [candidateDrug, parsedWeight, patient.age]
  );

  const statusConfig = {
    safe: {
      border: "border-emerald-200/90 dark:border-emerald-800/70",
      bg: "bg-gradient-to-l from-emerald-50/90 via-teal-50/60 to-white dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900",
      badge: "bg-emerald-600 text-white",
      iconBg: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/30",
      label: "الروشتة آمنة إكلينيكياً",
      Icon: ShieldCheck,
    },
    caution: {
      border: "border-amber-300/90 dark:border-amber-700/80",
      bg: "bg-gradient-to-l from-amber-50/90 via-orange-50/40 to-white dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900",
      badge: "bg-amber-500 text-white",
      iconBg: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-amber-500/30",
      label: `تتطلب انتباه الطبيب (${evaluation.moderateCount} تحذير متوسط)`,
      Icon: AlertTriangle,
    },
    critical: {
      border: "border-rose-400/90 dark:border-rose-700/90",
      bg: "bg-gradient-to-l from-rose-50/95 via-rose-50/40 to-white dark:from-rose-950/50 dark:via-slate-900 dark:to-slate-900",
      badge: "bg-rose-600 text-white animate-pulse",
      iconBg: "bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-rose-500/35",
      label: `تنبيه سلامة دوائية حرج (${evaluation.criticalCount} خطر حرج)`,
      Icon: ShieldAlert,
    },
  }[evaluation.status];

  const StatusIcon = statusConfig.Icon;

  return (
    <div
      className={`rounded-[22px] border-2 ${statusConfig.border} ${statusConfig.bg} p-4 sm:p-5 shadow-[0_12px_32px_-12px_rgba(13,148,136,0.16)] transition-all space-y-4`}
    >
      {/* Top Guard Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-md shrink-0 ${statusConfig.iconBg}`}
          >
            <StatusIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                المساعد الذكي للسلامة الدوائية (CDSS Guard)
              </h3>
              <span
                className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full tabular-nums ${statusConfig.badge}`}
              >
                مؤشر الأمان: {evaluation.score}%
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
              {statusConfig.label} • فحص لحظي للحساسية، التفاعلات الدوائية، الأمراض المزمنة، والجرعات
            </p>
          </div>
        </div>

        {/* Context Action Pills: Pregnancy Toggle + Dose Calculator Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {showPregnancyToggle && (
            <button
              type="button"
              onClick={onTogglePregnant}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                isPregnantOrLactating
                  ? "bg-pink-600 text-white border-pink-600 shadow-sm shadow-pink-600/30"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-pink-400"
              }`}
            >
              <Baby className="w-3.5 h-3.5" />
              <span>{isPregnantOrLactating ? "وضع الحمل/الرضاعة مُفعّل" : "حامل / مرضعة؟"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCalcOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
              calcOpen
                ? "bg-teal-600 text-white border-teal-600 shadow-sm shadow-teal-600/30"
                : "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800 hover:bg-teal-50 dark:hover:bg-teal-950/60"
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>حاسبة الجرعات بالوزن ({isPediatric ? "أطفال" : "mg/kg"})</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${calcOpen ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Patient Clinical Risk Strip */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200">
          العمر: {patient.age} سنة {isPediatric ? "(طفل — فحص جرعات تلقائي)" : ""}
        </span>
        {patient.allergies.length > 0 ? (
          <span className="px-2.5 py-1 rounded-full bg-rose-100/90 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 font-bold text-rose-700 dark:text-rose-300">
            حساسية: {patient.allergies.join(" • ")}
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/60 font-bold text-emerald-700 dark:text-emerald-300">
            لا توجد حساسية مسجلة
          </span>
        )}
        {patient.chronicConditions.length > 0 && (
          <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 font-bold text-amber-800 dark:text-amber-300">
            أمراض مزمنة: {patient.chronicConditions.join(" • ")}
          </span>
        )}
      </div>

      {/* Live Alerts List */}
      {evaluation.alerts.length === 0 ? (
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-800/70 border border-emerald-200/70 dark:border-emerald-900/60 text-xs font-bold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            لم يتم رصد أي تعارضات دوائية أو حساسية أو موانع استعمال مع الأدوية المختارة وسجل المريض.
          </span>
        </div>
      ) : (
        <div className="space-y-2.5">
          {evaluation.alerts.map((al) => {
            const isCrit = al.severity === "critical";
            const isMod = al.severity === "moderate";
            const cardCls = isCrit
              ? "bg-white dark:bg-slate-900/90 border-rose-300 dark:border-rose-800"
              : isMod
                ? "bg-white dark:bg-slate-900/90 border-amber-300 dark:border-amber-800"
                : "bg-white dark:bg-slate-900/90 border-sky-200 dark:border-sky-800";
            const pillCls = isCrit
              ? "bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300"
              : isMod
                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                : "bg-sky-100 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300";

            return (
              <div
                key={al.id}
                className={`p-3.5 rounded-2xl border shadow-2xs flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${cardCls}`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {isCrit ? (
                    <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  ) : isMod ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${pillCls}`}>
                        {CATEGORY_LABELS[al.category]}
                      </span>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {al.titleAr}
                      </p>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {al.detailAr}
                    </p>
                    <p className="text-[11px] font-bold text-teal-700 dark:text-teal-400">
                      التوصية الإكلينيكية: {al.recommendationAr}
                    </p>
                  </div>
                </div>

                {/* 1-Click Safe Alternative Swap */}
                {al.suggestedAlternativeDrugId && onSwapDrug && (
                  <button
                    type="button"
                    onClick={() => onSwapDrug(al.suggestedAlternativeDrugId!)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-l from-[#14b8a6] to-[#0f766e] hover:opacity-95 text-white text-[11px] font-extrabold shadow-sm shadow-teal-600/30 transition shrink-0 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>تبديل لـ {al.suggestedAlternativeName?.split(" (")[0]}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Critical Override Acknowledgment (GAHAR / JCI Compliance) */}
      {evaluation.criticalCount > 0 && onToggleOverride && (
        <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-rose-100/70 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={Boolean(overrideAcknowledged)}
            onChange={onToggleOverride}
            className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
          />
          <span className="text-xs font-extrabold text-rose-900 dark:text-rose-200">
            أُقر كطبيب معالج بمراجعة التنبيه الدوائي الحرج وتحمل المسؤولية الإكلينيكية لتجاوزه (GAHAR Override Log).
          </span>
        </label>
      )}

      {/* Interactive Weight-Based / Pediatric Dose Calculator */}
      {calcOpen && (
        <div className="p-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-teal-200/80 dark:border-teal-800/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                حاسبة الجرعات الذكية حسب الوزن (mg/kg Safe Dosing)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                وزن المريض (كجم):
              </label>
              <input
                type="number"
                min={2}
                max={200}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-20 rounded-full border border-teal-200 dark:border-slate-700 bg-teal-50/50 dark:bg-slate-800 px-3 py-1 text-xs font-extrabold text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                dir="ltr"
              />
            </div>
          </div>

          {doseCalc ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-900/70">
              <div className="space-y-1 text-xs">
                <p className="font-extrabold text-teal-900 dark:text-teal-200">
                  {doseCalc.drugName} ({doseCalc.genericName}) — المعادلة: {doseCalc.formulaLabel}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  <span>
                    الجرعة المفردة المقترحة:{" "}
                    <strong className="text-teal-700 dark:text-teal-300 font-mono">
                      {doseCalc.singleDoseMg} mg
                    </strong>
                  </span>
                  <span>
                    النطاق اليومي الآمن:{" "}
                    <strong className="font-mono">
                      {doseCalc.dailyDoseMinMg}–{doseCalc.dailyDoseMaxMg} mg/day
                    </strong>
                  </span>
                  <span>
                    السقف الأقصى:{" "}
                    <strong className="text-rose-600 dark:text-rose-400 font-mono">
                      {doseCalc.maxDailyCeilingMg} mg/day
                    </strong>
                  </span>
                </div>
              </div>

              {onApplyCalculatedDose && (
                <button
                  type="button"
                  onClick={() =>
                    onApplyCalculatedDose(
                      doseCalc.recommendedDosageText,
                      doseCalc.recommendedFrequency,
                      doseCalc.recommendedInstructions
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-l from-[#14b8a6] to-[#0f766e] hover:opacity-95 text-white text-xs font-extrabold shadow-sm shadow-teal-600/30 transition shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>تطبيق الجرعة الآمنة</span>
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              اختر دواءً يدعم حساب الجرعة بالوزن (مثل Panadol، Augmentin، Zithromax، أو Cataflam) لحساب الجرعة الدقيقة والحد الأقصى الآمن تلقائياً.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
