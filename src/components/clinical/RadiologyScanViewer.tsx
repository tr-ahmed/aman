"use client";

import React, { useId, useState } from "react";
import { Contrast, Layers, Ruler, Sliders, ZoomIn, ZoomOut } from "lucide-react";
import type { Patient, RadiologyOrder } from "@/types/his";

export function RadiologyScanViewer({
  order,
  patient,
}: {
  order: RadiologyOrder;
  patient: Patient;
}) {
  const uid = useId().replace(/:/g, "");
  const [zoom, setZoom] = useState<number>(100);
  const [inverted, setInverted] = useState<boolean>(false);
  const [showRuler, setShowRuler] = useState<boolean>(true);
  const [contrast, setContrast] = useState<number>(105);
  const [slice, setSlice] = useState<number>(16);

  const isMultiSlice = order.modality === "CT" || order.modality === "MRI";
  const body = order.bodyPart.toLowerCase();
  const isKnee = body.includes("knee");
  const isBrain = body.includes("brain");
  const isHeart = order.modality === "Echo" || body.includes("heart");
  const isUltrasound = order.modality === "Ultrasound";

  const darkCanvas = inverted;
  const boneStroke = darkCanvas ? "#f1f5f9" : "#1e293b";
  const softStroke = darkCanvas ? "#94a3b8" : "#475569";
  const accentStroke = darkCanvas ? "#38bdf8" : "#0284c7";

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
      {/* PACS Toolbar */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-mono">
          <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 font-extrabold">
            PACS DICOM 3D
          </span>
          <span className="font-bold text-slate-700 dark:text-slate-200">{order.studyName}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(100, z - 25))}
            className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            title="تصغير"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono font-bold text-[11px] px-1.5">{zoom}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(175, z + 25))}
            className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            title="تكبير"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowRuler((r) => !r)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
              showRuler
                ? "bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300"
                : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            القياس
          </button>

          <button
            type="button"
            onClick={() => setInverted((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
              inverted
                ? "bg-slate-800 text-white border-slate-700"
                : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
            }`}
          >
            <Contrast className="w-3.5 h-3.5" />
            {inverted ? "فيلم داكن" : "عكس الفيلم"}
          </button>
        </div>
      </div>

      {/* Viewport */}
      <div
        className={`relative h-72 flex items-center justify-center overflow-hidden transition-colors ${
          darkCanvas
            ? "bg-gradient-to-b from-slate-950 via-black to-slate-950 text-sky-300"
            : "bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200/80 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-slate-800 dark:text-sky-300"
        }`}
      >
        {/* Subtle Radiographic Calibration Grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(148,163,184,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.25) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div
          className="transition-transform duration-300"
          style={{
            transform: `scale(${zoom / 100})`,
            filter: `contrast(${contrast}%)`,
          }}
        >
          {isKnee ? (
            /* Realistic 3D-Shaded Knee MRI (Femur, Tibia, Patella, Meniscus) */
            <svg viewBox="0 0 280 220" className="w-64 h-56 drop-shadow-md">
              <defs>
                <radialGradient id={`${uid}-bone`} cx="45%" cy="40%" r="65%">
                  <stop offset="0%" stopColor={darkCanvas ? "#f8fafc" : "#ffffff"} stopOpacity="0.95" />
                  <stop offset="65%" stopColor={darkCanvas ? "#94a3b8" : "#cbd5e1"} stopOpacity="0.75" />
                  <stop offset="100%" stopColor={darkCanvas ? "#334155" : "#64748b"} stopOpacity="0.45" />
                </radialGradient>
                <radialGradient id={`${uid}-tissue`} cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor={darkCanvas ? "#475569" : "#94a3b8"} stopOpacity="0.45" />
                  <stop offset="100%" stopColor="transparent" />
                </radialGradient>
              </defs>
              {/* Soft Tissue Envelope */}
              <ellipse cx="140" cy="110" rx="82" ry="96" fill={`url(#${uid}-tissue)`} />
              {/* Femur Shaft & Condyles */}
              <path
                d="M112 10 C112 45 104 75 96 92 C92 102 108 109 124 106 C134 104 146 104 156 106 C172 109 188 102 184 92 C176 75 168 45 168 10 Z"
                fill={`url(#${uid}-bone)`}
                stroke={boneStroke}
                strokeWidth="1.5"
              />
              {/* Patella (Kneecap) */}
              <ellipse
                cx="82"
                cy="92"
                rx="11"
                ry="22"
                fill={`url(#${uid}-bone)`}
                stroke={boneStroke}
                strokeWidth="1.4"
                transform="rotate(8 82 92)"
              />
              {/* Meniscus Cartilage Wedges */}
              <path d="M98 112 Q120 116 132 113 Q115 121 98 117 Z" fill="#0284c7" opacity="0.75" />
              <path d="M182 112 Q160 116 148 113 Q165 121 182 117 Z" fill="#e11d48" opacity="0.85" />
              {/* ACL / PCL Cruciate Ligaments */}
              <path d="M132 98 L148 122 M148 98 L132 122" stroke={accentStroke} strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
              {/* Tibia Plateau & Shaft */}
              <path
                d="M98 122 C110 119 170 119 182 122 C184 134 170 148 166 172 L164 210 L116 210 L114 172 C110 148 96 134 98 122 Z"
                fill={`url(#${uid}-bone)`}
                stroke={boneStroke}
                strokeWidth="1.5"
              />
              {/* Subtle Slice Shift Indicator */}
              {showRuler && (
                <g>
                  <circle cx="166" cy="115" r="11" fill="none" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="3 2" />
                  <line x1="176" y1="115" x2="225" y2="95" stroke="#f43f5e" strokeWidth="1.2" />
                  <text x="228" y="96" fill="#f43f5e" fontSize="9" fontFamily="monospace" fontWeight="bold">
                    Meniscus 14.2mm
                  </text>
                </g>
              )}
            </svg>
          ) : isBrain ? (
            /* Realistic Axial Brain CT / MRI */
            <svg viewBox="0 0 280 220" className="w-64 h-56 drop-shadow-md">
              <defs>
                <radialGradient id={`${uid}-brain`} cx="50%" cy="48%" r="52%">
                  <stop offset="0%" stopColor={darkCanvas ? "#cbd5e1" : "#94a3b8"} stopOpacity="0.65" />
                  <stop offset="70%" stopColor={darkCanvas ? "#64748b" : "#cbd5e1"} stopOpacity="0.85" />
                  <stop offset="100%" stopColor={darkCanvas ? "#1e293b" : "#475569"} stopOpacity="0.9" />
                </radialGradient>
              </defs>
              {/* Cranial Bone Outer Ring */}
              <ellipse cx="140" cy="110" rx="76" ry="92" fill="none" stroke={boneStroke} strokeWidth="7" opacity="0.85" />
              <ellipse cx="140" cy="110" rx="68" ry="84" fill={`url(#${uid}-brain)`} stroke={softStroke} strokeWidth="1.5" />
              {/* Midline Falx */}
              <line x1="140" y1="28" x2="140" y2="192" stroke={boneStroke} strokeWidth="1.5" opacity="0.55" />
              {/* Butterfly Lateral Ventricles */}
              <path
                d="M138 78 C124 72 116 92 126 112 C131 122 135 128 138 122 Z M142 78 C156 72 164 92 154 112 C149 122 145 128 142 122 Z"
                fill={darkCanvas ? "#020617" : "#334155"}
                opacity="0.85"
              />
              {/* Cortical Sulci */}
              <path
                d="M92 75 Q110 82 104 98 M188 75 Q170 82 176 98 M88 125 Q108 132 106 150 M192 125 Q172 132 174 150"
                fill="none"
                stroke={boneStroke}
                strokeWidth="1.5"
                opacity="0.45"
                strokeLinecap="round"
              />
              {showRuler && (
                <g stroke={accentStroke} strokeWidth="1.2">
                  <line x1="72" y1="110" x2="208" y2="110" strokeDasharray="3 3" />
                  <text x="148" y="106" fill={accentStroke} fontSize="9" fontFamily="monospace" fontWeight="bold">
                    BPD 138.4mm
                  </text>
                </g>
              )}
            </svg>
          ) : isHeart || isUltrasound ? (
            /* Realistic Echocardiogram / Ultrasound Sector Fan */
            <svg viewBox="0 0 280 220" className="w-64 h-56 drop-shadow-md">
              <defs>
                <radialGradient id={`${uid}-us`} cx="50%" cy="10%" r="85%">
                  <stop offset="0%" stopColor={darkCanvas ? "#38bdf8" : "#0284c7"} stopOpacity="0.25" />
                  <stop offset="55%" stopColor={darkCanvas ? "#334155" : "#94a3b8"} stopOpacity="0.55" />
                  <stop offset="100%" stopColor={darkCanvas ? "#0f172a" : "#475569"} stopOpacity="0.85" />
                </radialGradient>
              </defs>
              {/* Fan Sector */}
              <path
                d="M140 16 L248 168 A165 165 0 0 1 32 168 Z"
                fill={`url(#${uid}-us)`}
                stroke={accentStroke}
                strokeWidth="1.5"
              />
              {isHeart ? (
                /* 4-Chamber Cardiac Silhouette + Color Doppler Jet */
                <g>
                  <ellipse cx="140" cy="118" rx="46" ry="54" fill="none" stroke={boneStroke} strokeWidth="3.2" opacity="0.8" />
                  <line x1="140" y1="68" x2="140" y2="168" stroke={boneStroke} strokeWidth="2.5" opacity="0.7" />
                  <line x1="98" y1="120" x2="182" y2="120" stroke={boneStroke} strokeWidth="2" opacity="0.65" />
                  {/* Doppler Blood Flow Jet */}
                  <ellipse cx="128" cy="104" rx="11" ry="18" fill="#0ea5e9" opacity="0.55" className="animate-pulse" />
                  <ellipse cx="152" cy="136" rx="10" ry="15" fill="#f43f5e" opacity="0.5" className="animate-pulse" />
                  <text x="195" y="65" fill="#10b981" fontSize="9" fontFamily="monospace" fontWeight="bold">
                    EF: 62%
                  </text>
                </g>
              ) : (
                /* Abdominal Parenchyma & Acoustic Organ Contours */
                <g>
                  <ellipse cx="122" cy="116" rx="38" ry="24" fill="none" stroke={boneStroke} strokeWidth="2.2" opacity="0.75" />
                  <ellipse cx="168" cy="134" rx="24" ry="16" fill="none" stroke={accentStroke} strokeWidth="2" opacity="0.8" />
                </g>
              )}
              {showRuler && (
                <text x="48" y="198" fill={accentStroke} fontSize="9" fontFamily="monospace" fontWeight="bold">
                  DEPTH: 16.0 cm • GAIN: 54 dB
                </text>
              )}
            </svg>
          ) : (
            /* Realistic Chest X-Ray (Clavicles, Rib Cage, Spine, Lung Fields, Heart Silhouette) */
            <svg viewBox="0 0 280 220" className="w-64 h-56 drop-shadow-md">
              <defs>
                <radialGradient id={`${uid}-lung`} cx="50%" cy="45%" r="55%">
                  <stop offset="0%" stopColor={darkCanvas ? "#1e293b" : "#cbd5e1"} stopOpacity="0.9" />
                  <stop offset="75%" stopColor={darkCanvas ? "#0f172a" : "#94a3b8"} stopOpacity="0.65" />
                  <stop offset="100%" stopColor={darkCanvas ? "#334155" : "#64748b"} stopOpacity="0.4" />
                </radialGradient>
              </defs>
              {/* Lung Fields */}
              <path
                d="M132 34 C94 36 66 78 64 138 C64 166 86 176 124 168 L132 162 Z"
                fill={`url(#${uid}-lung)`}
                stroke={softStroke}
                strokeWidth="1.5"
              />
              <path
                d="M148 34 C186 36 214 78 216 138 C216 166 194 176 156 168 L148 162 Z"
                fill={`url(#${uid}-lung)`}
                stroke={softStroke}
                strokeWidth="1.5"
              />
              {/* Thoracic Spine Column */}
              <rect x="133" y="18" width="14" height="170" rx="5" fill={boneStroke} opacity="0.28" />
              {[32, 48, 64, 80, 96, 112, 128, 144, 160].map((y) => (
                <rect key={y} x="134" y={y} width="12" height="9" rx="2" fill={boneStroke} opacity="0.45" />
              ))}
              {/* Clavicles */}
              <path
                d="M132 34 Q96 24 62 42 M148 34 Q184 24 218 42"
                fill="none"
                stroke={boneStroke}
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.8"
              />
              {/* Bilateral Rib Arcs */}
              {[54, 72, 90, 108, 126, 144].map((y, idx) => (
                <path
                  key={y}
                  d={`M132 ${y} Q${86 - idx * 3} ${y + 6} ${68 - idx * 1.5} ${y + 18} M148 ${y} Q${194 + idx * 3} ${y + 6} ${212 + idx * 1.5} ${y + 18}`}
                  fill="none"
                  stroke={boneStroke}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.58"
                />
              ))}
              {/* Cardiac Silhouette */}
              <path
                d="M138 92 C154 90 176 112 174 144 C172 162 152 168 136 164 C126 158 128 112 138 92 Z"
                fill={boneStroke}
                opacity="0.32"
              />
              {/* Diaphragm Domes */}
              <path
                d="M60 170 Q98 152 136 168 Q178 154 220 172"
                fill="none"
                stroke={boneStroke}
                strokeWidth="2.5"
                opacity="0.7"
              />
              {showRuler && (
                <g stroke={accentStroke} strokeWidth="1.2">
                  <line x1="126" y1="142" x2="176" y2="142" strokeDasharray="3 2" />
                  <text x="180" y="145" fill={accentStroke} fontSize="9" fontFamily="monospace" fontWeight="bold">
                    CTR: 0.46
                  </text>
                </g>
              )}
            </svg>
          )}
        </div>

        {/* DICOM Corner Metadata Overlays */}
        <div className="absolute top-3 left-4 font-mono text-[10px] leading-tight opacity-85" dir="ltr">
          <p className="font-bold">PT: {patient.mrn}</p>
          <p>
            {order.modality} • {order.bodyPart}
          </p>
          {isMultiSlice && <p className="text-teal-600 dark:text-teal-400 font-bold">SLICE: {slice} / 32</p>}
        </div>
        <div className="absolute bottom-3 right-4 font-mono text-[10px] leading-tight opacity-85 text-right" dir="ltr">
          <p>WL: 400 / WW: {Math.round(contrast * 14)}</p>
          <p>{order.orderNumber}</p>
        </div>
      </div>

      {/* Interactive Bottom Sliders (Window/Contrast + Slice Scrubber for CT/MRI) */}
      <div className="px-4 py-2.5 bg-slate-50/90 dark:bg-slate-950/60 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[160px]">
          <Sliders className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
            التباين (Window):
          </span>
          <input
            type="range"
            min={70}
            max={160}
            value={contrast}
            onChange={(e) => setContrast(Number(e.target.value))}
            className="w-full accent-sky-600"
          />
        </div>

        {isMultiSlice && (
          <div className="flex items-center gap-2 flex-1 min-w-[160px]">
            <Layers className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              الشريحة ({slice}/32):
            </span>
            <input
              type="range"
              min={1}
              max={32}
              value={slice}
              onChange={(e) => setSlice(Number(e.target.value))}
              className="w-full accent-teal-600"
            />
          </div>
        )}
      </div>
    </div>
  );
}
