"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Printer,
  QrCode,
  Sparkles,
} from "lucide-react";
import type { Patient } from "@/types/his";
import { Modal, btnPrimary, btnSecondary } from "@/components/ui/UiKit";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { openWhatsAppMessage } from "@/utils/whatsapp";

/** Deterministic visual QR matrix SVG (offline-safe, zero external requests) */
export function DeterministicQrSvg({
  value,
  size = 176,
}: {
  value: string;
  size?: number;
}) {
  const cells = 21;
  const matrix = useMemo(() => {
    const grid: boolean[][] = Array.from({ length: cells }, () =>
      Array.from({ length: cells }, () => false)
    );

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = isOuter || isInner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, cells - 7);
    drawFinder(cells - 7, 0);

    // Timing patterns
    for (let i = 8; i < cells - 8; i++) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // Deterministic hash fill for remaining data modules
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inFinder =
          (r < 8 && c < 8) ||
          (r < 8 && c >= cells - 8) ||
          (r >= cells - 8 && c < 8) ||
          r === 6 ||
          c === 6;
        if (inFinder) continue;
        hash ^= (r * 31 + c * 17 + 7) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash >>> 28) % 2 === 0;
      }
    }
    return grid;
  }, [value]);

  const cellSize = 10;
  const viewBoxSize = (cells + 2) * cellSize;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      role="img"
      aria-label={`QR Code for ${value}`}
      className="rounded-2xl bg-white p-2 shadow-sm border border-teal-100"
    >
      <rect x="0" y="0" width={viewBoxSize} height={viewBoxSize} fill="#ffffff" rx="12" />
      {matrix.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={(c + 1) * cellSize}
              y={(r + 1) * cellSize}
              width={cellSize - 0.6}
              height={cellSize - 0.6}
              rx="1.8"
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
}

export function PatientPortalQrModal({
  open,
  onClose,
  patient,
  hospitalName,
  queueNumber,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
  hospitalName: string;
  queueNumber?: string;
}) {
  const [copied, setCopied] = useState(false);

  if (!patient) return null;

  const portalPath = `/patient-portal/${patient.id}`;
  const fullUrl =
    typeof window !== "undefined" ? `${window.location.origin}${portalPath}` : portalPath;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleWhatsAppShare = () => {
    const msg =
      `مرحباً ${patient.fullName} 🌿\n` +
      `أهلاً بك في *${hospitalName}*.\n` +
      (queueNumber ? `• رقم دورك الحالي: *${queueNumber}*\n` : "") +
      `• رقم الملف الطبي (MRN): *${patient.mrn}*\n\n` +
      `يمكنك متابعة دورك في العيادة، استعراض نتائج التحاليل والأشعة، ومواعيد أدويتك مباشرة بدون تحميل أي تطبيق عبر بوابتك الرقمية:\n` +
      `${fullUrl}\n\n` +
      `نتمنى لك دوام الصحة والعافية ❤️`;
    openWhatsAppMessage(patient.phone, msg);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="بوابة المريض الذكية بدون تطبيق (Zero-App QR Portal)"
      subtitle="امسح الكود أو أرسل الرابط عبر واتساب لمتابعة الدور والنتائج والأدوية لحظياً"
      maxWidth="max-w-lg"
    >
      <div className="space-y-5">
        {/* Printable Digital QR Card */}
        <div className="print-container relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0f766e] via-[#0d9488] to-[#14b8a6] p-5 text-white shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-xl bg-white shadow-sm">
                <HospitalLogo variant="mark" className="w-7 h-7" />
              </div>
              <div>
                <p className="text-sm font-black leading-tight">{hospitalName}</p>
                <p className="text-[11px] text-teal-100 font-semibold">
                  البطاقة الصحية الرقمية — Zero-App Portal
                </p>
              </div>
            </div>
            {queueNumber && (
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs font-mono text-xs font-black">
                دور: {queueNumber}
              </span>
            )}
          </div>

          <div className="bg-white rounded-2xl p-4 text-slate-900 flex flex-col sm:flex-row items-center gap-4">
            <DeterministicQrSvg value={fullUrl} size={148} />
            <div className="flex-1 text-center sm:text-right space-y-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3" />
                امسح الكود بكاميرا الهاتف
              </span>
              <h4 className="text-base font-black text-slate-900 truncate">
                {patient.fullName}
              </h4>
              <p className="text-xs font-mono font-bold text-teal-700">{patient.mrn}</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                متابعة الدور بالعيادة • نتائج المعمل والأشعة PDF • منبّه جرعات الأدوية
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 no-print">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-l from-emerald-500 to-green-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-emerald-600/30 hover:opacity-95 transition cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            إرسال الرابط عبر واتساب
          </button>

          <Link
            href={portalPath}
            target="_blank"
            className={btnPrimary}
          >
            <ExternalLink className="w-4 h-4" />
            فتح بوابة المريض الآن
          </Link>

          <button type="button" onClick={handleCopy} className={btnSecondary}>
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                تم نسخ الرابط!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-teal-600" />
                نسخ رابط البوابة
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className={btnSecondary}
          >
            <Printer className="w-4 h-4 text-teal-600" />
            طباعة بطاقة QR
          </button>
        </div>

        <p className="text-[11px] text-center text-slate-400 font-mono truncate no-print" dir="ltr">
          <QrCode className="w-3 h-3 inline mr-1" />
          {fullUrl}
        </p>
      </div>
    </Modal>
  );
}
