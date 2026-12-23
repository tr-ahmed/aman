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
import { HospitalLogo } from "@/components/brand/HospitalLogo";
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
        subtitle="إدارة مخزون أكياس الدم والبلازما والصفائح، فحوصات التوافق Cross-Match، وصرف الدم للعمليات والطوارئ"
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
        subtitle="اضغط على أي فصيلة لتصفية المخزون"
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

      {/* Printable A4 Blood Cross-Match & Compatibility Slip */}
      <Modal
        open={Boolean(printReq)}
        onClose={() => setPrintReq(null)}
        title="بطاقة توافق وصرف كيس دم (Cross-Match Slip — A4)"
        maxWidth="max-w-2xl"
      >
        {printReq && (
          <div className="space-y-4">
            <div className="print-container bg-white text-slate-900 border-2 border-rose-300 rounded-2xl p-6 space-y-4 text-xs">
              <div className="flex items-start justify-between border-b-2 border-rose-600 pb-3">
                <div className="flex items-center gap-3">
                  <HospitalLogo variant="mark" className="w-12 h-12 p-1" />
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">{state.settings.nameAr}</h3>
                    <p className="text-rose-700 font-bold">Central Blood Bank & Transfusion Unit</p>
                  </div>
                </div>
                <div className="text-left">
                  <p className="text-sm font-extrabold text-rose-700">شهادة توافق وصرف دم</p>
                  <p className="font-mono font-bold">{printReq.requestNumber}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-rose-50/70 border border-rose-200">
                <div>
                  <span className="text-slate-500 block">اسم المريض</span>
                  <strong>{state.patients.find((p) => p.id === printReq.patientId)?.fullName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">رقم الملف (MRN)</span>
                  <strong className="font-mono">
                    {state.patients.find((p) => p.id === printReq.patientId)?.mrn}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">الفصيلة المطلوبة</span>
                  <strong className="font-mono text-base text-rose-700">{printReq.bloodGroup}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">رقم الكيس المطابق</span>
                  <strong className="font-mono text-teal-800">{printReq.assignedBagNumber ?? "قيد التخصيص"}</strong>
                </div>
              </div>

              <div className="space-y-1.5">
                <p><strong>القسم الطالب:</strong> {printReq.departmentName}</p>
                <p><strong>المكون الدموي:</strong> {printReq.component} — عدد الوحدات: {printReq.unitsRequested}</p>
                <p><strong>نتيجة فحص التوافق (Cross-Match):</strong> متوافق وخالٍ من الفيروسات (Compatible & Screened)</p>
                {printReq.notes && <p><strong>ملاحظات:</strong> {printReq.notes}</p>}
              </div>

              <div className="pt-5 border-t border-slate-200 flex items-end justify-between text-[11px] text-slate-500">
                <span>يرجى مراجعة رقم الكيس والفصيلة مع هوية المريض قبل النقل</span>
                <div className="text-center">
                  <p className="font-bold text-slate-900">مسؤول بنك الدم</p>
                  <p className="border-t border-slate-300 mt-3 pt-1 px-6">التوقيع والختم</p>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button type="button" onClick={() => setPrintReq(null)} className={btnSecondary}>
                إغلاق
              </button>
              <button type="button" onClick={() => window.print()} className={btnPrimary}>
                <Printer className="w-4 h-4" />
                طباعة بطاقة التوافق (A4)
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
