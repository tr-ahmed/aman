"use client";

import React, { useId, useState } from "react";
import type { DentalToothRecord, ToothCondition } from "@/types/his";
import { inputCls } from "@/components/ui/UiKit";

type ToothKind = "molar" | "premolar" | "canine" | "incisor";

interface ToothCoord {
  num: number;
  x: number; // % from left
  y: number; // % from top
  size: number; // % diameter
}

const TOOTH_COORDS: ToothCoord[] = [
  // Quadrant 1 — Upper Right (left side of occlusal chart)
  { num: 11, x: 46.8, y: 10.6, size: 5.4 },
  { num: 12, x: 41.3, y: 12.2, size: 4.8 },
  { num: 13, x: 36.7, y: 15.6, size: 5.0 },
  { num: 14, x: 34.0, y: 20.1, size: 5.2 },
  { num: 15, x: 31.9, y: 25.0, size: 5.4 },
  { num: 16, x: 30.7, y: 31.0, size: 6.4 },
  { num: 17, x: 29.2, y: 37.5, size: 6.0 },
  { num: 18, x: 28.5, y: 43.3, size: 5.5 },

  // Quadrant 2 — Upper Left (right side of occlusal chart)
  { num: 21, x: 53.2, y: 10.6, size: 5.4 },
  { num: 22, x: 58.7, y: 12.2, size: 4.8 },
  { num: 23, x: 63.3, y: 15.6, size: 5.0 },
  { num: 24, x: 66.0, y: 20.1, size: 5.2 },
  { num: 25, x: 68.1, y: 25.0, size: 5.4 },
  { num: 26, x: 69.3, y: 31.0, size: 6.4 },
  { num: 27, x: 70.8, y: 37.5, size: 6.0 },
  { num: 28, x: 71.5, y: 43.3, size: 5.5 },

  // Quadrant 4 — Lower Right (bottom-left of occlusal chart)
  { num: 41, x: 47.8, y: 89.2, size: 4.4 },
  { num: 42, x: 43.5, y: 88.2, size: 4.5 },
  { num: 43, x: 39.5, y: 86.2, size: 4.8 },
  { num: 44, x: 36.3, y: 82.6, size: 5.0 },
  { num: 45, x: 33.8, y: 78.0, size: 5.3 },
  { num: 46, x: 31.8, y: 72.0, size: 6.4 },
  { num: 47, x: 30.1, y: 65.2, size: 6.0 },
  { num: 48, x: 29.2, y: 58.6, size: 5.5 },

  // Quadrant 3 — Lower Left (bottom-right of occlusal chart)
  { num: 31, x: 52.2, y: 89.2, size: 4.4 },
  { num: 32, x: 56.5, y: 88.2, size: 4.5 },
  { num: 33, x: 60.5, y: 86.2, size: 4.8 },
  { num: 34, x: 63.7, y: 82.6, size: 5.0 },
  { num: 35, x: 66.2, y: 78.0, size: 5.3 },
  { num: 36, x: 68.2, y: 72.0, size: 6.4 },
  { num: 37, x: 69.9, y: 65.2, size: 6.0 },
  { num: 38, x: 70.8, y: 58.6, size: 5.5 },
];

function getToothKind(num: number): ToothKind {
  const pos = num % 10;
  if (pos >= 6) return "molar";
  if (pos >= 4) return "premolar";
  if (pos === 3) return "canine";
  return "incisor";
}

function getToothName(num: number): { ar: string; en: string; quadAr: string; posAr: string } {
  const q = Math.floor(num / 10);
  const pos = num % 10;
  const quadAr: Record<number, string> = {
    1: "الربع 1 (العلوي الأيمن)",
    2: "الربع 2 (العلوي الأيسر)",
    3: "الربع 3 (السفلي الأيسر)",
    4: "الربع 4 (السفلي الأيمن)",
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
    ar: `${namesAr[pos] ?? "سن"} — ${quadAr[q] ?? ""}`,
    en: `${quadEn[q] ?? ""} ${namesEn[pos] ?? "Tooth"}`,
    quadAr: quadAr[q] ?? "",
    posAr: namesAr[pos] ?? "",
  };
}

const CONDITION_META: Record<
  ToothCondition,
  {
    label: string;
    overlay: string;
    dot: string;
    pill: string;
    crownTint: string;
  }
> = {
  healthy: {
    label: "سليم",
    overlay: "bg-transparent border-transparent hover:bg-sky-400/25 hover:border-sky-500/70",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
    crownTint: "#fbfaf5",
  },
  caries: {
    label: "تسوس",
    overlay: "bg-rose-500/50 border-rose-600 shadow-sm",
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
    crownTint: "#fecdd3",
  },
  filled: {
    label: "حشو",
    overlay: "bg-sky-500/50 border-sky-600 shadow-sm",
    dot: "bg-sky-500",
    pill: "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
    crownTint: "#bae6fd",
  },
  crown: {
    label: "تركيبة / طربوش",
    overlay: "bg-amber-400/55 border-amber-600 shadow-sm",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
    crownTint: "#fde68a",
  },
  root_canal: {
    label: "علاج عصب",
    overlay: "bg-indigo-500/50 border-indigo-600 shadow-sm",
    dot: "bg-indigo-500",
    pill: "bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800",
    crownTint: "#c7d2fe",
  },
  implant: {
    label: "زراعة",
    overlay: "bg-teal-500/50 border-teal-600 shadow-sm",
    dot: "bg-teal-500",
    pill: "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800",
    crownTint: "#99f6e4",
  },
  missing: {
    label: "مفقود",
    overlay: "bg-slate-600/55 border-slate-700 border-dashed",
    dot: "bg-slate-500",
    pill: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    crownTint: "#cbd5e1",
  },
  extraction: {
    label: "مطلوب خلع",
    overlay: "bg-red-600/60 border-red-700 shadow-sm",
    dot: "bg-red-600",
    pill: "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800",
    crownTint: "#fca5a5",
  },
};

function DetailedToothSvg({
  toothNumber,
  condition,
}: {
  toothNumber: number;
  condition: ToothCondition;
}) {
  const uid = useId().replace(/:/g, "");
  const kind = getToothKind(toothNumber);
  const tint = CONDITION_META[condition].crownTint;
  const isMissing = condition === "missing";

  return (
    <svg
      viewBox="0 0 180 200"
      className={`w-36 h-40 sm:w-44 sm:h-48 drop-shadow-md select-none ${
        isMissing ? "opacity-35" : ""
      }`}
      aria-label={`Tooth ${toothNumber}`}
    >
      <defs>
        <radialGradient id={`enamel-${uid}`} cx="38%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor={tint} />
          <stop offset="100%" stopColor="#d9d2c0" />
        </radialGradient>
        <linearGradient id={`root-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f3dfa8" />
          <stop offset="60%" stopColor="#e3c078" />
          <stop offset="100%" stopColor="#c49a52" />
        </linearGradient>
      </defs>

      {/* Roots */}
      {kind === "molar" ? (
        <path
          d="M44 92 C42 130, 44 168, 56 186 C64 196, 74 176, 80 144 C84 158, 90 172, 96 172 C102 172, 106 154, 108 140 C114 166, 122 192, 132 184 C142 174, 144 132, 138 92 Z"
          fill={`url(#root-${uid})`}
          stroke="#473822"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      ) : kind === "premolar" ? (
        <path
          d="M54 92 C54 134, 60 174, 72 186 C80 192, 86 164, 90 144 C94 164, 100 192, 108 186 C120 174, 126 134, 126 92 Z"
          fill={`url(#root-${uid})`}
          stroke="#473822"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M62 94 C64 138, 74 184, 90 190 C106 184, 116 138, 118 94 Z"
          fill={`url(#root-${uid})`}
          stroke="#473822"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}

      {/* Implant Screw visual overlay */}
      {condition === "implant" && (
        <g stroke="#0f766e" strokeWidth="3.5" strokeLinecap="round">
          <line x1="80" y1="115" x2="100" y2="115" />
          <line x1="78" y1="130" x2="102" y2="130" />
          <line x1="80" y1="145" x2="100" y2="145" />
          <line x1="84" y1="160" x2="96" y2="160" />
        </g>
      )}

      {/* Root Canal visual highlight */}
      {condition === "root_canal" && (
        <g stroke="#4f46e5" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d="M90 78 L90 132" />
          {kind === "molar" ? (
            <>
              <path d="M90 112 C74 128, 66 154, 62 174" />
              <path d="M90 112 C108 128, 118 154, 126 172" />
            </>
          ) : (
            <path d="M90 120 L90 175" />
          )}
        </g>
      )}

      {/* Glossy Anatomical Crown */}
      {kind === "molar" ? (
        <path
          d="M34 52 C32 28, 52 16, 72 22 C84 26, 96 26, 108 22 C128 16, 148 28, 146 52 C145 78, 140 96, 126 102 C108 108, 72 108, 54 102 C40 96, 35 78, 34 52 Z"
          fill={`url(#enamel-${uid})`}
          stroke="#262626"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      ) : kind === "premolar" ? (
        <path
          d="M46 54 C46 28, 64 18, 80 24 C88 28, 92 28, 100 24 C116 18, 134 28, 134 54 C133 80, 128 96, 114 102 C98 107, 82 107, 66 102 C52 96, 47 80, 46 54 Z"
          fill={`url(#enamel-${uid})`}
          stroke="#262626"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      ) : kind === "canine" ? (
        <path
          d="M52 58 C52 34, 74 16, 90 14 C106 16, 128 34, 128 58 C126 84, 118 98, 106 102 C95 106, 85 106, 74 102 C62 98, 54 84, 52 58 Z"
          fill={`url(#enamel-${uid})`}
          stroke="#262626"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M50 32 C50 22, 66 18, 90 18 C114 18, 130 22, 130 32 L126 86 C124 98, 112 104, 90 104 C68 104, 56 98, 54 86 Z"
          fill={`url(#enamel-${uid})`}
          stroke="#262626"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}

      {/* Occlusal Fissures / Specular Gloss */}
      {kind === "molar" && (
        <g stroke="#9ca3af" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7">
          <path d="M56 44 C72 52, 108 52, 124 44" />
          <path d="M90 34 C90 48, 90 60, 90 68" />
          <path d="M62 60 C78 66, 102 66, 118 60" />
        </g>
      )}
      <path
        d="M52 36 C60 28, 72 28, 78 32"
        stroke="#ffffff"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Caries Spot */}
      {condition === "caries" && (
        <ellipse cx="90" cy="48" rx="14" ry="9" fill="#9f1239" opacity="0.82" />
      )}

      {/* Extraction X */}
      {condition === "extraction" && (
        <g stroke="#dc2626" strokeWidth="6" strokeLinecap="round">
          <line x1="48" y1="26" x2="132" y2="104" />
          <line x1="132" y1="26" x2="48" y2="104" />
        </g>
      )}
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
  const [selectedTooth, setSelectedTooth] = useState<number>(46);

  const getRecord = (toothNumber: number): DentalToothRecord =>
    records.find((r) => r.toothNumber === toothNumber) ?? {
      toothNumber,
      condition: "healthy",
      notes: "",
    };

  const activeRecord = getRecord(selectedTooth);
  const activeMeta = getToothName(selectedTooth);
  const quadrantDigit = Math.floor(selectedTooth / 10);
  const positionDigit = selectedTooth % 10;

  const updateTooth = (condition: ToothCondition, notes?: string) => {
    if (readOnly || !onChange) return;
    const existing = getRecord(selectedTooth);
    const nextNotes = notes !== undefined ? notes : existing.notes;
    const filtered = records.filter((r) => r.toothNumber !== selectedTooth);
    if (condition === "healthy" && !nextNotes.trim()) {
      onChange(filtered);
    } else {
      onChange([...filtered, { toothNumber: selectedTooth, condition, notes: nextNotes }]);
    }
  };

  const affectedTeeth = records
    .filter((r) => r.condition !== "healthy" || r.notes.trim())
    .sort((a, b) => a.toothNumber - b.toothNumber);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* LEFT: Realistic Anatomical Occlusal Arch Chart (1:1 Reference Style) */}
        <div className="xl:col-span-7 rounded-2xl bg-white border border-slate-200 dark:border-slate-700 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h4 className="text-xs sm:text-sm font-black text-slate-900">
              مخطط الأسنان التشريحي التفاعلي (FDI Occlusal Dental Chart)
            </h4>
            <span className="text-[11px] font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full">
              اضغط على أي سن من الـ 32 سناً
            </span>
          </div>

          {/* Interactive Occlusal Arch Container */}
          <div className="relative w-full max-w-[500px] aspect-square mx-auto select-none bg-white rounded-xl overflow-hidden" dir="ltr">
            {/* Photorealistic Anatomical Upper & Lower Arches */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/anatomy/dental-arch.jpg"
              alt="Adult Human Dental Arches — FDI Occlusal View"
              className="w-full h-full object-contain pointer-events-none"
            />

            {/* Quadrant Crosshair + Corner Labels (1, 2, 3, 4) + Patient Right / Left */}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {/* Vertical & Horizontal Midline Crosshair */}
              <line x1="50" y1="4" x2="50" y2="96" stroke="#1e293b" strokeWidth="0.45" />
              <line x1="18" y1="50.8" x2="82" y2="50.8" stroke="#1e293b" strokeWidth="0.45" />

              {/* Quadrant 1 Leader (Top-Left) */}
              <polyline points="12,13 21,13 28,20" fill="none" stroke="#0f172a" strokeWidth="0.55" />
              <circle cx="28" cy="20" r="0.9" fill="#0f172a" />
              <text x="14.5" y="11" fontSize="6.5" fontWeight="900" fill="#0f172a">1</text>

              {/* Quadrant 2 Leader (Top-Right) */}
              <polyline points="88,13 79,13 72,20" fill="none" stroke="#0f172a" strokeWidth="0.55" />
              <circle cx="72" cy="20" r="0.9" fill="#0f172a" />
              <text x="82" y="11" fontSize="6.5" fontWeight="900" fill="#0f172a">2</text>

              {/* Quadrant 4 Leader (Bottom-Left) */}
              <polyline points="12,88 21,88 28,80" fill="none" stroke="#0f172a" strokeWidth="0.55" />
              <circle cx="28" cy="80" r="0.9" fill="#0f172a" />
              <text x="14.5" y="86" fontSize="6.5" fontWeight="900" fill="#0f172a">4</text>

              {/* Quadrant 3 Leader (Bottom-Right) */}
              <polyline points="88,88 79,88 72,80" fill="none" stroke="#0f172a" strokeWidth="0.55" />
              <circle cx="72" cy="80" r="0.9" fill="#0f172a" />
              <text x="82" y="86" fontSize="6.5" fontWeight="900" fill="#0f172a">3</text>
            </svg>

            {/* Patient Right / Left Labels */}
            <div className="pointer-events-none absolute left-1.5 top-[46.5%] text-center leading-tight">
              <p className="text-[10px] sm:text-xs font-black text-slate-800">Patient right</p>
              <p className="text-[9px] font-bold text-slate-500">يمين المريض</p>
            </div>
            <div className="pointer-events-none absolute right-1.5 top-[46.5%] text-center leading-tight">
              <p className="text-[10px] sm:text-xs font-black text-slate-800">Patient left</p>
              <p className="text-[9px] font-bold text-slate-500">يسار المريض</p>
            </div>

            {/* 32 Calibrated Interactive Tooth Hotspots */}
            {TOOTH_COORDS.map((t) => {
              const rec = getRecord(t.num);
              const meta = CONDITION_META[rec.condition];
              const isSelected = selectedTooth === t.num;
              const isAffected = rec.condition !== "healthy";
              const info = getToothName(t.num);

              return (
                <button
                  key={t.num}
                  type="button"
                  onClick={() => setSelectedTooth(t.num)}
                  title={`#${t.num} — ${info.ar} (${meta.label})`}
                  style={{
                    left: `${t.x}%`,
                    top: `${t.y}%`,
                    width: `${t.size}%`,
                    height: `${t.size}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-all duration-150 flex items-center justify-center cursor-pointer group ${
                    isSelected
                      ? "bg-sky-400/60 border-sky-600 ring-4 ring-sky-400/35 scale-115 z-20"
                      : isAffected
                      ? `${meta.overlay} z-10 hover:scale-110`
                      : "bg-transparent border-transparent hover:bg-sky-400/30 hover:border-sky-500/80 z-10"
                  }`}
                >
                  {/* Selected Tooth FDI Callout Pill (just like "46" in the reference image!) */}
                  {isSelected && (
                    <span
                      className={`pointer-events-none absolute whitespace-nowrap px-1.5 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[10px] font-black shadow-md ${
                        t.x < 50 ? "-left-9" : "-right-9"
                      }`}
                    >
                      {t.num}
                    </span>
                  )}

                  {/* Small condition dot when affected & not selected */}
                  {isAffected && !isSelected && (
                    <span className={`w-2 h-2 rounded-full ${meta.dot} ring-1 ring-white`} />
                  )}
                </button>
              );
            })}
          </div>

          {/* Color Legend Strip */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2 text-[11px]">
            {(Object.keys(CONDITION_META) as ToothCondition[]).map((cond) => (
              <span
                key={cond}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-700 font-bold"
              >
                <span className={`w-2 h-2 rounded-full ${CONDITION_META[cond].dot}`} />
                {CONDITION_META[cond].label}
              </span>
            ))}
          </div>
        </div>

        {/* RIGHT: Zoomed 3D Anatomical Tooth Inspector (Quadrant + Position Diagram) */}
        <div className="xl:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4">
          {/* Top Quadrant / Position Breakdown matching the reference image */}
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center justify-center gap-10 text-xs font-extrabold text-slate-700 dark:text-slate-300" dir="ltr">
              <div className="text-center">
                <p>Quadrant</p>
                <p className="text-[10px] font-bold text-teal-600 dark:text-teal-400">الربع</p>
              </div>
              <div className="text-center">
                <p>Position</p>
                <p className="text-[10px] font-bold text-sky-600 dark:text-sky-400">الموضع</p>
              </div>
            </div>

            {/* Connector SVG to FDI Digits */}
            <svg viewBox="0 0 180 26" className="w-44 h-6 -mb-1">
              <polyline points="42,2 62,2 78,22" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-700 dark:text-slate-300" />
              <circle cx="78" cy="22" r="2.8" className="fill-teal-600" />
              <polyline points="138,2 118,2 102,22" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-700 dark:text-slate-300" />
              <circle cx="102" cy="22" r="2.8" className="fill-sky-600" />
            </svg>

            <div className="font-mono text-4xl font-black tracking-tight flex items-center gap-0.5" dir="ltr">
              <span className="text-teal-700 dark:text-teal-400">{quadrantDigit}</span>
              <span className="text-sky-700 dark:text-sky-400">{positionDigit}</span>
            </div>

            {/* Vertical pointer line into zoomed tooth */}
            <div className="w-0.5 h-5 bg-slate-700 dark:bg-slate-400 my-0.5" />

            <DetailedToothSvg
              toothNumber={selectedTooth}
              condition={activeRecord.condition}
            />

            <div className="mt-2">
              <p className="text-sm font-black text-slate-900 dark:text-slate-100">{activeMeta.ar}</p>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{activeMeta.en}</p>
            </div>
          </div>

          {/* Condition Selector Buttons */}
          {!readOnly ? (
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                تحديد حالة السن #{selectedTooth}:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-1.5">
                {(Object.keys(CONDITION_META) as ToothCondition[]).map((cond) => {
                  const active = activeRecord.condition === cond;
                  return (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => updateTooth(cond)}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        active
                          ? `${CONDITION_META[cond].pill} ring-2 ring-teal-500/30`
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-400"
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${CONDITION_META[cond].dot}`} />
                      <span className="truncate">{CONDITION_META[cond].label}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  ملاحظة إكلينيكية للسن #{selectedTooth}
                </label>
                <input
                  value={activeRecord.notes}
                  onChange={(e) => updateTooth(activeRecord.condition, e.target.value)}
                  placeholder="مثال: تسوس عميق بالسطح الطاحن — يحتاج حشو كمبوزيت"
                  className={`${inputCls} text-xs`}
                />
              </div>
            </div>
          ) : (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center space-y-1.5">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${CONDITION_META[activeRecord.condition].pill}`}>
                <span className={`w-2 h-2 rounded-full ${CONDITION_META[activeRecord.condition].dot}`} />
                الحالة: {CONDITION_META[activeRecord.condition].label}
              </span>
              {activeRecord.notes && (
                <p className="text-xs text-slate-600 dark:text-slate-300">{activeRecord.notes}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Affected Teeth Summary Strip */}
      {affectedTeeth.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
            الأسنان المسجلة في خطة العلاج ({affectedTeeth.length}):
          </p>
          <div className="flex flex-wrap gap-2">
            {affectedTeeth.map((rec) => (
              <button
                key={rec.toothNumber}
                type="button"
                onClick={() => setSelectedTooth(rec.toothNumber)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  CONDITION_META[rec.condition].pill
                } ${selectedTooth === rec.toothNumber ? "ring-2 ring-teal-500" : ""}`}
              >
                <span className="font-mono font-black">#{rec.toothNumber}</span>
                <span>{CONDITION_META[rec.condition].label}</span>
                {rec.notes && <span className="opacity-75 max-w-[140px] truncate">• {rec.notes}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
