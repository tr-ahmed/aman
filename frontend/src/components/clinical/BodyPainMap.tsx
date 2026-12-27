"use client";

import React, { useState } from "react";
import { RotateCw, Sparkles } from "lucide-react";

interface BodyZone {
  id: string;
  labelAr: string;
  labelEn: string;
  xPct: number;
  yPct: number;
  side: "front" | "back";
}

const BODY_ZONES: BodyZone[] = [
  // Anterior (Front View — calibrated to /anatomy/body-front.jpg)
  { id: "head", labelAr: "الرأس والمخ", labelEn: "Head / Cranium", xPct: 50, yPct: 11, side: "front" },
  { id: "neck", labelAr: "الرقبة والحلق", labelEn: "Neck / Thyroid", xPct: 50, yPct: 20, side: "front" },
  { id: "r_shoulder", labelAr: "الكتف الأيمن", labelEn: "Right Shoulder", xPct: 36, yPct: 25, side: "front" },
  { id: "l_shoulder", labelAr: "الكتف الأيسر", labelEn: "Left Shoulder", xPct: 64, yPct: 25, side: "front" },
  { id: "chest", labelAr: "الصدر والرئة اليمنى", labelEn: "Right Chest / Lung", xPct: 44, yPct: 29, side: "front" },
  { id: "heart", labelAr: "منطقة القلب", labelEn: "Precordium / Heart", xPct: 55, yPct: 30, side: "front" },
  { id: "upper_abdomen", labelAr: "أعلى البطن والمعدة", labelEn: "Epigastrium / Upper Abdomen", xPct: 50, yPct: 37, side: "front" },
  { id: "lower_abdomen", labelAr: "أسفل البطن والحوض", labelEn: "Lower Abdomen / Pelvis", xPct: 50, yPct: 46, side: "front" },
  { id: "r_knee", labelAr: "الركبة اليمنى", labelEn: "Right Knee Joint", xPct: 43, yPct: 70, side: "front" },
  { id: "l_knee", labelAr: "الركبة اليسرى", labelEn: "Left Knee Joint", xPct: 57, yPct: 70, side: "front" },
  { id: "ankle", labelAr: "الكاحل والقدم", labelEn: "Right Ankle / Foot", xPct: 43, yPct: 90, side: "front" },

  // Posterior (Back View — calibrated to /anatomy/body-back.jpg)
  { id: "neck_back", labelAr: "الفقرات العنقية", labelEn: "Cervical Spine", xPct: 50, yPct: 18, side: "back" },
  { id: "upper_back", labelAr: "أعلى الظهر والكتفين", labelEn: "Thoracic Spine / Scapulae", xPct: 50, yPct: 28, side: "back" },
  { id: "l_flank", labelAr: "الكلية اليسرى / الجنب", labelEn: "Left Flank / Renal Angle", xPct: 44, yPct: 39, side: "back" },
  { id: "r_flank", labelAr: "الكلية اليمنى / الجنب", labelEn: "Right Flank / Renal Angle", xPct: 56, yPct: 39, side: "back" },
  { id: "lower_back", labelAr: "أسفل الظهر (القطنية)", labelEn: "Lumbar Spine (L4-L5)", xPct: 50, yPct: 42, side: "back" },
  { id: "hip_back", labelAr: "مفصل الحوض / عرق النسا", labelEn: "Right Hip / Sciatic", xPct: 57, yPct: 50, side: "back" },
  { id: "calf", labelAr: "عضلة السمانة", labelEn: "Right Calf Muscle", xPct: 57, yPct: 77, side: "back" },
];

export function BodyPainMap({
  selectedZones,
  onToggleZone,
}: {
  selectedZones: string[];
  onToggleZone: (zoneLabelAr: string, zoneLabelEn: string) => void;
}) {
  const [view, setView] = useState<"front" | "back">("front");
  const visibleZones = BODY_ZONES.filter((z) => z.side === view);

  return (
    <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            خريطة الجسم التشريحية الواقعية 3D لتحديد موضع الشكوى
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            اضغط على أي نقطة تشريحية على المجسم لإضافتها فوراً إلى الفحص الإكلينيكي
          </p>
        </div>
        <button
          type="button"
          onClick={() => setView((v) => (v === "front" ? "back" : "front"))}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-800 transition cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" />
          {view === "front" ? "منظر أمامي (تدوير للخلف)" : "منظر خلفي (تدوير للأمام)"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Photorealistic 3D Anatomical Image with Interactive Clinical Hotspots */}
        <div className="md:col-span-5 flex justify-center">
          <div className="relative w-60 aspect-[3/4] rounded-2xl bg-white border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden select-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={view === "front" ? "/anatomy/body-front.jpg" : "/anatomy/body-back.jpg"}
              alt={view === "front" ? "خريطة تشريحية أمامية 3D" : "خريطة تشريحية خلفية 3D"}
              className="w-full h-full object-contain pointer-events-none"
            />

            {/* View Indicator Pill */}
            <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[10px] font-bold">
              {view === "front" ? "أمامي • Anterior" : "خلفي • Posterior"}
            </span>

            {/* Interactive Calibrated Hotspots */}
            {visibleZones.map((z) => {
              const active = selectedZones.includes(z.labelAr);
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => onToggleZone(z.labelAr, z.labelEn)}
                  style={{ left: `${z.xPct}%`, top: `${z.yPct}%` }}
                  title={`${z.labelAr} (${z.labelEn})`}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-6 h-6 cursor-pointer focus:outline-none"
                >
                  {active && (
                    <span className="absolute inset-0 rounded-full bg-rose-500/40 animate-ping" />
                  )}
                  <span
                    className={`relative block rounded-full border-2 border-white shadow-md transition-transform group-hover:scale-125 ${
                      active
                        ? "w-4 h-4 bg-rose-600 ring-2 ring-rose-400/60"
                        : "w-3.5 h-3.5 bg-teal-600/90 hover:bg-teal-500"
                    }`}
                  />
                  {/* Hover Label Tooltip */}
                  <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full mb-1.5 whitespace-nowrap px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold shadow-lg z-20">
                    {z.labelAr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Zone Quick Buttons & Summary */}
        <div className="md:col-span-7 space-y-3">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
            المناطق التشريحية ({view === "front" ? "الواجهة الأمامية" : "الواجهة الخلفية"}):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {visibleZones.map((z) => {
              const active = selectedZones.includes(z.labelAr);
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => onToggleZone(z.labelAr, z.labelEn)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-400"
                  }`}
                >
                  {active ? "● " : "+ "}
                  {z.labelAr}
                </button>
              );
            })}
          </div>

          {selectedZones.length > 0 ? (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-800 dark:text-rose-300">
              المواضع المحددة للفحص: {selectedZones.join(" • ")}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400">
              لم يتم تحديد مواضع بعد — اضغط على أي نقطة خضراء على المجسم أو على اسم المنطقة.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
