"use client";

import React, { useState } from "react";
import { FileCheck2, FileText, Printer, ShieldAlert } from "lucide-react";
import type { HospitalSettings, Patient, StaffMember } from "@/types/his";
import { Modal, btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/ui/UiKit";
import { HospitalLogo } from "@/components/brand/HospitalLogo";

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
      subtitle="تقرير طبي رسمي • شهادة إجازة مرضية • إقرار موافقة على عملية/إجراء"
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

        {/* Printable Official Document */}
        <div className="print-container bg-white text-slate-900 border-2 border-slate-200 rounded-2xl p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-teal-700">
            <div className="flex items-center gap-3">
              <HospitalLogo variant="mark" className="w-14 h-14 p-1" />
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">{settings.nameAr}</h2>
                <p className="text-xs font-bold text-teal-700">{settings.nameEn}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{settings.address}</p>
              </div>
            </div>
            <div className="text-left text-xs text-slate-600">
              <p className="font-extrabold text-teal-800 text-sm">{docTitles[docKind].ar}</p>
              <p className="font-semibold text-slate-500">{docTitles[docKind].en}</p>
              <p className="font-mono mt-1">Date: {date}</p>
            </div>
          </div>

          {/* Patient Box */}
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
              <span className="text-slate-500 block">الرقم القومي</span>
              <strong className="font-mono text-slate-900">{patient.nationalId}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">السن / النوع</span>
              <strong className="text-slate-900">
                {patient.age} سنة • {patient.gender === "male" ? "ذكر" : "أنثى"}
              </strong>
            </div>
          </div>

          {/* Body per Document Kind */}
          {docKind === "medical_report" && (
            <div className="space-y-3 text-sm leading-relaxed text-slate-800">
              <p>
                <strong>التشخيص الطبي:</strong>{" "}
                <span className="font-mono font-bold text-teal-800">{icd10Code}</span> —{" "}
                {diagnosisAr} {diagnosisEn ? `(${diagnosisEn})` : ""}
              </p>
              <p>{customSummary}</p>
              {treatmentPlan && (
                <p>
                  <strong>التوصيات وخطة العلاج:</strong> {treatmentPlan}
                </p>
              )}
              <p className="text-xs text-slate-500 pt-2">
                صدر هذا التقرير بناءً على طلب المريض لتقديمه لمن يهمه الأمر.
              </p>
            </div>
          )}

          {docKind === "sick_leave" && (
            <div className="space-y-4 text-sm leading-loose text-slate-800">
              <p>
                يشهد <strong>{settings.nameAr}</strong> بأن السيد/ة{" "}
                <strong>{patient.fullName}</strong> قد حضر/ت للعيادة بتاريخ{" "}
                <strong className="font-mono">{date}</strong> وتم توقيع الكشف الطبي عليه/ها وتشخيص
                الحالة كالتالي: <strong>{diagnosisAr}</strong>{" "}
                {icd10Code ? `(${icd10Code})` : ""}.
              </p>
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-center">
                <p className="text-xs font-bold text-teal-800">التوصية الطبية بالراحة المرضية</p>
                <p className="text-xl font-black text-teal-950 mt-1">
                  إجازة مرضية لمدة ({sickDays}) {sickDays === 1 ? "يوم واحد" : sickDays === 2 ? "يومين" : "أيام"} تبدأ من تاريخ {date}
                </p>
              </div>
              <p className="text-xs text-slate-500">
                مع تمنياتنا بالشفاء العاجل — هذه الشهادة معتمدة بختم المستشفى وتوقيع الطبيب المعالج.
              </p>
            </div>
          )}

          {docKind === "consent" && (
            <div className="space-y-3 text-sm leading-relaxed text-slate-800">
              <p>
                أقر أنا المريض / ولي الأمر الموقع أدناه بأني قد تلقيت شرحاً وافياً ومفهوماً من الطبيب
                المعالج <strong>{doctor?.name}</strong> حول طبيعة الإجراء الطبي / الجراحي المطلوب:
              </p>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 font-extrabold text-amber-950 text-center">
                {procedureTitle}
              </div>
              <p>
                وقد تم توضيح الفوائد المتوقعة، البدائل العلاجية، والمضاعفات المحتملة، وبناءً عليه أوافق
                بمحض إرادتي على إجراء التدخل الطبي والتخدير اللازم وفقاً للأصول الطبية المتعارف عليها.
              </p>
              <div className="grid grid-cols-2 gap-6 pt-6 text-xs text-center">
                <div className="border-t border-slate-400 pt-2">
                  <p className="font-bold text-slate-800">توقيع المريض أو ولي الأمر</p>
                  <p className="text-slate-400 mt-1">الاسم / الرقم القومي / التاريخ</p>
                </div>
                <div className="border-t border-slate-400 pt-2">
                  <p className="font-bold text-slate-800">توقيع الشاهد / التمريض</p>
                  <p className="text-slate-400 mt-1">الاسم / التوقيع</p>
                </div>
              </div>
            </div>
          )}

          {/* Footer Signature */}
          <div className="pt-6 mt-4 border-t border-slate-200 flex items-end justify-between text-xs text-slate-500">
            <div>
              <p>ترخيص وزارة الصحة: {settings.licenseNumber}</p>
              <p>الخط الساخن: {settings.hotline} • هاتف: {settings.phone}</p>
            </div>
            <div className="text-center">
              <p className="font-bold text-slate-900">{doctor?.name}</p>
              <p className="text-[11px] text-slate-500">{doctor?.jobTitle}</p>
              <p className="text-[11px] text-slate-400 mt-3 border-t border-slate-300 pt-1 px-6">
                توقيع الطبيب وختم المستشفى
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
            طباعة المستند الآن
          </button>
        </div>
      </div>
    </Modal>
  );
}
