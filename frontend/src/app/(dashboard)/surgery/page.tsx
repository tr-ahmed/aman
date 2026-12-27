"use client";

import React, { useState } from "react";
import { CheckSquare, Clock, FileText, Plus, Printer, Scissors, ShieldCheck } from "lucide-react";
import { todayStr, useHis } from "@/store/HisContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import type { SurgeryCase } from "@/types/his";
import { OfficialHospitalForm } from "@/components/print/OfficialHospitalForm";
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

const CHECKLIST_LABELS: Record<keyof SurgeryCase["preOpChecklist"], string> = {
  consentSigned: "توقيع إقرار الموافقة الجراحية (Consent)",
  fastingConfirmed: "تأكيد صيام المريض 8 ساعات (NPO)",
  labsReviewed: "مراجعة تحاليل السيولة وصورة الدم",
  siteMarked: "تحديد وتعليم موضع الجراحة (Site Marked)",
  anesthesiaCleared: "موافقة وتقييم طبيب التخدير",
  bloodTyped: "تجهيز فصيلة الدم والاحتياطي",
};

export default function SurgeryPage() {
  const { state, scheduleSurgery, updateSurgeryStatus, toggleSurgeryChecklist } = useHis();
  const [modalOpen, setModalOpen] = useState(false);
  const [postOpCase, setPostOpCase] = useState<SurgeryCase | null>(null);
  const [postOpNotesText, setPostOpNotesText] = useState("");

  const surgeons = state.staff.filter((s) => s.role === "doctor");
  const orDefaultFee = state.departments.find((d) => d.type === "or")?.defaultFee ?? 12000;
  const [form, setForm] = useState({
    patientId: state.patients[0]?.id ?? "",
    procedureName: "",
    orRoom: "OR-1 (العظام)",
    surgeonId: surgeons[0]?.id ?? "",
    anesthesiologistName: "د. رامي التهامي",
    scheduledDate: todayStr(),
    scheduledTime: "05:30 م",
    durationMinutes: 60,
    priority: "elective" as SurgeryCase["priority"],
    estimatedFee: orDefaultFee,
  });

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.procedureName.trim()) return;
    scheduleSurgery(form);
    setModalOpen(false);
    setForm((f) => ({ ...f, procedureName: "" }));
  };

  const openPostOp = (srg: SurgeryCase) => {
    setPostOpCase(srg);
    setPostOpNotesText(
      srg.postOpNotes ??
        "تمت العملية بنجاح بدون مضاعفات، فقدان الدم في المعدل الطبيعي، المريض نقل لغرفة الإفاقة بحالة مستقرة."
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="غرف العمليات والجراحة (Operating Rooms — OR)"
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            حجز عملية جراحية جديدة
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard title="عمليات مجدولة اليوم" value={state.surgeries.length} icon={Scissors} tone="indigo" />
        <StatCard
          title="تجهيز ما قبل العملية"
          value={state.surgeries.filter((s) => s.status === "pre_op").length}
          icon={ShieldCheck}
          tone="amber"
        />
        <StatCard
          title="داخل غرف العمليات الآن"
          value={state.surgeries.filter((s) => s.status === "in_progress").length}
          icon={Clock}
          tone="rose"
        />
        <StatCard
          title="عمليات مكتملة"
          value={state.surgeries.filter((s) => s.status === "completed").length}
          icon={CheckSquare}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {state.surgeries.map((srg) => {
          const patient = state.patients.find((p) => p.id === srg.patientId);
          const surgeon = state.staff.find((s) => s.id === srg.surgeonId);
          const checks = Object.values(srg.preOpChecklist);
          const doneCount = checks.filter(Boolean).length;
          const pct = Math.round((doneCount / checks.length) * 100);

          return (
            <Card key={srg.id}>
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-lg">
                        {srg.surgeryNumber}
                      </span>
                      <Badge variant="slate">{srg.orRoom}</Badge>
                      <Badge
                        variant={
                          srg.priority === "emergency"
                            ? "rose"
                            : srg.priority === "urgent"
                              ? "amber"
                              : "teal"
                        }
                      >
                        {srg.priority === "emergency"
                          ? "طارئة"
                          : srg.priority === "urgent"
                            ? "عاجلة"
                            : "مجدولة"}
                      </Badge>
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 mt-2">
                      {srg.procedureName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      المريض: <strong className="text-slate-800 dark:text-slate-200">{patient?.fullName}</strong> (
                      {patient?.mrn}) • الجراح: <strong className="text-slate-800 dark:text-slate-200">{surgeon?.name}</strong>{" "}
                      • التخدير: {srg.anesthesiologistName}
                    </p>
                  </div>

                  <select
                    value={srg.status}
                    onChange={(e) =>
                      updateSurgeryStatus(srg.id, e.target.value as SurgeryCase["status"])
                    }
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value="scheduled">مجدولة</option>
                    <option value="pre_op">تجهيز ما قبل العملية</option>
                    <option value="in_progress">داخل غرفة العمليات</option>
                    <option value="recovery">غرفة الإفاقة</option>
                    <option value="completed">مكتملة (إصدار فاتورة)</option>
                    <option value="cancelled">ملغاة</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-700 dark:text-slate-300">
                    الموعد: <strong className="font-mono">{srg.scheduledDate}</strong> الساعة{" "}
                    <strong>{srg.scheduledTime}</strong> ({srg.durationMinutes} دقيقة)
                  </span>
                  <span className="font-extrabold text-teal-700 dark:text-teal-400">
                    التكلفة التقديرية: {srg.estimatedFee.toLocaleString("en-US")}{" "}
                    {state.settings.currency}
                  </span>
                </div>

                {/* WHO Pre-Op Checklist */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-700 dark:text-slate-300">
                      قائمة الأمان قبل الجراحة (WHO Safety Checklist)
                    </span>
                    <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                      {doneCount}/{checks.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        pct === 100 ? "bg-emerald-500" : "bg-teal-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                    {(Object.keys(CHECKLIST_LABELS) as (keyof SurgeryCase["preOpChecklist"])[]).map(
                      (key) => (
                        <label
                          key={key}
                          className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer transition ${
                            srg.preOpChecklist[key]
                              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 font-bold"
                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={srg.preOpChecklist[key]}
                            onChange={() => toggleSurgeryChecklist(srg.id, key)}
                            className="accent-emerald-600 w-3.5 h-3.5"
                          />
                          <span>{CHECKLIST_LABELS[key]}</span>
                        </label>
                      )
                    )}
                  </div>
                </div>

                {/* Post-Op Notes Display & Button */}
                {srg.postOpNotes && (
                  <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs">
                    <p className="font-bold text-emerald-900 dark:text-emerald-300 mb-1">
                      تقرير ما بعد العملية (Post-Op Notes):
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">{srg.postOpNotes}</p>
                  </div>
                )}

                <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openPostOp(srg)}
                    className={btnSecondary}
                  >
                    <FileText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    {srg.postOpNotes ? "تعديل تقرير ما بعد العملية" : "كتابة تقرير ما بعد العملية واعتمادها"}
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Schedule Surgery Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="حجز غرفة عمليات وجدولة جراحة"
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <SmartPatientPicker
                value={form.patientId}
                onChange={(patientId) => setForm({ ...form, patientId })}
              />
            </div>
            <div>
              <label className={labelCls}>غرفة العمليات</label>
              <select
                value={form.orRoom}
                onChange={(e) => setForm({ ...form, orRoom: e.target.value })}
                className={inputCls}
              >
                <option value="OR-1 (العظام)">OR-1 (العظام)</option>
                <option value="OR-2 (الجراحة العامة)">OR-2 (الجراحة العامة)</option>
                <option value="OR-3 (النساء والتوليد)">OR-3 (النساء والتوليد)</option>
                <option value="OR-4 (الطوارئ والقلب)">OR-4 (الطوارئ والقلب)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>اسم العملية الجراحية *</label>
              <input
                required
                value={form.procedureName}
                onChange={(e) => setForm({ ...form, procedureName: e.target.value })}
                placeholder="مثال: استئصال الزائدة الدودية بالمنظار (Laparoscopic Appendectomy)"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>الجراح الرئيسي</label>
              <select
                value={form.surgeonId}
                onChange={(e) => setForm({ ...form, surgeonId: e.target.value })}
                className={inputCls}
              >
                {surgeons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>استشاري التخدير</label>
              <input
                value={form.anesthesiologistName}
                onChange={(e) => setForm({ ...form, anesthesiologistName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>تاريخ العملية</label>
              <input
                type="date"
                value={form.scheduledDate}
                onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>الساعة</label>
              <input
                value={form.scheduledTime}
                onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>الأولوية</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as SurgeryCase["priority"] })}
                className={inputCls}
              >
                <option value="elective">مجدولة (Elective)</option>
                <option value="urgent">عاجلة (Urgent)</option>
                <option value="emergency">طارئة (Emergency)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>التكلفة التقديرية ({state.settings.currency})</label>
              <input
                type="number"
                value={form.estimatedFee}
                onChange={(e) => setForm({ ...form, estimatedFee: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              حفظ وجدولة العملية
            </button>
          </div>
        </form>
      </Modal>

      {/* Post-Op Notes Modal + A4 Printable Operative Report */}
      <Modal
        open={Boolean(postOpCase)}
        onClose={() => setPostOpCase(null)}
        title={`تقرير العملية الجراحية الرسمي (A4) — ${postOpCase?.surgeryNumber ?? ""}`}
        subtitle={postOpCase?.procedureName}
        maxWidth="max-w-3xl"
      >
        {postOpCase && (
          <div className="space-y-4">
            <div className="no-print">
              <label className={labelCls}>ملاحظات الجراح وتفاصيل ما بعد العملية (Post-Operative Report)</label>
              <textarea
                rows={3}
                value={postOpNotesText}
                onChange={(e) => setPostOpNotesText(e.target.value)}
                className={inputCls}
              />
            </div>

            <OfficialHospitalForm
              settings={state.settings}
              titleAr="تقرير العملية الجراحية الرسمي"
              titleEn="OPERATIVE & POST-OP REPORT FORM"
              formCode="F-AMN-031"
              patientName={state.patients.find((p) => p.id === postOpCase.patientId)?.fullName}
              patientMrn={state.patients.find((p) => p.id === postOpCase.patientId)?.mrn}
              originalCopyLabel="الأصل : غرف العمليات (OR)"
              patientCopyLabel="الصورة : بملف المريض"
              signatures={[
                {
                  titleEn: "Lead Surgeon",
                  titleAr: "الجراح الرئيسي",
                  name: state.staff.find((s) => s.id === postOpCase.surgeonId)?.name,
                  showTime: true,
                },
                {
                  titleEn: "Anesthesiologist",
                  titleAr: "استشاري التخدير",
                  name: postOpCase.anesthesiologistName,
                  showSignatureLine: true,
                },
                { titleEn: "OR Head Nurse", titleAr: "مشرفة العمليات", showTime: true },
              ]}
            >
              <div className="border border-slate-900 p-2.5 space-y-1.5 text-[11px]" dir="ltr">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1.5">
                  <div className="flex items-baseline gap-1">
                    <span className="font-bold shrink-0">OR No.:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center font-bold">
                      {postOpCase.surgeryNumber}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-bold shrink-0">Room:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 text-center">
                      {postOpCase.orRoom}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-bold shrink-0">Date:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center">
                      {postOpCase.scheduledDate}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-bold shrink-0">Time:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center">
                      {postOpCase.scheduledTime}
                    </span>
                  </div>
                </div>
                <div className="flex items-baseline gap-2 pt-0.5">
                  <span className="font-extrabold shrink-0">Procedure:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-bold text-right" dir="rtl">
                    {postOpCase.procedureName}
                  </span>
                </div>
              </div>

              <div className="border border-slate-900 p-3 space-y-2 text-xs leading-relaxed">
                <p>
                  <strong>قائمة الأمان الجراحي (WHO Safety Checklist):</strong> تم استيفاء{" "}
                  <strong className="font-mono">
                    {Object.values(postOpCase.preOpChecklist).filter(Boolean).length} / 6
                  </strong>{" "}
                  بنود سلامة قبل الجراحة.
                </p>
                <p>
                  <strong>تقرير الجراح وملاحظات ما بعد العملية:</strong> {postOpNotesText}
                </p>
              </div>
            </OfficialHospitalForm>

            <div className="flex flex-wrap justify-end gap-2 no-print">
              <button type="button" onClick={() => setPostOpCase(null)} className={btnSecondary}>
                إلغاء
              </button>
              <button type="button" onClick={() => window.print()} className={btnSecondary}>
                <Printer className="w-4 h-4 text-teal-600" />
                طباعة تقرير العملية (A4)
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSurgeryStatus(postOpCase.id, "recovery", postOpNotesText.trim());
                  setPostOpCase(null);
                }}
                className={btnSecondary}
              >
                حفظ وتحويل للإفاقة
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSurgeryStatus(postOpCase.id, "completed", postOpNotesText.trim());
                  setPostOpCase(null);
                }}
                className={btnPrimary}
              >
                <CheckSquare className="w-4 h-4" />
                اعتماد اكتمال العملية وإصدار الفاتورة
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
