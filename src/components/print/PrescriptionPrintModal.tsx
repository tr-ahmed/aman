"use client";

import React from "react";
import { Printer } from "lucide-react";
import type { HospitalSettings, Patient, PrescriptionItem, StaffMember } from "@/types/his";
import { Modal, btnPrimary, btnSecondary } from "@/components/ui/UiKit";
import { HospitalLogo } from "@/components/brand/HospitalLogo";

export function PrescriptionPrintModal({
  open,
  onClose,
  settings,
  patient,
  doctor,
  diagnosisEn,
  diagnosisAr,
  icd10Code,
  prescriptions,
  treatmentPlan,
  followUpDate,
  date,
}: {
  open: boolean;
  onClose: () => void;
  settings: HospitalSettings;
  patient?: Patient;
  doctor?: StaffMember;
  diagnosisEn: string;
  diagnosisAr: string;
  icd10Code: string;
  prescriptions: PrescriptionItem[];
  treatmentPlan: string;
  followUpDate?: string;
  date: string;
}) {
  if (!open || !patient) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="معاينة وطباعة الروشتة الإلكترونية (E-Prescription)"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Print paper stays crisp white for official paper preview & printing */}
        <div className="print-container bg-white text-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-5 shadow-sm">
          {/* Hospital Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-teal-700">
            <div className="flex items-center gap-3">
              <HospitalLogo variant="mark" className="w-14 h-14 p-1.5" />
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">{settings.nameAr}</h2>
                <p className="text-xs font-bold text-teal-700">{settings.nameEn}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{settings.address}</p>
              </div>
            </div>
            <div className="text-left text-xs text-slate-600">
              <p className="font-extrabold text-slate-900">{doctor?.name}</p>
              <p>{doctor?.jobTitle}</p>
              <p className="font-mono mt-1">Hotline: {settings.hotline}</p>
            </div>
          </div>

          {/* Patient Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block">اسم المريض</span>
              <strong className="text-slate-900">{patient.fullName}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">رقم الملف (MRN)</span>
              <strong className="font-mono text-teal-800">{patient.mrn}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">السن / النوع</span>
              <strong className="text-slate-900">
                {patient.age} سنة • {patient.gender === "male" ? "ذكر" : "أنثى"}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">التاريخ</span>
              <strong className="font-mono text-slate-900">{date}</strong>
            </div>
          </div>

          {/* Diagnosis */}
          {(diagnosisEn || diagnosisAr) && (
            <div className="text-xs flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-500">التشخيص (Diagnosis):</span>
              {icd10Code && (
                <span className="font-mono font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                  {icd10Code}
                </span>
              )}
              <span className="font-bold text-slate-900">
                {diagnosisAr} {diagnosisEn ? `— ${diagnosisEn}` : ""}
              </span>
            </div>
          )}

          {/* Rx Body (English LTR) */}
          <div className="border-t border-slate-200 pt-4" dir="ltr">
            <p className="text-3xl font-serif font-black text-teal-700 mb-3">R/</p>
            {prescriptions.length === 0 ? (
              <p className="text-sm text-slate-400 italic">No medications prescribed.</p>
            ) : (
              <div className="space-y-3">
                {prescriptions.map((rx, idx) => (
                  <div
                    key={rx.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">
                        {idx + 1}. {rx.drugName}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          ({rx.genericName})
                        </span>
                      </p>
                      <p className="text-xs text-teal-800 font-semibold mt-1">
                        {rx.dosage} • {rx.frequency} • {rx.route} — {rx.instructions}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono font-bold text-slate-700 shrink-0">
                      {rx.duration}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notes & Follow-up */}
          {(treatmentPlan || followUpDate) && (
            <div className="border-t border-slate-200 pt-3 text-xs space-y-1">
              {treatmentPlan && (
                <p className="text-slate-700">
                  <strong>تعليمات الطبيب:</strong> {treatmentPlan}
                </p>
              )}
              {followUpDate && (
                <p className="text-teal-800 font-bold">
                  موعد الاستشارة / المتابعة القادمة: <span className="font-mono">{followUpDate}</span>
                </p>
              )}
            </div>
          )}

          {/* Footer Signature */}
          <div className="pt-6 mt-4 border-t border-slate-200 flex items-end justify-between text-xs text-slate-500">
            <div>
              <p>ترخيص وزارة الصحة: {settings.licenseNumber}</p>
              <p>هاتف المستشفى: {settings.phone}</p>
            </div>
            <div className="text-center">
              <p className="font-bold text-slate-900">{doctor?.name}</p>
              <p className="text-[11px] text-slate-400 mt-3 border-t border-slate-300 pt-1 px-6">
                توقيع وختم الطبيب المعالج
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 no-print">
          <button type="button" onClick={onClose} className={btnSecondary}>
            إغلاق
          </button>
          <button type="button" onClick={() => window.print()} className={btnPrimary}>
            <Printer className="w-4 h-4" />
            طباعة الروشتة الآن
          </button>
        </div>
      </div>
    </Modal>
  );
}
