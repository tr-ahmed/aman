"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Copy,
  Droplets,
  HeartPulse,
  Minus,
  Plus,
  Sparkles,
  Thermometer,
  Wind,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import {
  evaluateNews2AndSepsis,
  type AcvpuLevel,
} from "@/utils/news2SepsisEngine";
import { TriageNews2RadarCard } from "@/components/clinical/News2SepsisRadarPanel";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

const VITAL_PRESETS = [
  {
    id: "adult_normal",
    label: "✅ طبيعي بالغ",
    values: { bpSystolic: 120, bpDiastolic: 80, heartRate: 76, temperature: 36.8, spO2: 99, respiratoryRate: 16, bloodSugar: 100, painScore: 0 },
  },
  {
    id: "ped_normal",
    label: "👶 طبيعي أطفال",
    values: { bpSystolic: 95, bpDiastolic: 60, heartRate: 105, temperature: 36.9, spO2: 99, respiratoryRate: 22, bloodSugar: 92, painScore: 1 },
  },
  {
    id: "fever",
    label: "🔥 حمّى / سخونية",
    values: { bpSystolic: 122, bpDiastolic: 78, heartRate: 106, temperature: 38.9, spO2: 97, respiratoryRate: 20, bloodSugar: 112, painScore: 5 },
  },
  {
    id: "htn",
    label: "⚡ ارتفاع ضغط",
    values: { bpSystolic: 168, bpDiastolic: 102, heartRate: 88, temperature: 36.9, spO2: 97, respiratoryRate: 18, bloodSugar: 135, painScore: 4 },
  },
  {
    id: "hypoxia",
    label: "🫁 ضيق تنفس",
    values: { bpSystolic: 132, bpDiastolic: 86, heartRate: 114, temperature: 37.3, spO2: 89, respiratoryRate: 26, bloodSugar: 120, painScore: 7 },
  },
];

const PAIN_FACES = [
  { score: 0, emoji: "😊", label: "بدون ألم", cls: "bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300" },
  { score: 2, emoji: "🙂", label: "خفيف", cls: "bg-teal-50 border-teal-300 text-teal-800 dark:bg-teal-950/50 dark:border-teal-800 dark:text-teal-300" },
  { score: 4, emoji: "😐", label: "متوسط", cls: "bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300" },
  { score: 6, emoji: "😣", label: "قوي", cls: "bg-orange-50 border-orange-300 text-orange-800 dark:bg-orange-950/50 dark:border-orange-800 dark:text-orange-300" },
  { score: 8, emoji: "😖", label: "شديد", cls: "bg-rose-50 border-rose-300 text-rose-800 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-300" },
  { score: 10, emoji: "😭", label: "لا يُحتمل", cls: "bg-red-100 border-red-400 text-red-900 dark:bg-red-950/70 dark:border-red-700 dark:text-red-200" },
];

const QUICK_NURSE_NOTES = [
  "المريض واعٍ ومتجاوب بالكامل",
  "يشكو من دوخة وإرهاق عام",
  "صائم لإجراء تحاليل",
  "نسي جرعة دواء الضغط صباحاً",
  "يحتاج أولوية دخول عاجلة للطبيب",
];

export default function TriagePage() {
  const { state, recordVitals, createEmergencyCase, notify } = useHis();
  const { flags } = useFeatureFlags();
  const router = useRouter();

  const waitingForTriage = state.appointments.filter(
    (a) => a.status === "arrived" || a.status === "booked"
  );
  const alreadyTriaged = state.appointments.filter((a) => a.status === "triaged");

  const [selectedAptId, setSelectedAptId] = useState<string>(
    waitingForTriage[0]?.id ?? alreadyTriaged[0]?.id ?? ""
  );
  const activeApt =
    state.appointments.find((a) => a.id === selectedAptId) ??
    waitingForTriage[0] ??
    alreadyTriaged[0];
  const activePatient = activeApt
    ? state.patients.find((p) => p.id === activeApt.patientId)
    : undefined;
  const patientPastVitals = activePatient
    ? state.vitals.filter((v) => v.patientId === activePatient.id).slice(0, 3)
    : [];

  const [form, setForm] = useState({
    bpSystolic: 120,
    bpDiastolic: 80,
    heartRate: 76,
    temperature: 36.8,
    spO2: 99,
    respiratoryRate: 16,
    weightKg: 75,
    heightCm: 172,
    bloodSugar: 100,
    painScore: 0,
    notes: "",
  });
  const [onSupplementalO2, setOnSupplementalO2] = useState(false);
  const [acvpu, setAcvpu] = useState<AcvpuLevel>("A");

  const bmi =
    form.heightCm > 0 ? Number((form.weightKg / Math.pow(form.heightCm / 100, 2)).toFixed(1)) : 0;
  const bmiLabel =
    bmi < 18.5 ? "نحافة" : bmi < 25 ? "وزن مثالي" : bmi < 30 ? "وزن زائد" : "سمنة";

  // Authentic NEWS2 + qSOFA / Sepsis-6 Early Warning Evaluation
  const news2Eval = evaluateNews2AndSepsis({
    respiratoryRate: form.respiratoryRate,
    spO2: form.spO2,
    onSupplementalO2,
    bpSystolic: form.bpSystolic,
    heartRate: form.heartRate,
    temperature: form.temperature,
    acvpu,
  });
  const news2Score = news2Eval.totalScore;

  const warnings: string[] = [];
  if (form.bpSystolic >= 140 || form.bpDiastolic >= 90) warnings.push("ارتفاع في ضغط الدم");
  if (form.bpSystolic < 90) warnings.push("انخفاض في ضغط الدم");
  if (form.temperature >= 38) warnings.push("ارتفاع درجة الحرارة (حمّى)");
  if (form.spO2 < 95) warnings.push("انخفاض تشبّع الأكسجين (SpO2)");
  if (form.heartRate > 100 || form.heartRate < 55) warnings.push("اضطراب في معدل النبض");
  if (form.bloodSugar >= 200) warnings.push("ارتفاع ملحوظ بسكر الدم");

  const copyLastVitals = () => {
    const last = patientPastVitals[0];
    if (!last) return;
    setForm((prev) => ({
      ...prev,
      bpSystolic: last.bpSystolic,
      bpDiastolic: last.bpDiastolic,
      heartRate: last.heartRate,
      temperature: last.temperature,
      spO2: last.spO2,
      respiratoryRate: last.respiratoryRate,
      weightKg: last.weightKg,
      heightCm: last.heightCm,
      bloodSugar: last.bloodSugar ?? prev.bloodSugar,
      painScore: last.painScore,
    }));
    notify("info", "تم نسخ آخر قراءات المريض بنجاح — يمكنك تعديل القيم المتغيرة فقط");
  };

  const escalateToEr = () => {
    if (!activePatient) return;
    const erDoc = state.staff.find((s) => s.role === "emergency") ?? state.staff.find((s) => s.role === "doctor");
    createEmergencyCase({
      patientId: activePatient.id,
      triageLevel: news2Score >= 7 ? 1 : 2,
      chiefComplaint: `تصعيد Code Red تلقائي من محطة الفرز (NEWS2 = ${news2Score}/20 | qSOFA = ${news2Eval.qSofaScore}/3) ${warnings.join(" + ")}`,
      vitalsSummary: `BP ${form.bpSystolic}/${form.bpDiastolic} | HR ${form.heartRate} | SpO2 ${form.spO2}% | Temp ${form.temperature}°C`,
      bedNumber: "ER-01 (Resus)",
      assignedDoctorId: erDoc?.id ?? "",
    });
    router.push("/emergency");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApt || !activePatient) return;
    recordVitals({
      appointmentId: activeApt.id,
      patientId: activePatient.id,
      bpSystolic: Number(form.bpSystolic),
      bpDiastolic: Number(form.bpDiastolic),
      heartRate: Number(form.heartRate),
      temperature: Number(form.temperature),
      spO2: Number(form.spO2),
      respiratoryRate: Number(form.respiratoryRate),
      weightKg: Number(form.weightKg),
      heightCm: Number(form.heightCm),
      bloodSugar: Number(form.bloodSugar) || undefined,
      painScore: Number(form.painScore),
      notes: form.notes.trim() || undefined,
    });
    setForm((prev) => ({ ...prev, notes: "" }));
    const nextWaiting = waitingForTriage.find((a) => a.id !== activeApt.id);
    if (nextWaiting) setSelectedAptId(nextWaiting.id);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="محطة التمريض والفرز السريع (Smart Nursing Triage)"
        subtitle="إدخال ذكي وسريع للعلامات الحيوية بقوالب جاهزة، أزرار تعديل سريعة، مقياس ألم بصري، وحساب تلقائي لمؤشر الخطورة NEWS2"
        actions={
          <Link href="/inpatient" className={btnSecondary}>
            <BedDouble className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            خريطة الأسرة وجرعات MAR
          </Link>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Waiting Queue */}
        <Card
          title={`مرضى بانتظار الفرز (${waitingForTriage.length})`}
          subtitle="اختر المريض لقياس العلامات الحيوية وتحويله للعيادة"
          className="xl:col-span-4"
        >
          {waitingForTriage.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="تم فرز جميع المرضى الواصلين"
              description="أي مريض جديد يُحجز في الاستقبال سيظهر هنا فوراً."
            />
          ) : (
            <div className="space-y-2.5">
              {waitingForTriage.map((apt) => {
                const pat = state.patients.find((p) => p.id === apt.patientId);
                const dept = state.departments.find((d) => d.id === apt.departmentId);
                const doc = state.staff.find((s) => s.id === apt.doctorId);
                const isSelected = activeApt?.id === apt.id;
                return (
                  <button
                    key={apt.id}
                    type="button"
                    onClick={() => setSelectedAptId(apt.id)}
                    className={`w-full text-right p-3.5 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? "border-teal-600 bg-teal-50/80 dark:bg-teal-950/50 ring-2 ring-teal-500/15"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-extrabold text-teal-700 dark:text-teal-400 text-sm">
                        {apt.queueNumber}
                      </span>
                      <Badge variant={apt.status === "arrived" ? "amber" : "slate"}>
                        {apt.status === "arrived" ? "وصل الاستقبال" : "محجوز"}
                      </Badge>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-1">
                      {pat?.fullName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {dept?.nameAr} • {doc?.name}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {alreadyTriaged.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                تم فرزهم وبانتظار الطبيب ({alreadyTriaged.length}) — اضغط لإعادة القياس
              </p>
              <div className="space-y-1.5">
                {alreadyTriaged.map((apt) => {
                  const pat = state.patients.find((p) => p.id === apt.patientId);
                  const isSelected = activeApt?.id === apt.id;
                  return (
                    <button
                      key={apt.id}
                      type="button"
                      onClick={() => setSelectedAptId(apt.id)}
                      className={`w-full flex items-center justify-between text-xs p-2.5 rounded-lg border transition cursor-pointer ${
                        isSelected
                          ? "bg-teal-50 dark:bg-teal-950/60 border-teal-500"
                          : "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-900/60 hover:border-emerald-300"
                      }`}
                    >
                      <span className="font-bold text-emerald-900 dark:text-emerald-200">
                        {apt.queueNumber} — {pat?.fullName}
                      </span>
                      <Badge variant="emerald">جاهز للطبيب</Badge>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Smart Vitals Recording Form */}
        <div className="xl:col-span-8 space-y-4">
          <Card
            title="تسجيل العلامات الحيوية السريع (Smart Vital Signs)"
            subtitle={
              activePatient
                ? `المريض: ${activePatient.fullName} (${activePatient.mrn}) • السن: ${activePatient.age} سنة`
                : "اختر مريضاً من القائمة"
            }
          >
            {!activePatient ? (
              <EmptyState
                icon={Activity}
                title="لا يوجد مريض محدد حالياً"
                description="اختر مريضاً من قائمة الانتظار أو احجز مريضاً جديداً من شاشة الاستقبال."
              />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Allergy Alert */}
                {activePatient.allergies.length > 0 && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 flex items-center gap-2.5 text-xs font-bold text-rose-800 dark:text-rose-300">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span>تنبيه حساسية مسجلة: {activePatient.allergies.join(" • ")}</span>
                  </div>
                )}

                {/* 1-Click Presets Bar for Fast Nursing Entry */}
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                      إدخال سريع بضغطة واحدة (قوالب قياسات جاهزة للتمريض):
                    </span>
                    {patientPastVitals.length > 0 && (
                      <button
                        type="button"
                        onClick={copyLastVitals}
                        className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 hover:bg-teal-200 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        نسخ آخر قياس للمريض
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {VITAL_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, ...preset.values }))}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 transition cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live NEWS2 + qSOFA / Sepsis-6 Deterioration Radar Card */}
                {flags.news2SepsisRadar && (
                  <TriageNews2RadarCard
                    evaluation={news2Eval}
                    onSupplementalO2={onSupplementalO2}
                    onToggleO2={() => setOnSupplementalO2((v) => !v)}
                    acvpu={acvpu}
                    onChangeAcvpu={setAcvpu}
                    onEscalateEr={escalateToEr}
                  />
                )}

                {warnings.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-amber-900 dark:text-amber-300 inline-flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      تنبيهات فورية:
                    </span>
                    {warnings.map((w) => (
                      <Badge key={w} variant="rose">
                        {w}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Touch-Friendly Vital Stepper Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* Blood Pressure Combined Card */}
                  <div
                    className={`p-3 rounded-2xl border-2 transition ${
                      form.bpSystolic >= 140 || form.bpDiastolic >= 90 || form.bpSystolic < 90
                        ? "border-rose-400 bg-rose-50/40 dark:bg-rose-950/20"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-extrabold text-slate-700 dark:text-slate-200">ضغط الدم (BP)</span>
                      <span className="text-[10px] font-mono text-slate-400">120/80 mmHg</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2" dir="ltr">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, bpSystolic: Math.max(50, f.bpSystolic - 5) }))}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          value={form.bpSystolic}
                          onChange={(e) => setForm({ ...form, bpSystolic: Number(e.target.value) })}
                          className="w-full text-center font-mono font-extrabold text-sm bg-transparent border-b border-slate-300 dark:border-slate-700 py-1"
                        />
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, bpSystolic: Math.min(260, f.bpSystolic + 5) }))}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, bpDiastolic: Math.max(30, f.bpDiastolic - 5) }))}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          value={form.bpDiastolic}
                          onChange={(e) => setForm({ ...form, bpDiastolic: Number(e.target.value) })}
                          className="w-full text-center font-mono font-extrabold text-sm bg-transparent border-b border-slate-300 dark:border-slate-700 py-1"
                        />
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, bpDiastolic: Math.min(160, f.bpDiastolic + 5) }))}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <VitalStepperCard
                    label="النبض (HR)"
                    unit="bpm"
                    refRange="60 - 100"
                    icon={<HeartPulse className="w-3.5 h-3.5 text-rose-500" />}
                    value={form.heartRate}
                    step={2}
                    abnormal={form.heartRate > 100 || form.heartRate < 55}
                    onChange={(v) => setForm({ ...form, heartRate: Math.max(30, Math.min(220, v)) })}
                  />

                  <VitalStepperCard
                    label="درجة الحرارة"
                    unit="°C"
                    refRange="36.5 - 37.4"
                    icon={<Thermometer className="w-3.5 h-3.5 text-amber-500" />}
                    value={form.temperature}
                    step={0.1}
                    decimals={1}
                    abnormal={form.temperature >= 38 || form.temperature <= 35.5}
                    onChange={(v) =>
                      setForm({ ...form, temperature: Math.max(34, Math.min(42, Number(v.toFixed(1)))) })
                    }
                  />

                  <VitalStepperCard
                    label="الأكسجين (SpO2)"
                    unit="%"
                    refRange="95 - 100%"
                    icon={<Wind className="w-3.5 h-3.5 text-sky-500" />}
                    value={form.spO2}
                    step={1}
                    abnormal={form.spO2 < 95}
                    onChange={(v) => setForm({ ...form, spO2: Math.max(60, Math.min(100, v)) })}
                  />

                  <VitalStepperCard
                    label="معدل التنفس (RR)"
                    unit="/min"
                    refRange="12 - 20"
                    icon={<Activity className="w-3.5 h-3.5 text-teal-500" />}
                    value={form.respiratoryRate}
                    step={1}
                    abnormal={form.respiratoryRate < 12 || form.respiratoryRate > 20}
                    onChange={(v) => setForm({ ...form, respiratoryRate: Math.max(6, Math.min(50, v)) })}
                  />

                  <VitalStepperCard
                    label="السكر العشوائي"
                    unit="mg/dL"
                    refRange="70 - 140"
                    icon={<Droplets className="w-3.5 h-3.5 text-indigo-500" />}
                    value={form.bloodSugar}
                    step={5}
                    abnormal={form.bloodSugar >= 200 || form.bloodSugar < 70}
                    onChange={(v) => setForm({ ...form, bloodSugar: Math.max(30, Math.min(600, v)) })}
                  />
                </div>

                {/* Weight, Height & Auto BMI */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls}>الوزن (كجم)</label>
                    <input
                      type="number"
                      value={form.weightKg}
                      onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })}
                      className={`${inputCls} font-mono font-bold`}
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>الطول (سم)</label>
                    <input
                      type="number"
                      value={form.heightCm}
                      onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
                      className={`${inputCls} font-mono font-bold`}
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>مؤشر الكتلة BMI</label>
                    <div className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 px-3 py-2 text-center">
                      <span className="font-mono font-extrabold text-sm text-teal-800 dark:text-teal-300">
                        {bmi}
                      </span>
                      <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400 mr-1.5">
                        ({bmiLabel})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Visual Face Pain Scale (0-10) */}
                <div>
                  <label className={labelCls}>
                    مقياس شدة الألم البصري (VAS Pain Score: {form.painScore} / 10)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-1.5">
                    {PAIN_FACES.map((face) => {
                      const active = form.painScore === face.score;
                      return (
                        <button
                          key={face.score}
                          type="button"
                          onClick={() => setForm({ ...form, painScore: face.score })}
                          className={`p-2 rounded-xl border-2 text-center transition cursor-pointer ${
                            active
                              ? `${face.cls} ring-2 ring-teal-500/30 scale-[1.02]`
                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300"
                          }`}
                        >
                          <div className="text-xl leading-none">{face.emoji}</div>
                          <p className="text-[11px] font-extrabold mt-1">{face.score}</p>
                          <p className="text-[10px] opacity-80">{face.label}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Nursing Notes Chips + Textarea */}
                <div className="space-y-2">
                  <label className={labelCls}>ملاحظات التمريض للطبيب</label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_NURSE_NOTES.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            notes: f.notes ? `${f.notes} • ${chip}` : chip,
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:bg-teal-100 dark:hover:bg-teal-950/60 hover:text-teal-800 dark:hover:text-teal-300 transition cursor-pointer"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="اكتب ملاحظة سريعة أو اختر من العبارات الجاهزة أعلاه..."
                    className={inputCls}
                  />
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button type="submit" className={btnPrimary}>
                    <CheckCircle2 className="w-4 h-4" />
                    حفظ العلامات الحيوية وتحويل المريض للطبيب
                  </button>
                </div>
              </form>
            )}
          </Card>

          {/* Past Vitals Comparison */}
          {patientPastVitals.length > 0 && (
            <Card title="آخر القراءات المسجلة لهذا المريض" subtitle="للمقارنة ومتابعة تطور الحالة">
              <div className="space-y-2">
                {patientPastVitals.map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-mono text-slate-500 dark:text-slate-400">{v.recordedAt}</span>
                    <div
                      className="flex flex-wrap gap-3 font-mono font-bold text-slate-800 dark:text-slate-200"
                      dir="ltr"
                    >
                      <span>
                        BP: {v.bpSystolic}/{v.bpDiastolic}
                      </span>
                      <span>HR: {v.heartRate}</span>
                      <span>Temp: {v.temperature}°C</span>
                      <span className="text-emerald-700 dark:text-emerald-400">SpO2: {v.spO2}%</span>
                      <span>BMI: {v.bmi}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function VitalStepperCard({
  label,
  unit,
  refRange,
  icon,
  value,
  step,
  decimals = 0,
  abnormal,
  onChange,
}: {
  label: string;
  unit: string;
  refRange: string;
  icon: React.ReactNode;
  value: number;
  step: number;
  decimals?: number;
  abnormal: boolean;
  onChange: (next: number) => void;
}) {
  return (
    <div
      className={`p-3 rounded-2xl border-2 transition ${
        abnormal
          ? "border-rose-400 bg-rose-50/40 dark:bg-rose-950/20"
          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
      }`}
    >
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="font-extrabold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1">
          {icon}
          {label}
        </span>
        <span className="text-[10px] font-mono text-slate-400">{refRange}</span>
      </div>
      <div className="flex items-center justify-between gap-2" dir="ltr">
        <button
          type="button"
          onClick={() => onChange(Number((value - step).toFixed(decimals)))}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <div className="flex items-baseline gap-1">
          <input
            type="number"
            step={step}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className={`w-16 text-center font-mono font-extrabold text-base bg-transparent border-b border-slate-300 dark:border-slate-700 py-0.5 ${
              abnormal ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-slate-100"
            }`}
          />
          <span className="text-[10px] font-bold text-slate-400">{unit}</span>
        </div>
        <button
          type="button"
          onClick={() => onChange(Number((value + step).toFixed(decimals)))}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
