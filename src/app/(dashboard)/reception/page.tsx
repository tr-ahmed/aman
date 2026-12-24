"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Fingerprint,
  History,
  MessageCircle,
  MonitorPlay,
  Phone,
  Printer,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import {
  detectPatientLookupType,
  matchExistingPatients,
  parseEgyptianNationalId,
  transliterateArabicNameToEnglish,
  validateArabicName,
  validateEgyptianPhone,
} from "@/utils/egyptianSmartInput";
import { openWhatsAppMessage } from "@/utils/whatsapp";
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
import type { Appointment, Patient } from "@/types/his";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { PatientPortalQrModal } from "@/components/patients/PatientPortalQrModal";

export default function ReceptionPage() {
  const { state, registerPatient, bookAppointment, updateAppointmentStatus } = useHis();
  const { flags } = useFeatureFlags();

  const [searchQuery, setSearchQuery] = useState("");
  const [aptFilter, setAptFilter] = useState<string>("all");
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [intakeMode, setIntakeMode] = useState<"verify" | "register" | "verified">("verify");
  const [qrOpen, setQrOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [receiptApt, setReceiptApt] = useState<Appointment | null>(null);

  // Booking form state
  const clinicDepts = state.departments.filter((d) => d.type === "clinic" && d.isActive);
  const [deptId, setDeptId] = useState(clinicDepts[0]?.id ?? "dept-im");
  const deptDoctors = state.staff.filter((s) => s.role === "doctor" && s.departmentId === deptId);
  const availableDoctors =
    deptDoctors.length > 0 ? deptDoctors : state.staff.filter((s) => s.role === "doctor");
  const [doctorId, setDoctorId] = useState(availableDoctors[0]?.id ?? state.staff[0]?.id ?? "");
  const [visitType, setVisitType] = useState<Appointment["visitType"]>("كشف جديد");
  const [timeSlot, setTimeSlot] = useState("01:00 م");
  const [paymentStatus, setPaymentStatus] = useState<Appointment["paymentStatus"]>("paid");
  const [notes, setNotes] = useState("");

  // New Patient Modal state (with Smart Auto-Fill)
  const [newPat, setNewPat] = useState({
    fullName: "",
    fullNameEn: "",
    nationalId: "",
    phone: "",
    gender: "male" as "male" | "female",
    age: 30,
    dateOfBirth: "1996-01-01",
    bloodGroup: "O+" as Patient["bloodGroup"],
    address: "",
    insuranceCompanyId: "",
    insurancePolicyNumber: "",
    allergiesText: "",
    chronicText: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
  });
  const [enManuallyEdited, setEnManuallyEdited] = useState(false);

  const nidInfo = parseEgyptianNationalId(newPat.nationalId);
  const phoneInfo = validateEgyptianPhone(newPat.phone);
  const nameInfo = validateArabicName(newPat.fullName);
  const duplicateNidPat =
    nidInfo.isValid && nidInfo.cleaned
      ? state.patients.find((p) => p.nationalId === nidInfo.cleaned)
      : undefined;
  const duplicatePhonePat =
    phoneInfo.isValid && phoneInfo.cleaned
      ? state.patients.find((p) => p.phone === phoneInfo.cleaned)
      : undefined;

  const handleArabicNameChange = (val: string) => {
    setNewPat((prev) => ({
      ...prev,
      fullName: val,
      fullNameEn: enManuallyEdited ? prev.fullNameEn : transliterateArabicNameToEnglish(val),
    }));
  };

  const handleNationalIdChange = (raw: string) => {
    const parsed = parseEgyptianNationalId(raw);
    setNewPat((prev) => {
      if (parsed.isValid && parsed.dateOfBirth && parsed.age !== undefined && parsed.gender) {
        return {
          ...prev,
          nationalId: parsed.cleaned,
          dateOfBirth: parsed.dateOfBirth,
          age: parsed.age,
          gender: parsed.gender,
          address:
            !prev.address.trim() || prev.address.startsWith("محافظة ")
              ? `محافظة ${parsed.governorate}`
              : prev.address,
        };
      }
      return { ...prev, nationalId: parsed.cleaned };
    });
  };

  const handleDeptChange = (nextDeptId: string) => {
    setDeptId(nextDeptId);
    const docs = state.staff.filter((s) => s.role === "doctor" && s.departmentId === nextDeptId);
    if (docs[0]) {
      setDoctorId(docs[0].id);
    } else {
      const anyDoc = state.staff.find((s) => s.role === "doctor");
      if (anyDoc) setDoctorId(anyDoc.id);
    }
  };

  const selectedPatient = state.patients.find((p) => p.id === selectedPatientId);
  const selectedDoctor = state.staff.find((s) => s.id === doctorId);
  const selectedDept = state.departments.find((d) => d.id === deptId);
  const computedFee =
    visitType === "استشارة"
      ? 0
      : selectedDoctor?.consultationFee || selectedDept?.defaultFee || 350;

  // Smart Patient Verification Engine
  const lookupInfo = useMemo(() => detectPatientLookupType(searchQuery), [searchQuery]);
  const smartMatches = useMemo(
    () => matchExistingPatients(searchQuery, state.patients),
    [searchQuery, state.patients]
  );
  const exactMatch = smartMatches[0]?.confidence === "exact" ? smartMatches[0] : null;

  const selectedPatientVisits = useMemo(() => {
    if (!selectedPatient) return [];
    return state.appointments.filter((a) => a.patientId === selectedPatient.id);
  }, [state.appointments, selectedPatient]);

  const selectedPatientUnpaidTotal = useMemo(() => {
    if (!selectedPatient) return 0;
    return state.invoices
      .filter((inv) => inv.patientId === selectedPatient.id && inv.status !== "paid")
      .reduce((sum, inv) => sum + Math.max(0, inv.patientDue - inv.paidAmount), 0);
  }, [state.invoices, selectedPatient]);

  const selectVerifiedPatient = (patient: Patient) => {
    const ins = state.insuranceCompanies.find((c) => c.id === patient.insuranceCompanyId);
    setSelectedPatientId(patient.id);
    setPaymentStatus(ins && ins.status === "active" ? "insurance" : "paid");
    setIntakeMode("verified");
    setSearchQuery("");
  };

  const startInlineSmartRegister = (prefillFromSearch = true) => {
    const raw = prefillFromSearch ? searchQuery.trim() : "";
    const info = detectPatientLookupType(raw);
    let fullName = "";
    let fullNameEn = "";
    let nationalId = "";
    let phone = "";
    let gender: "male" | "female" = "male";
    let age = 30;
    let dateOfBirth = "1996-01-01";
    let address = "محافظة بني سويف";

    if (info.kind === "national_id") {
      nationalId = info.digits.slice(0, 14);
      if (info.nationalIdInfo?.isValid) {
        if (info.nationalIdInfo.dateOfBirth) dateOfBirth = info.nationalIdInfo.dateOfBirth;
        if (info.nationalIdInfo.age !== undefined) age = info.nationalIdInfo.age;
        if (info.nationalIdInfo.gender) gender = info.nationalIdInfo.gender;
        if (info.nationalIdInfo.governorate) address = `محافظة ${info.nationalIdInfo.governorate}`;
      }
    } else if (info.kind === "phone") {
      phone = info.digits.slice(0, 11);
    } else if (info.kind === "name" && raw) {
      fullName = raw;
      fullNameEn = transliterateArabicNameToEnglish(raw);
    }

    setEnManuallyEdited(false);
    setNewPat({
      fullName,
      fullNameEn,
      nationalId,
      phone,
      gender,
      age,
      dateOfBirth,
      bloodGroup: "O+",
      address,
      insuranceCompanyId: "",
      insurancePolicyNumber: "",
      allergiesText: "",
      chronicText: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
    });
    setIntakeMode("register");
  };

  const filteredAppointments = state.appointments.filter((a) =>
    aptFilter === "all" ? true : a.status === aptFilter
  );

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPat.fullName.trim() || !newPat.phone.trim()) return;
    if (duplicateNidPat) {
      selectVerifiedPatient(duplicateNidPat);
      setRegisterOpen(false);
      return;
    }
    const ins = state.insuranceCompanies.find((c) => c.id === newPat.insuranceCompanyId);
    const created = registerPatient({
      fullName: newPat.fullName.trim(),
      fullNameEn:
        newPat.fullNameEn.trim() || transliterateArabicNameToEnglish(newPat.fullName.trim()),
      nationalId: newPat.nationalId.trim() || "29901012201010",
      phone: newPat.phone.trim(),
      gender: newPat.gender,
      age: Number(newPat.age) || 30,
      dateOfBirth: newPat.dateOfBirth,
      bloodGroup: newPat.bloodGroup,
      address: newPat.address.trim() || "محافظة بني سويف",
      insuranceCompanyId: newPat.insuranceCompanyId || undefined,
      insurancePolicyNumber: newPat.insurancePolicyNumber || undefined,
      insuranceCoveragePercent: ins?.defaultCoveragePercent ?? 0,
      allergies: newPat.allergiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      chronicConditions: newPat.chronicText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      emergencyContactName: newPat.emergencyContactName.trim() || "ولي الأمر",
      emergencyContactPhone: newPat.emergencyContactPhone.trim() || newPat.phone.trim(),
    });
    setSelectedPatientId(created.id);
    setIntakeMode("verified");
    setSearchQuery("");
    if (ins) setPaymentStatus("insurance");
    setRegisterOpen(false);
    setEnManuallyEdited(false);
    setNewPat({
      fullName: "",
      fullNameEn: "",
      nationalId: "",
      phone: "",
      gender: "male",
      age: 30,
      dateOfBirth: "1996-01-01",
      bloodGroup: "O+",
      address: "",
      insuranceCompanyId: "",
      insurancePolicyNumber: "",
      allergiesText: "",
      chronicText: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
    });
  };

  const handleBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !doctorId) return;
    const apt = bookAppointment({
      patientId: selectedPatientId,
      departmentId: deptId,
      doctorId,
      timeSlot,
      visitType,
      paymentStatus,
      fee: computedFee,
      notes: notes.trim() || undefined,
    });
    setNotes("");
    setReceiptApt(apt);
  };

  const receiptPatient = receiptApt
    ? state.patients.find((p) => p.id === receiptApt.patientId)
    : null;
  const receiptDept = receiptApt
    ? state.departments.find((d) => d.id === receiptApt.departmentId)
    : null;
  const receiptDoc = receiptApt
    ? state.staff.find((s) => s.id === receiptApt.doctorId)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="الاستقبال وحجز المواعيد والطابور"
        actions={
          <>
            <button type="button" onClick={() => setRegisterOpen(true)} className={btnPrimary}>
              <UserPlus className="w-4 h-4" />
              تسجيل مريض جديد
            </button>
            {flags.zeroAppPatientPortal && (
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className={btnSecondary}
              >
                <QrCode className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                بوابة المريض QR
              </button>
            )}
            {flags.tvQueueDisplay && (
              <Link href="/queue-display" className={btnSecondary}>
                <MonitorPlay className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                شاشة نداء الدور (TV)
              </Link>
            )}
          </>
        }
      />

      {/* Smart 3-Stage Reception Intake Stepper */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          {
            step: 1,
            title: "التحقق الذكي من الهوية",
            desc: "فحص الرقم القومي / الموبايل / الاسم لمنع التكرار",
            active: intakeMode === "verify",
            done: intakeMode === "verified" || intakeMode === "register",
          },
          {
            step: 2,
            title: intakeMode === "register" ? "تسجيل ملف جديد (ذكي)" : "اعتماد ملف المريض",
            desc:
              intakeMode === "register"
                ? "استخراج تلقائي للبيانات من الرقم القومي"
                : selectedPatient
                ? `${selectedPatient.fullName} (${selectedPatient.mrn})`
                : "اختيار ملف قائم أو إنشاء جديد",
            active: intakeMode === "register",
            done: intakeMode === "verified" && Boolean(selectedPatient),
          },
          {
            step: 3,
            title: "حجز الكشف وإصدار الدور",
            desc: "تحديد العيادة والطبيب وتذكرة الطابور",
            active: intakeMode === "verified" && Boolean(selectedPatient),
            done: false,
          },
        ].map((item) => (
          <div
            key={item.step}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition ${
              item.active
                ? "border-teal-600 bg-teal-50/80 dark:bg-teal-950/40"
                : item.done
                ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                item.done
                  ? "bg-emerald-600 text-white"
                  : item.active
                  ? "bg-teal-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500"
              }`}
            >
              {item.done ? <CheckCircle2 className="w-4 h-4" /> : item.step}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {item.title}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 no-print">
        {/* Left: Smart Patient Verification & Inline Intake Gate */}
        <Card
          title={
            intakeMode === "verified"
              ? "1. تم التحقق من ملف المريض ✓"
              : intakeMode === "register"
              ? "1. تسجيل مريض جديد (ملء ذكي)"
              : "1. بوابة التحقق الذكي من المريض"
          }
          action={
            intakeMode !== "verify" ? (
              <button
                type="button"
                onClick={() => {
                  setIntakeMode("verify");
                  setSelectedPatientId("");
                }}
                className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                فحص مريض آخر
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startInlineSmartRegister(true)}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                تسجيل مباشر
              </button>
            )
          }
          className="xl:col-span-5"
        >
          {/* MODE C: Verified Patient Summary Card */}
          {intakeMode === "verified" && selectedPatient ? (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-800 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                        {selectedPatient.fullName}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <Badge variant="teal">{selectedPatient.mrn}</Badge>
                        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          {selectedPatient.age} سنة • {selectedPatient.gender === "male" ? "ذكر" : "أنثى"}
                        </span>
                        {selectedPatient.bloodGroup !== "غير محدد" && (
                          <Badge variant="rose">{selectedPatient.bloodGroup}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/80 dark:bg-slate-900/70 p-2.5 rounded-xl border border-emerald-200/70 dark:border-emerald-900">
                  <div>
                    <span className="text-slate-400 block">رقم الموبايل</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200" dir="ltr">
                      {selectedPatient.phone}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">الرقم القومي</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200" dir="ltr">
                      {selectedPatient.nationalId}
                    </span>
                  </div>
                </div>

                {(() => {
                  const ins = state.insuranceCompanies.find(
                    (c) => c.id === selectedPatient.insuranceCompanyId
                  );
                  return ins ? (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>
                        تأمين فعّال: {ins.name} (تغطية {selectedPatient.insuranceCoveragePercent}%)
                      </span>
                    </div>
                  ) : null;
                })()}

                {selectedPatient.allergies.length > 0 && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>تنبيه حساسية: {selectedPatient.allergies.join("، ")}</span>
                  </div>
                )}

                {selectedPatientUnpaidTotal > 0 && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-800 dark:text-amber-300">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>
                      مستحقات سابقة غير مسددة:{" "}
                      {selectedPatientUnpaidTotal.toLocaleString("en-US")} {state.settings.currency}
                    </span>
                  </div>
                )}
              </div>

              {/* Smart Visit History Insight */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-bold">
                  <History className="w-4 h-4 text-teal-600" />
                  <span>
                    {selectedPatientVisits.length > 0
                      ? `له ${selectedPatientVisits.length} زيارة سابقة بالنظام`
                      : "أول زيارة للمريض بالعيادات"}
                  </span>
                </div>
                {selectedPatientVisits.length > 0 && visitType !== "استشارة" && (
                  <button
                    type="button"
                    onClick={() => setVisitType("استشارة")}
                    className="px-2.5 py-1 rounded-lg bg-teal-600 text-white text-[11px] font-bold hover:bg-teal-700 cursor-pointer"
                  >
                    تطبيق كاستشارة مجانية
                  </button>
                )}
              </div>
            </div>
          ) : intakeMode === "register" ? (
            /* MODE B: Inline Smart Quick-Registration with Live Duplicate Guard */
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-[11px] text-teal-900 dark:text-teal-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
                <span>أدخل الرقم القومي (14 رقم) ليتم ملء العمر والنوع والمحافظة تلقائياً.</span>
              </div>

              {/* Live Duplicate Guard inside Registration */}
              {(duplicateNidPat || duplicatePhonePat) && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-700 space-y-2 text-xs">
                  <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200 font-extrabold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p>تنبيه: هذا المريض مسجل مسبقاً في النظام!</p>
                      <p className="font-semibold text-[11px] mt-0.5">
                        {(duplicateNidPat ?? duplicatePhonePat)?.fullName} —{" "}
                        <span className="font-mono">{(duplicateNidPat ?? duplicatePhonePat)?.mrn}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const existing = duplicateNidPat ?? duplicatePhonePat;
                      if (existing) selectVerifiedPatient(existing);
                    }}
                    className="w-full py-1.5 px-3 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700 cursor-pointer"
                  >
                    استخدام الملف الموجود بدلاً من إنشاء ملف مكرر
                  </button>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    الرقم القومي (14 رقم)
                  </label>
                  <span className="font-mono text-[10px] font-bold text-slate-500">
                    {newPat.nationalId.length}/14
                  </span>
                </div>
                <input
                  value={newPat.nationalId}
                  onChange={(e) => handleNationalIdChange(e.target.value)}
                  maxLength={14}
                  dir="ltr"
                  placeholder="29504122201531"
                  className={`${inputCls} font-mono text-xs`}
                />
                {nidInfo.isValid && (
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                    ✓ {nidInfo.gender === "male" ? "ذكر" : "أنثى"} • {nidInfo.age} سنة • محافظة{" "}
                    {nidInfo.governorate}
                  </p>
                )}
              </div>

              <div>
                <label className={labelCls}>الاسم الرباعي بالعربية *</label>
                <input
                  required
                  value={newPat.fullName}
                  onChange={(e) => handleArabicNameChange(e.target.value)}
                  placeholder="مثال: أحمد محمود عبد الرحمن"
                  className={`${inputCls} text-xs`}
                />
                {newPat.fullNameEn && (
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5" dir="ltr">
                    EN: {newPat.fullNameEn}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>رقم الموبايل *</label>
                  <input
                    required
                    value={newPat.phone}
                    onChange={(e) =>
                      setNewPat((prev) => ({
                        ...prev,
                        phone: validateEgyptianPhone(e.target.value).cleaned,
                      }))
                    }
                    maxLength={11}
                    dir="ltr"
                    placeholder="01012345678"
                    className={`${inputCls} font-mono text-xs`}
                  />
                  {phoneInfo.isValid && phoneInfo.carrier && (
                    <p className="text-[10px] font-bold text-emerald-600 mt-0.5">
                      ✓ {phoneInfo.carrier}
                    </p>
                  )}
                </div>
                <div>
                  <label className={labelCls}>العمر / النوع</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={newPat.age}
                      onChange={(e) =>
                        setNewPat((prev) => ({ ...prev, age: Number(e.target.value) }))
                      }
                      className={`${inputCls} font-mono text-xs text-center`}
                    />
                    <select
                      value={newPat.gender}
                      onChange={(e) =>
                        setNewPat((prev) => ({
                          ...prev,
                          gender: e.target.value as "male" | "female",
                        }))
                      }
                      className={`${inputCls} text-xs`}
                    >
                      <option value="male">ذكر</option>
                      <option value="female">أنثى</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>العنوان / المحافظة</label>
                  <input
                    value={newPat.address}
                    onChange={(e) => setNewPat((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder="محافظة بني سويف"
                    className={`${inputCls} text-xs`}
                  />
                </div>
                <div>
                  <label className={labelCls}>التأمين الطبي (اختياري)</label>
                  <select
                    value={newPat.insuranceCompanyId}
                    onChange={(e) =>
                      setNewPat((prev) => ({ ...prev, insuranceCompanyId: e.target.value }))
                    }
                    className={`${inputCls} text-xs`}
                  >
                    <option value="">نقدي (بدون تأمين)</option>
                    {state.insuranceCompanies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.defaultCoveragePercent}%)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRegisterOpen(true)}
                  className="text-[11px] font-bold text-slate-500 hover:text-teal-700 hover:underline cursor-pointer"
                >
                  إضافة حساسية / أمراض مزمنة (النموذج الكامل)
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIntakeMode("verify")}
                    className={`${btnSecondary} text-xs py-1.5`}
                  >
                    رجوع
                  </button>
                  <button
                    type="submit"
                    disabled={Boolean(duplicateNidPat)}
                    className={`${btnPrimary} text-xs py-1.5 disabled:opacity-50`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    حفظ والمتابعة للحجز
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* MODE A: Smart Verification & Duplicate Prevention Gate */
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-teal-600 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="أدخل الرقم القومي (14 رقم) أو الموبايل أو الاسم أو MRN..."
                    className={`${inputCls} pr-9 pl-9 font-medium`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Live Detected Input Kind Badge */}
                {lookupInfo.kind !== "empty" && (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
                      {lookupInfo.kind === "national_id" ? (
                        <Fingerprint className="w-3.5 h-3.5 text-teal-600" />
                      ) : lookupInfo.kind === "phone" ? (
                        <Phone className="w-3.5 h-3.5 text-teal-600" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                      )}
                      {lookupInfo.labelAr}
                    </span>
                    <span className="font-bold text-slate-500">
                      {smartMatches.length > 0
                        ? `${smartMatches.length} نتيجة`
                        : "لا يوجد تطابق"}
                    </span>
                  </div>
                )}
              </div>

              {/* CASE 1: Exact Match Found (Existing Patient) */}
              {exactMatch && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 dark:border-emerald-700 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      المريض مسجل مسبقاً — {exactMatch.matchReason}
                    </span>
                    <Badge variant="teal">{exactMatch.patient.mrn}</Badge>
                  </div>
                  <div className="text-xs space-y-0.5">
                    <p className="font-black text-sm text-slate-900 dark:text-slate-100">
                      {exactMatch.patient.fullName}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      {exactMatch.patient.age} سنة •{" "}
                      {exactMatch.patient.gender === "male" ? "ذكر" : "أنثى"} •{" "}
                      <span className="font-mono" dir="ltr">
                        {exactMatch.patient.phone}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectVerifiedPatient(exactMatch.patient)}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-600 text-white text-xs font-extrabold hover:bg-emerald-700 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    اعتماد هذا الملف والمتابعة للحجز
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* CASE 2: Possible / High Matches Found */}
              {searchQuery.trim().length > 0 && smartMatches.length > 0 && !exactMatch && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] px-1">
                    <span className="font-extrabold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      تحقق من الملفات المشابهة قبل تسجيل مريض جديد:
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-60 overflow-y-auto pl-1">
                    {smartMatches.map(({ patient: p, matchReason, confidence }) => {
                      const ins = state.insuranceCompanies.find(
                        (c) => c.id === p.insuranceCompanyId
                      );
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => selectVerifiedPatient(p)}
                          className="w-full text-right p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-500 bg-white dark:bg-slate-900 transition cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                              {p.fullName}
                            </p>
                            <Badge variant={confidence === "high" ? "amber" : "slate"}>
                              {matchReason}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                              {p.mrn}
                            </span>
                            <span>•</span>
                            <span className="font-mono" dir="ltr">{p.phone}</span>
                            <span>•</span>
                            <span>{p.age} سنة</span>
                            {ins && (
                              <>
                                <span>•</span>
                                <span className="text-teal-700 dark:text-teal-300 font-bold">
                                  {ins.name}
                                </span>
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => startInlineSmartRegister(true)}
                    className="w-full py-2 px-3 rounded-xl border border-dashed border-teal-500 bg-teal-50/50 dark:bg-teal-950/20 text-teal-800 dark:text-teal-300 text-xs font-extrabold hover:bg-teal-50 dark:hover:bg-teal-950/40 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    ليس أياً منهم — تسجيل مريض جديد بهذه البيانات
                  </button>
                </div>
              )}

              {/* CASE 3: Zero Matches — Ready for Instant Smart Registration */}
              {searchQuery.trim().length >= 2 && smartMatches.length === 0 && (
                <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-2.5 text-center">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center mx-auto">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900 dark:text-slate-100">
                      المريض غير مسجل مسبقاً في النظام
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      يمكنك فتح ملف جديد فوراً مع تعبئة تلقائية للبيانات التي أدخلتها.
                    </p>
                  </div>
                  {lookupInfo.nationalIdInfo?.isValid && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 text-[11px] font-bold text-indigo-800 dark:text-indigo-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      تم استخراج: {lookupInfo.nationalIdInfo.gender === "male" ? "ذكر" : "أنثى"} •{" "}
                      {lookupInfo.nationalIdInfo.age} سنة • محافظة{" "}
                      {lookupInfo.nationalIdInfo.governorate}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => startInlineSmartRegister(true)}
                    className={`${btnPrimary} w-full justify-center`}
                  >
                    <UserPlus className="w-4 h-4" />
                    تسجيل المريض الجديد الآن (ملء تلقائي)
                  </button>
                </div>
              )}

              {/* Default Recent Patients List when Search is Empty */}
              {!searchQuery.trim() && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 px-1">
                    أحدث المرضى المسجلين ({state.patients.length} ملف بالنظام) — اضغط للاعتماد الفوري:
                  </p>
                  <div className="space-y-2 max-h-72 overflow-y-auto pl-1">
                    {state.patients.slice(0, 6).map((p) => {
                      const ins = state.insuranceCompanies.find(
                        (c) => c.id === p.insuranceCompanyId
                      );
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => selectVerifiedPatient(p)}
                          className="w-full text-right p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 bg-white dark:bg-slate-900 transition cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                              {p.fullName}
                            </p>
                            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {p.mrn}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono" dir="ltr">{p.phone}</span>
                            <span>•</span>
                            <span>{p.age} سنة</span>
                            <span>•</span>
                            <span>فصيلة {p.bloodGroup}</span>
                          </div>
                          {ins && (
                            <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50/60 dark:bg-teal-950/60 px-2 py-0.5 rounded-md border border-teal-200 dark:border-teal-800">
                              <ShieldCheck className="w-3 h-3" />
                              {ins.name} (تغطية {p.insuranceCoveragePercent}%)
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Right: Book Appointment & Issue Queue */}
        <Card
          title="2. حجز كشف وإصدار رقم الدور"
          subtitle={
            selectedPatient
              ? `المريض المختار: ${selectedPatient.fullName} (${selectedPatient.mrn})`
              : "اختر مريضاً من القائمة أولاً"
          }
          className="xl:col-span-7"
        >
          <form onSubmit={handleBookSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>العيادة / التخصص</label>
                <select
                  value={deptId}
                  onChange={(e) => handleDeptChange(e.target.value)}
                  className={inputCls}
                >
                  {clinicDepts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameAr} — {d.floor}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>الطبيب المعالج</label>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  className={inputCls}
                >
                  {availableDoctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} ({doc.consultationFee} {state.settings.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>نوع الزيارة</label>
                <select
                  value={visitType}
                  onChange={(e) => setVisitType(e.target.value as Appointment["visitType"])}
                  className={inputCls}
                >
                  <option value="كشف جديد">كشف جديد</option>
                  <option value="استشارة">استشارة (مجانية خلال 14 يوم)</option>
                  <option value="متابعة">متابعة دورية</option>
                  <option value="إجراء طبي">إجراء طبي بالعيادة</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>موعد الدخول المتوقع</label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className={inputCls}
                >
                  {["10:00 ص", "10:30 ص", "11:00 ص", "11:30 ص", "12:00 م", "12:30 م", "01:00 م", "01:30 م", "02:00 م", "05:00 م"].map(
                    (slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className={labelCls}>طريقة السداد وحالة الدفع</label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: "paid", label: "تحصيل نقدي / فيزا فوري" },
                  { id: "insurance", label: "تأمين طبي / تعاقد" },
                  { id: "unpaid", label: "دفع لاحق بالخزنة" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentStatus(opt.id as Appointment["paymentStatus"])}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      paymentStatus === opt.id
                        ? "border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelCls}>ملاحظات الاستقبال (الشكوى الأولية)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: مريض ضغط يطلب مراجعة التحاليل..."
                className={inputCls}
              />
            </div>

            {/* Fee Summary Box */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 text-xs">
                <p className="text-slate-500 dark:text-slate-400">
                  قيمة الكشف:{" "}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {computedFee} {state.settings.currency}
                  </strong>
                </p>
                {paymentStatus === "insurance" && selectedPatient && selectedPatient.insuranceCoveragePercent > 0 && (
                  <p className="text-teal-700 dark:text-teal-400 font-bold">
                    تحمّل التأمين ({selectedPatient.insuranceCoveragePercent}%):{" "}
                    {Math.round((computedFee * selectedPatient.insuranceCoveragePercent) / 100)}{" "}
                    {state.settings.currency} • المتبقي على المريض:{" "}
                    {computedFee -
                      Math.round((computedFee * selectedPatient.insuranceCoveragePercent) / 100)}{" "}
                    {state.settings.currency}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={!selectedPatient}
                className={`${btnPrimary} disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <CalendarPlus className="w-4 h-4" />
                {selectedPatient
                  ? "تأكيد الحجز وإصدار تذكرة الدور"
                  : "يرجى التحقق من المريض في المرحلة 1 أولاً"}
              </button>
            </div>
          </form>
        </Card>
      </div>

      {/* Today's Appointments Table */}
      <Card
        title="قائمة حجوزات وطابور اليوم"
        subtitle={`إجمالي ${filteredAppointments.length} موعد معروض من أصل ${state.appointments.length}`}
        noPadding
        className="no-print"
        action={
          <select
            value={aptFilter}
            onChange={(e) => setAptFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            <option value="all">جميع الحالات</option>
            <option value="booked">محجوز</option>
            <option value="arrived">وصل (للتمريض)</option>
            <option value="triaged">مفروز (للطبيب)</option>
            <option value="in_consultation">داخل العيادة</option>
            <option value="completed">مكتمل</option>
            <option value="cancelled">ملغي</option>
          </select>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">رقم الدور</th>
                <th className="px-4 py-3">المريض</th>
                <th className="px-4 py-3">العيادة والطبيب</th>
                <th className="px-4 py-3">الموعد والنوع</th>
                <th className="px-4 py-3">السداد</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAppointments.map((apt) => {
                const patient = state.patients.find((p) => p.id === apt.patientId);
                const dept = state.departments.find((d) => d.id === apt.departmentId);
                const doc = state.staff.find((s) => s.id === apt.doctorId);
                return (
                  <tr key={apt.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono font-extrabold text-teal-700 dark:text-teal-400 text-base">
                      {apt.queueNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{patient?.fullName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {patient?.mrn} • {patient?.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{dept?.nameAr}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{doc?.name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {apt.timeSlot}
                      </span>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">{apt.visitType}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          apt.paymentStatus === "paid"
                            ? "emerald"
                            : apt.paymentStatus === "insurance"
                              ? "sky"
                              : "rose"
                        }
                      >
                        {apt.paymentStatus === "paid"
                          ? "مدفوع"
                          : apt.paymentStatus === "insurance"
                            ? "تأمين"
                            : "غير مدفوع"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={apt.status}
                        onChange={(e) =>
                          updateAppointmentStatus(apt.id, e.target.value as Appointment["status"])
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 focus:border-teal-500 focus:outline-none"
                      >
                        <option value="booked">محجوز</option>
                        <option value="arrived">وصل (للتمريض)</option>
                        <option value="triaged">تم الفرز (للطبيب)</option>
                        <option value="in_consultation">داخل العيادة</option>
                        <option value="completed">مكتمل</option>
                        <option value="cancelled">ملغي</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {apt.status === "booked" && (
                          <button
                            type="button"
                            onClick={() => updateAppointmentStatus(apt.id, "arrived")}
                            className="inline-flex items-center gap-1 text-xs font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-2 py-1 rounded-lg hover:bg-amber-100 transition cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            وصول
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setReceiptApt(apt)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/60 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          تذكرة / إيصال
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Register New Patient Modal */}
      <Modal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="تسجيل ملف مريض جديد (MPI)"
        subtitle="يتم توليد رقم الملف الطبي MRN تلقائياً وربطه بجميع أقسام المستشفى"
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div className="p-3 rounded-xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>
              <strong>إدخال ذكي فوري:</strong> أدخل <strong>الرقم القومي (14 رقم)</strong> ليتم ملء
              تاريخ الميلاد والسن والنوع والمحافظة تلقائياً، وكتابة الاسم بالعربية تملأ الاسم
              بالإنجليزية تلقائياً مع إمكانية تعديل أي حقل.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>الاسم الرباعي للمريض (بالعربية) *</label>
              <input
                required
                value={newPat.fullName}
                onChange={(e) => handleArabicNameChange(e.target.value)}
                placeholder="مثال: أحمد محمود عبد الله"
                className={`${inputCls} ${
                  newPat.fullName
                    ? nameInfo.isValid
                      ? "border-emerald-400 dark:border-emerald-600"
                      : "border-amber-400 dark:border-amber-600"
                    : ""
                }`}
              />
              {newPat.fullName && (
                <p
                  className={`text-[11px] font-bold mt-1 ${
                    nameInfo.isValid
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {nameInfo.isValid ? "✓ اسم صحيح" : nameInfo.error}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Full Name (English — تلقائي)
                </label>
                {enManuallyEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setEnManuallyEdited(false);
                      setNewPat((p) => ({
                        ...p,
                        fullNameEn: transliterateArabicNameToEnglish(p.fullName),
                      }));
                    }}
                    className="text-[10px] font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    إعادة التوليد التلقائي
                  </button>
                )}
              </div>
              <input
                value={newPat.fullNameEn}
                onChange={(e) => {
                  setEnManuallyEdited(true);
                  setNewPat({ ...newPat, fullNameEn: e.target.value });
                }}
                placeholder="Auto-filled e.g. Ahmed Mahmoud Abdullah"
                className={inputCls}
                dir="ltr"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  الرقم القومي المصري (14 رقم)
                </label>
                <span className="font-mono text-[10px] font-bold text-slate-400">
                  {newPat.nationalId.length} / 14
                </span>
              </div>
              <input
                value={newPat.nationalId}
                onChange={(e) => handleNationalIdChange(e.target.value)}
                placeholder="مثال: 29504150101234"
                maxLength={14}
                className={`${inputCls} font-mono font-bold ${
                  newPat.nationalId
                    ? nidInfo.isValid
                      ? "border-emerald-500 ring-2 ring-emerald-500/15"
                      : "border-rose-400 ring-2 ring-rose-500/15"
                    : ""
                }`}
                dir="ltr"
              />
              {newPat.nationalId && (
                <p
                  className={`text-[11px] font-bold mt-1 ${
                    nidInfo.isValid
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {nidInfo.isValid
                    ? `✓ استخراج ذكي: ${nidInfo.gender === "male" ? "ذكر" : "أنثى"} • ${nidInfo.age} سنة • ${nidInfo.governorate}`
                    : nidInfo.error}
                </p>
              )}
              {duplicateNidPat && (
                <p className="text-[11px] font-extrabold text-amber-700 dark:text-amber-400 mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  مسجل مسبقاً للمريض: {duplicateNidPat.fullName} ({duplicateNidPat.mrn})
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  رقم الموبايل *
                </label>
                <span className="font-mono text-[10px] font-bold text-slate-400">
                  {newPat.phone.length} / 11
                </span>
              </div>
              <input
                required
                value={newPat.phone}
                onChange={(e) =>
                  setNewPat({ ...newPat, phone: validateEgyptianPhone(e.target.value).cleaned })
                }
                placeholder="010xxxxxxxx"
                maxLength={11}
                className={`${inputCls} font-mono font-bold ${
                  newPat.phone
                    ? phoneInfo.isValid
                      ? "border-emerald-500 ring-2 ring-emerald-500/15"
                      : "border-rose-400"
                    : ""
                }`}
                dir="ltr"
              />
              {newPat.phone && (
                <p
                  className={`text-[11px] font-bold mt-1 ${
                    phoneInfo.isValid
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {phoneInfo.isValid ? `✓ رقم صحيح (${phoneInfo.carrier})` : phoneInfo.error}
                </p>
              )}
              {duplicatePhonePat && (
                <p className="text-[11px] font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                  تنبيه: الرقم مسجل للمريض {duplicatePhonePat.fullName}
                </p>
              )}
            </div>

            <div>
              <label className={labelCls}>تاريخ الميلاد (يُملأ تلقائياً وقابل للتعديل)</label>
              <input
                type="date"
                value={newPat.dateOfBirth}
                onChange={(e) => {
                  const dob = e.target.value;
                  const yr = parseInt(dob.slice(0, 4), 10);
                  const computedAge =
                    Number.isFinite(yr) && yr > 1900 ? Math.max(0, new Date().getFullYear() - yr) : newPat.age;
                  setNewPat({ ...newPat, dateOfBirth: dob, age: computedAge });
                }}
                className={`${inputCls} font-mono`}
                dir="ltr"
              />
            </div>

            <div>
              <label className={labelCls}>النوع (يُملأ تلقائياً وقابل للتعديل)</label>
              <select
                value={newPat.gender}
                onChange={(e) => setNewPat({ ...newPat, gender: e.target.value as "male" | "female" })}
                className={inputCls}
              >
                <option value="male">ذكر</option>
                <option value="female">أنثى</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>السن</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={newPat.age}
                  onChange={(e) => setNewPat({ ...newPat, age: Number(e.target.value) })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>فصيلة الدم</label>
                <select
                  value={newPat.bloodGroup}
                  onChange={(e) =>
                    setNewPat({ ...newPat, bloodGroup: e.target.value as Patient["bloodGroup"] })
                  }
                  className={inputCls}
                >
                  {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-", "غير محدد"].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>شركة التأمين / التعاقد</label>
              <select
                value={newPat.insuranceCompanyId}
                onChange={(e) => setNewPat({ ...newPat, insuranceCompanyId: e.target.value })}
                className={inputCls}
              >
                <option value="">بدون تأمين (نقدي)</option>
                {state.insuranceCompanies.map((ins) => (
                  <option key={ins.id} value={ins.id}>
                    {ins.name} ({ins.defaultCoveragePercent}%)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>رقم كارنيه التأمين</label>
              <input
                value={newPat.insurancePolicyNumber}
                onChange={(e) => setNewPat({ ...newPat, insurancePolicyNumber: e.target.value })}
                placeholder="مثال: AXA-99201"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>حساسية أدوية (افصل بفاصلة)</label>
              <input
                value={newPat.allergiesText}
                onChange={(e) => setNewPat({ ...newPat, allergiesText: e.target.value })}
                placeholder="Penicillin, Aspirin"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>أمراض مزمنة (افصل بفاصلة)</label>
              <input
                value={newPat.chronicText}
                onChange={(e) => setNewPat({ ...newPat, chronicText: e.target.value })}
                placeholder="ضغط، سكر، ربو"
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>العنوان</label>
              <input
                value={newPat.address}
                onChange={(e) => setNewPat({ ...newPat, address: e.target.value })}
                placeholder="العنوان بالتفصيل"
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setRegisterOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              <CheckCircle2 className="w-4 h-4" />
              حفظ وإنشاء الملف الطبي
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Queue Ticket & Receipt Modal */}
      <Modal
        open={Boolean(receiptApt)}
        onClose={() => setReceiptApt(null)}
        title="تذكرة الدور وإيصال الحجز"
        maxWidth="max-w-md"
      >
        {receiptApt && receiptPatient && (
          <div className="space-y-4">
            <div className="print-container border-2 border-dashed border-slate-300 rounded-2xl p-5 bg-white text-slate-900 text-center space-y-3">
              <div className="flex flex-col items-center">
                <HospitalLogo variant="full" className="w-28 h-22 mb-1.5 shadow-none border-0 p-0" />
                <p className="text-base font-extrabold text-slate-900">{state.settings.nameAr}</p>
                <p className="text-[11px] text-slate-500">{state.settings.address}</p>
                <p className="text-[11px] text-slate-500">الخط الساخن: {state.settings.hotline}</p>
              </div>
              <div className="py-3 bg-teal-50 rounded-xl border border-teal-200">
                <p className="text-xs font-bold text-teal-700">رقم الدور (Queue Ticket)</p>
                <p className="text-4xl font-black font-mono text-teal-900 mt-1">
                  {receiptApt.queueNumber}
                </p>
              </div>
              <div className="text-right text-xs space-y-1.5 border-t border-slate-200 pt-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">اسم المريض:</span>
                  <span className="font-bold text-slate-900">{receiptPatient.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">رقم الملف (MRN):</span>
                  <span className="font-mono font-bold text-slate-900">{receiptPatient.mrn}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">العيادة:</span>
                  <span className="font-bold text-slate-900">
                    {receiptDept?.nameAr} ({receiptDept?.floor})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">الطبيب:</span>
                  <span className="font-bold text-slate-900">{receiptDoc?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">قيمة الكشف:</span>
                  <span className="font-bold text-teal-700">
                    {receiptApt.fee} {state.settings.currency}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 no-print">
              <button type="button" onClick={() => setReceiptApt(null)} className={btnSecondary}>
                إغلاق
              </button>
              <button
                type="button"
                onClick={() =>
                  openWhatsAppMessage(
                    receiptPatient.phone,
                    `🏥 *${state.settings.nameAr}*\nتأكيد حجزك:\n• *رقم الدور:* ${receiptApt.queueNumber}\n• *المريض:* ${receiptPatient.fullName} (${receiptPatient.mrn})\n• *العيادة:* ${receiptDept?.nameAr ?? ""} (${receiptDept?.floor ?? ""})\n• *الطبيب:* ${receiptDoc?.name ?? ""}\n• *الموعد:* ${receiptApt.timeSlot}\n\nنتمنى لك الشفاء العاجل — الخط الساخن: ${state.settings.hotline}`
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                إرسال واتساب
              </button>
              <button type="button" onClick={() => window.print()} className={btnPrimary}>
                <Printer className="w-4 h-4" />
                طباعة التذكرة والإيصال
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Zero-App Patient Portal QR Modal */}
      <PatientPortalQrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        patient={state.patients.find((p) => p.id === selectedPatientId) ?? state.patients[0] ?? null}
        hospitalName={state.settings.nameAr}
        queueNumber={
          state.appointments.find((a) => a.patientId === selectedPatientId && a.status !== "cancelled")
            ?.queueNumber
        }
      />
    </div>
  );
}
