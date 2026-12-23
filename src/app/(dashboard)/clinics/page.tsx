"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPlus,
  FileText,
  FlaskConical,
  History,
  MessageCircle,
  Pill,
  Plus,
  Printer,
  RotateCcw,
  ScanLine,
  Smile,
  Sparkles,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { todayStr, useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import {
  DOSAGE_TEMPLATES,
  ICD10_CATALOG,
} from "@/data/catalogs";
import { evaluatePrescriptionSafety } from "@/utils/clinicalSafetyEngine";
import { ClinicalSafetyGuardPanel } from "@/components/clinical/ClinicalSafetyGuardPanel";
import type { Appointment, DentalToothRecord, MedicalEncounter, PrescriptionItem } from "@/types/his";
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
import { DentalChart } from "@/components/clinical/DentalChart";
import { BodyPainMap } from "@/components/clinical/BodyPainMap";
import { VoiceDictationButton } from "@/components/clinical/VoiceDictationButton";
import { PrescriptionPrintModal } from "@/components/print/PrescriptionPrintModal";
import { MedicalDocumentsModal } from "@/components/print/MedicalDocumentsModal";
import { openWhatsAppMessage } from "@/utils/whatsapp";

export default function ClinicsEmrPage() {
  const { state, saveEncounter, updateAppointmentStatus } = useHis();
  const { flags } = useFeatureFlags();

  const clinicDepts = state.departments.filter((d) => d.type === "clinic");
  const isDoctorUser = state.currentUser.role === "doctor" && Boolean(state.currentUser.doctorId);
  const [onlyMyQueue, setOnlyMyQueue] = useState<boolean>(false);
  const [filterDeptId, setFilterDeptId] = useState<string>("all");

  const queueAppointments = useMemo(
    () =>
      state.appointments.filter((a) => {
        if (a.status === "cancelled") return false;
        if (onlyMyQueue && state.currentUser.doctorId && a.doctorId !== state.currentUser.doctorId)
          return false;
        if (filterDeptId !== "all" && a.departmentId !== filterDeptId) return false;
        return true;
      }),
    [state.appointments, filterDeptId, onlyMyQueue, state.currentUser.doctorId]
  );

  const [selectedAptId, setSelectedAptId] = useState<string>(
    queueAppointments.find((a) => a.status === "triaged" || a.status === "in_consultation")?.id ??
      queueAppointments[0]?.id ??
      ""
  );

  const activeApt =
    state.appointments.find((a) => a.id === selectedAptId) ?? queueAppointments[0];
  const activePatient = activeApt
    ? state.patients.find((p) => p.id === activeApt.patientId)
    : undefined;
  const activeDoctor = activeApt
    ? state.staff.find((s) => s.id === activeApt.doctorId)
    : undefined;
  const activeDept = activeApt
    ? state.departments.find((d) => d.id === activeApt.departmentId)
    : undefined;
  const latestVitals = activePatient
    ? state.vitals.find((v) => v.patientId === activePatient.id)
    : undefined;

  const isDentalClinic = activeDept?.code === "DN";

  // Clinical Editor State
  const [activeTab, setActiveTab] = useState<"soap" | "rx" | "orders" | "dental" | "history">("soap");
  const [chiefComplaint, setChiefComplaint] = useState(
    activeApt?.notes || "صداع متكرر مع متابعة قراءات الضغط والسكر"
  );
  const [hpi, setHpi] = useState("");
  const [physicalExam, setPhysicalExam] = useState(
    "Alert, oriented, chest clear to auscultation bilaterally, S1 S2 normal, soft abdomen."
  );
  const [icdQuery, setIcdQuery] = useState("");
  const [icd10Code, setIcd10Code] = useState("I10");
  const [diagnosisEn, setDiagnosisEn] = useState("Essential (primary) hypertension");
  const [diagnosisAr, setDiagnosisAr] = useState("ارتفاع ضغط الدم الأساسي");
  const [treatmentPlan, setTreatmentPlan] = useState("الالتزام بالعلاج اليومي وتقليل الملح والمتابعة بعد أسبوعين.");
  const [followUpDate, setFollowUpDate] = useState("2027-01-04");
  const [disposition, setDisposition] = useState<MedicalEncounter["disposition"]>("discharge");

  // E-Prescription State
  const [drugQuery, setDrugQuery] = useState("");
  const [selectedDrugId, setSelectedDrugId] = useState(state.drugs[2]?.id ?? state.drugs[0]?.id ?? "");
  const [dosage, setDosage] = useState("1 Tablet");
  const [frequency, setFrequency] = useState("OD (Once daily)");
  const [duration, setDuration] = useState("30 Days");
  const [route, setRoute] = useState("Oral");
  const [instructions, setInstructions] = useState("After breakfast");
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([]);

  // CPOE Orders State
  const [selectedLabCodes, setSelectedLabCodes] = useState<string[]>([]);
  const [selectedRadStudies, setSelectedRadStudies] = useState<string[]>([]);

  // Dental Chart State
  const [dentalRecords, setDentalRecords] = useState<DentalToothRecord[]>([
    { toothNumber: 46, condition: "caries", notes: "تسوس عميق يحتاج حشو عصب" },
    { toothNumber: 16, condition: "filled", notes: "حشو قديم بحالة جيدة" },
  ]);

  const [printOpen, setPrintOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [selectedBodyZones, setSelectedBodyZones] = useState<string[]>([]);
  const [isPregnantOrLactating, setIsPregnantOrLactating] = useState(false);
  const [overrideAcknowledged, setOverrideAcknowledged] = useState(false);

  const handleToggleBodyZone = (zoneAr: string, zoneEn: string) => {
    setSelectedBodyZones((prev) => {
      const exists = prev.includes(zoneAr);
      const next = exists ? prev.filter((z) => z !== zoneAr) : [...prev, zoneAr];
      if (!exists) {
        setPhysicalExam((cur) =>
          cur.includes(zoneEn) ? cur : `${cur.trim()} | Tenderness/Finding noted at: ${zoneEn}.`
        );
      }
      return next;
    });
  };

  const handleSelectAppointment = (apt: Appointment) => {
    setSelectedAptId(apt.id);
    const dept = state.departments.find((d) => d.id === apt.departmentId);
    if (apt.status === "triaged") {
      updateAppointmentStatus(apt.id, "in_consultation");
    }
    setChiefComplaint(apt.notes || "");
    setHpi("");
    setPrescriptions([]);
    setSelectedLabCodes([]);
    setSelectedRadStudies([]);
    setDisposition("discharge");
    setIsPregnantOrLactating(false);
    setOverrideAcknowledged(false);

    const prevDental = state.encounters.find(
      (e) => e.patientId === apt.patientId && e.dentalRecords && e.dentalRecords.length > 0
    )?.dentalRecords;
    if (prevDental) {
      setDentalRecords(prevDental);
    } else if (dept?.code === "DN") {
      setDentalRecords([{ toothNumber: 46, condition: "caries", notes: "فحص مبدئي للضرس 46" }]);
    } else {
      setDentalRecords([]);
    }

    if (dept?.code === "DN") {
      setActiveTab("dental");
    } else {
      setActiveTab("soap");
    }
  };

  const selectedDrug = state.drugs.find((d) => d.id === selectedDrugId);

  const addPrescriptionItem = () => {
    if (!selectedDrug) return;
    setPrescriptions((prev) => [
      ...prev,
      {
        id: `rx-tmp-${Date.now()}-${prev.length}`,
        drugId: selectedDrug.id,
        drugName: selectedDrug.brandName,
        genericName: selectedDrug.genericName,
        dosage,
        frequency,
        duration,
        route,
        instructions,
      },
    ]);
  };

  const handleSaveEncounter = () => {
    if (!activeApt || !activePatient || !activeDoctor || !activeDept) return;
    const requestedLabTests = state.labCatalog.filter((t) => selectedLabCodes.includes(t.code)).map(
      (t) => ({
        testCode: t.code,
        testName: t.name,
        category: t.category,
        unit: t.unit,
        referenceRange: t.referenceRange,
        price: t.price,
      })
    );
    const requestedRadiology = state.radiologyCatalog.filter((r) =>
      selectedRadStudies.includes(r.studyName)
    );

    saveEncounter({
      appointmentId: activeApt.id,
      patientId: activePatient.id,
      doctorId: activeDoctor.id,
      departmentId: activeDept.id,
      chiefComplaint,
      historyOfPresentIllness: hpi,
      physicalExam,
      icd10Code,
      diagnosisEn,
      diagnosisAr,
      treatmentPlan,
      prescriptions,
      followUpDate,
      disposition,
      dentalRecords: isDentalClinic || dentalRecords.length > 0 ? dentalRecords : undefined,
      requestedLabTests,
      requestedRadiology,
    });
    setSelectedLabCodes([]);
    setSelectedRadStudies([]);
  };

  const patientEncounters = useMemo(
    () =>
      activePatient
        ? state.encounters.filter((e) => e.patientId === activePatient.id)
        : [],
    [activePatient, state.encounters]
  );

  const priorMedications = useMemo(
    () => patientEncounters.flatMap((e) => e.prescriptions),
    [patientEncounters]
  );

  // Comprehensive Real-Time CDSS Clinical Safety Evaluation
  const safetyEvaluation = useMemo(
    () =>
      evaluatePrescriptionSafety({
        patient: activePatient,
        candidateDrug: selectedDrug,
        currentPrescriptions: prescriptions,
        priorMedications,
        inventory: state.drugs,
        diagnosisText: `${diagnosisAr} ${diagnosisEn}`,
        isPregnantOrLactating,
      }),
    [
      activePatient,
      selectedDrug,
      prescriptions,
      priorMedications,
      state.drugs,
      diagnosisAr,
      diagnosisEn,
      isPregnantOrLactating,
    ]
  );

  const applyClinicalTemplate = (key: "htn" | "gerd" | "urti" | "dm") => {
    const findDrug = (kw: string) =>
      state.drugs.find((d) => d.brandName.toLowerCase().includes(kw.toLowerCase()));
    const makeRx = (kw: string, dsg: string, freq: string, dur: string, instr: string) => {
      const d = findDrug(kw);
      if (!d) return null;
      return {
        id: `rx-tpl-${Date.now()}-${d.id}`,
        drugId: d.id,
        drugName: d.brandName,
        genericName: d.genericName,
        dosage: dsg,
        frequency: freq,
        duration: dur,
        route: "Oral",
        instructions: instr,
      };
    };

    if (key === "htn") {
      setChiefComplaint("متابعة ضغط الدم المرتفع وصداع خفيف صباحاً");
      setIcd10Code("I10");
      setDiagnosisEn("Essential (primary) hypertension");
      setDiagnosisAr("ارتفاع ضغط الدم الأساسي");
      setTreatmentPlan("تقليل الملح، قياس الضغط يومياً، الالتزام بالعلاج والمتابعة بعد أسبوعين.");
      setPrescriptions([makeRx("Concor", "1 Tablet", "OD (Once daily)", "30 Days", "Morning after breakfast")].filter(Boolean) as PrescriptionItem[]);
      setSelectedLabCodes(["CREAT", "LIPID-LDL"]);
    } else if (key === "gerd") {
      setChiefComplaint("حرقة بالمعدة وارتجاع مريء خاصة بعد الأكل وليلاً");
      setIcd10Code("K21.9");
      setDiagnosisEn("Gastro-esophageal reflux disease (GERD)");
      setDiagnosisAr("ارتجاع المريء والتهاب جدار المعدة");
      setTreatmentPlan("تجنب الأكل قبل النوم بـ 3 ساعات، تقليل المنبهات والمقليات.");
      setPrescriptions(
        [
          makeRx("Nexium", "1 Tablet", "OD (Once daily)", "30 Days", "30 min before breakfast"),
          makeRx("Gaviscon", "10 ml", "TID & HS", "14 Days", "After meals and at bedtime"),
        ].filter(Boolean) as PrescriptionItem[]
      );
    } else if (key === "urti") {
      setChiefComplaint("التهاب بالحلق وكحة وارتفاع خفيف بالحرارة منذ يومين");
      setIcd10Code("J06.9");
      setDiagnosisEn("Acute upper respiratory infection");
      setDiagnosisAr("عدوى حادة بالجهاز التنفسي العلوي");
      setTreatmentPlan("راحة، سوائل دافئة، والالتزام بالجرعة المحددة.");
      setPrescriptions(
        [
          makeRx("Zithromax", "1 Tablet", "OD (Once daily)", "3 Days", "1 hour before or 2 hours after food"),
          makeRx("Panadol", "1 Tablet", "TID (Every 8h)", "5 Days", "After food / PRN fever"),
        ].filter(Boolean) as PrescriptionItem[]
      );
    } else if (key === "dm") {
      setChiefComplaint("متابعة دورية للسكري من النوع الثاني ومراجعة التراكمي");
      setIcd10Code("E11.9");
      setDiagnosisEn("Type 2 diabetes mellitus without complications");
      setDiagnosisAr("السكري من النوع الثاني");
      setTreatmentPlan("نظام غذائي متوازن، مشي 30 دقيقة يومياً، ومتابعة تحليل HbA1c.");
      setPrescriptions([makeRx("Glucophage", "1 Tablet", "OD (Once daily)", "30 Days", "With dinner")].filter(Boolean) as PrescriptionItem[]);
      setSelectedLabCodes(["HBA1C", "FBS", "CREAT"]);
    }
  };

  const repeatLastPrescription = () => {
    const lastWithRx = patientEncounters.find((e) => e.prescriptions.length > 0);
    if (!lastWithRx) return;
    setPrescriptions(
      lastWithRx.prescriptions.map((p, idx) => ({
        ...p,
        id: `rx-rep-${Date.now()}-${idx}`,
      }))
    );
    setActiveTab("rx");
  };

  const sendRxWhatsApp = () => {
    if (!activePatient) return;
    const rxLines = prescriptions
      .map((p, i) => `${i + 1}. ${p.drugName} — ${p.dosage} (${p.frequency} • ${p.duration})`)
      .join("\n");
    const msg = `🏥 *${state.settings.nameAr}*\nمرحباً أ/ ${activePatient.fullName}\nملخص زيارتك مع ${activeDoctor?.name ?? "الطبيب المعالج"}:\n\n🩺 *التشخيص:* ${diagnosisAr}\n${rxLines ? `\n💊 *الروشتة الإلكترونية:*\n${rxLines}\n` : ""}${followUpDate ? `\n📅 *موعد الاستشارة القادمة:* ${followUpDate}` : ""}\n\nنتمنى لك الشفاء العاجل — الخط الساخن: ${state.settings.hotline}`;
    openWhatsAppMessage(activePatient.phone, msg);
  };
  const patientLabs = activePatient
    ? state.labOrders.filter((l) => l.patientId === activePatient.id)
    : [];
  const patientRads = activePatient
    ? state.radiologyOrders.filter((r) => r.patientId === activePatient.id)
    : [];

  const filteredIcd = ICD10_CATALOG.filter((item) => {
    const q = icdQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.code.toLowerCase().includes(q) ||
      item.en.toLowerCase().includes(q) ||
      item.ar.includes(q)
    );
  }).slice(0, 6);

  const filteredDrugs = state.drugs.filter((d) => {
    const q = drugQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      d.brandName.toLowerCase().includes(q) ||
      d.genericName.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="شاشة الطبيب والملف الطبي الإلكتروني (OPD & EMR)"
        subtitle="إدارة الكشف الطبي، التشخيص بأكواد ICD-10، الروشتة الإلكترونية الإنجليزية، طلبات المعمل والأشعة، ومخطط الأسنان"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isDoctorUser && (
              <button
                type="button"
                onClick={() => setOnlyMyQueue((v) => !v)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  onlyMyQueue
                    ? "border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                }`}
              >
                {onlyMyQueue ? "مرضاي فقط ✓" : "عرض مرضاي فقط"}
              </button>
            )}
            <select
              value={filterDeptId}
              onChange={(e) => setFilterDeptId(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <option value="all">جميع العيادات التخصصية</option>
              {clinicDepts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nameAr}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={sendRxWhatsApp}
              disabled={!activePatient}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-2 text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition cursor-pointer disabled:opacity-50"
            >
              <MessageCircle className="w-4 h-4" />
              إرسال واتساب
            </button>
            <button
              type="button"
              onClick={() => setDocsOpen(true)}
              disabled={!activePatient}
              className={btnSecondary}
            >
              <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              تقارير وإجازات مرضية
            </button>
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              disabled={!activePatient}
              className={btnSecondary}
            >
              <Printer className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              طباعة الروشتة
            </button>
            <button
              type="button"
              onClick={handleSaveEncounter}
              disabled={!activePatient}
              className={btnPrimary}
            >
              <CheckCircle2 className="w-4 h-4" />
              اعتماد وحفظ الكشف والطلبات
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 no-print">
        {/* Clinic Queue Column */}
        <Card
          title={`طابور العيادة (${queueAppointments.length})`}
          subtitle="اختر المريض لبدء الكشف"
          className="xl:col-span-3"
        >
          <div className="space-y-2 max-h-[680px] overflow-y-auto">
            {queueAppointments.map((apt) => {
              const pat = state.patients.find((p) => p.id === apt.patientId);
              const dept = state.departments.find((d) => d.id === apt.departmentId);
              const isSelected = activeApt?.id === apt.id;
              return (
                <button
                  key={apt.id}
                  type="button"
                  onClick={() => handleSelectAppointment(apt)}
                  className={`w-full text-right p-3 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? "border-teal-600 bg-teal-50/90 dark:bg-teal-950/50 ring-2 ring-teal-500/15"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-extrabold text-teal-700 dark:text-teal-400 text-sm">
                      {apt.queueNumber}
                    </span>
                    <Badge
                      variant={
                        apt.status === "in_consultation"
                          ? "sky"
                          : apt.status === "triaged"
                            ? "teal"
                            : apt.status === "completed"
                              ? "emerald"
                              : "amber"
                      }
                    >
                      {apt.status === "in_consultation"
                        ? "داخل العيادة"
                        : apt.status === "triaged"
                          ? "جاهز (مفروز)"
                          : apt.status === "completed"
                            ? "مكتمل"
                            : "انتظار فرز"}
                    </Badge>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1">{pat?.fullName}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{dept?.nameAr}</p>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Main Clinical Cockpit */}
        <div className="xl:col-span-9 space-y-4">
          {!activePatient ? (
            <Card>
              <EmptyState icon={Stethoscope} title="اختر مريضاً من قائمة الانتظار للبدء" />
            </Card>
          ) : (
            <>
              {/* Patient Clinical Header + Latest Vitals */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                        {activePatient.fullName}
                      </h2>
                      <Badge variant="teal">{activePatient.mrn}</Badge>
                      <Badge variant="slate">
                        {activePatient.age} سنة • {activePatient.gender === "male" ? "ذكر" : "أنثى"}
                      </Badge>
                      <Badge variant="rose">فصيلة {activePatient.bloodGroup}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {activeDept?.nameAr} — {activeDoctor?.name} • سبب الزيارة:{" "}
                      <strong className="text-slate-700 dark:text-slate-200">{activeApt?.notes || activeApt?.visitType}</strong>
                    </p>
                  </div>

                  {activePatient.allergies.length > 0 && (
                    <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-xs font-extrabold text-rose-800 dark:text-rose-300 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span>حساسية: {activePatient.allergies.join(" • ")}</span>
                    </div>
                  )}
                </div>

                {/* Vitals Strip */}
                {latestVitals && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">BP ضغط</p>
                      <p
                        className={`text-xs font-mono font-extrabold ${
                          latestVitals.bpSystolic >= 140 ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-slate-100"
                        }`}
                      >
                        {latestVitals.bpSystolic}/{latestVitals.bpDiastolic}
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">HR نبض</p>
                      <p className="text-xs font-mono font-extrabold text-slate-900 dark:text-slate-100">
                        {latestVitals.heartRate} bpm
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Temp حرارة</p>
                      <p className="text-xs font-mono font-extrabold text-slate-900 dark:text-slate-100">
                        {latestVitals.temperature}°C
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">SpO2 أكسجين</p>
                      <p className="text-xs font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                        {latestVitals.spO2}%
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">RBS سكر</p>
                      <p className="text-xs font-mono font-extrabold text-slate-900 dark:text-slate-100">
                        {latestVitals.bloodSugar ?? "—"} mg/dL
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">BMI</p>
                      <p className="text-xs font-mono font-extrabold text-slate-900 dark:text-slate-100">
                        {latestVitals.bmi}
                      </p>
                    </div>
                  </div>
                )}

                {/* Clinical Tabs */}
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {[
                    { id: "soap", label: "الكشف والتشخيص (SOAP)", icon: FileText },
                    { id: "rx", label: `الروشتة الإلكترونية (${prescriptions.length})`, icon: Pill },
                    {
                      id: "orders",
                      label: `طلبات المعمل والأشعة (${selectedLabCodes.length + selectedRadStudies.length})`,
                      icon: FlaskConical,
                    },
                    { id: "dental", label: "مخطط الأسنان (Dental Chart)", icon: Smile },
                    { id: "history", label: `التاريخ والنتائج (${patientEncounters.length + patientLabs.length})`, icon: History },
                  ].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id as typeof activeTab)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          activeTab === t.id
                            ? "bg-teal-600 text-white shadow-xs"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TAB 1: SOAP & ICD-10 */}
              {activeTab === "soap" && (
                <Card
                  title="تقييم الطبيب والتشخيص الطبي (SOAP Notes + ICD-10)"
                  action={
                    patientEncounters.some((e) => e.prescriptions.length > 0) && (
                      <button
                        type="button"
                        onClick={repeatLastPrescription}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-700 dark:text-teal-300 hover:bg-teal-100 transition cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        تكرار آخر روشتة
                      </button>
                    )
                  }
                >
                  <div className="space-y-4">
                    {/* 1-Click Smart Clinical Templates */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1 ml-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        قوالب كشف سريعة (ضغطة واحدة):
                      </span>
                      {[
                        { id: "htn", label: "متابعة ضغط (HTN)" },
                        { id: "dm", label: "متابعة سكري (T2DM)" },
                        { id: "gerd", label: "ارتجاع مريء (GERD)" },
                        { id: "urti", label: "نزلة برد / عدوى تنفسية" },
                      ].map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyClinicalTemplate(tpl.id as "htn" | "gerd" | "urti" | "dm")}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 hover:text-teal-700 transition cursor-pointer"
                        >
                          ⚡ {tpl.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            الشكوى الرئيسية (Chief Complaint)
                          </label>
                          <VoiceDictationButton
                            lang="ar-EG"
                            label="إملاء عربي"
                            onTranscript={(t) =>
                              setChiefComplaint((prev) => (prev ? `${prev} ${t}` : t))
                            }
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={chiefComplaint}
                          onChange={(e) => setChiefComplaint(e.target.value)}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>تاريخ المرض الحالي (HPI)</label>
                        <textarea
                          rows={2}
                          value={hpi}
                          onChange={(e) => setHpi(e.target.value)}
                          placeholder="بداية الأعراض، المدة، العوامل المؤثرة..."
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          الفحص الإكلينيكي (Physical Examination — English / Arabic)
                        </label>
                        {flags.voiceDictation && (
                          <VoiceDictationButton
                            lang="en-US"
                            label="Voice (EN)"
                            onTranscript={(t) =>
                              setPhysicalExam((prev) => (prev ? `${prev} ${t}` : t))
                            }
                          />
                        )}
                      </div>
                      <textarea
                        rows={2}
                        value={physicalExam}
                        onChange={(e) => setPhysicalExam(e.target.value)}
                        className={inputCls}
                        dir="ltr"
                      />
                    </div>

                    {/* 3D Interactive Anatomical Body Pain Map */}
                    {flags.anatomyBodyMap && (
                      <BodyPainMap
                        selectedZones={selectedBodyZones}
                        onToggleZone={handleToggleBodyZone}
                      />
                    )}

                    {/* ICD-10 Picker */}
                    <div className="p-4 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/70 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-extrabold text-teal-900 dark:text-teal-300">
                          التشخيص الدولي (ICD-10 Diagnosis Picker)
                        </label>
                        <input
                          type="text"
                          value={icdQuery}
                          onChange={(e) => setIcdQuery(e.target.value)}
                          placeholder="ابحث بالكود أو الاسم (مثال: I10, Diabetes, GERD, ضغط)..."
                          className="rounded-lg border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 px-3 py-1 text-xs text-slate-900 dark:text-slate-100 w-72 focus:outline-none focus:border-teal-500"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {filteredIcd.map((item) => (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() => {
                              setIcd10Code(item.code);
                              setDiagnosisEn(item.en);
                              setDiagnosisAr(item.ar);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                              icd10Code === item.code
                                ? "bg-teal-700 text-white border-teal-700"
                                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400"
                            }`}
                          >
                            <span className="font-mono ml-1">{item.code}</span> {item.ar}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelCls}>كود ICD-10</label>
                          <input
                            value={icd10Code}
                            onChange={(e) => setIcd10Code(e.target.value)}
                            className={`${inputCls} font-mono font-bold`}
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Diagnosis (English)</label>
                          <input
                            value={diagnosisEn}
                            onChange={(e) => setDiagnosisEn(e.target.value)}
                            className={inputCls}
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className={labelCls}>التشخيص بالعربية</label>
                          <input
                            value={diagnosisAr}
                            onChange={(e) => setDiagnosisAr(e.target.value)}
                            className={inputCls}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label className={labelCls}>خطة العلاج وتعليمات المريض</label>
                        <input
                          value={treatmentPlan}
                          onChange={(e) => setTreatmentPlan(e.target.value)}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>قرار الطبيب (Disposition — توجيه تلقائي)</label>
                        <select
                          value={disposition}
                          onChange={(e) =>
                            setDisposition(e.target.value as MedicalEncounter["disposition"])
                          }
                          className={inputCls}
                        >
                          <option value="discharge">خروج بالروشتة والمتابعة</option>
                          <option value="admit_ipd">تحويل للتنويم بالقسم الداخلي (IPD)</option>
                          <option value="admit_icu">تحويل للعناية المركزة (ICU)</option>
                          <option value="schedule_or">تحديد عملية جراحية (OR)</option>
                          <option value="er_observation">ملاحظة بالطوارئ (ER)</option>
                        </select>
                      </div>
                    </div>

                    <div className="w-60">
                      <label className={labelCls}>تاريخ الاستشارة / المتابعة القادمة</label>
                      <input
                        type="date"
                        value={followUpDate}
                        onChange={(e) => setFollowUpDate(e.target.value)}
                        className={inputCls}
                        dir="ltr"
                      />
                    </div>
                  </div>
                </Card>
              )}

              {/* TAB 2: E-PRESCRIPTION */}
              {activeTab === "rx" && (
                <Card
                  title="الروشتة الإلكترونية السريعة (E-Prescription)"
                  subtitle="يدعم الإدخال الإنجليزي، فحص رصيد الصيدلية، التنبيه التلقائي للحساسية، والطباعة الفورية"
                  action={
                    <button type="button" onClick={() => setPrintOpen(true)} className={btnSecondary}>
                      <Printer className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      معاينة وطباعة
                    </button>
                  }
                >
                  <div className="space-y-4">
                    {/* Comprehensive CDSS Clinical Safety & Dosing Guard */}
                    {flags.cdssSafetyGuard && activePatient && (
                      <ClinicalSafetyGuardPanel
                        patient={activePatient}
                        candidateDrug={selectedDrug}
                        evaluation={safetyEvaluation}
                        defaultWeightKg={latestVitals?.weightKg}
                        isPregnantOrLactating={isPregnantOrLactating}
                        onTogglePregnant={() => setIsPregnantOrLactating((v) => !v)}
                        onSwapDrug={(altId) => {
                          setSelectedDrugId(altId);
                          setOverrideAcknowledged(false);
                        }}
                        onApplyCalculatedDose={(d, f, inst) => {
                          setDosage(d);
                          setFrequency(f);
                          setInstructions(inst);
                        }}
                        overrideAcknowledged={overrideAcknowledged}
                        onToggleOverride={() => setOverrideAcknowledged((v) => !v)}
                      />
                    )}

                    {/* Drug Selector & Quick Templates */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>بحث سريع في أدوية المستشفى</label>
                          <input
                            value={drugQuery}
                            onChange={(e) => setDrugQuery(e.target.value)}
                            placeholder="Search brand or generic (e.g. Augmentin, Concor, Nexium)..."
                            className={inputCls}
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className={labelCls}>اختر الدواء (مع الرصيد المتاح بالصيدلية)</label>
                          <select
                            value={selectedDrugId}
                            onChange={(e) => setSelectedDrugId(e.target.value)}
                            className={inputCls}
                            dir="ltr"
                          >
                            {filteredDrugs.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.brandName} ({d.genericName}) — Stock: {d.stockQty}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* 1-Click Dosage Templates */}
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                          قوالب جرعات جاهزة بضغطة زر (توفير وقت الطبيب):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {DOSAGE_TEMPLATES.map((tpl) => (
                            <button
                              key={tpl.label}
                              type="button"
                              onClick={() => {
                                setDosage(tpl.dosage);
                                setFrequency(tpl.frequency);
                                setDuration(tpl.duration);
                                setRoute(tpl.route);
                                setInstructions(tpl.instructions);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-400 transition cursor-pointer"
                            >
                              {tpl.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5" dir="ltr">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Dosage</label>
                          <input value={dosage} onChange={(e) => setDosage(e.target.value)} className={inputCls} />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Frequency</label>
                          <input value={frequency} onChange={(e) => setFrequency(e.target.value)} className={inputCls} />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Duration</label>
                          <input value={duration} onChange={(e) => setDuration(e.target.value)} className={inputCls} />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Route</label>
                          <input value={route} onChange={(e) => setRoute(e.target.value)} className={inputCls} />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Instructions</label>
                          <input value={instructions} onChange={(e) => setInstructions(e.target.value)} className={inputCls} />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {flags.cdssSafetyGuard && safetyEvaluation.criticalCount > 0 && !overrideAcknowledged ? (
                          <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                            يُرجى استبدال الدواء ببديل آمن أو تفعيل إقرار الطبيب (GAHAR Override) قبل الإضافة.
                          </p>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={addPrescriptionItem}
                          disabled={flags.cdssSafetyGuard && safetyEvaluation.criticalCount > 0 && !overrideAcknowledged}
                          className={btnPrimary}
                        >
                          <Plus className="w-4 h-4" />
                          إضافة الدواء للروشتة
                        </button>
                      </div>
                    </div>

                    {/* Current Prescription Table */}
                    {prescriptions.length === 0 ? (
                      <EmptyState
                        icon={Pill}
                        title="لم تتم إضافة أدوية للروشتة بعد"
                        description="اختر الدواء والجرعة من الأعلى ثم اضغط إضافة، وستُرسل للصيدلية تلقائياً عند حفظ الكشف."
                      />
                    ) : (
                      <div className="space-y-2" dir="ltr">
                        {prescriptions.map((item, idx) => (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                                {idx + 1}. {item.drugName}{" "}
                                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                                  ({item.genericName})
                                </span>
                              </p>
                              <p className="text-xs text-teal-700 dark:text-teal-400 font-semibold mt-0.5">
                                {item.dosage} • {item.frequency} • {item.duration} • {item.route} —{" "}
                                {item.instructions}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setPrescriptions((prev) => prev.filter((x) => x.id !== item.id))
                              }
                              className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              )}

              {/* TAB 3: CPOE LAB & RADIOLOGY ORDERS */}
              {activeTab === "orders" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Card
                    title="طلب تحاليل معملية (LIS Orders)"
                    subtitle="تُرسل تلقائياً للمعمل بباركود وتُفوتر بالخزنة فور اعتماد الكشف"
                  >
                    <div className="space-y-2 max-h-96 overflow-y-auto" dir="ltr">
                      {state.labCatalog.map((t) => {
                        const checked = selectedLabCodes.includes(t.code);
                        return (
                          <label
                            key={t.code}
                            className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                              checked
                                ? "border-teal-600 bg-teal-50 dark:bg-teal-950/50"
                                : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedLabCodes((prev) =>
                                    prev.includes(t.code)
                                      ? prev.filter((c) => c !== t.code)
                                      : [...prev, t.code]
                                  )
                                }
                                className="accent-teal-600 w-4 h-4"
                              />
                              <div>
                                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{t.name}</p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {t.category} • Ref: {t.referenceRange}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
                              {t.price} {state.settings.currency}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </Card>

                  <Card
                    title="طلب فحوصات أشعة (RIS Orders)"
                    subtitle="تُرسل تلقائياً لقسم الأشعة التشخيصية وتُفوتر بالخزنة"
                  >
                    <div className="space-y-2 max-h-96 overflow-y-auto" dir="ltr">
                      {state.radiologyCatalog.map((r) => {
                        const checked = selectedRadStudies.includes(r.studyName);
                        return (
                          <label
                            key={r.studyName}
                            className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                              checked
                                ? "border-sky-600 bg-sky-50 dark:bg-sky-950/50"
                                : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedRadStudies((prev) =>
                                    prev.includes(r.studyName)
                                      ? prev.filter((s) => s !== r.studyName)
                                      : [...prev, r.studyName]
                                  )
                                }
                                className="accent-sky-600 w-4 h-4"
                              />
                              <div>
                                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{r.studyName}</p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {r.modality} • {r.bodyPart}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-bold text-sky-700 dark:text-sky-400">
                              {r.price} {state.settings.currency}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </Card>
                </div>
              )}

              {/* TAB 4: INTERACTIVE DENTAL CHART */}
              {activeTab === "dental" && (
                <Card
                  title="مخطط الأسنان التفاعلي (Interactive FDI Dental Chart)"
                  subtitle="اضغط على أي سن لتحديد التشخيص وخطة العلاج — يُحفظ تلقائياً ضمن ملف المريض"
                >
                  {flags.dentalOdontogram ? (
                    <DentalChart records={dentalRecords} onChange={setDentalRecords} />
                  ) : (
                    <p className="text-xs text-slate-500 text-center py-8">
                      مخطط الأسنان التفاعلي موقوف حالياً من مركز التحكم في المزايا المتقدمة.
                    </p>
                  )}
                </Card>
              )}

              {/* TAB 5: HISTORY & RESULTS */}
              {activeTab === "history" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Card title={`الزيارات السابقة (${patientEncounters.length})`}>
                    {patientEncounters.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد زيارات سابقة.</p>
                    ) : (
                      <div className="space-y-3">
                        {patientEncounters.map((e) => (
                          <div key={e.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                            <div className="flex justify-between items-center text-xs">
                              <Badge variant="teal">{e.icd10Code}</Badge>
                              <span className="font-mono text-slate-500 dark:text-slate-400">{e.date}</span>
                            </div>
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1.5">
                              {e.diagnosisAr} ({e.diagnosisEn})
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{e.treatmentPlan}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card title="نتائج المعمل والأشعة المعتمدة">
                    <div className="space-y-3">
                      {patientLabs.map((lab) => (
                        <div key={lab.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="font-mono font-bold text-teal-700 dark:text-teal-400 flex items-center gap-1">
                              <FlaskConical className="w-3.5 h-3.5" /> {lab.orderNumber}
                            </span>
                            <Badge variant={lab.status === "completed" ? "emerald" : "amber"}>
                              {lab.status === "completed" ? "معتمد" : "قيد التنفيذ"}
                            </Badge>
                          </div>
                          <div dir="ltr" className="space-y-1">
                            {lab.tests.map((t) => (
                              <div key={t.id} className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                                <span>{t.testName}</span>
                                <strong className={t.flag === "high" || t.flag === "critical" ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-slate-100"}>
                                  {t.value || "Pending"} {t.unit}
                                </strong>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}

                      {patientRads.map((rad) => (
                        <div key={rad.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-bold text-sky-800 dark:text-sky-300 flex items-center gap-1">
                              <ScanLine className="w-3.5 h-3.5" /> {rad.studyName}
                            </span>
                            <Badge variant={rad.status === "reported" ? "emerald" : "amber"}>
                              {rad.status === "reported" ? "معتمد" : "قيد التنفيذ"}
                            </Badge>
                          </div>
                          {rad.reportImpression && (
                            <p className="text-xs text-slate-600 dark:text-slate-300" dir="ltr">
                              {rad.reportImpression}
                            </p>
                          )}
                        </div>
                      ))}

                      {patientLabs.length === 0 && patientRads.length === 0 && (
                        <EmptyState icon={ClipboardPlus} title="لا توجد نتائج تحاليل أو أشعة بعد" />
                      )}
                    </div>
                  </Card>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Printable Prescription Modal */}
      <PrescriptionPrintModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        settings={state.settings}
        patient={activePatient}
        doctor={activeDoctor}
        diagnosisEn={diagnosisEn}
        diagnosisAr={diagnosisAr}
        icd10Code={icd10Code}
        prescriptions={prescriptions}
        treatmentPlan={treatmentPlan}
        followUpDate={followUpDate}
        date={todayStr()}
      />

      {/* Official Medical Report, Sick Leave & Consent Print Modal */}
      <MedicalDocumentsModal
        open={docsOpen}
        onClose={() => setDocsOpen(false)}
        settings={state.settings}
        patient={activePatient}
        doctor={activeDoctor}
        diagnosisAr={diagnosisAr}
        diagnosisEn={diagnosisEn}
        icd10Code={icd10Code}
        treatmentPlan={treatmentPlan}
        date={todayStr()}
      />
    </div>
  );
}
