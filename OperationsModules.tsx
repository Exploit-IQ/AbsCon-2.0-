import React, { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  Download,
  FileSignature,
  HardHat,
  Layers,
  Plus,
  Receipt,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Users,
  Wifi,
  Wrench,
  X,
} from "lucide-react";
import type {
  ContractDocument,
  DashboardViewMode,
  EstimateItem,
  GyroSettings,
  InvoiceRecord,
  Project,
  ProposalChangeOrder,
  RfiMilestone,
  SubmittalDrawing,
  UserProfile,
  WorkforceMember,
} from "../types";
import { calcEstimateLine } from "../data/engineeringData";
import { StatusIndicator, formatCompactUSD, formatUSD } from "./EngineeringPrimitives";

/* ============================================================================
   1. PROJECT MANAGEMENT MODULE (CPM Milestones, RFIs & Field Logs)
   ============================================================================ */
export function ProjectManagementModule({
  projects,
  rfis,
  onAddRfi,
  onUpdateRfiStatus,
  onUpdateProjectProgress,
}: {
  projects: Project[];
  rfis: RfiMilestone[];
  onAddRfi: (rfi: RfiMilestone) => void;
  onUpdateRfiStatus: (id: string, status: RfiMilestone["status"]) => void;
  onUpdateProjectProgress: (id: string, progress: number) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [projectCode, setProjectCode] = useState(projects[0]?.code || "PHL-2601");
  const [subject, setSubject] = useState("");
  const [assignee, setAssignee] = useState("Ryan Hain, PE");
  const [priority, setPriority] = useState<RfiMilestone["priority"]>("High");
  const [dailyLogNote, setDailyLogNote] = useState("");
  const [fieldLogs, setFieldLogs] = useState([
    {
      id: "log-1",
      date: "Nov 28, 2026 · 14:15",
      site: "PHL-2601 Harper Square",
      note: "Chiller #1 rigging pad epoxy grout cured to 6,200 PSI; hydro-test manifold staged.",
    },
    {
      id: "log-2",
      date: "Nov 28, 2026 · 10:40",
      site: "PHL-2604 Schuylkill Yards",
      note: "Level 15 moment frame bolting crew torqued 84 ASTM F3125 A490 bolts; UT pass.",
    },
  ]);

  const handleCreateRfi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    onAddRfi({
      id: `rfi-${Date.now()}`,
      rfiNumber: `RFI-0${48 + rfis.length}`,
      projectCode,
      subject: subject.trim(),
      assignee: assignee.trim() || "Ryan Hain, PE",
      dueDate: "2026-12-10",
      priority,
      status: "Open",
      scheduleImpactDays: priority === "Critical" ? 4 : 1,
    });
    setSubject("");
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D2FF]">
            CPM Schedule, Critical Path RFIs & Daily Logs
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            Project Management
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[44px] px-4 rounded-lg bg-[#F5B041] hover:bg-[#FBBF24] text-[#040812] font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Issue Field RFI</span>
        </button>
      </div>

      {/* CPM Milestone Progress Matrix */}
      <div className="hud-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#E6C57B]" />
            <span>Critical Path Schedule Velocity</span>
          </h2>
          <span className="font-mono-tech text-xs text-[#00D2FF]">LIVE CPM TRACKING</span>
        </div>

        <div className="space-y-4">
          {projects.map((p) => (
            <div
              key={p.id}
              className="p-4 rounded-xl bg-[#040812] border border-[#00D2FF]/20 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono-tech text-xs text-[#00D2FF] mr-2">{p.code}</span>
                  <span className="text-sm font-semibold text-white">{p.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-xs text-slate-400">
                    Target {p.targetDate}
                  </span>
                  <StatusIndicator status={p.status} />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={p.progress}
                  onChange={(e) => onUpdateProjectProgress(p.id, Number(e.target.value))}
                  className="flex-1 accent-[#00D2FF] cursor-pointer"
                />
                <span className="font-mono-tech text-sm font-bold text-[#E6C57B] w-12 text-right">
                  {p.progress}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RFI Log + Daily Field Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 hud-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white">
            Engineering & Field RFI Governance ({rfis.length})
          </h2>
          <div className="space-y-3">
            {rfis.map((rfi) => (
              <div
                key={rfi.id}
                className="p-4 rounded-xl bg-[#040812] border border-[#00D2FF]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-tech font-bold text-[#E6C57B]">
                      {rfi.rfiNumber}
                    </span>
                    <span className="text-[#00D2FF] font-mono-tech">{rfi.projectCode}</span>
                    <span className="text-slate-400">· Due {rfi.dueDate}</span>
                    {rfi.scheduleImpactDays > 0 && (
                      <span className="text-rose-300 font-mono-tech">
                        +{rfi.scheduleImpactDays}d float risk
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-white">{rfi.subject}</p>
                  <p className="text-xs text-slate-400">Assigned: {rfi.assignee}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={rfi.status}
                    onChange={(e) =>
                      onUpdateRfiStatus(rfi.id, e.target.value as RfiMilestone["status"])
                    }
                    className="min-h-[38px] px-2.5 rounded-lg bg-[#0B152A] border border-[#00D2FF]/30 text-xs font-semibold text-white"
                  >
                    <option value="Open">Open</option>
                    <option value="Answered">Answered</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 hud-panel-gold rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white">Daily Superintendent Log</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!dailyLogNote.trim()) return;
              setFieldLogs((prev) => [
                {
                  id: `log-${Date.now()}`,
                  date: "Nov 28, 2026 · Now",
                  site: projectCode,
                  note: dailyLogNote.trim(),
                },
                ...prev,
              ]);
              setDailyLogNote("");
            }}
            className="space-y-2.5"
          >
            <textarea
              rows={2}
              value={dailyLogNote}
              onChange={(e) => setDailyLogNote(e.target.value)}
              placeholder="Log daily crew progress, concrete pours, or inspection notes..."
              className="w-full p-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="w-full min-h-[40px] rounded-lg bg-[#00D2FF] hover:bg-[#38BDF8] text-[#040812] font-bold text-xs cursor-pointer"
            >
              Record Field Log Entry
            </button>
          </form>

          <div className="space-y-2.5 pt-2 border-t border-[#00D2FF]/20">
            {fieldLogs.map((l) => (
              <div
                key={l.id}
                className="p-3 rounded-lg bg-[#040812] border border-white/10 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between text-[#E6C57B] font-mono-tech">
                  <span>{l.site}</span>
                  <span className="text-slate-400">{l.date}</span>
                </div>
                <p className="text-slate-200 leading-relaxed">{l.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md hud-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Issue Field RFI</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateRfi} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Project Code</label>
                <select
                  value={projectCode}
                  onChange={(e) => setProjectCode(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">RFI Subject</label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Clarify chilled water riser anchor elevation..."
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Assignee</label>
                  <input
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as RfiMilestone["priority"])}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Standard">Standard</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-lg bg-[#F5B041] text-[#040812] font-bold text-sm cursor-pointer"
              >
                Log RFI to Critical Path
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   2. CONTRACTOR TOOLS MODULE (Field Calculators + OSHA JHA Checklist)
   ============================================================================ */
export function ContractorToolsModule() {
  const [runFt, setRunFt] = useState(16);
  const [pitchRise, setPitchRise] = useState(6);
  const [wallLenFt, setWallLenFt] = useState(64);
  const [studSpacingIn, setStudSpacingIn] = useState(16);
  const [offsetIn, setOffsetIn] = useState(12);
  const [bendAngle, setBendAngle] = useState(30);

  const [jhaItems, setJhaItems] = useState([
    { id: "j1", label: "OSHA 1926 Fall Protection Harness & 100% Tie-Off Verified", checked: true },
    { id: "j2", label: "LOTO Lockout/Tagout Applied on 480V Chiller MCC Feeders", checked: true },
    { id: "j3", label: "Hot Work Permit & Fire Watch Active for AWS D1.1 Welding", checked: false },
    { id: "j4", label: "Crane Outrigger Cribbing & Overhead Power Line Clearance", checked: true },
    { id: "j5", label: "Confined Space Air Monitor Calibrated (O2 / CO / H2S)", checked: false },
  ]);

  const rafterLenFt = Math.sqrt(runFt * runFt + Math.pow((runFt * pitchRise) / 12, 2));
  const rafterDeg = (Math.atan(pitchRise / 12) * 180) / Math.PI;
  const studCount = Math.ceil((wallLenFt * 12) / studSpacingIn) + 3;
  const conduitTravelIn = offsetIn / Math.sin((bendAngle * Math.PI) / 180);
  const shrinkIn = offsetIn * (bendAngle === 30 ? 0.25 : bendAngle === 45 ? 0.375 : 0.1875);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#00D2FF]">
          Field Layout, Framing, Conduit & Safety Compliance
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
          Contractor Tools
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Rafter / Roof Slope Layout */}
        <div className="hud-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#E6C57B]">
            <Wrench className="w-4 h-4" />
            <h2 className="font-display text-base font-bold text-white">
              Rafter & Structural Slope
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Horizontal Run (ft)</label>
              <input
                type="number"
                value={runFt}
                onChange={(e) => setRunFt(Math.max(1, Number(e.target.value) || 1))}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 font-mono-tech text-white"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Pitch (in / 12 in)</label>
              <input
                type="number"
                value={pitchRise}
                onChange={(e) => setPitchRise(Math.max(1, Number(e.target.value) || 1))}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 font-mono-tech text-white"
              />
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#040812] border border-[#00D2FF]/20 flex justify-between items-center">
            <div>
              <p className="text-[11px] text-slate-400">Common Rafter Length</p>
              <p className="font-mono-tech text-xl font-bold text-[#00D2FF]">
                {rafterLenFt.toFixed(2)} ft
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-400">Cut Angle</p>
              <p className="font-mono-tech text-lg font-bold text-[#E6C57B]">
                {rafterDeg.toFixed(1)}°
              </p>
            </div>
          </div>
        </div>

        {/* Framing & Partition Stud Estimator */}
        <div className="hud-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#00D2FF]">
            <HardHat className="w-4 h-4" />
            <h2 className="font-display text-base font-bold text-white">
              Metal / Wood Stud Takeoff
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Wall Length (ft)</label>
              <input
                type="number"
                value={wallLenFt}
                onChange={(e) => setWallLenFt(Math.max(1, Number(e.target.value) || 1))}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 font-mono-tech text-white"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">O.C. Spacing (in)</label>
              <select
                value={studSpacingIn}
                onChange={(e) => setStudSpacingIn(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 font-mono-tech text-white"
              >
                <option value={12}>12&quot; O.C.</option>
                <option value={16}>16&quot; O.C.</option>
                <option value={24}>24&quot; O.C.</option>
              </select>
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#040812] border border-[#00D2FF]/20 flex justify-between items-center">
            <div>
              <p className="text-[11px] text-slate-400">Total Studs (incl. corners)</p>
              <p className="font-mono-tech text-xl font-bold text-[#E6C57B]">{studCount} EA</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-400">Top/Bottom Track</p>
              <p className="font-mono-tech text-lg font-bold text-white">{wallLenFt * 2} LF</p>
            </div>
          </div>
        </div>

        {/* EMT / Rigid Conduit Offset Calculator */}
        <div className="hud-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#E6C57B]">
            <Wrench className="w-4 h-4" />
            <h2 className="font-display text-base font-bold text-white">
              EMT / Pipe Offset Bending
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Obstacle Rise (in)</label>
              <input
                type="number"
                value={offsetIn}
                onChange={(e) => setOffsetIn(Math.max(1, Number(e.target.value) || 1))}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 font-mono-tech text-white"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Bend Angle</label>
              <select
                value={bendAngle}
                onChange={(e) => setBendAngle(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 font-mono-tech text-white"
              >
                <option value={22.5}>22.5°</option>
                <option value={30}>30° (2.0x)</option>
                <option value={45}>45° (1.41x)</option>
              </select>
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#040812] border border-[#00D2FF]/20 flex justify-between items-center">
            <div>
              <p className="text-[11px] text-slate-400">Mark-to-Mark Distance</p>
              <p className="font-mono-tech text-xl font-bold text-[#00D2FF]">
                {conduitTravelIn.toFixed(2)} in
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-400">Shrink</p>
              <p className="font-mono-tech text-lg font-bold text-[#E6C57B]">
                {shrinkIn.toFixed(2)} in
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Daily OSHA JHA Safety Sign-Off */}
      <div className="hud-panel-gold rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#E6C57B]" />
            <h2 className="font-display text-lg font-bold text-white">
              Daily Job Hazard Analysis (JHA) & Safety Compliance
            </h2>
          </div>
          <span className="font-mono-tech text-xs text-[#00D2FF]">
            {jhaItems.filter((j) => j.checked).length}/{jhaItems.length} CLEARED
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {jhaItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                setJhaItems((prev) =>
                  prev.map((j) => (j.id === item.id ? { ...j, checked: !j.checked } : j))
                )
              }
              className={`min-h-[48px] px-4 py-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                item.checked
                  ? "bg-[#040812] border-[#00D2FF]/50 text-white"
                  : "bg-[#070D1D] border-white/10 text-slate-400"
              }`}
            >
              <span
                className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                  item.checked
                    ? "bg-[#00D2FF] border-[#00D2FF] text-[#040812]"
                    : "border-slate-500"
                }`}
              >
                {item.checked && <Check className="w-3.5 h-3.5" />}
              </span>
              <span className="text-xs sm:text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. WORKFORCE & SCHEDULING MODULE
   ============================================================================ */
export function WorkforceSchedulingModule({
  workforce,
  projects,
  onAddWorker,
  onToggleWorkerStatus,
}: {
  workforce: WorkforceMember[];
  projects: Project[];
  onAddWorker: (worker: WorkforceMember) => void;
  onToggleWorkerStatus: (id: string) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [trade, setTrade] = useState("HVAC Pipefitter");
  const [local, setLocal] = useState("Local 420");
  const [projCode, setProjCode] = useState(projects[0]?.code || "PHL-2601");

  const totalWeeklyHrs = workforce.reduce((s, w) => s + w.hoursThisWeek, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D2FF]">
            Philadelphia Union Craft Dispatch & Shift Roster
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            Workforce & Scheduling
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="min-h-[44px] px-4 rounded-lg bg-[#F5B041] hover:bg-[#FBBF24] text-[#040812] font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Dispatch Crew Lead</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="hud-panel rounded-xl p-4">
          <p className="text-xs text-slate-400">Active Dispatched Crew</p>
          <p className="font-mono-tech text-xl font-bold text-white mt-1">
            {workforce.length} Leads
          </p>
        </div>
        <div className="hud-panel rounded-xl p-4">
          <p className="text-xs text-slate-400">Checked In On Site</p>
          <p className="font-mono-tech text-xl font-bold text-[#00D2FF] mt-1">
            {workforce.filter((w) => w.status === "On Site").length} Active
          </p>
        </div>
        <div className="hud-panel rounded-xl p-4">
          <p className="text-xs text-slate-400">Weekly Craft Hours</p>
          <p className="font-mono-tech text-xl font-bold text-[#E6C57B] mt-1">
            {totalWeeklyHrs} hrs
          </p>
        </div>
        <div className="hud-panel rounded-xl p-4">
          <p className="text-xs text-slate-400">Safety Incident Rate</p>
          <p className="font-mono-tech text-xl font-bold text-emerald-400 mt-1">0.00 TRIR</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workforce.map((w) => (
          <div
            key={w.id}
            className="hud-panel rounded-xl p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-tech text-xs text-[#00D2FF]">
                  {w.assignedProjectCode} · {w.unionLocal}
                </p>
                <h3 className="font-display text-lg font-bold text-white mt-0.5">{w.name}</h3>
                <p className="text-xs text-slate-300">{w.trade}</p>
              </div>
              <button
                type="button"
                onClick={() => onToggleWorkerStatus(w.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                  w.status === "On Site"
                    ? "bg-[#00D2FF]/15 border-[#00D2FF]/50 text-[#00D2FF]"
                    : w.status === "En Route"
                    ? "bg-[#E6C57B]/15 border-[#E6C57B]/50 text-[#E6C57B]"
                    : "bg-slate-800 border-white/15 text-slate-300"
                }`}
              >
                {w.status}
              </button>
            </div>
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>{w.shift}</span>
              <span className="font-mono-tech text-white">{w.hoursThisWeek} hrs/wk</span>
            </div>
            <p className="text-[11px] text-[#E6C57B]">{w.certifications}</p>
          </div>
        ))}
      </div>

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md hud-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Dispatch Crew Lead</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return;
                onAddWorker({
                  id: `wf-${Date.now()}`,
                  name: name.trim(),
                  trade,
                  unionLocal: local,
                  assignedProjectCode: projCode,
                  shift: "Day (06:30–15:00)",
                  hoursThisWeek: 40,
                  status: "On Site",
                  certifications: "OSHA 30 · Site Orientation Cleared",
                });
                setName("");
                setAddOpen(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs text-slate-300 mb-1">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jordan Vance"
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Trade</label>
                  <input
                    value={trade}
                    onChange={(e) => setTrade(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Union Local</label>
                  <input
                    value={local}
                    onChange={(e) => setLocal(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Project Site</label>
                <select
                  value={projCode}
                  onChange={(e) => setProjCode(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-lg bg-[#F5B041] text-[#040812] font-bold text-sm cursor-pointer"
              >
                Confirm Dispatch
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   4. FINANCIAL MANAGEMENT MODULE (AIA G702 Billing, Invoices & Proposals)
   ============================================================================ */
export function FinancialManagementModule({
  projects,
  invoices,
  proposals,
  onMarkInvoicePaid,
  onAddInvoice,
  onUpdateProposalStatus,
}: {
  projects: Project[];
  invoices: InvoiceRecord[];
  proposals: ProposalChangeOrder[];
  onMarkInvoicePaid: (id: string) => void;
  onAddInvoice: (inv: InvoiceRecord) => void;
  onUpdateProposalStatus: (id: string, status: ProposalChangeOrder["status"]) => void;
}) {
  const [drawOpen, setDrawOpen] = useState(false);
  const [projCode, setProjCode] = useState(projects[0]?.code || "PHL-2601");
  const [period, setPeriod] = useState("Dec 2026 Progress Draw");
  const [amount, setAmount] = useState("245000");

  const totalBilled = invoices.reduce((s, i) => s + i.amount, 0);
  const totalCollected = invoices
    .filter((i) => i.status === "Paid")
    .reduce((s, i) => s + i.amount, 0);
  const totalOutstanding = totalBilled - totalCollected;
  const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
  const totalCommitted = projects.reduce((s, p) => s + p.committed, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D2FF]">
            AIA G702/G703 Progress Billing, Retainage & Cash Flow
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            Financial Management
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setDrawOpen(true)}
          className="min-h-[44px] px-4 rounded-lg bg-[#F5B041] hover:bg-[#FBBF24] text-[#040812] font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Issue AIA Progress Draw</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="hud-panel rounded-xl p-4">
          <p className="text-xs text-slate-400">Contract Portfolio</p>
          <p className="font-mono-tech text-xl font-bold text-white mt-1">
            {formatCompactUSD(totalBudget)}
          </p>
        </div>
        <div className="hud-panel rounded-xl p-4">
          <p className="text-xs text-slate-400">Committed Costs</p>
          <p className="font-mono-tech text-xl font-bold text-[#00D2FF] mt-1">
            {formatCompactUSD(totalCommitted)}
          </p>
        </div>
        <div className="hud-panel rounded-xl p-4">
          <p className="text-xs text-slate-400">Outstanding Receivables</p>
          <p className="font-mono-tech text-xl font-bold text-[#F5B041] mt-1">
            {formatUSD(totalOutstanding)}
          </p>
        </div>
        <div className="hud-panel rounded-xl p-4">
          <p className="text-xs text-slate-400">Collected Cash</p>
          <p className="font-mono-tech text-xl font-bold text-emerald-400 mt-1">
            {formatUSD(totalCollected)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 hud-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#E6C57B]" />
            <span>AIA Progress Invoices</span>
          </h2>
          <div className="space-y-3">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="p-4 rounded-xl bg-[#040812] border border-[#00D2FF]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-mono-tech text-xs text-[#00D2FF]">
                    {inv.invoiceNumber} · {inv.projectCode}
                  </p>
                  <p className="text-sm font-semibold text-white mt-0.5">{inv.billingPeriod}</p>
                  <p className="text-xs text-slate-400">
                    Due {inv.dueDate} · Retainage {inv.retainagePct}%
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="font-mono-tech text-base font-bold text-white tabular-nums">
                      {formatUSD(inv.amount)}
                    </p>
                    <span
                      className={`text-xs font-semibold ${
                        inv.status === "Paid"
                          ? "text-[#00D2FF]"
                          : inv.status === "Overdue"
                          ? "text-rose-400"
                          : "text-[#E6C57B]"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                  {inv.status !== "Paid" && (
                    <button
                      type="button"
                      onClick={() => onMarkInvoicePaid(inv.id)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#F5B041] text-[#040812] font-bold text-xs cursor-pointer"
                    >
                      Mark Paid
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 hud-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-[#00D2FF]" />
            <span>Proposals & Change Orders</span>
          </h2>
          <div className="space-y-3">
            {proposals.map((prop) => (
              <div
                key={prop.id}
                className="p-4 rounded-xl bg-[#040812] border border-[#00D2FF]/20 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-xs text-[#00D2FF]">{prop.number}</span>
                  <StatusIndicator status={prop.status} />
                </div>
                <p className="text-sm font-semibold text-white">{prop.title}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono-tech text-sm font-bold text-[#E6C57B]">
                    {formatUSD(prop.amount)}
                  </span>
                  {prop.status !== "Executed" && (
                    <button
                      type="button"
                      onClick={() => onUpdateProposalStatus(prop.id, "Executed")}
                      className="min-h-[32px] px-2.5 rounded bg-[#0E1E38] border border-[#00D2FF]/40 text-xs font-semibold text-[#00D2FF] cursor-pointer"
                    >
                      Execute CO
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {drawOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md hud-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Issue AIA G702 Draw</h3>
              <button
                type="button"
                onClick={() => setDrawOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const proj = projects.find((p) => p.code === projCode) ?? projects[0];
                onAddInvoice({
                  id: `inv-${Date.now()}`,
                  invoiceNumber: `AIA-G702-${projCode.replace("PHL-", "")}-0${invoices.length + 6}`,
                  projectCode: proj.code,
                  projectName: proj.name,
                  billingPeriod: period,
                  amount: Math.max(1000, Number(amount) || 50000),
                  retainagePct: 5,
                  dueDate: "2026-12-28",
                  status: "Outstanding",
                });
                setDrawOpen(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs text-slate-300 mb-1">Project</label>
                <select
                  value={projCode}
                  onChange={(e) => setProjCode(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Billing Description</label>
                <input
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Draw Amount (USD)</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white font-mono-tech"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-lg bg-[#F5B041] text-[#040812] font-bold text-sm cursor-pointer"
              >
                Issue Invoice
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   5. ANALYTICS & REPORTING MODULE (EVM CPI/SPI Charts + CSV Export)
   ============================================================================ */
export function AnalyticsReportingModule({
  projects,
  estimateItems,
}: {
  projects: Project[];
  estimateItems: EstimateItem[];
}) {
  const divisionTotals = estimateItems.reduce<Record<string, number>>((acc, item) => {
    const line = calcEstimateLine(item);
    acc[item.division] = (acc[item.division] || 0) + line.lineTotal;
    return acc;
  }, {});
  const maxDiv = Math.max(...Object.values(divisionTotals), 1);

  const exportExecutiveCsv = () => {
    const rows = [
      "Project Code,Project Name,Discipline,Progress %,Budget ($),Committed ($),Status",
      ...projects.map(
        (p) =>
          `${p.code},"${p.name}",${p.discipline},${p.progress},${p.budget},${p.committed},${p.status}`
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "AbsCon_2_Portfolio_Analytics_2026.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D2FF]">
            Earned Value Management (EVM), Cost Variance & Executive Reports
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            Analytics & Reporting
          </h1>
        </div>
        <button
          type="button"
          onClick={exportExecutiveCsv}
          className="min-h-[44px] px-4 rounded-lg bg-[#09152B] hover:bg-[#132952] border border-[#00D2FF]/50 text-[#00D2FF] font-semibold text-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export Executive CSV Report</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 hud-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#00D2FF]" />
              <span>Project Budget vs. Committed Exposure</span>
            </h2>
            <span className="font-mono-tech text-xs text-[#E6C57B]">CPI 1.04 · SPI 0.98</span>
          </div>

          <div className="space-y-4">
            {projects.map((p) => {
              const committedPct = Math.round((p.committed / Math.max(p.budget, 1)) * 100);
              return (
                <div key={p.id} className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-white">
                      {p.code} · {p.name}
                    </span>
                    <span className="font-mono-tech text-slate-300 tabular-nums">
                      {formatCompactUSD(p.committed)} / {formatCompactUSD(p.budget)} ({committedPct}
                      %)
                    </span>
                  </div>
                  <div className="w-full h-3 rounded bg-[#040812] border border-white/10 overflow-hidden flex">
                    <div
                      className="h-full bg-gradient-to-r from-[#00D2FF] to-[#2563EB]"
                      style={{ width: `${Math.min(committedPct, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 hud-panel-gold rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white">
            CSI MasterFormat Cost Weighting
          </h2>
          <div className="space-y-3">
            {Object.entries(divisionTotals).map(([div, amt]) => (
              <div key={div} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-200 font-medium">{div}</span>
                  <span className="font-mono-tech text-[#E6C57B] font-bold">{formatUSD(amt)}</span>
                </div>
                <div className="w-full h-2 rounded bg-[#040812] overflow-hidden">
                  <div
                    className="h-full bg-[#E6C57B]"
                    style={{ width: `${Math.round((amt / maxDiv) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   6. DOCUMENTS & CONTRACTS MODULE
   ============================================================================ */
export function DocumentsContractsModule({
  documents,
  onAddDocument,
  onToggleStatus,
}: {
  documents: ContractDocument[];
  onAddDocument: (doc: ContractDocument) => void;
  onToggleStatus: (id: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [counterparty, setCounterparty] = useState("");

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#00D2FF]">
          AIA Prime Agreements, Subcontracts, COIs & L&I Permits
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
          Documents & Contracts
        </h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          onAddDocument({
            id: `doc-${Date.now()}`,
            docNumber: `ABS-DOC-${100 + documents.length}`,
            title: title.trim(),
            category: "Subcontract",
            projectCode: "PHL-2601",
            counterparty: counterparty.trim() || "Trade Partner",
            effectiveDate: new Date().toISOString().slice(0, 10),
            status: "Pending Signature",
          });
          setTitle("");
          setCounterparty("");
        }}
        className="hud-panel rounded-xl p-4 flex flex-col sm:flex-row gap-3"
      >
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Register new subcontract, lien waiver, or permit title..."
          className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
        />
        <input
          value={counterparty}
          onChange={(e) => setCounterparty(e.target.value)}
          placeholder="Counterparty / Authority"
          className="sm:w-56 min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white"
        />
        <button
          type="submit"
          className="min-h-[42px] px-4 rounded-lg bg-[#F5B041] text-[#040812] font-bold text-xs cursor-pointer"
        >
          Log Document
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {documents.map((d) => (
          <div
            key={d.id}
            className="hud-panel rounded-xl p-5 flex flex-col justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono-tech text-[#00D2FF]">
                  {d.docNumber} · {d.projectCode}
                </span>
                <span className="text-slate-400">{d.category}</span>
              </div>
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <FileSignature className="w-4 h-4 text-[#E6C57B] shrink-0" />
                <span>{d.title}</span>
              </h3>
              <p className="text-xs text-slate-300">
                {d.counterparty} · Effective {d.effectiveDate}
              </p>
            </div>
            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <span
                className={`text-xs font-semibold ${
                  d.status === "Executed"
                    ? "text-[#00D2FF]"
                    : d.status === "Renewal Due"
                    ? "text-rose-400"
                    : "text-[#E6C57B]"
                }`}
              >
                {d.status}
              </span>
              <button
                type="button"
                onClick={() => onToggleStatus(d.id)}
                className="min-h-[34px] px-3 rounded-lg bg-[#0A162D] border border-[#00D2FF]/35 text-xs font-semibold text-white cursor-pointer"
              >
                {d.status === "Executed" ? "Flag Review" : "Mark Executed"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   7. CLIENT PORTAL MODULE
   ============================================================================ */
export function ClientPortalModule({
  projects,
  proposals,
  submittals,
  onApproveProposal,
  onApproveSubmittal,
}: {
  projects: Project[];
  proposals: ProposalChangeOrder[];
  submittals: SubmittalDrawing[];
  onApproveProposal: (id: string) => void;
  onApproveSubmittal: (id: string) => void;
}) {
  const pendingCos = proposals.filter((p) => p.status !== "Executed");
  const pendingSubs = submittals.filter((s) => s.status !== "Approved");

  return (
    <div className="space-y-6">
      <div className="hud-panel-gold rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#E6C57B]">
            OWNER / CLIENT TRANSPARENCY PORTAL
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            Client Portal & Owner Approvals
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Real-time milestone status, pending change orders, and drawing sign-offs shared with client stakeholders.
          </p>
        </div>
        <div className="text-left sm:text-right shrink-0">
          <p className="text-xs text-slate-400">Owner Action Queue</p>
          <p className="font-mono-tech text-2xl font-bold text-[#00D2FF]">
            {pendingCos.length + pendingSubs.length} Items
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="hud-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white">
            Pending Owner Change Orders
          </h2>
          {pendingCos.length === 0 ? (
            <p className="text-sm text-[#00D2FF] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              All owner change orders are executed.
            </p>
          ) : (
            pendingCos.map((co) => (
              <div
                key={co.id}
                className="p-4 rounded-xl bg-[#040812] border border-[#00D2FF]/25 space-y-2"
              >
                <div className="flex justify-between text-xs">
                  <span className="font-mono-tech text-[#00D2FF]">{co.number}</span>
                  <span className="font-mono-tech font-bold text-[#E6C57B]">
                    {formatUSD(co.amount)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-white">{co.title}</p>
                <p className="text-xs text-slate-400">{co.scopeSummary}</p>
                <button
                  type="button"
                  onClick={() => onApproveProposal(co.id)}
                  className="min-h-[38px] px-4 rounded-lg bg-[#F5B041] text-[#040812] font-bold text-xs cursor-pointer"
                >
                  Sign & Approve Change Order
                </button>
              </div>
            ))
          )}
        </div>

        <div className="hud-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white">
            Site Milestone Transparency
          </h2>
          <div className="space-y-3">
            {projects.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-xl bg-[#040812] border border-white/10 space-y-2"
              >
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-white">{p.name}</span>
                  <span className="font-mono-tech text-xs text-[#00D2FF]">{p.progress}%</span>
                </div>
                <div className="w-full h-1.5 rounded bg-[#0B1528] overflow-hidden">
                  <div className="h-full bg-[#E6C57B]" style={{ width: `${p.progress}%` }} />
                </div>
                <p className="text-xs text-slate-400">
                  Client: {p.client} · Target Completion: {p.targetDate}
                </p>
              </div>
            ))}
          </div>
          {pendingSubs.length > 0 && (
            <div className="pt-2 border-t border-white/10 flex items-center justify-between">
              <span className="text-xs text-slate-300">
                {pendingSubs.length} submittals awaiting review
              </span>
              <button
                type="button"
                onClick={() => onApproveSubmittal(pendingSubs[0].id)}
                className="min-h-[36px] px-3 rounded-lg bg-[#0A1830] border border-[#00D2FF]/45 text-xs font-semibold text-[#00D2FF] cursor-pointer"
              >
                Approve Next ({pendingSubs[0].sheetNo})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   8. SETTINGS MODULE (4D Gyroscope, Rendering Mode, Reduced Motion & Super Admin)
   ============================================================================ */
export function SettingsModule({
  user,
  viewMode,
  gyroSettings,
  onChangeViewMode,
  onUpdateGyroSettings,
  onRequestGyroPermission,
  onOpenSuperAdminModal,
  onOpenWifiModal,
}: {
  user: UserProfile;
  viewMode: DashboardViewMode;
  gyroSettings: GyroSettings;
  onChangeViewMode: (mode: DashboardViewMode) => void;
  onUpdateGyroSettings: (patch: Partial<GyroSettings>) => void;
  onRequestGyroPermission: () => void;
  onOpenSuperAdminModal: () => void;
  onOpenWifiModal?: () => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#00D2FF]">
          4D Gyroscope Sensors, 3D Graphics, Accessibility & License Governance
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
          System & Command Settings
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 4D Gyroscope & Motion Accessibility */}
        <div className="hud-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-[#00D2FF]" />
            <h2 className="font-display text-lg font-bold text-white">
              4D Gyroscope & Spatial Navigation
            </h2>
          </div>

          <div className="p-4 rounded-xl bg-[#040812] border border-[#00D2FF]/25 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-white">Device Orientation Sensor</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Status:{" "}
                <span className="text-[#00D2FF] font-semibold">
                  {gyroSettings.permissionState.toUpperCase()}
                </span>{" "}
                (uses mouse-hover parallax fallback on desktop)
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestGyroPermission}
              className="min-h-[40px] px-3.5 rounded-lg bg-[#00D2FF] text-[#040812] font-bold text-xs cursor-pointer shrink-0"
            >
              {gyroSettings.permissionState === "granted" ? "Calibrated" : "Enable Gyro"}
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">4D Tilt Parallax Sensitivity</span>
              <span className="font-mono-tech text-[#E6C57B]">
                {gyroSettings.sensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={2.0}
              step={0.1}
              value={gyroSettings.sensitivity}
              onChange={(e) => onUpdateGyroSettings({ sensitivity: Number(e.target.value) })}
              className="w-full accent-[#00D2FF] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div>
              <p className="text-sm font-semibold text-white">Invert Tilt Axes</p>
              <p className="text-xs text-slate-400">Reverse vertical/horizontal parallax</p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateGyroSettings({ invertAxes: !gyroSettings.invertAxes })}
              className={`min-h-[36px] px-4 rounded-lg text-xs font-bold border cursor-pointer ${
                gyroSettings.invertAxes
                  ? "bg-[#E6C57B] border-[#E6C57B] text-[#040812]"
                  : "bg-[#040812] border-white/15 text-slate-300"
              }`}
            >
              {gyroSettings.invertAxes ? "Inverted" : "Standard"}
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div>
              <p className="text-sm font-semibold text-white">Reduced Motion Accessibility</p>
              <p className="text-xs text-slate-400">
                Pauses orbital auto-drift and shortens transitions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateGyroSettings({ reducedMotion: !gyroSettings.reducedMotion })}
              className={`min-h-[36px] px-4 rounded-lg text-xs font-bold border cursor-pointer ${
                gyroSettings.reducedMotion
                  ? "bg-[#E6C57B] border-[#E6C57B] text-[#040812]"
                  : "bg-[#040812] border-white/15 text-slate-300"
              }`}
            >
              {gyroSettings.reducedMotion ? "Enabled" : "Off"}
            </button>
          </div>
        </div>

        {/* Display Mode & Operator License */}
        <div className="hud-panel-gold rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#E6C57B]" />
            <h2 className="font-display text-lg font-bold text-white">
              Command Center Environment & Access
            </h2>
          </div>

          <div className="space-y-2">
            <label className="block text-xs text-slate-300">Default Dashboard Visualization</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: "holographic_city", label: "Holographic City", icon: Sparkles },
                  { id: "architectural_model", label: "Arch Model", icon: Layers },
                  { id: "conventional", label: "Conventional 2D", icon: AlertTriangle },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeViewMode(m.id)}
                  className={`min-h-[42px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                    viewMode === m.id
                      ? "bg-[#112546] border-[#00D2FF] text-[#00D2FF]"
                      : "bg-[#040812] border-white/15 text-slate-300"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#040812] border border-[#E6C57B]/30 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-white">{user.name}</p>
                <p className="text-xs text-[#00D2FF]">{user.role}</p>
                <p className="text-xs text-slate-400">{user.email}</p>
              </div>
              <ShieldCheck
                className={`w-6 h-6 ${user.isSuperAdmin ? "text-[#F5B041]" : "text-slate-500"}`}
              />
            </div>
            {onOpenWifiModal && (
              <button
                type="button"
                onClick={onOpenWifiModal}
                className="w-full min-h-[40px] rounded-lg bg-[#08162D] hover:bg-[#10254B] border border-[#00D2FF]/50 text-xs font-bold text-[#00D2FF] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wifi className="w-4 h-4" />
                <span>Open WiFi LAN Connect & Multi-Device Sync</span>
              </button>
            )}
            {user.isSuperAdmin && (
              <button
                type="button"
                onClick={onOpenSuperAdminModal}
                className="w-full min-h-[40px] rounded-lg bg-[#F5B041]/15 border border-[#F5B041]/60 text-xs font-bold text-[#F5B041] cursor-pointer"
              >
                Open Super Admin Unrestricted Controls
              </button>
            )}

            <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href="/api/export/source.zip"
                download="abscon-2.0-source.zip"
                className="min-h-[40px] px-3 rounded-lg bg-[#08162D] hover:bg-[#10254B] border border-[#E6C57B]/55 text-xs font-bold text-[#E6C57B] flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download Full .ZIP</span>
              </a>
              <a
                href="/api/export/source-bundle.txt"
                download="abscon-2.0-source-bundle.txt"
                className="min-h-[40px] px-3 rounded-lg bg-[#08162D] hover:bg-[#10254B] border border-[#00D2FF]/50 text-xs font-bold text-[#00D2FF] flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download Code .TXT</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
