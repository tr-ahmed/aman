"use client";

import React, { startTransition, useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  ArrowLeftRight,
  Banknote,
  Boxes,
  CalendarOff,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSignature,
  Laptop,
  PackageCheck,
  PackageMinus,
  Percent,
  Plus,
  Printer,
  ReceiptText,
  RectangleHorizontal,
  RectangleVertical,
  Search,
  ShieldAlert,
  ShoppingCart,
  Trash2,
  Truck,
  UserMinus,
  Wrench,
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

type FormCategory = "all" | "finance" | "warehouse" | "hr" | "assets" | "medical_admin";

type FormKind =
  // Finance (4)
  | "cash_disbursement"
  | "cash_receipt"
  | "petty_cash_settlement"
  | "discount_approval"
  // Warehouse & Procurement (4)
  | "store_release"
  | "store_addition"
  | "store_return"
  | "purchase_request"
  // HR & Admin (4)
  | "exit_permit"
  | "leave_request"
  | "shift_swap"
  | "admin_memo"
  // Assets, Maintenance & Security (3)
  | "asset_handover"
  | "maintenance_order"
  | "gate_pass"
  // Medical-Admin & Patient Affairs (3)
  | "patient_transfer"
  | "lama_form"
  | "incident_report";

type PrintOrientation = "portrait" | "landscape";

interface VoucherLineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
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
  orientation: PrintOrientation;
  summary: string;
  createdBy: string;
}

interface VoucherTypeMeta {
  id: FormKind;
  category: Exclude<FormCategory, "all">;
  title: string;
  enTitle: string;
  prefix: string;
  defaultOrientation: PrintOrientation;
  hasItemsTable?: boolean;
  hasItemPrices?: boolean;
  isPatientForm?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  signatures: [string, string, string];
  originalCopyLabel: string;
  patientCopyLabel: string;
}

const CATEGORIES: { id: FormCategory; label: string }[] = [
  { id: "all", label: "الكل (18 نموذج)" },
  { id: "finance", label: "المالية والخزينة (4)" },
  { id: "warehouse", label: "المخازن والمشتريات (4)" },
  { id: "hr", label: "الموارد البشرية والإدارة (4)" },
  { id: "assets", label: "الأصول والصيانة والأمن (3)" },
  { id: "medical_admin", label: "الشؤون الطبية والمرضى (3)" },
];

const VOUCHER_TYPES: VoucherTypeMeta[] = [
  // 1. Finance
  {
    id: "cash_disbursement",
    category: "finance",
    title: "إذن صرف نقدية / عهدة",
    enTitle: "Cash Disbursement Voucher",
    prefix: "CDV",
    defaultOrientation: "portrait",
    icon: Banknote,
    signatures: ["أمين الخزينة", "المستلم (الاسم والتوقيع)", "اعتماد المدير المالي والإداري"],
    originalCopyLabel: "الأصل : الإدارة المالية والخزينة",
    patientCopyLabel: "الصورة : ملف المستفيد / المراجعة",
  },
  {
    id: "cash_receipt",
    category: "finance",
    title: "إذن استلام وتوريد نقدية",
    enTitle: "Cash Receipt Voucher",
    prefix: "CRV",
    defaultOrientation: "portrait",
    icon: ClipboardCheck,
    signatures: ["أمين الخزينة المستلم", "المورّد / الدافع", "مراجعة الحسابات"],
    originalCopyLabel: "الأصل : الإدارة المالية والخزينة",
    patientCopyLabel: "الصورة : تُسلّم للمورّد / الدافع",
  },
  {
    id: "petty_cash_settlement",
    category: "finance",
    title: "كشف تسوية عهدة مالية",
    enTitle: "Petty Cash Settlement Sheet",
    prefix: "PCS",
    defaultOrientation: "landscape",
    hasItemsTable: true,
    hasItemPrices: true,
    icon: ReceiptText,
    signatures: ["صاحب العهدة", "المحاسب المراجع", "اعتماد المدير المالي"],
    originalCopyLabel: "الأصل : الإدارة المالية والحسابات",
    patientCopyLabel: "الصورة : ملف العهدة لدى الموظف",
  },
  {
    id: "discount_approval",
    category: "finance",
    title: "طلب اعتماد خصم / إعفاء طبي",
    enTitle: "Medical Discount / Exemption Approval",
    prefix: "DSC",
    defaultOrientation: "portrait",
    isPatientForm: true,
    icon: Percent,
    signatures: ["مقدّم الطلب / الاستقبال", "المراجع المالي", "اعتماد مدير المستشفى"],
    originalCopyLabel: "الأصل : الخزينة والحسابات",
    patientCopyLabel: "الصورة : بملف المريض",
  },

  // 2. Warehouse & Procurement
  {
    id: "store_release",
    category: "warehouse",
    title: "إذن صرف مخزني عيني",
    enTitle: "Warehouse Release Permit",
    prefix: "WRP",
    defaultOrientation: "portrait",
    hasItemsTable: true,
    icon: Boxes,
    signatures: ["أمين المخزن", "المستلم عن القسم", "اعتماد مدير الإدارة"],
    originalCopyLabel: "الأصل : إدارة المخازن",
    patientCopyLabel: "الصورة : ملف القسم الطالب (الرعاية/العمليات)",
  },
  {
    id: "store_addition",
    category: "warehouse",
    title: "إذن إضافة واستلام أصناف للمخزن",
    enTitle: "Warehouse Goods Receiving Note (GRN)",
    prefix: "WAD",
    defaultOrientation: "landscape",
    hasItemsTable: true,
    hasItemPrices: true,
    icon: PackageCheck,
    signatures: ["أمين المخزن المستلم", "لجنة الفحص والاستلام", "إدارة الحسابات والمشتريات"],
    originalCopyLabel: "الأصل : الحسابات والمشتريات",
    patientCopyLabel: "الصورة : ملف المخزن والمورد",
  },
  {
    id: "store_return",
    category: "warehouse",
    title: "إذن مرتجع أصناف للمخزن",
    enTitle: "Warehouse Return Voucher",
    prefix: "WRT",
    defaultOrientation: "portrait",
    hasItemsTable: true,
    icon: PackageMinus,
    signatures: ["مُسلّم المرتجع (القسم)", "أمين المخزن المستلم", "مراقبة المخزون"],
    originalCopyLabel: "الأصل : إدارة المخازن",
    patientCopyLabel: "الصورة : القسم المُرجِع",
  },
  {
    id: "purchase_request",
    category: "warehouse",
    title: "طلب شراء أصناف ومستلزمات",
    enTitle: "Purchase Requisition Form (PR)",
    prefix: "PRQ",
    defaultOrientation: "landscape",
    hasItemsTable: true,
    hasItemPrices: true,
    icon: ShoppingCart,
    signatures: ["رئيس القسم الطالب", "مسؤول المشتريات", "اعتماد المدير المالي والعام"],
    originalCopyLabel: "الأصل : إدارة المشتريات",
    patientCopyLabel: "الصورة : ملف القسم الطالب",
  },

  // 3. HR & Admin
  {
    id: "exit_permit",
    category: "hr",
    title: "تصريح خروج / مأمورية موظف",
    enTitle: "Staff Exit / Mission Permit",
    prefix: "EXP",
    defaultOrientation: "portrait",
    icon: Clock,
    signatures: ["الموظف", "المدير المباشر", "الموارد البشرية / الأمن"],
    originalCopyLabel: "الأصل : الموارد البشرية",
    patientCopyLabel: "الصورة : أمن البوابة",
  },
  {
    id: "leave_request",
    category: "hr",
    title: "طلب إجازة رسمية للموظف",
    enTitle: "Official Staff Leave Request",
    prefix: "LVR",
    defaultOrientation: "portrait",
    icon: CalendarOff,
    signatures: ["الموظف مقدم الطلب", "البديل / المدير المباشر", "اعتماد الموارد البشرية"],
    originalCopyLabel: "الأصل : ملف الموظف (HR)",
    patientCopyLabel: "الصورة : ملف القسم",
  },
  {
    id: "shift_swap",
    category: "hr",
    title: "نموذج تبديل نوبتجية / وردية",
    enTitle: "Duty Shift Swap Authorization",
    prefix: "SHF",
    defaultOrientation: "portrait",
    icon: ArrowLeftRight,
    signatures: ["الموظف الأول", "الموظف البديل الموافق", "اعتماد رئيس القسم / التمريض"],
    originalCopyLabel: "الأصل : مشرف الورديات / HR",
    patientCopyLabel: "الصورة : القسم المختص",
  },
  {
    id: "admin_memo",
    category: "hr",
    title: "مذكرة عرض / قرار إداري",
    enTitle: "Internal Administrative Memo",
    prefix: "MEM",
    defaultOrientation: "portrait",
    icon: FileSignature,
    signatures: ["مقدم المذكرة", "مدير القسم المختص", "اعتماد المدير العام"],
    originalCopyLabel: "الأصل : السكرتارية والأرشيف العام",
    patientCopyLabel: "الصورة : الإدارة المعنية بالتنفيذ",
  },

  // 4. Assets, Maintenance & Security
  {
    id: "asset_handover",
    category: "assets",
    title: "محضر تسليم عهدة / جهاز",
    enTitle: "Asset & Equipment Handover",
    prefix: "AHF",
    defaultOrientation: "portrait",
    hasItemsTable: true,
    icon: Laptop,
    signatures: ["مسؤول الأصول / IT", "الموظف المستلم للعهدة", "اعتماد المدير الإداري"],
    originalCopyLabel: "الأصل : إدارة الأصول والمخازن",
    patientCopyLabel: "الصورة : ملف الموظف المستلم",
  },
  {
    id: "maintenance_order",
    category: "assets",
    title: "أمر شغل صيانة وإصلاح جهاز",
    enTitle: "Biomedical / Facility Work Order",
    prefix: "MNT",
    defaultOrientation: "portrait",
    icon: Wrench,
    signatures: ["مبلّغ العطل (القسم)", "مهندس الصيانة المنفّذ", "اعتماد التشغيل بعد الإصلاح"],
    originalCopyLabel: "الأصل : إدارة الصيانة والهندسة الطبية",
    patientCopyLabel: "الصورة : ملف الجهاز بالقسم",
  },
  {
    id: "gate_pass",
    category: "assets",
    title: "تصريح دخول/خروج أجهزة من البوابة",
    enTitle: "Equipment & Material Gate Pass",
    prefix: "GTP",
    defaultOrientation: "portrait",
    hasItemsTable: true,
    icon: Truck,
    signatures: ["مسؤول المخزن / القسم", "الناقل / المندوب", "مسؤول أمن البوابة"],
    originalCopyLabel: "الأصل : أمن البوابة الرئيسية",
    patientCopyLabel: "الصورة : الإدارة الإدارية",
  },

  // 5. Medical-Admin & Patient Affairs
  {
    id: "patient_transfer",
    category: "medical_admin",
    title: "نموذج تحويل مريض لجهة خارجية",
    enTitle: "External Patient Referral / Transfer Form",
    prefix: "TRF",
    defaultOrientation: "portrait",
    isPatientForm: true,
    icon: ShieldAlert,
    signatures: ["الطبيب المحوِّل", "رئيس القسم / الطوارئ", "اعتماد المدير الطبي"],
    originalCopyLabel: "الأصل : يُسلّم للجهة المحوّل إليها",
    patientCopyLabel: "الصورة : بملف المريض",
  },
  {
    id: "lama_form",
    category: "medical_admin",
    title: "إقرار خروج على المسؤولية (LAMA)",
    enTitle: "Leave Against Medical Advice (LAMA)",
    prefix: "LMA",
    defaultOrientation: "portrait",
    isPatientForm: true,
    icon: UserMinus,
    signatures: ["توقيع المريض أو ولي الأمر + الرقم القومي", "شاهد (التمريض / الأمن)", "الطبيب المعالج المناوب"],
    originalCopyLabel: "الأصل : بملف المريض الطبي",
    patientCopyLabel: "الصورة : الشؤون القانونية والإدارة",
  },
  {
    id: "incident_report",
    category: "medical_admin",
    title: "تقرير واقعة / سلامة مرضى (OVR)",
    enTitle: "Occurrence Variance & Incident Report",
    prefix: "OVR",
    defaultOrientation: "landscape",
    icon: AlertOctagon,
    signatures: ["مُعدّ التقرير", "مدير الجودة وسلامة المرضى", "المدير العام للمستشفى"],
    originalCopyLabel: "الأصل : إدارة الجودة وسلامة المرضى",
    patientCopyLabel: "الصورة : سرّي — إدارة المستشفى",
  },
];

const ARCHIVE_KEY = "aman_his_admin_vouchers_v2";

export default function AdminFormsPage() {
  const { state, notify } = useHis();

  const [category, setCategory] = useState<FormCategory>("all");
  const [formSearch, setFormSearch] = useState("");
  const [kind, setKind] = useState<FormKind>("cash_disbursement");
  const [orientation, setOrientation] = useState<PrintOrientation>("portrait");
  const [todayDate, setTodayDate] = useState("2026-12-27");
  const [archive, setArchive] = useState<SavedVoucherRecord[]>([]);

  // Common & Kind-specific fields
  const [voucherSeq, setVoucherSeq] = useState(101);
  const [partyName, setPartyName] = useState(state.staff[0]?.name ?? "");
  const [secondaryParty, setSecondaryParty] = useState(state.staff[1]?.name ?? "م. نهى عبد الرحمن");
  const [departmentName, setDepartmentName] = useState(
    state.departments[0]?.nameAr ?? "الإدارة العامة للمستشفى"
  );
  const [amount, setAmount] = useState<number>(1500);
  const [discountPercent, setDiscountPercent] = useState<number>(20);
  const [paymentMethod, setPaymentMethod] = useState("نقدي من الخزينة");
  const [reason, setReason] = useState("صرف عهدة تشغيلية / مصروفات إدارية عاجلة");
  const [exitTime, setExitTime] = useState("13:00");
  const [returnTime, setReturnTime] = useState("15:00");
  const [exitType, setExitType] = useState("مأمورية عمل رسمية");
  const [leaveType, setLeaveType] = useState("إجازة اعتيادية");
  const [leaveFrom, setLeaveFrom] = useState("2026-12-28");
  const [leaveTo, setLeaveTo] = useState("2026-12-30");
  const [shiftDate, setShiftDate] = useState("2026-12-29");
  const [shiftPeriod, setShiftPeriod] = useState("نوبتجية مسائية (4م - 12ص)");
  const [assetSerial, setAssetSerial] = useState("SN-2026-8841");
  const [assetCondition, setAssetCondition] = useState("جديد / يعمل بحالة ممتازة");
  const [gateDirection, setGateDirection] = useState<"خروج" | "دخول">("خروج");
  const [transferHospital, setTransferHospital] = useState("مستشفى بني سويف الجامعي / مركز متخصص");
  const [transferReason, setTransferReason] = useState("استكمال فحص أشعة رنين / إجراء تداخلي متخصص");
  const [incidentSeverity, setIncidentSeverity] = useState("متوسط (بدون ضرر للمريض)");
  const [incidentAction, setIncidentAction] = useState("تم التعامل الفوري وإبلاغ مشرف القسم واتخاذ إجراء وقائي.");
  const [memoSubject, setMemoSubject] = useState("تنظيم مواعيد النوبتجيات والالتزام بضوابط التشغيل");
  const [memoBody, setMemoBody] = useState(
    "نحيط سيادتكم علماً بضرورة الالتزام التام بمواعيد تسليم وتسلم الورديات وتحديث سجلات المرضى والأذون المخزنية أولاً بأول حفاظاً على جودة الخدمة الطبية المقدمة."
  );

  const [items, setItems] = useState<VoucherLineItem[]>([
    {
      id: "1",
      description: "مستلزمات تشغيل ومستهلكات مخزن الرعاية (الدور التاسع)",
      quantity: 5,
      unit: "علبة",
      unitPrice: 320,
      notes: "صرف دوري معتمد",
    },
    {
      id: "2",
      description: "أدوات مكتبية ومطبوعات نماذج طبية A4",
      quantity: 3,
      unit: "رزمة",
      unitPrice: 185,
      notes: "الاستقبال والعيادات",
    },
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

  const visibleTypes = useMemo(() => {
    const q = formSearch.trim().toLowerCase();
    return VOUCHER_TYPES.filter((vt) => {
      if (category !== "all" && vt.category !== category) return false;
      if (!q) return true;
      return (
        vt.title.toLowerCase().includes(q) ||
        vt.enTitle.toLowerCase().includes(q) ||
        vt.prefix.toLowerCase().includes(q)
      );
    });
  }, [category, formSearch]);

  const handleSelectKind = (vt: VoucherTypeMeta) => {
    setKind(vt.id);
    setOrientation(vt.defaultOrientation);
    if (vt.isPatientForm && state.patients[0]) {
      setPartyName(state.patients[0].fullName);
    } else if (!vt.isPatientForm && state.staff[0] && state.patients.some((p) => p.fullName === partyName)) {
      setPartyName(state.staff[0].name);
    }
  };

  const itemsTotal = items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);

  const addLineItem = () => {
    setItems((prev) => [
      ...prev,
      { id: String(Date.now()), description: "", quantity: 1, unit: "قطعة", unitPrice: 0, notes: "" },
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
      amount:
        kind === "cash_disbursement" || kind === "cash_receipt" || kind === "discount_approval"
          ? Number(amount) || 0
          : activeMeta.hasItemPrices
          ? itemsTotal
          : undefined,
      orientation,
      summary:
        kind === "admin_memo"
          ? memoSubject
          : kind === "exit_permit"
          ? `${exitType} (${exitTime} - ${returnTime})`
          : kind === "leave_request"
          ? `${leaveType} (${leaveFrom} → ${leaveTo})`
          : kind === "shift_swap"
          ? `تبديل وردية ${shiftDate} مع ${secondaryParty}`
          : kind === "patient_transfer"
          ? `تحويل إلى: ${transferHospital}`
          : reason,
      createdBy: state.currentUser.name,
    };
    const next = [record, ...archive].slice(0, 60);
    setArchive(next);
    setVoucherSeq((s) => s + 1);
    try {
      window.localStorage.setItem(ARCHIVE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    notify(
      "success",
      `تم إصدار ${activeMeta.title} (${voucherNo}) — طباعة A4 ${orientation === "landscape" ? "أفقي" : "رأسي"}`
    );
    if (shouldPrint) {
      setTimeout(() => window.print(), 120);
    }
  };

  const matchedPatient = activeMeta.isPatientForm
    ? state.patients.find((p) => p.fullName === partyName)
    : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="مركز النماذج والأذون الإدارية الشامل (18 نموذج رسمي)"
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            {/* Orientation Switcher */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => setOrientation("portrait")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  orientation === "portrait"
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <RectangleVertical className="w-3.5 h-3.5" />
                رأسي (Portrait)
              </button>
              <button
                type="button"
                onClick={() => setOrientation("landscape")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  orientation === "landscape"
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <RectangleHorizontal className="w-3.5 h-3.5" />
                أفقي (Landscape)
              </button>
            </div>

            <button type="button" onClick={() => saveAndPrint(false)} className={btnSecondary}>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              حفظ بالأرشيف
            </button>
            <button type="button" onClick={() => saveAndPrint(true)} className={btnPrimary}>
              <Printer className="w-4 h-4" />
              طباعة A4 ({orientation === "landscape" ? "أفقي" : "رأسي"})
            </button>
          </div>
        }
      />

      {/* Category Filter + Quick Search */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                category === cat.id
                  ? "bg-teal-600 text-white shadow-xs"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            value={formSearch}
            onChange={(e) => setFormSearch(e.target.value)}
            placeholder="بحث عن نموذج بالاسم أو الكود..."
            className={`${inputCls} pr-9 py-1.5 text-xs`}
          />
        </div>
      </div>

      {/* Categorized 18-Form Grid Selector */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {visibleTypes.map((vt) => {
          const Icon = vt.icon;
          const active = kind === vt.id;
          return (
            <button
              key={vt.id}
              type="button"
              onClick={() => handleSelectKind(vt)}
              className={`p-2.5 rounded-xl border text-right transition cursor-pointer flex flex-col gap-1.5 ${
                active
                  ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-teal-400"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-white" : "text-teal-600 dark:text-teal-400"}`} />
                <span
                  className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                  }`}
                >
                  {vt.prefix}
                </span>
              </div>
              <span className="text-[11.5px] font-extrabold leading-snug">{vt.title}</span>
            </button>
          );
        })}
      </div>

      {/* Editor + Live A4 Preview (expands preview wider in Landscape mode) */}
      <div
        className={`grid grid-cols-1 ${
          orientation === "landscape" ? "xl:grid-cols-12" : "xl:grid-cols-12"
        } gap-5 items-start`}
      >
        {/* Left: Form Inputs (Hidden on Print) */}
        <Card
          title={`بيانات ${activeMeta.title}`}
          subtitle={`الكود: F-AMN-${activeMeta.prefix} • الرقم المرجعي: ${voucherNo}`}
          className={`${orientation === "landscape" ? "xl:col-span-4" : "xl:col-span-5"} no-print`}
        >
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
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
                  <option value="مخزن الرعاية (الدور التاسع)">مخزن الرعاية (الدور التاسع)</option>
                  <option value="مخزن العمليات والقسطرة">مخزن العمليات والقسطرة</option>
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
                {activeMeta.isPatientForm
                  ? "اسم المريض رباعي *"
                  : kind === "cash_disbursement"
                  ? "اسم المستفيد / المستلم *"
                  : kind === "cash_receipt"
                  ? "اسم المورّد / الدافع *"
                  : kind === "admin_memo"
                  ? "موجّه إلى (السيد / الإدارة) *"
                  : kind === "store_addition"
                  ? "اسم المورد / الشركة الموردة *"
                  : "اسم الموظف / المسؤول *"}
              </label>
              <input
                list={activeMeta.isPatientForm ? "his-patient-names" : "his-staff-names"}
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder={activeMeta.isPatientForm ? "اختر مريضاً أو اكتب اسمه..." : "اختر من طاقم المستشفى أو اكتب اسماً..."}
                className={inputCls}
              />
              <datalist id="his-staff-names">
                {state.staff.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
              <datalist id="his-patient-names">
                {state.patients.map((p) => (
                  <option key={p.id} value={p.fullName} />
                ))}
              </datalist>
            </div>

            {/* Finance Specific Fields */}
            {(kind === "cash_disbursement" || kind === "cash_receipt") && (
              <div className="grid grid-cols-2 gap-2.5">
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

            {kind === "discount_approval" && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>إجمالي الفاتورة ({state.settings.currency})</label>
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
                  <label className={labelCls}>نسبة الخصم المطلوبة (%)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Number(e.target.value))}
                    className={`${inputCls} font-mono font-bold`}
                    dir="ltr"
                  />
                </div>
              </div>
            )}

            {/* HR Specific Fields */}
            {kind === "exit_permit" && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>نوع التصريح</label>
                  <select value={exitType} onChange={(e) => setExitType(e.target.value)} className={inputCls}>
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

            {kind === "leave_request" && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>نوع الإجازة</label>
                  <select value={leaveType} onChange={(e) => setLeaveType(e.target.value)} className={inputCls}>
                    <option value="إجازة اعتيادية">اعتيادية</option>
                    <option value="إجازة عارضة">عارضة</option>
                    <option value="إجازة مرضية">مرضية</option>
                    <option value="إجازة بدون مرتب">بدون مرتب</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>من تاريخ</label>
                  <input type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} className={inputCls} dir="ltr" />
                </div>
                <div>
                  <label className={labelCls}>إلى تاريخ</label>
                  <input type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} className={inputCls} dir="ltr" />
                </div>
              </div>
            )}

            {kind === "shift_swap" && (
              <div className="space-y-2.5">
                <div>
                  <label className={labelCls}>الموظف البديل الموافق على التبديل *</label>
                  <input
                    list="his-staff-names"
                    value={secondaryParty}
                    onChange={(e) => setSecondaryParty(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>تاريخ الوردية</label>
                    <input type="date" value={shiftDate} onChange={(e) => setShiftDate(e.target.value)} className={inputCls} dir="ltr" />
                  </div>
                  <div>
                    <label className={labelCls}>الفترة / الوردية</label>
                    <input value={shiftPeriod} onChange={(e) => setShiftPeriod(e.target.value)} className={inputCls} />
                  </div>
                </div>
              </div>
            )}

            {/* Assets & Maintenance Specific Fields */}
            {(kind === "asset_handover" || kind === "maintenance_order") && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>الرقم التسلسلي / كود الجهاز</label>
                  <input value={assetSerial} onChange={(e) => setAssetSerial(e.target.value)} className={inputCls} dir="ltr" />
                </div>
                <div>
                  <label className={labelCls}>
                    {kind === "maintenance_order" ? "حالة الجهاز / الأولوية" : "حالة العهدة عند التسليم"}
                  </label>
                  <input value={assetCondition} onChange={(e) => setAssetCondition(e.target.value)} className={inputCls} />
                </div>
              </div>
            )}

            {kind === "gate_pass" && (
              <div>
                <label className={labelCls}>اتجاه حركة المعدات عبر البوابة</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["خروج", "دخول"] as const).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => setGateDirection(dir)}
                      className={`py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
                        gateDirection === dir
                          ? "border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300"
                          : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      تصريح {dir} من البوابة
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Medical-Admin Specific Fields */}
            {kind === "patient_transfer" && (
              <div className="space-y-2.5">
                <div>
                  <label className={labelCls}>المستشفى / المركز المحوّل إليه *</label>
                  <input value={transferHospital} onChange={(e) => setTransferHospital(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>سبب التحويل والتشخيص المبدئي</label>
                  <textarea rows={2} value={transferReason} onChange={(e) => setTransferReason(e.target.value)} className={inputCls} />
                </div>
              </div>
            )}

            {kind === "incident_report" && (
              <div className="space-y-2.5">
                <div>
                  <label className={labelCls}>درجة خطورة الواقعة</label>
                  <select value={incidentSeverity} onChange={(e) => setIncidentSeverity(e.target.value)} className={inputCls}>
                    <option value="بسيط (Near Miss — تم تداركه)">بسيط (Near Miss — تم تداركه)</option>
                    <option value="متوسط (بدون ضرر للمريض)">متوسط (بدون ضرر للمريض)</option>
                    <option value="جسيم (يتطلب تحقيق لجنة الجودة)">جسيم (يتطلب تحقيق لجنة الجودة)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>الإجراء الفوري والتصحيحي المتخذ</label>
                  <textarea rows={2} value={incidentAction} onChange={(e) => setIncidentAction(e.target.value)} className={inputCls} />
                </div>
              </div>
            )}

            {/* Reusable Line Items Editor for Table-Based Forms */}
            {activeMeta.hasItemsTable && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className={labelCls}>جدول البنود / الأصناف</label>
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
                    <div key={it.id} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          value={it.description}
                          onChange={(e) => updateLineItem(it.id, { description: e.target.value })}
                          placeholder="وصف الصنف / البند"
                          className={`${inputCls} text-xs py-1.5`}
                        />
                        <button
                          type="button"
                          onClick={() => removeLineItem(it.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="number"
                          min={1}
                          value={it.quantity}
                          onChange={(e) => updateLineItem(it.id, { quantity: Number(e.target.value) })}
                          placeholder="الكمية"
                          className={`${inputCls} text-xs font-mono text-center py-1`}
                          dir="ltr"
                        />
                        <input
                          value={it.unit}
                          onChange={(e) => updateLineItem(it.id, { unit: e.target.value })}
                          placeholder="الوحدة"
                          className={`${inputCls} text-xs py-1`}
                        />
                        {activeMeta.hasItemPrices ? (
                          <input
                            type="number"
                            min={0}
                            value={it.unitPrice}
                            onChange={(e) => updateLineItem(it.id, { unitPrice: Number(e.target.value) })}
                            placeholder="السعر"
                            className={`${inputCls} text-xs font-mono text-center py-1`}
                            dir="ltr"
                          />
                        ) : (
                          <input
                            value={it.notes}
                            onChange={(e) => updateLineItem(it.id, { notes: e.target.value })}
                            placeholder="ملاحظة"
                            className={`${inputCls} text-xs py-1`}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Memo or General Reason */}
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
                <label className={labelCls}>
                  {kind === "incident_report"
                    ? "وصف الواقعة بالتفصيل"
                    : kind === "lama_form"
                    ? "السبب المذكور للخروج والتنبيه الطبي للمريض"
                    : "البيان / السبب والملاحظات"}
                </label>
                <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />
              </div>
            )}
          </div>
        </Card>

        {/* Right: Official A4 Printable Document Preview */}
        <div className={orientation === "landscape" ? "xl:col-span-8" : "xl:col-span-7"}>
          <div className="no-print mb-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
            <span className="font-bold">
              معاينة الطباعة الحية — حجم الورق: A4{" "}
              {orientation === "landscape" ? "أفقي (297 × 210 مم)" : "رأسي (210 × 297 مم)"} بدون هوامش
            </span>
            <Badge variant="teal">F-AMN-{activeMeta.prefix}</Badge>
          </div>

          <OfficialHospitalForm
            settings={state.settings}
            titleAr={activeMeta.title}
            titleEn={activeMeta.enTitle.toUpperCase()}
            formCode={`F-AMN-${activeMeta.prefix}`}
            orientation={orientation}
            patientName={partyName || "—"}
            patientMrn={matchedPatient?.mrn ?? voucherNo}
            stickerPrimaryLabel={activeMeta.isPatientForm ? "اسم المريض رباعي:" : "الجهة / المستفيد:"}
            stickerSecondaryLabel={activeMeta.isPatientForm ? "الرقم الطبي الموحد:" : "الرقم المرجعي:"}
            originalCopyLabel={activeMeta.originalCopyLabel}
            patientCopyLabel={activeMeta.patientCopyLabel}
            signatures={[
              {
                titleEn: activeMeta.signatures[0],
                name: state.currentUser.name,
                showTime: true,
              },
              {
                titleEn: activeMeta.signatures[1],
                name: kind === "shift_swap" ? secondaryParty : undefined,
                showSignatureLine: true,
              },
              {
                titleEn: activeMeta.signatures[2],
                showTime: true,
              },
            ]}
          >
            {/* Structured Dotted-Line Document Metadata Box */}
            <div className="border-[1.5px] border-slate-900 p-3 space-y-2 text-[11px]">
              <div
                className={`grid ${
                  orientation === "landscape" ? "grid-cols-4" : "grid-cols-2"
                } gap-3`}
              >
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold whitespace-nowrap">رقم النموذج:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center">
                    {voucherNo}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold whitespace-nowrap">التاريخ:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center">
                    {todayDate}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold whitespace-nowrap">
                    {activeMeta.isPatientForm ? "اسم المريض:" : "الاسم / الجهة:"}
                  </span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-extrabold">
                    {partyName || "—"}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold whitespace-nowrap">القسم / الإدارة:</span>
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
                      <span className="font-bold whitespace-nowrap">طريقة السداد:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-bold">
                        {paymentMethod}
                      </span>
                    </div>
                  </>
                )}

                {kind === "discount_approval" && (
                  <>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">إجمالي الفاتورة:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center">
                        {(Number(amount) || 0).toLocaleString("en-US")} {state.settings.currency}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">نسبة وقيمة الخصم:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-black text-center">
                        {discountPercent}% ({Math.round(((Number(amount) || 0) * discountPercent) / 100).toLocaleString("en-US")} {state.settings.currency})
                      </span>
                    </div>
                  </>
                )}

                {kind === "exit_permit" && (
                  <>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">نوع التصريح:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-bold">{exitType}</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">التوقيت:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center" dir="ltr">
                        {exitTime} → {returnTime}
                      </span>
                    </div>
                  </>
                )}

                {kind === "leave_request" && (
                  <>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">نوع الإجازة:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-bold">{leaveType}</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">الفترة:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center" dir="ltr">
                        {leaveFrom} → {leaveTo}
                      </span>
                    </div>
                  </>
                )}

                {kind === "shift_swap" && (
                  <>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">الموظف البديل:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-bold">{secondaryParty}</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">الوردية والتاريخ:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-bold">
                        {shiftDate} — {shiftPeriod}
                      </span>
                    </div>
                  </>
                )}

                {(kind === "asset_handover" || kind === "maintenance_order") && (
                  <>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">كود / سيريال الجهاز:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center" dir="ltr">
                        {assetSerial}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold whitespace-nowrap">الحالة الفنية:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-bold">{assetCondition}</span>
                    </div>
                  </>
                )}

                {kind === "gate_pass" && (
                  <div className="flex items-baseline gap-1.5 col-span-2">
                    <span className="font-bold whitespace-nowrap">نوع التصريح بالبوابة:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-black">
                      تصريح {gateDirection} أجهزة / مستلزمات عبر البوابة الرئيسية
                    </span>
                  </div>
                )}

                {kind === "patient_transfer" && (
                  <div className="flex items-baseline gap-1.5 col-span-2">
                    <span className="font-bold whitespace-nowrap">الجهة المحوّل إليها:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-extrabold">
                      {transferHospital}
                    </span>
                  </div>
                )}

                {kind === "incident_report" && (
                  <div className="flex items-baseline gap-1.5 col-span-2">
                    <span className="font-bold whitespace-nowrap">درجة خطورة الواقعة:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-extrabold">
                      {incidentSeverity}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Line Items Table */}
            {activeMeta.hasItemsTable && (
              <table className="w-full text-right border-collapse border-[1.5px] border-slate-900 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b-[1.5px] border-slate-900">
                    <th className="py-1.5 px-2 border-l border-slate-900 w-9 text-center">#</th>
                    <th className="py-1.5 px-2 border-l border-slate-900">وصف الصنف / البند (Description)</th>
                    <th className="py-1.5 px-2 border-l border-slate-900 text-center w-16">الكمية</th>
                    <th className="py-1.5 px-2 border-l border-slate-900 text-center w-20">الوحدة</th>
                    {activeMeta.hasItemPrices ? (
                      <>
                        <th className="py-1.5 px-2 border-l border-slate-900 text-center w-24">سعر الوحدة</th>
                        <th className="py-1.5 px-2 text-center w-24">الإجمالي</th>
                      </>
                    ) : (
                      <th className="py-1.5 px-2">ملاحظات</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, idx) => (
                    <tr key={it.id} className="border-b border-slate-400">
                      <td className="py-1.5 px-2 border-l border-slate-900 font-mono text-center">{idx + 1}</td>
                      <td className="py-1.5 px-2 border-l border-slate-900 font-bold">{it.description || "—"}</td>
                      <td className="py-1.5 px-2 border-l border-slate-900 text-center font-mono font-bold">{it.quantity}</td>
                      <td className="py-1.5 px-2 border-l border-slate-900 text-center">{it.unit}</td>
                      {activeMeta.hasItemPrices ? (
                        <>
                          <td className="py-1.5 px-2 border-l border-slate-900 text-center font-mono">
                            {(Number(it.unitPrice) || 0).toLocaleString("en-US")}
                          </td>
                          <td className="py-1.5 px-2 text-center font-mono font-bold">
                            {((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0)).toLocaleString("en-US")}
                          </td>
                        </>
                      ) : (
                        <td className="py-1.5 px-2">{it.notes || "—"}</td>
                      )}
                    </tr>
                  ))}
                  {activeMeta.hasItemPrices && (
                    <tr className="bg-slate-100 font-black border-t-[1.5px] border-slate-900">
                      <td colSpan={5} className="py-1.5 px-2 border-l border-slate-900 text-left">
                        الإجمالي الكلي ({state.settings.currency}):
                      </td>
                      <td className="py-1.5 px-2 text-center font-mono">
                        {itemsTotal.toLocaleString("en-US")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {/* Main Narrative / Declaration Box */}
            <div className="border-[1.5px] border-slate-900 p-3 space-y-2 text-[11px]">
              {kind === "admin_memo" ? (
                <>
                  <p className="font-black text-xs border-b border-slate-900 pb-1">
                    الموضوع (Subject): {memoSubject}
                  </p>
                  <p className="leading-7 whitespace-pre-line font-medium">{memoBody}</p>
                </>
              ) : kind === "lama_form" ? (
                <>
                  <p className="font-black text-xs border-b border-slate-900 pb-1">
                    إقرار قانوني بالخروج ضد النصيحة الطبية (LAMA Declaration):
                  </p>
                  <p className="leading-relaxed font-bold">
                    أقر أنا الموقع أدناه ({partyName || "................"}) بأنني أطلب الخروج من{" "}
                    {state.settings.nameAr} على مسؤوليتي الشخصية الكاملة وضد النصيحة الطبية الصادرة من الفريق المعالج، بعد أن تم شرح كافة المخاطر والمضاعفات الطبية المحتملة لعدم استكمال العلاج أو الفحوصات، وأخلي مسؤولية المستشفى والأطباء والتمريض إخلاءً تاماً.
                  </p>
                  {reason && (
                    <p className="text-[10.5px] pt-1 border-t border-dotted border-slate-700">
                      <strong>ملاحظات إضافية:</strong> {reason}
                    </p>
                  )}
                </>
              ) : kind === "patient_transfer" ? (
                <>
                  <p className="font-black text-xs border-b border-slate-900 pb-1">
                    ملخص الحالة السريرية وسبب التحويل (Clinical Transfer Summary):
                  </p>
                  <p className="font-bold leading-relaxed">{transferReason}</p>
                  {reason && <p className="text-[10.5px]">{reason}</p>}
                </>
              ) : kind === "incident_report" ? (
                <>
                  <p className="font-black text-xs border-b border-slate-900 pb-1">
                    تفاصيل الواقعة والإجراء التصحيحي (Incident Details &amp; Corrective Action):
                  </p>
                  <p className="font-bold leading-relaxed">{reason}</p>
                  <p className="pt-1.5 border-t border-dotted border-slate-700">
                    <strong>الإجراء التصحيحي المتخذ:</strong> {incidentAction}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-black text-xs border-b border-slate-900 pb-1">
                    البيان والتفاصيل والمبررات (Description &amp; Justification):
                  </p>
                  <p className="text-xs font-bold leading-relaxed pt-0.5">{reason || "—"}</p>
                  {kind === "asset_handover" && (
                    <p className="text-[10.5px] pt-1.5 border-t border-dotted border-slate-700 font-semibold">
                      إقرار استلام عهدة: أقر أنا الموقع أدناه باستلام العهدة الموضحة بعاليه بحالة سليمة وأتعهد بالمحافظة عليها وردها عند الطلب.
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
          title={`سجل الأذون والنماذج الصادرة (${archive.length})`}
          noPadding
          className="no-print"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">الرقم المرجعي</th>
                  <th className="px-4 py-2.5">التاريخ</th>
                  <th className="px-4 py-2.5">النموذج</th>
                  <th className="px-4 py-2.5">الاتجاه</th>
                  <th className="px-4 py-2.5">الجهة / المستفيد</th>
                  <th className="px-4 py-2.5">القسم</th>
                  <th className="px-4 py-2.5">المبلغ</th>
                  <th className="px-4 py-2.5">البيان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {archive.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono font-bold text-teal-700 dark:text-teal-400">
                      {rec.voucherNo}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{rec.date}</td>
                    <td className="px-4 py-2.5 font-bold">{rec.title}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={rec.orientation === "landscape" ? "sky" : "slate"}>
                        {rec.orientation === "landscape" ? "أفقي" : "رأسي"}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 font-bold">{rec.partyName}</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{rec.departmentName}</td>
                    <td className="px-4 py-2.5 font-mono font-bold">
                      {rec.amount !== undefined
                        ? `${rec.amount.toLocaleString("en-US")} ${state.settings.currency}`
                        : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 max-w-xs truncate">{rec.summary}</td>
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
