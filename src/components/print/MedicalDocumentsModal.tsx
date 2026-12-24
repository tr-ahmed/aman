"use client";

import React, { useState } from "react";
import { FileCheck2, FileText, Printer, ShieldAlert } from "lucide-react";
import type { HospitalSettings, Patient, StaffMember } from "@/types/his";
import { Modal, btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/ui/UiKit";
import { OfficialHospitalForm } from "@/components/print/OfficialHospitalForm";

type DocKind = "medical_report" | "sick_leave" | "consent";

export function MedicalDocumentsModal({
  open,
  onClose,
  settings,
  patient,
  doctor,
  diagnosisAr,
  diagnosisEn,
  icd10Code,
  treatmentPlan,
  date,
}: {
  open: boolean;
  onClose: () => void;
  settings: HospitalSettings;
  patient?: Patient;
  doctor?: StaffMember;
  diagnosisAr: string;
  diagnosisEn: string;
  icd10Code: string;
  treatmentPlan: string;
  date: string;
}) {
  const [docKind, setDocKind] = useState<DocKind>("medical_report");
  const [sickDays, setSickDays] = useState(3);
  const [procedureTitle, setProcedureTitle] = useState("إجراء طبي / تدخل جراحي");
  const [customSummary, setCustomSummary] = useState(
    "تم توقيع الكشف الطبي الإكلينيكي على المريض المذكور أعلاه، وتبين معاناته من الحالة الموضحة بالتشخيص، وتم وصف العلاج اللازم مع التوصية بالمتابعة."
  );

  if (!open || !patient) return null;

  const docTitles: Record<DocKind, { ar: string; en: string }> = {
    medical_report: { ar: "تقرير طبي رسمي", en: "Official Medical Report" },
    sick_leave: { ar: "شهادة إجازة مرضية", en: "Medical Sick Leave Certificate" },
    consent: { ar: "إقرار موافقة مستنيرة على إجراء طبي", en: "Informed Procedural Consent Form" },
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="المستندات والتقارير الطبية الرسمية (للطباعة)"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Document Type Switcher & Quick Controls (hidden on print) */}
        <div className="no-print space-y-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "medical_report", label: "تقرير طبي رسمي", icon: FileText },
              { id: "sick_leave", label: "شهادة إجازة مرضية", icon: FileCheck2 },
              { id: "consent", label: "إقرار موافقة على إجراء/عملية", icon: ShieldAlert },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDocKind(item.id as DocKind)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    docKind === item.id
                      ? "bg-teal-600 text-white shadow-xs"
                      : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {docKind === "sick_leave" && (
            <div className="max-w-xs">
              <label className={labelCls}>عدد أيام الراحة المرضية الموصى بها</label>
              <input
                type="number"
                min={1}
                max={60}
                value={sickDays}
                onChange={(e) => setSickDays(Number(e.target.value) || 1)}
                className={inputCls}
                dir="ltr"
              />
            </div>
          )}

          {docKind === "consent" && (
            <div>
              <label className={labelCls}>اسم الإجراء الطبي أو العملية الجراحية</label>
              <input
                value={procedureTitle}
                onChange={(e) => setProcedureTitle(e.target.value)}
                className={inputCls}
              />
            </div>
          )}

          {docKind === "medical_report" && (
            <div>
              <label className={labelCls}>ملخص التقرير الطبي (قابل للتعديل قبل الطباعة)</label>
              <textarea
                rows={2}
                value={customSummary}
                onChange={(e) => setCustomSummary(e.target.value)}
                className={inputCls}
              />
            </div>
          )}
        </div>

        {/* Printable Official Document (MOH / GAHAR Standardized A4 Layout) */}
        <OfficialHospitalForm
          settings={settings}
          titleAr={docTitles[docKind].ar}
          titleEn={docTitles[docKind].en}
          formCode={
            docKind === "medical_report"
              ? "F-AMN-015"
              : docKind === "sick_leave"
              ? "F-AMN-016"
              : "F-AMN-017"
          }
          patientName={patient.fullName}
          patientMrn={patient.mrn}
          originalCopyLabel="الأصل : للمريض / الجهة المختصة"
          patientCopyLabel="الصورة : بملف المريض"
          signatures={[
            { titleEn: "Attending Physician", titleAr: "الطبيب المعالج", name: doctor?.name, showTime: true },
            { titleEn: "Medical Director", titleAr: "المدير الطبي", showSignatureLine: true },
            { titleEn: "Patient / Guardian", titleAr: "المريض أو ولي الأمر", showSignatureLine: true },
          ]}
        >
          {/* Patient Demographics Dotted Box */}
          <div className="border border-slate-900 p-2.5 space-y-1.5 text-[11px]" dir="ltr">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1.5">
              <div className="flex items-baseline gap-1">
                <span className="font-bold shrink-0">National ID:</span>
                <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center">
                  {patient.nationalId}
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

          {/* Body per Document Kind */}
          {docKind === "medical_report" && (
            <div className="border border-slate-900 p-3.5 space-y-3 text-xs leading-relaxed text-slate-900">
              <p className="font-bold">{customSummary}</p>
              {treatmentPlan && (
                <p>
                  <strong>التوصيات وخطة العلاج:</strong> {treatmentPlan}
                </p>
              )}
              <p className="text-[11px] text-slate-700 pt-2 border-t border-dotted border-slate-400">
                صدر هذا التقرير بناءً على طلب المريض لتقديمه لمن يهمه الأمر دون أدنى مسؤولية على المستشفى.
              </p>
            </div>
          )}

          {docKind === "sick_leave" && (
            <div className="border border-slate-900 p-3.5 space-y-3 text-xs leading-loose text-slate-900">
              <p>
                يشهد <strong>{settings.nameAr}</strong> بأن السيد/ة{" "}
                <strong>{patient.fullName}</strong> قد حضر/ت للعيادة بتاريخ{" "}
                <strong className="font-mono">{date}</strong> وتم توقيع الكشف الطبي عليه/ها وتشخيص
                الحالة: <strong>{diagnosisAr}</strong> {icd10Code ? `(${icd10Code})` : ""}.
              </p>
              <div className="p-3 border-[1.5px] border-slate-900 bg-slate-50 text-center">
                <p className="text-[11px] font-bold">التوصية الطبية بالراحة المرضية (Recommended Sick Leave)</p>
                <p className="text-base font-black mt-1">
                  إجازة مرضية لمدة ({sickDays}) {sickDays === 1 ? "يوم واحد" : sickDays === 2 ? "يومين" : "أيام"} تبدأ من تاريخ {date}
                </p>
              </div>
            </div>
          )}

          {docKind === "consent" && (
            <div className="border border-slate-900 p-3.5 space-y-3 text-xs leading-relaxed text-slate-900">
              <p>
                أقر أنا المريض / ولي الأمر الموقع أدناه بأني قد تلقيت شرحاً وافياً ومفهوماً من الطبيب
                المعالج <strong>{doctor?.name}</strong> حول طبيعة الإجراء الطبي / الجراحي المطلوب:
              </p>
              <div className="p-2.5 border-[1.5px] border-slate-900 bg-slate-50 font-black text-center text-sm">
                {procedureTitle}
              </div>
              <p>
                وقد تم توضيح الفوائد المتوقعة، البدائل العلاجية، والمضاعفات المحتملة، وبناءً عليه أوافق
                بمحض إرادتي على إجراء التدخل الطبي والتخدير اللازم وفقاً للأصول الطبية المتعارف عليها.
              </p>
            </div>
          )}
        </OfficialHospitalForm>

        <div className="flex justify-end gap-2 no-print">
          <button type="button" onClick={onClose} className={btnSecondary}>
            إغلاق
          </button>
          <button type="button" onClick={() => window.print()} className={btnPrimary}>
            <Printer className="w-4 h-4" />
            طباعة المستند الآن
          </button>
        </div>
      </div>
    </Modal>
  );
}
