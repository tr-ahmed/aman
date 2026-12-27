"use client";

import React, { useMemo, useState } from "react";
import { Activity, Droplets, HeartPulse, LogOut, Plus, SlidersHorizontal, Wind } from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import type { Bed, IcuMetrics } from "@/types/his";
import { IcuWaveformStrip } from "@/components/clinical/IcuWaveformStrip";
import { scanHospitalDeteriorationRadar } from "@/utils/news2SepsisEngine";
import { HospitalDeteriorationRadarBanner } from "@/components/clinical/News2SepsisRadarPanel";
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  StatCard,
  btnDanger,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

export default function IcuPage() {
  const { state, updateIcuMetrics, admitPatient, dischargeAdmission, notify } = useHis();
  const { flags } = useFeatureFlags();

  const radarEntries = useMemo(
    () =>
      scanHospitalDeteriorationRadar({
        admissions: state.admissions,
        beds: state.beds,
        patients: state.patients,
        vitals: state.vitals,
      }),
    [state.admissions, state.beds, state.patients, state.vitals]
  );

  const icuBeds = state.beds.filter((b) => b.wardType === "icu" || b.wardType === "nicu");
  const icuAdmissions = state.admissions.filter(
    (a) => a.status === "admitted" && a.icuMetrics !== undefined
  );

  const [editingAdmId, setEditingAdmId] = useState<string | null>(null);
  const [admitBed, setAdmitBed] = useState<Bed | null>(null);
  const [admitForm, setAdmitForm] = useState({
    patientId: state.patients[0]?.id ?? "",
    attendingDoctorId: state.staff.find((s) => s.departmentId === "dept-icu")?.id ?? state.staff[0]?.id ?? "",
    diagnosis: "",
  });

  const [editMetrics, setEditMetrics] = useState<IcuMetrics>({
    ventilatorMode: "CPAP Support",
    fio2Percent: 40,
    peep: 6,
    gcsScore: 15,
    intakeMl: 1500,
    outputMl: 1350,
    heartRate: 82,
    mapPressure: 88,
    spO2: 97,
    alertLevel: "stable",
  });

  const openEditor = (admId: string, metrics: IcuMetrics) => {
    setEditingAdmId(admId);
    setEditMetrics(metrics);
  };

  const handleAdmitIcu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!admitBed || !admitForm.diagnosis.trim()) return;
    admitPatient({
      patientId: admitForm.patientId,
      bedId: admitBed.id,
      attendingDoctorId: admitForm.attendingDoctorId,
      departmentId: "dept-icu",
      diagnosis: admitForm.diagnosis.trim(),
    });
    setAdmitBed(null);
    setAdmitForm((prev) => ({ ...prev, diagnosis: "" }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="العناية المركزة وحضّانات الأطفال (ICU / NICU Monitor Board)"
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard title="إجمالي أسرة ICU / NICU" value={icuBeds.length} icon={HeartPulse} tone="rose" />
        <StatCard title="الحالات الحرجة المنومة" value={icuAdmissions.length} icon={Activity} tone="teal" />
        <StatCard
          title="أسرة عناية متاحة"
          value={icuBeds.filter((b) => b.status === "available").length}
          icon={Wind}
          tone="emerald"
        />
        <StatCard
          title="حالات تنبيه حرج (Critical)"
          value={icuAdmissions.filter((a) => a.icuMetrics?.alertLevel === "critical").length}
          icon={Droplets}
          tone="amber"
        />
      </div>

      {/* Live NEWS2 & Sepsis Early Warning Radar across ICU & Inpatient */}
      {flags.news2SepsisRadar && radarEntries.length > 0 && (
        <HospitalDeteriorationRadarBanner
          entries={radarEntries}
          compact
          onTriggerRrt={(entry) =>
            notify(
              "error",
              `استدعاء عاجل لفريق العناية (Code RRT) — ${entry.patientName}`,
              `${entry.locationLabel} • NEWS2 = ${entry.evaluation.totalScore} • جاري توجيه استشاري الـ ICU.`
            )
          }
        />
      )}

      {/* Live Clinical Monitor Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {icuAdmissions.map((adm) => {
          const m = adm.icuMetrics!;
          const pat = state.patients.find((p) => p.id === adm.patientId);
          const bed = state.beds.find((b) => b.id === adm.bedId);
          const doc = state.staff.find((s) => s.id === adm.attendingDoctorId);
          const balance = m.intakeMl - m.outputMl;

          return (
            <div
              key={adm.id}
              className="rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200/90 dark:border-slate-800 shadow-sm dark:shadow-xl overflow-hidden transition-colors"
            >
              {/* Monitor Top Strip */}
              <div className="px-5 py-3.5 bg-slate-50/90 dark:bg-slate-950/70 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-3 h-3 rounded-full ${
                      m.alertLevel === "critical"
                        ? "bg-rose-500 animate-ping"
                        : m.alertLevel === "watch"
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                    }`}
                  />
                  <span className="font-mono font-extrabold text-teal-700 dark:text-teal-300 text-sm">
                    {bed?.bedNumber}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {pat?.fullName}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      m.alertLevel === "critical"
                        ? "rose"
                        : m.alertLevel === "watch"
                          ? "amber"
                          : "emerald"
                    }
                  >
                    {m.alertLevel === "critical"
                      ? "حالة حرجة"
                      : m.alertLevel === "watch"
                        ? "مراقبة دقيقة"
                        : "مستقر"}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => openEditor(adm.id, m)}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-teal-700 dark:bg-white/10 dark:hover:bg-white/20 dark:text-teal-200 border border-slate-200 dark:border-transparent transition cursor-pointer"
                    title="تحديث القراءات"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      dischargeAdmission(
                        adm.id,
                        "استقرار العلامات الحيوية والخروج / النقل من العناية المركزة ICU."
                      )
                    }
                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:hover:bg-rose-500/35 dark:text-rose-300 border border-rose-200 dark:border-transparent transition cursor-pointer"
                    title="تسجيل خروج من العناية"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Monitor Metrics Grid */}
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 flex-1">
                    {adm.diagnosis} •{" "}
                    <span className="font-bold text-teal-700 dark:text-teal-300">{doc?.name}</span>
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/beds/bed-icu-occupied.png"
                    alt={bed?.wardName ?? "سرير العناية المركزة — مشغول"}
                    className="h-14 w-24 object-contain shrink-0 drop-shadow-[0_6px_8px_rgba(15,23,42,0.16)]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3" dir="ltr">
                  <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-slate-950/80 border border-emerald-200/80 dark:border-slate-800">
                    <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                      HR (bpm)
                    </p>
                    <p className="text-3xl font-mono font-black text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                      {m.heartRate}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-slate-950/80 border border-sky-200/80 dark:border-slate-800">
                    <p className="text-[10px] font-bold text-sky-700 dark:text-sky-400">SpO2 (%)</p>
                    <p className="text-3xl font-mono font-black text-sky-700 dark:text-sky-400 mt-1 tabular-nums">
                      {m.spO2}%
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-slate-950/80 border border-amber-200/80 dark:border-slate-800">
                    <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                      MAP (mmHg)
                    </p>
                    <p className="text-3xl font-mono font-black text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
                      {m.mapPressure}
                    </p>
                  </div>
                </div>

                {/* Live Bedside ECG & SpO2 Pleth Waveforms */}
                {flags.pacsAndIcuWaveforms && (
                  <IcuWaveformStrip
                    heartRate={m.heartRate}
                    spO2={m.spO2}
                    alertLevel={m.alertLevel}
                  />
                )}

                {/* Ventilator & Fluid Balance */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-1">
                    <p className="font-bold text-teal-700 dark:text-teal-300">التنفس الصناعي والوعي</p>
                    <p className="font-mono text-slate-800 dark:text-slate-200" dir="ltr">
                      Mode: {m.ventilatorMode}
                    </p>
                    <p className="font-mono text-slate-600 dark:text-slate-300" dir="ltr">
                      FiO2: {m.fio2Percent}% • PEEP: {m.peep} • GCS: {m.gcsScore}/15
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-1">
                    <p className="font-bold text-sky-700 dark:text-sky-300">
                      ميزان السوائل (24h Fluid Balance)
                    </p>
                    <p className="font-mono text-slate-800 dark:text-slate-200" dir="ltr">
                      Intake: {m.intakeMl} ml • Output: {m.outputMl} ml
                    </p>
                    <p
                      className={`font-mono font-bold ${
                        balance > 500
                          ? "text-amber-700 dark:text-amber-300"
                          : "text-emerald-700 dark:text-emerald-300"
                      }`}
                      dir="ltr"
                    >
                      Net Balance: {balance >= 0 ? `+${balance}` : balance} ml
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Available ICU & NICU Beds */}
      <Card title="الأسرة والحضّانات المتاحة حالياً (ICU / NICU)">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {icuBeds
            .filter((b) => b.status !== "occupied")
            .map((bed) => (
              <div
                key={bed.id}
                className="group p-3.5 rounded-2xl border-2 border-emerald-200 dark:border-emerald-800/80 bg-gradient-to-b from-emerald-50/60 via-white to-white dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900 space-y-2.5 transition hover:border-emerald-400 hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-black text-xs px-2 py-0.5 rounded-lg bg-slate-900 text-white">
                    {bed.bedNumber}
                  </span>
                  {bed.status === "available" ? (
                    <Badge variant="emerald">متاح</Badge>
                  ) : (
                    <Badge variant="amber">تحت التعقيم</Badge>
                  )}
                </div>

                {/* Transparent ICU Bed Cutout */}
                <div className="h-24 flex items-center justify-center py-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/beds/bed-icu.png"
                    alt={bed.wardName}
                    className={`max-h-full max-w-full object-contain drop-shadow-[0_8px_10px_rgba(15,23,42,0.16)] transition-transform duration-300 group-hover:scale-105 ${
                      bed.status === "cleaning" ? "saturate-75" : ""
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
                    {bed.wardName}
                  </p>
                  {bed.status === "available" && (
                    <button
                      type="button"
                      onClick={() => setAdmitBed(bed)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      استقبال حالة
                    </button>
                  )}
                </div>
              </div>
            ))}
        </div>
      </Card>

      {/* Update ICU Metrics Modal */}
      <Modal
        open={Boolean(editingAdmId)}
        onClose={() => setEditingAdmId(null)}
        title="تحديث قراءات جهاز العناية المركزة"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" dir="ltr">
            <div className="col-span-2 sm:col-span-3">
              <label className={labelCls}>Ventilator / Oxygen Mode</label>
              <input
                value={editMetrics.ventilatorMode}
                onChange={(e) => setEditMetrics({ ...editMetrics, ventilatorMode: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Heart Rate (bpm)</label>
              <input
                type="number"
                value={editMetrics.heartRate}
                onChange={(e) => setEditMetrics({ ...editMetrics, heartRate: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>SpO2 (%)</label>
              <input
                type="number"
                value={editMetrics.spO2}
                onChange={(e) => setEditMetrics({ ...editMetrics, spO2: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>MAP (mmHg)</label>
              <input
                type="number"
                value={editMetrics.mapPressure}
                onChange={(e) => setEditMetrics({ ...editMetrics, mapPressure: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>FiO2 (%)</label>
              <input
                type="number"
                value={editMetrics.fio2Percent}
                onChange={(e) => setEditMetrics({ ...editMetrics, fio2Percent: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>PEEP</label>
              <input
                type="number"
                value={editMetrics.peep}
                onChange={(e) => setEditMetrics({ ...editMetrics, peep: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>GCS Score (3-15)</label>
              <input
                type="number"
                min={3}
                max={15}
                value={editMetrics.gcsScore}
                onChange={(e) => setEditMetrics({ ...editMetrics, gcsScore: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Intake (ml)</label>
              <input
                type="number"
                value={editMetrics.intakeMl}
                onChange={(e) => setEditMetrics({ ...editMetrics, intakeMl: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Output (ml)</label>
              <input
                type="number"
                value={editMetrics.outputMl}
                onChange={(e) => setEditMetrics({ ...editMetrics, outputMl: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Alert Level</label>
              <select
                value={editMetrics.alertLevel}
                onChange={(e) =>
                  setEditMetrics({
                    ...editMetrics,
                    alertLevel: e.target.value as IcuMetrics["alertLevel"],
                  })
                }
                className={inputCls}
              >
                <option value="stable">Stable</option>
                <option value="watch">Watch</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingAdmId(null)} className={btnSecondary}>
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                if (editingAdmId) updateIcuMetrics(editingAdmId, editMetrics);
                setEditingAdmId(null);
              }}
              className={btnPrimary}
            >
              حفظ القراءات
            </button>
          </div>
        </div>
      </Modal>

      {/* Direct ICU Admission Modal */}
      <Modal
        open={Boolean(admitBed)}
        onClose={() => setAdmitBed(null)}
        title={`استقبال حالة حرجة بالسرير ${admitBed?.bedNumber ?? ""}`}
        subtitle={admitBed?.wardName}
      >
        <form onSubmit={handleAdmitIcu} className="space-y-4">
          <SmartPatientPicker
            value={admitForm.patientId}
            onChange={(patientId) => setAdmitForm({ ...admitForm, patientId })}
          />
          <div>
            <label className={labelCls}>استشاري الرعاية المركزة</label>
            <select
              value={admitForm.attendingDoctorId}
              onChange={(e) => setAdmitForm({ ...admitForm, attendingDoctorId: e.target.value })}
              className={inputCls}
            >
              {state.staff
                .filter((s) => s.role === "doctor" || s.role === "emergency")
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.jobTitle}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>التشخيص وسبب الدخول للعناية *</label>
            <textarea
              required
              rows={2}
              value={admitForm.diagnosis}
              onChange={(e) => setAdmitForm({ ...admitForm, diagnosis: e.target.value })}
              placeholder="مثال: مراقبة ما بعد جراحة كبرى / هبوط حاد بالتنفس..."
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdmitBed(null)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnDanger}>
              <HeartPulse className="w-4 h-4" />
              تأكيد دخول العناية المركزة
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
