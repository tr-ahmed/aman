"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import type { DepartmentRequisition, MedicalSupplyItem, PurchaseOrder, StockMovement } from "@/types/his";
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

export default function InventoryPage() {
  const {
    state,
    addMedicalSupply,
    createRequisition,
    fulfillRequisition,
    createPurchaseOrder,
    receivePurchaseOrder,
    adjustSupplyStock,
    addSupplyBatch,
  } = useHis();

  const [tab, setTab] = useState<"stock" | "batches" | "requisitions" | "po" | "movements">("stock");
  const [storeFilter, setStoreFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [poOpen, setPoOpen] = useState(false);
  const [adjOpen, setAdjOpen] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchForm, setBatchForm] = useState({
    supplyId: state.medicalSupplies[0]?.id ?? "",
    batchNumber: "",
    expiryDate: "2027-12-31",
    quantity: 40,
    supplier: "",
  });

  const allSupplyBatches = state.medicalSupplies
    .flatMap((s) => {
      const list =
        s.batches && s.batches.length > 0
          ? s.batches
          : [
              {
                id: `sinit-${s.id}`,
                batchNumber: `LOT-${s.sku}`,
                expiryDate: "2027-08-30",
                quantity: s.stockQty,
                receivedDate: "2026-10-01",
                supplier: s.supplier,
              },
            ];
      return list.map((b, idx) => ({
        ...b,
        supplyId: s.id,
        sku: s.sku,
        supplyName: s.nameAr,
        unit: s.unit,
        category: s.category,
        isFefoNext: idx === 0 && b.quantity > 0,
      }));
    })
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  const [printVoucher, setPrintVoucher] = useState<
    | { kind: "req"; data: DepartmentRequisition }
    | { kind: "po"; data: PurchaseOrder }
    | null
  >(null);

  const [adjForm, setAdjForm] = useState({
    supplyId: state.medicalSupplies[0]?.id ?? "",
    type: "waste" as StockMovement["type"],
    quantity: 1,
    party: "لجنة الجرد المخزني",
    notes: "",
  });

  const [supplyForm, setSupplyForm] = useState({
    sku: `SUP-${101 + state.medicalSupplies.length}`,
    nameAr: "",
    nameEn: "",
    category: "مستلزمات جراحية" as MedicalSupplyItem["category"],
    unit: "علبة",
    stockQty: 30,
    reorderLevel: 10,
    unitCost: 450,
    supplier: "الجمهورية للمستلزمات الطبية",
    warehouseLocation: "مخزن A - رف 03",
  });

  const [reqForm, setReqForm] = useState({
    departmentName: "غرف العمليات (OR)",
    supplyId: state.medicalSupplies[0]?.id ?? "",
    quantity: 2,
  });

  const [poForm, setPoForm] = useState({
    supplyId: state.medicalSupplies[0]?.id ?? "",
    supplier: state.medicalSupplies[0]?.supplier ?? "",
    quantity: 20,
    expectedDate: "2026-12-28",
  });

  const lowStock = state.medicalSupplies.filter((s) => s.stockQty <= s.reorderLevel);
  const pendingReqs = state.requisitions.filter((r) => r.status === "pending");
  const openPos = state.purchaseOrders.filter((p) => p.status !== "received");
  const totalValue = state.medicalSupplies.reduce((sum, s) => sum + s.stockQty * s.unitCost, 0);

  const filteredSupplies = state.medicalSupplies.filter((s) => {
    const loc = s.warehouseLocation || "";
    if (storeFilter === "icu" && !loc.includes("الرعاية")) return false;
    if (storeFilter === "or_cath" && !loc.includes("العمليات") && !loc.includes("القسطرة") && !loc.includes("المناظير")) return false;
    if (storeFilter === "main" && (loc.includes("الرعاية") || loc.includes("العمليات") || loc.includes("القسطرة") || loc.includes("المعمل"))) return false;
    if (storeFilter === "lab" && !loc.includes("المعمل")) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.nameAr.toLowerCase().includes(q) ||
      s.nameEn.toLowerCase().includes(q) ||
      s.sku.toLowerCase().includes(q) ||
      s.category.includes(q) ||
      loc.toLowerCase().includes(q)
    );
  });

  const handleAddSupply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplyForm.nameAr.trim()) return;
    addMedicalSupply(supplyForm);
    setAddOpen(false);
    setSupplyForm((p) => ({ ...p, nameAr: "", nameEn: "" }));
  };

  const handleCreateReq = (e: React.FormEvent) => {
    e.preventDefault();
    createRequisition(reqForm);
    setReqOpen(false);
  };

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    createPurchaseOrder(poForm);
    setPoOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="المخازن الطبية والمشتريات (Medical Stores & Procurement)"
        actions={
          <>
            <button type="button" onClick={() => setReqOpen(true)} className={btnSecondary}>
              <ClipboardList className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              إذن صرف لقسم
            </button>
            <button type="button" onClick={() => setPoOpen(true)} className={btnSecondary}>
              <ShoppingCart className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              أمر شراء لمورد (PO)
            </button>
            <button type="button" onClick={() => setAddOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              صنف مخزني جديد
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="قيمة المخزون الطبي"
          value={`${totalValue.toLocaleString("en-US")} ${state.settings.currency}`}
          subtitle={`${state.medicalSupplies.length} صنف نشط`}
          icon={Boxes}
          tone="teal"
        />
        <StatCard
          title="أصناف وصلت لحد إعادة الطلب"
          value={lowStock.length}
          icon={AlertTriangle}
          tone={lowStock.length > 0 ? "rose" : "emerald"}
        />
        <StatCard
          title="طلبات صرف أقسام معلقة"
          value={pendingReqs.length}
          icon={ClipboardList}
          tone="amber"
        />
        <StatCard
          title="أوامر شراء قيد التوريد"
          value={openPos.length}
          icon={Truck}
          tone="sky"
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "stock", label: `رصيد المخزن الطبي (${state.medicalSupplies.length})` },
          { id: "batches", label: `التشغيلات والصلاحية FEFO (${allSupplyBatches.length})` },
          { id: "requisitions", label: `طلبات صرف الأقسام (${state.requisitions.length})` },
          { id: "po", label: `أوامر الشراء والموردين (${state.purchaseOrders.length})` },
          { id: "movements", label: `كارت حركة الصنف (${state.stockMovements.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              tab === t.id
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Sub-Stores Switcher (Main Store + 9th-Floor ICU Store + OR/Cath Lab Store) */}
      {tab === "stock" && (
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: `جميع المخازن (${state.medicalSupplies.length})` },
            {
              id: "icu",
              label: `مخزن الرعاية — الدور التاسع (${state.medicalSupplies.filter((s) => s.warehouseLocation.includes("الرعاية")).length})`,
            },
            {
              id: "or_cath",
              label: `مخزن العمليات والقسطرة والمناظير (${state.medicalSupplies.filter((s) => s.warehouseLocation.includes("العمليات") || s.warehouseLocation.includes("القسطرة")).length})`,
            },
            {
              id: "main",
              label: `المخزن الرئيسي (${state.medicalSupplies.filter((s) => !s.warehouseLocation.includes("الرعاية") && !s.warehouseLocation.includes("العمليات") && !s.warehouseLocation.includes("القسطرة") && !s.warehouseLocation.includes("المعمل")).length})`,
            },
            {
              id: "lab",
              label: `مخزن المعمل (${state.medicalSupplies.filter((s) => s.warehouseLocation.includes("المعمل")).length})`,
            },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStoreFilter(st.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                storeFilter === st.id
                  ? "bg-teal-50 dark:bg-teal-950/60 border-teal-600 text-teal-800 dark:text-teal-300"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      )}

      {/* TAB 1: STOCK */}
      {tab === "stock" && (
        <Card
          title="جرد المستلزمات الطبية والجراحية"
          noPadding
          action={
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالكود أو اسم المستلزم..."
                className={`${inputCls} pr-9 py-1.5 text-xs`}
              />
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">الصنف والكود</th>
                  <th className="px-4 py-3">التصنيف والموقع</th>
                  <th className="px-4 py-3">الرصيد المتاح</th>
                  <th className="px-4 py-3">التكلفة</th>
                  <th className="px-4 py-3">المورد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredSupplies.map((s) => {
                  const isLow = s.stockQty <= s.reorderLevel;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3">
                        <p className="font-extrabold text-slate-900 dark:text-slate-100">{s.nameAr}</p>
                        <p className="text-[11px] text-slate-400 font-mono" dir="ltr">
                          {s.sku} • {s.nameEn}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <Badge variant="slate">{s.category}</Badge>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {s.warehouseLocation}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={isLow ? "rose" : "emerald"}>
                          {s.stockQty} {s.unit} {isLow ? "(نقص!)" : ""}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                        {s.unitCost.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {s.supplier}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: REQUISITIONS */}
      {tab === "requisitions" && (
        <Card title="أذونات وطلبات الصرف الداخلي للأقسام" noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">رقم الطلب</th>
                  <th className="px-4 py-3">القسم والطالب</th>
                  <th className="px-4 py-3">المستلزم والكمية</th>
                  <th className="px-4 py-3">الحالة</th>
                  <th className="px-4 py-3">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.requisitions.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-mono font-bold text-teal-700 dark:text-teal-400">
                      {r.reqNumber}
                      <span className="block text-[10px] font-normal text-slate-400">
                        {r.createdAt}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{r.departmentName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{r.requestedBy}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800 dark:text-slate-200">{r.supplyName}</p>
                      <p className="text-xs font-mono text-teal-700 dark:text-teal-400">
                        الكمية: {r.quantity}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={r.status === "fulfilled" ? "emerald" : "amber"}>
                        {r.status === "fulfilled" ? "تم الصرف" : "قيد الاعتماد"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {r.status === "pending" && (
                          <button
                            type="button"
                            onClick={() => fulfillRequisition(r.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            اعتماد وصرف
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPrintVoucher({ kind: "req", data: r })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          إذن صرف A4
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: PURCHASE ORDERS */}
      {tab === "po" && (
        <Card title="أوامر الشراء والتوريدات (Purchase Orders)" noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">رقم أمر الشراء</th>
                  <th className="px-4 py-3">المورد والصنف</th>
                  <th className="px-4 py-3">الكمية والتكلفة</th>
                  <th className="px-4 py-3">تاريخ التوريد المتوقع</th>
                  <th className="px-4 py-3">الحالة / استلام</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-mono font-bold text-sky-700 dark:text-sky-400">
                      {po.poNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{po.supplyName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{po.supplier}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      <p className="font-bold text-slate-900 dark:text-slate-100">× {po.quantity}</p>
                      <p className="text-teal-700 dark:text-teal-400 font-bold">
                        {po.totalCost.toLocaleString("en-US")} {state.settings.currency}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {po.expectedDate}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {po.status === "received" ? (
                          <Badge variant="emerald">تم الاستلام بالمخزن</Badge>
                        ) : (
                          <button
                            type="button"
                            onClick={() => receivePurchaseOrder(po.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            استلام وتوريد للمخزن
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPrintVoucher({ kind: "po", data: po })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          أمر شراء A4
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: SUPPLY BATCHES & FEFO */}
      {tab === "batches" && (
        <Card
          title={`سجل تشغيلات المستلزمات الطبية وتواريخ الصلاحية — FEFO (${allSupplyBatches.length} تشغيلة)`}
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
                  <th className="px-4 py-3">المستلزم الطبي</th>
                  <th className="px-4 py-3">التصنيف</th>
                  <th className="px-4 py-3 text-center">تاريخ الصلاحية</th>
                  <th className="px-4 py-3 text-center">الكمية</th>
                  <th className="px-4 py-3">المورد / الورود</th>
                  <th className="px-4 py-3 text-center">الحالة (FEFO)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {allSupplyBatches.map((b) => {
                  const isNear = b.expiryDate <= "2027-06-30";
                  const isExpired = b.expiryDate <= "2026-12-23";
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-mono font-extrabold text-teal-700 dark:text-teal-400">
                        {b.batchNumber}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-bold text-slate-900 dark:text-slate-100">{b.supplyName}</p>
                        <p className="text-[11px] font-mono text-slate-400">{b.sku}</p>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-500">{b.category}</td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold" dir="ltr">
                        <span className={isExpired ? "text-rose-600" : isNear ? "text-amber-600" : "text-slate-700 dark:text-slate-200"}>
                          {b.expiryDate}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono font-extrabold">
                        {b.quantity} <span className="text-[11px] font-normal text-slate-400">{b.unit}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                        {b.supplier ?? "—"} <span className="text-slate-400 font-mono">({b.receivedDate})</span>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {isExpired ? (
                          <Badge variant="rose">منتهي الصلاحية</Badge>
                        ) : isNear ? (
                          <Badge variant="amber">قرب صلاحية • يُصرف أولاً</Badge>
                        ) : b.isFefoNext ? (
                          <Badge variant="teal">أولوية صرف FEFO</Badge>
                        ) : (
                          <Badge variant="emerald">سليم (احتياطي)</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add Supply Batch Modal */}
      <Modal open={batchOpen} onClose={() => setBatchOpen(false)} title="إضافة تشغيلة جديدة لمستلزم طبي (New Batch / Lot)">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!batchForm.supplyId || !batchForm.batchNumber.trim()) return;
            addSupplyBatch(batchForm.supplyId, {
              batchNumber: batchForm.batchNumber.trim().toUpperCase(),
              expiryDate: batchForm.expiryDate,
              quantity: Number(batchForm.quantity) || 1,
              supplier: batchForm.supplier,
            });
            setBatchOpen(false);
            setBatchForm({ supplyId: state.medicalSupplies[0]?.id ?? "", batchNumber: "", expiryDate: "2027-12-31", quantity: 40, supplier: "" });
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelCls}>المستلزم الطبي *</label>
            <select
              value={batchForm.supplyId}
              onChange={(e) => setBatchForm({ ...batchForm, supplyId: e.target.value })}
              className={inputCls}
            >
              {state.medicalSupplies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr} (الرصيد الحالي: {s.stockQty} {s.unit})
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
                placeholder="مثال: LOT-SUP-2026B"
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
                placeholder="الشركة الموردة"
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBatchOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ التشغيلة وتحديث المخزن</button>
          </div>
        </form>
      </Modal>

      {/* TAB 4: STOCK MOVEMENT CARD */}
      {tab === "movements" && (
        <Card
          title="كارت حركة الصنف والتسويات الجردية (Stock Movement Card)"
          noPadding
          action={
            <button type="button" onClick={() => setAdjOpen(true)} className={btnPrimary}>
              <ArrowLeftRight className="w-4 h-4" />
              تسجيل تسوية / هالك مخزني
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-4 py-3">التوقيت</th>
                  <th className="px-4 py-3">المرجع</th>
                  <th className="px-4 py-3">الصنف</th>
                  <th className="px-4 py-3">نوع الحركة</th>
                  <th className="px-4 py-3 text-center">الكمية</th>
                  <th className="px-4 py-3">الجهة / المورد</th>
                  <th className="px-4 py-3">المسؤول والملاحظات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.stockMovements.map((mv) => (
                  <tr key={mv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500" dir="ltr">{mv.timestamp}</td>
                    <td className="px-4 py-2.5 font-mono font-bold text-teal-700 dark:text-teal-400">{mv.reference}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100">{mv.supplyName}</td>
                    <td className="px-4 py-2.5">
                      <Badge
                        variant={
                          mv.type === "in"
                            ? "emerald"
                            : mv.type === "out"
                            ? "sky"
                            : mv.type === "waste"
                            ? "rose"
                            : "amber"
                        }
                      >
                        {mv.type === "in"
                          ? "وارد (+)"
                          : mv.type === "out"
                          ? "منصرف (-)"
                          : mv.type === "waste"
                          ? "هالك (-)"
                          : "تسوية (-)"}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-center font-mono font-extrabold">
                      {mv.type === "in" ? `+${mv.quantity}` : `-${mv.quantity}`}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300">{mv.party}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {mv.performedBy} {mv.notes ? `• ${mv.notes}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Stock Adjustment / Waste Modal */}
      <Modal open={adjOpen} onClose={() => setAdjOpen(false)} title="تسجيل حركة تسوية جردية أو هالك مخزني">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!adjForm.supplyId || adjForm.quantity <= 0) return;
            adjustSupplyStock(adjForm);
            setAdjOpen(false);
            setAdjForm({ supplyId: state.medicalSupplies[0]?.id ?? "", type: "waste", quantity: 1, party: "لجنة الجرد المخزني", notes: "" });
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelCls}>الصنف الطبي *</label>
            <select
              value={adjForm.supplyId}
              onChange={(e) => setAdjForm({ ...adjForm, supplyId: e.target.value })}
              className={inputCls}
            >
              {state.medicalSupplies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr} (الرصيد: {s.stockQty} {s.unit})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>نوع الحركة</label>
              <select
                value={adjForm.type}
                onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value as StockMovement["type"] })}
                className={inputCls}
              >
                <option value="waste">هالك / تالف (-)</option>
                <option value="adjustment">عجز جردي (-)</option>
                <option value="in">إضافة / زيادة جرد (+)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الكمية *</label>
              <input
                type="number"
                min={1}
                required
                value={adjForm.quantity}
                onChange={(e) => setAdjForm({ ...adjForm, quantity: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>الجهة / السبب</label>
            <input
              value={adjForm.notes}
              onChange={(e) => setAdjForm({ ...adjForm, notes: e.target.value })}
              placeholder="مثال: تلف أثناء التخزين / تسوية جرد شهري"
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdjOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>اعتماد الحركة وتحديث الرصيد</button>
          </div>
        </form>
      </Modal>

      {/* Official A4 Voucher Print Modal (Requisition / Purchase Order) */}
      <Modal
        open={Boolean(printVoucher)}
        onClose={() => setPrintVoucher(null)}
        title={printVoucher?.kind === "req" ? "إذن صرف مخزني رسمي (A4)" : "أمر شراء وتوريد رسمي (A4)"}
        maxWidth="max-w-2xl"
      >
        {printVoucher && (
          <div className="space-y-4">
            <div className="print-container bg-white text-slate-900 border-2 border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
              <div className="flex items-start justify-between border-b-2 border-teal-700 pb-3">
                <div className="flex items-center gap-3">
                  <HospitalLogo variant="mark" className="w-12 h-12" />
                  <div>
                    <h3 className="text-base font-extrabold">{state.settings.nameAr}</h3>
                    <p className="text-teal-700 font-bold">
                      {printVoucher.kind === "req" ? "إذن صرف مستلزمات مخزنية" : "أمر شراء رسمي (Purchase Order)"}
                    </p>
                    <p className="text-[11px] text-slate-500">{state.settings.address}</p>
                  </div>
                </div>
                <div className="text-left font-mono">
                  <p className="font-extrabold text-teal-800">
                    {printVoucher.kind === "req" ? printVoucher.data.reqNumber : printVoucher.data.poNumber}
                  </p>
                  <p className="text-[11px] text-slate-500">{printVoucher.data.createdAt}</p>
                </div>
              </div>

              {printVoucher.kind === "req" ? (
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div><span className="text-slate-500">القسم الطالب:</span> <strong>{printVoucher.data.departmentName}</strong></div>
                  <div><span className="text-slate-500">مقدم الطلب:</span> <strong>{printVoucher.data.requestedBy}</strong></div>
                  <div><span className="text-slate-500">الصنف المطلوب:</span> <strong>{printVoucher.data.supplyName}</strong></div>
                  <div><span className="text-slate-500">الكمية المصروفة:</span> <strong className="font-mono text-teal-800">{printVoucher.data.quantity}</strong></div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div><span className="text-slate-500">المورد:</span> <strong>{printVoucher.data.supplier}</strong></div>
                  <div><span className="text-slate-500">التوريد المتوقع:</span> <strong className="font-mono">{printVoucher.data.expectedDate}</strong></div>
                  <div><span className="text-slate-500">الصنف:</span> <strong>{printVoucher.data.supplyName} (× {printVoucher.data.quantity})</strong></div>
                  <div><span className="text-slate-500">إجمالي التكلفة:</span> <strong className="font-mono text-teal-800">{printVoucher.data.totalCost.toLocaleString("en-US")} {state.settings.currency}</strong></div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-6 pt-6 text-center text-[11px] text-slate-600">
                <div><p className="font-bold text-slate-800">أمين المخزن الطبي</p><p className="mt-6 border-t border-slate-400 pt-1">التوقيع</p></div>
                <div><p className="font-bold text-slate-800">المستلم / المورد</p><p className="mt-6 border-t border-slate-400 pt-1">التوقيع</p></div>
                <div><p className="font-bold text-slate-800">اعتماد الإدارة المالية</p><p className="mt-6 border-t border-slate-400 pt-1">الختم</p></div>
              </div>
            </div>
            <div className="no-print flex justify-end gap-2">
              <button type="button" onClick={() => setPrintVoucher(null)} className={btnSecondary}>إغلاق</button>
              <button type="button" onClick={() => window.print()} className={btnPrimary}>
                <Printer className="w-4 h-4" />
                طباعة المستند (A4)
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modals */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="إضافة صنف مستلزمات طبية جديد">
        <form onSubmit={handleAddSupply} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>اسم المستلزم (بالعربية) *</label>
              <input
                required
                value={supplyForm.nameAr}
                onChange={(e) => setSupplyForm({ ...supplyForm, nameAr: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Item Name (English)</label>
              <input
                value={supplyForm.nameEn}
                onChange={(e) => setSupplyForm({ ...supplyForm, nameEn: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>التصنيف</label>
              <select
                value={supplyForm.category}
                onChange={(e) =>
                  setSupplyForm({
                    ...supplyForm,
                    category: e.target.value as MedicalSupplyItem["category"],
                  })
                }
                className={inputCls}
              >
                <option value="مستلزمات جراحية">مستلزمات جراحية</option>
                <option value="مستهلكات تمريض">مستهلكات تمريض</option>
                <option value="كيماويات معمل">كيماويات معمل</option>
                <option value="تعقيم ووقاية">تعقيم ووقاية</option>
                <option value="غازات طبية">غازات طبية</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الوحدة</label>
              <input
                value={supplyForm.unit}
                onChange={(e) => setSupplyForm({ ...supplyForm, unit: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>الرصيد الافتتاحي</label>
              <input
                type="number"
                value={supplyForm.stockQty}
                onChange={(e) => setSupplyForm({ ...supplyForm, stockQty: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>سعر الوحدة ({state.settings.currency})</label>
              <input
                type="number"
                value={supplyForm.unitCost}
                onChange={(e) => setSupplyForm({ ...supplyForm, unitCost: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              حفظ الصنف
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={reqOpen} onClose={() => setReqOpen(false)} title="إنشاء إذن صرف مستلزمات لقسم">
        <form onSubmit={handleCreateReq} className="space-y-4">
          <div>
            <label className={labelCls}>القسم الطالب</label>
            <select
              value={reqForm.departmentName}
              onChange={(e) => setReqForm({ ...reqForm, departmentName: e.target.value })}
              className={inputCls}
            >
              {state.departments.map((d) => (
                <option key={d.id} value={d.nameAr}>
                  {d.nameAr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>المستلزم الطبي</label>
            <select
              value={reqForm.supplyId}
              onChange={(e) => setReqForm({ ...reqForm, supplyId: e.target.value })}
              className={inputCls}
            >
              {state.medicalSupplies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr} (متاح: {s.stockQty} {s.unit})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>الكمية المطلوبة</label>
            <input
              type="number"
              min={1}
              value={reqForm.quantity}
              onChange={(e) => setReqForm({ ...reqForm, quantity: Number(e.target.value) })}
              className={inputCls}
              dir="ltr"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReqOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              إرسال طلب الصرف
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={poOpen} onClose={() => setPoOpen(false)} title="إصدار أمر شراء لمورد (PO)">
        <form onSubmit={handleCreatePo} className="space-y-4">
          <div>
            <label className={labelCls}>الصنف المطلوب شراؤه</label>
            <select
              value={poForm.supplyId}
              onChange={(e) => {
                const s = state.medicalSupplies.find((x) => x.id === e.target.value);
                setPoForm({
                  ...poForm,
                  supplyId: e.target.value,
                  supplier: s?.supplier ?? poForm.supplier,
                });
              }}
              className={inputCls}
            >
              {state.medicalSupplies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr} ({s.unitCost} {state.settings.currency})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>المورد</label>
              <input
                value={poForm.supplier}
                onChange={(e) => setPoForm({ ...poForm, supplier: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>الكمية</label>
              <input
                type="number"
                min={1}
                value={poForm.quantity}
                onChange={(e) => setPoForm({ ...poForm, quantity: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>تاريخ التوريد المتوقع</label>
            <input
              type="date"
              value={poForm.expectedDate}
              onChange={(e) => setPoForm({ ...poForm, expectedDate: e.target.value })}
              className={inputCls}
              dir="ltr"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPoOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              إصدار أمر الشراء
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
