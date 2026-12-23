"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flame,
  Plus,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { todayStr, useHis } from "@/store/HisContext";
import type { CssdCycle, MedicalEquipment } from "@/types/his";
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

export default function AssetsAndCssdPage() {
  const {
    state,
    addEquipment,
    updateEquipmentStatus,
    logEquipmentMaintenance,
    addCssdCycle,
    updateCssdStatus,
  } = useHis();

  const [tab, setTab] = useState<"equipment" | "cssd">("equipment");
  const [addEqOpen, setAddEqOpen] = useState(false);
  const [pmEq, setPmEq] = useState<MedicalEquipment | null>(null);
  const [pmNextDate, setPmNextDate] = useState("2027-03-23");
  const [pmNotes, setPmNotes] = useState("تمت المعايرة الوقائية وفحص السلامة الكهربائية بنجاح.");
  const [addCycleOpen, setAddCycleOpen] = useState(false);

  const [eqForm, setEqForm] = useState({
    assetCode: `BIO-EQ-${10 + state.equipment.length}`,
    name: "",
    manufacturer: "",
    serialNumber: "",
    departmentName: "الأشعة التشخيصية",
    location: "",
    status: "operational" as MedicalEquipment["status"],
    lastPmDate: todayStr(),
    nextPmDate: "2027-03-23",
    warrantyUntil: "2028-12-31",
    notes: "",
  });

  const [cycleForm, setCycleForm] = useState({
    autoclaveUnit: "Autoclave #1 (Steam 134°C)",
    trayName: "",
    targetDepartment: "غرف العمليات OR-1",
    temperatureC: 134,
    durationMinutes: 45,
    biologicalIndicator: "pending" as CssdCycle["biologicalIndicator"],
    status: "in_cycle" as CssdCycle["status"],
    operatorName: state.currentUser.name,
  });

  const operationalCount = state.equipment.filter((e) => e.status === "operational").length;
  const faultyCount = state.equipment.filter((e) => e.status === "faulty").length;
  const maintenanceCount = state.equipment.filter((e) => e.status === "maintenance").length;
  const sterileReadyCount = state.cssdCycles.filter((c) => c.status === "sterile_ready").length;

  const handleAddEq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eqForm.name.trim()) return;
    addEquipment(eqForm);
    setAddEqOpen(false);
    setEqForm((p) => ({ ...p, name: "", manufacturer: "", serialNumber: "", location: "" }));
  };

  const handleAddCycle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cycleForm.trayName.trim()) return;
    addCssdCycle(cycleForm);
    setAddCycleOpen(false);
    setCycleForm((p) => ({ ...p, trayName: "" }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الأجهزة الطبية والتعقيم المركزي (Biomedical & CSSD)"
        subtitle="إدارة صيانة ومعايرة الأجهزة الطبية، بلاغات الأعطال، وتتبع دورات تعقيم الآلات الجراحية"
        actions={
          <>
            <button type="button" onClick={() => setAddCycleOpen(true)} className={btnSecondary}>
              <Flame className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              بدء دورة تعقيم CSSD
            </button>
            <button type="button" onClick={() => setAddEqOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              تسجيل جهاز طبي جديد
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="أجهزة تعمل بكفاءة"
          value={`${operationalCount} / ${state.equipment.length}`}
          icon={Cpu}
          tone="emerald"
        />
        <StatCard
          title="قيد الصيانة الدورية"
          value={maintenanceCount}
          icon={Wrench}
          tone="amber"
        />
        <StatCard
          title="أعطال تتطلب تدخل فوري"
          value={faultyCount}
          icon={AlertTriangle}
          tone={faultyCount > 0 ? "rose" : "emerald"}
        />
        <StatCard
          title="أطقم جراحية معقمة وجاهزة"
          value={sterileReadyCount}
          icon={ShieldCheck}
          tone="sky"
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("equipment")}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
            tab === "equipment"
              ? "bg-teal-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          }`}
        >
          سجل الأجهزة الطبية والصيانة ({state.equipment.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("cssd")}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
            tab === "cssd"
              ? "bg-teal-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          }`}
        >
          وحدة التعقيم المركزي CSSD ({state.cssdCycles.length})
        </button>
      </div>

      {/* TAB 1: BIOMEDICAL EQUIPMENT */}
      {tab === "equipment" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.equipment.map((eq) => (
            <Card key={eq.id}>
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md">
                        {eq.assetCode}
                      </span>
                      <Badge variant="slate">{eq.departmentName}</Badge>
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">
                      {eq.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {eq.manufacturer} • SN: <span className="font-mono">{eq.serialNumber}</span> •{" "}
                      {eq.location}
                    </p>
                  </div>
                  <Badge
                    variant={
                      eq.status === "operational"
                        ? "emerald"
                        : eq.status === "maintenance"
                          ? "amber"
                          : "rose"
                    }
                  >
                    {eq.status === "operational"
                      ? "شغّال بكفاءة"
                      : eq.status === "maintenance"
                        ? "صيانة ومعايرة"
                        : "عطل متوقف!"}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                      آخر صيانة PM
                    </span>
                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                      {eq.lastPmDate}
                    </strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                      الصيانة القادمة
                    </span>
                    <strong className="font-mono text-teal-700 dark:text-teal-400">
                      {eq.nextPmDate}
                    </strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                      انتهاء الضمان
                    </span>
                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                      {eq.warrantyUntil}
                    </strong>
                  </div>
                </div>

                {eq.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-2.5 rounded-xl">
                    {eq.notes}
                  </p>
                )}

                <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {eq.status !== "faulty" && (
                    <button
                      type="button"
                      onClick={() =>
                        updateEquipmentStatus(eq.id, "faulty", "تم تسجيل بلاغ عطل وإخطار الهندسة الطبية")
                      }
                      className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    >
                      تبليغ عطل
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPmEq(eq)}
                    className={btnPrimary}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    اعتماد صيانة / معايرة
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 2: CSSD STERILIZATION CYCLES */}
      {tab === "cssd" && (
        <Card title="دورات التعقيم المركزي (CSSD Autoclave & Plasma Log)" noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">رقم الدورة</th>
                  <th className="px-4 py-3">طقم الآلات والقسم المستفيد</th>
                  <th className="px-4 py-3">جهاز التعقيم والمعايير</th>
                  <th className="px-4 py-3">المؤشر البيولوجي</th>
                  <th className="px-4 py-3">الحالة وإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.cssdCycles.map((cyc) => (
                  <tr key={cyc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-mono font-bold text-sky-700 dark:text-sky-400">
                      {cyc.cycleNumber}
                      <span className="block text-[10px] font-normal text-slate-400">
                        {cyc.timestamp}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{cyc.trayName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {cyc.targetDepartment} • {cyc.operatorName}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-700 dark:text-slate-300">
                      <p>{cyc.autoclaveUnit}</p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {cyc.temperatureC}°C • {cyc.durationMinutes} min
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          cyc.biologicalIndicator === "passed"
                            ? "emerald"
                            : cyc.biologicalIndicator === "failed"
                              ? "rose"
                              : "amber"
                        }
                      >
                        {cyc.biologicalIndicator === "passed"
                          ? "ناجح (Passed)"
                          : cyc.biologicalIndicator === "failed"
                            ? "فشل التعقيم"
                            : "قيد الفحص"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {cyc.status === "in_cycle" ? (
                        <button
                          type="button"
                          onClick={() => updateCssdStatus(cyc.id, "sterile_ready", "passed")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          اعتماد التعقيم (جاهز)
                        </button>
                      ) : cyc.status === "sterile_ready" ? (
                        <button
                          type="button"
                          onClick={() => updateCssdStatus(cyc.id, "dispatched")}
                          className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-bold hover:bg-teal-100 cursor-pointer"
                        >
                          تسليم لغرفة العمليات
                        </button>
                      ) : (
                        <Badge variant="slate">تم التسليم للقسم</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* PM Log Modal */}
      <Modal
        open={Boolean(pmEq)}
        onClose={() => setPmEq(null)}
        title={`اعتماد صيانة ومعايرة: ${pmEq?.name ?? ""}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label className={labelCls}>تاريخ الصيانة الدورية القادمة</label>
            <input
              type="date"
              value={pmNextDate}
              onChange={(e) => setPmNextDate(e.target.value)}
              className={inputCls}
              dir="ltr"
            />
          </div>
          <div>
            <label className={labelCls}>تقرير المهندس الطبي</label>
            <textarea
              rows={3}
              value={pmNotes}
              onChange={(e) => setPmNotes(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPmEq(null)} className={btnSecondary}>
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                if (pmEq) logEquipmentMaintenance(pmEq.id, pmNextDate, pmNotes);
                setPmEq(null);
              }}
              className={btnPrimary}
            >
              تأكيد وإعادة للخدمة
            </button>
          </div>
        </div>
      </Modal>

      {/* Add Equipment Modal */}
      <Modal open={addEqOpen} onClose={() => setAddEqOpen(false)} title="تسجيل جهاز طبي جديد">
        <form onSubmit={handleAddEq} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className={labelCls}>اسم الجهاز والموديل *</label>
              <input
                required
                value={eqForm.name}
                onChange={(e) => setEqForm({ ...eqForm, name: e.target.value })}
                placeholder="مثال: جهاز أشعة مقطعية GE Revolution 128-Slice"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>الشركة المصنّعة</label>
              <input
                value={eqForm.manufacturer}
                onChange={(e) => setEqForm({ ...eqForm, manufacturer: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>الرقم التسلسلي (Serial No.)</label>
              <input
                value={eqForm.serialNumber}
                onChange={(e) => setEqForm({ ...eqForm, serialNumber: e.target.value })}
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>القسم</label>
              <select
                value={eqForm.departmentName}
                onChange={(e) => setEqForm({ ...eqForm, departmentName: e.target.value })}
                className={inputCls}
              >
                {state.departments.map((d) => (
                  <option key={d.id} value={d.nameAr}>
                    {d.nameAr}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>الموقع / الغرفة</label>
              <input
                value={eqForm.location}
                onChange={(e) => setEqForm({ ...eqForm, location: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddEqOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              حفظ الجهاز
            </button>
          </div>
        </form>
      </Modal>

      {/* Add CSSD Cycle Modal */}
      <Modal open={addCycleOpen} onClose={() => setAddCycleOpen(false)} title="بدء دورة تعقيم مركزي جديدة">
        <form onSubmit={handleAddCycle} className="space-y-4">
          <div>
            <label className={labelCls}>اسم طقم الآلات الجراحية *</label>
            <input
              required
              value={cycleForm.trayName}
              onChange={(e) => setCycleForm({ ...cycleForm, trayName: e.target.value })}
              placeholder="مثال: طقم جراحة القلب المفتوح #C"
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>جهاز الأوتوكلاف</label>
              <select
                value={cycleForm.autoclaveUnit}
                onChange={(e) => setCycleForm({ ...cycleForm, autoclaveUnit: e.target.value })}
                className={inputCls}
              >
                <option value="Autoclave #1 (Steam 134°C)">Autoclave #1 (Steam 134°C)</option>
                <option value="Autoclave #2 (Steam 134°C)">Autoclave #2 (Steam 134°C)</option>
                <option value="Plasma Sterilizer #1">Plasma Sterilizer #1</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>القسم المستفيد</label>
              <input
                value={cycleForm.targetDepartment}
                onChange={(e) => setCycleForm({ ...cycleForm, targetDepartment: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddCycleOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              تشغيل وتسجيل الدورة
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
