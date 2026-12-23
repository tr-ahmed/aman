"use client";

import React, { useState } from "react";
import { Activity, CalendarCheck, CheckCircle2, Dumbbell, Plus, TrendingDown } from "lucide-react";
import { useHis } from "@/store/HisContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import type { PhysioPlan } from "@/types/his";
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

export default function PhysiotherapyPage() {
  const { state, createPhysioPlan, recordPhysioSession } = useHis();

  const [newPlanOpen, setNewPlanOpen] = useState(false);
  const [sessionPlan, setSessionPlan] = useState<PhysioPlan | null>(null);

  const [planForm, setPlanForm] = useState({
    patientId: state.patients[0]?.id ?? "",
    referringDoctorId: state.staff.find((s) => s.role === "doctor")?.id ?? "",
    therapistName: "د. عمر خالد (أخصائي علاج طبيعي)",
    diagnosis: "",
    totalSessions: 10,
    sessionPrice: 280,
    nextSessionDate: "2026-12-26",
  });

  const [sessionForm, setSessionForm] = useState({
    modalities: "TENS + Ultrasound + Active ROM Exercises",
    painBefore: 5,
    painAfter: 3,
    notes: "استجابة ممتازة وتحسن ملحوظ في مدى الحركة.",
    nextSessionDate: "2026-12-28",
  });

  const activePlans = state.physioPlans.filter((p) => p.status === "active");
  const totalSessionsDone = state.physioPlans.reduce((s, p) => s + p.completedSessions, 0);

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.diagnosis.trim()) return;
    createPhysioPlan(planForm);
    setNewPlanOpen(false);
    setPlanForm((p) => ({ ...p, diagnosis: "" }));
  };

  const handleRecordSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionPlan) return;
    recordPhysioSession(sessionPlan.id, sessionForm);
    setSessionPlan(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="قسم العلاج الطبيعي والتأهيل الحركي (Physiotherapy & Rehab)"
        subtitle="إدارة برامج وجلسات التأهيل، تتبع تحسن مقياس الألم ومدى الحركة، والفوترة الآلية لكل جلسة"
        actions={
          <button type="button" onClick={() => setNewPlanOpen(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            فتح خطة تأهيل جديدة
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="خطط التأهيل النشطة" value={activePlans.length} icon={Dumbbell} tone="teal" />
        <StatCard title="إجمالي الجلسات المنفذة" value={totalSessionsDone} icon={CalendarCheck} tone="sky" />
        <StatCard
          title="خطط مكتملة بنجاح"
          value={state.physioPlans.filter((p) => p.status === "completed").length}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="متوسط انخفاض الألم"
          value="-42%"
          subtitle="حسب مقياس Pain Score"
          icon={TrendingDown}
          tone="indigo"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {state.physioPlans.map((plan) => {
          const pat = state.patients.find((p) => p.id === plan.patientId);
          const doc = state.staff.find((s) => s.id === plan.referringDoctorId);
          const progressPct = Math.min(
            100,
            Math.round((plan.completedSessions / Math.max(1, plan.totalSessions)) * 100)
          );

          return (
            <Card key={plan.id}>
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md">
                        {plan.planNumber}
                      </span>
                      <Badge variant={plan.status === "completed" ? "emerald" : "teal"}>
                        {plan.status === "completed" ? "مكتمل" : "خطة نشطة"}
                      </Badge>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">
                      {pat?.fullName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      محوّل من: {doc?.name} • المعالج: {plan.therapistName}
                    </p>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-extrabold font-mono text-teal-700 dark:text-teal-400">
                      {plan.sessionPrice} {state.settings.currency} / جلسة
                    </p>
                    <p className="text-[11px] text-slate-400">
                      الجلسة القادمة: <span className="font-mono">{plan.nextSessionDate}</span>
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl">
                  <strong>التشخيص وبرنامج التأهيل:</strong> {plan.diagnosis}
                </p>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-600 dark:text-slate-300">تقدم الجلسات</span>
                    <span className="font-mono text-teal-700 dark:text-teal-400">
                      {plan.completedSessions} / {plan.totalSessions} جلسة ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-l from-teal-500 to-emerald-500 transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Recent Sessions */}
                {plan.sessions.length > 0 && (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {plan.sessions.slice(0, 3).map((s) => (
                      <div
                        key={s.id}
                        className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs flex items-start justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-200">
                            جلسة #{s.sessionNumber} — <span className="font-mono">{s.date}</span>
                          </p>
                          <p className="text-[11px] text-teal-700 dark:text-teal-400" dir="ltr">
                            {s.modalities}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {s.notes}
                          </p>
                        </div>
                        <Badge variant="emerald">
                          ألم: {s.painBefore} ← {s.painAfter}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}

                {plan.status !== "completed" && (
                  <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setSessionPlan(plan)}
                      className={btnPrimary}
                    >
                      <Activity className="w-4 h-4" />
                      تسجيل حضور جلسة وإصدار فاتورة
                    </button>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Create Plan Modal */}
      <Modal
        open={newPlanOpen}
        onClose={() => setNewPlanOpen(false)}
        title="فتح خطة علاج طبيعي وتأهيل جديدة"
      >
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <SmartPatientPicker
                value={planForm.patientId}
                onChange={(patientId) => setPlanForm({ ...planForm, patientId })}
              />
            </div>
            <div>
              <label className={labelCls}>الطبيب المحوّل</label>
              <select
                value={planForm.referringDoctorId}
                onChange={(e) => setPlanForm({ ...planForm, referringDoctorId: e.target.value })}
                className={inputCls}
              >
                {state.staff
                  .filter((s) => s.role === "doctor")
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>التشخيص والهدف التأهيلي *</label>
              <input
                required
                value={planForm.diagnosis}
                onChange={(e) => setPlanForm({ ...planForm, diagnosis: e.target.value })}
                placeholder="مثال: تأهيل الكتف المتجمد وزيادة مدى الحركة"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>أخصائي العلاج الطبيعي</label>
              <input
                value={planForm.therapistName}
                onChange={(e) => setPlanForm({ ...planForm, therapistName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>عدد الجلسات المقررة</label>
              <input
                type="number"
                min={1}
                value={planForm.totalSessions}
                onChange={(e) => setPlanForm({ ...planForm, totalSessions: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>سعر الجلسة ({state.settings.currency})</label>
              <input
                type="number"
                value={planForm.sessionPrice}
                onChange={(e) => setPlanForm({ ...planForm, sessionPrice: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>تاريخ أول جلسة</label>
              <input
                type="date"
                value={planForm.nextSessionDate}
                onChange={(e) => setPlanForm({ ...planForm, nextSessionDate: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewPlanOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              إنشاء خطة التأهيل
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Session Modal */}
      <Modal
        open={Boolean(sessionPlan)}
        onClose={() => setSessionPlan(null)}
        title={`تسجيل جلسة علاج طبيعي (${sessionPlan?.planNumber ?? ""})`}
        subtitle="سيتم خصم جلسة من الخطة وإصدار فاتورة الجلسة بالخزنة تلقائياً"
      >
        <form onSubmit={handleRecordSession} className="space-y-4">
          <div>
            <label className={labelCls}>الأجهزة والتمارين المستخدمة (Modalities)</label>
            <input
              value={sessionForm.modalities}
              onChange={(e) => setSessionForm({ ...sessionForm, modalities: e.target.value })}
              className={inputCls}
              dir="ltr"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>درجة الألم قبل الجلسة ({sessionForm.painBefore}/10)</label>
              <input
                type="range"
                min={0}
                max={10}
                value={sessionForm.painBefore}
                onChange={(e) =>
                  setSessionForm({ ...sessionForm, painBefore: Number(e.target.value) })
                }
                className="w-full accent-rose-600"
              />
            </div>
            <div>
              <label className={labelCls}>درجة الألم بعد الجلسة ({sessionForm.painAfter}/10)</label>
              <input
                type="range"
                min={0}
                max={10}
                value={sessionForm.painAfter}
                onChange={(e) =>
                  setSessionForm({ ...sessionForm, painAfter: Number(e.target.value) })
                }
                className="w-full accent-emerald-600"
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>موعد الجلسة القادمة</label>
            <input
              type="date"
              value={sessionForm.nextSessionDate}
              onChange={(e) => setSessionForm({ ...sessionForm, nextSessionDate: e.target.value })}
              className={inputCls}
              dir="ltr"
            />
          </div>
          <div>
            <label className={labelCls}>ملاحظات الأخصائي ومدى الحركة (ROM)</label>
            <textarea
              rows={2}
              value={sessionForm.notes}
              onChange={(e) => setSessionForm({ ...sessionForm, notes: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSessionPlan(null)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              اعتماد الجلسة وإصدار الفاتورة
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
