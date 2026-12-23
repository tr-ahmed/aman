"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  DollarSign,
  Edit3,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import type { InsuranceCompany, Invoice, InvoiceItem, PettyCashExpense } from "@/types/his";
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
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { analyzeRevenueAndClaims, type LeakageItem } from "@/utils/revenueShieldEngine";
import { RevenueShieldPanel } from "@/components/billing/RevenueShieldPanel";

interface DraftBillItem {
  serviceName: string;
  category: InvoiceItem["category"];
  quantity: number;
  unitPrice: number;
}

export default function BillingPage() {
  const {
    state,
    payInvoice,
    createInvoice,
    addInsuranceCompany,
    updateInsuranceCompany,
    toggleInsuranceStatus,
    addPettyCashExpense,
    closeCashierShift,
    notify,
  } = useHis();
  const { flags } = useFeatureFlags();

  const [tab, setTab] = useState<"invoices" | "shield" | "insurance" | "shares" | "shift">("invoices");

  const revenueShieldReport = useMemo(() => analyzeRevenueAndClaims(state), [state]);

  const recoverLeakageItem = (item: LeakageItem) => {
    const pat = state.patients.find((p) => p.id === item.patientId);
    const hasActiveIns = Boolean(
      pat?.insuranceCompanyId &&
        state.insuranceCompanies.find((c) => c.id === pat.insuranceCompanyId)?.status === "active"
    );
    createInvoice({
      patientId: item.patientId,
      doctorId: item.doctorId,
      departmentName: item.sourceDepartment,
      items: [
        {
          serviceName: item.serviceName,
          category: item.category,
          quantity: 1,
          unitPrice: item.amount,
          total: item.amount,
        },
      ],
      discount: 0,
      paymentMethod: hasActiveIns ? "insurance" : "cash",
      paidAmount: 0,
    });
    notify(
      "success",
      `تم استرداد ${item.amount.toLocaleString("en-US")} ${state.settings.currency} بنجاح`,
      `أُصدرت فاتورة لخدمة (${item.serviceName}) للمريض ${item.patientName}.`
    );
  };

  const recoverAllLeakages = (items: LeakageItem[]) => {
    items.forEach((item) => {
      const pat = state.patients.find((p) => p.id === item.patientId);
      const hasActiveIns = Boolean(
        pat?.insuranceCompanyId &&
          state.insuranceCompanies.find((c) => c.id === pat.insuranceCompanyId)?.status === "active"
      );
      createInvoice({
        patientId: item.patientId,
        doctorId: item.doctorId,
        departmentName: item.sourceDepartment,
        items: [
          {
            serviceName: item.serviceName,
            category: item.category,
            quantity: 1,
            unitPrice: item.amount,
            total: item.amount,
          },
        ],
        discount: 0,
        paymentMethod: hasActiveIns ? "insurance" : "cash",
        paidAmount: 0,
      });
    });
    const total = items.reduce((s, i) => s + i.amount, 0);
    notify(
      "success",
      `تم استرداد ${total.toLocaleString("en-US")} ${state.settings.currency} وإغلاق كل التسرب المالي!`,
      `تم تحويل ${items.length} خدمات غير مفوترة إلى فواتير معتمدة بالخزنة.`
    );
  };
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState<PettyCashExpense["category"]>("نثريات تشغيل");
  const [expAmount, setExpAmount] = useState<number>(150);
  const [countedCash, setCountedCash] = useState<string>("");
  const [shiftNotes, setShiftNotes] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [invSearch, setInvSearch] = useState("");
  const [payModalInv, setPayModalInv] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<Invoice["paymentMethod"]>("cash");
  const [printInv, setPrintInv] = useState<Invoice | null>(null);
  const [newInvOpen, setNewInvOpen] = useState(false);
  const [newInsOpen, setNewInsOpen] = useState(false);
  const [editingIns, setEditingIns] = useState<InsuranceCompany | null>(null);

  // Unified live service catalog pulled dynamically from Departments, Lab, Radiology, Pharmacy & Beds
  const liveServiceCatalog = useMemo(() => {
    const items: { label: string; serviceName: string; category: InvoiceItem["category"]; unitPrice: number }[] = [];
    state.departments
      .filter((d) => d.isActive && d.defaultFee > 0)
      .forEach((d) => {
        const cat: InvoiceItem["category"] =
          d.type === "emergency" ? "طوارئ" : d.type === "or" ? "عمليات" : d.type === "inpatient" || d.type === "icu" ? "إقامة" : "عيادات";
        items.push({
          label: `[${cat}] ${d.nameAr} — ${d.defaultFee} ${state.settings.currency}`,
          serviceName: `خدمة / كشف — ${d.nameAr}`,
          category: cat,
          unitPrice: d.defaultFee,
        });
      });
    state.labCatalog.forEach((t) => {
      items.push({
        label: `[معمل] ${t.name} — ${t.price} ${state.settings.currency}`,
        serviceName: `تحليل معملي: ${t.name}`,
        category: "معمل",
        unitPrice: t.price,
      });
    });
    state.radiologyCatalog.forEach((r) => {
      items.push({
        label: `[أشعة] ${r.modality} ${r.studyName} — ${r.price} ${state.settings.currency}`,
        serviceName: `فحص أشعة (${r.modality}): ${r.studyName}`,
        category: "أشعة",
        unitPrice: r.price,
      });
    });
    state.drugs.forEach((d) => {
      items.push({
        label: `[صيدلية] ${d.brandName} — ${d.unitPrice} ${state.settings.currency}`,
        serviceName: `دواء: ${d.brandName} (${d.strength})`,
        category: "صيدلية",
        unitPrice: d.unitPrice,
      });
    });
    return items;
  }, [state.departments, state.labCatalog, state.radiologyCatalog, state.drugs, state.settings.currency]);

  const [newInv, setNewInv] = useState({
    patientId: state.patients[0]?.id ?? "",
    doctorId: state.staff.find((s) => s.role === "doctor")?.id ?? "",
    departmentName: "خدمات طبية متنوعة",
    discount: 0,
    paymentMethod: "cash" as Invoice["paymentMethod"],
    paidAmount: 350,
  });
  const [selectedCatalogIdx, setSelectedCatalogIdx] = useState(0);
  const [draftItems, setDraftItems] = useState<DraftBillItem[]>([
    {
      serviceName: "كشف / إجراء طبي بالعيادة",
      category: "عيادات",
      quantity: 1,
      unitPrice: 350,
    },
  ]);

  const [newIns, setNewIns] = useState({
    code: "",
    name: "",
    defaultCoveragePercent: 80,
    contractEndDate: "2027-12-31",
  });

  const totalBilled = state.invoices.reduce((s, i) => s + i.subtotal, 0);
  const totalCollected = state.invoices.reduce((s, i) => s + i.paidAmount, 0);
  const totalInsurance = state.invoices.reduce((s, i) => s + i.insuranceCovered, 0);
  const totalRemaining = state.invoices.reduce(
    (s, i) => s + Math.max(0, i.patientDue - i.paidAmount),
    0
  );

  const filteredInvoices = state.invoices.filter((inv) => {
    if (statusFilter !== "all" && inv.status !== statusFilter) return false;
    const q = invSearch.trim().toLowerCase();
    if (!q) return true;
    const pat = state.patients.find((p) => p.id === inv.patientId);
    return (
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.departmentName.toLowerCase().includes(q) ||
      (pat?.fullName.toLowerCase().includes(q) ?? false)
    );
  });

  const doctorShares = state.staff
    .filter((s) => s.role === "doctor" || s.role === "emergency")
    .map((doc) => {
      const docInvoices = state.invoices.filter((i) => i.doctorId === doc.id);
      const gross = docInvoices.reduce((s, i) => s + i.subtotal, 0);
      const docShare = Math.round((gross * doc.doctorSharePercent) / 100);
      const hospitalShare = gross - docShare;
      return {
        doc,
        count: docInvoices.length,
        gross,
        docShare,
        hospitalShare,
      };
    });

  const handleOpenPay = (inv: Invoice) => {
    setPayModalInv(inv);
    setPayAmount(Math.max(0, inv.patientDue - inv.paidAmount));
    setPayMethod("cash");
  };

  const handleConfirmPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalInv || payAmount <= 0) return;
    payInvoice(payModalInv.id, payAmount, payMethod);
    setPayModalInv(null);
  };

  // Multi-item invoice live calculation
  const selectedInvPatient = state.patients.find((p) => p.id === newInv.patientId);
  const selectedPatInsCompany = selectedInvPatient?.insuranceCompanyId
    ? state.insuranceCompanies.find((c) => c.id === selectedInvPatient.insuranceCompanyId)
    : undefined;
  const activeInsPercent =
    selectedPatInsCompany && selectedPatInsCompany.status === "active"
      ? (selectedInvPatient?.insuranceCoveragePercent ?? 0)
      : 0;
  const previewSubtotal = draftItems.reduce((s, item) => s + item.quantity * item.unitPrice, 0);
  const previewNet = Math.max(0, previewSubtotal - Number(newInv.discount || 0));
  const previewIns =
    newInv.paymentMethod === "insurance" || newInv.paymentMethod === "mixed"
      ? Math.round((previewNet * activeInsPercent) / 100)
      : 0;
  const previewPatientDue = Math.max(0, previewNet - previewIns);

  const addCatalogItemToDraft = () => {
    const entry = liveServiceCatalog[selectedCatalogIdx];
    if (!entry) return;
    const nextItems = [
      ...draftItems,
      {
        serviceName: entry.serviceName,
        category: entry.category,
        quantity: 1,
        unitPrice: entry.unitPrice,
      },
    ];
    setDraftItems(nextItems);
    const nextSub = nextItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    setNewInv((prev) => ({ ...prev, paidAmount: Math.max(0, nextSub - prev.discount) }));
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftItems.length === 0) return;
    createInvoice({
      patientId: newInv.patientId,
      doctorId: newInv.doctorId,
      departmentName: newInv.departmentName,
      items: draftItems.map((d) => ({
        serviceName: d.serviceName,
        category: d.category,
        quantity: Math.max(1, Number(d.quantity) || 1),
        unitPrice: Number(d.unitPrice) || 0,
        total: (Math.max(1, Number(d.quantity) || 1)) * (Number(d.unitPrice) || 0),
      })),
      discount: Number(newInv.discount) || 0,
      paymentMethod: newInv.paymentMethod,
      paidAmount: Number(newInv.paidAmount) || 0,
    });
    setNewInvOpen(false);
  };

  const handleAddInsurance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIns.name.trim()) return;
    addInsuranceCompany({
      code: newIns.code.trim().toUpperCase() || `INS-${state.insuranceCompanies.length + 1}`,
      name: newIns.name.trim(),
      defaultCoveragePercent: Number(newIns.defaultCoveragePercent) || 80,
      contractEndDate: newIns.contractEndDate,
      activePatientsCount: 0,
      pendingClaimsAmount: 0,
      status: "active",
    });
    setNewInsOpen(false);
    setNewIns({ code: "", name: "", defaultCoveragePercent: 80, contractEndDate: "2027-12-31" });
  };

  const handleSaveEditIns = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIns) return;
    updateInsuranceCompany(editingIns.id, {
      name: editingIns.name,
      defaultCoveragePercent: Number(editingIns.defaultCoveragePercent),
      contractEndDate: editingIns.contractEndDate,
    });
    setEditingIns(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الخزنة والفواتير وشركات التأمين ونسب الأطباء (Billing & RCM)"
        subtitle="التحصيل النقدي والإلكتروني المرتبط بقائمة أسعار المستشفى، تسويات التأمين، وحساب مستحقات الأطباء تلقائياً"
        actions={
          <>
            <button type="button" onClick={() => setNewInsOpen(true)} className={btnSecondary}>
              <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              إضافة شركة تأمين
            </button>
            <button type="button" onClick={() => setNewInvOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              إصدار فاتورة جديدة
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <StatCard
          title="إجمالي الفواتير المصدرة"
          value={`${totalBilled.toLocaleString("en-US")} ${state.settings.currency}`}
          icon={CreditCard}
          tone="teal"
        />
        <StatCard
          title="إجمالي التحصيل الفعلي بالخزنة"
          value={`${totalCollected.toLocaleString("en-US")} ${state.settings.currency}`}
          icon={Wallet}
          tone="emerald"
        />
        <StatCard
          title="حصة شركات التأمين (Claims)"
          value={`${totalInsurance.toLocaleString("en-US")} ${state.settings.currency}`}
          icon={ShieldCheck}
          tone="sky"
        />
        <StatCard
          title="متبقي على المرضى (Receivables)"
          value={`${totalRemaining.toLocaleString("en-US")} ${state.settings.currency}`}
          icon={DollarSign}
          tone="rose"
        />
      </div>

      {/* Compact Live Revenue Leakage Alert Strip (when not on Shield tab) */}
      {flags.revenueLeakageShield && tab !== "shield" && revenueShieldReport.leakages.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-l from-rose-50 via-amber-50/60 to-white dark:from-rose-950/50 dark:via-slate-900 dark:to-slate-900 border border-rose-300 dark:border-rose-800/80 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 text-xs font-extrabold text-rose-900 dark:text-rose-200">
            <ShieldCheck className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>
              درع التسرب المالي رصد{" "}
              <strong className="font-mono">
                {revenueShieldReport.leakages.length} خدمات غير مفوترة
              </strong>{" "}
              بقيمة{" "}
              <strong className="font-mono text-rose-700 dark:text-rose-300">
                {revenueShieldReport.totalLeakedAmount.toLocaleString("en-US")} {state.settings.currency}
              </strong>{" "}
              قابلة للاسترداد الفوري!
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab("shield")}
            className="px-4 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-xs transition cursor-pointer"
          >
            فتح درع التسرب والتأمين ←
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 no-print">
        {[
          { id: "invoices", label: `الفواتير والخزنة (${state.invoices.length})` },
          ...(flags.revenueLeakageShield
            ? [
                {
                  id: "shield",
                  label: `درع التسرب والتأمين (${revenueShieldReport.leakages.length})`,
                },
              ]
            : []),
          { id: "insurance", label: `شركات التأمين والتعاقدات (${state.insuranceCompanies.length})` },
          { id: "shares", label: `نسب ومستحقات الأطباء (${doctorShares.length})` },
          { id: "shift", label: `إقفال وردية الخزنة (Z-Report)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer ${
              tab === t.id
                ? "bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0f766e] text-white shadow-md shadow-teal-600/25"
                : "bg-white dark:bg-slate-900 ring-1 ring-teal-100/90 dark:ring-slate-800 text-slate-700 dark:text-slate-300 hover:bg-teal-50/50 dark:hover:bg-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: REVENUE LEAKAGE & INSURANCE SHIELD */}
      {flags.revenueLeakageShield && tab === "shield" && (
        <RevenueShieldPanel
          report={revenueShieldReport}
          currency={state.settings.currency}
          onRecoverSingle={recoverLeakageItem}
          onRecoverAll={recoverAllLeakages}
        />
      )}

      {/* TAB 1: INVOICES */}
      {tab === "invoices" && (
        <Card
          title={`سجل الفواتير وحركة الخزنة (${filteredInvoices.length})`}
          noPadding
          className="no-print"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-48 sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="بحث برقم الفاتورة أو المريض..."
                  className={`${inputCls} pr-8 py-1.5 text-xs`}
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                <option value="all">جميع الحالات</option>
                <option value="unpaid">غير مسددة</option>
                <option value="partial">سداد جزئي</option>
                <option value="paid">مسددة</option>
              </select>
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">رقم الفاتورة</th>
                  <th className="px-4 py-3">المريض والقسم</th>
                  <th className="px-4 py-3">الإجمالي</th>
                  <th className="px-4 py-3">التأمين</th>
                  <th className="px-4 py-3">المستحق / المدفوع</th>
                  <th className="px-4 py-3">الحالة</th>
                  <th className="px-4 py-3">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredInvoices.map((inv) => {
                  const pat = state.patients.find((p) => p.id === inv.patientId);
                  const remaining = Math.max(0, inv.patientDue - inv.paidAmount);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-bold text-teal-700 dark:text-teal-400">
                        {inv.invoiceNumber}
                        <span className="block text-[10px] font-normal text-slate-400">
                          {inv.createdAt}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 dark:text-slate-100">{pat?.fullName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{inv.departmentName}</p>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                        {inv.subtotal.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                      <td className="px-4 py-3 font-mono text-sky-700 dark:text-sky-400 font-bold">
                        {inv.insuranceCovered.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <p className="font-bold text-emerald-700 dark:text-emerald-400">
                          مدفوع: {inv.paidAmount.toLocaleString("en-US")}
                        </p>
                        {remaining > 0 && (
                          <p className="font-bold text-rose-600 dark:text-rose-400">
                            متبقي: {remaining.toLocaleString("en-US")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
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
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {inv.status !== "paid" && (
                            <button
                              type="button"
                              onClick={() => handleOpenPay(inv)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                            >
                              تحصيل
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPrintInv(inv)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="طباعة الفاتورة"
                          >
                            <Printer className="w-3.5 h-3.5" />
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
      {/* TAB 2: INSURANCE COMPANIES */}
      {tab === "insurance" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 no-print">
          {state.insuranceCompanies.map((ins) => {
            const liveClaims = state.invoices
              .filter((inv) => {
                const pat = state.patients.find((p) => p.id === inv.patientId);
                return pat?.insuranceCompanyId === ins.id;
              })
              .reduce((s, i) => s + i.insuranceCovered, 0);

            return (
              <Card key={ins.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded-md">
                      {ins.code}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">
                      {ins.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      تاريخ انتهاء التعاقد: <span className="font-mono">{ins.contractEndDate}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingIns({ ...ins })}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="تعديل نسبة التغطية وتاريخ التعاقد"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleInsuranceStatus(ins.id)}
                      className="cursor-pointer"
                      title="اضغط لتبديل حالة التعاقد"
                    >
                      <Badge variant={ins.status === "active" ? "emerald" : "rose"}>
                        {ins.status === "active" ? "تعاقد ساري" : "موقوف"}
                      </Badge>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2.5 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">نسبة التحمّل</p>
                    <p className="text-base font-extrabold text-teal-700 dark:text-teal-400 font-mono">
                      {ins.defaultCoveragePercent}%
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">المنتفعين</p>
                    <p className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-mono">
                      {ins.activePatientsCount +
                        state.patients.filter((p) => p.insuranceCompanyId === ins.id).length}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">مطالبات قائمة</p>
                    <p className="text-sm font-extrabold text-sky-700 dark:text-sky-400 font-mono">
                      {(ins.pendingClaimsAmount + liveClaims).toLocaleString("en-US")}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* TAB 3: DOCTOR REVENUE SHARES */}
      {tab === "shares" && (
        <Card
          title="تقرير نسب ومستحقات الأطباء التلقائي (Doctor Revenue Split)"
          subtitle="يحسب تلقائياً حصة كل طبيب وحصة المستشفى بناءً على نسبة التعاقد والفواتير المسجلة"
          noPadding
          className="no-print"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">الطبيب والتخصص</th>
                  <th className="px-4 py-3">نسبة الطبيب</th>
                  <th className="px-4 py-3">عدد الفواتير</th>
                  <th className="px-4 py-3">إجمالي الإيراد</th>
                  <th className="px-4 py-3">مستحقات الطبيب</th>
                  <th className="px-4 py-3">صافي حصة المستشفى</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {doctorShares.map((row) => (
                  <tr key={row.doc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{row.doc.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{row.doc.jobTitle}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="teal">{row.doc.doctorSharePercent}%</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-700 dark:text-slate-300">{row.count}</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                      {row.gross.toLocaleString("en-US")} {state.settings.currency}
                    </td>
                    <td className="px-4 py-3 font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                      {row.docShare.toLocaleString("en-US")} {state.settings.currency}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-sky-700 dark:text-sky-400">
                      {row.hospitalShare.toLocaleString("en-US")} {state.settings.currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 4: CASHIER SHIFT CLOSURE (Z-REPORT) & PETTY CASH */}
      {tab === "shift" && (() => {
        const cashCollected = state.invoices
          .filter((i) => i.paymentMethod === "cash" || i.paymentMethod === "mixed")
          .reduce((s, i) => s + i.paidAmount, 0);
        const cardCollected = state.invoices
          .filter((i) => i.paymentMethod === "card")
          .reduce((s, i) => s + i.paidAmount, 0);
        const transferCollected = state.invoices
          .filter((i) => i.paymentMethod === "transfer" || i.paymentMethod === "insurance")
          .reduce((s, i) => s + i.paidAmount, 0);
        const pettyCashTotal = state.pettyCashExpenses.reduce((s, e) => s + e.amount, 0);
        const expectedCash = Math.max(0, cashCollected - pettyCashTotal);
        const actualNum = countedCash === "" ? expectedCash : Number(countedCash);
        const variance = actualNum - expectedCash;

        return (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left: Z-Report Summary & Closure */}
            <Card
              title="ملخص إقفال وردية الكاشير (Cashier Z-Report)"
              subtitle={`مسؤول الوردية الحالي: ${state.currentUser.name}`}
              className="xl:col-span-7"
              action={
                <button type="button" onClick={() => window.print()} className={btnSecondary}>
                  <Printer className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  طباعة Z-Report
                </button>
              }
            >
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                    <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">تحصيل نقدي (Cash)</p>
                    <p className="text-base font-black font-mono text-emerald-900 dark:text-emerald-200 mt-1">
                      {cashCollected.toLocaleString("en-US")}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                    <p className="text-[11px] font-bold text-sky-700 dark:text-sky-400">بطاقات (Visa/Card)</p>
                    <p className="text-base font-black font-mono text-sky-900 dark:text-sky-200 mt-1">
                      {cardCollected.toLocaleString("en-US")}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                    <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400">تحويل / فروق تأمين</p>
                    <p className="text-base font-black font-mono text-indigo-900 dark:text-indigo-200 mt-1">
                      {transferCollected.toLocaleString("en-US")}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                    <p className="text-[11px] font-bold text-rose-700 dark:text-rose-400">مصروفات نثرية</p>
                    <p className="text-base font-black font-mono text-rose-800 dark:text-rose-200 mt-1">
                      -{pettyCashTotal.toLocaleString("en-US")}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      صافي النقدية المفروض تسليمها بالدرج (Expected Cash):
                    </span>
                    <span className="text-lg font-black font-mono text-teal-700 dark:text-teal-400">
                      {expectedCash.toLocaleString("en-US")} {state.settings.currency}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
                    <div>
                      <label className={labelCls}>المبلغ الفعلي المعدود بالدرج ({state.settings.currency})</label>
                      <input
                        type="number"
                        value={countedCash === "" ? expectedCash : countedCash}
                        onChange={(e) => setCountedCash(e.target.value)}
                        className={`${inputCls} font-mono font-bold`}
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className={labelCls}>الفارق (العجز / الزيادة)</label>
                      <div
                        className={`rounded-xl border px-3 py-2 text-sm font-mono font-extrabold text-center ${
                          variance === 0
                            ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                            : variance < 0
                              ? "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
                              : "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        {variance === 0
                          ? "متطابق تماماً (0)"
                          : variance > 0
                            ? `زيادة +${variance.toLocaleString("en-US")} ${state.settings.currency}`
                            : `عجز ${variance.toLocaleString("en-US")} ${state.settings.currency}`}
                      </div>
                    </div>
                  </div>

                  <div className="no-print">
                    <label className={labelCls}>ملاحظات تسليم الوردية</label>
                    <input
                      value={shiftNotes}
                      onChange={(e) => setShiftNotes(e.target.value)}
                      placeholder="مثال: تم تسليم العهدة لمدير الحسابات..."
                      className={inputCls}
                    />
                  </div>

                  <div className="flex justify-end no-print">
                    <button
                      type="button"
                      onClick={() => {
                        closeCashierShift({
                          cashCollected,
                          cardCollected,
                          transferCollected,
                          pettyCashTotal,
                          expectedCash,
                          actualCountedCash: actualNum,
                          variance,
                          notes: shiftNotes.trim() || undefined,
                        });
                        setShiftNotes("");
                        setCountedCash("");
                      }}
                      className={btnPrimary}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      اعتماد إقفال الوردية وحفظ Z-Report
                    </button>
                  </div>
                </div>

                {state.shiftClosures.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-extrabold text-slate-600 dark:text-slate-300">
                      سجل إقفالات الورديات السابقة ({state.shiftClosures.length})
                    </p>
                    {state.shiftClosures.map((sh) => (
                      <div
                        key={sh.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                            {sh.shiftCode}
                          </span>
                          <span className="mx-2 text-slate-400">•</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {sh.cashierName}
                          </span>
                          <span className="block text-[11px] text-slate-400 font-mono">{sh.closedAt}</span>
                        </div>
                        <div className="text-left font-mono">
                          <p className="font-extrabold text-slate-900 dark:text-slate-100">
                            فعلي: {sh.actualCountedCash.toLocaleString("en-US")} {state.settings.currency}
                          </p>
                          <Badge variant={sh.variance === 0 ? "emerald" : sh.variance < 0 ? "rose" : "amber"}>
                            فارق: {sh.variance}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Right: Petty Cash Expenses */}
            <Card
              title={`المصروفات النثرية اليومية (${state.pettyCashExpenses.length})`}
              subtitle="تُخصم تلقائياً من صافي النقدية بالدرج"
              className="xl:col-span-5 no-print"
            >
              <div className="space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!expTitle.trim() || expAmount <= 0) return;
                    addPettyCashExpense({
                      title: expTitle.trim(),
                      category: expCategory,
                      amount: Number(expAmount),
                    });
                    setExpTitle("");
                    setExpAmount(150);
                  }}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5"
                >
                  <input
                    required
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="بيان المصروف (مثال: مستلزمات طباعة، صيانة سريعة)..."
                    className={inputCls}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={expCategory}
                      onChange={(e) =>
                        setExpCategory(e.target.value as PettyCashExpense["category"])
                      }
                      className={inputCls}
                    >
                      <option value="نثريات تشغيل">نثريات تشغيل</option>
                      <option value="مستلزمات مكتبية">مستلزمات مكتبية</option>
                      <option value="صيانة طارئة">صيانة طارئة</option>
                      <option value="ضيافة">ضيافة</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={expAmount}
                      onChange={(e) => setExpAmount(Number(e.target.value))}
                      placeholder="المبلغ"
                      className={`${inputCls} font-mono font-bold`}
                      dir="ltr"
                    />
                  </div>
                  <button type="submit" className={`${btnPrimary} w-full`}>
                    <Plus className="w-4 h-4" />
                    تسجيل مصروف نثري
                  </button>
                </form>

                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {state.pettyCashExpenses.map((ex) => (
                    <div
                      key={ex.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-slate-100">{ex.title}</p>
                        <p className="text-[11px] text-slate-400">
                          {ex.category} • {ex.recordedBy} • <span className="font-mono">{ex.timestamp}</span>
                        </p>
                      </div>
                      <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400 shrink-0">
                        -{ex.amount.toLocaleString("en-US")} {state.settings.currency}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        );
      })()}

      {/* Pay Invoice Modal */}
      <Modal
        open={Boolean(payModalInv)}
        onClose={() => setPayModalInv(null)}
        title={`تحصيل فاتورة ${payModalInv?.invoiceNumber ?? ""}`}
        maxWidth="max-w-md"
      >
        {payModalInv && (
          <form onSubmit={handleConfirmPay} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <p className="text-slate-700 dark:text-slate-300">
                المستحق على المريض:{" "}
                <strong className="font-mono text-slate-900 dark:text-slate-100">
                  {payModalInv.patientDue} {state.settings.currency}
                </strong>
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                المدفوع سابقاً:{" "}
                <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                  {payModalInv.paidAmount} {state.settings.currency}
                </strong>
              </p>
            </div>
            <div>
              <label className={labelCls}>المبلغ المحصّل الآن ({state.settings.currency})</label>
              <input
                type="number"
                min={1}
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value))}
                className={`${inputCls} font-mono font-bold`}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>طريقة الدفع</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as Invoice["paymentMethod"])}
                className={inputCls}
              >
                <option value="cash">نقدي (Cash)</option>
                <option value="card">بطاقة بنكية (Visa / MasterCard)</option>
                <option value="transfer">تحويل بنكي / InstaPay</option>
                <option value="mixed">دفع مختلط</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModalInv(null)} className={btnSecondary}>
                إلغاء
              </button>
              <button type="submit" className={btnPrimary}>
                <CheckCircle2 className="w-4 h-4" />
                تأكيد التحصيل
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* New Multi-Item Dynamic Invoice Modal */}
      <Modal
        open={newInvOpen}
        onClose={() => setNewInvOpen(false)}
        title="إصدار فاتورة خدمات طبية (متعددة البنود)"
        subtitle="اسحب أي خدمة مباشرة من قائمة أسعار المستشفى المحدّثة أو أدخل بنداً مخصصاً"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3">
              <SmartPatientPicker
                value={newInv.patientId}
                onChange={(patientId) => setNewInv({ ...newInv, patientId })}
              />
            </div>
            <div>
              <label className={labelCls}>الطبيب المرتبط (لحساب النسبة)</label>
              <select
                value={newInv.doctorId}
                onChange={(e) => setNewInv({ ...newInv, doctorId: e.target.value })}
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
              <label className={labelCls}>طريقة الدفع</label>
              <select
                value={newInv.paymentMethod}
                onChange={(e) => setNewInv({ ...newInv, paymentMethod: e.target.value as Invoice["paymentMethod"] })}
                className={inputCls}
              >
                <option value="cash">نقدي (Cash)</option>
                <option value="card">فيزا / بطاقة</option>
                <option value="transfer">تحويل بنكي</option>
                <option value="insurance">تأمين طبي</option>
                <option value="mixed">تأمين + نقدي (مختلط)</option>
              </select>
            </div>
          </div>

          {/* Live Service Catalog Picker */}
          <div className="p-3.5 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-2">
            <label className="text-xs font-extrabold text-teal-900 dark:text-teal-300">
              إضافة خدمة من قائمة الأسعار الديناميكية (عيادات / معمل / أشعة / صيدلية):
            </label>
            <div className="flex gap-2">
              <select
                value={selectedCatalogIdx}
                onChange={(e) => setSelectedCatalogIdx(Number(e.target.value))}
                className={`${inputCls} text-xs`}
              >
                {liveServiceCatalog.map((entry, idx) => (
                  <option key={`${entry.serviceName}-${idx}`} value={idx}>
                    {entry.label}
                  </option>
                ))}
              </select>
              <button type="button" onClick={addCatalogItemToDraft} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                إضافة
              </button>
            </div>
          </div>

          {/* Draft Items List */}
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {draftItems.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
              >
                <input
                  value={item.serviceName}
                  onChange={(e) =>
                    setDraftItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, serviceName: e.target.value } : x))
                    )
                  }
                  className={`${inputCls} col-span-5 text-xs py-1.5`}
                />
                <select
                  value={item.category}
                  onChange={(e) =>
                    setDraftItems((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, category: e.target.value as InvoiceItem["category"] } : x
                      )
                    )
                  }
                  className={`${inputCls} col-span-2 text-xs py-1.5`}
                >
                  {["عيادات", "معمل", "أشعة", "صيدلية", "إقامة", "عمليات", "طوارئ"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) =>
                    setDraftItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) } : x))
                    )
                  }
                  className={`${inputCls} col-span-2 text-xs py-1.5 font-mono`}
                  dir="ltr"
                  title="الكمية"
                />
                <input
                  type="number"
                  min={0}
                  value={item.unitPrice}
                  onChange={(e) =>
                    setDraftItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, unitPrice: Number(e.target.value) } : x))
                    )
                  }
                  className={`${inputCls} col-span-2 text-xs py-1.5 font-mono`}
                  dir="ltr"
                  title="السعر"
                />
                <button
                  type="button"
                  onClick={() => setDraftItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الخصم ({state.settings.currency})</label>
              <input
                type="number"
                min={0}
                value={newInv.discount}
                onChange={(e) => setNewInv({ ...newInv, discount: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>المدفوع الآن من المريض ({state.settings.currency})</label>
              <input
                type="number"
                min={0}
                value={newInv.paidAmount}
                onChange={(e) => setNewInv({ ...newInv, paidAmount: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs flex flex-wrap justify-between gap-2">
            <span>الإجمالي: <strong className="font-mono">{previewSubtotal.toLocaleString("en-US")} {state.settings.currency}</strong></span>
            <span className="text-sky-700 dark:text-sky-400">
              التأمين ({activeInsPercent}%): <strong className="font-mono">{previewIns.toLocaleString("en-US")} {state.settings.currency}</strong>
            </span>
            <span className="text-teal-700 dark:text-teal-400">
              المستحق على المريض: <strong className="font-mono">{previewPatientDue.toLocaleString("en-US")} {state.settings.currency}</strong>
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewInvOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" disabled={draftItems.length === 0} className={btnPrimary}>
              إصدار الفاتورة ({draftItems.length} بنود)
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Insurance Modal */}
      <Modal
        open={Boolean(editingIns)}
        onClose={() => setEditingIns(null)}
        title={`تعديل تعاقد — ${editingIns?.name ?? ""}`}
        subtitle="تعديل نسبة التغطية يتزامن فوراً مع جميع المرضى المنتفعين بهذه الشركة"
        maxWidth="max-w-md"
      >
        {editingIns && (
          <form onSubmit={handleSaveEditIns} className="space-y-4">
            <div>
              <label className={labelCls}>اسم الشركة</label>
              <input
                value={editingIns.name}
                onChange={(e) => setEditingIns({ ...editingIns, name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>نسبة التغطية (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editingIns.defaultCoveragePercent}
                  onChange={(e) =>
                    setEditingIns({ ...editingIns, defaultCoveragePercent: Number(e.target.value) })
                  }
                  className={inputCls}
                  dir="ltr"
                />
              </div>
              <div>
                <label className={labelCls}>تاريخ انتهاء التعاقد</label>
                <input
                  type="date"
                  value={editingIns.contractEndDate}
                  onChange={(e) => setEditingIns({ ...editingIns, contractEndDate: e.target.value })}
                  className={inputCls}
                  dir="ltr"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingIns(null)} className={btnSecondary}>إلغاء</button>
              <button type="submit" className={btnPrimary}>حفظ ومزامنة النسبة</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Insurance Modal */}
      <Modal open={newInsOpen} onClose={() => setNewInsOpen(false)} title="إضافة شركة تأمين أو تعاقد جديد" maxWidth="max-w-md">
        <form onSubmit={handleAddInsurance} className="space-y-4">
          <div>
            <label className={labelCls}>اسم الشركة / النقابة *</label>
            <input
              required
              value={newIns.name}
              onChange={(e) => setNewIns({ ...newIns, name: e.target.value })}
              placeholder="مثال: أليانز للتأمين الطبي (Allianz)"
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الكود</label>
              <input
                value={newIns.code}
                onChange={(e) => setNewIns({ ...newIns, code: e.target.value })}
                placeholder="ALZ-EG"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>نسبة التغطية (%)</label>
              <input
                type="number"
                min={10}
                max={100}
                value={newIns.defaultCoveragePercent}
                onChange={(e) => setNewIns({ ...newIns, defaultCoveragePercent: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>تاريخ انتهاء التعاقد</label>
            <input
              type="date"
              value={newIns.contractEndDate}
              onChange={(e) => setNewIns({ ...newIns, contractEndDate: e.target.value })}
              className={inputCls}
              dir="ltr"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewInsOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ التعاقد</button>
          </div>
        </form>
      </Modal>

      {/* Printable Invoice Modal */}
      <Modal
        open={Boolean(printInv)}
        onClose={() => setPrintInv(null)}
        title="معاينة وطباعة الفاتورة الضريبية"
        maxWidth="max-w-2xl"
      >
        {printInv && (
          <div className="space-y-4">
            <div className="print-container bg-white text-slate-900 border-2 border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-start border-b-2 border-teal-700 pb-3">
                <div className="flex items-center gap-3">
                  <HospitalLogo variant="mark" className="w-12 h-12 p-1" />
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">{state.settings.nameAr}</h3>
                    <p className="text-xs text-slate-500">رقم التسجيل الضريبي: {state.settings.taxNumber}</p>
                  </div>
                </div>
                <div className="text-left text-xs font-mono">
                  <p className="font-extrabold text-teal-800">{printInv.invoiceNumber}</p>
                  <p className="text-slate-500">{printInv.createdAt}</p>
                </div>
              </div>
              <div className="text-xs bg-slate-50 p-3 rounded-xl flex justify-between">
                <span>
                  المريض:{" "}
                  <strong>{state.patients.find((p) => p.id === printInv.patientId)?.fullName}</strong>
                </span>
                <span>القسم: {printInv.departmentName}</span>
              </div>
              <table className="w-full text-right text-xs border border-slate-200">
                <thead className="bg-slate-100 font-bold">
                  <tr>
                    <th className="p-2.5 border-b">الخدمة</th>
                    <th className="p-2.5 border-b">التصنيف</th>
                    <th className="p-2.5 border-b">الكمية</th>
                    <th className="p-2.5 border-b">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {printInv.items.map((item) => (
                    <tr key={item.id}>
                      <td className="p-2.5 font-bold">{item.serviceName}</td>
                      <td className="p-2.5">{item.category}</td>
                      <td className="p-2.5 font-mono">{item.quantity}</td>
                      <td className="p-2.5 font-mono font-bold">
                        {item.total.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-xs space-y-1 border-t border-slate-200 pt-3 max-w-xs mr-auto">
                <div className="flex justify-between">
                  <span>الإجمالي قبل الخصم:</span>
                  <strong className="font-mono">{printInv.subtotal.toLocaleString("en-US")} {state.settings.currency}</strong>
                </div>
                {printInv.discount > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>الخصم:</span>
                    <strong className="font-mono">-{printInv.discount.toLocaleString("en-US")} {state.settings.currency}</strong>
                  </div>
                )}
                <div className="flex justify-between text-sky-700">
                  <span>تحمّل شركة التأمين:</span>
                  <strong className="font-mono">-{printInv.insuranceCovered.toLocaleString("en-US")} {state.settings.currency}</strong>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-teal-800 border-t pt-1.5">
                  <span>المستحق على المريض:</span>
                  <span className="font-mono">{printInv.patientDue.toLocaleString("en-US")} {state.settings.currency}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>المدفوع:</span>
                  <span className="font-mono">{printInv.paidAmount.toLocaleString("en-US")} {state.settings.currency}</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button type="button" onClick={() => setPrintInv(null)} className={btnSecondary}>
                إغلاق
              </button>
              <button type="button" onClick={() => window.print()} className={btnPrimary}>
                <Printer className="w-4 h-4" />
                طباعة الفاتورة
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
