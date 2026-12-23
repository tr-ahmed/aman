// Live NEWS2 (National Early Warning Score 2) & qSOFA / Sepsis-6 Deterioration Radar Engine

import type { Bed, InpatientAdmission, Patient, VitalsRecord } from "@/types/his";

export type AcvpuLevel = "A" | "C" | "V" | "P" | "U";

export type News2RiskLevel = "low" | "low_medium" | "medium" | "high";

export interface News2Input {
  respiratoryRate: number;
  spO2: number;
  onSupplementalO2?: boolean;
  bpSystolic: number;
  heartRate: number;
  temperature: number;
  acvpu?: AcvpuLevel;
  gcsScore?: number;
}

export interface News2BreakdownItem {
  key: string;
  labelAr: string;
  valueLabel: string;
  points: number;
}

export interface News2Evaluation {
  totalScore: number;
  hasRedSingleParameter: boolean;
  riskLevel: News2RiskLevel;
  riskLabelAr: string;
  monitoringFrequencyAr: string;
  clinicalActionAr: string;
  qSofaScore: number;
  sepsisSuspected: boolean;
  sepsisReasonAr?: string;
  breakdown: News2BreakdownItem[];
}

export interface RadarPatientEntry {
  id: string;
  patientId: string;
  patientName: string;
  mrn: string;
  locationLabel: string;
  source: "ICU" | "IPD" | "Triage";
  diagnosis: string;
  evaluation: News2Evaluation;
  href: string;
}

export const SEPSIS_SIX_BUNDLE = [
  { id: "s1", label: "إعطاء أكسجين عالي التدفق للحفاظ على SpO2 ≥ 94%" },
  { id: "s2", label: "سحب مزارع دم (Blood Cultures) قبل المضاد الحيوي" },
  { id: "s3", label: "إعطاء مضاد حيوي وريدي واسع المدى خلال 60 دقيقة" },
  { id: "s4", label: "بدء محاليل وريدية (Crystalloids 30 ml/kg) عند هبوط الضغط" },
  { id: "s5", label: "قياس حمض اللاكتيك (Serum Lactate) والهيموجلوبين فوراً" },
  { id: "s6", label: "متابعة دقيقة لإدرار البول بالساعة (Urine Output Monitoring)" },
];

export function evaluateNews2AndSepsis(input: News2Input): News2Evaluation {
  const breakdown: News2BreakdownItem[] = [];

  // 1. Respiratory Rate
  let rrPts = 0;
  if (input.respiratoryRate <= 8 || input.respiratoryRate >= 25) rrPts = 3;
  else if (input.respiratoryRate >= 21) rrPts = 2;
  else if (input.respiratoryRate <= 11) rrPts = 1;
  breakdown.push({
    key: "rr",
    labelAr: "التنفس (RR)",
    valueLabel: `${input.respiratoryRate}/د`,
    points: rrPts,
  });

  // 2. SpO2
  let spo2Pts = 0;
  if (input.spO2 <= 91) spo2Pts = 3;
  else if (input.spO2 <= 93) spo2Pts = 2;
  else if (input.spO2 <= 95) spo2Pts = 1;
  breakdown.push({
    key: "spo2",
    labelAr: "الأكسجين (SpO2)",
    valueLabel: `${input.spO2}%`,
    points: spo2Pts,
  });

  // 3. Supplemental O2
  const o2Pts = input.onSupplementalO2 ? 2 : 0;
  breakdown.push({
    key: "o2",
    labelAr: "أكسجين تكميلي",
    valueLabel: input.onSupplementalO2 ? "نعم (O2)" : "هواء الغرفة",
    points: o2Pts,
  });

  // 4. Systolic BP
  let sbpPts = 0;
  if (input.bpSystolic <= 90 || input.bpSystolic >= 220) sbpPts = 3;
  else if (input.bpSystolic <= 100) sbpPts = 2;
  else if (input.bpSystolic <= 110) sbpPts = 1;
  breakdown.push({
    key: "sbp",
    labelAr: "الضغط الانقباضي",
    valueLabel: `${input.bpSystolic} mmHg`,
    points: sbpPts,
  });

  // 5. Heart Rate
  let hrPts = 0;
  if (input.heartRate <= 40 || input.heartRate >= 131) hrPts = 3;
  else if (input.heartRate >= 111) hrPts = 2;
  else if (input.heartRate <= 50 || input.heartRate >= 91) hrPts = 1;
  breakdown.push({
    key: "hr",
    labelAr: "النبض (HR)",
    valueLabel: `${input.heartRate} bpm`,
    points: hrPts,
  });

  // 6. Consciousness (ACVPU or GCS < 15)
  const effectiveAcvpu: AcvpuLevel =
    input.acvpu ?? (input.gcsScore !== undefined && input.gcsScore < 15 ? "C" : "A");
  const consPts = effectiveAcvpu === "A" ? 0 : 3;
  breakdown.push({
    key: "acvpu",
    labelAr: "الوعي (ACVPU)",
    valueLabel:
      input.gcsScore !== undefined && input.gcsScore < 15
        ? `GCS ${input.gcsScore}`
        : effectiveAcvpu === "A"
          ? "واعٍ (Alert)"
          : `اضطراب وعي (${effectiveAcvpu})`,
    points: consPts,
  });

  // 7. Temperature
  let tempPts = 0;
  if (input.temperature <= 35.0) tempPts = 3;
  else if (input.temperature >= 39.1) tempPts = 2;
  else if (input.temperature <= 36.0 || input.temperature >= 38.1) tempPts = 1;
  breakdown.push({
    key: "temp",
    labelAr: "الحرارة",
    valueLabel: `${input.temperature}°C`,
    points: tempPts,
  });

  const totalScore = breakdown.reduce((sum, item) => sum + item.points, 0);
  const hasRedSingleParameter = breakdown.some((item) => item.points === 3);

  // qSOFA Sepsis Screening (0 - 3)
  let qSofaScore = 0;
  if (input.respiratoryRate >= 22) qSofaScore += 1;
  if (input.bpSystolic <= 100) qSofaScore += 1;
  if (effectiveAcvpu !== "A" || (input.gcsScore !== undefined && input.gcsScore < 15)) {
    qSofaScore += 1;
  }

  const hasInfectionTemp = input.temperature >= 38.3 || input.temperature <= 35.9;
  const sepsisSuspected = qSofaScore >= 2 || (totalScore >= 5 && hasInfectionTemp);
  const sepsisReasonAr = sepsisSuspected
    ? qSofaScore >= 2
      ? `اشتباه إنتان دموي مرتفع (qSOFA = ${qSofaScore}/3) — ابدأ بروتوكول Sepsis-6 خلال الساعة الأولى!`
      : `ارتفاع NEWS2 (${totalScore}) مع اضطراب حرارة (${input.temperature}°C) — يُوصى باستبعاد الإنتان (Sepsis).`
    : undefined;

  let riskLevel: News2RiskLevel = "low";
  let riskLabelAr = "مستقر — خطورة منخفضة";
  let monitoringFrequencyAr = "قياس العلامات كل 4–6 ساعات";
  let clinicalActionAr = "متابعة تمريضية روتينية حسب خطة القسم.";

  if (totalScore >= 7) {
    riskLevel = "high";
    riskLabelAr = "خطر حرج (Code Red / RRT)";
    monitoringFrequencyAr = "مراقبة حيوية مستمرة لحظة بلحظة";
    clinicalActionAr =
      "إطلاق فريق الاستجابة السريعة (RRT) فوراً واستدعاء استشاري العناية المركزة لتقييم التحويل للـ ICU.";
  } else if (totalScore >= 5) {
    riskLevel = "medium";
    riskLabelAr = "خطورة متوسطة — استجابة عاجلة";
    monitoringFrequencyAr = "إعادة القياس كل ساعة على الأقل";
    clinicalActionAr =
      "مراجعة عاجلة من طبيب النبطشية خلال 15 دقيقة وتقييم بروتوكول Sepsis-6.";
  } else if (hasRedSingleParameter) {
    riskLevel = "low_medium";
    riskLabelAr = "تنبيه مؤشر منفرد حرج (Red Flag = 3)";
    monitoringFrequencyAr = "إعادة القياس كل ساعة";
    clinicalActionAr =
      "استدعاء طبيب القسم خلال 30 دقيقة لمراجعة المؤشر الحرج المنفرد.";
  }

  return {
    totalScore,
    hasRedSingleParameter,
    riskLevel,
    riskLabelAr,
    monitoringFrequencyAr,
    clinicalActionAr,
    qSofaScore,
    sepsisSuspected,
    sepsisReasonAr,
    breakdown,
  };
}

export function scanHospitalDeteriorationRadar({
  admissions,
  beds,
  patients,
  vitals,
}: {
  admissions: InpatientAdmission[];
  beds: Bed[];
  patients: Patient[];
  vitals: VitalsRecord[];
}): RadarPatientEntry[] {
  const entries: RadarPatientEntry[] = [];

  for (const adm of admissions) {
    if (adm.status !== "admitted") continue;
    const pat = patients.find((p) => p.id === adm.patientId);
    if (!pat) continue;
    const bed = beds.find((b) => b.id === adm.bedId);
    const latestVital = vitals.find((v) => v.patientId === pat.id);
    const icu = adm.icuMetrics;

    // Derive physiological parameters from ICU monitor metrics if present, else latest vitals
    const spO2 = icu?.spO2 ?? latestVital?.spO2 ?? 97;
    const heartRate = icu?.heartRate ?? latestVital?.heartRate ?? 82;
    const bpSystolic =
      icu?.mapPressure !== undefined
        ? Math.round(icu.mapPressure * 1.32)
        : latestVital?.bpSystolic ?? 122;
    const respiratoryRate =
      icu?.alertLevel === "critical"
        ? 26
        : icu?.alertLevel === "watch"
          ? 22
          : latestVital?.respiratoryRate ?? 17;
    const temperature =
      icu?.alertLevel === "critical"
        ? 38.9
        : latestVital?.temperature ?? 37.0;
    const onSupplementalO2 = Boolean(icu && icu.fio2Percent > 21);

    const evaluation = evaluateNews2AndSepsis({
      respiratoryRate,
      spO2,
      onSupplementalO2,
      bpSystolic,
      heartRate,
      temperature,
      gcsScore: icu?.gcsScore,
    });

    entries.push({
      id: `radar-${adm.id}`,
      patientId: pat.id,
      patientName: pat.fullName,
      mrn: pat.mrn,
      locationLabel: bed ? `${bed.wardName} — سرير ${bed.bedNumber}` : "قسم داخلي",
      source: icu ? "ICU" : "IPD",
      diagnosis: adm.diagnosis,
      evaluation,
      href: icu ? "/icu" : "/inpatient",
    });
  }

  // Sort highest NEWS2 risk first
  entries.sort((a, b) => {
    if (b.evaluation.totalScore !== a.evaluation.totalScore) {
      return b.evaluation.totalScore - a.evaluation.totalScore;
    }
    return b.evaluation.qSofaScore - a.evaluation.qSofaScore;
  });

  return entries;
}
