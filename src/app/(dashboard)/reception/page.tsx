"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MessageCircle,
  MonitorPlay,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import {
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
  const [selectedPatientId, setSelectedPatientId] = useState<string>(state.patients[0]?.id ?? "");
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

  const filteredPatients = state.patients.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      p.mrn.toLowerCase().includes(q) ||
      p.nationalId.includes(q)
    );
  });

  const filteredAppointments = state.appointments.filter((a) =>
    aptFilter === "all" ? true : a.status === aptFilter
  );

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPat.fullName.trim() || !newPat.phone.trim()) return;
    const ins = state.insuranceCompanies.find((c) => c.id === newPat.insuranceCompanyId);
    const created = registerPatient({
      fullName: newPat.fullName.trim(),
      fullNameEn:
        newPat.fullNameEn.trim() || transliterateArabicNameToEnglish(newPat.fullName.trim()),
      nationalId: newPat.nationalId.trim() || "29901010101010",
      phone: newPat.phone.trim(),
      gender: newPat.gender,
      age: Number(newPat.age) || 30,
      dateOfBirth: newPat.dateOfBirth,
      bloodGroup: newPat.bloodGroup,
      address: newPat.address.trim() || "القاهرة الجديدة",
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
        subtitle="تسجيل المرضى الجدد، البحث الفوري، حجز العيادات، وإصدار تذاكر الدور والإيصالات"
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 no-print">
        {/* Left: Quick Patient Lookup */}
        <Card
          title="1. اختيار أو بحث عن مريض"
          subtitle="ابحث بالاسم أو رقم الموبايل أو رقم الملف الطبي (MRN)"
          className="xl:col-span-5"
        >
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="اكتب اسم المريض أو رقم الموبايل..."
              className={`${inputCls} pr-9`}
            />
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
            {filteredPatients.map((p) => {
              const active = p.id === selectedPatientId;
              const ins = state.insuranceCompanies.find((c) => c.id === p.insuranceCompanyId);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedPatientId(p.id);
                    setPaymentStatus(ins && ins.status === "active" ? "insurance" : "paid");
                  }}
                  className={`w-full text-right p-3 rounded-xl border transition cursor-pointer ${
                    active
                      ? "border-teal-600 bg-teal-50/80 dark:bg-teal-950/50 ring-2 ring-teal-500/15"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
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
                    <span>{p.phone}</span>
                    <span>•</span>
                    <span>{p.age} سنة</span>
                    <span>•</span>
                    <span>فصيلة {p.bloodGroup}</span>
                  </div>
                  {ins && (
                    <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-300 bg-white dark:bg-teal-950/60 px-2 py-0.5 rounded-md border border-teal-200 dark:border-teal-800">
                      <ShieldCheck className="w-3 h-3" />
                      {ins.name} (تغطية {p.insuranceCoveragePercent}%)
                    </div>
                  )}
                </button>
              );
            })}
          </div>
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
              <button type="submit" className={btnPrimary}>
                <CalendarPlus className="w-4 h-4" />
                تأكيد الحجز وإصدار تذكرة الدور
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
