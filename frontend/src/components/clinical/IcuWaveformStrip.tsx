"use client";

import React from "react";

export function IcuWaveformStrip({
  heartRate,
  spO2,
  alertLevel,
}: {
  heartRate: number;
  spO2: number;
  alertLevel: "stable" | "watch" | "critical";
}) {
  const ecgColor =
    alertLevel === "critical" ? "#e11d48" : alertLevel === "watch" ? "#d97706" : "#10b981";

  return (
    <div className="rounded-xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200/80 dark:border-slate-800 p-2.5 space-y-1.5 overflow-hidden">
      {/* ECG Lead II Trace */}
      <div className="flex items-center justify-between text-[10px] font-mono px-1" dir="ltr">
        <span className="font-bold text-emerald-700 dark:text-emerald-400">
          ECG Lead II • {heartRate} bpm
        </span>
        <span className="text-slate-400">25 mm/s</span>
      </div>
      <div className="relative h-9 w-full overflow-hidden">
        <svg viewBox="0 0 320 40" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M0 24 L24 24 L28 20 L32 24 L40 24 L43 27 L47 6 L51 34 L55 24 L64 24 Q70 17 76 24 L104 24 L108 20 L112 24 L120 24 L123 27 L127 6 L131 34 L135 24 L144 24 Q150 17 156 24 L184 24 L188 20 L192 24 L200 24 L203 27 L207 6 L211 34 L215 24 L224 24 Q230 17 236 24 L264 24 L268 20 L272 24 L280 24 L283 27 L287 6 L291 34 L295 24 L304 24 Q310 17 316 24 L320 24"
            fill="none"
            stroke={ecgColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-pulse"
          />
        </svg>
      </div>

      {/* Pleth SpO2 Trace */}
      <div className="flex items-center justify-between text-[10px] font-mono px-1 pt-0.5 border-t border-slate-200/70 dark:border-slate-800/80" dir="ltr">
        <span className="font-bold text-sky-700 dark:text-sky-400">Pleth SpO2 • {spO2}%</span>
        <span className="text-slate-400">Perf: Good</span>
      </div>
      <div className="relative h-6 w-full overflow-hidden">
        <svg viewBox="0 0 320 28" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M0 22 C10 22 14 5 22 5 C28 5 31 15 36 14 C40 13 44 22 54 22 C64 22 68 5 76 5 C82 5 85 15 90 14 C94 13 98 22 108 22 C118 22 122 5 130 5 C136 5 139 15 144 14 C148 13 152 22 162 22 C172 22 176 5 184 5 C190 5 193 15 198 14 C202 13 206 22 216 22 C226 22 230 5 238 5 C244 5 247 15 252 14 C256 13 260 22 270 22 C280 22 284 5 292 5 C298 5 301 15 306 14 C310 13 314 22 320 22"
            fill="none"
            stroke="#0ea5e9"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
