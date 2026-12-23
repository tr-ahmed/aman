"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Edit3,
  FileText,
  FlaskConical,
  Paperclip,
  Phone,
  Printer,
  QrCode,
  ScanLine,
  Scissors,
  Search,
  ShieldCheck,
  Siren,
  Smile,
  Stethoscope,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import {
  parseEgyptianNationalId,
  transliterateArabicNameToEnglish,
  validateEgyptianPhone,
} from "@/utils/egyptianSmartInput";
import type { MedicalEncounter, Patient, PatientAttachment } from "@/types/his";
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";
import { DentalChart } from "@/components/clinical/DentalChart";
import { PatientPortalQrModal } from "@/components/patients/PatientPortalQrModal";
import { PrescriptionPrintModal } from "@/components/print/PrescriptionPrintModal";

function PatientsContent() {
  const { state, updatePatient, addPatientAttachment, deletePatientAttachment } = useHis();
  const searchParams = useSearchParams();
  const urlSelected = searchParams.get("selected");

  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<{ url: string | null; id: string } | null>(null);
  const selectedId =
    picked && picked.url === urlSelected ? picked.id : (urlSelected ?? state.patients[0]?.id ?? "");
  const setSelectedId = (id: string) => setPicked({ url: urlSelected, id });
  const [tab, setTab] = useState<
    "overview" | "emr" | "lab" | "rad" | "stays" | "dental" | "billing" | "attachments"
  >("overview");
  const [attTitle, setAttTitle] = useState("");
  const [attCategory, setAttCategory] = useState<PatientAttachment["category"]>("كارنيه تأمين");
  const [editOpen, setEditOpen] = useState(false);
  const [printEnc, setPrintEnc] = useState<MedicalEncounter | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const { flags } = useFeatureFlags();

  const filtered = state.patients.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.mrn.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      p.nationalId.includes(q)
    );
  });

  const patient = state.patients.find((p) => p.id === selectedId) ?? filtered[0];
  const insurance = patient
    ? state.insuranceCompanies.find((c) => c.id === patient.insuranceCompanyId)
    : undefined;
  const patVitals = patient ? state.vitals.filter((v) => v.patientId === patient.id) : [];
  const patEncounters = patient ? state.encounters.filter((e) => e.patientId === patient.id) : [];
  const patLabs = patient ? state.labOrders.filter((l) => l.patientId === patient.id) : [];
  const patRads = patient ? state.radiologyOrders.filter((r) => r.patientId === patient.id) : [];
  const patInvoices = patient ? state.invoices.filter((i) => i.patientId === patient.id) : [];
  const patAdmissions = patient ? state.admissions.filter((a) => a.patientId === patient.id) : [];
  const patErCases = patient ? state.emergencyCases.filter((e) => e.patientId === patient.id) : [];
  const patSurgeries = patient ? state.surgeries.filter((s) => s.patientId === patient.id) : [];
  const latestDentalRecords =
    patEncounters.find((e) => e.dentalRecords && e.dentalRecords.length > 0)?.dentalRecords ?? [];

  const [editForm, setEditForm] = useState({
    fullName: "",
    fullNameEn: "",
    nationalId: "",
    gender: "male" as "male" | "female",
    dateOfBirth: "",
    phone: "",
    age: 30,
    bloodGroup: "O+" as Patient["bloodGroup"],
    address: "",
    insuranceCompanyId: "",
    insurancePolicyNumber: "",
    allergiesText: "",
    chronicText: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
  });

  const openEditModal = () => {
    if (!patient) return;
    setEditForm({
      fullName: patient.fullName,
      fullNameEn: patient.fullNameEn ?? transliterateArabicNameToEnglish(patient.fullName),
      nationalId: patient.nationalId,
      gender: patient.gender,
      dateOfBirth: patient.dateOfBirth,
      phone: patient.phone,
      age: patient.age,
      bloodGroup: patient.bloodGroup,
      address: patient.address,
      insuranceCompanyId: patient.insuranceCompanyId ?? "",
      insurancePolicyNumber: patient.insurancePolicyNumber ?? "",
      allergiesText: patient.allergies.join(", "),
      chronicText: patient.chronicConditions.join(", "),
      emergencyContactName: patient.emergencyContactName,
      emergencyContactPhone: patient.emergencyContactPhone,
    });
    setEditOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    const ins = state.insuranceCompanies.find((c) => c.id === editForm.insuranceCompanyId);
    updatePatient(patient.id, {
      fullName: editForm.fullName.trim() || patient.fullName,
      fullNameEn:
        editForm.fullNameEn.trim() || transliterateArabicNameToEnglish(editForm.fullName.trim()),
      nationalId: editForm.nationalId.trim() || patient.nationalId,
      gender: editForm.gender,
      dateOfBirth: editForm.dateOfBirth || patient.dateOfBirth,
      phone: editForm.phone.trim() || patient.phone,
      age: Number(editForm.age) || patient.age,
      bloodGroup: editForm.bloodGroup,
      address: editForm.address.trim(),
      insuranceCompanyId: editForm.insuranceCompanyId || undefined,
      insurancePolicyNumber: editForm.insurancePolicyNumber.trim() || undefined,
      insuranceCoveragePercent: ins?.defaultCoveragePercent ?? 0,
      allergies: editForm.allergiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      chronicConditions: editForm.chronicText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      emergencyContactName: editForm.emergencyContactName.trim(),
      emergencyContactPhone: editForm.emergencyContactPhone.trim(),
    });
    setEditOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="سجل المرضى الموحد (Master Patient Index)"
        subtitle="ملف طبي إلكتروني 360° يجمع التاريخ المرضي، الحساسية، الزيارات، التحاليل، الأشعة، الإقامة، والفواتير"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {patient && (
              <button type="button" onClick={openEditModal} className={btnSecondary}>
                <Edit3 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                تعديل بيانات المريض
              </button>
            )}
            <Link href="/reception" className={btnPrimary}>
              تسجيل مريض أو حجز جديد
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 no-print">
        {/* Patient List */}
        <Card title={`قائمة المرضى (${filtered.length})`} className="lg:col-span-4">
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث بالاسم، الموبايل، الرقم القومي..."
              className={`${inputCls} pr-9`}
            />
          </div>
          <div className="space-y-2 max-h-[620px] overflow-y-auto">
            {filtered.map((p) => {
              const active = p.id === patient?.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-right p-3 rounded-xl border transition cursor-pointer ${
                    active
                      ? "border-teal-600 bg-teal-50/80 dark:bg-teal-950/50 ring-2 ring-teal-500/15"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{p.fullName}</p>
                    <span className="text-[11px] font-mono font-bold text-teal-700 dark:text-teal-400">{p.mrn}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {p.age} سنة • {p.gender === "male" ? "ذكر" : "أنثى"} • {p.phone}
                  </p>
                  {p.allergies.length > 0 && (
                    <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-800">
                      <AlertTriangle className="w-3 h-3" />
                      حساسية: {p.allergies.join("، ")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Patient 360 Detail */}
        <div className="lg:col-span-8 space-y-4">
          {patient && (
            <>
              {/* Profile Header Banner */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-teal-600 text-white flex items-center justify-center text-xl font-extrabold shrink-0">
                      <User className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">{patient.fullName}</h2>
                        <Badge variant="teal">{patient.mrn}</Badge>
                        <Badge variant="rose">فصيلة {patient.bloodGroup}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5" />
                          {patient.phone}
                        </span>
                        <span>الرقم القومي: {patient.nationalId}</span>
                        <span>{patient.age} سنة</span>
                        <span>{patient.address}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {flags.zeroAppPatientPortal && (
                      <button
                        type="button"
                        onClick={() => setQrOpen(true)}
                        className={btnPrimary}
                      >
                        <QrCode className="w-4 h-4" />
                        بوابة المريض الذكية (QR)
                      </button>
                    )}
                    {insurance ? (
                      <div className="px-3.5 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-xs">
                        <p className="font-extrabold text-sky-900 dark:text-sky-200 flex items-center gap-1">
                          <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                          {insurance.name}
                        </p>
                        <p className="text-sky-700 dark:text-sky-300 mt-0.5 font-mono">
                          {patient.insurancePolicyNumber} • تغطية {patient.insuranceCoveragePercent}%
                        </p>
                      </div>
                    ) : (
                      <Badge variant="slate">دفع نقدي (بدون تأمين)</Badge>
                    )}
                  </div>
                </div>

                {/* Allergy & Chronic Alert Strip */}
                {(patient.allergies.length > 0 || patient.chronicConditions.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70">
                      <p className="text-xs font-extrabold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        حساسية الأدوية والمواد (Allergies)
                      </p>
                      <p className="text-xs text-rose-700 dark:text-rose-200 font-semibold mt-1">
                        {patient.allergies.length > 0 ? patient.allergies.join(" • ") : "لا توجد حساسية مسجلة"}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/70">
                      <p className="text-xs font-extrabold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                        <Activity className="w-4 h-4" />
                        الأمراض المزمنة (Chronic Conditions)
                      </p>
                      <p className="text-xs text-amber-800 dark:text-amber-200 font-semibold mt-1">
                        {patient.chronicConditions.length > 0
                          ? patient.chronicConditions.join(" • ")
                          : "لا توجد أمراض مزمنة مسجلة"}
                      </p>
                    </div>
                  </div>
                )}

                {/* Tabs */}
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {[
                    { id: "overview", label: `العلامات الحيوية (${patVitals.length})`, icon: Activity },
                    { id: "emr", label: `الكشوفات (${patEncounters.length})`, icon: Stethoscope },
                    { id: "lab", label: `التحاليل (${patLabs.length})`, icon: FlaskConical },
                    { id: "rad", label: `الأشعة (${patRads.length})`, icon: ScanLine },
                    {
                      id: "stays",
                      label: `الإقامة والطوارئ والعمليات (${patAdmissions.length + patErCases.length + patSurgeries.length})`,
                      icon: BedDouble,
                    },
                    { id: "dental", label: `الأسنان (${latestDentalRecords.length})`, icon: Smile },
                    { id: "billing", label: `الفواتير (${patInvoices.length})`, icon: FileText },
                    {
                      id: "attachments",
                      label: `المرفقات (${state.patientAttachments.filter((a) => a.patientId === patient.id).length})`,
                      icon: Paperclip,
                    },
                  ].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id as typeof tab)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          tab === t.id
                            ? "bg-teal-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Body */}
              {tab === "overview" && (
                <Card title="سجل العلامات الحيوية (Vitals History)">
                  {patVitals.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">لا توجد قراءات مسجلة لهذا المريض بعد.</p>
                  ) : (
                    <div className="space-y-3">
                      {patVitals.map((v) => (
                        <div key={v.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
                            <span className="font-bold text-slate-700 dark:text-slate-200">بواسطة: {v.recordedBy}</span>
                            <span className="font-mono">{v.recordedAt}</span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                            <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">الضغط BP</p>
                              <p className="text-sm font-extrabold font-mono text-slate-900 dark:text-slate-100">
                                {v.bpSystolic}/{v.bpDiastolic}
                              </p>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">النبض HR</p>
                              <p className="text-sm font-extrabold font-mono text-slate-900 dark:text-slate-100">{v.heartRate} bpm</p>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">الحرارة</p>
                              <p className="text-sm font-extrabold font-mono text-slate-900 dark:text-slate-100">{v.temperature}°C</p>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">الأكسجين SpO2</p>
                              <p className="text-sm font-extrabold font-mono text-emerald-700 dark:text-emerald-400">{v.spO2}%</p>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">BMI</p>
                              <p className="text-sm font-extrabold font-mono text-slate-900 dark:text-slate-100">{v.bmi}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              )}

              {tab === "emr" && (
                <Card title="الزيارات الطبية والروشتات السابقة">
                  {patEncounters.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">لا توجد كشوفات مسجلة بعد.</p>
                  ) : (
                    <div className="space-y-4">
                      {patEncounters.map((enc) => {
                        const doc = state.staff.find((s) => s.id === enc.doctorId);
                        return (
                          <div key={enc.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Badge variant="teal">{enc.icd10Code}</Badge>
                                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                                  {enc.diagnosisAr} ({enc.diagnosisEn})
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                  {enc.date} • {doc?.name}
                                </span>
                                {enc.prescriptions.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setPrintEnc(enc)}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-lg hover:bg-teal-100 cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    طباعة الروشتة
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              <strong>الشكوى:</strong> {enc.chiefComplaint}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              <strong>خطة العلاج:</strong> {enc.treatmentPlan}
                            </p>
                            {enc.prescriptions.length > 0 && (
                              <div className="mt-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl" dir="ltr">
                                <p className="text-[11px] font-bold text-teal-700 dark:text-teal-400 mb-1.5">
                                  E-Prescription ({enc.prescriptions.length} Drugs)
                                </p>
                                <ul className="space-y-1 text-xs text-slate-800 dark:text-slate-200">
                                  {enc.prescriptions.map((rx) => (
                                    <li key={rx.id}>
                                      <strong>{rx.drugName}</strong> ({rx.genericName}) — {rx.dosage} •{" "}
                                      {rx.frequency} • {rx.duration}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>
              )}

              {tab === "lab" && (
                <Card title="نتائج المعمل المركزي (LIS)">
                  {patLabs.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">لا توجد تحاليل مسجلة.</p>
                  ) : (
                    <div className="space-y-3">
                      {patLabs.map((order) => (
                        <div key={order.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
                              {order.orderNumber}
                            </span>
                            <Badge variant={order.status === "completed" ? "emerald" : "amber"}>
                              {order.status === "completed" ? "معتمد" : "قيد التنفيذ"}
                            </Badge>
                          </div>
                          <div className="space-y-1.5" dir="ltr">
                            {order.tests.map((t) => (
                              <div
                                key={t.id}
                                className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800 last:border-0"
                              >
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{t.testName}</span>
                                <span className="font-mono">
                                  <strong
                                    className={
                                      t.flag === "high" || t.flag === "critical"
                                        ? "text-rose-600 dark:text-rose-400"
                                        : "text-slate-900 dark:text-slate-100"
                                    }
                                  >
                                    {t.value || "Pending"} {t.unit}
                                  </strong>{" "}
                                  <span className="text-slate-400">({t.referenceRange})</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              )}

              {tab === "rad" && (
                <Card title="تقارير الأشعة التشخيصية (RIS)">
                  {patRads.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">لا توجد فحوصات أشعة مسجلة.</p>
                  ) : (
                    <div className="space-y-3">
                      {patRads.map((r) => (
                        <div key={r.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100" dir="ltr">
                              {r.modality} — {r.studyName}
                            </span>
                            <Badge variant={r.status === "reported" ? "emerald" : "amber"}>
                              {r.status === "reported" ? "تم التقرير" : "قيد التنفيذ"}
                            </Badge>
                          </div>
                          {r.reportImpression && (
                            <p className="text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg text-slate-700 dark:text-slate-200" dir="ltr">
                              <strong>Impression:</strong> {r.reportImpression}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              )}

              {tab === "stays" && (
                <div className="space-y-4">
                  <Card title={`ملفات التنويم والإقامة الداخلية (${patAdmissions.length})`}>
                    {patAdmissions.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد حالات تنويم مسجلة.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {patAdmissions.map((adm) => {
                          const bed = state.beds.find((b) => b.id === adm.bedId);
                          return (
                            <div key={adm.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                              <div className="flex justify-between items-center">
                                <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
                                  {adm.admissionNumber} • سرير {bed?.bedNumber}
                                </span>
                                <Badge variant={adm.status === "admitted" ? "teal" : "emerald"}>
                                  {adm.status === "admitted" ? "منوّم حالياً" : `خرج بتاريخ ${adm.dischargeDate}`}
                                </Badge>
                              </div>
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{adm.diagnosis}</p>
                              {adm.dischargeSummary && (
                                <p className="text-xs text-slate-600 dark:text-slate-300">
                                  <strong>ملخص الخروج:</strong> {adm.dischargeSummary}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card title={`زيارات الطوارئ (${patErCases.length})`}>
                      {patErCases.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد حالات طوارئ.</p>
                      ) : (
                        <div className="space-y-2">
                          {patErCases.map((er) => (
                            <div key={er.id} className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs">
                              <div className="flex justify-between">
                                <span className="font-mono font-bold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1">
                                  <Siren className="w-3.5 h-3.5" /> {er.erNumber} (ESI {er.triageLevel})
                                </span>
                                <Badge variant="rose">{er.status}</Badge>
                              </div>
                              <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{er.chiefComplaint}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                    <Card title={`العمليات الجراحية (${patSurgeries.length})`}>
                      {patSurgeries.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد عمليات مسجلة.</p>
                      ) : (
                        <div className="space-y-2">
                          {patSurgeries.map((s) => (
                            <div key={s.id} className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 text-xs">
                              <div className="flex justify-between">
                                <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1">
                                  <Scissors className="w-3.5 h-3.5" /> {s.surgeryNumber}
                                </span>
                                <Badge variant="indigo">{s.status}</Badge>
                              </div>
                              <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{s.procedureName}</p>
                              <p className="text-slate-500 dark:text-slate-400 mt-0.5">{s.scheduledDate} • {s.orRoom}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  </div>
                </div>
              )}

              {tab === "dental" && (
                <Card title="مخطط الأسنان المسجّل بملف المريض (FDI Dental Chart)">
                  {latestDentalRecords.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      لا يوجد مخطط أسنان مسجّل لهذا المريض بعد — يتم تسجيله من شاشة عيادة الأسنان.
                    </p>
                  ) : (
                    <DentalChart records={latestDentalRecords} readOnly />
                  )}
                </Card>
              )}

              {tab === "billing" && (
                <Card title="كشف الحساب والفواتير">
                  {patInvoices.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">لا توجد فواتير مسجلة.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {patInvoices.map((inv) => (
                        <div
                          key={inv.id}
                          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <p className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
                              {inv.invoiceNumber}
                            </p>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{inv.departmentName}</p>
                            <p className="text-[11px] text-slate-400">{inv.createdAt}</p>
                          </div>
                          <div className="text-left">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                              {inv.subtotal.toLocaleString("en-US")} {state.settings.currency}
                            </p>
                            <Badge
                              variant={
                                inv.status === "paid"
                                  ? "emerald"
                                  : inv.status === "partial"
                                    ? "amber"
                                    : "rose"
                              }
                            >
                              {inv.status === "paid"
                                ? "مسددة"
                                : inv.status === "partial"
                                  ? "سداد جزئي"
                                  : "غير مسددة"}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              )}

              {tab === "attachments" && (() => {
                const patAttachments = state.patientAttachments.filter(
                  (a) => a.patientId === patient.id
                );
                const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const dataUrl =
                      typeof reader.result === "string" && file.type.startsWith("image/")
                        ? reader.result
                        : undefined;
                    addPatientAttachment({
                      patientId: patient.id,
                      title: attTitle.trim() || file.name,
                      category: attCategory,
                      fileName: file.name,
                      fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
                      dataUrl,
                    });
                    setAttTitle("");
                    e.target.value = "";
                  };
                  reader.readAsDataURL(file);
                };

                return (
                  <Card
                    title={`مرفقات ووثائق المريض (${patAttachments.length})`}
                    subtitle="رفع صور البطاقة الشخصية، كارنيه التأمين، التحاليل أو الأشعة الخارجية"
                  >
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-dashed border-teal-300 dark:border-teal-800 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelCls}>عنوان المرفق (اختياري)</label>
                            <input
                              value={attTitle}
                              onChange={(e) => setAttTitle(e.target.value)}
                              placeholder="مثال: صورة كارنيه التأمين أو أشعة خارجية"
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>تصنيف الوثيقة</label>
                            <select
                              value={attCategory}
                              onChange={(e) =>
                                setAttCategory(e.target.value as PatientAttachment["category"])
                              }
                              className={inputCls}
                            >
                              <option value="كارنيه تأمين">كارنيه تأمين</option>
                              <option value="بطاقة شخصية">بطاقة شخصية</option>
                              <option value="تحليل خارجي">تحليل خارجي</option>
                              <option value="أشعة خارجية">أشعة خارجية</option>
                              <option value="تقرير طبي">تقرير طبي</option>
                            </select>
                          </div>
                        </div>
                        <label className={`${btnPrimary} inline-flex cursor-pointer`}>
                          <Upload className="w-4 h-4" />
                          <span>اختيار ورفع ملف (صورة / PDF)</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {patAttachments.length === 0 ? (
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          لا توجد مرفقات محفوظة لهذا المريض بعد.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {patAttachments.map((att) => (
                            <div
                              key={att.id}
                              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col justify-between gap-2"
                            >
                              {att.dataUrl && (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={att.dataUrl}
                                  alt={att.title}
                                  className="w-full h-32 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                                />
                              )}
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <Badge variant="sky">{att.category}</Badge>
                                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 mt-1 truncate">
                                    {att.title}
                                  </p>
                                  <p className="text-[11px] text-slate-400 font-mono truncate" dir="ltr">
                                    {att.fileName} • {att.fileSizeKb} KB
                                  </p>
                                  <p className="text-[10px] text-slate-400 mt-0.5">
                                    بواسطة {att.uploadedBy} • {att.uploadedAt}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => deletePatientAttachment(att.id)}
                                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer shrink-0"
                                  title="حذف المرفق"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })()}
            </>
          )}
        </div>
      </div>

      {/* Edit Patient Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`تعديل ملف المريض — ${patient?.fullName ?? ""}`}
        subtitle={`رقم الملف: ${patient?.mrn ?? ""}`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>الاسم الكامل (بالعربية)</label>
              <input
                required
                value={editForm.fullName}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    fullName: e.target.value,
                    fullNameEn: transliterateArabicNameToEnglish(e.target.value),
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Full Name (English — تلقائي)</label>
              <input
                value={editForm.fullNameEn}
                onChange={(e) => setEditForm({ ...editForm, fullNameEn: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>الرقم القومي (14 رقم — استخراج ذكي)</label>
              <input
                value={editForm.nationalId}
                maxLength={14}
                onChange={(e) => {
                  const parsed = parseEgyptianNationalId(e.target.value);
                  setEditForm((prev) =>
                    parsed.isValid && parsed.dateOfBirth && parsed.age !== undefined && parsed.gender
                      ? {
                          ...prev,
                          nationalId: parsed.cleaned,
                          dateOfBirth: parsed.dateOfBirth,
                          age: parsed.age,
                          gender: parsed.gender,
                          address: prev.address || `محافظة ${parsed.governorate}`,
                        }
                      : { ...prev, nationalId: parsed.cleaned }
                  );
                }}
                className={`${inputCls} font-mono font-bold`}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>رقم الموبايل</label>
              <input
                required
                value={editForm.phone}
                maxLength={11}
                onChange={(e) =>
                  setEditForm({ ...editForm, phone: validateEgyptianPhone(e.target.value).cleaned })
                }
                className={`${inputCls} font-mono`}
                dir="ltr"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>السن</label>
                <input
                  type="number"
                  value={editForm.age}
                  onChange={(e) => setEditForm({ ...editForm, age: Number(e.target.value) })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>فصيلة الدم</label>
                <select
                  value={editForm.bloodGroup}
                  onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value as Patient["bloodGroup"] })}
                  className={inputCls}
                >
                  {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-", "غير محدد"].map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>شركة التأمين</label>
              <select
                value={editForm.insuranceCompanyId}
                onChange={(e) => setEditForm({ ...editForm, insuranceCompanyId: e.target.value })}
                className={inputCls}
              >
                <option value="">بدون تأمين (نقدي)</option>
                {state.insuranceCompanies.map((ins) => (
                  <option key={ins.id} value={ins.id}>{ins.name} ({ins.defaultCoveragePercent}%)</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>رقم كارنيه التأمين</label>
              <input
                value={editForm.insurancePolicyNumber}
                onChange={(e) => setEditForm({ ...editForm, insurancePolicyNumber: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>حساسية الأدوية (مفصولة بفاصلة)</label>
              <input
                value={editForm.allergiesText}
                onChange={(e) => setEditForm({ ...editForm, allergiesText: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>الأمراض المزمنة (مفصولة بفاصلة)</label>
              <input
                value={editForm.chronicText}
                onChange={(e) => setEditForm({ ...editForm, chronicText: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>العنوان</label>
              <input
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setEditOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>
              <CheckCircle2 className="w-4 h-4" />
              حفظ التعديلات
            </button>
          </div>
        </form>
      </Modal>

      {/* Print Encounter Prescription */}
      {printEnc && patient && (
        <PrescriptionPrintModal
          open={Boolean(printEnc)}
          onClose={() => setPrintEnc(null)}
          settings={state.settings}
          patient={patient}
          doctor={state.staff.find((s) => s.id === printEnc.doctorId)}
          diagnosisEn={printEnc.diagnosisEn}
          diagnosisAr={printEnc.diagnosisAr}
          icd10Code={printEnc.icd10Code}
          prescriptions={printEnc.prescriptions}
          treatmentPlan={printEnc.treatmentPlan}
          followUpDate={printEnc.followUpDate}
          date={printEnc.date.slice(0, 10)}
        />
      )}

      {/* Zero-App Patient Portal QR Modal */}
      <PatientPortalQrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        patient={patient ?? null}
        hospitalName={state.settings.nameAr}
      />
    </div>
  );
}

export default function PatientsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500 dark:text-slate-400">جاري تحميل سجل المرضى...</div>}>
      <PatientsContent />
    </Suspense>
  );
}
