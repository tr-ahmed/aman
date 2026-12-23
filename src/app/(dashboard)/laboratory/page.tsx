"use client";

import React, { useState } from "react";
import {
  Barcode,
  CheckCircle2,
  FlaskConical,
  Plus,
  Printer,
  Search,
  TestTube2,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import type { LabOrder, LabTestResultItem } from "@/types/his";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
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

function inferLabFlag(valueStr: string, refRange: string): LabTestResultItem["flag"] {
  const num = parseFloat(valueStr);
  if (!Number.isFinite(num)) return valueStr.trim() ? "normal" : "pending";
  const ltMatch = refRange.match(/<\s*([\d.]+)/);
  if (ltMatch) {
    const upper = parseFloat(ltMatch[1]);
    return num >= upper ? "high" : "normal";
  }
  const rangeMatch = refRange.match(/([\d.]+)\s*-\s*([\d.]+)/);
  if (rangeMatch) {
    const low = parseFloat(rangeMatch[1]);
    const high = parseFloat(rangeMatch[2]);
    if (num < low) return "low";
    if (num > high) return "high";
    return "normal";
  }
  return "normal";
}

export default function LaboratoryPage() {
  const { state, createLabOrder, updateLabOrderStatus, saveLabResults } = useHis();

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string>(state.labOrders[0]?.id ?? "");
  const [draftTests, setDraftTests] = useState<LabTestResultItem[]>([]);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [printOrder, setPrintOrder] = useState<LabOrder | null>(null);
  const [newOrderOpen, setNewOrderOpen] = useState(false);

  const [newForm, setNewForm] = useState({
    patientId: state.patients[0]?.id ?? "",
    doctorId: state.staff.find((s) => s.role === "doctor")?.id ?? "",
    source: "OPD" as LabOrder["source"],
    priority: "routine" as LabOrder["priority"],
    selectedCodes: ["CBC-HGB", "FBS"] as string[],
  });

  const filteredOrders = state.labOrders.filter((o) => {
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const pat = state.patients.find((p) => p.id === o.patientId);
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.barcode.includes(q) ||
      (pat?.fullName.toLowerCase().includes(q) ?? false)
    );
  });

  const activeOrder =
    state.labOrders.find((o) => o.id === selectedOrderId) ?? filteredOrders[0] ?? state.labOrders[0];
  const currentTests =
    editingOrderId === activeOrder?.id ? draftTests : (activeOrder?.tests ?? []);

  const beginEdit = (order: LabOrder) => {
    setSelectedOrderId(order.id);
    setEditingOrderId(order.id);
    setDraftTests(order.tests.map((t) => ({ ...t })));
  };

  const updateTestField = (testId: string, field: "value" | "flag", val: string) => {
    if (!activeOrder) return;
    const base =
      editingOrderId === activeOrder.id ? draftTests : activeOrder.tests.map((t) => ({ ...t }));
    setEditingOrderId(activeOrder.id);
    setDraftTests(
      base.map((t) => {
        if (t.id !== testId) return t;
        if (field === "value") {
          return { ...t, value: val, flag: inferLabFlag(val, t.referenceRange) };
        }
        return { ...t, flag: val as LabTestResultItem["flag"] };
      })
    );
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = state.labCatalog.filter((t) => newForm.selectedCodes.includes(t.code)).map(
      (t) => ({
        testCode: t.code,
        testName: t.name,
        category: t.category,
        unit: t.unit,
        referenceRange: t.referenceRange,
        price: t.price,
      })
    );
    if (chosen.length === 0) return;
    createLabOrder({
      patientId: newForm.patientId,
      doctorId: newForm.doctorId,
      source: newForm.source,
      priority: newForm.priority,
      tests: chosen,
    });
    setNewOrderOpen(false);
  };

  const activePatient = activeOrder
    ? state.patients.find((p) => p.id === activeOrder.patientId)
    : undefined;
  const activeDoctor = activeOrder
    ? state.staff.find((s) => s.id === activeOrder.doctorId)
    : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="نظام المعمل المركزي (Laboratory Information System — LIS)"
        subtitle="استقبال طلبات العيادات والطوارئ آلياً، سحب العينات والباركود، إدخال واعتماد النتائج، والطباعة الفورية"
        actions={
          <button type="button" onClick={() => setNewOrderOpen(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            طلب تحاليل جديد
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <StatCard title="إجمالي طلبات المعمل" value={state.labOrders.length} icon={FlaskConical} tone="teal" />
        <StatCard
          title="بانتظار سحب العينة"
          value={state.labOrders.filter((l) => l.status === "ordered").length}
          icon={TestTube2}
          tone="amber"
        />
        <StatCard
          title="قيد التحليل"
          value={state.labOrders.filter((l) => l.status === "in_progress" || l.status === "sample_collected").length}
          icon={Barcode}
          tone="sky"
        />
        <StatCard
          title="نتائج معتمدة ومنشورة"
          value={state.labOrders.filter((l) => l.status === "completed").length}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 no-print">
        {/* Orders Queue */}
        <Card title={`قائمة طلبات التحاليل الواردة (${filteredOrders.length})`} className="xl:col-span-5">
          <div className="space-y-2.5 mb-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث برقم الطلب، الباركود، أو اسم المريض..."
                className={`${inputCls} pr-9 text-xs`}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: "الكل" },
                { id: "ordered", label: "جديد" },
                { id: "sample_collected", label: "تم السحب" },
                { id: "in_progress", label: "قيد التحليل" },
                { id: "completed", label: "معتمد" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    statusFilter === f.id
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto">
            {filteredOrders.map((order) => {
              const pat = state.patients.find((p) => p.id === order.patientId);
              const isSelected = activeOrder?.id === order.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => beginEdit(order)}
                  className={`w-full text-right p-3.5 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? "border-teal-600 bg-teal-50/80 dark:bg-teal-950/50 ring-2 ring-teal-500/15"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold text-teal-700 dark:text-teal-400">
                      {order.orderNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={
                          order.priority === "stat"
                            ? "rose"
                            : order.priority === "urgent"
                              ? "amber"
                              : "slate"
                        }
                      >
                        {order.priority.toUpperCase()}
                      </Badge>
                      <Badge
                        variant={
                          order.status === "completed"
                            ? "emerald"
                            : order.status === "in_progress"
                              ? "sky"
                              : "amber"
                        }
                      >
                        {order.status === "completed"
                          ? "معتمد"
                          : order.status === "in_progress"
                            ? "قيد التحليل"
                            : order.status === "sample_collected"
                              ? "تم السحب"
                              : "جديد"}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1">{pat?.fullName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    المصدر: {order.source} • {order.tests.length} تحاليل • باركود{" "}
                    <span className="font-mono">{order.barcode}</span>
                  </p>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Results Workbench */}
        <Card
          title={activeOrder ? `محطة إدخال النتائج — ${activeOrder.orderNumber}` : "اختر طلباً"}
          subtitle={
            activePatient
              ? `${activePatient.fullName} (${activePatient.mrn}) • الطبيب الطالب: ${activeDoctor?.name}`
              : ""
          }
          className="xl:col-span-7"
          action={
            activeOrder && (
              <div className="flex flex-wrap items-center gap-2">
                {activeOrder.status === "ordered" && (
                  <button
                    type="button"
                    onClick={() => updateLabOrderStatus(activeOrder.id, "sample_collected")}
                    className={btnSecondary}
                  >
                    تأكيد سحب العينة
                  </button>
                )}
                {activeOrder.status === "sample_collected" && (
                  <button
                    type="button"
                    onClick={() => updateLabOrderStatus(activeOrder.id, "in_progress")}
                    className={btnSecondary}
                  >
                    بدء التحليل بالجهاز
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPrintOrder(activeOrder)}
                  className={btnSecondary}
                >
                  <Printer className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  تقرير للطباعة
                </button>
              </div>
            )
          }
        >
          {activeOrder && (
            <div className="space-y-4">
              {/* Barcode strip */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Barcode className="w-4 h-4 text-teal-700 dark:text-teal-400" /> Barcode: {activeOrder.barcode}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  تاريخ الطلب: <strong className="font-mono">{activeOrder.createdAt}</strong>
                </span>
              </div>

              {/* Tests Result Table */}
              <div className="overflow-x-auto" dir="ltr">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                    <tr>
                      <th className="px-3 py-2.5">Test Name</th>
                      <th className="px-3 py-2.5">Result</th>
                      <th className="px-3 py-2.5">Unit</th>
                      <th className="px-3 py-2.5">Ref. Range</th>
                      <th className="px-3 py-2.5">Flag (Auto)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {currentTests.map((t) => (
                      <tr key={t.id}>
                        <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                          {t.testName}
                          <span className="block text-[10px] font-normal text-slate-400">
                            {t.testCode} • {t.category}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 w-32">
                          <input
                            value={t.value}
                            onChange={(e) => updateTestField(t.id, "value", e.target.value)}
                            placeholder="Enter value"
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono font-bold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-600 dark:text-slate-300">{t.unit}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-500 dark:text-slate-400">{t.referenceRange}</td>
                        <td className="px-3 py-2.5">
                          <select
                            value={t.flag}
                            onChange={(e) => updateTestField(t.id, "flag", e.target.value)}
                            className={`rounded-lg border px-2 py-1 text-xs font-bold ${
                              t.flag === "critical" || t.flag === "high"
                                ? "border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                                : t.flag === "low"
                                  ? "border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                                  : t.flag === "normal"
                                    ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            <option value="pending">Pending</option>
                            <option value="normal">Normal</option>
                            <option value="high">High (H)</option>
                            <option value="low">Low (L)</option>
                            <option value="critical">CRITICAL (!)</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => saveLabResults(activeOrder.id, currentTests, false)}
                  className={btnSecondary}
                >
                  حفظ كمسودة
                </button>
                <button
                  type="button"
                  onClick={() => saveLabResults(activeOrder.id, currentTests, true)}
                  className={btnPrimary}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  اعتماد النتائج وإرسالها لملف الطبيب والمريض
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Create Direct Lab Order Modal */}
      <Modal
        open={newOrderOpen}
        onClose={() => setNewOrderOpen(false)}
        title="إنشاء طلب تحاليل جديد (LIS Order)"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <SmartPatientPicker
                value={newForm.patientId}
                onChange={(patientId) => setNewForm({ ...newForm, patientId })}
              />
            </div>
            <div>
              <label className={labelCls}>الطبيب الطالب</label>
              <select
                value={newForm.doctorId}
                onChange={(e) => setNewForm({ ...newForm, doctorId: e.target.value })}
                className={inputCls}
              >
                {state.staff
                  .filter((s) => s.role === "doctor" || s.role === "emergency")
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>مصدر الطلب</label>
              <select
                value={newForm.source}
                onChange={(e) => setNewForm({ ...newForm, source: e.target.value as LabOrder["source"] })}
                className={inputCls}
              >
                <option value="OPD">العيادات الخارجية (OPD)</option>
                <option value="ER">الطوارئ (ER)</option>
                <option value="IPD">الأقسام الداخلية (IPD)</option>
                <option value="ICU">العناية المركزة (ICU)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الأولوية</label>
              <select
                value={newForm.priority}
                onChange={(e) =>
                  setNewForm({ ...newForm, priority: e.target.value as LabOrder["priority"] })
                }
                className={inputCls}
              >
                <option value="routine">عادي (Routine)</option>
                <option value="urgent">عاجل (Urgent)</option>
                <option value="stat">طارئ فوري (STAT)</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>اختر التحاليل المطلوبة</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto" dir="ltr">
              {state.labCatalog.map((t) => {
                const checked = newForm.selectedCodes.includes(t.code);
                return (
                  <label
                    key={t.code}
                    className={`flex items-center justify-between p-2 rounded-xl border text-xs cursor-pointer ${
                      checked
                        ? "border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-slate-900 dark:text-slate-100"
                        : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-2 font-bold">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setNewForm((f) => ({
                            ...f,
                            selectedCodes: f.selectedCodes.includes(t.code)
                              ? f.selectedCodes.filter((c) => c !== t.code)
                              : [...f.selectedCodes, t.code],
                          }))
                        }
                        className="accent-teal-600"
                      />
                      {t.name}
                    </span>
                    <span className="font-mono text-teal-700 dark:text-teal-400">
                      {t.price} {state.settings.currency}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewOrderOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              إصدار طلب المعمل
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Lab Report Modal */}
      <Modal
        open={Boolean(printOrder)}
        onClose={() => setPrintOrder(null)}
        title="معاينة وطباعة تقرير المعمل الرسمي"
        maxWidth="max-w-3xl"
      >
        {printOrder && (
          <div className="space-y-4">
            <div className="print-container bg-white text-slate-900 border-2 border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-start border-b-2 border-teal-700 pb-3">
                <div className="flex items-center gap-3">
                  <HospitalLogo variant="mark" className="w-12 h-12 p-1" />
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">{state.settings.nameAr}</h3>
                    <p className="text-xs font-bold text-teal-700">Central Clinical Laboratory (LIS)</p>
                  </div>
                </div>
                <div className="text-left text-xs font-mono">
                  <p className="font-bold">{printOrder.orderNumber}</p>
                  <p className="text-slate-500">Barcode: {printOrder.barcode}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl text-xs">
                <div>
                  <span className="text-slate-500 block">Patient</span>
                  <strong>{state.patients.find((p) => p.id === printOrder.patientId)?.fullName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">MRN</span>
                  <strong className="font-mono">
                    {state.patients.find((p) => p.id === printOrder.patientId)?.mrn}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Verified By</span>
                  <strong>{printOrder.verifiedBy ?? "د. منى فؤاد"}</strong>
                </div>
              </div>
              <table className="w-full text-left text-xs border border-slate-200" dir="ltr">
                <thead className="bg-slate-100 font-bold">
                  <tr>
                    <th className="p-2.5 border-b">Test</th>
                    <th className="p-2.5 border-b">Result</th>
                    <th className="p-2.5 border-b">Unit</th>
                    <th className="p-2.5 border-b">Reference Range</th>
                    <th className="p-2.5 border-b">Flag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {printOrder.tests.map((t) => (
                    <tr key={t.id}>
                      <td className="p-2.5 font-bold">{t.testName}</td>
                      <td className="p-2.5 font-mono font-extrabold">{t.value || "—"}</td>
                      <td className="p-2.5 font-mono">{t.unit}</td>
                      <td className="p-2.5 font-mono">{t.referenceRange}</td>
                      <td className="p-2.5 font-bold uppercase">{t.flag}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button type="button" onClick={() => setPrintOrder(null)} className={btnSecondary}>
                إغلاق
              </button>
              <button type="button" onClick={() => window.print()} className={btnPrimary}>
                <Printer className="w-4 h-4" />
                طباعة التقرير
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
