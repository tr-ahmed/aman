"use client";

import React, { startTransition, useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Keyboard,
  Plus,
  Printer,
  Scale,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import {
  Badge,
  Card,
  PageHeader,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

interface JournalLine {
  id: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  note: string;
}

interface JournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  description: string;
  source: "manual" | "auto_invoice" | "auto_expense";
  department: string;
  createdBy: string;
  lines: JournalLine[];
}

const CHART_OF_ACCOUNTS = [
  { code: "1010", name: "الخزينة الرئيسية (نقدي)" },
  { code: "1020", name: "حساب البنك / الفيزا" },
  { code: "1100", name: "مديونيات المرضى (المدين)" },
  { code: "1110", name: "مديونيات شركات التأمين والتعاقدات" },
  { code: "4010", name: "إيرادات العيادات الخارجية" },
  { code: "4020", name: "إيرادات القسطرة القلبية والمناظير" },
  { code: "4030", name: "إيرادات الرعاية المركزة (الدور التاسع)" },
  { code: "4040", name: "إيرادات العمليات والداخلي" },
  { code: "4050", name: "إيرادات المعمل والتحاليل" },
  { code: "5010", name: "مشتريات ومستهلكات مخزن الرعاية والمخازن" },
  { code: "5020", name: "الخصومات والتخفيضات الممنوحة" },
  { code: "5030", name: "مصروفات تشغيلية وعهدة يومية" },
];

const STORAGE_KEY = "aman_his_manual_journal_entries_v1";

export default function AccountingPage() {
  const { state, notify } = useHis();

  const [tab, setTab] = useState<"journal" | "cashflow" | "receivables">("journal");
  const [search, setSearch] = useState("");
  const [cashFilter, setCashFilter] = useState<"all" | "in" | "out" | "discount">("all");
  const [manualEntries, setManualEntries] = useState<JournalEntry[]>([]);
  const [todayStr, setTodayStr] = useState("2026-12-24");

  // New keyboard-friendly journal entry state
  const [entryDesc, setEntryDesc] = useState("");
  const [entryDept, setEntryDept] = useState("الحسابات العامة");
  const [draftLines, setDraftLines] = useState<JournalLine[]>([
    {
      id: "dl-1",
      accountCode: "1010",
      accountName: "الخزينة الرئيسية (نقدي)",
      debit: 0,
      credit: 0,
      note: "",
    },
    {
      id: "dl-2",
      accountCode: "4010",
      accountName: "إيرادات العيادات الخارجية",
      debit: 0,
      credit: 0,
      note: "",
    },
  ]);

  useEffect(() => {
    try {
      const now = new Date();
      const iso = now.toISOString().slice(0, 10);
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as JournalEntry[]) : [];
      startTransition(() => {
        setTodayStr(iso);
        setManualEntries(parsed);
      });
    } catch {
      // ignore storage read error
    }
  }, []);

  // Auto-generated double-entry journal records from live Invoices & Petty Cash
  const autoEntries = useMemo<JournalEntry[]>(() => {
    const fromInvoices: JournalEntry[] = state.invoices.map((inv, idx) => {
      const patient = state.patients.find((p) => p.id === inv.patientId);
      const lines: JournalLine[] = [];
      if (inv.paidAmount > 0) {
        lines.push({
          id: `${inv.id}-cash`,
          accountCode: inv.paymentMethod === "card" ? "1020" : "1010",
          accountName:
            inv.paymentMethod === "card" ? "حساب البنك / الفيزا" : "الخزينة الرئيسية (نقدي)",
          debit: inv.paidAmount,
          credit: 0,
          note: `تحصيل فاتورة ${inv.invoiceNumber}`,
        });
      }
      if (inv.insuranceCovered > 0) {
        lines.push({
          id: `${inv.id}-ins`,
          accountCode: "1110",
          accountName: "مديونيات شركات التأمين والتعاقدات",
          debit: inv.insuranceCovered,
          credit: 0,
          note: "حصة شركة التأمين",
        });
      }
      const unpaidPatient = Math.max(0, inv.patientDue - inv.paidAmount);
      if (unpaidPatient > 0) {
        lines.push({
          id: `${inv.id}-due`,
          accountCode: "1100",
          accountName: "مديونيات المرضى (المدين)",
          debit: unpaidPatient,
          credit: 0,
          note: `متبقي على المريض: ${patient?.fullName ?? ""}`,
        });
      }
      if (inv.discount > 0) {
        lines.push({
          id: `${inv.id}-disc`,
          accountCode: "5020",
          accountName: "الخصومات والتخفيضات الممنوحة",
          debit: inv.discount,
          credit: 0,
          note: "خصم إداري / تعاقد",
        });
      }
      lines.push({
        id: `${inv.id}-rev`,
        accountCode: inv.departmentName.includes("العناية") || inv.departmentName.includes("الرعاية")
          ? "4030"
          : inv.departmentName.includes("عمليات")
          ? "4040"
          : "4010",
        accountName:
          inv.departmentName.includes("العناية") || inv.departmentName.includes("الرعاية")
            ? "إيرادات الرعاية المركزة (الدور التاسع)"
            : inv.departmentName.includes("عمليات")
            ? "إيرادات العمليات والداخلي"
            : "إيرادات العيادات الخارجية",
        debit: 0,
        credit: inv.subtotal,
        note: `${inv.departmentName} — ${patient?.fullName ?? ""}`,
      });

      return {
        id: `auto-inv-${inv.id}`,
        entryNumber: `JE-AUTO-${1001 + idx}`,
        date: inv.createdAt.slice(0, 10),
        description: `قيد تلقائي: فاتورة ${inv.invoiceNumber} — ${patient?.fullName ?? "مريض"}`,
        source: "auto_invoice",
        department: inv.departmentName,
        createdBy: inv.cashierName,
        lines,
      };
    });

    const fromExpenses: JournalEntry[] = state.pettyCashExpenses.map((exp, idx) => ({
      id: `auto-exp-${exp.id}`,
      entryNumber: `JE-EXP-${2001 + idx}`,
      date: exp.timestamp.slice(0, 10),
      description: `قيد مصروف عهدة: ${exp.title}`,
      source: "auto_expense",
      department: exp.category,
      createdBy: exp.recordedBy,
      lines: [
        {
          id: `${exp.id}-dr`,
          accountCode: "5030",
          accountName: "مصروفات تشغيلية وعهدة يومية",
          debit: exp.amount,
          credit: 0,
          note: exp.title,
        },
        {
          id: `${exp.id}-cr`,
          accountCode: "1010",
          accountName: "الخزينة الرئيسية (نقدي)",
          debit: 0,
          credit: exp.amount,
          note: "صرف نقدي من الخزينة",
        },
      ],
    }));

    return [...fromInvoices, ...fromExpenses];
  }, [state.invoices, state.pettyCashExpenses, state.patients]);

  const allEntries = useMemo(
    () => [...manualEntries, ...autoEntries],
    [manualEntries, autoEntries]
  );

  // KPIs
  const totalInflows = useMemo(
    () => state.invoices.reduce((sum, inv) => sum + inv.paidAmount, 0),
    [state.invoices]
  );
  const totalOutflows = useMemo(() => {
    const petty = state.pettyCashExpenses.reduce((sum, e) => sum + e.amount, 0);
    const po = state.purchaseOrders.reduce((sum, p) => sum + p.totalCost, 0);
    return petty + po;
  }, [state.pettyCashExpenses, state.purchaseOrders]);

  const totalDiscounts = useMemo(
    () => state.invoices.reduce((sum, inv) => sum + inv.discount, 0),
    [state.invoices]
  );

  const patientReceivables = useMemo(
    () =>
      state.invoices
        .filter((inv) => inv.status !== "paid" && inv.patientDue > inv.paidAmount)
        .map((inv) => {
          const patient = state.patients.find((p) => p.id === inv.patientId);
          return {
            id: inv.id,
            invoiceNumber: inv.invoiceNumber,
            patientName: patient?.fullName ?? "مريض",
            mrn: patient?.mrn ?? "—",
            phone: patient?.phone ?? "—",
            department: inv.departmentName,
            total: inv.patientDue,
            paid: inv.paidAmount,
            remaining: Math.max(0, inv.patientDue - inv.paidAmount),
            date: inv.createdAt,
          };
        }),
    [state.invoices, state.patients]
  );

  const totalPatientReceivables = patientReceivables.reduce((s, r) => s + r.remaining, 0);
  const totalInsuranceReceivables = state.insuranceCompanies.reduce(
    (s, c) => s + c.pendingClaimsAmount,
    0
  );

  // Draft Journal Balance
  const draftDebit = draftLines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const draftCredit = draftLines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
  const isBalanced = draftDebit > 0 && draftDebit === draftCredit;

  const updateDraftLine = (id: string, patch: Partial<JournalLine>) => {
    setDraftLines((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const next = { ...l, ...patch };
        if (patch.accountCode) {
          const found = CHART_OF_ACCOUNTS.find((a) => a.code === patch.accountCode);
          if (found) next.accountName = found.name;
        }
        return next;
      })
    );
  };

  const addDraftLine = () => {
    setDraftLines((prev) => [
      ...prev,
      {
        id: `dl-${prev.length + 1}-${Math.floor(Math.random() * 1000)}`,
        accountCode: "5030",
        accountName: "مصروفات تشغيلية وعهدة يومية",
        debit: 0,
        credit: 0,
        note: "",
      },
    ]);
  };

  const removeDraftLine = (id: string) => {
    if (draftLines.length <= 2) return;
    setDraftLines((prev) => prev.filter((l) => l.id !== id));
  };

  const autoBalanceLastLine = () => {
    if (draftLines.length < 2) return;
    const diff = draftDebit - draftCredit;
    if (diff === 0) return;
    const lastId = draftLines[draftLines.length - 1].id;
    setDraftLines((prev) =>
      prev.map((l) => {
        if (l.id !== lastId) return l;
        if (diff > 0) return { ...l, credit: (Number(l.credit) || 0) + diff };
        return { ...l, debit: (Number(l.debit) || 0) + Math.abs(diff) };
      })
    );
  };

  const handlePostEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryDesc.trim()) {
      notify("warning", "يرجى إدخال بيان / وصف القيد اليومي أولاً");
      return;
    }
    if (!isBalanced) {
      notify("warning", "القيد غير متزن — يجب أن يتساوى إجمالي المدين مع إجمالي الدائن");
      return;
    }

    const nextEntry: JournalEntry = {
      id: `je-man-${manualEntries.length + 1}-${Date.now()}`,
      entryNumber: `JE-2026-${3001 + manualEntries.length}`,
      date: todayStr,
      description: entryDesc.trim(),
      source: "manual",
      department: entryDept,
      createdBy: state.currentUser.name,
      lines: draftLines.map((l) => ({ ...l })),
    };

    const updated = [nextEntry, ...manualEntries];
    setManualEntries(updated);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage error
    }
    notify("success", `تم ترحيل القيد اليومي ${nextEntry.entryNumber} بنجاح`);
    setEntryDesc("");
    setDraftLines([
      {
        id: "dl-reset-1",
        accountCode: "1010",
        accountName: "الخزينة الرئيسية (نقدي)",
        debit: 0,
        credit: 0,
        note: "",
      },
      {
        id: "dl-reset-2",
        accountCode: "4010",
        accountName: "إيرادات العيادات الخارجية",
        debit: 0,
        credit: 0,
        note: "",
      },
    ]);
  };

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allEntries;
    return allEntries.filter(
      (je) =>
        je.entryNumber.toLowerCase().includes(q) ||
        je.description.toLowerCase().includes(q) ||
        je.department.toLowerCase().includes(q) ||
        je.lines.some((l) => l.accountName.toLowerCase().includes(q) || l.accountCode.includes(q))
    );
  }, [allEntries, search]);

  const cashflowRows = useMemo(() => {
    const rows: Array<{
      id: string;
      date: string;
      kind: "in" | "out" | "discount";
      ref: string;
      party: string;
      department: string;
      amount: number;
    }> = [];

    for (const inv of state.invoices) {
      const p = state.patients.find((x) => x.id === inv.patientId);
      if (inv.paidAmount > 0) {
        rows.push({
          id: `cf-in-${inv.id}`,
          date: inv.createdAt,
          kind: "in",
          ref: inv.invoiceNumber,
          party: p?.fullName ?? "مريض",
          department: inv.departmentName,
          amount: inv.paidAmount,
        });
      }
      if (inv.discount > 0) {
        rows.push({
          id: `cf-disc-${inv.id}`,
          date: inv.createdAt,
          kind: "discount",
          ref: inv.invoiceNumber,
          party: p?.fullName ?? "مريض",
          department: inv.departmentName,
          amount: inv.discount,
        });
      }
    }

    for (const exp of state.pettyCashExpenses) {
      rows.push({
        id: `cf-out-${exp.id}`,
        date: exp.timestamp,
        kind: "out",
        ref: exp.id.toUpperCase(),
        party: exp.title,
        department: exp.category,
        amount: exp.amount,
      });
    }

    for (const po of state.purchaseOrders) {
      rows.push({
        id: `cf-po-${po.id}`,
        date: po.createdAt,
        kind: "out",
        ref: po.poNumber,
        party: `${po.supplier} — ${po.supplyName}`,
        department: "المشتريات والمخازن",
        amount: po.totalCost,
      });
    }

    return rows.filter((r) => (cashFilter === "all" ? true : r.kind === cashFilter));
  }, [state.invoices, state.patients, state.pettyCashExpenses, state.purchaseOrders, cashFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="الحسابات العامة والقيود اليومية والمديونيات"
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300">
              <Keyboard className="w-3.5 h-3.5" />
              إدخال سريع بالكيبورد (Tab / Enter)
            </span>
            <button type="button" onClick={() => window.print()} className={btnSecondary}>
              <Printer className="w-4 h-4 text-teal-600" />
              طباعة كشف الحساب (A4)
            </button>
          </div>
        }
      />

      {/* Financial KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي الوارد / الداخل"
          value={`${totalInflows.toLocaleString("en-US")} ${state.settings.currency}`}
          subtitle="تحصيلات الفواتير النقدية والبنكية"
          icon={ArrowDownLeft}
          tone="emerald"
        />
        <StatCard
          title="إجمالي الخارج / المصروفات"
          value={`${totalOutflows.toLocaleString("en-US")} ${state.settings.currency}`}
          subtitle="عهدة يومية + أوامر شراء مخازن"
          icon={ArrowUpRight}
          tone="rose"
        />
        <StatCard
          title="إجمالي الخصومات الممنوحة"
          value={`${totalDiscounts.toLocaleString("en-US")} ${state.settings.currency}`}
          subtitle="خصومات مرضى وتعاقدات"
          icon={Scale}
          tone="amber"
        />
        <StatCard
          title="إجمالي المديونيات (المدين)"
          value={`${(totalPatientReceivables + totalInsuranceReceivables).toLocaleString("en-US")} ${state.settings.currency}`}
          subtitle={`مرضى: ${totalPatientReceivables.toLocaleString("en-US")} • تأمين: ${totalInsuranceReceivables.toLocaleString("en-US")}`}
          icon={Wallet}
          tone="sky"
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 no-print">
        {[
          { id: "journal", label: `دفتر القيود اليومية (${allEntries.length})` },
          { id: "cashflow", label: `حركة الداخل والخارج والخصومات (${cashflowRows.length})` },
          {
            id: "receivables",
            label: `المديونيات والمدين (${patientReceivables.length + state.insuranceCompanies.length})`,
          },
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

      {/* TAB 1: JOURNAL ENTRIES */}
      {tab === "journal" && (
        <div className="space-y-5">
          {/* Keyboard-First Fixed-Layout Double-Entry Form */}
          <Card
            title="إضافة قيد يومي جديد (مدين / دائن — جداول ثابتة بدون تقليص)"
            className="no-print"
          >
            <form onSubmit={handlePostEntry} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className={labelCls}>بيان القيد اليومي *</label>
                  <input
                    required
                    value={entryDesc}
                    onChange={(e) => setEntryDesc(e.target.value)}
                    placeholder="مثال: سداد مستحقات مورد مستلزمات مخزن الرعاية (الدور التاسع)..."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>مركز التكلفة / القسم</label>
                  <select
                    value={entryDept}
                    onChange={(e) => setEntryDept(e.target.value)}
                    className={inputCls}
                  >
                    <option value="الحسابات العامة">الحسابات العامة</option>
                    <option value="الرعاية المركزة (الدور التاسع)">الرعاية المركزة (الدور التاسع)</option>
                    <option value="وحدة القسطرة القلبية">وحدة القسطرة القلبية</option>
                    <option value="وحدة المناظير">وحدة المناظير</option>
                    <option value="غرف العمليات">غرف العمليات</option>
                    <option value="العيادات الخارجية والاستقبال">العيادات الخارجية والاستقبال</option>
                    <option value="المعمل المركزي">المعمل المركزي</option>
                    <option value="المخازن والمشتريات">المخازن والمشتريات</option>
                  </select>
                </div>
              </div>

              {/* Fixed-width spacious grid table so cells never shrink */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full min-w-[720px] text-right text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-extrabold">
                    <tr>
                      <th className="py-2.5 px-3 w-[34%]">اسم الحساب (دليل الحسابات)</th>
                      <th className="py-2.5 px-3 w-[18%] text-center">مدين (Debit)</th>
                      <th className="py-2.5 px-3 w-[18%] text-center">دائن (Credit)</th>
                      <th className="py-2.5 px-3 w-[24%]">ملاحظة السطر</th>
                      <th className="py-2.5 px-2 w-[6%]"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {draftLines.map((line) => (
                      <tr key={line.id}>
                        <td className="p-2">
                          <select
                            value={line.accountCode}
                            onChange={(e) =>
                              updateDraftLine(line.id, { accountCode: e.target.value })
                            }
                            className={`${inputCls} text-xs py-2`}
                          >
                            {CHART_OF_ACCOUNTS.map((acc) => (
                              <option key={acc.code} value={acc.code}>
                                {acc.code} — {acc.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={line.debit || ""}
                            onChange={(e) =>
                              updateDraftLine(line.id, {
                                debit: Number(e.target.value) || 0,
                                credit: Number(e.target.value) > 0 ? 0 : line.credit,
                              })
                            }
                            placeholder="0"
                            dir="ltr"
                            className={`${inputCls} font-mono font-bold text-center py-2`}
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={line.credit || ""}
                            onChange={(e) =>
                              updateDraftLine(line.id, {
                                credit: Number(e.target.value) || 0,
                                debit: Number(e.target.value) > 0 ? 0 : line.debit,
                              })
                            }
                            placeholder="0"
                            dir="ltr"
                            className={`${inputCls} font-mono font-bold text-center py-2`}
                          />
                        </td>
                        <td className="p-2">
                          <input
                            value={line.note}
                            onChange={(e) => updateDraftLine(line.id, { note: e.target.value })}
                            placeholder="بيان مختصر..."
                            className={`${inputCls} text-xs py-2`}
                          />
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeDraftLine(line.id)}
                            disabled={draftLines.length <= 2}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 dark:bg-slate-800/60 border-t-2 border-slate-200 dark:border-slate-700 font-black text-xs">
                    <tr>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={addDraftLine}
                          className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          إضافة سطر جديد
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-emerald-700 dark:text-emerald-400">
                        {draftDebit.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-sky-700 dark:text-sky-400">
                        {draftCredit.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                      <td colSpan={2} className="py-2.5 px-3">
                        {isBalanced ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            القيد متزن تماماً ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={autoBalanceLastLine}
                            className="text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                          >
                            فرق {Math.abs(draftDebit - draftCredit).toLocaleString("en-US")} — اضغط
                            للموازنة التلقائية
                          </button>
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!isBalanced}
                  className={`${btnPrimary} disabled:opacity-50`}
                >
                  <BookOpen className="w-4 h-4" />
                  ترحيل القيد اليومي الآن (Enter)
                </button>
              </div>
            </form>
          </Card>

          {/* Posted Journal Entries Ledger */}
          <Card
            title="سجل القيود اليومية المرحّلة (التلقائية واليدوية)"
            noPadding
            action={
              <div className="relative w-64 no-print">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="بحث برقم القيد أو الحساب..."
                  className={`${inputCls} pr-9 py-1.5 text-xs`}
                />
              </div>
            }
          >
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredEntries.map((je) => {
                const sumDr = je.lines.reduce((s, l) => s + l.debit, 0);
                return (
                  <div key={je.id} className="p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black text-teal-700 dark:text-teal-400">
                          {je.entryNumber}
                        </span>
                        <Badge
                          variant={
                            je.source === "manual"
                              ? "sky"
                              : je.source === "auto_invoice"
                              ? "emerald"
                              : "amber"
                          }
                        >
                          {je.source === "manual"
                            ? "قيد يدوي"
                            : je.source === "auto_invoice"
                            ? "قيد فاتورة تلقائي"
                            : "قيد مصروف تلقائي"}
                        </Badge>
                        <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                          {je.description}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500">
                        <span>{je.department}</span>
                        <span className="font-mono">{je.date}</span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {sumDr.toLocaleString("en-US")} {state.settings.currency}
                        </span>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-100 dark:border-slate-800">
                      <table className="w-full text-right text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500">
                          <tr>
                            <th className="py-1.5 px-3 w-20">الكود</th>
                            <th className="py-1.5 px-3">الحساب</th>
                            <th className="py-1.5 px-3 text-center w-28">مدين</th>
                            <th className="py-1.5 px-3 text-center w-28">دائن</th>
                            <th className="py-1.5 px-3">البيان</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {je.lines.map((l) => (
                            <tr key={l.id}>
                              <td className="py-1.5 px-3 font-mono text-slate-500">{l.accountCode}</td>
                              <td className="py-1.5 px-3 font-bold text-slate-800 dark:text-slate-200">
                                {l.accountName}
                              </td>
                              <td className="py-1.5 px-3 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                {l.debit > 0 ? l.debit.toLocaleString("en-US") : "—"}
                              </td>
                              <td className="py-1.5 px-3 text-center font-mono font-bold text-sky-700 dark:text-sky-400">
                                {l.credit > 0 ? l.credit.toLocaleString("en-US") : "—"}
                              </td>
                              <td className="py-1.5 px-3 text-slate-500">{l.note || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: CASH IN / OUT & DISCOUNTS */}
      {tab === "cashflow" && (
        <Card
          title="حركة الداخل والخارج والوارد والخصومات"
          noPadding
          action={
            <div className="flex flex-wrap gap-1.5 no-print">
              {[
                { id: "all", label: "الكل" },
                { id: "in", label: "الوارد / الداخل" },
                { id: "out", label: "الخارج / المصروفات" },
                { id: "discount", label: "الخصومات" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCashFilter(f.id as typeof cashFilter)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    cashFilter === f.id
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                <tr>
                  <th className="px-4 py-3">التاريخ</th>
                  <th className="px-4 py-3">النوع</th>
                  <th className="px-4 py-3">المرجع</th>
                  <th className="px-4 py-3">الجهة / البيان</th>
                  <th className="px-4 py-3">القسم</th>
                  <th className="px-4 py-3 text-left">المبلغ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {cashflowRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-slate-500">{row.date}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          row.kind === "in" ? "emerald" : row.kind === "out" ? "rose" : "amber"
                        }
                      >
                        {row.kind === "in"
                          ? "وارد / داخل"
                          : row.kind === "out"
                          ? "خارج / منصرف"
                          : "خصم"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-teal-700 dark:text-teal-400">
                      {row.ref}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">
                      {row.party}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {row.department}
                    </td>
                    <td
                      className={`px-4 py-3 text-left font-mono font-black ${
                        row.kind === "in"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : row.kind === "out"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {row.kind === "out" ? "-" : "+"}
                      {row.amount.toLocaleString("en-US")} {state.settings.currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: RECEIVABLES (PATIENTS & INSURANCE) */}
      {tab === "receivables" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card title="مديونيات المرضى (أرصدة مدينة غير مسددة)" noPadding>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">المريض</th>
                    <th className="px-4 py-2.5">الفاتورة</th>
                    <th className="px-4 py-2.5 text-center">المتبقي (مدين)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {patientReceivables.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3">
                        <p className="font-extrabold text-slate-900 dark:text-slate-100">
                          {r.patientName}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {r.mrn} • {r.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-teal-700 dark:text-teal-400">
                          {r.invoiceNumber}
                        </p>
                        <p className="text-[11px] text-slate-500">{r.department}</p>
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-black text-rose-600 dark:text-rose-400">
                        {r.remaining.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="مديونيات شركات التأمين والتعاقدات" noPadding>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">شركة التأمين / التعاقد</th>
                    <th className="px-4 py-2.5 text-center">التغطية</th>
                    <th className="px-4 py-2.5 text-center">المستحق (مدين)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.insuranceCompanies.map((ins) => (
                    <tr key={ins.id}>
                      <td className="px-4 py-3">
                        <p className="font-extrabold text-slate-900 dark:text-slate-100">
                          {ins.name}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {ins.code} • {ins.activePatientsCount} منتفع
                        </p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant="teal">{ins.defaultCoveragePercent}%</Badge>
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-black text-sky-700 dark:text-sky-400">
                        {ins.pendingClaimsAmount.toLocaleString("en-US")} {state.settings.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
