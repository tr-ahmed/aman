"use client";

import React, { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Crown,
  HeartPulse,
  Layers,
  Pill,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
  Wrench,
} from "lucide-react";
import type { Bed, InpatientAdmission, Patient } from "@/types/his";

export interface FloorBedGroup {
  floor: string;
  beds: Bed[];
  occupied: number;
  bor: number;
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
  const [activeFloor, setActiveFloor] = useState<string>("all");

  const visibleFloors =
    activeFloor === "all" ? floors : floors.filter((f) => f.floor === activeFloor);

  const statusMeta: Record<
    Bed["status"],
    {
      label: string;
      pillCls: string;
      dotCls: string;
      borderCls: string;
      stageBg: string;
      imgFilter: string;
    }
  > = {
    available: {
      label: "متاح للتنويم",
      pillCls: "bg-emerald-600 text-white",
      dotCls: "bg-emerald-200",
      borderCls: "border-emerald-200 dark:border-emerald-900/70 hover:border-emerald-400",
      stageBg: "from-emerald-50/70 via-white to-emerald-50/30 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900",
      imgFilter: "",
    },
    occupied: {
      label: "مشغول",
      pillCls: "bg-teal-700 text-white",
      dotCls: "bg-teal-200 animate-pulse",
      borderCls: "border-teal-300 dark:border-teal-800 hover:border-teal-500",
      stageBg: "from-teal-50/80 via-white to-sky-50/30 dark:from-teal-950/35 dark:via-slate-900 dark:to-slate-900",
      imgFilter: "",
    },
    cleaning: {
      label: "تحت التعقيم",
      pillCls: "bg-amber-500 text-white",
      dotCls: "bg-amber-100",
      borderCls: "border-amber-200 dark:border-amber-900/70 hover:border-amber-400",
      stageBg: "from-amber-50/70 via-white to-amber-50/20 dark:from-amber-950/25 dark:via-slate-900 dark:to-slate-900",
      imgFilter: "saturate-75",
    },
    maintenance: {
      label: "صيانة",
      pillCls: "bg-slate-600 text-white",
      dotCls: "bg-slate-200",
      borderCls: "border-slate-200 dark:border-slate-700 hover:border-slate-400",
      stageBg: "from-slate-100/80 via-white to-slate-50 dark:from-slate-800/50 dark:via-slate-900 dark:to-slate-900",
      imgFilter: "grayscale opacity-75",
    },
  };

  return (
    <div className="space-y-4">
      {/* Clean Floor Tabs Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-slate-500 dark:text-slate-400 px-1.5">
          <Layers className="w-3.5 h-3.5 text-teal-600" />
          الأدوار:
        </span>
        <button
          type="button"
          onClick={() => setActiveFloor("all")}
          className={`px-3 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
            activeFloor === "all"
              ? "bg-teal-600 text-white shadow-xs"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400"
          }`}
        >
          كل الأدوار ({floors.length})
        </button>
        {floors.map((fg) => (
          <button
            key={fg.floor}
            type="button"
            onClick={() => setActiveFloor(fg.floor)}
            className={`px-3 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
              activeFloor === fg.floor
                ? "bg-teal-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400"
            }`}
          >
            {fg.floor} ({fg.occupied}/{fg.beds.length})
          </button>
        ))}
      </div>

      {/* Modern Visual Floor Sections */}
      <div className="space-y-5">
        {visibleFloors.map((floorGroup) => {
          const isIcuFloor =
            floorGroup.floor.includes("9") ||
            floorGroup.floor.includes("التاسع") ||
            floorGroup.beds.some((b) => b.wardType === "icu" || b.wardType === "nicu");

          return (
            <div key={floorGroup.floor} className="space-y-3">
              {/* Floor Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      isIcuFloor
                        ? "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900"
                        : "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-900"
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
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {floorGroup.occupied} مشغول • {floorGroup.beds.length - floorGroup.occupied} متاح/تجهيز
                    </p>
                  </div>
                </div>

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
                  <span className="font-mono text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    {floorGroup.bor}%
                  </span>
                </div>
              </div>

              {/* Sleek Modern Visual Bed Cards Grid */}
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
                  const isCriticalUnit = bed.wardType === "icu" || bed.wardType === "nicu";
                  const isOccupied = bed.status === "occupied";
                  const imageSrc = isCriticalUnit
                    ? isOccupied
                      ? "/beds/bed-icu-occupied.png"
                      : "/beds/bed-icu.png"
                    : isOccupied
                    ? "/beds/bed-standard-occupied.png"
                    : "/beds/bed-standard.png";

                  return (
                    <div
                      key={bed.id}
                      onClick={() => onSelectBed(bed.id)}
                      className={`group rounded-2xl border-2 bg-white dark:bg-slate-900 overflow-hidden transition-all duration-200 cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                        st.borderCls
                      } ${
                        isSelected
                          ? "ring-2 ring-teal-500 ring-offset-2 dark:ring-offset-slate-950 shadow-md"
                          : "shadow-xs"
                      }`}
                    >
                      {/* Clean Transparent Photorealistic Bed Cutout Stage */}
                      <div
                        className={`relative px-3 pt-2.5 pb-2 bg-gradient-to-b ${st.stageBg} border-b border-slate-100 dark:border-slate-800`}
                      >
                        {/* Top Bar: Bed Number + Tier + Status */}
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-black px-2 py-0.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white">
                              {bed.bedNumber}
                            </span>
                            {bed.wardType === "vip" && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950">
                                <Crown className="w-3 h-3" />
                                VIP
                              </span>
                            )}
                            {isCriticalUnit && (
                              <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-rose-600 text-white">
                                {bed.wardType.toUpperCase()}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full ${st.pillCls}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${st.dotCls}`} />
                              {st.label}
                            </span>
                            {bed.status !== "occupied" && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteBed(bed.id);
                                }}
                                title="حذف السرير"
                                className="p-1 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Transparent Cutout Bed Visual */}
                        <div className="h-28 flex items-center justify-center py-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imageSrc}
                            alt={bed.wardName}
                            className={`max-h-full max-w-full object-contain drop-shadow-[0_10px_14px_rgba(15,23,42,0.18)] transition-transform duration-300 group-hover:scale-105 ${st.imgFilter}`}
                          />
                        </div>

                        {/* Room & Daily Rate Strip */}
                        <div className="flex items-center justify-between gap-2 text-[11px] pt-1">
                          <span className="font-bold text-slate-600 dark:text-slate-300 truncate">
                            غرفة {bed.roomNumber} • {bed.wardName}
                          </span>
                          <span className="font-mono font-extrabold text-teal-700 dark:text-teal-400 shrink-0">
                            {bed.dailyRate.toLocaleString("en-US")} {currency}
                          </span>
                        </div>
                      </div>

                      {/* Clean Card Body */}
                      <div className="p-3 space-y-2">
                        {pat ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate flex items-center gap-1.5">
                                <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                                {pat.fullName}
                              </p>
                              <span className="font-mono text-[10px] font-bold text-slate-500 shrink-0">
                                {pat.mrn}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                              {adm?.diagnosis}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {adm?.icuMetrics && (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-900 text-emerald-400">
                                  HR {adm.icuMetrics.heartRate} • SpO2 {adm.icuMetrics.spO2}%
                                </span>
                              )}
                              {adm?.dietaryOrder && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                  {adm.dietaryOrder}
                                </span>
                              )}
                              {pendingMarCount > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                                  <Pill className="w-2.5 h-2.5" />
                                  {pendingMarCount} جرعة معلقة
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
                            className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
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
                            className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/40 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            {bed.status === "cleaning" ? (
                              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            ) : (
                              <Wrench className="w-3.5 h-3.5 text-slate-500" />
                            )}
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            تأكيد الجاهزية (متاح الآن)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
