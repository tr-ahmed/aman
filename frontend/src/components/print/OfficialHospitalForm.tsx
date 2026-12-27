"use client";

import React from "react";
import type { HospitalSettings } from "@/types/his";
import { HospitalLogo } from "@/components/brand/HospitalLogo";

export interface OfficialFormSignature {
  titleEn: string;
  titleAr?: string;
  name?: string;
  showTime?: boolean;
  showSignatureLine?: boolean;
}

export function OfficialHospitalForm({
  settings,
  titleAr,
  titleEn,
  formCode,
  issueNo = "4/3",
  orientation = "portrait",
  patientName,
  patientMrn,
  stickerPrimaryLabel = "اسم المريض رباعي:",
  stickerSecondaryLabel = "الرقم الطبي الموحد:",
  originalCopyLabel = "الأصل : القسم المختص",
  patientCopyLabel = "الصورة : بملف المريض",
  signatures,
  children,
}: {
  settings: HospitalSettings;
  titleAr: string;
  titleEn: string;
  formCode: string;
  issueNo?: string;
  orientation?: "portrait" | "landscape";
  patientName?: string;
  patientMrn?: string;
  stickerPrimaryLabel?: string;
  stickerSecondaryLabel?: string;
  originalCopyLabel?: string;
  patientCopyLabel?: string;
  signatures?: [OfficialFormSignature, OfficialFormSignature, OfficialFormSignature];
  children: React.ReactNode;
}) {
  const defaultSignatures: [OfficialFormSignature, OfficialFormSignature, OfficialFormSignature] =
    signatures ?? [
      { titleEn: "Ordering Physician", titleAr: "الطبيب المعالج", showTime: true },
      { titleEn: "Reviewed By", titleAr: "المراجعة والاعتماد", showSignatureLine: true },
      { titleEn: "Department Head", titleAr: "رئيس القسم", showTime: true },
    ];

  return (
    <div
      dir="rtl"
      data-orientation={orientation}
      className={`print-container bg-white text-slate-950 border-[1.5px] border-slate-900 ${
        orientation === "landscape" ? "p-3.5 sm:p-4 text-[10.5px]" : "p-4 sm:p-5 text-[11px]"
      } leading-snug font-sans select-text`}
    >
      <style>{`@media print { @page { size: A4 ${orientation}; margin: 0; } }`}</style>
      {/* 1. Official 3-Column MOH / GAHAR Hospital Header */}
      <div className="grid grid-cols-12 items-center gap-2 pb-2.5 border-b-[1.5px] border-slate-900">
        {/* Right: Authority & Hospital Name */}
        <div className="col-span-5 text-right space-y-0.5">
          <p className="text-[11px] font-bold text-slate-800">وزارة الصحة والسكان</p>
          <p className="text-[11px] font-bold text-slate-700">{settings.address}</p>
          <p className="text-sm font-black text-slate-950">{settings.nameAr}</p>
        </div>

        {/* Center: Official Logo */}
        <div className="col-span-2 flex flex-col items-center justify-center text-center">
          <HospitalLogo variant="mark" className="w-12 h-12" />
          <p className="text-[9px] font-extrabold text-slate-700 mt-0.5 leading-tight">
            {settings.nameAr}
          </p>
        </div>

        {/* Left: Patient Identification Sticker Box */}
        <div className="col-span-5">
          <div className="border border-slate-900 rounded-sm p-2 space-y-1 bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-dotted border-slate-400 pb-0.5">
              <span className="text-[10px] font-bold text-slate-600 shrink-0">
                {stickerPrimaryLabel}
              </span>
              <span className="font-extrabold text-[11px] text-slate-950 truncate">
                {patientName || "........................................"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-600 shrink-0">
                {stickerSecondaryLabel}
              </span>
              <span className="font-mono font-extrabold text-[11px] text-slate-950" dir="ltr">
                {patientMrn || "........................"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Official Rounded Double-Title Banner */}
      <div className="my-2.5 py-1.5 px-4 rounded-md border-[1.5px] border-slate-900 bg-slate-50/70 text-center">
        <h2 className="text-sm sm:text-base font-black text-slate-950 leading-tight">
          {titleAr}
        </h2>
        <p className="text-[10px] font-extrabold tracking-wider text-slate-700 uppercase mt-0.5" dir="ltr">
          {titleEn}
        </p>
      </div>

      {/* 3. Main Form Body */}
      <div className="space-y-3">{children}</div>

      {/* 4. Official 3-Column Signatures & Distribution Footer */}
      <div className="mt-6 pt-3">
        <div className="grid grid-cols-3 gap-4 text-center">
          {defaultSignatures.map((sig, idx) => (
            <div key={idx} className="space-y-1.5">
              <p className="font-extrabold text-[11px] text-slate-950" dir="ltr">
                {sig.titleEn}
              </p>
              {sig.titleAr && (
                <p className="text-[10px] font-bold text-slate-600 -mt-1">{sig.titleAr}</p>
              )}
              <div className="pt-2 border-b border-dotted border-slate-700 min-h-[22px] font-bold text-slate-900 text-[11px]">
                {sig.name ?? ""}
              </div>
              {sig.showTime && (
                <p className="text-[10px] text-slate-700" dir="ltr">
                  Time: ............................
                </p>
              )}
              {sig.showSignatureLine && (
                <p className="text-[10px] text-slate-700" dir="ltr">
                  Signature: ........................
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Copy Distribution Line */}
        <div className="mt-4 flex items-center justify-between text-[10px] font-bold text-slate-800">
          <span>{originalCopyLabel}</span>
          <span>{patientCopyLabel}</span>
        </div>
      </div>

      {/* 5. Standardized GAHAR Footer Bar */}
      <div className="mt-3 pt-1.5 border-t-[1.5px] border-slate-900 flex items-center justify-between text-[10px] font-bold text-slate-800">
        <span className="font-mono" dir="ltr">
          {formCode}
        </span>
        <span>الصفحة 1 من 1</span>
        <span className="font-mono" dir="ltr">
          Issue No / Review No: {issueNo}
        </span>
      </div>
    </div>
  );
}
