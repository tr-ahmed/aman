"use client";

import React, { startTransition, useEffect, useState } from "react";
import {
  Banknote,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSignature,
  Laptop,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { OfficialHospitalForm } from "@/components/print/OfficialHospitalForm";
import {
  Badge,
  Card,
  PageHeader,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

type FormKind =
  | "cash_disbursement"
  | "cash_receipt"
  | "store_release"
  | "exit_permit"
  | "asset_handover"
  | "admin_memo";

interface VoucherLineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  notes: string;
}

interface SavedVoucherRecord {
  id: string;
  voucherNo: string;
  kind: FormKind;
  title: string;
  date: string;
  partyName: string;
  departmentName: string;
  amount?: number;
  summary: string;
  createdBy: string;
}

const VOUCHER_TYPES: {
  id: FormKind;
  title: string;
  enTitle: string;
  prefix: string;
  icon: React.ComponentType<{ className?: string }>;
  signatures: [string, string, string];
}[] = [
  {
    id: "cash_disbursement",
    title: "إذن صرف نقدية / عهدة",
    enTitle: "Cash Disbursement Voucher",
    prefix: "CDV",
    icon: Banknote,
    signatures: ["أمين الخزينة", "المستلم (الاسم والتوقيع)", "اعتماد المدير المالي والإداري"],
  },
  {
    id: "cash_receipt",
    title: "إذن استلام وتوريد نقدية",
    enTitle: "Cash Receipt Voucher",
    prefix: "CRV",
    icon: ClipboardCheck,
    signatures: ["أمين الخزينة المستلم", "المورّد / الدافع", "مراجعة الحسابات"],
  },
  {
    id: "store_release",
    title: "إذن صرف مخزني (عيني)",
    enTitle: "Warehouse Release Permit",
    prefix: "WRP",
    icon: Boxes,
    signatures: ["أمين المخزن", "المستلم عن القسم", "اعتماد مدير الإدارة"],
  },
  {
    id: "exit_permit",
    title: "تصريح خروج / مأمورية موظف",
    enTitle: "Staff Exit / Mission Permit",
    prefix: "EXP",
    icon: Clock,
    signatures: ["الموظف", "المدير المباشر", "الموارد البشرية / الأمن"],
  },
  {
    id: "asset_handover",
    title: "محضر تسليم عهدة / جهاز",
    enTitle: "Asset & Equipment Handover",
    prefix: "AHF",
    icon: Laptop,
    signatures: ["مسؤول الأصول / IT", "الموظف المستلم للعهدة", "اعتماد المدير الإداري"],
  },
  {
    id: "admin_memo",
    title: "مذكرة عرض / قرار إداري",
    enTitle: "Internal Administrative Memo",
    prefix: "MEM",
    icon: FileSignature,
    signatures: ["مقدم المذكرة", "مدير القسم المختص", "اعتماد المدير العام"],
  },
];

const ARCHIVE_KEY = "aman_his_admin_vouchers_v1";

export default function AdminFormsPage() {
  const { state, notify } = useHis();

  const [kind, setKind] = useState<FormKind>("cash_disbursement");
  const [todayDate, setTodayDate] = useState("2026-12-23");
  const [archive, setArchive] = useState<SavedVoucherRecord[]>([]);

  // Common & Kind-specific fields
  const [voucherSeq, setVoucherSeq] = useState(101);
  const [partyName, setPartyName] = useState(state.staff[0]?.name ?? "");
  const [departmentName, setDepartmentName] = useState(
    state.departments[0]?.nameAr ?? "إدارة المستشفى"
  );
  const [amount, setAmount] = useState<number>(1500);
  const [paymentMethod, setPaymentMethod] = useState("نقدي من الخزينة");
  const [reason, setReason] = useState("صرف عهدة تشغيلية / مصروفات إدارية عاجلة");
  const [exitTime, setExitTime] = useState("13:00");
  const [returnTime, setReturnTime] = useState("15:00");
  const [exitType, setExitType] = useState("مأمورية عمل رسمية");
  const [assetSerial, setAssetSerial] = useState("SN-2026-8841");
  const [assetCondition, setAssetCondition] = useState("جديد / يعمل بحالة ممتازة");
  const [memoSubject, setMemoSubject] = useState("تنظيم مواعيد النوبتجيات والالتزام بضوابط التشغيل");
  const [memoBody, setMemoBody] = useState(
    "نحيط سيادتكم علماً بضرورة الالتزام التام بمواعيد تسليم وتسلم الورديات وتحديث سجلات المرضى والأذون المخزنية أولاً بأول حفاظاً على جودة الخدمة الطبية المقدمة."
  );

  const [items, setItems] = useState<VoucherLineItem[]>([
    { id: "1", description: "مستلزمات تشغيل ومطبوعات مكتبية", quantity: 5, unit: "علبة", notes: "صرف شهري" },
  ]);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = window.localStorage.getItem(ARCHIVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedVoucherRecord[];
        if (Array.isArray(parsed)) {
          startTransition(() => {
            setArchive(parsed);
            setVoucherSeq(101 + parsed.length);
          });
        }
      }
    } catch {
      // ignore
    }
    startTransition(() => {
      setTodayDate(today);
    });
  }, []);

  const activeMeta = VOUCHER_TYPES.find((v) => v.id === kind) ?? VOUCHER_TYPES[0];
  const voucherNo = `${activeMeta.prefix}-2026-${voucherSeq}`;

  const addLineItem = () => {
    setItems((prev) => [
      ...prev,
      { id: String(Date.now()), description: "", quantity: 1, unit: "قطعة", notes: "" },
    ]);
  };

  const updateLineItem = (id: string, patch: Partial<VoucherLineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeLineItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  const saveAndPrint = (shouldPrint: boolean) => {
    const record: SavedVoucherRecord = {
      id: `vch-${Date.now()}`,
      voucherNo,
      kind,
      title: activeMeta.title,
      date: todayDate,
      partyName: partyName.trim() || "—",
      departmentName,
      amount: kind === "cash_disbursement" || kind === "cash_receipt" ? Number(amount) || 0 : undefined,
      summary:
        kind === "admin_memo"
          ? memoSubject
          : kind === "exit_permit"
          ? `${exitType} (${exitTime} - ${returnTime})`
          : reason,
      createdBy: state.currentUser.name,
    };
    const next = [record, ...archive].slice(0, 50);
    setArchive(next);
    setVoucherSeq((s) => s + 1);
    try {
      window.localStorage.setItem(ARCHIVE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    notify("success", `تم إصدار وتوثيق ${activeMeta.title} (${voucherNo})`);
    if (shouldPrint) {
      setTimeout(() => window.print(), 100);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="أذون الصرف والنماذج الإدارية الرسمية (Admin Forms & Vouchers)"
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <button type="button" onClick={() => saveAndPrint(false)} className={btnSecondary}>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              حفظ بالأرشيف فقط
            </button>
            <button type="button" onClick={() => saveAndPrint(true)} className={btnPrimary}>
              <Printer className="w-4 h-4" />
              اعتماد وطباعة النموذج (A4)
            </button>
          </div>
        }
      />

      {/* 6 Voucher Type Selector Cards */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {VOUCHER_TYPES.map((vt) => {
          const Icon = vt.icon;
          const active = kind === vt.id;
          return (
            <button
              key={vt.id}
              type="button"
              onClick={() => setKind(vt.id)}
              className={`p-3 rounded-2xl border text-right transition cursor-pointer flex flex-col gap-1.5 ${
                active
                  ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-teal-400"
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? "text-white" : "text-teal-600 dark:text-teal-400"}`} />
              <span className="text-xs font-extrabold leading-snug">{vt.title}</span>
            </button>
          );
        })}
      </div>

      {/* Editor + Live A4 Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Form Inputs (Hidden on Print) */}
        <Card
          title={`بيانات ${activeMeta.title}`}
          subtitle={`الرقم المرجعي التلقائي: ${voucherNo}`}
          className="xl:col-span-5 no-print"
        >
          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>التاريخ</label>
                <input
                  type="date"
                  value={todayDate}
                  onChange={(e) => setTodayDate(e.target.value)}
                  className={inputCls}
                  dir="ltr"
                />
              </div>
              <div>
                <label className={labelCls}>القسم / الإدارة</label>
                <select
                  value={departmentName}
                  onChange={(e) => setDepartmentName(e.target.value)}
                  className={inputCls}
                >
                  <option value="الإدارة العامة للمستشفى">الإدارة العامة للمستشفى</option>
                  {state.departments.map((d) => (
                    <option key={d.id} value={d.nameAr}>
                      {d.nameAr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={labelCls}>
                {kind === "cash_disbursement"
                  ? "اسم المستفيد / المستلم *"
                  : kind === "cash_receipt"
                  ? "اسم المورّد / الدافع *"
                  : kind === "admin_memo"
                  ? "موجّه إلى (السيد / الإدارة) *"
                  : "اسم الموظف / المستلم *"}
              </label>
              <input
                list="his-staff-names"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="اختر من طاقم المستشفى أو اكتب اسماً..."
                className={inputCls}
              />
              <datalist id="his-staff-names">
                {state.staff.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </div>

            {(kind === "cash_disbursement" || kind === "cash_receipt") && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>المبلغ ({state.settings.currency}) *</label>
                  <input
                    type="number"
                    min={0}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className={`${inputCls} font-mono font-bold`}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className={labelCls}>طريقة الصرف / التوريد</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className={inputCls}
                  >
                    <option value="نقدي من الخزينة">نقدي من الخزينة</option>
                    <option value="شيك بنكي">شيك بنكي</option>
                    <option value="تحويل بنكي / InstaPay">تحويل بنكي / InstaPay</option>
                    <option value="تسوية عهدة">تسوية عهدة</option>
                  </select>
                </div>
              </div>
            )}

            {kind === "exit_permit" && (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className={labelCls}>نوع التصريح</label>
                  <select
                    value={exitType}
                    onChange={(e) => setExitType(e.target.value)}
                    className={inputCls}
                  >
                    <option value="مأمورية عمل رسمية">مأمورية عمل</option>
                    <option value="إذن انصراف مبكر">انصراف مبكر</option>
                    <option value="إذن خروج وعودة">خروج وعودة</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>وقت الخروج</label>
                  <input type="time" value={exitTime} onChange={(e) => setExitTime(e.target.value)} className={inputCls} dir="ltr" />
                </div>
                <div>
                  <label className={labelCls}>وقت العودة</label>
                  <input type="time" value={returnTime} onChange={(e) => setReturnTime(e.target.value)} className={inputCls} dir="ltr" />
                </div>
              </div>
            )}

            {kind === "asset_handover" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>الرقم التسلسلي / كود الأصل</label>
                  <input value={assetSerial} onChange={(e) => setAssetSerial(e.target.value)} className={inputCls} dir="ltr" />
                </div>
                <div>
                  <label className={labelCls}>حالة العهدة عند التسليم</label>
                  <input value={assetCondition} onChange={(e) => setAssetCondition(e.target.value)} className={inputCls} />
                </div>
              </div>
            )}

            {(kind === "store_release" || kind === "asset_handover") && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className={labelCls}>بيان الأصناف / العهدة</label>
                  <button
                    type="button"
                    onClick={addLineItem}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    إضافة بند
                  </button>
                </div>
                <div className="space-y-2">
                  {items.map((it) => (
                    <div key={it.id} className="grid grid-cols-12 gap-1.5 items-center">
                      <input
                        value={it.description}
                        onChange={(e) => updateLineItem(it.id, { description: e.target.value })}
                        placeholder="وصف الصنف / الجهاز"
                        className={`${inputCls} col-span-6 text-xs`}
                      />
                      <input
                        type="number"
                        min={1}
                        value={it.quantity}
                        onChange={(e) => updateLineItem(it.id, { quantity: Number(e.target.value) })}
                        className={`${inputCls} col-span-2 text-xs font-mono text-center`}
                        dir="ltr"
                      />
                      <input
                        value={it.unit}
                        onChange={(e) => updateLineItem(it.id, { unit: e.target.value })}
                        placeholder="الوحدة"
                        className={`${inputCls} col-span-3 text-xs`}
                      />
                      <button
                        type="button"
                        onClick={() => removeLineItem(it.id)}
                        className="col-span-1 p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {kind === "admin_memo" ? (
              <>
                <div>
                  <label className={labelCls}>موضوع المذكرة / القرار *</label>
                  <input value={memoSubject} onChange={(e) => setMemoSubject(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>نص المذكرة / القرار الإداري *</label>
                  <textarea rows={4} value={memoBody} onChange={(e) => setMemoBody(e.target.value)} className={inputCls} />
                </div>
              </>
            ) : (
              <div>
                <label className={labelCls}>البيان / السبب والملاحظات</label>
                <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />
              </div>
            )}
          </div>
        </Card>

        {/* Right: Official A4 Printable Document Preview */}
        <div className="xl:col-span-7">
          <OfficialHospitalForm
            settings={state.settings}
            titleAr={activeMeta.title}
            titleEn={activeMeta.enTitle.toUpperCase()}
            formCode={`F-AMN-${activeMeta.prefix}`}
            patientName={partyName || "—"}
            patientMrn={voucherNo}
            originalCopyLabel="الأصل : الإدارة المالية / الشؤون الإدارية"
            patientCopyLabel="الصورة : ملف القسم / المستلم"
            signatures={[
              {
                titleEn: activeMeta.signatures[0] ?? "Prepared By",
                name: state.currentUser.name,
                showTime: true,
              },
              {
                titleEn: activeMeta.signatures[1] ?? "Reviewed By",
                showSignatureLine: true,
              },
              {
                titleEn: activeMeta.signatures[2] ?? "Approved By",
                showTime: true,
              },
            ]}
          >
            {/* Structured Dotted-Line Document Metadata Box */}
            <div className="border-[1.5px] border-slate-900 p-3 space-y-2.5 text-[11px]">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold whitespace-nowrap">رقم المستند (Voucher No.):</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center">
                    {voucherNo}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold whitespace-nowrap">التاريخ (Date):</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center">
                    {todayDate}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold whitespace-nowrap">
                    {kind === "cash_disbursement"
                      ? "يُصرف للسيد / الجهة:"
                      : kind === "cash_receipt"
                      ? "استلمنا من السيد / الجهة:"
                      : kind === "admin_memo"
                      ? "السيد / الإدارة:"
                      : "اسم الموظف / المستلم:"}
                  </span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-extrabold">
                    {partyName || "—"}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold whitespace-nowrap">القسم / مركز التكلفة:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-bold">
                    {departmentName}
                  </span>
                </div>

                {(kind === "cash_disbursement" || kind === "cash_receipt") && (
                  <>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">المبلغ بالأرقام:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-black text-sm text-center">
                        {(Number(amount) || 0).toLocaleString("en-US")} {state.settings.currency}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">طريقة الدفع / التوريد:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-bold">
                        {paymentMethod}
                      </span>
                    </div>
                  </>
                )}

                {kind === "exit_permit" && (
                  <>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">نوع التصريح:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-bold">
                        {exitType}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">التوقيت المصرح به:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center" dir="ltr">
                        {exitTime} → {returnTime}
                      </span>
                    </div>
                  </>
                )}

                {kind === "asset_handover" && (
                  <>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">الرقم التسلسلي / كود الأصل:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center" dir="ltr">
                        {assetSerial}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">الحالة عند التسليم:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-bold">
                        {assetCondition}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Line Items Table for Store Release / Asset Handover */}
            {(kind === "store_release" || kind === "asset_handover") && (
              <table className="w-full text-right border-collapse border-[1.5px] border-slate-900 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b-[1.5px] border-slate-900">
                    <th className="py-1.5 px-2.5 border-l border-slate-900 w-10 text-center">#</th>
                    <th className="py-1.5 px-2.5 border-l border-slate-900">وصف الصنف / العهدة (Description)</th>
                    <th className="py-1.5 px-2.5 border-l border-slate-900 text-center w-20">الكمية (Qty)</th>
                    <th className="py-1.5 px-2.5 text-center w-24">الوحدة (Unit)</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, idx) => (
                    <tr key={it.id} className="border-b border-slate-400">
                      <td className="py-1.5 px-2.5 border-l border-slate-900 font-mono text-center">{idx + 1}</td>
                      <td className="py-1.5 px-2.5 border-l border-slate-900 font-bold">{it.description || "—"}</td>
                      <td className="py-1.5 px-2.5 border-l border-slate-900 text-center font-mono font-bold">{it.quantity}</td>
                      <td className="py-1.5 px-2.5 text-center">{it.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Reason or Memo Body */}
            <div className="border-[1.5px] border-slate-900 p-3.5 space-y-2 text-[11px]">
              {kind === "admin_memo" ? (
                <>
                  <p className="font-black text-xs border-b border-slate-900 pb-1">
                    الموضوع (Subject): {memoSubject}
                  </p>
                  <p className="leading-7 whitespace-pre-line font-medium">{memoBody}</p>
                </>
              ) : (
                <>
                  <p className="font-black text-xs border-b border-slate-900 pb-1">
                    وذلك عن / البيان والتفاصيل (Description &amp; Justification):
                  </p>
                  <p className="text-xs font-bold leading-relaxed pt-1">{reason || "—"}</p>
                  {kind === "asset_handover" && (
                    <p className="text-[10.5px] pt-2 border-t border-dotted border-slate-700 font-semibold">
                      إقرار استلام عهدة: أقر أنا الموقع أدناه باستلام العهدة الموضحة بعاليه بحالة سليمة وأتعهد بالمحافظة عليها واستخدامها لأغراض العمل فقط وردها عند الطلب.
                    </p>
                  )}
                </>
              )}
            </div>
          </OfficialHospitalForm>
        </div>
      </div>

      {/* Issued Vouchers Archive */}
      {archive.length > 0 && (
        <Card
          title={`سجل الأذون والنماذج الإدارية الصادرة (${archive.length})`}
          noPadding
          className="no-print"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">الرقم المرجعي</th>
                  <th className="px-4 py-2.5">التاريخ</th>
                  <th className="px-4 py-2.5">نوع النموذج</th>
                  <th className="px-4 py-2.5">الجهة / الموظف</th>
                  <th className="px-4 py-2.5">القسم</th>
                  <th className="px-4 py-2.5">المبلغ / البيان</th>
                  <th className="px-4 py-2.5">محرر بواسطة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {archive.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono font-bold text-teal-700 dark:text-teal-400">
                      {rec.voucherNo}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500" dir="ltr">{rec.date}</td>
                    <td className="px-4 py-2.5"><Badge variant="indigo">{rec.title}</Badge></td>
                    <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100">{rec.partyName}</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{rec.departmentName}</td>
                    <td className="px-4 py-2.5">
                      {rec.amount !== undefined ? (
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {rec.amount.toLocaleString("en-US")} {state.settings.currency}
                        </span>
                      ) : (
                        <span className="text-slate-600 dark:text-slate-300">{rec.summary}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">{rec.createdBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
