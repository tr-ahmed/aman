"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Package,
  Pill,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { evaluatePrescriptionSafety } from "@/utils/clinicalSafetyEngine";
import type { DispenseOrder, PharmacyDrug } from "@/types/his";
import {
  Badge,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

export default function PharmacyPage() {
  const {
    state,
    dispenseOrder,
    createDirectDispense,
    restockDrug,
    addDrug,
    updateDrug,
    recordDrugReturn,
    addDrugBatch,
  } = useHis();
  const { flags } = useFeatureFlags();

  const [tab, setTab] = useState<"dispense" | "inventory" | "batches" | "returns">("dispense");
  const [rxFilter, setRxFilter] = useState<"all" | "pending" | "dispensed">("all");
  const [drugSearch, setDrugSearch] = useState("");
  const [addDrugOpen, setAddDrugOpen] = useState(false);
  const [directOpen, setDirectOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [printRxOrder, setPrintRxOrder] = useState<DispenseOrder | null>(null);
  const [editingDrug, setEditingDrug] = useState<PharmacyDrug | null>(null);

  const [batchForm, setBatchForm] = useState({
    drugId: state.drugs[0]?.id ?? "",
    batchNumber: "",
    expiryDate: "2027-12-31",
    quantity: 50,
    supplier: "",
  });

  const allDrugBatches = state.drugs
    .flatMap((d) => {
      const list =
        d.batches && d.batches.length > 0
          ? d.batches
          : [
              {
                id: `init-${d.id}`,
                batchNumber: d.batchNumber || `B-${d.code}`,
                expiryDate: d.expiryDate,
                quantity: d.stockQty,
                receivedDate: "2026-10-01",
                supplier: d.supplier,
              },
            ];
      return list.map((b, idx) => ({
        ...b,
        drugId: d.id,
        drugCode: d.code,
        drugName: `${d.brandName} ${d.strength}`,
        unitPrice: d.unitPrice,
        isFefoNext: idx === 0 && b.quantity > 0,
      }));
    })
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  const [returnForm, setReturnForm] = useState({
    drugId: state.drugs[0]?.id ?? "",
    quantity: 1,
    rxNumber: "",
    reason: "تعديل الجرعة من الطبيب المعالج",
  });

  const [directForm, setDirectForm] = useState({
    patientId: state.patients[0]?.id ?? "",
    drugId: state.drugs[1]?.id ?? state.drugs[0]?.id ?? "",
    dosage: "1 Tablet",
    duration: "5 Days",
  });

  const [newDrug, setNewDrug] = useState({
    brandName: "",
    genericName: "",
    category: "Antibiotics",
    form: "Tablet",
    strength: "500mg",
    stockQty: 80,
    reorderLevel: 25,
    unitPrice: 95,
    expiryDate: "2027-12-31",
    batchNumber: "BCH-2026",
    supplier: "ابن سينا فارما",
  });

  const pendingOrders = state.dispenseOrders.filter((d) => d.status === "pending");
  const visibleOrders = state.dispenseOrders.filter((d) =>
    rxFilter === "all" ? true : d.status === rxFilter
  );
  const lowStock = state.drugs.filter((d) => d.stockQty <= d.reorderLevel);
  const nearExpiry = state.drugs.filter((d) => d.expiryDate <= "2027-02-28");

  const filteredDrugs = state.drugs.filter((d) => {
    const q = drugSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      d.brandName.toLowerCase().includes(q) ||
      d.genericName.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q) ||
      d.code.toLowerCase().includes(q)
    );
  });

  const handleAddDrug = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDrug.brandName.trim()) return;
    const nextCode = `MED-${String(state.drugs.length + 1).padStart(3, "0")}`;
    addDrug({ ...newDrug, code: nextCode });
    setAddDrugOpen(false);
    setNewDrug((prev) => ({ ...prev, brandName: "", genericName: "" }));
  };

  const handleDirectDispense = (e: React.FormEvent) => {
    e.preventDefault();
    const drug = state.drugs.find((d) => d.id === directForm.drugId);
    if (!drug) return;
    createDirectDispense(directForm.patientId, [
      {
        id: `otc-${Date.now()}`,
        drugId: drug.id,
        drugName: drug.brandName,
        genericName: drug.genericName,
        dosage: directForm.dosage,
        frequency: "As directed",
        duration: directForm.duration,
        route: "Oral",
        instructions: "Direct Pharmacy Dispense",
      },
    ]);
    setDirectOpen(false);
  };

  const handleSaveEditDrug = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDrug) return;
    updateDrug(editingDrug.id, {
      unitPrice: Number(editingDrug.unitPrice),
      reorderLevel: Number(editingDrug.reorderLevel),
      expiryDate: editingDrug.expiryDate,
      supplier: editingDrug.supplier,
    });
    setEditingDrug(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الصيدلية الإكلينيكية والمخازن الطبية (Pharmacy & Inventory)"
        subtitle="صرف الروشتات الإلكترونية آلياً، فحص تعارض الحساسية، تتبع الأرصدة الدوائية، وتنبيهات النواقص والصلاحية"
        actions={
          <>
            <button type="button" onClick={() => setDirectOpen(true)} className={btnSecondary}>
              <ShoppingBag className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              صرف دواء مباشر
            </button>
            <button type="button" onClick={() => setAddDrugOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              إضافة صنف دوائي جديد
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="روشتات بانتظار الصرف"
          value={pendingOrders.length}
          icon={ShoppingBag}
          tone="teal"
        />
        <StatCard
          title="إجمالي الأصناف بالمخزن"
          value={state.drugs.length}
          icon={Package}
          tone="sky"
        />
        <StatCard
          title="تنبيه نواقص (Low Stock)"
          value={lowStock.length}
          icon={AlertTriangle}
          tone="rose"
        />
        <StatCard
          title="قرب انتهاء الصلاحية"
          value={nearExpiry.length}
          icon={Pill}
          tone="amber"
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("dispense")}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              tab === "dispense"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            صرف الروشتات الواردة ({state.dispenseOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("inventory")}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              tab === "inventory"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            جرد المخزن الدوائي ({state.drugs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("batches")}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              tab === "batches"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            التشغيلات والصلاحية FEFO ({allDrugBatches.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("returns")}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              tab === "returns"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            مرتجع الأدوية ({state.pharmacyReturns.length})
          </button>
        </div>

        {tab === "dispense" && (
          <div className="flex gap-1.5">
            {[
              { id: "all", label: "الكل" },
              { id: "pending", label: "بانتظار الصرف" },
              { id: "dispensed", label: "تم الصرف" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRxFilter(f.id as typeof rxFilter)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  rxFilter === f.id
                    ? "bg-teal-600 text-white"
                    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: DISPENSE QUEUE */}
      {tab === "dispense" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleOrders.length === 0 ? (
            <Card className="lg:col-span-2">
              <EmptyState
                icon={Pill}
                title="لا توجد روشتات في هذا التصنيف"
                description="أي روشتة يتم اعتمادها من شاشة الطبيب ستظهر هنا فوراً للصرف."
              />
            </Card>
          ) : (
            visibleOrders.map((ord) => {
              const pat = state.patients.find((p) => p.id === ord.patientId);
              const doc = state.staff.find((s) => s.id === ord.doctorId);
              const priorMeds = pat
                ? state.encounters
                    .filter((e) => e.patientId === pat.id)
                    .flatMap((e) => e.prescriptions)
                : [];
              const rxSafety = evaluatePrescriptionSafety({
                patient: pat,
                currentPrescriptions: ord.items,
                priorMedications: priorMeds,
                inventory: state.drugs,
              });

              return (
                <Card key={ord.id}>
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md">
                            {ord.rxNumber}
                          </span>
                          <Badge variant={ord.status === "dispensed" ? "emerald" : "amber"}>
                            {ord.status === "dispensed" ? "تم الصرف" : "بانتظار الصرف"}
                          </Badge>
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">
                          {pat?.fullName}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {pat?.mrn} • الطبيب: {doc?.name} • {ord.createdAt}
                        </p>
                      </div>
                      <p className="text-base font-extrabold text-teal-800 dark:text-teal-300">
                        {ord.totalAmount} {state.settings.currency}
                      </p>
                    </div>

                    {/* Real-Time Pharmacy CDSS Safety Verification */}
                    {flags.cdssSafetyGuard && pat && (
                      <div
                        className={`p-3 rounded-2xl border text-xs space-y-1.5 ${
                          rxSafety.status === "critical"
                            ? "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200"
                            : rxSafety.status === "caution"
                              ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200"
                              : "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-extrabold">
                          <span className="inline-flex items-center gap-1.5">
                            {rxSafety.status === "safe" ? (
                              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                            )}
                            فحص السلامة الصيدلانية (CDSS):{" "}
                            {rxSafety.status === "safe"
                              ? "آمن للصرف"
                              : rxSafety.status === "caution"
                                ? `${rxSafety.moderateCount} تنبيه متوسط`
                                : `${rxSafety.criticalCount} خطر دوائي حرج`}
                          </span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/60">
                            {rxSafety.score}%
                          </span>
                        </div>
                        {rxSafety.alerts.slice(0, 2).map((al) => (
                          <p key={al.id} className="text-[11px] font-semibold leading-relaxed">
                            • {al.titleAr}: {al.recommendationAr}
                          </p>
                        ))}
                      </div>
                    )}

                    <div
                      className="space-y-1.5 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700"
                      dir="ltr"
                    >
                      {ord.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between text-xs py-1 border-b border-slate-200/70 dark:border-slate-700 last:border-0"
                        >
                          <div>
                            <p className="font-bold text-slate-900 dark:text-slate-100">{item.drugName}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {item.dosage} • {item.frequency} • {item.duration}
                            </p>
                          </div>
                          <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                            {item.instructions}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {ord.status === "pending" ? (
                        <button
                          type="button"
                          onClick={() => dispenseOrder(ord.id)}
                          className={btnPrimary}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          صرف الروشتة وخصم المخزن وإصدار فاتورة
                        </button>
                      ) : (
                        <>
                          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            ✓ تم الصرف بواسطة {ord.dispensedBy} ({ord.dispensedAt})
                          </span>
                          <button
                            type="button"
                            onClick={() => setPrintRxOrder(ord)}
                            className={btnSecondary}
                          >
                            <Printer className="w-3.5 h-3.5 text-teal-600" />
                            إيصال الصرف وملصق الجرعة (A4)
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: INVENTORY */}
      {tab === "inventory" && (
        <Card
          title="رصيد المخزن الدوائي (Pharmacy Stock Ledger)"
          noPadding
          action={
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                value={drugSearch}
                onChange={(e) => setDrugSearch(e.target.value)}
                placeholder="بحث باسم الدواء أو المادة الفعالة..."
                className={`${inputCls} pr-9 py-1.5 text-xs`}
              />
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">الكود والدواء</th>
                  <th className="px-4 py-3">التصنيف والشكل</th>
                  <th className="px-4 py-3">الرصيد المتاح</th>
                  <th className="px-4 py-3">السعر</th>
                  <th className="px-4 py-3">تاريخ الصلاحية</th>
                  <th className="px-4 py-3">المورد</th>
                  <th className="px-4 py-3">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDrugs.map((d) => {
                  const isLow = d.stockQty <= d.reorderLevel;
                  const isNearExp = d.expiryDate <= "2027-02-28";
                  return (
                    <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-extrabold text-slate-900 dark:text-slate-100" dir="ltr">
                          {d.brandName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">
                          {d.genericName} • {d.code}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{d.category}</span>
                        <span className="block text-[11px] text-slate-400">
                          {d.form} • {d.strength}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={isLow ? "rose" : "emerald"}>
                          {d.stockQty} عبوة {isLow ? "(نقص!)" : ""}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                        {d.unitPrice} {state.settings.currency}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-mono text-xs font-bold ${
                            isNearExp
                              ? "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md"
                              : "text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {d.expiryDate}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{d.supplier}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => restockDrug(d.id, 50)}
                            className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-xs font-bold transition cursor-pointer"
                          >
                            +50 توريد
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingDrug({ ...d })}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="تعديل السعر وحد الطلب"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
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
      )}

      {/* Direct Dispense Modal */}
      <Modal open={directOpen} onClose={() => setDirectOpen(false)} title="صرف دواء مباشر (OTC / Walk-in)">
        <form onSubmit={handleDirectDispense} className="space-y-4">
          <SmartPatientPicker
            value={directForm.patientId}
            onChange={(patientId) => setDirectForm({ ...directForm, patientId })}
          />
          <div>
            <label className={labelCls}>الصنف الدوائي</label>
            <select
              value={directForm.drugId}
              onChange={(e) => setDirectForm({ ...directForm, drugId: e.target.value })}
              className={inputCls}
              dir="ltr"
            >
              {state.drugs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.brandName} ({d.genericName}) — {d.unitPrice} {state.settings.currency} (Stock: {d.stockQty})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3" dir="ltr">
            <div>
              <label className={labelCls}>Dosage</label>
              <input
                value={directForm.dosage}
                onChange={(e) => setDirectForm({ ...directForm, dosage: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Duration</label>
              <input
                value={directForm.duration}
                onChange={(e) => setDirectForm({ ...directForm, duration: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDirectOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>صرف وإصدار الفاتورة</button>
          </div>
        </form>
      </Modal>

      {/* Edit Drug Modal */}
      <Modal
        open={Boolean(editingDrug)}
        onClose={() => setEditingDrug(null)}
        title={`تعديل بيانات الصنف — ${editingDrug?.brandName ?? ""}`}
        maxWidth="max-w-md"
      >
        {editingDrug && (
          <form onSubmit={handleSaveEditDrug} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>سعر الوحدة ({state.settings.currency})</label>
                <input
                  type="number"
                  value={editingDrug.unitPrice}
                  onChange={(e) => setEditingDrug({ ...editingDrug, unitPrice: Number(e.target.value) })}
                  className={inputCls}
                  dir="ltr"
                />
              </div>
              <div>
                <label className={labelCls}>حد إعادة الطلب</label>
                <input
                  type="number"
                  value={editingDrug.reorderLevel}
                  onChange={(e) => setEditingDrug({ ...editingDrug, reorderLevel: Number(e.target.value) })}
                  className={inputCls}
                  dir="ltr"
                />
              </div>
              <div>
                <label className={labelCls}>تاريخ الصلاحية</label>
                <input
                  type="date"
                  value={editingDrug.expiryDate}
                  onChange={(e) => setEditingDrug({ ...editingDrug, expiryDate: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                />
              </div>
              <div>
                <label className={labelCls}>المورد</label>
                <input
                  value={editingDrug.supplier}
                  onChange={(e) => setEditingDrug({ ...editingDrug, supplier: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingDrug(null)} className={btnSecondary}>إلغاء</button>
              <button type="submit" className={btnPrimary}>حفظ التعديلات</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add New Drug Modal */}
      <Modal
        open={addDrugOpen}
        onClose={() => setAddDrugOpen(false)}
        title="إضافة صنف دوائي جديد للمخزن"
      >
        <form onSubmit={handleAddDrug} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الاسم التجاري (Brand Name) *</label>
              <input
                required
                value={newDrug.brandName}
                onChange={(e) => setNewDrug({ ...newDrug, brandName: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>المادة الفعالة (Generic Name)</label>
              <input
                value={newDrug.genericName}
                onChange={(e) => setNewDrug({ ...newDrug, genericName: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>الكمية الابتدائية</label>
              <input
                type="number"
                value={newDrug.stockQty}
                onChange={(e) => setNewDrug({ ...newDrug, stockQty: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>سعر الوحدة ({state.settings.currency})</label>
              <input
                type="number"
                value={newDrug.unitPrice}
                onChange={(e) => setNewDrug({ ...newDrug, unitPrice: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>تاريخ الصلاحية</label>
              <input
                type="date"
                value={newDrug.expiryDate}
                onChange={(e) => setNewDrug({ ...newDrug, expiryDate: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>المورد</label>
              <input
                value={newDrug.supplier}
                onChange={(e) => setNewDrug({ ...newDrug, supplier: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddDrugOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              حفظ الصنف بالمخزن
            </button>
          </div>
        </form>
      </Modal>

      {/* TAB 3: MULTI-BATCH & FEFO */}
      {tab === "batches" && (
        <Card
          title={`سجل التشغيلات وتواريخ الصلاحية — نظام FEFO (${allDrugBatches.length} تشغيلة)`}
          subtitle="مرتّبة تلقائياً من الأقرب انتهاءً للصلاحية (First-Expired, First-Out) لضمان صرف التشغيلات الأقرب أولاً"
          noPadding
          action={
            <button type="button" onClick={() => setBatchOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              إضافة تشغيلة جديدة (Batch)
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-4 py-3">رقم التشغيلة (Lot/Batch)</th>
                  <th className="px-4 py-3">الصنف الدوائي</th>
                  <th className="px-4 py-3 text-center">تاريخ الصلاحية</th>
                  <th className="px-4 py-3 text-center">الكمية المتاحة</th>
                  <th className="px-4 py-3">المورد / تاريخ الورود</th>
                  <th className="px-4 py-3 text-center">أولوية الصرف (FEFO)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {allDrugBatches.map((b) => {
                  const isNear = b.expiryDate <= "2027-06-30";
                  const isExpired = b.expiryDate <= "2026-12-23";
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-mono font-extrabold text-teal-700 dark:text-teal-400">
                        {b.batchNumber}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-bold text-slate-900 dark:text-slate-100">{b.drugName}</p>
                        <p className="text-[11px] font-mono text-slate-400">{b.drugCode}</p>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold" dir="ltr">
                        <span className={isExpired ? "text-rose-600" : isNear ? "text-amber-600" : "text-slate-700 dark:text-slate-200"}>
                          {b.expiryDate}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono font-extrabold">
                        {b.quantity}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                        {b.supplier ?? "—"} <span className="text-slate-400 font-mono">({b.receivedDate})</span>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {isExpired ? (
                            <Badge variant="rose">منتهي الصلاحية</Badge>
                          ) : isNear ? (
                            <Badge variant="amber">قرب صلاحية • يُصرف أولاً</Badge>
                          ) : b.isFefoNext ? (
                            <Badge variant="teal">أولوية صرف FEFO</Badge>
                          ) : (
                            <Badge variant="emerald">سليم (احتياطي)</Badge>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add New Drug Batch Modal */}
      <Modal open={batchOpen} onClose={() => setBatchOpen(false)} title="إضافة تشغيلة جديدة لدواء (New Batch / Lot)">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!batchForm.drugId || !batchForm.batchNumber.trim()) return;
            addDrugBatch(batchForm.drugId, {
              batchNumber: batchForm.batchNumber.trim().toUpperCase(),
              expiryDate: batchForm.expiryDate,
              quantity: Number(batchForm.quantity) || 1,
              supplier: batchForm.supplier,
            });
            setBatchOpen(false);
            setBatchForm({ drugId: state.drugs[0]?.id ?? "", batchNumber: "", expiryDate: "2027-12-31", quantity: 50, supplier: "" });
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelCls}>الصنف الدوائي *</label>
            <select
              value={batchForm.drugId}
              onChange={(e) => setBatchForm({ ...batchForm, drugId: e.target.value })}
              className={inputCls}
            >
              {state.drugs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.brandName} {d.strength} (الرصيد الحالي: {d.stockQty})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>رقم التشغيلة (Batch / Lot #) *</label>
              <input
                required
                value={batchForm.batchNumber}
                onChange={(e) => setBatchForm({ ...batchForm, batchNumber: e.target.value })}
                placeholder="مثال: LOT-2026-99A"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>تاريخ انتهاء الصلاحية *</label>
              <input
                required
                type="date"
                value={batchForm.expiryDate}
                onChange={(e) => setBatchForm({ ...batchForm, expiryDate: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>الكمية الموردة *</label>
              <input
                required
                type="number"
                min={1}
                value={batchForm.quantity}
                onChange={(e) => setBatchForm({ ...batchForm, quantity: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>المورد</label>
              <input
                value={batchForm.supplier}
                onChange={(e) => setBatchForm({ ...batchForm, supplier: e.target.value })}
                placeholder="شركة التوزيع"
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBatchOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ التشغيلة وإضافتها للرصيد</button>
          </div>
        </form>
      </Modal>

      {/* TAB 3: DRUG RETURNS */}
      {tab === "returns" && (
        <Card
          title={`سجل مرتجعات الأدوية (${state.pharmacyReturns.length})`}
          subtitle="أي مرتجع يُعيد الكمية فوراً لرصيد المخزن الدوائي ويُسجّل في سجل التدقيق"
          noPadding
          action={
            <button type="button" onClick={() => setReturnOpen(true)} className={btnPrimary}>
              <RotateCcw className="w-4 h-4" />
              تسجيل مرتجع دواء
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-4 py-3">رقم المرتجع</th>
                  <th className="px-4 py-3">الصنف الدوائي</th>
                  <th className="px-4 py-3">الروشتة</th>
                  <th className="px-4 py-3 text-center">الكمية</th>
                  <th className="px-4 py-3 text-left">قيمة الاسترداد</th>
                  <th className="px-4 py-3">السبب</th>
                  <th className="px-4 py-3">بواسطة / التوقيت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.pharmacyReturns.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono font-bold text-teal-700 dark:text-teal-400">{r.returnNumber}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100">{r.drugName}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{r.rxNumber ?? "—"}</td>
                    <td className="px-4 py-2.5 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">+{r.quantity}</td>
                    <td className="px-4 py-2.5 text-left font-mono font-bold text-rose-600 dark:text-rose-400">
                      {r.refundAmount.toLocaleString("en-US")} {state.settings.currency}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">{r.reason}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {r.processedBy} • <span className="font-mono" dir="ltr">{r.timestamp}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Record Drug Return Modal */}
      <Modal open={returnOpen} onClose={() => setReturnOpen(false)} title="تسجيل مرتجع دواء وإعادة للرصيد">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!returnForm.drugId || returnForm.quantity <= 0) return;
            recordDrugReturn({
              drugId: returnForm.drugId,
              quantity: Number(returnForm.quantity),
              rxNumber: returnForm.rxNumber,
              reason: returnForm.reason,
            });
            setReturnOpen(false);
            setReturnForm({ drugId: state.drugs[0]?.id ?? "", quantity: 1, rxNumber: "", reason: "تعديل الجرعة من الطبيب المعالج" });
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelCls}>الصنف الدوائي المرتجع *</label>
            <select
              value={returnForm.drugId}
              onChange={(e) => setReturnForm({ ...returnForm, drugId: e.target.value })}
              className={inputCls}
            >
              {state.drugs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.brandName} {d.strength} — {d.unitPrice} {state.settings.currency} (الرصيد: {d.stockQty})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الكمية المرتجعة *</label>
              <input
                type="number"
                min={1}
                required
                value={returnForm.quantity}
                onChange={(e) => setReturnForm({ ...returnForm, quantity: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>رقم الروشتة (اختياري)</label>
              <input
                value={returnForm.rxNumber}
                onChange={(e) => setReturnForm({ ...returnForm, rxNumber: e.target.value })}
                placeholder="RX-2026-..."
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>سبب الارتجاع *</label>
            <input
              required
              value={returnForm.reason}
              onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReturnOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>تأكيد الارتجاع وإعادة للرصيد</button>
          </div>
        </form>
      </Modal>

      {/* Printable Dispense Receipt & Dosage Label Modal (A4) */}
      <Modal
        open={Boolean(printRxOrder)}
        onClose={() => setPrintRxOrder(null)}
        title="إيصال صرف الصيدلية وملصقات الجرعات (A4)"
        maxWidth="max-w-2xl"
      >
        {printRxOrder && (() => {
          const pat = state.patients.find((p) => p.id === printRxOrder.patientId);
          const doc = state.staff.find((s) => s.id === printRxOrder.doctorId);
          return (
            <div className="space-y-4">
              <div className="print-container bg-white text-slate-900 border-2 border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
                <div className="flex items-start justify-between border-b-2 border-teal-700 pb-3">
                  <div className="flex items-center gap-3">
                    <HospitalLogo variant="mark" className="w-12 h-12" />
                    <div>
                      <h3 className="text-base font-extrabold">{state.settings.nameAr}</h3>
                      <p className="text-teal-700 font-bold">الصيدلية الإكلينيكية — إيصال صرف وتعليمات الجرعات</p>
                      <p className="text-[11px] text-slate-500">{state.settings.address} • {state.settings.hotline}</p>
                    </div>
                  </div>
                  <div className="text-left font-mono">
                    <p className="font-extrabold text-teal-800">{printRxOrder.rxNumber}</p>
                    <p className="text-[11px] text-slate-500">{printRxOrder.dispensedAt ?? printRxOrder.createdAt}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div><span className="text-slate-500">المريض:</span> <strong>{pat?.fullName}</strong> ({pat?.mrn})</div>
                  <div><span className="text-slate-500">الطبيب:</span> <strong>{doc?.name ?? "صرف مباشر"}</strong></div>
                  <div><span className="text-slate-500">الصيدلي:</span> <strong>{printRxOrder.dispensedBy ?? state.currentUser.name}</strong></div>
                  <div><span className="text-slate-500">الإجمالي:</span> <strong className="font-mono text-teal-800">{printRxOrder.totalAmount} {state.settings.currency}</strong></div>
                </div>

                <div className="space-y-2">
                  <p className="font-extrabold text-slate-800">ملصقات الجرعات وتعليمات الاستخدام للمريض:</p>
                  {printRxOrder.items.map((item) => (
                    <div key={item.id} className="p-3 rounded-xl border-2 border-dashed border-teal-400 bg-teal-50/40 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-sm text-slate-900">{item.drugName}</p>
                        <p className="text-xs font-bold text-teal-800 mt-0.5">
                          الجرعة: {item.dosage} • التكرار: {item.frequency} • المدة: {item.duration}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-teal-300 font-bold text-teal-900">
                        {item.instructions || "بعد الأكل"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="no-print flex justify-end gap-2">
                <button type="button" onClick={() => setPrintRxOrder(null)} className={btnSecondary}>إغلاق</button>
                <button type="button" onClick={() => window.print()} className={btnPrimary}>
                  <Printer className="w-4 h-4" />
                  طباعة الإيصال وملصقات الجرعة (A4)
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
