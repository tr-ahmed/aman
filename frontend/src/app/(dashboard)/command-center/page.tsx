"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BedDouble,
  Clock,
  Droplet,
  FlaskConical,
  Gauge,
  HeartPulse,
  Pill,
  Radio,
  ScanLine,
  Scissors,
  Siren,
  Sparkles,
  X,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import { scanHospitalDeteriorationRadar } from "@/utils/news2SepsisEngine";
import type { Bed } from "@/types/his";
import { Badge, Card, PageHeader, StatCard, btnPrimary, btnSecondary } from "@/components/ui/UiKit";

type FloorTab = "all" | "floor5" | "floor34" | "floor12" | "ground";

export default function HospitalCommandCenterPage() {
  const { state, notify } = useHis();
  const { flags, setFlag } = useFeatureFlags();
  const [floorFilter, setFloorFilter] = useState<FloorTab>("all");
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null);
  const [clockText, setClockText] = useState<string>(() =>
    new Date().toLocaleTimeString("ar-EG", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString("ar-EG", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 1. Live NEWS2 / Sepsis Radar across all admitted patients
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

  const radarByPatientId = useMemo(
    () => new Map(radarEntries.map((r) => [r.patientId, r])),
    [radarEntries]
  );

  // 2. Bed & OR Telemetry
  const icuBeds = state.beds.filter((b) => b.wardType === "icu" || b.wardType === "nicu");
  const ipdBeds = state.beds.filter((b) => b.wardType !== "icu" && b.wardType !== "nicu");
  const occupiedBeds = state.beds.filter((b) => b.status === "occupied").length;
  const occupancyPct = Math.round((occupiedBeds / Math.max(1, state.beds.length)) * 100);
  const activeSurgeries = state.surgeries.filter((s) => s.status === "in_progress");

  // 3. OPD Clinic Bottleneck & Estimated Wait Time Radar
  const clinicDepts = state.departments.filter((d) => d.type === "clinic");
  const clinicBottlenecks = useMemo(() => {
    return clinicDepts.map((dept) => {
      const waiting = state.appointments.filter(
        (a) =>
          a.departmentId === dept.id &&
          (a.status === "booked" || a.status === "arrived" || a.status === "triaged")
      );
      const inConsult = state.appointments.filter(
        (a) => a.departmentId === dept.id && a.status === "in_consultation"
      );
      const estWaitMin = waiting.length * 12 + (inConsult.length > 0 ? 8 : 0);
      const loadStatus: "smooth" | "moderate" | "bottleneck" =
        estWaitMin >= 30 || waiting.length >= 3
          ? "bottleneck"
          : estWaitMin >= 15 || waiting.length >= 2
            ? "moderate"
            : "smooth";
      return {
        dept,
        waitingCount: waiting.length,
        inConsultCount: inConsult.length,
        estWaitMin,
        loadStatus,
      };
    });
  }, [clinicDepts, state.appointments]);

  const avgWaitMin = Math.round(
    clinicBottlenecks.reduce((sum, c) => sum + c.estWaitMin, 0) /
      Math.max(1, clinicBottlenecks.length)
  );

  // 4. ER, Lab, Radiology, Blood Bank, Pharmacy Pressure
  const activeErCases = state.emergencyCases.filter(
    (e) => e.status !== "discharged" && e.status !== "admitted"
  );
  const statLabPending = state.labOrders.filter((l) => l.status !== "completed");
  const statRadPending = state.radiologyOrders.filter((r) => r.status !== "reported");
  const urgentBloodPending = state.bloodRequests.filter(
    (b) => b.status === "requested" || b.status === "cross_matched"
  );
  const pendingRx = state.dispenseOrders.filter((d) => d.status === "pending");
  const faultyEquipment = state.equipment.filter((eq) => eq.status === "faulty");

  // 5. Unified Critical Escalation Feed
  const criticalEscalations = useMemo(() => {
    const items: {
      id: string;
      severity: "critical" | "warning";
      tag: string;
      title: string;
      detail: string;
      href: string;
    }[] = [];

    radarEntries
      .filter((r) => r.evaluation.riskLevel === "high" || r.evaluation.sepsisSuspected)
      .forEach((r) =>
        items.push({
          id: `esc-news2-${r.id}`,
          severity: "critical",
          tag: `NEWS2: ${r.evaluation.totalScore}`,
          title: `تدهور حيوي حرج — ${r.patientName}`,
          detail: `${r.locationLabel}${r.evaluation.sepsisSuspected ? " • اشتباه Sepsis" : ""}`,
          href: r.href,
        })
      );

    activeErCases
      .filter((e) => e.triageLevel <= 2)
      .forEach((e) => {
        const p = state.patients.find((x) => x.id === e.patientId);
        items.push({
          id: `esc-er-${e.id}`,
          severity: "critical",
          tag: `ER ESI-${e.triageLevel}`,
          title: `طوارئ حرجة (${e.erNumber}) — ${p?.fullName ?? ""}`,
          detail: `${e.chiefComplaint} • ${e.bedNumber}`,
          href: "/emergency",
        });
      });

    statLabPending
      .filter((l) => l.priority === "stat" || l.priority === "urgent")
      .forEach((l) => {
        const p = state.patients.find((x) => x.id === l.patientId);
        items.push({
          id: `esc-lab-${l.id}`,
          severity: "warning",
          tag: "معمل STAT",
          title: `تحليل عاجل بانتظار الاعتماد (${l.orderNumber})`,
          detail: `${p?.fullName ?? ""} • ${l.tests.map((t) => t.testName).slice(0, 2).join("، ")}`,
          href: "/laboratory",
        });
      });

    statRadPending
      .filter((r) => r.priority === "stat" || r.priority === "urgent")
      .forEach((r) => {
        const p = state.patients.find((x) => x.id === r.patientId);
        items.push({
          id: `esc-rad-${r.id}`,
          severity: "warning",
          tag: `أشعة ${r.modality}`,
          title: `فحص أشعة عاجل (${r.orderNumber})`,
          detail: `${p?.fullName ?? ""} • ${r.studyName}`,
          href: "/radiology",
        });
      });

    urgentBloodPending.forEach((b) =>
      items.push({
        id: `esc-bb-${b.id}`,
        severity: "critical",
        tag: `بنك الدم ${b.bloodGroup}`,
        title: `طلب دم عاجل (${b.component})`,
        detail: `${b.departmentName} • ${b.unitsRequested} وحدة`,
        href: "/blood-bank",
      })
    );

    faultyEquipment.forEach((eq) =>
      items.push({
        id: `esc-eq-${eq.id}`,
        severity: "warning",
        tag: "صيانة أجهزة",
        title: `عطل جهاز طبي (${eq.assetCode})`,
        detail: `${eq.name} — ${eq.departmentName}`,
        href: "/assets",
      })
    );

    return items;
  }, [
    radarEntries,
    activeErCases,
    statLabPending,
    statRadPending,
    urgentBloodPending,
    faultyEquipment,
    state.patients,
  ]);

  // 6. Hospital Strain Index (0-100)
  const strainIndex = Math.min(
    100,
    Math.round(
      occupancyPct * 0.45 +
        Math.min(25, activeErCases.length * 8) +
        Math.min(15, criticalEscalations.filter((c) => c.severity === "critical").length * 5) +
        Math.min(15, Math.round(avgWaitMin / 2))
    )
  );
  const strainTone =
    strainIndex >= 75 ? "rose" : strainIndex >= 50 ? "amber" : "teal";
  const strainLabel =
    strainIndex >= 75 ? "ضغط تشغيلي مرتفع" : strainIndex >= 50 ? "تشغيل نشط متوازن" : "تشغيل سلس ومستقر";

  // Quick-inspect selected bed details
  const selectedBed = selectedBedId ? state.beds.find((b) => b.id === selectedBedId) : undefined;
  const selectedBedAdm = selectedBed?.currentAdmissionId
    ? state.admissions.find((a) => a.id === selectedBed.currentAdmissionId && a.status === "admitted")
    : undefined;
  const selectedBedPatient = selectedBedAdm
    ? state.patients.find((p) => p.id === selectedBedAdm.patientId)
    : undefined;
  const selectedBedRadar = selectedBedPatient
    ? radarByPatientId.get(selectedBedPatient.id)
    : undefined;

  const renderBedTile = (bed: Bed) => {
    const adm = bed.currentAdmissionId
      ? state.admissions.find((a) => a.id === bed.currentAdmissionId && a.status === "admitted")
      : undefined;
    const pat = adm ? state.patients.find((p) => p.id === adm.patientId) : undefined;
    const radar = pat ? radarByPatientId.get(pat.id) : undefined;
    const isCritical =
      radar && (radar.evaluation.riskLevel === "high" || radar.evaluation.sepsisSuspected);
    const isSelected = selectedBedId === bed.id;

    const tileStyle =
      bed.status === "occupied"
        ? isCritical
          ? "bg-rose-50/90 dark:bg-rose-950/50 border-rose-400 dark:border-rose-700"
          : "bg-teal-50/80 dark:bg-teal-950/40 border-teal-300 dark:border-teal-800"
        : bed.status === "available"
          ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900"
          : bed.status === "cleaning"
            ? "bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800"
            : "bg-slate-100/80 dark:bg-slate-800/70 border-slate-300 dark:border-slate-700";

    const isCriticalUnit = bed.wardType === "icu" || bed.wardType === "nicu";
    const isOccupied = bed.status === "occupied";
    const bedImgSrc = isCriticalUnit
      ? isOccupied
        ? "/beds/bed-icu-occupied.png"
        : "/beds/bed-icu.png"
      : isOccupied
      ? "/beds/bed-standard-occupied.png"
      : "/beds/bed-standard.png";
    const imgFilter =
      bed.status === "maintenance"
        ? "grayscale opacity-70"
        : bed.status === "cleaning"
        ? "saturate-75"
        : "";

    return (
      <button
        key={bed.id}
        type="button"
        onClick={() => setSelectedBedId(bed.id)}
        className={`group relative p-3 rounded-2xl border-2 text-right transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${tileStyle} ${
          isSelected ? "ring-2 ring-teal-500 ring-offset-2 dark:ring-offset-slate-900" : ""
        }`}
      >
        {isCritical && (
          <span className="absolute top-2 left-2 w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
        )}
        <div className="flex items-center justify-between gap-1">
          <span className="font-mono text-xs font-black text-slate-900 dark:text-white">
            {bed.bedNumber}
          </span>
          {radar ? (
            <span
              className={`text-[10px] font-black px-1.5 py-0.5 rounded-full tabular-nums ${
                isCritical
                  ? "bg-rose-600 text-white"
                  : radar.evaluation.totalScore >= 4
                    ? "bg-amber-500 text-white"
                    : "bg-emerald-600 text-white"
              }`}
            >
              N2: {radar.evaluation.totalScore}
            </span>
          ) : (
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
              {bed.status === "available"
                ? "متاح"
                : bed.status === "cleaning"
                  ? "تعقيم"
                  : bed.status === "maintenance"
                    ? "صيانة"
                    : "مشغول"}
            </span>
          )}
        </div>

        {/* Transparent Realistic Bed Cutout */}
        <div className="h-16 my-1.5 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bedImgSrc}
            alt={bed.wardName}
            className={`max-h-full max-w-full object-contain drop-shadow-[0_6px_8px_rgba(15,23,42,0.16)] transition-transform duration-300 group-hover:scale-105 ${imgFilter}`}
          />
        </div>

        <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
          {pat ? pat.fullName : bed.wardName}
        </p>
        {adm?.icuMetrics ? (
          <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            SpO2 {adm.icuMetrics.spO2}% • HR {adm.icuMetrics.heartRate}
          </p>
        ) : (
          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
            غرفة {bed.roomNumber}
          </p>
        )}
      </button>
    );
  };

  if (!flags.commandCenterTwin) {
    return (
      <div className="max-w-lg mx-auto mt-14 rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 p-8 text-center shadow-sm space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center mx-auto">
          <Radio className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">
          ميزة مركز القيادة الحي (Digital Twin) موقوفة حالياً
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          تم إيقاف هذه الميزة من مركز التحكم في المزايا المتقدمة. يمكنك إعادة تشغيلها فوراً بضغطة زر.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setFlag("commandCenterTwin", true)}
            className={btnPrimary}
          >
            تشغيل مركز القيادة الحي الآن
          </button>
          <Link href="/settings" className={btnSecondary}>
            مركز التحكم في المزايا
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="مركز القيادة الحي للمستشفى (Hospital Command Center — Digital Twin)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white dark:bg-slate-900 ring-1 ring-teal-100 dark:ring-slate-800 shadow-xs text-xs font-extrabold text-slate-700 dark:text-slate-200">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>بث حي</span>
              <span className="font-mono text-teal-700 dark:text-teal-400" dir="ltr">
                {clockText}
              </span>
            </div>
            <Link href="/queue-display" className={btnSecondary}>
              شاشة النداء TV
            </Link>
            <button
              type="button"
              onClick={() =>
                notify(
                  "success",
                  "تحديث التوأم الرقمي للمستشفى",
                  `مؤشر الضغط التشغيلي ${strainIndex}% • إشغال الأسرة ${occupancyPct}% • ${criticalEscalations.length} تنبيهات نشطة.`
                )
              }
              className={btnPrimary}
            >
              <Radio className="w-4 h-4" />
              مزامنة فورية
            </button>
          </div>
        }
      />

      {/* Executive Command KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="مؤشر الضغط التشغيلي (Strain Index)"
          value={`${strainIndex}%`}
          subtitle={strainLabel}
          icon={Gauge}
          tone={strainTone}
        />
        <StatCard
          title="إشغال الأسرة والعمليات"
          value={`${occupancyPct}%`}
          subtitle={`${occupiedBeds}/${state.beds.length} سرير • ${activeSurgeries.length} عملية جارية الآن`}
          icon={BedDouble}
          tone="sky"
        />
        <StatCard
          title="متوسط وقت الانتظار بالعيادات"
          value={`${avgWaitMin} دقيقة`}
          subtitle={`${clinicBottlenecks.filter((c) => c.loadStatus === "bottleneck").length} عيادة بها تكدس طابور`}
          icon={Clock}
          tone={avgWaitMin >= 25 ? "amber" : "emerald"}
        />
        <StatCard
          title="تصعيدات حرجة تتطلب تدخل"
          value={criticalEscalations.length}
          subtitle="NEWS2 + طوارئ + معمل STAT + بنك الدم"
          icon={Siren}
          tone={criticalEscalations.length > 0 ? "rose" : "emerald"}
        />
      </div>

      {/* Floor Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: "all", label: "كل أدوار المستشفى (Digital Twin)" },
          { id: "floor5", label: "الدور الخامس — العناية ICU والعمليات OR" },
          { id: "floor34", label: "الأدوار 3 و 4 — الأقسام الداخلية" },
          { id: "floor12", label: "الأدوار 1 و 2 — العيادات والطوابير" },
          { id: "ground", label: "الدور الأرضي — الطوارئ والتشخيص" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFloorFilter(tab.id as FloorTab)}
            className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
              floorFilter === tab.id
                ? "bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0f766e] text-white shadow-md shadow-teal-600/30"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 ring-1 ring-teal-100/90 dark:ring-slate-800 hover:ring-teal-400"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Command Grid: Digital Twin Floor Map (8 cols) + Live Escalation Feed (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* Selected Bed Quick-Inspect Telemetry Card */}
          {selectedBed && (
            <div className="p-4 rounded-[22px] bg-gradient-to-l from-teal-50/90 via-white to-white dark:from-teal-950/40 dark:via-slate-900 dark:to-slate-900 border-2 border-teal-300 dark:border-teal-800 shadow-md flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="teal">معاينة فورية — سرير {selectedBed.bedNumber}</Badge>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {selectedBed.wardName} • {selectedBed.floor}
                  </span>
                </div>
                {selectedBedPatient ? (
                  <p className="text-sm font-black text-slate-900 dark:text-white">
                    {selectedBedPatient.fullName} ({selectedBedPatient.mrn}) —{" "}
                    <span className="text-teal-700 dark:text-teal-400 font-bold">
                      {selectedBedAdm?.diagnosis}
                    </span>
                  </p>
                ) : (
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                    السرير حالياً: {selectedBed.status === "available" ? "متاح وجاهز للتنويم الفوري" : selectedBed.status === "cleaning" ? "تحت التعقيم" : "تحت الصيانة"}
                  </p>
                )}
                {selectedBedRadar && (
                  <p className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    مؤشر NEWS2: {selectedBedRadar.evaluation.totalScore}/20 •{" "}
                    {selectedBedRadar.evaluation.riskLabelAr}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={selectedBed.wardType === "icu" || selectedBed.wardType === "nicu" ? "/icu" : "/inpatient"}
                  className={btnPrimary}
                >
                  فتح ملف القسم
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedBedId(null)}
                  className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* FLOOR 5: ICU & OPERATING ROOMS */}
          {(floorFilter === "all" || floorFilter === "floor5") && (
            <Card
              title="الدور الخامس — العناية المركزة (ICU / NICU) وغرف العمليات (OR)"
              action={
                <div className="flex items-center gap-2">
                  <Link href="/icu" className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline">
                    العناية ICU ←
                  </Link>
                  <Link href="/surgery" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                    العمليات OR ←
                  </Link>
                </div>
              }
            >
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-rose-500" />
                    خريطة أسرة العناية المركزة والحضّانات ({icuBeds.length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {icuBeds.map(renderBedTile)}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                    <Scissors className="w-4 h-4 text-indigo-500" />
                    غرف العمليات الجراحية اليوم ({state.surgeries.length} عمليات)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {state.surgeries.map((s) => {
                      const pat = state.patients.find((p) => p.id === s.patientId);
                      const isLive = s.status === "in_progress";
                      return (
                        <Link
                          key={s.id}
                          href="/surgery"
                          className={`p-3 rounded-2xl border flex items-center justify-between gap-2 transition hover:border-teal-400 ${
                            isLive
                              ? "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-800"
                              : "bg-slate-50/80 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                              {s.orRoom} — {s.procedureName}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {pat?.fullName} • {s.scheduledTime}
                            </p>
                          </div>
                          <Badge variant={isLive ? "rose" : s.status === "completed" ? "emerald" : "amber"}>
                            {isLive ? "جارية الآن" : s.status === "completed" ? "مكتملة" : "مجدولة"}
                          </Badge>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* FLOORS 3 & 4: INPATIENT WARDS */}
          {(floorFilter === "all" || floorFilter === "floor34") && (
            <Card
              title="الأدوار الثالث والرابع — خريطة الأقسام الداخلية والأجنحة (IPD)"
              subtitle={`إجمالي ${ipdBeds.length} سرير داخلي — ألوان حية لحالة الإشغال والتعقيم`}
              action={
                <Link href="/inpatient" className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline">
                  إدارة التنويم ←
                </Link>
              }
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {ipdBeds.map(renderBedTile)}
              </div>
            </Card>
          )}

          {/* FLOORS 1 & 2: OPD CLINICS & BOTTLENECK RADAR */}
          {(floorFilter === "all" || floorFilter === "floor12") && (
            <Card
              title="الأدوار الأول والثاني — رادار اختناق طوابير العيادات الخارجية (OPD Wait Radar)"
              action={
                <Link href="/clinics" className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline">
                  شاشة العيادات ←
                </Link>
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {clinicBottlenecks.map((c) => (
                  <Link
                    key={c.dept.id}
                    href="/clinics"
                    className={`p-3.5 rounded-2xl border transition hover:-translate-y-0.5 ${
                      c.loadStatus === "bottleneck"
                        ? "bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
                        : c.loadStatus === "moderate"
                          ? "bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800"
                          : "bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                          {c.dept.nameAr}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {c.dept.headDoctorName} • {c.dept.floor}
                        </p>
                      </div>
                      <Badge
                        variant={
                          c.loadStatus === "bottleneck"
                            ? "rose"
                            : c.loadStatus === "moderate"
                              ? "amber"
                              : "emerald"
                        }
                      >
                        {c.loadStatus === "bottleneck"
                          ? "اختناق!"
                          : c.loadStatus === "moderate"
                            ? "متوسط"
                            : "سلس"}
                      </Badge>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px] font-bold pt-2 border-t border-slate-200/60 dark:border-slate-700/70">
                      <span className="text-slate-600 dark:text-slate-300">
                        بالانتظار: <strong className="font-mono">{c.waitingCount}</strong>
                      </span>
                      <span className="text-teal-700 dark:text-teal-400 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />~{c.estWaitMin} دقيقة
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {/* GROUND FLOOR: ER, LAB, RADIOLOGY, BLOOD BANK, PHARMACY */}
          {(floorFilter === "all" || floorFilter === "ground") && (
            <Card
              title="الدور الأرضي — الطوارئ والتشخيص والدواء (ER • LIS • RIS • Blood • Pharmacy)"
            >
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <Link
                  href="/emergency"
                  className="p-3.5 rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-center hover:border-rose-400 transition"
                >
                  <Siren className="w-5 h-5 text-rose-600 dark:text-rose-400 mx-auto" />
                  <p className="text-lg font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                    {activeErCases.length}
                  </p>
                  <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">طوارئ نشطة</p>
                </Link>
                <Link
                  href="/laboratory"
                  className="p-3.5 rounded-2xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-center hover:border-sky-400 transition"
                >
                  <FlaskConical className="w-5 h-5 text-sky-600 dark:text-sky-400 mx-auto" />
                  <p className="text-lg font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                    {statLabPending.length}
                  </p>
                  <p className="text-[11px] font-bold text-sky-700 dark:text-sky-300">طلبات معمل</p>
                </Link>
                <Link
                  href="/radiology"
                  className="p-3.5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-center hover:border-indigo-400 transition"
                >
                  <ScanLine className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mx-auto" />
                  <p className="text-lg font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                    {statRadPending.length}
                  </p>
                  <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">فحوصات أشعة</p>
                </Link>
                <Link
                  href="/blood-bank"
                  className="p-3.5 rounded-2xl bg-red-50/80 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-center hover:border-red-400 transition"
                >
                  <Droplet className="w-5 h-5 text-red-600 dark:text-red-400 mx-auto" />
                  <p className="text-lg font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                    {urgentBloodPending.length}
                  </p>
                  <p className="text-[11px] font-bold text-red-700 dark:text-red-300">طلبات دم</p>
                </Link>
                <Link
                  href="/pharmacy"
                  className="p-3.5 rounded-2xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-center hover:border-teal-400 transition"
                >
                  <Pill className="w-5 h-5 text-teal-600 dark:text-teal-400 mx-auto" />
                  <p className="text-lg font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                    {pendingRx.length}
                  </p>
                  <p className="text-[11px] font-bold text-teal-700 dark:text-teal-300">روشتات للصرف</p>
                </Link>
              </div>
            </Card>
          )}
        </div>

        {/* Right Command Column: Live Critical Escalation Feed */}
        <div className="xl:col-span-4 space-y-5">
          <Card
            title="غرفة التصعيد والتنبيهات الحرجة (Live Escalation Feed)"
            subtitle={`${criticalEscalations.length} حدث حي يتطلب متابعة قيادية`}
          >
            <div className="space-y-2.5">
              {criticalEscalations.length === 0 ? (
                <div className="py-8 text-center text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <Sparkles className="w-6 h-6 mx-auto mb-2" />
                  جميع أقسام المستشفى تعمل باستقرار تام بدون تصعيدات حرجة.
                </div>
              ) : (
                criticalEscalations.map((ev) => (
                  <Link
                    key={ev.id}
                    href={ev.href}
                    className={`block p-3.5 rounded-2xl border transition hover:-translate-y-0.5 ${
                      ev.severity === "critical"
                        ? "bg-rose-50/90 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
                        : "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          ev.severity === "critical"
                            ? "bg-rose-600 text-white"
                            : "bg-amber-500 text-white"
                        }`}
                      >
                        {ev.tag}
                      </span>
                      <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                      {ev.detail}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </Card>

          <Card title="دليل ألوان التوأم الرقمي (Map Legend)">
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <div className="flex items-center gap-2 p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300">
                <span className="w-3 h-3 rounded-full bg-rose-600 animate-pulse" />
                حرج / NEWS2 ≥ 7
              </div>
              <div className="flex items-center gap-2 p-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300">
                <span className="w-3 h-3 rounded-full bg-teal-500" />
                مشغول ومستقر
              </div>
              <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300">
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                متاح للتنويم
              </div>
              <div className="flex items-center gap-2 p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300">
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                تعقيم / تكدس متوسط
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
