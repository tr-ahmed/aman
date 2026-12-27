"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  CreditCard,
  FlaskConical,
  LogOut,
  Plus,
  ScanLine,
  ShieldAlert,
  Siren,
  Stethoscope,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import type { EmergencyCase, EsiTriageLevel, Invoice } from "@/types/his";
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

const ESI_META: Record<
  EsiTriageLevel,
  { label: string; bg: string; text: string; border: string }
> = {
  1: { label: "ESI 1 — إنعاش فوري (أحمر)", bg: "bg-rose-600", text: "text-white", border: "border-rose-700" },
  2: { label: "ESI 2 — حرج جداً (برتقالي)", bg: "bg-orange-500", text: "text-white", border: "border-orange-600" },
  3: { label: "ESI 3 — عاجل (أصفر)", bg: "bg-amber-400", text: "text-slate-900", border: "border-amber-500" },
  4: { label: "ESI 4 — أقل استعجالاً (أخضر)", bg: "bg-emerald-500", text: "text-white", border: "border-emerald-600" },
  5: { label: "ESI 5 — غير طارئ (أزرق)", bg: "bg-sky-500", text: "text-white", border: "border-sky-600" },
};

export default function EmergencyPage() {
  const {
    state,
    createEmergencyCase,
    updateEmergencyCase,
    transferErToInpatient,
    createLabOrder,
    createRadiologyOrder,
    payInvoice,
    notify,
  } = useHis();

  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "closed">("all");
  const [newInterventionMap, setNewInterventionMap] = useState<Record<string, string>>({});
  const [transferCase, setTransferCase] = useState<EmergencyCase | null>(null);
  const [labModalCase, setLabModalCase] = useState<EmergencyCase | null>(null);
  const [selectedLabCodes, setSelectedLabCodes] = useState<string[]>([]);
  const [labPriority, setLabPriority] = useState<"stat" | "urgent" | "routine">("stat");
  const [labSearch, setLabSearch] = useState("");

  const [radModalCase, setRadModalCase] = useState<EmergencyCase | null>(null);
  const [selectedRadId, setSelectedRadId] = useState<string>("");
  const [radPriority, setRadPriority] = useState<"stat" | "urgent" | "routine">("stat");
  const [radModalityFilter, setRadModalityFilter] = useState<string>("all");

  // Financial Clearance & Discharge Modal state
  const [clearanceCase, setClearanceCase] = useState<EmergencyCase | null>(null);
  const [clearancePayMethod, setClearancePayMethod] = useState<Invoice["paymentMethod"]>("cash");

  const getPatientUnpaidInvoices = (patientId: string) =>
    state.invoices.filter((i) => i.patientId === patientId && i.status !== "paid");

  const getPatientBalanceDue = (patientId: string) =>
    getPatientUnpaidInvoices(patientId).reduce(
      (sum, inv) => sum + Math.max(0, inv.patientDue - inv.paidAmount),
      0
    );

  const requestErDischarge = (er: EmergencyCase) => {
    const due = getPatientBalanceDue(er.patientId);
    if (due > 0) {
      setClearanceCase(er);
      setClearancePayMethod("cash");
      notify(
        "warning",
        "لا يمكن خروج المريض قبل تسوية الحساب المالي",
        `يوجد رصيد مستحق بقيمة ${due.toLocaleString("en-US")} ${state.settings.currency} — يرجى التحصيل أولاً.`
      );
      return;
    }
    updateEmergencyCase(er.id, {
      status: "discharged",
      dispositionNotes: "خروج مستقر — تم التحقق من خلو الطرف المالي ✓",
    });
  };

  const handleSettleAndDischarge = () => {
    if (!clearanceCase) return;
    const openInvoices = getPatientUnpaidInvoices(clearanceCase.patientId);
    openInvoices.forEach((inv) => {
      const rem = Math.max(0, inv.patientDue - inv.paidAmount);
      if (rem > 0) {
        payInvoice(inv.id, rem, clearancePayMethod);
      }
    });
    updateEmergencyCase(clearanceCase.id, {
      status: "discharged",
      dispositionNotes: `خروج مستقر — تم تحصيل كامل المستحقات (${openInvoices.length} فاتورة) وخلو الطرف المالي ✓`,
    });
    setClearanceCase(null);
  };

  const handleDeferredDischarge = () => {
    if (!clearanceCase) return;
    const due = getPatientBalanceDue(clearanceCase.patientId);
    updateEmergencyCase(clearanceCase.id, {
      status: "discharged",
      dispositionNotes: `خروج بتصريح إداري آجل — متبقي ذمة مالية بالخزنة: ${due.toLocaleString("en-US")} ${state.settings.currency}`,
    });
    setClearanceCase(null);
  };

  const erDoctors = state.staff.filter((s) => s.role === "emergency" || s.role === "doctor");
  const availableBeds = state.beds.filter((b) => b.status === "available");

  const [form, setForm] = useState({
    patientId: state.patients[0]?.id ?? "",
    triageLevel: 2 as EsiTriageLevel,
    chiefComplaint: "",
    vitalsSummary: "BP 150/95 | HR 102 | SpO2 96% | Temp 37.4",
    bedNumber: "ER-02 (Obs)",
    assignedDoctorId: erDoctors[0]?.id ?? "",
  });

  const [transferForm, setTransferForm] = useState({
    bedId: availableBeds[0]?.id ?? "",
    attendingDoctorId: state.staff.find((s) => s.role === "doctor")?.id ?? "",
    diagnosis: "",
  });

  const activeCases = state.emergencyCases.filter(
    (c) => c.status !== "discharged" && c.status !== "admitted"
  );
  const criticalCount = activeCases.filter((c) => c.triageLevel <= 2).length;

  const visibleCases = state.emergencyCases.filter((c) => {
    if (statusFilter === "active") return c.status !== "discharged" && c.status !== "admitted";
    if (statusFilter === "closed") return c.status === "discharged" || c.status === "admitted";
    return true;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.chiefComplaint.trim()) return;
    createEmergencyCase(form);
    setModalOpen(false);
    setForm((f) => ({ ...f, chiefComplaint: "" }));
  };

  const addIntervention = (erCase: EmergencyCase) => {
    const text = (newInterventionMap[erCase.id] ?? "").trim();
    if (!text) return;
    updateEmergencyCase(erCase.id, {
      interventions: [...erCase.interventions, text],
    });
    setNewInterventionMap((prev) => ({ ...prev, [erCase.id]: "" }));
  };

  const openTransfer = (er: EmergencyCase) => {
    setTransferCase(er);
    setTransferForm({
      bedId: availableBeds[0]?.id ?? "",
      attendingDoctorId: er.assignedDoctorId || (state.staff.find((s) => s.role === "doctor")?.id ?? ""),
      diagnosis: er.chiefComplaint,
    });
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferCase || !transferForm.bedId) return;
    transferErToInpatient({
      erCaseId: transferCase.id,
      bedId: transferForm.bedId,
      attendingDoctorId: transferForm.attendingDoctorId,
      diagnosis: transferForm.diagnosis.trim() || transferCase.chiefComplaint,
    });
    setTransferCase(null);
  };

  const openLabOrderModal = (er: EmergencyCase) => {
    setLabModalCase(er);
    setSelectedLabCodes([]);
    setLabPriority("stat");
    setLabSearch("");
  };

  const toggleLabCode = (code: string) => {
    setSelectedLabCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSubmitErLab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labModalCase || selectedLabCodes.length === 0) return;
    const chosenTests = state.labCatalog
      .filter((t) => selectedLabCodes.includes(t.code))
      .map((t) => ({
        testCode: t.code,
        testName: t.name,
        category: t.category,
        unit: t.unit,
        referenceRange: t.referenceRange,
        price: t.price,
      }));
    createLabOrder({
      patientId: labModalCase.patientId,
      doctorId: labModalCase.assignedDoctorId,
      source: "ER",
      priority: labPriority,
      tests: chosenTests,
    });
    setLabModalCase(null);
  };

  const openRadOrderModal = (er: EmergencyCase) => {
    setRadModalCase(er);
    setSelectedRadId(state.radiologyCatalog[0]?.id ?? "");
    setRadPriority("stat");
    setRadModalityFilter("all");
  };

  const handleSubmitErRad = (e: React.FormEvent) => {
    e.preventDefault();
    if (!radModalCase || !selectedRadId) return;
    const item = state.radiologyCatalog.find((r) => r.id === selectedRadId);
    if (!item) return;
    createRadiologyOrder({
      patientId: radModalCase.patientId,
      doctorId: radModalCase.assignedDoctorId,
      source: "ER",
      modality: item.modality,
      bodyPart: item.bodyPart,
      studyName: item.studyName,
      priority: radPriority,
      price: item.price,
    });
    setRadModalCase(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="قسم الطوارئ والاستقبال الحرج (Emergency Room — ER)"
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            تسجيل حالة طوارئ جديدة
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard title="حالات الطوارئ النشطة" value={activeCases.length} icon={Siren} tone="rose" />
        <StatCard title="حالات حرجة (ESI 1-2)" value={criticalCount} icon={AlertTriangle} tone="amber" />
        <StatCard
          title="تحت الملاحظة"
          value={state.emergencyCases.filter((c) => c.status === "observation").length}
          icon={Stethoscope}
          tone="sky"
        />
        <StatCard
          title="تم خروجهم / تحويلهم"
          value={state.emergencyCases.filter((c) => c.status === "discharged" || c.status === "admitted").length}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: `الكل (${state.emergencyCases.length})` },
          { id: "active", label: `الحالات النشطة (${activeCases.length})` },
          { id: "closed", label: `تم الخروج / التحويل (${state.emergencyCases.length - activeCases.length})` },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id as typeof statusFilter)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              statusFilter === f.id
                ? "bg-teal-600 text-white"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* ER Board */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleCases.map((er) => {
          const patient = state.patients.find((p) => p.id === er.patientId);
          const doctor = state.staff.find((s) => s.id === er.assignedDoctorId);
          const esi = ESI_META[er.triageLevel];
          const isOpen = er.status !== "discharged" && er.status !== "admitted";
          const balanceDue = getPatientBalanceDue(er.patientId);

          return (
            <Card key={er.id} className="border-r-4 border-r-rose-500">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${esi.bg} ${esi.text} ${esi.border}`}
                      >
                        {esi.label}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400">{er.erNumber}</span>
                      <Badge variant="slate">{er.bedNumber}</Badge>
                      {balanceDue > 0 ? (
                        <Badge variant="rose">
                          مستحق: {balanceDue.toLocaleString("en-US")} {state.settings.currency}
                        </Badge>
                      ) : (
                        <Badge variant="emerald">خلو طرف مالي ✓</Badge>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-2">
                      {patient?.fullName}{" "}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        ({patient?.age} سنة • {patient?.mrn})
                      </span>
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        er.status === "discharged"
                          ? er.triageLevel <= 2
                            ? "/beds/bed-icu.png"
                            : "/beds/bed-standard.png"
                          : er.triageLevel <= 2
                          ? "/beds/bed-icu-occupied.png"
                          : "/beds/bed-standard-occupied.png"
                      }
                      alt={er.bedNumber}
                      className="h-12 w-20 object-contain shrink-0 drop-shadow-[0_4px_6px_rgba(15,23,42,0.14)]"
                    />
                    <select
                      value={er.status}
                      onChange={(e) => {
                      const next = e.target.value as EmergencyCase["status"];
                      if (next === "discharged") {
                        requestErDischarge(er);
                      } else if (next === "admitted") {
                        openTransfer(er);
                      } else {
                        updateEmergencyCase(er.id, { status: next });
                      }
                    }}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value="waiting">بالانتظار</option>
                    <option value="in_treatment">تحت العلاج الفوري</option>
                    <option value="observation">تحت الملاحظة</option>
                    <option value="admitted">تحويل للتنويم الداخلي</option>
                    <option value="discharged">خروج مستقر</option>
                  </select>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                  <p className="text-slate-800 dark:text-slate-200">
                    <strong>الشكوى الطارئة:</strong> {er.chiefComplaint}
                  </p>
                  <p className="font-mono text-teal-800 dark:text-teal-300 font-bold" dir="ltr">
                    {er.vitalsSummary}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    الطبيب المسؤول: <strong className="text-slate-700 dark:text-slate-200">{doctor?.name}</strong> • وقت
                    الوصول: <span className="font-mono">{er.arrivalTime}</span>
                  </p>
                  {er.dispositionNotes && (
                    <p className="text-emerald-700 dark:text-emerald-400 font-bold">{er.dispositionNotes}</p>
                  )}
                </div>

                {/* Quick ER Orders & Transfer Strip */}
                {isOpen && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openLabOrderModal(er)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold hover:bg-amber-100 transition cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      طلب تحاليل معمل
                    </button>
                    <button
                      type="button"
                      onClick={() => openRadOrderModal(er)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-300 text-xs font-bold hover:bg-sky-100 transition cursor-pointer"
                    >
                      <ScanLine className="w-3.5 h-3.5" />
                      طلب فحص أشعة
                    </button>
                    <button
                      type="button"
                      onClick={() => openTransfer(er)}
                      disabled={availableBeds.length === 0}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition cursor-pointer disabled:opacity-50"
                    >
                      <BedDouble className="w-3.5 h-3.5" />
                      تحويل لتنويم / عناية ICU
                    </button>
                    <button
                      type="button"
                      onClick={() => requestErDischarge(er)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {balanceDue > 0 ? "تسوية وخروج المريض" : "خروج مستقر ✓"}
                    </button>
                  </div>
                )}

                {/* Interventions */}
                <div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    التدخلات والإجراءات المنفذة ({er.interventions.length}):
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {er.interventions.map((item, idx) => (
                      <Badge key={`${er.id}-${idx}`} variant="teal">
                        ✓ {item}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={newInterventionMap[er.id] ?? ""}
                      onChange={(e) =>
                        setNewInterventionMap((prev) => ({ ...prev, [er.id]: e.target.value }))
                      }
                      placeholder="أضف تدخلاً سريعاً (مثال: رسم قلب، محلول ملحي، أشعة صدر)..."
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => addIntervention(er)}
                      className={btnSecondary}
                    >
                      إضافة
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add ER Case Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="تسجيل حالة طوارئ جديدة (ER Intake)"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <SmartPatientPicker
                value={form.patientId}
                onChange={(patientId) => setForm({ ...form, patientId })}
              />
            </div>
            <div>
              <label className={labelCls}>مستوى الفرز (ESI Triage Level)</label>
              <select
                value={form.triageLevel}
                onChange={(e) =>
                  setForm({ ...form, triageLevel: Number(e.target.value) as EsiTriageLevel })
                }
                className={inputCls}
              >
                <option value={1}>Level 1 — إنعاش فوري (أحمر)</option>
                <option value={2}>Level 2 — حرج جداً (برتقالي)</option>
                <option value={3}>Level 3 — عاجل (أصفر)</option>
                <option value={4}>Level 4 — أقل استعجالاً (أخضر)</option>
                <option value={5}>Level 5 — غير طارئ (أزرق)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>سرير الطوارئ / الملاحظة</label>
              <input
                value={form.bedNumber}
                onChange={(e) => setForm({ ...form, bedNumber: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>طبيب الطوارئ المناوب</label>
              <select
                value={form.assignedDoctorId}
                onChange={(e) => setForm({ ...form, assignedDoctorId: e.target.value })}
                className={inputCls}
              >
                {erDoctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>الشكوى الرئيسية والحالة عند الوصول *</label>
              <textarea
                required
                rows={2}
                value={form.chiefComplaint}
                onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })}
                placeholder="مثال: اشتباه كسر بالساق اليمنى بعد سقوط..."
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>ملخص العلامات الحيوية</label>
              <input
                value={form.vitalsSummary}
                onChange={(e) => setForm({ ...form, vitalsSummary: e.target.value })}
                className={`${inputCls} font-mono`}
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              تسجيل الحالة في الطوارئ
            </button>
          </div>
        </form>
      </Modal>

      {/* Transfer ER Case to IPD / ICU Modal */}
      <Modal
        open={Boolean(transferCase)}
        onClose={() => setTransferCase(null)}
        title={`تحويل حالة الطوارئ ${transferCase?.erNumber ?? ""} للتنويم`}
        subtitle="اختر السرير المتاح (داخلي أو عناية مركزة ICU) ليتم إنشاء ملف الإقامة فوراً"
      >
        <form onSubmit={handleTransferSubmit} className="space-y-4">
          <div>
            <label className={labelCls}>السرير المتاح (IPD / ICU)</label>
            <select
              value={transferForm.bedId}
              onChange={(e) => setTransferForm({ ...transferForm, bedId: e.target.value })}
              className={inputCls}
            >
              {availableBeds.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bedNumber} — {b.wardName} ({b.dailyRate} {state.settings.currency}/يوم)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>الطبيب المعالج المسؤول</label>
            <select
              value={transferForm.attendingDoctorId}
              onChange={(e) => setTransferForm({ ...transferForm, attendingDoctorId: e.target.value })}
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
            <label className={labelCls}>تشخيص التحويل والتنويم</label>
            <textarea
              rows={2}
              value={transferForm.diagnosis}
              onChange={(e) => setTransferForm({ ...transferForm, diagnosis: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setTransferCase(null)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              <BedDouble className="w-4 h-4" />
              تأكيد التحويل وحجز السرير
            </button>
          </div>
        </form>
      </Modal>

      {/* ER Custom Lab Order Modal */}
      <Modal
        open={Boolean(labModalCase)}
        onClose={() => setLabModalCase(null)}
        title="تحديد وطلب تحاليل معمل من الطوارئ (ER LIS Order)"
        subtitle={
          labModalCase
            ? `الحالة: ${labModalCase.erNumber} — ${
                state.patients.find((p) => p.id === labModalCase.patientId)?.fullName ?? ""
              }`
            : ""
        }
      >
        <form onSubmit={handleSubmitErLab} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>بحث في التحاليل</label>
              <input
                value={labSearch}
                onChange={(e) => setLabSearch(e.target.value)}
                placeholder="ابحث باسم التحليل أو الكود (CBC, Troponin...)"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>درجة الاستعجال</label>
              <select
                value={labPriority}
                onChange={(e) => setLabPriority(e.target.value as "stat" | "urgent" | "routine")}
                className={inputCls}
              >
                <option value="stat">طارئ فوري (STAT)</option>
                <option value="urgent">عاجل (Urgent)</option>
                <option value="routine">عادي (Routine)</option>
              </select>
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
            {state.labCatalog
              .filter((t) => {
                const q = labSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  t.name.toLowerCase().includes(q) ||
                  t.code.toLowerCase().includes(q) ||
                  t.category.toLowerCase().includes(q)
                );
              })
              .map((t) => {
                const checked = selectedLabCodes.includes(t.code);
                return (
                  <label
                    key={t.code}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs cursor-pointer transition ${
                      checked
                        ? "bg-amber-50/80 dark:bg-amber-950/30"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleLabCode(t.code)}
                        className="w-4 h-4 accent-teal-600 rounded"
                      />
                      <div>
                        <p className="font-bold text-slate-900 dark:text-slate-100">{t.name}</p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {t.code} • {t.category}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                      {t.price} {state.settings.currency}
                    </span>
                  </label>
                );
              })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              المختار: {selectedLabCodes.length} تحليل • الإجمالي:{" "}
              <strong className="font-mono text-teal-700 dark:text-teal-400">
                {state.labCatalog
                  .filter((t) => selectedLabCodes.includes(t.code))
                  .reduce((s, t) => s + t.price, 0)
                  .toLocaleString("en-US")}{" "}
                {state.settings.currency}
              </strong>
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setLabModalCase(null)} className={btnSecondary}>
                إلغاء
              </button>
              <button
                type="submit"
                disabled={selectedLabCodes.length === 0}
                className={`${btnPrimary} disabled:opacity-50`}
              >
                <FlaskConical className="w-4 h-4" />
                إرسال الطلب للمعمل
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* ER Custom Radiology Order Modal */}
      <Modal
        open={Boolean(radModalCase)}
        onClose={() => setRadModalCase(null)}
        title="تحديد وطلب فحص أشعة من الطوارئ (ER RIS Order)"
        subtitle={
          radModalCase
            ? `الحالة: ${radModalCase.erNumber} — ${
                state.patients.find((p) => p.id === radModalCase.patientId)?.fullName ?? ""
              }`
            : ""
        }
      >
        <form onSubmit={handleSubmitErRad} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>نوع جهاز الأشعة (Modality)</label>
              <select
                value={radModalityFilter}
                onChange={(e) => {
                  const mod = e.target.value;
                  setRadModalityFilter(mod);
                  const firstMatch = state.radiologyCatalog.find(
                    (r) => mod === "all" || r.modality === mod
                  );
                  if (firstMatch) setSelectedRadId(firstMatch.id);
                }}
                className={inputCls}
              >
                <option value="all">جميع أنواع الأشعة</option>
                <option value="X-Ray">أشعة عادية (X-Ray)</option>
                <option value="CT">أشعة مقطعية (CT)</option>
                <option value="MRI">رنين مغناطيسي (MRI)</option>
                <option value="Ultrasound">سونار / موجات صوتية (Ultrasound)</option>
                <option value="Echo">إيكو على القلب (Echo)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>درجة الاستعجال</label>
              <select
                value={radPriority}
                onChange={(e) => setRadPriority(e.target.value as "stat" | "urgent" | "routine")}
                className={inputCls}
              >
                <option value="stat">طارئ فوري (STAT)</option>
                <option value="urgent">عاجل (Urgent)</option>
                <option value="routine">عادي (Routine)</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>اختر فحص الأشعة المطلوب *</label>
            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
              {state.radiologyCatalog
                .filter((r) => radModalityFilter === "all" || r.modality === radModalityFilter)
                .map((r) => {
                  const selected = selectedRadId === r.id;
                  return (
                    <label
                      key={r.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs cursor-pointer transition ${
                        selected
                          ? "bg-sky-50/80 dark:bg-sky-950/30"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="erRadStudy"
                          checked={selected}
                          onChange={() => setSelectedRadId(r.id)}
                          className="w-4 h-4 accent-teal-600"
                        />
                        <div>
                          <p className="font-bold text-slate-900 dark:text-slate-100">{r.studyName}</p>
                          <p className="text-[11px] text-slate-500">
                            {r.modality} • {r.bodyPart}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-sky-700 dark:text-sky-400">
                        {r.price} {state.settings.currency}
                      </span>
                    </label>
                  );
                })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setRadModalCase(null)} className={btnSecondary}>
              إلغاء
            </button>
            <button
              type="submit"
              disabled={!selectedRadId}
              className={`${btnPrimary} disabled:opacity-50`}
            >
              <ScanLine className="w-4 h-4" />
              إرسال الطلب لقسم الأشعة
            </button>
          </div>
        </form>
      </Modal>

      {/* ER Financial Clearance & Discharge Gate Modal */}
      <Modal
        open={Boolean(clearanceCase)}
        onClose={() => setClearanceCase(null)}
        title="خلو الطرف المالي وتسوية حساب مريض الطوارئ"
        subtitle={
          clearanceCase
            ? `${clearanceCase.erNumber} — ${
                state.patients.find((p) => p.id === clearanceCase.patientId)?.fullName ?? ""
              }`
            : ""
        }
        maxWidth="max-w-xl"
      >
        {clearanceCase && (() => {
          const openInvoices = getPatientUnpaidInvoices(clearanceCase.patientId);
          const totalDue = getPatientBalanceDue(clearanceCase.patientId);
          return (
            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-2.5 text-rose-800 dark:text-rose-300">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">لا يمكن إتمام الخروج قبل تسوية الفواتير المفتوحة</p>
                  <p className="mt-0.5 opacity-90">
                    تم تجميع كشف الطوارئ وجميع فحوصات المعمل والأشعة غير المسددة لهذا المريض أدناه.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
                {openInvoices.map((inv) => {
                  const rem = Math.max(0, inv.patientDue - inv.paidAmount);
                  return (
                    <div key={inv.id} className="p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-slate-100">
                          {inv.items.map((it) => it.serviceName).join(" + ")}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {inv.invoiceNumber} • {inv.departmentName}
                        </p>
                      </div>
                      <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400 shrink-0">
                        {rem.toLocaleString("en-US")} {state.settings.currency}
                      </span>
                    </div>
                  );
                })}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between font-extrabold text-sm">
                  <span>إجمالي المطلوب تحصيله من المريض:</span>
                  <span className="font-mono text-teal-700 dark:text-teal-400">
                    {totalDue.toLocaleString("en-US")} {state.settings.currency}
                  </span>
                </div>
              </div>

              <div>
                <label className={labelCls}>طريقة التحصيل بالخزنة</label>
                <select
                  value={clearancePayMethod}
                  onChange={(e) => setClearancePayMethod(e.target.value as Invoice["paymentMethod"])}
                  className={inputCls}
                >
                  <option value="cash">نقدي (Cash)</option>
                  <option value="card">بطاقة بنكية (Visa / Mastercard)</option>
                  <option value="transfer">تحويل بنكي / InstaPay</option>
                  <option value="mixed">دفع مختلط</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleDeferredDischarge}
                  className="text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  خروج بتصريح إداري آجل (ذمة بالخزنة)
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setClearanceCase(null)}
                    className={btnSecondary}
                  >
                    إلغاء
                  </button>
                  <button type="button" onClick={handleSettleAndDischarge} className={btnPrimary}>
                    <CreditCard className="w-4 h-4" />
                    تحصيل {totalDue.toLocaleString("en-US")} {state.settings.currency} وإتمام الخروج
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
