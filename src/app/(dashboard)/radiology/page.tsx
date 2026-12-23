"use client";

import React, { useState } from "react";
import { CheckCircle2, Eye, Play, Plus, Printer, ScanLine } from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import type { RadiologyOrder } from "@/types/his";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { RadiologyScanViewer } from "@/components/clinical/RadiologyScanViewer";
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

export default function RadiologyPage() {
  const { state, createRadiologyOrder, updateRadiologyStatus, saveRadiologyReport } = useHis();
  const { flags } = useFeatureFlags();

  const [modalityFilter, setModalityFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string>(state.radiologyOrders[0]?.id ?? "");

  const filteredOrders = state.radiologyOrders.filter((r) =>
    modalityFilter === "all" ? true : r.modality === modalityFilter
  );
  const activeOrder =
    state.radiologyOrders.find((r) => r.id === selectedId) ?? filteredOrders[0] ?? state.radiologyOrders[0];

  const [findings, setFindings] = useState(
    activeOrder?.reportFindings ??
      "Normal lung parenchyma bilaterally with clear costophrenic angles. Normal cardiothoracic ratio. No focal consolidation or pleural effusion."
  );
  const [impression, setImpression] = useState(
    activeOrder?.reportImpression ?? "Unremarkable study — no acute cardiopulmonary abnormality."
  );
  const [newOpen, setNewOpen] = useState(false);
  const [printReportOpen, setPrintReportOpen] = useState(false);

  const [newForm, setNewForm] = useState({
    patientId: state.patients[0]?.id ?? "",
    doctorId: state.staff.find((s) => s.role === "doctor")?.id ?? "",
    source: "OPD" as RadiologyOrder["source"],
    catalogIndex: 0,
    priority: "routine" as RadiologyOrder["priority"],
  });

  const selectOrder = (ord: RadiologyOrder) => {
    setSelectedId(ord.id);
    setFindings(
      ord.reportFindings ??
        `Study: ${ord.studyName} (${ord.modality} - ${ord.bodyPart}). Images reviewed in axial, sagittal and coronal planes. Normal anatomical alignment without acute bony or soft tissue pathology.`
    );
    setImpression(
      ord.reportImpression ?? `Normal ${ord.modality} examination of the ${ord.bodyPart}.`
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const item = state.radiologyCatalog[newForm.catalogIndex];
    if (!item) return;
    createRadiologyOrder({
      patientId: newForm.patientId,
      doctorId: newForm.doctorId,
      source: newForm.source,
      modality: item.modality,
      bodyPart: item.bodyPart,
      studyName: item.studyName,
      priority: newForm.priority,
      price: item.price,
    });
    setNewOpen(false);
  };

  const activePatient = activeOrder
    ? state.patients.find((p) => p.id === activeOrder.patientId)
    : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="قسم الأشعة التشخيصية (Radiology Information System — RIS / PACS)"
        subtitle="إدارة فحوصات الأشعة (X-Ray, CT, MRI, US, Echo)، معاينة الصور، وكتابة واعتماد تقارير الاستشاري"
        actions={
          <button type="button" onClick={() => setNewOpen(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            طلب فحص أشعة جديد
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <StatCard title="إجمالي طلبات الأشعة" value={state.radiologyOrders.length} icon={ScanLine} tone="sky" />
        <StatCard
          title="طلبات جديدة / قيد التصوير"
          value={state.radiologyOrders.filter((r) => r.status !== "reported").length}
          icon={Eye}
          tone="amber"
        />
        <StatCard
          title="تقارير معتمدة"
          value={state.radiologyOrders.filter((r) => r.status === "reported").length}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard title="أجهزة التصوير النشطة" value="5 أجهزة" subtitle="X-Ray • CT • MRI • US • Echo" icon={ScanLine} tone="indigo" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 no-print">
        {/* Worklist */}
        <Card title={`قائمة فحوصات الأشعة (${filteredOrders.length})`} className="xl:col-span-4">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {["all", "X-Ray", "CT", "MRI", "Ultrasound", "Echo"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModalityFilter(m)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  modalityFilter === m
                    ? "bg-sky-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {m === "all" ? "الكل" : m}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredOrders.map((ord) => {
              const pat = state.patients.find((p) => p.id === ord.patientId);
              const isSelected = activeOrder?.id === ord.id;
              return (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => selectOrder(ord)}
                  className={`w-full text-right p-3.5 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? "border-sky-600 bg-sky-50/80 dark:bg-sky-950/50 ring-2 ring-sky-500/15"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="sky">{ord.modality}</Badge>
                    <Badge
                      variant={
                        ord.status === "reported"
                          ? "emerald"
                          : ord.status === "in_progress"
                            ? "sky"
                            : "amber"
                      }
                    >
                      {ord.status === "reported"
                        ? "تم التقرير"
                        : ord.status === "in_progress"
                          ? "قيد التصوير"
                          : ord.status === "scheduled"
                            ? "مجدول"
                            : "طلب جديد"}
                    </Badge>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1.5" dir="ltr">
                    {ord.studyName}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {pat?.fullName} • <span className="font-mono">{ord.orderNumber}</span>
                  </p>
                </button>
              );
            })}
          </div>
        </Card>

        {/* PACS Preview + Reporting Workbench */}
        <div className="xl:col-span-8 space-y-4">
          {activeOrder && activePatient && (
            <>
              {/* Realistic Multi-Modality PACS DICOM 3D Viewer */}
              {flags.pacsAndIcuWaveforms && (
                <RadiologyScanViewer order={activeOrder} patient={activePatient} />
              )}

              {/* Radiology Report Editor */}
              <Card
                title={`تقرير استشاري الأشعة — ${activePatient.fullName}`}
                subtitle={`${activeOrder.orderNumber} • ${activeOrder.modality} — ${activeOrder.studyName}`}
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    {activeOrder.status === "ordered" && (
                      <button
                        type="button"
                        onClick={() => updateRadiologyStatus(activeOrder.id, "in_progress")}
                        className={btnSecondary}
                      >
                        <Play className="w-3.5 h-3.5 text-sky-600" />
                        بدء التصوير
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPrintReportOpen(true)}
                      className={btnSecondary}
                    >
                      <Printer className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      معاينة وطباعة
                    </button>
                  </div>
                }
              >
                <div className="space-y-4">
                  <div>
                    <label className={labelCls}>Findings (النتائج التفصيلية — English)</label>
                    <textarea
                      rows={4}
                      value={findings}
                      onChange={(e) => setFindings(e.target.value)}
                      className={inputCls}
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Impression / Conclusion (الخلاصة التشخيصية)</label>
                    <textarea
                      rows={2}
                      value={impression}
                      onChange={(e) => setImpression(e.target.value)}
                      className={inputCls}
                      dir="ltr"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => saveRadiologyReport(activeOrder.id, findings, impression)}
                      className={btnPrimary}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      اعتماد تقرير الأشعة وإرساله للطبيب
                    </button>
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* New Radiology Order Modal */}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="طلب فحص أشعة جديد (RIS)">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <SmartPatientPicker
                value={newForm.patientId}
                onChange={(patientId) => setNewForm({ ...newForm, patientId })}
              />
            </div>
            <div>
              <label className={labelCls}>مصدر الطلب</label>
              <select
                value={newForm.source}
                onChange={(e) => setNewForm({ ...newForm, source: e.target.value as RadiologyOrder["source"] })}
                className={inputCls}
              >
                <option value="OPD">العيادات الخارجية (OPD)</option>
                <option value="ER">الطوارئ (ER)</option>
                <option value="IPD">الأقسام الداخلية (IPD)</option>
                <option value="ICU">العناية المركزة (ICU)</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>نوع الفحص (Modality & Study)</label>
            <select
              value={newForm.catalogIndex}
              onChange={(e) => setNewForm({ ...newForm, catalogIndex: Number(e.target.value) })}
              className={inputCls}
              dir="ltr"
            >
              {state.radiologyCatalog.map((item, idx) => (
                <option key={item.id} value={idx}>
                  [{item.modality}] {item.studyName} — {item.price} {state.settings.currency}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>الأولوية</label>
            <select
              value={newForm.priority}
              onChange={(e) =>
                setNewForm({ ...newForm, priority: e.target.value as RadiologyOrder["priority"] })
              }
              className={inputCls}
            >
              <option value="routine">عادي</option>
              <option value="urgent">عاجل</option>
              <option value="stat">طارئ STAT</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              إرسال الطلب لقسم الأشعة
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Radiology Report Modal */}
      <Modal
        open={printReportOpen && Boolean(activeOrder) && Boolean(activePatient)}
        onClose={() => setPrintReportOpen(false)}
        title="معاينة وطباعة تقرير الأشعة الرسمي"
        maxWidth="max-w-3xl"
      >
        {activeOrder && activePatient && (
          <div className="space-y-4">
            <div className="print-container bg-white text-slate-900 border-2 border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-start border-b-2 border-sky-700 pb-3">
                <div className="flex items-center gap-3">
                  <HospitalLogo variant="mark" className="w-12 h-12 p-1" />
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">{state.settings.nameAr}</h3>
                    <p className="text-xs font-bold text-sky-700">Diagnostic Radiology & Imaging (RIS)</p>
                  </div>
                </div>
                <div className="text-left text-xs font-mono">
                  <p className="font-bold">{activeOrder.orderNumber}</p>
                  <p className="text-slate-500">{activeOrder.reportedAt ?? activeOrder.createdAt}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl text-xs">
                <div>
                  <span className="text-slate-500 block">Patient</span>
                  <strong>{activePatient.fullName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">MRN</span>
                  <strong className="font-mono">{activePatient.mrn}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Study</span>
                  <strong>{activeOrder.modality} — {activeOrder.studyName}</strong>
                </div>
              </div>
              <div className="space-y-3 text-xs" dir="ltr">
                <div>
                  <p className="font-extrabold text-sky-800 mb-1">FINDINGS:</p>
                  <p className="text-slate-800 leading-relaxed whitespace-pre-line">{findings}</p>
                </div>
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                  <p className="font-extrabold text-sky-900 mb-1">IMPRESSION:</p>
                  <p className="text-slate-900 font-semibold">{impression}</p>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-between text-xs text-slate-500">
                <span>{state.settings.address}</span>
                <span className="font-bold text-slate-900">
                  استشاري الأشعة: {activeOrder.radiologistName ?? state.currentUser.name}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button type="button" onClick={() => setPrintReportOpen(false)} className={btnSecondary}>
                إغلاق
              </button>
              <button type="button" onClick={() => window.print()} className={btnPrimary}>
                <Printer className="w-4 h-4" />
                طباعة التقرير الآن
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
