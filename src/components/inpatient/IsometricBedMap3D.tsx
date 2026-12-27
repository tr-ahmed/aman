"use client";

import React, { useState } from "react";
import {
  Activity,
  Box,
  Building2,
  Crown,
  Eye,
  HeartPulse,
  Layers,
  Pill,
  Plus,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import type { Bed, InpatientAdmission, Patient } from "@/types/his";
import { Badge } from "@/components/ui/UiKit";

export interface FloorBedGroup {
  floor: string;
  beds: Bed[];
  occupied: number;
  bor: number;
}

type CameraPreset = "isometric" | "elevated" | "flat3d";

/**
 * Hand-crafted 3D Isometric Hospital Bed SVG with extruded base, mattress,
 * pillow, side-rails, dynamic status blanket, and bedside ICU vital monitor.
 */
function Bed3DSculpture({
  status,
  wardType,
  isSelected,
}: {
  status: Bed["status"];
  wardType: Bed["wardType"];
  isSelected: boolean;
}) {
  const palette = {
    occupied: {
      blanketTop: "#0d9488",
      blanketSide: "#0f766e",
      blanketFront: "#115e59",
      glow: "#14b8a6",
      monitorScreen: "#022c22",
      wave: "#34d399",
    },
    available: {
      blanketTop: "#10b981",
      blanketSide: "#059669",
      blanketFront: "#047857",
      glow: "#34d399",
      monitorScreen: "#0f172a",
      wave: "#64748b",
    },
    cleaning: {
      blanketTop: "#f59e0b",
      blanketSide: "#d97706",
      blanketFront: "#b45309",
      glow: "#fbbf24",
      monitorScreen: "#1e293b",
      wave: "#fbbf24",
    },
    maintenance: {
      blanketTop: "#94a3b8",
      blanketSide: "#64748b",
      blanketFront: "#475569",
      glow: "#94a3b8",
      monitorScreen: "#1e293b",
      wave: "#94a3b8",
    },
  }[status];

  const isCriticalUnit = wardType === "icu" || wardType === "nicu";
  const isVip = wardType === "vip";

  return (
    <svg
      viewBox="0 0 180 112"
      className={`w-full h-24 drop-shadow-md transition-transform duration-300 ${
        isSelected ? "scale-105" : "group-hover:scale-105"
      }`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`floor-${status}-${wardType}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isVip ? "#fef3c7" : "#f1f5f9"} stopOpacity="0.95" />
          <stop offset="100%" stopColor={isVip ? "#fde68a" : "#e2e8f0"} stopOpacity="0.85" />
        </linearGradient>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#0f172a" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* Extruded Isometric Room Tile Floor */}
      <g filter="url(#softShadow)">
        {/* Floor Top */}
        <polygon
          points="90,14 166,48 90,84 14,48"
          fill={`url(#floor-${status}-${wardType})`}
          stroke={isSelected ? "#0d9488" : isVip ? "#d97706" : "#cbd5e1"}
          strokeWidth={isSelected ? "2.4" : "1.2"}
        />
        {/* Floor Extruded Left Slab */}
        <polygon points="14,48 90,84 90,94 14,58" fill="#cbd5e1" />
        {/* Floor Extruded Right Slab */}
        <polygon points="166,48 90,84 90,94 166,58" fill="#94a3b8" />
      </g>

      {/* Bed Shadow on Floor */}
      <ellipse cx="90" cy="60" rx="44" ry="18" fill="#0f172a" opacity="0.12" />

      {/* 3D Bedside Vital Monitor Stand (for ICU/NICU or Occupied beds) */}
      {(isCriticalUnit || status === "occupied") && (
        <g transform="translate(120, 14)">
          {/* Stand pole */}
          <line x1="14" y1="22" x2="14" y2="38" stroke="#475569" strokeWidth="2.5" />
          <ellipse cx="14" cy="39" rx="7" ry="3" fill="#64748b" />
          {/* Monitor Casing 3D */}
          <polygon points="2,6 26,0 28,16 4,22" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
          <polygon points="4,8 24,3 25,15 5,19" fill={palette.monitorScreen} />
          {/* ECG Waveform */}
          <polyline
            points="6,14 10,13 12,9 14,16 17,11 23,10"
            fill="none"
            stroke={palette.wave}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {status === "occupied" && (
            <circle cx="22" cy="6" r="1.8" fill="#22c55e" className="animate-pulse" />
          )}
        </g>
      )}

      {/* 3D Hospital Bed Frame & Legs */}
      <g>
        {/* Back/Front Steel Legs */}
        <line x1="56" y1="54" x2="56" y2="68" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        <line x1="126" y1="42" x2="126" y2="56" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        <line x1="90" y1="70" x2="90" y2="83" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />

        {/* Metallic Base Chassis */}
        <polygon points="50,48 92,29 130,46 88,66" fill="#64748b" />
        <polygon points="50,48 88,66 88,71 50,53" fill="#475569" />
        <polygon points="130,46 88,66 88,71 130,51" fill="#334155" />

        {/* Headboard (Extruded 3D Panel at top-left) */}
        <polygon points="50,32 92,13 94,29 52,48" fill={isVip ? "#b45309" : "#334155"} />
        <polygon points="48,33 50,32 52,48 50,49" fill="#1e293b" />

        {/* White Medical Mattress (Top + Sides) */}
        <polygon points="54,44 92,27 126,43 88,60" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.8" />
        <polygon points="54,44 88,60 88,65 54,49" fill="#e2e8f0" />
        <polygon points="126,43 88,60 88,65 126,48" fill="#cbd5e1" />

        {/* 3D Pillow */}
        <polygon
          points="62,40 84,30 96,36 74,46"
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth="0.9"
        />
        <polygon points="62,40 74,46 74,49 62,43" fill="#e2e8f0" />

        {/* Status-Colored 3D Blanket / Duvet (draped over lower 2/3 of mattress) */}
        <polygon points="73,47 104,33 127,44 96,58" fill={palette.blanketTop} />
        <polygon points="73,47 96,58 96,64 73,53" fill={palette.blanketSide} />
        <polygon points="127,44 96,58 96,64 127,50" fill={palette.blanketFront} />

        {/* Folded white sheet trim */}
        <polygon points="71,46 102,32 106,34 75,48" fill="#f8fafc" />

        {/* Patient Silhouette Indicator if Occupied */}
        {status === "occupied" && (
          <g>
            <ellipse cx="78" cy="39" rx="5.5" ry="4.2" fill="#fed7aa" stroke="#ea580c" strokeWidth="0.6" />
            <path d="M74,37 Q78,33 83,37" fill="#334155" />
          </g>
        )}

        {/* Footboard & Side Safety Rail */}
        <polygon points="88,61 128,43 128,51 88,69" fill="#475569" opacity="0.85" />
        <line
          x1="60"
          y1="49"
          x2="86"
          y2="61"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function IsometricBedMap3D({
  floors,
  admissions,
  patients,
  currency,
  selectedBedId,
  onSelectBed,
  onAdmitBed,
  onMarkAvailable,
  onDeleteBed,
}: {
  floors: FloorBedGroup[];
  admissions: InpatientAdmission[];
  patients: Patient[];
  currency: string;
  selectedBedId: string;
  onSelectBed: (bedId: string) => void;
  onAdmitBed: (bed: Bed) => void;
  onMarkAvailable: (bedId: string) => void;
  onDeleteBed: (bedId: string) => void;
}) {
  const [camera, setCamera] = useState<CameraPreset>("isometric");
  const [activeFloor, setActiveFloor] = useState<string>("all");

  const visibleFloors =
    activeFloor === "all" ? floors : floors.filter((f) => f.floor === activeFloor);

  const stageTransform =
    camera === "isometric"
      ? "perspective(1400px) rotateX(18deg) rotateY(-4deg)"
      : camera === "elevated"
      ? "perspective(1400px) rotateX(28deg) rotateY(0deg)"
      : "perspective(1400px) rotateX(6deg) rotateY(0deg)";

  const statusMeta: Record<
    Bed["status"],
    { label: string; badge: "emerald" | "teal" | "amber" | "slate"; ring: string }
  > = {
    available: { label: "متاح", badge: "emerald", ring: "border-emerald-300 dark:border-emerald-800" },
    occupied: { label: "مشغول", badge: "teal", ring: "border-teal-400 dark:border-teal-700" },
    cleaning: { label: "تعقيم", badge: "amber", ring: "border-amber-300 dark:border-amber-800" },
    maintenance: { label: "صيانة", badge: "slate", ring: "border-slate-300 dark:border-slate-700" },
  };

  return (
    <div className="space-y-4">
      {/* 3D Controls & Floor Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
        {/* Floor Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-slate-500 dark:text-slate-400 ml-1">
            <Layers className="w-3.5 h-3.5 text-teal-600" />
            الأدوار:
          </span>
          <button
            type="button"
            onClick={() => setActiveFloor("all")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
              activeFloor === "all"
                ? "bg-teal-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            }`}
          >
            كل الأدوار ({floors.length})
          </button>
          {floors.map((fg) => (
            <button
              key={fg.floor}
              type="button"
              onClick={() => setActiveFloor(fg.floor)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                activeFloor === fg.floor
                  ? "bg-teal-600 text-white shadow-xs"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400"
              }`}
            >
              {fg.floor} ({fg.occupied}/{fg.beds.length})
            </button>
          ))}
        </div>

        {/* 3D Camera Angle Selector */}
        <div className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5">
          {[
            { id: "isometric" as const, label: "3D مائل", icon: Box },
            { id: "elevated" as const, label: "منظور علوي", icon: Eye },
            { id: "flat3d" as const, label: "مباشر", icon: Building2 },
          ].map((cam) => {
            const Icon = cam.icon;
            return (
              <button
                key={cam.id}
                type="button"
                onClick={() => setCamera(cam.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  camera === cam.id
                    ? "bg-slate-900 dark:bg-teal-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-3 h-3" />
                {cam.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D Architectural Floorplates */}
      <div className="space-y-6">
        {visibleFloors.map((floorGroup) => {
          const isIcuFloor =
            floorGroup.floor.includes("9") ||
            floorGroup.floor.includes("التاسع") ||
            floorGroup.beds.some((b) => b.wardType === "icu" || b.wardType === "nicu");

          return (
            <div
              key={floorGroup.floor}
              className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-gradient-to-b from-slate-50/90 via-white to-slate-100/80 dark:from-slate-900 dark:via-slate-900/95 dark:to-slate-950 p-4 overflow-hidden"
            >
              {/* Floor Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      isIcuFloor
                        ? "bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400"
                        : "bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400"
                    }`}
                  >
                    {isIcuFloor ? (
                      <HeartPulse className="w-4 h-4" />
                    ) : (
                      <Building2 className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100">
                      {floorGroup.floor}
                      {isIcuFloor && (
                        <span className="mr-2 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300">
                          مراقبة حرجة ICU/NICU
                        </span>
                      )}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {floorGroup.occupied} مشغول من أصل {floorGroup.beds.length} سرير • نسبة
                      الإشغال {floorGroup.bor}%
                    </p>
                  </div>
                </div>

                {/* Live Occupancy Gauge */}
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        floorGroup.bor >= 80
                          ? "bg-rose-500"
                          : floorGroup.bor >= 50
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${floorGroup.bor}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs font-black text-slate-700 dark:text-slate-200">
                    {floorGroup.bor}%
                  </span>
                </div>
              </div>

              {/* 3D Extruded Floorplate Stage */}
              <div className="py-2 px-1">
                <div
                  className="transition-transform duration-500 ease-out rounded-2xl border-2 border-slate-300/80 dark:border-slate-700/80 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] p-3.5 shadow-[0_14px_0_0_rgba(148,163,184,0.35),0_22px_30px_-8px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_0_0_rgba(30,41,59,0.9),0_22px_30px_-8px_rgba(0,0,0,0.65)]"
                  style={{
                    transform: stageTransform,
                    transformStyle: "preserve-3d",
                  }}
                >
                  {/* Nursing Station Corridor Banner */}
                  <div className="mb-3 px-3 py-1 rounded-lg bg-slate-900/90 dark:bg-slate-800/90 text-white text-[10px] font-bold flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Activity className="w-3 h-3 text-teal-400" />
                      محطة التمريض والممر الرئيسي — {floorGroup.floor}
                    </span>
                    <span className="font-mono text-teal-300">3D LIVE FLOORPLAN</span>
                  </div>

                  {/* 3D Isometric Bed Rooms Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {floorGroup.beds.map((bed) => {
                      const st = statusMeta[bed.status];
                      const adm = bed.currentAdmissionId
                        ? admissions.find((a) => a.id === bed.currentAdmissionId)
                        : undefined;
                      const pat = adm ? patients.find((p) => p.id === adm.patientId) : undefined;
                      const pendingMarCount = adm
                        ? adm.marOrders.filter((m) => !m.administered).length
                        : 0;
                      const isSelected = bed.id === selectedBedId;

                      return (
                        <div
                          key={bed.id}
                          onClick={() => onSelectBed(bed.id)}
                          className={`group relative rounded-2xl border-2 p-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs transition-all duration-300 cursor-pointer hover:-translate-y-1.5 hover:shadow-xl ${
                            st.ring
                          } ${
                            isSelected
                              ? "ring-2 ring-teal-500 ring-offset-2 dark:ring-offset-slate-900 shadow-lg -translate-y-1"
                              : "shadow-sm"
                          }`}
                        >
                          {/* Top Room Header */}
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-mono font-black text-xs px-2 py-0.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white">
                                {bed.bedNumber}
                              </span>
                              {bed.wardType === "vip" && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/70 px-1.5 py-0.5 rounded-md">
                                  <Crown className="w-3 h-3" />
                                  VIP
                                </span>
                              )}
                              {(bed.wardType === "icu" || bed.wardType === "nicu") && (
                                <span className="text-[10px] font-black text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 px-1.5 py-0.5 rounded-md">
                                  {bed.wardType.toUpperCase()}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <Badge variant={st.badge}>{st.label}</Badge>
                              {bed.status !== "occupied" && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteBed(bed.id);
                                  }}
                                  title="حذف السرير"
                                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* 3D Isometric Bed Sculpture */}
                          <div className="my-1">
                            <Bed3DSculpture
                              status={bed.status}
                              wardType={bed.wardType}
                              isSelected={isSelected}
                            />
                          </div>

                          {/* Room Metadata & Patient Info */}
                          <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold text-slate-600 dark:text-slate-300 truncate">
                                غرفة {bed.roomNumber} • {bed.wardName}
                              </span>
                              <span className="font-mono font-bold text-slate-500 shrink-0">
                                {bed.dailyRate.toLocaleString("en-US")} {currency}
                              </span>
                            </div>

                            {pat ? (
                              <div className="p-2 rounded-xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200/70 dark:border-teal-800/70 space-y-1">
                                <p className="text-xs font-black text-teal-950 dark:text-teal-200 truncate">
                                  {pat.fullName}
                                </p>
                                <p className="text-[10.5px] text-teal-800 dark:text-teal-300 truncate">
                                  {adm?.diagnosis}
                                </p>
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {adm?.icuMetrics && (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 text-emerald-400">
                                      HR {adm.icuMetrics.heartRate} • SpO2 {adm.icuMetrics.spO2}%
                                    </span>
                                  )}
                                  {pendingMarCount > 0 && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300">
                                      <Pill className="w-2.5 h-2.5" />
                                      {pendingMarCount} جرعة
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : bed.status === "available" ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAdmitBed(bed);
                                }}
                                className="w-full py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 transition cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                تنويم مريض بهذا السرير
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMarkAvailable(bed.id);
                                }}
                                className="w-full py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/40 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1 transition cursor-pointer"
                              >
                                {bed.status === "cleaning" ? (
                                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                ) : (
                                  <Wrench className="w-3.5 h-3.5 text-slate-500" />
                                )}
                                تأكيد الجاهزية (متاح الآن)
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
