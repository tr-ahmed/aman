"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Phone,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import type { Patient } from "@/types/his";
import {
  detectPatientLookupType,
  matchExistingPatients,
  parseEgyptianNationalId,
  transliterateArabicNameToEnglish,
} from "@/utils/egyptianSmartInput";
import { Badge, btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/ui/UiKit";

export function SmartPatientPicker({
  value,
  onChange,
  label = "البحث الذكي عن المريض (الاسم / الرقم القومي / الموبايل / MRN) *",
  placeholder = "ابحث بالاسم أو الرقم القومي (14 رقم) أو الموبايل للتأكد من تسجيله مسبقاً...",
  allowQuickRegister = true,
  compact = false,
}: {
  value: string;
  onChange: (patientId: string) => void;
  label?: string;
  placeholder?: string;
  allowQuickRegister?: boolean;
  compact?: boolean;
}) {
  const { state, registerPatient, notify } = useHis();

  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  // Quick-register state
  const [qForm, setQForm] = useState({
    fullName: "",
    fullNameEn: "",
    nationalId: "",
    phone: "",
    gender: "male" as "male" | "female",
    age: 30,
    dateOfBirth: "1996-01-01",
    bloodGroup: "غير محدد" as Patient["bloodGroup"],
    address: "محافظة بني سويف",
  });

  const selectedPatient = useMemo(
    () => state.patients.find((p) => p.id === value) ?? null,
    [state.patients, value]
  );

  const normalizedQuery = query.trim().toLowerCase();
  const lookupInfo = useMemo(() => detectPatientLookupType(query), [query]);

  const rankedMatches = useMemo(() => {
    if (!normalizedQuery) {
      return state.patients.slice(0, 6).map((patient) => ({
        patient,
        confidence: "possible" as const,
        matchReason: "",
        score: 0,
      }));
    }
    return matchExistingPatients(query, state.patients);
  }, [state.patients, normalizedQuery, query]);

  const exactDuplicate = useMemo(() => {
    if (!normalizedQuery) return null;
    const first = rankedMatches[0];
    return first && first.confidence === "exact" ? first.patient : null;
  }, [rankedMatches, normalizedQuery]);

  const openQuickRegisterFromQuery = () => {
    const raw = query.trim();
    const digits = raw.replace(/\D/g, "");
    let fullName = "";
    let fullNameEn = "";
    let nationalId = "";
    let phone = "";
    let gender: "male" | "female" = "male";
    let age = 30;
    let dateOfBirth = "1996-01-01";
    let address = "محافظة بني سويف";

    if (/^\d{14}$/.test(digits)) {
      nationalId = digits;
      const parsed = parseEgyptianNationalId(digits);
      if (parsed.isValid) {
        if (parsed.dateOfBirth) dateOfBirth = parsed.dateOfBirth;
        if (parsed.age !== undefined) age = parsed.age;
        if (parsed.gender) gender = parsed.gender;
        if (parsed.governorate) address = `محافظة ${parsed.governorate}`;
      }
    } else if (/^01[0125]\d{5,8}$/.test(digits)) {
      phone = digits;
    } else if (raw && !/^\d+$/.test(raw)) {
      fullName = raw;
      fullNameEn = transliterateArabicNameToEnglish(raw);
    }

    setQForm({
      fullName,
      fullNameEn,
      nationalId,
      phone,
      gender,
      age,
      dateOfBirth,
      bloodGroup: "غير محدد",
      address,
    });
    setQuickAddOpen(true);
    setDropdownOpen(false);
  };

  const handleNationalIdChange = (raw: string) => {
    const parsed = parseEgyptianNationalId(raw);
    setQForm((prev) => ({
      ...prev,
      nationalId: parsed.cleaned,
      dateOfBirth: parsed.isValid && parsed.dateOfBirth ? parsed.dateOfBirth : prev.dateOfBirth,
      age: parsed.isValid && parsed.age !== undefined ? parsed.age : prev.age,
      gender: parsed.isValid && parsed.gender ? parsed.gender : prev.gender,
      address: parsed.isValid && parsed.governorate ? `محافظة ${parsed.governorate}` : prev.address,
    }));
  };

  const handleQuickSave = () => {
    if (!qForm.fullName.trim()) {
      notify("warning", "يرجى إدخال اسم المريض أولاً");
      return;
    }
    if (qForm.nationalId) {
      const existing = state.patients.find((p) => p.nationalId === qForm.nationalId);
      if (existing) {
        notify("warning", `المريض مسجل بالفعل برقم ملف ${existing.mrn} — تم اختياره تلقائياً`);
        onChange(existing.id);
        setQuickAddOpen(false);
        setQuery("");
        return;
      }
    }
    const created = registerPatient({
      fullName: qForm.fullName.trim(),
      fullNameEn: qForm.fullNameEn.trim() || transliterateArabicNameToEnglish(qForm.fullName),
      nationalId: qForm.nationalId.trim() || "—",
      phone: qForm.phone.trim() || "—",
      gender: qForm.gender,
      age: Number(qForm.age) || 30,
      dateOfBirth: qForm.dateOfBirth,
      bloodGroup: qForm.bloodGroup,
      address: qForm.address.trim() || "محافظة بني سويف",
      insuranceCoveragePercent: 0,
      allergies: [],
      chronicConditions: [],
      emergencyContactName: "",
      emergencyContactPhone: "",
    });
    onChange(created.id);
    setQuickAddOpen(false);
    setQuery("");
  };

  const qNidParsed = qForm.nationalId ? parseEgyptianNationalId(qForm.nationalId) : null;
  const qNidDuplicate =
    qForm.nationalId.length === 14
      ? state.patients.find((p) => p.nationalId === qForm.nationalId)
      : undefined;

  return (
    <div className="space-y-2">
      {label && <label className={labelCls}>{label}</label>}

      {/* Selected Patient Card */}
      {selectedPatient && !quickAddOpen ? (
        <div
          className={`${
            compact ? "p-2.5" : "p-3"
          } rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-300 dark:border-teal-800 flex flex-wrap items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                  {selectedPatient.fullName}
                </p>
                <Badge variant="teal">{selectedPatient.mrn}</Badge>
                {selectedPatient.bloodGroup !== "غير محدد" && (
                  <Badge variant="rose">{selectedPatient.bloodGroup}</Badge>
                )}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                <span>
                  {selectedPatient.age} سنة • {selectedPatient.gender === "male" ? "ذكر" : "أنثى"}
                </span>
                <span className="font-mono" dir="ltr">
                  {selectedPatient.phone}
                </span>
                {selectedPatient.nationalId && selectedPatient.nationalId !== "—" && (
                  <span className="font-mono text-slate-400" dir="ltr">
                    ID: {selectedPatient.nationalId}
                  </span>
                )}
              </p>
              {selectedPatient.allergies.length > 0 && (
                <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 mt-0.5 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  حساسية: {selectedPatient.allergies.join("، ")}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onChange("");
              setQuery("");
              setDropdownOpen(true);
            }}
            className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-500 transition cursor-pointer shrink-0"
          >
            تغيير المريض
          </button>
        </div>
      ) : !quickAddOpen ? (
        /* Smart Search Input + Live Results Panel */
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-teal-600 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder={placeholder}
              className={`${inputCls} pr-9 pl-9 text-xs`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Exact match verification banner */}
          {exactDuplicate && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  المريض مسجل مسبقاً في النظام: <strong>{exactDuplicate.fullName}</strong> ({exactDuplicate.mrn})
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChange(exactDuplicate.id);
                  setDropdownOpen(false);
                  setQuery("");
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 cursor-pointer shrink-0"
              >
                اختياره الآن
              </button>
            </div>
          )}

          {/* Live Matching Results List */}
          {(dropdownOpen || query.trim().length > 0) && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-600 dark:text-slate-300">
                  {query.trim()
                    ? rankedMatches.length > 0
                      ? `تم العثور على ${rankedMatches.length} مريض مسجل مسبقاً${lookupInfo.labelAr ? ` • ${lookupInfo.labelAr}` : ""}`
                      : `المريض غير مسجل في النظام بعد${lookupInfo.nationalIdInfo?.isValid ? ` (${lookupInfo.nationalIdInfo.gender === "male" ? "ذكر" : "أنثى"} • ${lookupInfo.nationalIdInfo.age} سنة)` : ""}`
                    : `أحدث المرضى المسجلين (${state.patients.length} مريض إجمالاً)`}
                </span>
                {allowQuickRegister && (
                  <button
                    type="button"
                    onClick={openQuickRegisterFromQuery}
                    className="inline-flex items-center gap-1 font-extrabold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    + تسجيل مريض جديد فوراً
                  </button>
                )}
              </div>

              {rankedMatches.length > 0 ? (
                <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {rankedMatches.map(({ patient: p, matchReason, confidence }) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onChange(p.id);
                        setDropdownOpen(false);
                        setQuery("");
                      }}
                      className="w-full px-3 py-2.5 text-right hover:bg-teal-50/70 dark:hover:bg-teal-950/30 transition flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                            {p.fullName}
                          </span>
                          <Badge variant="slate">{p.mrn}</Badge>
                          {matchReason && (
                            <Badge variant={confidence === "exact" ? "emerald" : confidence === "high" ? "amber" : "teal"}>
                              {matchReason}
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span>
                            {p.age} سنة • {p.gender === "male" ? "ذكر" : "أنثى"}
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-mono" dir="ltr">
                            <Phone className="w-3 h-3" />
                            {p.phone}
                          </span>
                          <span className="font-mono" dir="ltr">
                            {p.nationalId}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400 shrink-0">
                        اختيار ←
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center space-y-2.5">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    لا يوجد مريض مسجل باسم أو رقم &quot;{query}&quot;
                  </p>
                  {allowQuickRegister && (
                    <button
                      type="button"
                      onClick={openQuickRegisterFromQuery}
                      className={btnPrimary}
                    >
                      <UserPlus className="w-4 h-4" />
                      تسجيل كمريض جديد الآن واختياره فوراً
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Inline Quick Registration Panel (Smart Egyptian National ID Auto-Fill) */
        <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border-2 border-sky-300 dark:border-sky-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                تسجيل مريض جديد سريع (بدون مغادرة الشاشة)
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setQuickAddOpen(false)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              رجوع للبحث
            </button>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className={labelCls}>الرقم القومي (14 رقم — فحص تلقائي واستخراج البيانات)</label>
              <input
                value={qForm.nationalId}
                onChange={(e) => handleNationalIdChange(e.target.value)}
                placeholder="29505122201234"
                maxLength={14}
                className={`${inputCls} text-xs font-mono ${
                  qNidDuplicate ? "border-rose-500 ring-2 ring-rose-500/20" : ""
                }`}
                dir="ltr"
              />
              {qNidParsed?.error && (
                <p className="text-[10px] font-bold text-rose-600 mt-0.5">{qNidParsed.error}</p>
              )}
              {qNidParsed?.isValid && !qNidDuplicate && (
                <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                  ✓ تم استخراج الميلاد ({qNidParsed.dateOfBirth}) • {qNidParsed.age} سنة • {qNidParsed.governorate}
                </p>
              )}
            </div>

            {qNidDuplicate ? (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-400 dark:border-rose-700 space-y-2 text-xs">
                <p className="font-black text-rose-900 dark:text-rose-200">
                  ممنوع التكرار — هذا الرقم القومي مسجل بالفعل للمريض: {qNidDuplicate.fullName} (
                  <span className="font-mono">{qNidDuplicate.mrn}</span>)
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChange(qNidDuplicate.id);
                      setQuickAddOpen(false);
                      setQuery("");
                    }}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 text-white font-extrabold hover:bg-emerald-700 cursor-pointer"
                  >
                    اعتماد الملف الموجود فوراً
                  </button>
                  <button
                    type="button"
                    onClick={() => setQForm((prev) => ({ ...prev, nationalId: "" }))}
                    className={`${btnSecondary} py-1.5 text-xs`}
                  >
                    تصحيح الرقم
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>اسم المريض الرباعي (عربي) *</label>
                    <input
                      value={qForm.fullName}
                      onChange={(e) =>
                        setQForm((prev) => ({
                          ...prev,
                          fullName: e.target.value,
                          fullNameEn: transliterateArabicNameToEnglish(e.target.value),
                        }))
                      }
                      placeholder="مثال: أحمد محمود عبد الله"
                      className={`${inputCls} text-xs`}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>رقم الموبايل</label>
                    <input
                      value={qForm.phone}
                      onChange={(e) => setQForm({ ...qForm, phone: e.target.value })}
                      placeholder="010xxxxxxxx"
                      className={`${inputCls} text-xs font-mono`}
                      dir="ltr"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:col-span-2">
                    <div>
                      <label className={labelCls}>السن</label>
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={qForm.age}
                        onChange={(e) => setQForm({ ...qForm, age: Number(e.target.value) })}
                        className={`${inputCls} text-xs font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>النوع</label>
                      <select
                        value={qForm.gender}
                        onChange={(e) =>
                          setQForm({ ...qForm, gender: e.target.value as "male" | "female" })
                        }
                        className={`${inputCls} text-xs`}
                      >
                        <option value="male">ذكر</option>
                        <option value="female">أنثى</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setQuickAddOpen(false)}
                    className={btnSecondary}
                  >
                    إلغاء
                  </button>
                  <button type="button" onClick={handleQuickSave} className={btnPrimary}>
                    <CheckCircle2 className="w-4 h-4" />
                    حفظ واختيار المريض فوراً
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
