"use client";

import React, { useId, useState } from "react";
import { Box, Rotate3d, Sparkles } from "lucide-react";
import type { DentalToothRecord, ToothCondition } from "@/types/his";
import { inputCls } from "@/components/ui/UiKit";

const UPPER_TEETH = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER_TEETH = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

type ToothKind = "molar" | "premolar" | "canine" | "incisor";

function getToothKind(num: number): ToothKind {
  const pos = num % 10;
  if (pos >= 6) return "molar";
  if (pos >= 4) return "premolar";
  if (pos === 3) return "canine";
  return "incisor";
}

function getToothName(num: number): { ar: string; en: string } {
  const q = Math.floor(num / 10);
  const pos = num % 10;
  const quadAr: Record<number, string> = {
    1: "العلوي الأيمن",
    2: "العلوي الأيسر",
    3: "السفلي الأيسر",
    4: "السفلي الأيمن",
  };
  const quadEn: Record<number, string> = {
    1: "Upper Right",
    2: "Upper Left",
    3: "Lower Left",
    4: "Lower Right",
  };
  const namesAr: Record<number, string> = {
    1: "القاطع الأوسط",
    2: "القاطع الجانبي",
    3: "الناب",
    4: "الضاحك الأول",
    5: "الضاحك الثاني",
    6: "الضرس الأول",
    7: "الضرس الثاني",
    8: "ضرس العقل",
  };
  const namesEn: Record<number, string> = {
    1: "Central Incisor",
    2: "Lateral Incisor",
    3: "Canine",
    4: "First Premolar",
    5: "Second Premolar",
    6: "First Molar",
    7: "Second Molar",
    8: "Third Molar (Wisdom)",
  };
  return {
    ar: `${namesAr[pos] ?? "سن"} ${quadAr[q] ?? ""}`,
    en: `${quadEn[q] ?? ""} ${namesEn[pos] ?? "Tooth"}`,
  };
}

const CONDITION_META: Record<
  ToothCondition,
  { label: string; dot: string; pill: string }
> = {
  healthy: {
    label: "سليم",
    dot: "bg-stone-100 border border-stone-300",
    pill: "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200",
  },
  caries: {
    label: "تسوس (Caries)",
    dot: "bg-rose-600",
    pill: "bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200",
  },
  filled: {
    label: "حشو (Filled)",
    dot: "bg-sky-500",
    pill: "bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200",
  },
  crown: {
    label: "طربوش (Crown)",
    dot: "bg-amber-400",
    pill: "bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200",
  },
  root_canal: {
    label: "علاج عصب (RCT)",
    dot: "bg-purple-600",
    pill: "bg-purple-50 dark:bg-purple-950/60 border-purple-300 dark:border-purple-800 text-purple-800 dark:text-purple-200",
  },
  implant: {
    label: "زراعة (Implant)",
    dot: "bg-teal-600",
    pill: "bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-800 text-teal-800 dark:text-teal-200",
  },
  extraction: {
    label: "مطلوب خلع",
    dot: "bg-orange-500",
    pill: "bg-orange-50 dark:bg-orange-950/60 border-orange-300 dark:border-orange-800 text-orange-800 dark:text-orange-200",
  },
  missing: {
    label: "مفقود (Missing)",
    dot: "bg-slate-500",
    pill: "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300",
  },
};

function AnatomicalToothSvg({
  num,
  condition,
  isUpper,
  uid,
  large = false,
}: {
  num: number;
  condition: ToothCondition;
  isUpper: boolean;
  uid: string;
  large?: boolean;
}) {
  const kind = getToothKind(num);
  const enamelId = `${uid}-enamel-${num}`;
  const goldId = `${uid}-gold-${num}`;
  const rootId = `${uid}-root-${num}`;
  const titaniumId = `${uid}-ti-${num}`;

  // Crown & Root paths in 0..48 x 0..84 coordinate space (designed for UPPER tooth; flipped vertically for LOWER)
  const paths: Record<ToothKind, { root: string; crown: string; groove: string; rct: string }> = {
    molar: {
      root: "M12 36 C10 22 9 10 14 5 C17 2 20 14 22 25 C24 14 27 2 31 5 C36 10 35 22 33 36 Z",
      crown:
        "M7 42 C7 34 12 32 24 32 C36 32 41 34 41 42 C42 54 41 68 35 73 C31 76 27 71 24 71 C21 71 17 76 13 73 C7 68 6 54 7 42 Z",
      groove: "M15 52 Q24 58 33 52 M24 44 L24 64",
      rct: "M15 11 L17 48 M30 11 L28 48 M17 46 L28 46",
    },
    premolar: {
      root: "M17 36 C16 20 18 7 24 4 C30 7 32 20 31 36 Z",
      crown:
        "M10 42 C10 34 15 32 24 32 C33 32 38 34 38 42 C39 54 37 68 31 73 C27 75 21 75 17 73 C11 68 9 54 10 42 Z",
      groove: "M18 53 Q24 57 30 53",
      rct: "M24 10 L24 50",
    },
    canine: {
      root: "M18 36 C17 18 19 4 24 2 C29 4 31 18 30 36 Z",
      crown:
        "M12 42 C12 34 16 32 24 32 C32 32 36 34 36 42 C36 55 32 69 24 76 C16 69 12 55 12 42 Z",
      groove: "M24 42 L24 64",
      rct: "M24 8 L24 52",
    },
    incisor: {
      root: "M18 36 C18 20 20 8 24 5 C28 8 30 20 30 36 Z",
      crown:
        "M11 41 C11 34 15 32 24 32 C33 32 37 34 37 41 C37 54 36 69 34 73 C30 75 18 75 14 73 C12 69 11 54 11 41 Z",
      groove: "M16 66 Q24 68 32 66",
      rct: "M24 11 L24 50",
    },
  };

  const p = paths[kind];
  const crownFill =
    condition === "crown"
      ? `url(#${goldId})`
      : condition === "extraction"
        ? "#fecdd3"
        : `url(#${enamelId})`;

  return (
    <svg
      viewBox="0 0 48 84"
      className={`${large ? "w-24 h-36" : "w-9 h-16 sm:w-11 sm:h-[74px]"} drop-shadow-[0_3px_4px_rgba(15,23,42,0.18)] transition-transform`}
    >
      <defs>
        {/* 3D Pearlescent Enamel Gradient */}
        <radialGradient id={enamelId} cx="35%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#faf8f3" />
          <stop offset="82%" stopColor="#e7e2d5" />
          <stop offset="100%" stopColor="#cfc7b4" />
        </radialGradient>

        {/* 3D Gold Prosthetic Crown Gradient */}
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="38%" stopColor="#f59e0b" />
          <stop offset="75%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>

        {/* Anatomical Dentin Root Gradient */}
        <linearGradient id={rootId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#e6d5b8" />
          <stop offset="50%" stopColor="#f5ebd6" />
          <stop offset="100%" stopColor="#cbb592" />
        </linearGradient>

        {/* Metallic Titanium Implant Screw Gradient */}
        <linearGradient id={titaniumId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="40%" stopColor="#cbd5e1" />
          <stop offset="75%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>

      <g transform={isUpper ? undefined : "translate(0 84) scale(1 -1)"}>
        {condition === "missing" ? (
          /* Missing Tooth Dashed Socket */
          <path
            d={p.crown}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeDasharray="4 3"
            opacity="0.7"
          />
        ) : (
          <>
            {/* Root OR Titanium Implant Screw */}
            {condition === "implant" ? (
              <g>
                <rect
                  x="18"
                  y="7"
                  width="12"
                  height="28"
                  rx="4"
                  fill={`url(#${titaniumId})`}
                  stroke="#0f766e"
                  strokeWidth="1"
                />
                {[12, 17, 22, 27, 32].map((y) => (
                  <line
                    key={y}
                    x1="17"
                    y1={y}
                    x2="31"
                    y2={y - 1.5}
                    stroke="#0f172a"
                    strokeWidth="1.3"
                    opacity="0.65"
                  />
                ))}
                {/* Implant Abutment Collar */}
                <rect x="16" y="32" width="16" height="5" rx="1.5" fill="#14b8a6" />
              </g>
            ) : (
              <path
                d={p.root}
                fill={`url(#${rootId})`}
                stroke="#bfa988"
                strokeWidth="1"
              />
            )}

            {/* 3D Sculpted Tooth Crown */}
            <path
              d={p.crown}
              fill={crownFill}
              stroke={
                condition === "crown"
                  ? "#b45309"
                  : condition === "extraction"
                    ? "#e11d48"
                    : "#bfb6a2"
              }
              strokeWidth="1.25"
            />

            {/* Subtle Anatomical Fissure / Groove */}
            <path
              d={p.groove}
              fill="none"
              stroke={condition === "crown" ? "#92400e" : "#c7bea9"}
              strokeWidth="1.1"
              strokeLinecap="round"
              opacity="0.65"
            />

            {/* 3D Glossy Specular Enamel Shine */}
            <ellipse
              cx="18"
              cy="47"
              rx="3.2"
              ry="7.5"
              fill="#ffffff"
              opacity={condition === "crown" ? "0.45" : "0.75"}
              transform="rotate(-12 18 47)"
            />

            {/* Condition Overlays */}
            {condition === "caries" && (
              <g>
                <ellipse cx="25" cy="57" rx="7.5" ry="6" fill="#7f1d1d" opacity="0.88" />
                <ellipse cx="24" cy="56" rx="4.5" ry="3.5" fill="#450a0a" />
                <circle cx="25" cy="57" r="8.5" fill="none" stroke="#e11d48" strokeWidth="1.4" />
              </g>
            )}

            {condition === "filled" && (
              <g>
                <path
                  d="M16 53 C18 48 30 48 32 53 C33 59 29 63 24 63 C19 63 15 59 16 53 Z"
                  fill="#0ea5e9"
                  stroke="#0369a1"
                  strokeWidth="1.2"
                />
                <ellipse cx="22" cy="53" rx="3" ry="1.6" fill="#bae6fd" opacity="0.8" />
              </g>
            )}

            {condition === "root_canal" && (
              <g>
                <path
                  d={p.rct}
                  fill="none"
                  stroke="#9333ea"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle cx="24" cy="48" r="4" fill="#a855f7" stroke="#581c87" strokeWidth="1" />
              </g>
            )}

            {condition === "extraction" && (
              <g stroke="#e11d48" strokeWidth="3.2" strokeLinecap="round">
                <line x1="13" y1="43" x2="35" y2="67" />
                <line x1="35" y1="43" x2="13" y2="67" />
              </g>
            )}
          </>
        )}
      </g>
    </svg>
  );
}

export function DentalChart({
  records,
  onChange,
  readOnly = false,
}: {
  records: DentalToothRecord[];
  onChange?: (next: DentalToothRecord[]) => void;
  readOnly?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const [selectedTooth, setSelectedTooth] = useState<number>(records[0]?.toothNumber ?? 46);
  const [is3dTilt, setIs3dTilt] = useState<boolean>(true);

  const getRecord = (num: number): DentalToothRecord =>
    records.find((r) => r.toothNumber === num) ?? {
      toothNumber: num,
      condition: "healthy",
      notes: "",
    };

  const updateTooth = (num: number, patch: Partial<DentalToothRecord>) => {
    if (readOnly || !onChange) return;
    const existing = getRecord(num);
    const updated = { ...existing, ...patch };
    const others = records.filter((r) => r.toothNumber !== num);
    if (updated.condition === "healthy" && !updated.notes.trim()) {
      onChange(others);
    } else {
      onChange([...others, updated]);
    }
  };

  const activeRec = getRecord(selectedTooth);
  const activeInfo = getToothName(selectedTooth);
  const activeIsUpper = Math.floor(selectedTooth / 10) <= 2;

  // Natural anatomical arch curve offset (central incisors slightly forward, molars slightly recessed)
  const archOffset = (indexInRow: number, isUpper: boolean) => {
    const distFromCenter = Math.abs(indexInRow - 7.5);
    const px = Math.round((distFromCenter * distFromCenter) * 0.22);
    return isUpper ? -px : px;
  };

  const renderArchRow = (teeth: number[], isUpper: boolean) => (
    <div className="relative py-2">
      {/* Sculpted Pink Anatomical Gum Band (Gingiva) */}
      <div
        className={`pointer-events-none absolute left-2 right-2 h-11 rounded-[28px] border shadow-inner ${
          isUpper
            ? "top-1 bg-gradient-to-b from-rose-300/80 via-rose-200/75 to-pink-100/50 dark:from-rose-900/60 dark:via-rose-950/50 dark:to-rose-950/20 border-rose-300/60 dark:border-rose-800/50"
            : "bottom-1 bg-gradient-to-t from-rose-300/80 via-rose-200/75 to-pink-100/50 dark:from-rose-900/60 dark:via-rose-950/50 dark:to-rose-950/20 border-rose-300/60 dark:border-rose-800/50"
        }`}
      />

      <div
        className="relative flex items-center justify-between gap-0.5 sm:gap-1 overflow-x-auto pb-1 px-2"
        dir="ltr"
      >
        {teeth.map((num, idx) => {
          const rec = getRecord(num);
          const isSelected = selectedTooth === num;
          const isMidlineLeft = idx === 7;
          const offsetY = archOffset(idx, isUpper);

          return (
            <React.Fragment key={num}>
              <button
                type="button"
                onClick={() => setSelectedTooth(num)}
                style={{ transform: `translateY(${offsetY}px)` }}
                className={`group relative flex flex-col items-center p-1 rounded-xl transition-all duration-200 cursor-pointer shrink-0 ${
                  isSelected
                    ? "bg-teal-500/15 ring-2 ring-teal-500 shadow-md z-10 scale-110"
                    : "hover:bg-white/70 dark:hover:bg-slate-800/70 hover:scale-110 hover:z-10"
                }`}
                title={`#${num} ${getToothName(num).ar} — ${CONDITION_META[rec.condition].label}`}
              >
                {isUpper && (
                  <span
                    className={`text-[10px] font-mono font-extrabold mb-0.5 px-1 rounded ${
                      isSelected
                        ? "bg-teal-600 text-white"
                        : rec.condition !== "healthy"
                          ? "bg-rose-600 text-white"
                          : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {num}
                  </span>
                )}

                <AnatomicalToothSvg
                  num={num}
                  condition={rec.condition}
                  isUpper={isUpper}
                  uid={uid}
                />

                {!isUpper && (
                  <span
                    className={`text-[10px] font-mono font-extrabold mt-0.5 px-1 rounded ${
                      isSelected
                        ? "bg-teal-600 text-white"
                        : rec.condition !== "healthy"
                          ? "bg-rose-600 text-white"
                          : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {num}
                  </span>
                )}
              </button>

              {/* Center Midline Divider between Right & Left Quadrants */}
              {isMidlineLeft && (
                <div className="w-px self-stretch my-2 bg-dashed border-l-2 border-dashed border-teal-400/50 mx-1 shrink-0" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Bar: Legend + 3D Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(CONDITION_META) as ToothCondition[]).map((key) => {
            const m = CONDITION_META[key];
            return (
              <span
                key={key}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${m.pill}`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${m.dot}`} />
                {m.label}
              </span>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIs3dTilt((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
            is3dTilt
              ? "bg-teal-600 text-white border-teal-600 shadow-xs"
              : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          }`}
        >
          {is3dTilt ? <Rotate3d className="w-3.5 h-3.5" /> : <Box className="w-3.5 h-3.5" />}
          <span>{is3dTilt ? "منظور ثلاثي الأبعاد 3D مفعّل" : "تفعيل المنظور 3D"}</span>
        </button>
      </div>

      {/* Anatomical 3D Sculpted Upper & Lower Jaws */}
      <div
        className="rounded-3xl bg-gradient-to-b from-slate-50 via-white to-slate-100/90 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-inner overflow-hidden"
        style={{ perspective: "1200px" }}
      >
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 dark:text-slate-500 px-2 mb-1">
          <span>يمين المريض (Right: Q1 / Q4)</span>
          <span className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400">
            <Sparkles className="w-3 h-3" />
            مخطط الأسنان التشريحي 3D (FDI 32 Teeth)
          </span>
          <span>يسار المريض (Left: Q2 / Q3)</span>
        </div>

        <div
          className="space-y-2 transition-transform duration-500"
          style={
            is3dTilt
              ? { transform: "rotateX(9deg)", transformStyle: "preserve-3d" }
              : undefined
          }
        >
          {/* Upper Jaw */}
          {renderArchRow(UPPER_TEETH, true)}

          {/* Occlusal Plane Line */}
          <div className="flex items-center gap-2 px-4 py-0.5">
            <div className="flex-1 border-t border-dashed border-slate-300 dark:border-slate-700" />
            <span className="text-[10px] font-bold text-slate-400">خط الإطباق (Occlusal Plane)</span>
            <div className="flex-1 border-t border-dashed border-slate-300 dark:border-slate-700" />
          </div>

          {/* Lower Jaw */}
          {renderArchRow(LOWER_TEETH, false)}
        </div>
      </div>

      {/* Magnified 3D Selected Tooth Inspector & Editor */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800/70 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* 3D Magnified Preview */}
        <div className="md:col-span-3 flex flex-col items-center justify-center p-4 rounded-2xl bg-gradient-to-b from-rose-50/70 via-slate-50 to-white dark:from-rose-950/30 dark:via-slate-800/60 dark:to-slate-900 border border-slate-200/80 dark:border-slate-700">
          <AnatomicalToothSvg
            num={selectedTooth}
            condition={activeRec.condition}
            isUpper={activeIsUpper}
            uid={`${uid}-zoom`}
            large
          />
          <span className="mt-2 font-mono text-xs font-black px-2.5 py-0.5 rounded-full bg-teal-600 text-white">
            FDI #{selectedTooth}
          </span>
        </div>

        {/* Details & Condition Controls */}
        <div className="md:col-span-9 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                {activeInfo.ar}
              </p>
              <p className="text-xs font-semibold text-teal-700 dark:text-teal-400" dir="ltr">
                {activeInfo.en} • Tooth #{selectedTooth}
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
              الأسنان المسجّل بها حالات: {records.length}
            </span>
          </div>

          {!readOnly ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(CONDITION_META) as ToothCondition[]).map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => updateTooth(selectedTooth, { condition: cond })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      activeRec.condition === cond
                        ? "border-teal-600 bg-teal-600 text-white shadow-xs"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${CONDITION_META[cond].dot}`} />
                    {CONDITION_META[cond].label}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={activeRec.notes}
                onChange={(e) => updateTooth(selectedTooth, { notes: e.target.value })}
                placeholder={`ملاحظات وخطة علاج ${activeInfo.ar} (#${selectedTooth})...`}
                className={inputCls}
              />
            </>
          ) : (
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
              <p>
                <strong>الحالة الحالية:</strong> {CONDITION_META[activeRec.condition].label}
              </p>
              <p>
                <strong>ملاحظات الطبيب:</strong>{" "}
                {activeRec.notes || "لا توجد ملاحظات مسجلة لهذا السن."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
