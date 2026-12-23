// Clinical Decision Support System (CDSS) — Drug Safety, Interactions, Contraindications, Pregnancy & Pediatric Dosing Engine

import type { Patient, PharmacyDrug, PrescriptionItem } from "@/types/his";
import { findDrugAllergyConflict } from "@/data/catalogs";

export type SafetySeverity = "critical" | "moderate" | "info";

export type SafetyCategory =
  | "allergy"
  | "ddi"
  | "condition"
  | "pregnancy"
  | "duplicate"
  | "dosing";

export interface SafetyAlert {
  id: string;
  severity: SafetySeverity;
  category: SafetyCategory;
  titleAr: string;
  detailAr: string;
  recommendationAr: string;
  involvedDrugs: string[];
  suggestedAlternativeDrugId?: string;
  suggestedAlternativeName?: string;
}

export interface PediatricDoseCalculation {
  drugName: string;
  genericName: string;
  weightKg: number;
  singleDoseMg: number;
  dailyDoseMinMg: number;
  dailyDoseMaxMg: number;
  maxDailyCeilingMg: number;
  recommendedFrequency: string;
  recommendedDosageText: string;
  recommendedInstructions: string;
  formulaLabel: string;
  isPediatric: boolean;
}

export interface SafetyEvaluationResult {
  score: number; // 0 - 100
  status: "safe" | "caution" | "critical";
  alerts: SafetyAlert[];
  criticalCount: number;
  moderateCount: number;
  infoCount: number;
  checkedDrugCount: number;
}

interface DrugDescriptor {
  id?: string;
  brandName: string;
  genericName: string;
  category?: string;
  source: "candidate" | "current_rx" | "prior_active";
}

function normalizeDrug(d: DrugDescriptor): string {
  return `${d.brandName} ${d.genericName} ${d.category ?? ""}`.toLowerCase();
}

function matchesAny(text: string, keywords: string[]): boolean {
  return keywords.some((k) => text.includes(k));
}

function findSafeAlternative(
  inventory: PharmacyDrug[],
  patient: Patient,
  preferredKeywords: string[]
): PharmacyDrug | undefined {
  return inventory.find((d) => {
    const text = `${d.brandName} ${d.genericName} ${d.category}`.toLowerCase();
    const matchesPref = preferredKeywords.some((k) => text.includes(k));
    if (!matchesPref || d.stockQty <= 0) return false;
    const conflict = findDrugAllergyConflict(
      patient.allergies,
      d.brandName,
      d.genericName,
      d.category
    );
    return !conflict;
  });
}

// Drug-Drug Interaction Rules
interface DdiRule {
  id: string;
  severity: SafetySeverity;
  groupA: string[];
  groupB: string[];
  titleAr: string;
  detailAr: string;
  recommendationAr: string;
}

const DDI_RULES: DdiRule[] = [
  {
    id: "ddi-anticoag-nsaid",
    severity: "critical",
    groupA: ["clexane", "enoxaparin", "warfarin", "heparin", "anticoagulant"],
    groupB: ["cataflam", "diclofenac", "ibuprofen", "nsaid", "aspirin"],
    titleAr: "تعارض دوائي حرج: مضاد تخثر + مسكن NSAID",
    detailAr:
      "الجمع بين مضادات التخثر (مثل Clexane) ومضادات الالتهاب غير الستيرويدية (مثل Cataflam) يضاعف خطر النزيف المعدي والجهازي بشكل حرج.",
    recommendationAr:
      "استبدل المسكن بـ Paracetamol (Panadol) أو أضف حماية للمعدة (PPI) مع مراقبة لصيقة للنزيف.",
  },
  {
    id: "ddi-bb-salbutamol",
    severity: "critical",
    groupA: ["concor", "bisoprolol", "propranolol", "atenolol"],
    groupB: ["ventolin", "salbutamol", "albuterol"],
    titleAr: "تعارض دوائي حرج: حاصر بيتا + موسّع شعب (Beta-2 Agonist)",
    detailAr:
      "الجمع بين Concor (Bisoprolol) وبخاخ Ventolin (Salbutamol) يسبب تضاداً دوائياً مباشراً وقد يقلل فعالية موسّع الشعب أو يثير ضيق تنفس.",
    recommendationAr:
      "مراجعة بديل خافض للضغط غير حاصر لبيتا (مثل CCB) أو تقييم ضرورة الاستمرار تحت إشراف طبيب الصدر والقلب.",
  },
  {
    id: "ddi-macrolide-statin",
    severity: "moderate",
    groupA: ["zithromax", "azithromycin", "clarithromycin", "erythromycin"],
    groupB: ["lipitor", "atorvastatin", "simvastatin", "rosuvastatin"],
    titleAr: "تفاعل دوائي متوسط: مضاد ماكروليد + خافض كوليسترول (Statin)",
    detailAr:
      "الجمع بين Azithromycin و Atorvastatin قد يرفع تركيز الستاتين بالدم مما يزيد احتمالية آلام العضلات (Myopathy).",
    recommendationAr:
      "تنبيه المريض بمراجعة الطبيب عند ظهور ألم عضلي غير مبرر أو إيقاف الستاتين مؤقتاً خلال كورس المضاد القصير.",
  },
  {
    id: "ddi-nsaid-bb",
    severity: "moderate",
    groupA: ["cataflam", "diclofenac", "ibuprofen", "nsaid"],
    groupB: ["concor", "bisoprolol", "amlodipine", "losartan", "valsartan"],
    titleAr: "تفاعل دوائي متوسط: مسكن NSAID يضعف فعالية دواء الضغط",
    detailAr:
      "استخدام Diclofenac مع خافضات الضغط (مثل Concor) يسبب احتباس السوائل ويقلل كفاءة السيطرة على ضغط الدم وقد يجهد الكلى.",
    recommendationAr:
      "استخدم أقل جرعة لأقصر مدة أو استبدل المسكن بـ Panadol، مع متابعة قراءات الضغط.",
  },
  {
    id: "ddi-antacid-absorption",
    severity: "info",
    groupA: ["gaviscon", "alginate", "antacid"],
    groupB: ["augmentin", "zithromax", "lipitor", "concor", "ciprofloxacin"],
    titleAr: "توجيه امتصاص دوائي: فاصل زمني مع مضاد الحموضة",
    detailAr:
      "تناول Gaviscon Advance في نفس توقيت المضادات الحيوية أو أدوية القلب يقلل امتصاصها المعوي.",
    recommendationAr:
      "يُنصح بالفصل الزمني بين Gaviscon والأدوية الأخرى بساعتين على الأقل.",
  },
];

// Drug-Condition Contraindications
interface ConditionRule {
  id: string;
  severity: SafetySeverity;
  conditionKeywords: string[];
  drugKeywords: string[];
  titleAr: string;
  detailAr: string;
  recommendationAr: string;
  alternativeKeywords?: string[];
}

const CONDITION_RULES: ConditionRule[] = [
  {
    id: "cond-asthma-bb",
    severity: "critical",
    conditionKeywords: ["ربو", "asthma", "شعبي", "copd"],
    drugKeywords: ["concor", "bisoprolol", "propranolol"],
    titleAr: "تعارض مع مرض مزمن: الربو الشعبي + حاصر بيتا",
    detailAr:
      "حاصرات بيتا (مثل Concor) قد تسبب تضيقاً في الشعب الهوائية وتفاقم نوبات الربو الشعبي.",
    recommendationAr:
      "يُفضّل اختيار خافض ضغط بديل آمن لمرضى الربو أو استخدام أقل جرعة انتقائية تحت إشراف دقيق.",
  },
  {
    id: "cond-asthma-nsaid",
    severity: "moderate",
    conditionKeywords: ["ربو", "asthma", "شعبي"],
    drugKeywords: ["cataflam", "diclofenac", "ibuprofen", "aspirin", "nsaid"],
    titleAr: "تحذير لمرضى الربو: مسكنات NSAIDs",
    detailAr:
      "قد تثير مضادات الالتهاب غير الستيرويدية (مثل Cataflam) نوبات ضيق تنفس لدى نسبة من مرضى الربو الشعبي.",
    recommendationAr: "يُفضّل استخدام Paracetamol (Panadol) كمسكن وخافض حرارة أكثر أماناً.",
    alternativeKeywords: ["panadol", "paracetamol"],
  },
  {
    id: "cond-cad-nsaid",
    severity: "critical",
    conditionKeywords: ["تاجي", "coronary", "قلب", "heart", "ذبحة", "ischemic"],
    drugKeywords: ["cataflam", "diclofenac", "nsaid"],
    titleAr: "تحذير قلبي حرج: Diclofenac مع قصور الشريان التاجي",
    detailAr:
      "يرتبط Diclofenac (Cataflam) بارتفاع ملحوظ في مخاطر الجلطات القلبية والوعائية لمرضى قصور الشريان التاجي.",
    recommendationAr: "تجنّب Diclofenac واستبدله بمسكن آمن للقلب مثل Paracetamol (Panadol).",
    alternativeKeywords: ["panadol", "paracetamol"],
  },
  {
    id: "cond-gerd-nsaid",
    severity: "critical",
    conditionKeywords: ["ارتجاع", "gerd", "قرحة", "معدة", "ulcer", "gastritis"],
    drugKeywords: ["cataflam", "diclofenac", "ibuprofen", "nsaid"],
    titleAr: "تعارض معدي حرج: مسكن NSAID مع ارتجاع المريء / المعدة",
    detailAr:
      "مضادات الالتهاب (مثل Cataflam) تزيد تهيّج جدار المعدة وخطر النزيف والتقرحات الهضمية.",
    recommendationAr:
      "استبدل المسكن بـ Panadol أو أضف مثبط مضخة البروتون (Nexium 40mg) للحماية المعدية.",
    alternativeKeywords: ["panadol", "paracetamol"],
  },
  {
    id: "cond-htn-nsaid",
    severity: "moderate",
    conditionKeywords: ["ضغط", "hypertension"],
    drugKeywords: ["cataflam", "diclofenac", "ibuprofen", "nsaid"],
    titleAr: "تحذير ضغط الدم: مسكنات NSAIDs ترفع الضغط",
    detailAr:
      "استخدام Cataflam لمرضى ارتفاع ضغط الدم قد يرفع القراءات ويقلل استجابة المريض لعلاج الضغط.",
    recommendationAr: "يفضل Panadol عند اللزوم أو تقصير مدة استخدام المسكن مع متابعة الضغط.",
    alternativeKeywords: ["panadol", "paracetamol"],
  },
  {
    id: "cond-dm-bb",
    severity: "info",
    conditionKeywords: ["سكري", "سكر", "diabetes", "t2dm"],
    drugKeywords: ["concor", "bisoprolol"],
    titleAr: "ملاحظة لمرضى السكري: حاصرات بيتا (Concor)",
    detailAr:
      "قد تُخفي حاصرات بيتا بعض أعراض هبوط السكر في الدم (مثل تسارع ضربات القلب).",
    recommendationAr: "توجيه المريض لقياس السكر بانتظام والانتباه لأعراض التعرق أو الدوار.",
  },
];

// Pregnancy & Lactation Rules
interface PregnancyRule {
  drugKeywords: string[];
  severity: SafetySeverity;
  categoryLabel: string;
  titleAr: string;
  detailAr: string;
  recommendationAr: string;
  alternativeKeywords?: string[];
}

const PREGNANCY_RULES: PregnancyRule[] = [
  {
    drugKeywords: ["lipitor", "atorvastatin", "statin"],
    severity: "critical",
    categoryLabel: "FDA Category X",
    titleAr: "ممنوع قطعاً أثناء الحمل والرضاعة (Category X)",
    detailAr:
      "أدوية الستاتين (مثل Lipitor / Atorvastatin) ممنوعة تماماً أثناء الحمل والرضاعة لاحتمالية تأثيرها على نمو الجنين.",
    recommendationAr: "أوقف الدواء فوراً طوال فترة الحمل والرضاعة واعتمد التنظيم الغذائي.",
  },
  {
    drugKeywords: ["cataflam", "diclofenac", "ibuprofen", "nsaid"],
    severity: "critical",
    categoryLabel: "ممنوع في الثلث الثالث",
    titleAr: "تحذير حمل خطير: مضادات الالتهاب (NSAIDs)",
    detailAr:
      "استخدام Diclofenac (Cataflam) أثناء الحمل خاصة بعد الأسبوع الـ 20 قد يسبب نقص السائل الأمنيوسي أو انغلاق القناة الشريانية للجنين.",
    recommendationAr: "استبدله بـ Paracetamol (Panadol) كخيار آمن لتسكين الألم وخفض الحرارة.",
    alternativeKeywords: ["panadol", "paracetamol"],
  },
  {
    drugKeywords: ["concor", "bisoprolol"],
    severity: "moderate",
    categoryLabel: "يتطلب مراقبة",
    titleAr: "تحذير حمل: حاصرات بيتا (Bisoprolol)",
    detailAr:
      "قد تؤثر حاصرات بيتا على نمو الجنين أو تسبب بطء نبض عابر لحديث الولادة.",
    recommendationAr: "مراجعة طبيب النساء والتوليد للبدائل المفضلة في الحمل (مثل Methyldopa / Labetalol).",
  },
  {
    drugKeywords: ["panadol", "paracetamol"],
    severity: "info",
    categoryLabel: "آمن نسبياً (Category B)",
    titleAr: "ملاحظة حمل: Panadol Extra يحتوي على كافيين",
    detailAr:
      "الباراسيتامول آمن في الحمل، لكن يُفضّل الباراسيتامول السادة بدون كافيين أو عدم تجاوز 200mg كافيين يومياً.",
    recommendationAr: "التنبيه بعدم الإفراط في الجرعة اليومية وتقليل مصادر الكافيين الأخرى.",
  },
];

// Pediatric & Weight-Based Dosing Rules (mg/kg)
interface WeightDosingSpec {
  keywords: string[];
  minMgPerKgDay: number;
  maxMgPerKgDay: number;
  dosesPerDay: number;
  maxAdultDailyMg: number;
  frequencyLabel: string;
  instructions: string;
  formulaLabel: string;
}

const WEIGHT_DOSING_SPECS: WeightDosingSpec[] = [
  {
    keywords: ["panadol", "paracetamol", "acetaminophen"],
    minMgPerKgDay: 40,
    maxMgPerKgDay: 60,
    dosesPerDay: 4,
    maxAdultDailyMg: 4000,
    frequencyLabel: "QID (Every 6 hours PRN)",
    instructions: "عند اللزوم للحرارة أو الألم — بحد أقصى 4 جرعات يومياً",
    formulaLabel: "10–15 mg/kg/dose (Max 60 mg/kg/day)",
  },
  {
    keywords: ["augmentin", "amoxicillin"],
    minMgPerKgDay: 25,
    maxMgPerKgDay: 45,
    dosesPerDay: 2,
    maxAdultDailyMg: 2000,
    frequencyLabel: "BID (Every 12 hours)",
    instructions: "مع بداية الوجبة لتقليل اضطراب المعدة — لمدة 7 أيام",
    formulaLabel: "25–45 mg/kg/day مقسمة كل 12 ساعة",
  },
  {
    keywords: ["zithromax", "azithromycin"],
    minMgPerKgDay: 10,
    maxMgPerKgDay: 10,
    dosesPerDay: 1,
    maxAdultDailyMg: 500,
    frequencyLabel: "OD (Once daily)",
    instructions: "جرعة واحدة يومياً لمدة 3 أيام",
    formulaLabel: "10 mg/kg/day جرعة واحدة يومياً",
  },
  {
    keywords: ["cataflam", "diclofenac"],
    minMgPerKgDay: 1,
    maxMgPerKgDay: 2,
    dosesPerDay: 2,
    maxAdultDailyMg: 150,
    frequencyLabel: "BID (After meals)",
    instructions: "بعد الأكل مباشرة — لا يُنصح به للأطفال أقل من 14 عاماً إلا للضرورة",
    formulaLabel: "1–2 mg/kg/day (Max 150 mg/day)",
  },
];

export function calculateWeightBasedDose(
  drug: { brandName: string; genericName: string } | undefined,
  weightKg: number,
  patientAge: number
): PediatricDoseCalculation | null {
  if (!drug || !Number.isFinite(weightKg) || weightKg <= 0) return null;
  const text = `${drug.brandName} ${drug.genericName}`.toLowerCase();
  const spec = WEIGHT_DOSING_SPECS.find((s) => matchesAny(text, s.keywords));
  if (!spec) return null;

  const rawMinDaily = Math.round(spec.minMgPerKgDay * weightKg);
  const rawMaxDaily = Math.round(spec.maxMgPerKgDay * weightKg);
  const cappedMinDaily = Math.min(rawMinDaily, spec.maxAdultDailyMg);
  const cappedMaxDaily = Math.min(rawMaxDaily, spec.maxAdultDailyMg);
  const targetDaily = Math.round((cappedMinDaily + cappedMaxDaily) / 2);
  const singleDoseMg = Math.max(5, Math.round(targetDaily / spec.dosesPerDay / 5) * 5);

  return {
    drugName: drug.brandName,
    genericName: drug.genericName,
    weightKg,
    singleDoseMg,
    dailyDoseMinMg: cappedMinDaily,
    dailyDoseMaxMg: cappedMaxDaily,
    maxDailyCeilingMg: Math.min(rawMaxDaily, spec.maxAdultDailyMg),
    recommendedFrequency: spec.frequencyLabel,
    recommendedDosageText: `${singleDoseMg} mg (${spec.dosesPerDay === 1 ? "Once daily" : `× ${spec.dosesPerDay}/day`})`,
    recommendedInstructions: spec.instructions,
    formulaLabel: spec.formulaLabel,
    isPediatric: patientAge < 15,
  };
}

export function evaluatePrescriptionSafety({
  patient,
  candidateDrug,
  currentPrescriptions,
  priorMedications = [],
  inventory,
  diagnosisText = "",
  isPregnantOrLactating = false,
}: {
  patient?: Patient;
  candidateDrug?: PharmacyDrug;
  currentPrescriptions: PrescriptionItem[];
  priorMedications?: PrescriptionItem[];
  inventory: PharmacyDrug[];
  diagnosisText?: string;
  isPregnantOrLactating?: boolean;
}): SafetyEvaluationResult {
  if (!patient) {
    return {
      score: 100,
      status: "safe",
      alerts: [],
      criticalCount: 0,
      moderateCount: 0,
      infoCount: 0,
      checkedDrugCount: 0,
    };
  }

  const alerts: SafetyAlert[] = [];
  const seenIds = new Set<string>();
  const pushAlert = (alert: SafetyAlert) => {
    if (seenIds.has(alert.id)) return;
    seenIds.add(alert.id);
    alerts.push(alert);
  };

  // Build unified list of drugs to check
  const allDrugs: DrugDescriptor[] = [
    ...currentPrescriptions.map((rx) => {
      const inv = inventory.find((d) => d.id === rx.drugId);
      return {
        id: rx.drugId,
        brandName: rx.drugName,
        genericName: rx.genericName,
        category: inv?.category,
        source: "current_rx" as const,
      };
    }),
  ];

  // Include candidate drug if not already in current Rx
  if (candidateDrug) {
    const alreadyAdded = allDrugs.some(
      (d) =>
        d.id === candidateDrug.id ||
        d.genericName.toLowerCase() === candidateDrug.genericName.toLowerCase()
    );
    if (alreadyAdded) {
      pushAlert({
        id: `dup-${candidateDrug.id}`,
        severity: "moderate",
        category: "duplicate",
        titleAr: `تكرار دوائي محتمل: ${candidateDrug.brandName}`,
        detailAr: `الدواء ${candidateDrug.brandName} (${candidateDrug.genericName}) مضاف بالفعل ضمن الروشتة الحالية.`,
        recommendationAr: "تأكد من عدم تكرار نفس المادة الفعالة لتجنب مضاعفة الجرعة.",
        involvedDrugs: [candidateDrug.brandName],
      });
    } else {
      allDrugs.push({
        id: candidateDrug.id,
        brandName: candidateDrug.brandName,
        genericName: candidateDrug.genericName,
        category: candidateDrug.category,
        source: "candidate",
      });
    }
  }

  // Add prior active medications for cross-visit DDI checking
  const priorDescriptors: DrugDescriptor[] = priorMedications.map((rx) => {
    const inv = inventory.find((d) => d.id === rx.drugId);
    return {
      id: rx.drugId,
      brandName: rx.drugName,
      genericName: rx.genericName,
      category: inv?.category,
      source: "prior_active" as const,
    };
  });

  // 1. Drug-Allergy & Cross-Reactivity Check
  for (const drug of allDrugs) {
    const conflict = findDrugAllergyConflict(
      patient.allergies,
      drug.brandName,
      drug.genericName,
      drug.category
    );
    if (conflict) {
      const altKeywords =
        drug.category?.toLowerCase().includes("antibiotic")
          ? ["zithromax", "azithromycin"]
          : ["panadol", "paracetamol"];
      const alt = findSafeAlternative(inventory, patient, altKeywords);

      pushAlert({
        id: `allergy-${drug.brandName}-${conflict}`,
        severity: "critical",
        category: "allergy",
        titleAr: `حساسية دوائية خطيرة: ${drug.brandName}`,
        detailAr: `يتعارض ${drug.brandName} (${drug.genericName}) مع حساسية المريض المسجلة (${conflict}) مع احتمالية تصالب مناعي حاد.`,
        recommendationAr: alt
          ? `أوقف اختيار هذا الدواء واستبدله ببديل آمن متوفر بالصيدلية: ${alt.brandName} (${alt.genericName}).`
          : "يُمنع صرف هذا الدواء — يرجى اختيار بديل من مجموعة دوائية مختلفة تماماً.",
        involvedDrugs: [drug.brandName],
        suggestedAlternativeDrugId: alt?.id,
        suggestedAlternativeName: alt ? `${alt.brandName} (${alt.genericName})` : undefined,
      });
    }
  }

  // 2. Drug-Drug Interactions (Current Rx + Candidate + Prior Active Meds)
  const combinedForDdi = [...allDrugs, ...priorDescriptors];
  for (const rule of DDI_RULES) {
    const matchA = allDrugs.find((d) => matchesAny(normalizeDrug(d), rule.groupA));
    const matchB = combinedForDdi.find(
      (d) => d !== matchA && matchesAny(normalizeDrug(d), rule.groupB)
    );
    const revMatchA = !matchA
      ? combinedForDdi.find((d) => matchesAny(normalizeDrug(d), rule.groupA))
      : undefined;
    const revMatchB =
      !matchA && revMatchA
        ? allDrugs.find((d) => d !== revMatchA && matchesAny(normalizeDrug(d), rule.groupB))
        : undefined;

    const pairA = matchA ?? revMatchA;
    const pairB = matchB ?? revMatchB;

    if (pairA && pairB) {
      const priorNote =
        pairA.source === "prior_active" || pairB.source === "prior_active"
          ? " (يشمل دواءً من زيارة سابقة للمريض)"
          : "";
      pushAlert({
        id: rule.id,
        severity: rule.severity,
        category: "ddi",
        titleAr: `${rule.titleAr}${priorNote}`,
        detailAr: rule.detailAr,
        recommendationAr: rule.recommendationAr,
        involvedDrugs: [pairA.brandName, pairB.brandName],
      });
    }
  }

  // 3. Drug-Condition Contraindications
  const conditionBlob = `${patient.chronicConditions.join(" ")} ${diagnosisText}`.toLowerCase();
  if (conditionBlob.trim()) {
    for (const rule of CONDITION_RULES) {
      if (!matchesAny(conditionBlob, rule.conditionKeywords)) continue;
      const offending = allDrugs.find((d) => matchesAny(normalizeDrug(d), rule.drugKeywords));
      if (!offending) continue;

      const alt = rule.alternativeKeywords
        ? findSafeAlternative(inventory, patient, rule.alternativeKeywords)
        : undefined;

      pushAlert({
        id: `${rule.id}-${offending.brandName}`,
        severity: rule.severity,
        category: "condition",
        titleAr: rule.titleAr,
        detailAr: rule.detailAr,
        recommendationAr: rule.recommendationAr,
        involvedDrugs: [offending.brandName],
        suggestedAlternativeDrugId: alt?.id,
        suggestedAlternativeName: alt ? `${alt.brandName} (${alt.genericName})` : undefined,
      });
    }
  }

  // 4. Pregnancy & Lactation Guard
  if (isPregnantOrLactating) {
    for (const rule of PREGNANCY_RULES) {
      const offending = allDrugs.find((d) => matchesAny(normalizeDrug(d), rule.drugKeywords));
      if (!offending) continue;

      const alt = rule.alternativeKeywords
        ? findSafeAlternative(inventory, patient, rule.alternativeKeywords)
        : undefined;

      pushAlert({
        id: `preg-${offending.brandName}`,
        severity: rule.severity,
        category: "pregnancy",
        titleAr: `${rule.titleAr} — ${offending.brandName}`,
        detailAr: `[${rule.categoryLabel}] ${rule.detailAr}`,
        recommendationAr: rule.recommendationAr,
        involvedDrugs: [offending.brandName],
        suggestedAlternativeDrugId: alt?.id,
        suggestedAlternativeName: alt ? `${alt.brandName} (${alt.genericName})` : undefined,
      });
    }
  }

  // 5. Pediatric Age-Specific Guard (e.g., Diclofenac / Adult-strength warnings for children)
  if (patient.age < 14) {
    const nsaidForChild = allDrugs.find((d) =>
      matchesAny(normalizeDrug(d), ["cataflam", "diclofenac", "aspirin"])
    );
    if (nsaidForChild) {
      const alt = findSafeAlternative(inventory, patient, ["panadol", "paracetamol"]);
      pushAlert({
        id: `ped-nsaid-${nsaidForChild.brandName}`,
        severity: "critical",
        category: "dosing",
        titleAr: `تحذير طب أطفال: ${nsaidForChild.brandName} غير ملائم لعمر ${patient.age} سنوات`,
        detailAr: `لا يُنصح بـ ${nsaidForChild.brandName} بتركيز البالغين للأطفال دون 14 عاماً.`,
        recommendationAr:
          "استخدم حاسبة الجرعات بالوزن أدناه أو استبدله بـ Paracetamol بجرعة محسوبة بالوزن (10–15 mg/kg).",
        involvedDrugs: [nsaidForChild.brandName],
        suggestedAlternativeDrugId: alt?.id,
        suggestedAlternativeName: alt ? `${alt.brandName} (${alt.genericName})` : undefined,
      });
    }
  }

  // Sort: critical -> moderate -> info
  const order: Record<SafetySeverity, number> = { critical: 0, moderate: 1, info: 2 };
  alerts.sort((a, b) => order[a.severity] - order[b.severity]);

  const criticalCount = alerts.filter((a) => a.severity === "critical").length;
  const moderateCount = alerts.filter((a) => a.severity === "moderate").length;
  const infoCount = alerts.filter((a) => a.severity === "info").length;

  const score = Math.max(15, 100 - criticalCount * 35 - moderateCount * 15 - infoCount * 5);
  const status: SafetyEvaluationResult["status"] =
    criticalCount > 0 ? "critical" : moderateCount > 0 ? "caution" : "safe";

  return {
    score,
    status,
    alerts,
    criticalCount,
    moderateCount,
    infoCount,
    checkedDrugCount: allDrugs.length,
  };
}
