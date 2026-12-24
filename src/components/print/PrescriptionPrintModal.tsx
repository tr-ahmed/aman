"use client";

import React from "react";
import { Printer } from "lucide-react";
import type { HospitalSettings, Patient, PrescriptionItem, StaffMember } from "@/types/his";
import { Modal, btnPrimary, btnSecondary } from "@/components/ui/UiKit";
import { OfficialHospitalForm } from "@/components/print/OfficialHospitalForm";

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
      title="معاينة وطباعة الروشتة الطبية الرسمية (MEDICAL PRESCRIPTION — A4)"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <OfficialHospitalForm
          settings={settings}
          titleAr="تذكرة صرف دواء / روشتة طبية"
          titleEn="OUTPATIENT MEDICAL PRESCRIPTION FORM"
          formCode="F-AMN-010"
          patientName={patient.fullName}
          patientMrn={patient.mrn}
          originalCopyLabel="الأصل : الصيدلية / المريض"
          patientCopyLabel="الصورة : بملف المريض"
          signatures={[
            { titleEn: "Ordering Physician", titleAr: "الطبيب المعالج", name: doctor?.name, showTime: true },
            { titleEn: "Dispensed By", titleAr: "الصيدلي المختص", showSignatureLine: true },
            { titleEn: "Patient / Receiver", titleAr: "استلام المريض", showSignatureLine: true },
          ]}
        >
          {/* Patient & Visit Dotted Box */}
          <div className="border border-slate-900 p-2.5 space-y-1.5 text-[11px]" dir="ltr">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1.5">
              <div className="flex items-baseline gap-1">
                <span className="font-bold shrink-0">Date of Birth:</span>
                <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center">
                  {patient.dateOfBirth}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-bold shrink-0">Age / Sex:</span>
                <span className="flex-1 border-b border-dotted border-slate-700 text-center font-bold">
                  {patient.age}Y / {patient.gender === "male" ? "Male" : "Female"}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-bold shrink-0">Date:</span>
                <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center">
                  {date}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-bold shrink-0">Phone:</span>
                <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center">
                  {patient.phone}
                </span>
              </div>
            </div>
            <div className="flex items-baseline gap-2 pt-0.5">
              <span className="font-extrabold shrink-0">Diagnosis / ICD-10:</span>
              <span className="flex-1 border-b border-dotted border-slate-700 font-bold">
                {icd10Code ? `[${icd10Code}] ` : ""}
                {diagnosisAr} {diagnosisEn ? `— ${diagnosisEn}` : ""}
              </span>
            </div>
          </div>

          {/* Official Rx Table */}
          <div dir="ltr" className="pt-1">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-2xl font-serif font-black text-slate-950">R/</span>
              <span className="text-[10px] font-bold text-slate-600">
                Prescribed Medications ({prescriptions.length})
              </span>
            </div>
            <table className="w-full border border-slate-900 text-left text-[11px]">
              <thead className="bg-slate-100 border-b border-slate-900 font-extrabold">
                <tr>
                  <th className="py-1.5 px-2 border-r border-slate-900 w-8 text-center">#</th>
                  <th className="py-1.5 px-2 border-r border-slate-900">Medication / Generic</th>
                  <th className="py-1.5 px-2 border-r border-slate-900">Dosage & Frequency</th>
                  <th className="py-1.5 px-2 border-r border-slate-900 w-20 text-center">Duration</th>
                  <th className="py-1.5 px-2">Instructions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {prescriptions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500 italic">
                      No medications prescribed.
                    </td>
                  </tr>
                ) : (
                  prescriptions.map((rx, idx) => (
                    <tr key={rx.id}>
                      <td className="py-2 px-2 border-r border-slate-900 text-center font-mono font-bold">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-900">
                        <p className="font-extrabold text-slate-950">{rx.drugName}</p>
                        <p className="text-[10px] text-slate-600">{rx.genericName}</p>
                      </td>
                      <td className="py-2 px-2 border-r border-slate-900 font-bold">
                        {rx.dosage} • {rx.frequency} ({rx.route})
                      </td>
                      <td className="py-2 px-2 border-r border-slate-900 text-center font-mono font-bold">
                        {rx.duration}
                      </td>
                      <td className="py-2 px-2">{rx.instructions}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Clinical Instructions & Follow-up */}
          <div className="border border-slate-900 p-2.5 space-y-1.5 text-[11px]">
            <div className="flex items-baseline gap-2">
              <span className="font-extrabold shrink-0">تعليمات وتوصيات الطبيب:</span>
              <span className="flex-1 border-b border-dotted border-slate-700 font-medium">
                {treatmentPlan || "الالتزام بمواعيد الجرعات ومراجعة العيادة عند اللزوم."}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-extrabold shrink-0">موعد المتابعة القادمة (Follow-up Date):</span>
              <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold">
                {followUpDate || "................................"}
              </span>
            </div>
          </div>
        </OfficialHospitalForm>

        <div className="flex justify-end gap-2 no-print">
          <button type="button" onClick={onClose} className={btnSecondary}>
            إغلاق
          </button>
          <button type="button" onClick={() => window.print()} className={btnPrimary}>
            <Printer className="w-4 h-4" />
            طباعة الروشتة الرسمية (A4)
          </button>
        </div>
      </div>
    </Modal>
  );
}
