"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  BedDouble,
  Box,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  LayoutGrid,
  LogOut,
  Pill,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import { IsometricBedMap3D } from "@/components/inpatient/IsometricBedMap3D";
import type { Bed, DietaryOrderType, WardType } from "@/types/his";
import { OfficialHospitalForm } from "@/components/print/OfficialHospitalForm";
import { scanHospitalDeteriorationRadar } from "@/utils/news2SepsisEngine";
import { HospitalDeteriorationRadarBanner } from "@/components/clinical/News2SepsisRadarPanel";
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  StatCard,
  btnDanger,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

export default function InpatientPage() {
  const {
    state,
    admitPatient,
    transferAdmissionBed,
    dischargeAdmission,
    toggleMarOrder,
    addMarOrder,
    addProgressNote,
    updateBedStatus,
    updateAdmissionDiet,
    addBed,
    deleteBed,
    notify,
  } = useHis();
  const { flags } = useFeatureFlags();

  const radarEntries = useMemo(
    () =>
      scanHospitalDeteriorationRadar({
        admissions: state.admissions,
        beds: state.beds,
        patients: state.patients,
        vitals: state.vitals,
      }),
    [state.admissions, state.beds, state.patients, state.vitals]
  );

  const [wardFilter, setWardFilter] = useState<"all" | WardType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | Bed["status"]>("all");
  const [bedSearch, setBedSearch] = useState("");
  const [bedMapMode, setBedMapMode] = useState<"3d" | "2d">("3d");
  const [selectedBedId, setSelectedBedId] = useState<string>(
    state.beds.find((b) => b.status === "occupied")?.id ?? state.beds[0]?.id ?? ""
  );
  const [admitModalOpen, setAdmitModalOpen] = useState(false);
  const [admitBedId, setAdmitBedId] = useState<string>(
    state.beds.find((b) => b.status === "available")?.id ?? ""
  );
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferTargetBedId, setTransferTargetBedId] = useState<string>("");
  const [addBedOpen, setAddBedOpen] = useState(false);
  const [newBedForm, setNewBedForm] = useState({
    bedNumber: "",
    roomNumber: "",
    wardName: "الجناح الداخلي العام",
    wardType: "general" as WardType,
    floor: "الدور الثالث",
    dailyRate: 950,
  });
  const [dischargeOpen, setDischargeOpen] = useState(false);
  const [dischargeSummary, setDischargeSummary] = useState(
    "تحسن كامل للحالة الصحية، استقرار العلامات الحيوية، والخروج على علاج منزلي مع متابعة بالعيادة الخارجية بعد أسبوع."
  );

  // MAR & Notes inputs
  const [marDrug, setMarDrug] = useState("");
  const [marDose, setMarDose] = useState("");
  const [marTime, setMarTime] = useState("10:00 م");
  const [noteText, setNoteText] = useState("");
  const [noteRole, setNoteRole] = useState<"طبيب" | "تمريض">(
    state.currentUser.role === "nurse" ? "تمريض" : "طبيب"
  );

  // Admit modal state
  const [admitForm, setAdmitForm] = useState({
    patientId: state.patients[0]?.id ?? "",
    attendingDoctorId: state.staff.find((s) => s.role === "doctor")?.id ?? "",
    departmentId: state.departments.find((d) => d.type === "inpatient")?.id ?? "dept-ipd",
    diagnosis: "",
  });

  const availableBeds = useMemo(
    () => state.beds.filter((b) => b.status === "available"),
    [state.beds]
  );

  const visibleBeds = useMemo(() => {
    const q = bedSearch.trim().toLowerCase();
    return state.beds.filter((b) => {
      if (wardFilter !== "all" && b.wardType !== wardFilter) return false;
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (q) {
        const adm = b.currentAdmissionId
          ? state.admissions.find((a) => a.id === b.currentAdmissionId)
          : undefined;
        const pat = adm ? state.patients.find((p) => p.id === adm.patientId) : undefined;
        const hay = `${b.bedNumber} ${b.roomNumber} ${b.wardName} ${b.floor} ${pat?.fullName ?? ""} ${pat?.mrn ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.beds, state.admissions, state.patients, wardFilter, statusFilter, bedSearch]);

  const bedsByFloor = useMemo(() => {
    const floors = Array.from(new Set(visibleBeds.map((b) => b.floor)));
    return floors.map((floor) => {
      const floorBeds = visibleBeds.filter((b) => b.floor === floor);
      const occ = floorBeds.filter((b) => b.status === "occupied").length;
      const bor = floorBeds.length ? Math.round((occ / floorBeds.length) * 100) : 0;
      return { floor, beds: floorBeds, occupied: occ, bor };
    });
  }, [visibleBeds]);
  const selectedBed = state.beds.find((b) => b.id === selectedBedId);
  const activeAdmission = selectedBed?.currentAdmissionId
    ? state.admissions.find((a) => a.id === selectedBed.currentAdmissionId && a.status === "admitted")
    : undefined;
  const activePatient = activeAdmission
    ? state.patients.find((p) => p.id === activeAdmission.patientId)
    : undefined;
  const activeDoctor = activeAdmission
    ? state.staff.find((s) => s.id === activeAdmission.attendingDoctorId)
    : undefined;
  const dischargedAdmissions = state.admissions.filter((a) => a.status === "discharged");

  const bedStatusStyles: Record<
    Bed["status"],
    { label: string; card: string; badge: "emerald" | "teal" | "amber" | "slate" }
  > = {
    available: {
      label: "متاح للتنويم",
      card: "border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/30 hover:border-emerald-400",
      badge: "emerald",
    },
    occupied: {
      label: "مشغول",
      card: "border-teal-300 dark:border-teal-700 bg-teal-50/70 dark:bg-teal-950/40 hover:border-teal-500",
      badge: "teal",
    },
    cleaning: {
      label: "تحت التعقيم",
      card: "border-amber-200 dark:border-amber-800/80 bg-amber-50/60 dark:bg-amber-950/30 hover:border-amber-400",
      badge: "amber",
    },
    maintenance: {
      label: "صيانة",
      card: "border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 hover:border-slate-400",
      badge: "slate",
    },
  };

  const openAdmitModal = (bed?: Bed) => {
    const targetId = bed?.id ?? availableBeds[0]?.id ?? "";
    setAdmitBedId(targetId);
    setAdmitForm((f) => ({
      ...f,
      patientId: "",
      diagnosis: "",
    }));
    setAdmitModalOpen(true);
  };

  const handleAdmitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!admitBedId || !admitForm.patientId || !admitForm.diagnosis.trim()) return;
    admitPatient({
      ...admitForm,
      bedId: admitBedId,
    });
    setSelectedBedId(admitBedId);
    setAdmitModalOpen(false);
    setAdmitForm((f) => ({ ...f, diagnosis: "" }));
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAdmission || !transferTargetBedId) return;
    transferAdmissionBed(activeAdmission.id, transferTargetBedId);
    setSelectedBedId(transferTargetBedId);
    setTransferModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الأقسام الداخلية وخريطة الأسرة الذكية (IPD / ADT / MAR)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setAddBedOpen(true)} className={btnSecondary}>
              <BedDouble className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              + إضافة سرير
            </button>
            <button
              type="button"
              disabled={availableBeds.length === 0}
              onClick={() => openAdmitModal()}
              className={`${btnPrimary} disabled:opacity-50`}
            >
              <Plus className="w-4 h-4" />
              تنويم مريض جديد ({availableBeds.length} سرير متاح)
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="إجمالي الأسرة" value={state.beds.length} icon={BedDouble} tone="slate" />
        <StatCard
          title="أسرة مشغولة حالياً"
          value={state.beds.filter((b) => b.status === "occupied").length}
          icon={BedDouble}
          tone="teal"
        />
        <StatCard
          title="أسرة متاحة للتنويم"
          value={state.beds.filter((b) => b.status === "available").length}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="تحت التعقيم / الصيانة"
          value={state.beds.filter((b) => b.status === "cleaning" || b.status === "maintenance").length}
          icon={Sparkles}
          tone="amber"
        />
      </div>

      {/* Live Hospital-Wide NEWS2 & Sepsis Deterioration Radar */}
      {flags.news2SepsisRadar && radarEntries.length > 0 && (
        <HospitalDeteriorationRadarBanner
          entries={radarEntries}
          onTriggerRrt={(entry) =>
            notify(
              "error",
              `تم إطلاق نداء الاستجابة السريعة (Code RRT) — ${entry.patientName}`,
              `${entry.locationLabel} • NEWS2 = ${entry.evaluation.totalScore} • تم إشعار طبيب النبطشية وفريق العناية المركزة فوراً.`
            )
          }
        />
      )}

      {/* Smart Ward, Status & Search Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: `كل الأجنحة (${state.beds.length})` },
              { id: "general", label: "جناح عام" },
              { id: "private", label: "غرف خاصة" },
              { id: "vip", label: "أجنحة VIP" },
              { id: "icu", label: "العناية ICU" },
              { id: "nicu", label: "الحضّانات NICU" },
            ].map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWardFilter(w.id as typeof wardFilter)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  wardFilter === w.id
                    ? "bg-teal-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[230px] flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              value={bedSearch}
              onChange={(e) => setBedSearch(e.target.value)}
              placeholder="بحث برقم السرير، الغرفة، أو اسم المريض..."
              className={`${inputCls} pr-9 py-1.5 text-xs`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-bold text-slate-500 ml-1">حالة السرير:</span>
          {(
            [
              { id: "all", label: "الكل" },
              { id: "available", label: "🟢 متاح للتنويم" },
              { id: "occupied", label: "🔵 مشغول" },
              { id: "cleaning", label: "🟡 تحت التعقيم" },
              { id: "maintenance", label: "⚪ صيانة" },
            ] as { id: "all" | Bed["status"]; label: string }[]
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                statusFilter === st.id
                  ? "bg-slate-900 dark:bg-teal-600 text-white"
                  : "bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Floor-by-Floor Visual Bed Map */}
        <Card
          title={
            bedMapMode === "3d"
              ? "خريطة الأسرة التفاعلية الحديثة (Visual Bed Map)"
              : "خريطة الأسرة المدمجة (Compact View)"
          }
          className="xl:col-span-6"
          action={
            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setBedMapMode("3d")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                  bedMapMode === "3d"
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                عرض مصوّر
              </button>
              <button
                type="button"
                onClick={() => setBedMapMode("2d")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                  bedMapMode === "2d"
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                مدمج
              </button>
            </div>
          }
        >
          {bedMapMode === "3d" ? (
            bedsByFloor.length > 0 ? (
              <IsometricBedMap3D
                floors={bedsByFloor}
                admissions={state.admissions}
                patients={state.patients}
                currency={state.settings.currency}
                selectedBedId={selectedBedId}
                onSelectBed={setSelectedBedId}
                onAdmitBed={openAdmitModal}
                onMarkAvailable={(bedId) => updateBedStatus(bedId, "available")}
                onDeleteBed={deleteBed}
              />
            ) : (
              <p className="py-8 text-center text-xs text-slate-400">
                لا توجد أسرة مطابقة لمعايير التصفية الحالية
              </p>
            )
          ) : (
            <div className="space-y-5">
            {bedsByFloor.map((floorGroup) => (
              <div key={floorGroup.floor} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      {floorGroup.floor}
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      ({floorGroup.occupied} مشغول / {floorGroup.beds.length} سرير)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-20 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          floorGroup.bor >= 80
                            ? "bg-rose-500"
                            : floorGroup.bor >= 50
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                        style={{ width: `${floorGroup.bor}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
                      {floorGroup.bor}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {floorGroup.beds.map((bed) => {
                    const st = bedStatusStyles[bed.status];
                    const adm = bed.currentAdmissionId
                      ? state.admissions.find((a) => a.id === bed.currentAdmissionId)
                      : undefined;
                    const pat = adm ? state.patients.find((p) => p.id === adm.patientId) : undefined;
                    const pendingMarCount = adm
                      ? adm.marOrders.filter((m) => !m.administered).length
                      : 0;
                    const isSelected = bed.id === selectedBedId;

                    return (
                      <div
                        key={bed.id}
                        onClick={() => setSelectedBedId(bed.id)}
                        className={`p-3.5 rounded-2xl border-2 transition cursor-pointer ${st.card} ${
                          isSelected
                            ? "ring-2 ring-teal-500 ring-offset-1 dark:ring-offset-slate-900"
                            : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                bed.wardType === "icu" || bed.wardType === "nicu"
                                  ? bed.status === "occupied"
                                    ? "/beds/bed-icu-occupied.png"
                                    : "/beds/bed-icu.png"
                                  : bed.status === "occupied"
                                  ? "/beds/bed-standard-occupied.png"
                                  : "/beds/bed-standard.png"
                              }
                              alt={bed.wardName}
                              className="h-9 w-14 object-contain shrink-0 drop-shadow-[0_3px_5px_rgba(15,23,42,0.14)]"
                            />
                            <span className="font-mono font-extrabold text-sm text-slate-900 dark:text-slate-100">
                              {bed.bedNumber}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Badge variant={st.badge}>{st.label}</Badge>
                            {bed.status !== "occupied" && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteBed(bed.id);
                                }}
                                title="حذف السرير"
                                className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">
                          {bed.wardName} • غرفة {bed.roomNumber}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                          {bed.dailyRate.toLocaleString("en-US")} {state.settings.currency} / يوم
                        </p>

                        {pat ? (
                          <div className="mt-2.5 pt-2 border-t border-teal-200/70 dark:border-teal-800/70 space-y-1">
                            <p className="text-xs font-extrabold text-teal-950 dark:text-teal-200 truncate">
                              {pat.fullName}
                            </p>
                            <p className="text-[11px] text-teal-800 dark:text-teal-300 truncate">
                              {adm?.diagnosis}
                            </p>
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {adm?.dietaryOrder && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300">
                                  🍽️ {adm.dietaryOrder}
                                </span>
                              )}
                              {pendingMarCount > 0 && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300">
                                  💊 {pendingMarCount} جرعة معلقة
                                </span>
                              )}
                            </div>
                          </div>
                        ) : bed.status === "available" ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openAdmitModal(bed);
                            }}
                            className="mt-2.5 w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition cursor-pointer"
                          >
                            + تنويم مريض بهذا السرير
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateBedStatus(bed.id, "available");
                            }}
                            className="mt-2.5 w-full py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                          >
                            تأكيد الجاهزية (متاح الآن)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {bedsByFloor.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">
                لا توجد أسرة مطابقة لمعايير التصفية الحالية
              </p>
            )}
          </div>
          )}
        </Card>

        {/* Active Inpatient Chart: MAR & Progress Notes */}
        <div className="xl:col-span-6 space-y-4">
          {selectedBed && activeAdmission && activePatient ? (
            <>
              <Card
                title={`ملف التنويم الداخلي — ${activePatient.fullName}`}
                subtitle={`${activeAdmission.admissionNumber} • سرير ${selectedBed.bedNumber} • الطبيب: ${activeDoctor?.name}`}
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={availableBeds.length === 0}
                      onClick={() => {
                        setTransferTargetBedId(availableBeds[0]?.id ?? "");
                        setTransferModalOpen(true);
                      }}
                      className={`${btnSecondary} disabled:opacity-50`}
                    >
                      <ArrowLeftRight className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      نقل سرير
                    </button>
                    <button
                      type="button"
                      onClick={() => setDischargeOpen(true)}
                      className={btnDanger}
                    >
                      <LogOut className="w-4 h-4" />
                      خروج مريض
                    </button>
                  </div>
                }
              >
                <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs space-y-2.5">
                  <p className="font-bold text-teal-950 dark:text-teal-200">تشخيص الدخول: {activeAdmission.diagnosis}</p>
                  <p className="text-teal-800 dark:text-teal-300">
                    تاريخ الدخول: <span className="font-mono">{activeAdmission.admissionDate}</span> •
                    تكلفة الإقامة اليومية: {selectedBed.dailyRate} {state.settings.currency}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-teal-200/70 dark:border-teal-800/70">
                    <span className="font-extrabold text-teal-900 dark:text-teal-200">
                      🍽️ أمر التغذية والمطبخ (Dietary Order):
                    </span>
                    <select
                      value={activeAdmission.dietaryOrder ?? "وجبة عادية"}
                      onChange={(e) =>
                        updateAdmissionDiet(
                          activeAdmission.id,
                          e.target.value as DietaryOrderType
                        )
                      }
                      className="rounded-lg border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-100"
                    >
                      <option value="وجبة عادية">وجبة عادية</option>
                      <option value="غذاء سكري">غذاء سكري</option>
                      <option value="قليل الملح (ضغط)">قليل الملح (ضغط)</option>
                      <option value="سوائل فقط">سوائل فقط</option>
                      <option value="صائم قبل عملية (NPO)">صائم قبل عملية (NPO)</option>
                      <option value="تغذية أنبوبية">تغذية أنبوبية</option>
                    </select>
                  </div>
                </div>
              </Card>

              {/* MAR — Medication Administration Record */}
              <Card
                title="جدول إعطاء الأدوية للتمريض (MAR)"
              >
                <div className="space-y-2 mb-3">
                  {activeAdmission.marOrders.length === 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد جرعات مضافة بعد.</p>
                  )}
                  {activeAdmission.marOrders.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => toggleMarOrder(activeAdmission.id, m.id)}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition ${
                        m.administered
                          ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={m.administered}
                          onChange={() => {}}
                          className="accent-emerald-600 w-4 h-4"
                        />
                        <div dir="ltr" className="text-left">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                            {m.drugName} — {m.dose}
                          </p>
                          {m.administered && (
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400" dir="rtl">
                              أُعطي بواسطة {m.administeredBy} الساعة {m.administeredAt}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge variant={m.administered ? "emerald" : "amber"}>{m.scheduleTime}</Badge>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    value={marDrug}
                    onChange={(e) => setMarDrug(e.target.value)}
                    placeholder="اسم الدواء (IV/Oral)"
                    className={`${inputCls} sm:col-span-5`}
                    dir="ltr"
                  />
                  <input
                    value={marDose}
                    onChange={(e) => setMarDose(e.target.value)}
                    placeholder="الجرعة"
                    className={`${inputCls} sm:col-span-2`}
                    dir="ltr"
                  />
                  <input
                    value={marTime}
                    onChange={(e) => setMarTime(e.target.value)}
                    placeholder="الموعد"
                    className={`${inputCls} sm:col-span-2`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!marDrug.trim()) return;
                      addMarOrder(
                        activeAdmission.id,
                        marDrug.trim(),
                        marDose.trim() || "1 Dose",
                        marTime.trim() || "10:00 م"
                      );
                      setMarDrug("");
                      setMarDose("");
                    }}
                    className={`${btnPrimary} sm:col-span-3`}
                  >
                    <Pill className="w-3.5 h-3.5" />
                    إضافة
                  </button>
                </div>
              </Card>

              {/* Progress Notes */}
              <Card
                title="ملاحظات المرور اليومي (Daily Progress Notes)"
              >
                <div className="space-y-2.5 mb-3 max-h-56 overflow-y-auto">
                  {activeAdmission.progressNotes.map((pn) => (
                    <div
                      key={pn.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <Badge variant={pn.authorRole === "طبيب" ? "teal" : "sky"}>
                            {pn.authorRole}
                          </Badge>
                          {pn.authorName}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">{pn.timestamp}</span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{pn.note}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <select
                    value={noteRole}
                    onChange={(e) => setNoteRole(e.target.value as "طبيب" | "تمريض")}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-xs font-bold"
                  >
                    <option value="طبيب">طبيب</option>
                    <option value="تمريض">تمريض</option>
                  </select>
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="اكتب ملاحظة المرور اليومي..."
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!noteText.trim()) return;
                      addProgressNote(activeAdmission.id, noteText.trim(), noteRole);
                      setNoteText("");
                    }}
                    className={btnPrimary}
                  >
                    <Plus className="w-4 h-4" />
                    حفظ
                  </button>
                </div>
              </Card>
            </>
          ) : (
            <Card>
              <div className="py-16 text-center space-y-2">
                <ClipboardCheck className="w-10 h-10 text-teal-600 dark:text-teal-400 mx-auto" />
                <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  السرير المحدد ({selectedBed?.bedNumber}) غير مشغول حالياً
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  اختر أي سرير مشغول لفتح خطة التمريض (MAR) وملاحظات المرور، أو اضغط &quot;تنويم مريض&quot; على
                  سرير متاح.
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Discharged Archive */}
      {dischargedAdmissions.length > 0 && (
        <Card title={`أرشيف حالات الخروج (Discharged — ${dischargedAdmissions.length})`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dischargedAdmissions.map((adm) => {
              const pat = state.patients.find((p) => p.id === adm.patientId);
              return (
                <div
                  key={adm.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {pat?.fullName} ({adm.admissionNumber})
                    </span>
                    <Badge variant="emerald">خرج {adm.dischargeDate}</Badge>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">التشخيص: {adm.diagnosis}</p>
                  {adm.dischargeSummary && (
                    <p className="text-slate-500 dark:text-slate-400">{adm.dischargeSummary}</p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Smart Admit Patient Modal */}
      <Modal
        open={admitModalOpen}
        onClose={() => setAdmitModalOpen(false)}
        title="تسجيل دخول وتنويم مريض جديد (Smart Inpatient Admission)"
        subtitle="ابحث عن المريض أو سجّله فوراً، ثم اختر السرير المتاح والطبيب المعالج"
      >
        <form onSubmit={handleAdmitSubmit} className="space-y-4">
          <SmartPatientPicker
            value={admitForm.patientId}
            onChange={(patientId) => setAdmitForm({ ...admitForm, patientId })}
          />
          <div>
            <label className={labelCls}>تخصيص السرير المتاح ({availableBeds.length} متاح) *</label>
            <select
              required
              value={admitBedId}
              onChange={(e) => setAdmitBedId(e.target.value)}
              className={inputCls}
            >
              {availableBeds.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bedNumber} — {b.wardName} ({b.floor}) • {b.dailyRate.toLocaleString("en-US")}{" "}
                  {state.settings.currency}/يوم
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>الطبيب المعالج المسؤول</label>
            <select
              value={admitForm.attendingDoctorId}
              onChange={(e) => setAdmitForm({ ...admitForm, attendingDoctorId: e.target.value })}
              className={inputCls}
            >
              {state.staff
                .filter((s) => s.role === "doctor")
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.specialty}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>تشخيص الدخول وسبب التنويم *</label>
            <textarea
              required
              rows={3}
              value={admitForm.diagnosis}
              onChange={(e) => setAdmitForm({ ...admitForm, diagnosis: e.target.value })}
              placeholder="مثال: متابعة ما بعد عملية جراحية ومضاد حيوي وريدي..."
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setAdmitModalOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button
              type="submit"
              disabled={!admitForm.patientId || !admitBedId}
              className={`${btnPrimary} disabled:opacity-50`}
            >
              تأكيد الدخول وتخصيص السرير
            </button>
          </div>
        </form>
      </Modal>

      {/* Bed Transfer Modal (ADT Transfer) */}
      <Modal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="نقل المريض إلى سرير / جناح آخر (ADT Bed Transfer)"
        subtitle={
          activePatient && selectedBed
            ? `${activePatient.fullName} — السرير الحالي: ${selectedBed.bedNumber} (${selectedBed.wardName})`
            : ""
        }
      >
        <form onSubmit={handleTransferSubmit} className="space-y-4">
          <div>
            <label className={labelCls}>اختر السرير الجديد المتاح *</label>
            <select
              required
              value={transferTargetBedId}
              onChange={(e) => setTransferTargetBedId(e.target.value)}
              className={inputCls}
            >
              {availableBeds.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bedNumber} — {b.wardName} ({b.floor}) • {b.dailyRate.toLocaleString("en-US")}{" "}
                  {state.settings.currency}/يوم
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
            سيتم نقل ملف التنويم والجرعات (MAR) تلقائياً للسرير الجديد وتحويل السرير السابق لحالة{" "}
            <strong>تحت التعقيم</strong>.
          </p>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setTransferModalOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              <ArrowLeftRight className="w-4 h-4" />
              تأكيد نقل السرير
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Bed Modal directly on Bed Map */}
      <Modal
        open={addBedOpen}
        onClose={() => setAddBedOpen(false)}
        title="إضافة سرير جديد لخريطة الأقسام الداخلية"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newBedForm.bedNumber.trim()) return;
            addBed({
              bedNumber: newBedForm.bedNumber.trim().toUpperCase(),
              roomNumber: newBedForm.roomNumber.trim() || newBedForm.bedNumber.trim(),
              wardName: newBedForm.wardName.trim() || "الجناح الداخلي العام",
              wardType: newBedForm.wardType,
              floor: newBedForm.floor.trim() || "الدور الثالث",
              dailyRate: Number(newBedForm.dailyRate) || 950,
            });
            setAddBedOpen(false);
            setNewBedForm({
              bedNumber: "",
              roomNumber: "",
              wardName: "الجناح الداخلي العام",
              wardType: "general",
              floor: "الدور الثالث",
              dailyRate: 950,
            });
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>رقم / كود السرير *</label>
              <input
                required
                value={newBedForm.bedNumber}
                onChange={(e) => setNewBedForm({ ...newBedForm, bedNumber: e.target.value })}
                placeholder="مثال: G-305 أو ICU-04"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>رقم الغرفة</label>
              <input
                value={newBedForm.roomNumber}
                onChange={(e) => setNewBedForm({ ...newBedForm, roomNumber: e.target.value })}
                placeholder="305"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>اسم الجناح</label>
              <input
                value={newBedForm.wardName}
                onChange={(e) => setNewBedForm({ ...newBedForm, wardName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>نوع الجناح</label>
              <select
                value={newBedForm.wardType}
                onChange={(e) => setNewBedForm({ ...newBedForm, wardType: e.target.value as WardType })}
                className={inputCls}
              >
                <option value="general">داخلي عام (General)</option>
                <option value="private">غرفة خاصة (Private)</option>
                <option value="vip">جناح VIP</option>
                <option value="icu">العناية المركزة (ICU)</option>
                <option value="nicu">حضّانات الأطفال (NICU)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الدور</label>
              <input
                value={newBedForm.floor}
                onChange={(e) => setNewBedForm({ ...newBedForm, floor: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>التكلفة اليومية ({state.settings.currency}/يوم)</label>
              <input
                type="number"
                min={0}
                value={newBedForm.dailyRate}
                onChange={(e) => setNewBedForm({ ...newBedForm, dailyRate: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddBedOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              حفظ وإضافة السرير
            </button>
          </div>
        </form>
      </Modal>

      {/* Discharge Modal + A4 Printable Discharge Summary */}
      <Modal
        open={dischargeOpen}
        onClose={() => setDischargeOpen(false)}
        title="ملخص الخروج الطبي الرسمي (Discharge Summary — A4)"
        subtitle="يمكنك طباعة ملخص الخروج بحجم A4 ثم اعتماد إخلاء السرير وإصدار الفاتورة"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="no-print">
            <label className={labelCls}>ملخص الحالة وتوصيات الخروج (قابل للتعديل قبل الطباعة)</label>
            <textarea
              rows={3}
              value={dischargeSummary}
              onChange={(e) => setDischargeSummary(e.target.value)}
              className={inputCls}
            />
          </div>

          {activeAdmission && activePatient && selectedBed && (
            <OfficialHospitalForm
              settings={state.settings}
              titleAr="ملخص الخروج الطبي الرسمي"
              titleEn="INPATIENT DISCHARGE SUMMARY"
              formCode="F-AMN-024"
              patientName={activePatient.fullName}
              patientMrn={activePatient.mrn}
              originalCopyLabel="الأصل : بملف المريض الداخلي"
              patientCopyLabel="الصورة : تُسلّم للمريض عند الخروج"
              signatures={[
                {
                  titleEn: "Attending Physician",
                  titleAr: "الطبيب المعالج",
                  name: activeDoctor?.name ?? state.currentUser.name,
                  showTime: true,
                },
                {
                  titleEn: "Head Nurse / Ward",
                  titleAr: "رئيسة تمريض القسم",
                  showSignatureLine: true,
                },
                {
                  titleEn: "Medical Director",
                  titleAr: "المدير الطبي / الختم",
                  showTime: true,
                },
              ]}
            >
              {/* Dotted Demographics Box */}
              <div className="border-[1.5px] border-slate-900 p-3 space-y-2 text-[11px]">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold whitespace-nowrap">Admission No.:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center">
                      {activeAdmission.admissionNumber}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold whitespace-nowrap">Admission Date:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-bold text-center">
                      {activeAdmission.admissionDate}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold whitespace-nowrap">Ward / Bed:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-bold text-center">
                      {selectedBed.bedNumber} — {selectedBed.wardName}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold whitespace-nowrap">Sex / Age:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-bold text-center">
                      {activePatient.gender === "male" ? "Male" : "Female"}
                    </span>
                  </div>
                </div>
                <div className="flex items-baseline gap-2 pt-1">
                  <span className="font-bold whitespace-nowrap">Admission Diagnosis / التشخيص:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-bold">
                    {activeAdmission.diagnosis}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-bold whitespace-nowrap">Dietary Order / نظام التغذية:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 font-bold">
                    {activeAdmission.dietaryOrder ?? "وجبة عادية (Regular Diet)"}
                  </span>
                </div>
              </div>

              {/* Clinical Course & Discharge Recommendations */}
              <div className="border-[1.5px] border-slate-900 p-3 space-y-1.5 text-[11px]">
                <p className="font-black text-xs border-b border-slate-900 pb-1">
                  ملخص الإقامة وتوصيات الخروج والمتابعة (Hospital Course &amp; Discharge Plan)
                </p>
                <p className="leading-relaxed whitespace-pre-line font-medium pt-1">
                  {dischargeSummary}
                </p>
              </div>

              {/* MAR Medications Table */}
              {activeAdmission.marOrders.length > 0 && (
                <div>
                  <p className="font-black text-xs mb-1.5">
                    الأدوية والعلاجات المعطاة أثناء الإقامة (Medication Administration Record — MAR):
                  </p>
                  <table className="w-full text-right border-collapse border-[1.5px] border-slate-900 text-[11px]">
                    <thead>
                      <tr className="bg-slate-100 border-b-[1.5px] border-slate-900">
                        <th className="py-1.5 px-2.5 border-l border-slate-900 w-10 text-center">#</th>
                        <th className="py-1.5 px-2.5 border-l border-slate-900">اسم الدواء (Medication)</th>
                        <th className="py-1.5 px-2.5 border-l border-slate-900">الجرعة (Dose)</th>
                        <th className="py-1.5 px-2.5 text-center">مواعيد الإعطاء (Schedule)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeAdmission.marOrders.map((m, idx) => (
                        <tr key={m.id} className="border-b border-slate-400">
                          <td className="py-1.5 px-2.5 border-l border-slate-900 font-mono text-center">
                            {idx + 1}
                          </td>
                          <td className="py-1.5 px-2.5 border-l border-slate-900 font-bold" dir="ltr">
                            {m.drugName}
                          </td>
                          <td className="py-1.5 px-2.5 border-l border-slate-900 font-mono" dir="ltr">
                            {m.dose}
                          </td>
                          <td className="py-1.5 px-2.5 text-center font-mono">{m.scheduleTime}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </OfficialHospitalForm>
          )}

          <div className="flex flex-wrap justify-end gap-2 no-print">
            <button type="button" onClick={() => setDischargeOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="button" onClick={() => window.print()} className={btnSecondary}>
              <Printer className="w-4 h-4 text-teal-600" />
              طباعة ملخص الخروج (A4)
            </button>
            <button
              type="button"
              onClick={() => {
                if (!activeAdmission) return;
                dischargeAdmission(activeAdmission.id, dischargeSummary);
                setDischargeOpen(false);
              }}
              className={btnDanger}
            >
              <FileText className="w-4 h-4" />
              اعتماد الخروج وإصدار الفاتورة
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
