"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Droplet,
  FlaskConical,
  Plus,
  Printer,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { todayStr, useHis } from "@/store/HisContext";
import { SmartPatientPicker } from "@/components/patients/SmartPatientPicker";
import type { BloodComponentType, BloodGroupCode, BloodRequest } from "@/types/his";
import { OfficialHospitalForm } from "@/components/print/OfficialHospitalForm";
import {
  Badge,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

const BLOOD_GROUPS: BloodGroupCode[] = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];
const COMPONENTS: BloodComponentType[] = [
  "PRBCs (كريات حمراء)",
  "Whole Blood (دم كامل)",
  "FFP (بلازما)",
  "Platelets (صفائح)",
];

export default function BloodBankPage() {
  const { state, addBloodUnit, createBloodRequest, updateBloodRequestStatus } = useHis();

  const [tab, setTab] = useState<"requests" | "inventory">("requests");
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [donorOpen, setDonorOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [printReq, setPrintReq] = useState<BloodRequest | null>(null);

  const [donorForm, setDonorForm] = useState({
    bloodGroup: "O+" as BloodGroupCode,
    component: "PRBCs (كريات حمراء)" as BloodComponentType,
    volumeMl: 450,
    donorName: "",
    donorPhone: "",
    collectedDate: todayStr(),
    expiryDate: "2027-02-05",
    screeningStatus: "cleared" as "cleared" | "pending" | "quarantine",
  });

  const [reqForm, setReqForm] = useState({
    patientId: state.patients[0]?.id ?? "",
    doctorId: state.staff.find((s) => s.role === "doctor")?.id ?? "",
    departmentName: "غرف العمليات (OR-1)",
    bloodGroup: "O+" as BloodGroupCode,
    component: "PRBCs (كريات حمراء)" as BloodComponentType,
    unitsRequested: 1,
    priority: "urgent" as BloodRequest["priority"],
    notes: "",
  });

  const availableUnits = state.bloodUnits.filter((u) => u.status === "available");
  const reservedUnits = state.bloodUnits.filter((u) => u.status === "reserved");
  const pendingRequests = state.bloodRequests.filter(
    (r) => r.status === "requested" || r.status === "cross_matched"
  );

  const countByGroup = (bg: BloodGroupCode) =>
    availableUnits.filter((u) => u.bloodGroup === bg).length;

  const criticalGroups = BLOOD_GROUPS.filter((bg) => countByGroup(bg) === 0);

  const filteredUnits = state.bloodUnits.filter((u) =>
    groupFilter === "all" ? true : u.bloodGroup === groupFilter
  );

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!donorForm.donorName.trim()) return;
    addBloodUnit(donorForm);
    setDonorOpen(false);
    setDonorForm((prev) => ({ ...prev, donorName: "", donorPhone: "" }));
  };

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    createBloodRequest(reqForm);
    setRequestOpen(false);
    setReqForm((prev) => ({ ...prev, notes: "" }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="بنك الدم المركزي والتوافق (Blood Bank & Transfusion)"
        actions={
          <>
            <button type="button" onClick={() => setDonorOpen(true)} className={btnSecondary}>
              <UserPlus className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              تسجيل تبرع / كيس دم جديد
            </button>
            <button type="button" onClick={() => setRequestOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              طلب صرف دم لمريض
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="أكياس الدم المتاحة الآن"
          value={availableUnits.length}
          subtitle="مفحوصة وخالية من الفيروسات"
          icon={Droplet}
          tone="rose"
        />
        <StatCard
          title="محجوزة بالتوافق (Cross-Matched)"
          value={reservedUnits.length}
          icon={ShieldCheck}
          tone="sky"
        />
        <StatCard
          title="طلبات صرف قيد التنفيذ"
          value={pendingRequests.length}
          icon={FlaskConical}
          tone="amber"
        />
        <StatCard
          title="فصائل رصيدها صفر (نقص حرج)"
          value={criticalGroups.length}
          subtitle={criticalGroups.length ? criticalGroups.join(" • ") : "جميع الفصائل متوفرة"}
          icon={AlertTriangle}
          tone={criticalGroups.length > 0 ? "rose" : "emerald"}
        />
      </div>

      {/* 8-Blood-Type Visual Stock Matrix */}
      <Card
        title="مخزون الفصائل المتاح لحظياً (Live Blood Group Stock)"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {BLOOD_GROUPS.map((bg) => {
            const count = countByGroup(bg);
            const active = groupFilter === bg;
            const isCritical = count === 0;
            return (
              <button
                key={bg}
                type="button"
                onClick={() => {
                  setGroupFilter(active ? "all" : bg);
                  setTab("inventory");
                }}
                className={`p-3.5 rounded-2xl border-2 text-center transition cursor-pointer ${
                  active
                    ? "border-rose-600 bg-rose-50 dark:bg-rose-950/60 ring-2 ring-rose-500/20"
                    : isCritical
                      ? "border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/30"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-rose-300"
                }`}
              >
                <span className="text-xl font-black font-mono text-rose-600 dark:text-rose-400">
                  {bg}
                </span>
                <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                  {count} كيس
                </p>
                <span
                  className={`text-[10px] font-bold ${
                    isCritical
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {isCritical ? "غير متاح!" : "متوفر"}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("requests")}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
            tab === "requests"
              ? "bg-teal-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          }`}
        >
          طلبات الدم والتوافق ({state.bloodRequests.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("inventory")}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
            tab === "inventory"
              ? "bg-teal-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          }`}
        >
          سجل أكياس الدم والمتبرعين ({filteredUnits.length})
        </button>
      </div>

      {/* TAB 1: BLOOD REQUESTS */}
      {tab === "requests" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.bloodRequests.length === 0 ? (
            <Card className="lg:col-span-2">
              <EmptyState icon={Droplet} title="لا توجد طلبات دم مسجلة حالياً" />
            </Card>
          ) : (
            state.bloodRequests.map((req) => {
              const pat = state.patients.find((p) => p.id === req.patientId);
              const doc = state.staff.find((s) => s.id === req.doctorId);
              const matchingAvailable = availableUnits.find((u) => u.bloodGroup === req.bloodGroup);
              return (
                <Card key={req.id}>
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded-md">
                            {req.requestNumber}
                          </span>
                          <Badge variant="rose">{req.bloodGroup}</Badge>
                          <Badge
                            variant={
                              req.priority === "emergency"
                                ? "rose"
                                : req.priority === "urgent"
                                  ? "amber"
                                  : "slate"
                            }
                          >
                            {req.priority === "emergency"
                              ? "طارئ فوري"
                              : req.priority === "urgent"
                                ? "عاجل"
                                : "عادي"}
                          </Badge>
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">
                          {pat?.fullName}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {req.departmentName} • {doc?.name} • {req.component} ({req.unitsRequested}{" "}
                          وحدة)
                        </p>
                      </div>
                      <Badge
                        variant={
                          req.status === "issued"
                            ? "emerald"
                            : req.status === "cross_matched"
                              ? "sky"
                              : req.status === "cancelled"
                                ? "slate"
                                : "amber"
                        }
                      >
                        {req.status === "issued"
                          ? "تم الصرف"
                          : req.status === "cross_matched"
                            ? "تم التوافق (محجوز)"
                            : req.status === "cancelled"
                              ? "ملغي"
                              : "بانتظار التوافق"}
                      </Badge>
                    </div>

                    {req.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 p-2.5 rounded-xl">
                        {req.notes}
                      </p>
                    )}

                    {req.assignedBagNumber && (
                      <p className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
                        الكيس المخصّص: {req.assignedBagNumber}
                      </p>
                    )}

                    <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setPrintReq(req)}
                        className={btnSecondary}
                      >
                        <Printer className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        بطاقة التوافق (A4)
                      </button>
                      {req.status === "requested" && (
                        <button
                          type="button"
                          disabled={!matchingAvailable}
                          onClick={() =>
                            updateBloodRequestStatus(
                              req.id,
                              "cross_matched",
                              matchingAvailable?.bagNumber
                            )
                          }
                          className={btnSecondary}
                        >
                          <FlaskConical className="w-4 h-4 text-sky-600" />
                          {matchingAvailable
                            ? `اعتماد التوافق وحجز (${matchingAvailable.bagNumber})`
                            : "لا يوجد كيس مطابق متاح"}
                        </button>
                      )}
                      {(req.status === "cross_matched" || req.status === "requested") && (
                        <button
                          type="button"
                          disabled={!req.assignedBagNumber && !matchingAvailable}
                          onClick={() =>
                            updateBloodRequestStatus(
                              req.id,
                              "issued",
                              req.assignedBagNumber ?? matchingAvailable?.bagNumber
                            )
                          }
                          className={btnPrimary}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          صرف الدم وإصدار الفاتورة
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: INVENTORY TABLE */}
      {tab === "inventory" && (
        <Card
          title="سجل أكياس الدم والمشتقات"
          noPadding
          action={
            groupFilter !== "all" && (
              <button
                type="button"
                onClick={() => setGroupFilter("all")}
                className="text-xs font-bold text-teal-700 dark:text-teal-400 cursor-pointer"
              >
                عرض جميع الفصائل
              </button>
            )
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">رقم الكيس</th>
                  <th className="px-4 py-3">الفصيلة والمكون</th>
                  <th className="px-4 py-3">المتبرع</th>
                  <th className="px-4 py-3">تاريخ التجميع / الانتهاء</th>
                  <th className="px-4 py-3">فحص الفيروسات</th>
                  <th className="px-4 py-3">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUnits.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-mono font-extrabold text-rose-700 dark:text-rose-400">
                      {u.bagNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="rose">{u.bloodGroup}</Badge>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {u.component}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">{u.volumeMl} ml</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800 dark:text-slate-200">{u.donorName}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{u.donorPhone}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                      <p>سحب: {u.collectedDate}</p>
                      <p className="text-amber-700 dark:text-amber-400">انتهاء: {u.expiryDate}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.screeningStatus === "cleared" ? "emerald" : "amber"}>
                        {u.screeningStatus === "cleared" ? "آمن (Cleared)" : "قيد الفحص"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          u.status === "available"
                            ? "emerald"
                            : u.status === "reserved"
                              ? "sky"
                              : "slate"
                        }
                      >
                        {u.status === "available"
                          ? "متاح"
                          : u.status === "reserved"
                            ? "محجوز لمريض"
                            : "تم الصرف"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Donor / Add Blood Unit Modal */}
      <Modal
        open={donorOpen}
        onClose={() => setDonorOpen(false)}
        title="تسجيل تبرع وإضافة كيس دم جديد"
      >
        <form onSubmit={handleAddUnit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>اسم المتبرع *</label>
              <input
                required
                value={donorForm.donorName}
                onChange={(e) => setDonorForm({ ...donorForm, donorName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>رقم هاتف المتبرع</label>
              <input
                value={donorForm.donorPhone}
                onChange={(e) => setDonorForm({ ...donorForm, donorPhone: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>فصيلة الدم</label>
              <select
                value={donorForm.bloodGroup}
                onChange={(e) =>
                  setDonorForm({ ...donorForm, bloodGroup: e.target.value as BloodGroupCode })
                }
                className={inputCls}
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>المكون الدموي</label>
              <select
                value={donorForm.component}
                onChange={(e) =>
                  setDonorForm({ ...donorForm, component: e.target.value as BloodComponentType })
                }
                className={inputCls}
              >
                {COMPONENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>الحجم (ml)</label>
              <input
                type="number"
                value={donorForm.volumeMl}
                onChange={(e) => setDonorForm({ ...donorForm, volumeMl: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>تاريخ انتهاء الصلاحية</label>
              <input
                type="date"
                value={donorForm.expiryDate}
                onChange={(e) => setDonorForm({ ...donorForm, expiryDate: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDonorOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              حفظ الكيس في بنك الدم
            </button>
          </div>
        </form>
      </Modal>

      {/* Blood Request Modal */}
      <Modal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="إصدار طلب صرف دم وتوافق (Cross-Match Request)"
      >
        <form onSubmit={handleCreateRequest} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <SmartPatientPicker
                value={reqForm.patientId}
                onChange={(patientId) => {
                  const pat = state.patients.find((p) => p.id === patientId);
                  const autoBg =
                    pat && pat.bloodGroup !== "غير محدد"
                      ? (pat.bloodGroup as BloodGroupCode)
                      : reqForm.bloodGroup;
                  setReqForm({ ...reqForm, patientId, bloodGroup: autoBg });
                }}
              />
            </div>
            <div>
              <label className={labelCls}>القسم الطالب</label>
              <select
                value={reqForm.departmentName}
                onChange={(e) => setReqForm({ ...reqForm, departmentName: e.target.value })}
                className={inputCls}
              >
                {state.departments
                  .filter((d) => d.isActive)
                  .map((d) => (
                    <option key={d.id} value={d.nameAr}>
                      {d.nameAr}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>الفصيلة المطلوبة</label>
              <select
                value={reqForm.bloodGroup}
                onChange={(e) =>
                  setReqForm({ ...reqForm, bloodGroup: e.target.value as BloodGroupCode })
                }
                className={inputCls}
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg} (متاح: {countByGroup(bg)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>المكون</label>
              <select
                value={reqForm.component}
                onChange={(e) =>
                  setReqForm({ ...reqForm, component: e.target.value as BloodComponentType })
                }
                className={inputCls}
              >
                {COMPONENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>عدد الوحدات</label>
              <input
                type="number"
                min={1}
                max={6}
                value={reqForm.unitsRequested}
                onChange={(e) =>
                  setReqForm({ ...reqForm, unitsRequested: Number(e.target.value) })
                }
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>الأولوية</label>
              <select
                value={reqForm.priority}
                onChange={(e) =>
                  setReqForm({ ...reqForm, priority: e.target.value as BloodRequest["priority"] })
                }
                className={inputCls}
              >
                <option value="routine">عادي</option>
                <option value="urgent">عاجل</option>
                <option value="emergency">طارئ فوري</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>ملاحظات طبية</label>
              <input
                value={reqForm.notes}
                onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })}
                placeholder="مثال: تجهيز قبل الجراحة — Hb 8.2"
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRequestOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              إرسال الطلب لبنك الدم
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable A4 Blood Request Form (Official MOH / GAHAR Layout F-AMN-042) */}
      <Modal
        open={Boolean(printReq)}
        onClose={() => setPrintReq(null)}
        title="إذن صرف دم ومشتقاته (BLOOD REQUEST FORM — A4)"
        maxWidth="max-w-3xl"
      >
        {printReq && (() => {
          const pat = state.patients.find((p) => p.id === printReq.patientId);
          const doc = state.staff.find((s) => s.id === printReq.doctorId);
          const compList = [
            { label: "Whole Blood", match: printReq.component.includes("Whole Blood") },
            { label: "Packed RBCs", match: printReq.component.includes("PRBC") },
            { label: "Filtered packed RBCs", match: false },
            { label: "Irradiated packed RBCs", match: false },
            { label: "Fresh Frozen Plasma (FFP)", match: printReq.component.includes("FFP") },
            { label: "Platelet concentrate", match: printReq.component.includes("Platelets") },
            { label: "Cryo Precipitate", match: false },
            { label: "Irradiated Platelets", match: false },
            { label: "Others", match: false },
          ];
          return (
            <div className="space-y-4">
              <OfficialHospitalForm
                settings={state.settings}
                titleAr="إذن صرف دم ومشتقاته"
                titleEn="BLOOD REQUEST FORM"
                formCode="F-AMN-042"
                patientName={pat?.fullName}
                patientMrn={pat?.mrn}
                originalCopyLabel="الأصل : بنك الدم"
                patientCopyLabel="الصورة : بملف المريض"
                signatures={[
                  { titleEn: "Ordering Physician", name: doc?.name ?? state.currentUser.name, showTime: true },
                  { titleEn: "Request Entered By", name: state.currentUser.name, showSignatureLine: true },
                  { titleEn: "Blood Bank Physician", showTime: true },
                ]}
              >
                {/* Patient Clinical Demographics Box */}
                <div className="border border-slate-900 p-2.5 space-y-1.5 text-[11px]" dir="ltr">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1.5">
                    <div className="flex items-baseline gap-1">
                      <span className="font-bold shrink-0">Date of Birth:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center">
                        {pat?.dateOfBirth || ""}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-bold shrink-0">Sex:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 text-center font-bold">
                        {pat?.gender === "male" ? "Male" : pat?.gender === "female" ? "Female" : ""}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-bold shrink-0">Date of Ordering:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center">
                        {printReq.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-bold shrink-0">Blood Group:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono font-black text-center text-rose-700">
                        {printReq.bloodGroup}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-bold shrink-0">Age:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 text-center">
                        {pat ? `${pat.age} Years` : ""}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-bold shrink-0">Bag No.:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center font-bold">
                        {printReq.assignedBagNumber ?? "Pending"}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-bold shrink-0">Dept.:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 text-center truncate">
                        {printReq.departmentName}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-bold shrink-0">Ticket No.:</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 font-mono text-center">
                        {printReq.requestNumber}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2 pt-0.5">
                    <span className="font-extrabold shrink-0">Diagnosis / ICD-10:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700 font-bold text-right" dir="rtl">
                      {printReq.notes || "حالة تستدعي نقل دم ومشتقاته"}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-extrabold shrink-0">Cause of transfusion:</span>
                    <span className="flex-1 border-b border-dotted border-slate-700">
                      {" "}
                    </span>
                  </div>
                </div>

                {/* Two-Column Split: Components & Amount | Order Status & Clinical Justification */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-1" dir="ltr">
                  {/* Left: Components Checklist */}
                  <div className="sm:col-span-6 sm:border-r border-slate-800 sm:pr-4 space-y-2">
                    <div className="flex items-center justify-between pb-1 border-b border-slate-900 font-extrabold text-xs">
                      <span>Components</span>
                      <span>Amount</span>
                    </div>
                    <div className="space-y-2 pt-1">
                      {compList.map((c) => (
                        <div key={c.label} className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-slate-900 text-[10px] font-black leading-none bg-white">
                              {c.match ? "✓" : ""}
                            </span>
                            <span className={c.match ? "font-black" : "font-medium"}>= {c.label}</span>
                          </div>
                          <span className="w-24 border-b border-dotted border-slate-700 text-center font-mono font-extrabold">
                            {c.match ? printReq.unitsRequested : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Order Status & Clinical History */}
                  <div className="sm:col-span-6 space-y-2.5">
                    <div className="flex items-center justify-between pb-1 border-b border-slate-900 font-extrabold text-xs">
                      <span>Order Status</span>
                      <span>Time of Order</span>
                    </div>

                    <div className="space-y-2">
                      {[
                        { key: "routine", label: "Scheduled", color: "text-teal-700" },
                        { key: "urgent", label: "Emergency", color: "text-emerald-700" },
                        { key: "emergency", label: "High emergency", color: "text-rose-700", sub: "(Without cross matching)" },
                      ].map((st) => {
                        const active = printReq.priority === st.key;
                        return (
                          <div key={st.key}>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border border-slate-900">
                                  {active && <span className="w-2 h-2 rounded-full bg-slate-900" />}
                                </span>
                                <span className={`font-extrabold ${st.color}`}>{st.label}</span>
                              </div>
                              <span className="w-28 border-b border-dotted border-slate-700 text-center font-mono text-[10px]">
                                {active ? printReq.createdAt : ""}
                              </span>
                            </div>
                            {st.sub && <p className="text-[9px] text-slate-600 pl-5">{st.sub}</p>}
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-1 space-y-1">
                      <p className="font-extrabold">Dispense type / نوع الصرف:</p>
                      <p className="font-bold text-[10px]">Full unit / وحدة كاملة</p>
                      <p className="text-[10px] font-bold text-rose-700 leading-snug">
                        Neonate &lt; 4 months: red cells collected ≤ 5 days only / رضيع أقل من 4 شهور: دم لا يزيد عمره عن 5 أيام
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-1 text-[10px]">
                      <div>
                        <p className="font-extrabold">Justification:</p>
                        <div className="border-b border-dotted border-slate-700 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-700">History of previous blood transfusion:</p>
                        <div className="border-b border-dotted border-slate-700 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-700">History of previous blood transfusion reaction:</p>
                        <div className="border-b border-dotted border-slate-700 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-700">Other clinical data (pregnancy, BP, kidney, Hb):</p>
                        <div className="border-b border-dotted border-slate-700 h-4" />
                      </div>
                    </div>
                  </div>
                </div>
              </OfficialHospitalForm>

              <div className="flex justify-end gap-2 no-print">
                <button type="button" onClick={() => setPrintReq(null)} className={btnSecondary}>
                  إغلاق
                </button>
                <button type="button" onClick={() => window.print()} className={btnPrimary}>
                  <Printer className="w-4 h-4" />
                  طباعة إذن صرف الدم (A4)
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
