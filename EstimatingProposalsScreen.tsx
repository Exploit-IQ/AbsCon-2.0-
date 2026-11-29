import React, { useState } from "react";
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  Download,
  FilePlus2,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { DEFAULT_BURDENED_LABOR_RATE, calcEstimateLine } from "../data/engineeringData";
import type {
  AaceEstimateClass,
  EstimateItem,
  Project,
  ProposalChangeOrder,
} from "../types";
import { StatusIndicator, formatUSD, formatUSDExact } from "./EngineeringPrimitives";

interface EstimatingProposalsScreenProps {
  projects: Project[];
  estimateItems: EstimateItem[];
  proposals: ProposalChangeOrder[];
  initialSubTab?: string;
  isSuperAdmin?: boolean;
  onAddEstimateItem: (item: EstimateItem) => void;
  onUpdateEstimateItem: (id: string, patch: Partial<EstimateItem>) => void;
  onDeleteEstimateItem: (id: string) => void;
  onAddProposal: (proposal: ProposalChangeOrder) => void;
  onUpdateProposalStatus: (id: string, status: ProposalChangeOrder["status"]) => void;
  onDeleteProposal?: (id: string) => void;
}

interface AuditResult {
  summary: string;
  riskFlags: string[];
  valueEngineering: string[];
}

const AACE_BANDS: Record<AaceEstimateClass, { low: number; high: number }> = {
  "Class 1 · Bid (-3%/+10%)": { low: -0.03, high: 0.1 },
  "Class 2 · Control (-5%/+15%)": { low: -0.05, high: 0.15 },
  "Class 3 · Budget (-10%/+20%)": { low: -0.1, high: 0.2 },
  "Class 4 · Feasibility (-15%/+30%)": { low: -0.15, high: 0.3 },
  "Class 5 · Concept (-30%/+50%)": { low: -0.3, high: 0.5 },
};

export function EstimatingProposalsScreen({
  projects,
  estimateItems,
  proposals,
  initialSubTab,
  isSuperAdmin = false,
  onAddEstimateItem,
  onUpdateEstimateItem,
  onDeleteEstimateItem,
  onAddProposal,
  onUpdateProposalStatus,
  onDeleteProposal,
}: EstimatingProposalsScreenProps) {
  const [subTab, setSubTab] = useState<"estimate" | "proposals">(
    initialSubTab === "proposals" ? "proposals" : "estimate"
  );
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || "prj-01");
  const [estimateClass, setEstimateClass] = useState<AaceEstimateClass>(
    "Class 1 · Bid (-3%/+10%)"
  );
  const [laborRate, setLaborRate] = useState(DEFAULT_BURDENED_LABOR_RATE);
  const [genCondPct, setGenCondPct] = useState(6.5);
  const [escalationPct, setEscalationPct] = useState(3.5);
  const [contingencyPct, setContingencyPct] = useState(5.0);
  const [bondInsPct, setBondInsPct] = useState(2.2);
  const [ohpPct, setOhpPct] = useState(10.0);

  // Add estimate item modal
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [csiCode, setCsiCode] = useState("23 31 13");
  const [division, setDivision] = useState("23 · HVAC");
  const [desc, setDesc] = useState("");
  const [unit, setUnit] = useState("EA");
  const [qty, setQty] = useState("1");
  const [matUnitCost, setMatUnitCost] = useState("8500");
  const [laborHrsUnit, setLaborHrsUnit] = useState("18");
  const [equipUnitCost, setEquipUnitCost] = useState("650");
  const [wastePct, setWastePct] = useState("3");

  // New proposal / CO modal
  const [addPropOpen, setAddPropOpen] = useState(false);
  const [coTitle, setCoTitle] = useState("");
  const [coType, setCoType] = useState<ProposalChangeOrder["type"]>("Change Order");
  const [coAmount, setCoAmount] = useState("48500");
  const [coDays, setCoDays] = useState("5");
  const [coScope, setCoScope] = useState("");

  // AI Audit & Clipboard state
  const [auditing, setAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);
  const [auditError, setAuditError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? projects[0];

  // Roll up Material, Labor, Equipment & Waste per 2026 RSMeans / AACE structure
  const breakdown = estimateItems.reduce(
    (acc, item) => {
      const line = calcEstimateLine(item, laborRate);
      acc.material += line.materialTotal;
      acc.labor += line.laborTotal;
      acc.laborHours += line.laborHours;
      acc.equipment += line.equipmentTotal;
      acc.direct += line.lineTotal;
      return acc;
    },
    { material: 0, labor: 0, laborHours: 0, equipment: 0, direct: 0 }
  );

  // CSI Division Rollup
  const divisionTotals = estimateItems.reduce<Record<string, number>>((acc, item) => {
    const line = calcEstimateLine(item, laborRate);
    acc[item.division] = (acc[item.division] || 0) + line.lineTotal;
    return acc;
  }, {});

  const genCondCost = breakdown.direct * (genCondPct / 100);
  const escalationCost = breakdown.material * (escalationPct / 100);
  const subtotalBeforeContingency = breakdown.direct + genCondCost + escalationCost;
  const contingencyCost = subtotalBeforeContingency * (contingencyPct / 100);
  const bondInsCost = (subtotalBeforeContingency + contingencyCost) * (bondInsPct / 100);
  const costBeforeOhp = subtotalBeforeContingency + contingencyCost + bondInsCost;
  const ohpCost = costBeforeOhp * (ohpPct / 100);
  const grandTotal = costBeforeOhp + ohpCost;

  const band = AACE_BANDS[estimateClass];
  const lowBand = grandTotal * (1 + band.low);
  const highBand = grandTotal * (1 + band.high);

  const handleAddLineItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim()) return;
    onAddEstimateItem({
      id: `est-${Date.now()}`,
      csiCode: csiCode.trim() || "23 00 00",
      division,
      description: desc.trim(),
      unit: unit.trim().toUpperCase() || "EA",
      quantity: Math.max(0.1, Number(qty) || 1),
      materialUnitCost: Math.max(0, Number(matUnitCost) || 0),
      laborHoursPerUnit: Math.max(0, Number(laborHrsUnit) || 0),
      equipmentUnitCost: Math.max(0, Number(equipUnitCost) || 0),
      wastePct: Math.max(0, Number(wastePct) || 0),
    });
    setDesc("");
    setAddItemOpen(false);
  };

  const handleCreateProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coTitle.trim()) return;
    const prefix = coType === "Change Order" ? "CO" : "PROP";
    const num = `${prefix}-${selectedProject.code.replace("PHL-", "")}-0${proposals.length + 1}`;
    onAddProposal({
      id: `pco-${Date.now()}`,
      number: num,
      title: coTitle.trim(),
      projectId: selectedProject.id,
      projectName: selectedProject.name,
      type: coType,
      amount: Math.max(0, Number(coAmount) || 0),
      scheduleImpactDays: Number(coDays) || 0,
      status: "Draft",
      issuedDate: new Date().toISOString().slice(0, 10),
      scopeSummary: coScope.trim() || "Commercial mechanical and structural scope revision.",
    });
    setCoTitle("");
    setCoScope("");
    setAddPropOpen(false);
  };

  const handleGenerateProposalFromEstimate = () => {
    onAddProposal({
      id: `pco-${Date.now()}`,
      number: `PROP-${selectedProject.code.replace("PHL-", "")}-${proposals.length + 1}`,
      title: `${selectedProject.name} — ${estimateClass.split("·")[0].trim()} Bid Package`,
      projectId: selectedProject.id,
      projectName: selectedProject.name,
      type: "Base Proposal",
      amount: Math.round(grandTotal),
      scheduleImpactDays: 0,
      status: "Submitted",
      issuedDate: new Date().toISOString().slice(0, 10),
      scopeSummary: `${estimateItems.length} CSI MasterFormat line items (${Math.round(
        breakdown.laborHours
      ).toLocaleString()} craft hrs @ $${laborRate}/hr), ${genCondPct}% GC, ${escalationPct}% Escalation, ${contingencyPct}% Contingency, ${ohpPct}% OH&P.`,
    });
    setSubTab("proposals");
  };

  const exportTakeoffCsv = () => {
    const headers = [
      "CSI Code",
      "Division",
      "Description",
      "Qty",
      "Unit",
      "Mat Unit ($)",
      "Waste (%)",
      "Labor Hrs/Unit",
      "Equip Unit ($)",
      "Material Total ($)",
      "Labor Total ($)",
      "Equip Total ($)",
      "Line Total ($)",
    ];
    const rows = estimateItems.map((item) => {
      const c = calcEstimateLine(item, laborRate);
      return [
        `"${item.csiCode}"`,
        `"${item.division}"`,
        `"${item.description.replace(/"/g, '""')}"`,
        item.quantity,
        item.unit,
        item.materialUnitCost.toFixed(2),
        item.wastePct,
        item.laborHoursPerUnit.toFixed(2),
        item.equipmentUnitCost.toFixed(2),
        c.materialTotal.toFixed(2),
        c.laborTotal.toFixed(2),
        c.equipmentTotal.toFixed(2),
        c.lineTotal.toFixed(2),
      ].join(",");
    });
    const footer = [
      "",
      `"Direct Cost Subtotal",,,,,,,,,,,,${breakdown.direct.toFixed(2)}`,
      `"General Conditions (${genCondPct}%)",,,,,,,,,,,,${genCondCost.toFixed(2)}`,
      `"Material Escalation (${escalationPct}%)",,,,,,,,,,,,${escalationCost.toFixed(2)}`,
      `"Contingency (${contingencyPct}%)",,,,,,,,,,,,${contingencyCost.toFixed(2)}`,
      `"Bond & Insurance (${bondInsPct}%)",,,,,,,,,,,,${bondInsCost.toFixed(2)}`,
      `"OH&P (${ohpPct}%)",,,,,,,,,,,,${ohpCost.toFixed(2)}`,
      `"TOTAL BID (${estimateClass})",,,,,,,,,,,,${grandTotal.toFixed(2)}`,
    ];
    const csv = [headers.join(","), ...rows, ...footer].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedProject.code}_CSI_Estimate_2026.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runAiAudit = async () => {
    setAuditing(true);
    setAuditError("");
    try {
      const res = await fetch("/api/ai/estimate-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName: selectedProject?.name,
          estimateClass,
          laborRate,
          items: estimateItems.map((i) => ({
            ...i,
            ...calcEstimateLine(i, laborRate),
          })),
          directCost: Math.round(breakdown.direct),
          indirectsSummary: {
            generalConditionsPct: genCondPct,
            materialEscalationPct: escalationPct,
            contingencyPct,
            bondAndInsurancePct: bondInsPct,
            ohpPct,
          },
          total: Math.round(grandTotal),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to complete AI estimate audit.");
      }
      setAuditResult(data as AuditResult);
    } catch (err: unknown) {
      setAuditError(err instanceof Error ? err.message : "Estimate audit failed.");
    } finally {
      setAuditing(false);
    }
  };

  const copyProposalBrief = (p: ProposalChangeOrder) => {
    const text = `${p.number} | ${p.title}\nProject: ${p.projectName}\nType: ${p.type} (${p.status})\nAmount: ${formatUSD(p.amount)}\nSchedule Impact: ${p.scheduleImpactDays} days\nScope: ${p.scopeSummary}`;
    navigator.clipboard?.writeText(text);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-tab Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D2FF]">
            AACE & CSI MasterFormat 2026 Estimating
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            {subTab === "estimate" ? "Smart Estimating" : "Proposals & Change Orders"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-lg bg-[#091122] border border-[#00D2FF]/25">
            <button
              type="button"
              onClick={() => setSubTab("estimate")}
              className={`min-h-[40px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === "estimate"
                  ? "bg-[#192233] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Cost Estimate ({estimateItems.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("proposals")}
              className={`min-h-[40px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === "proposals"
                  ? "bg-[#192233] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Proposals & COs ({proposals.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => (subTab === "estimate" ? setAddItemOpen(true) : setAddPropOpen(true))}
            className="min-h-[44px] px-4 rounded-lg bg-[#F5B041] hover:bg-[#FBBF24] text-[#040812] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{subTab === "estimate" ? "Add CSI Line" : "New Change Order"}</span>
          </button>
        </div>
      </div>

      {/* SMART ESTIMATING VIEW */}
      {subTab === "estimate" && (
        <div className="space-y-5">
          {/* Project, AACE Classification & Markups */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Target Project</label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white font-medium"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    AACE Estimate Classification
                  </label>
                  <select
                    value={estimateClass}
                    onChange={(e) => setEstimateClass(e.target.value as AaceEstimateClass)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-[#00D2FF] font-medium"
                  >
                    {(Object.keys(AACE_BANDS) as AaceEstimateClass[]).map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2026 Indirects & Escalation Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-[#00D2FF]/15 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">
                    Burdened Labor ($/hr){isSuperAdmin ? " · Unrestricted" : ""}
                  </label>
                  <input
                    type="number"
                    min={isSuperAdmin ? 0 : 30}
                    max={isSuperAdmin ? 1000 : 250}
                    value={laborRate}
                    onChange={(e) =>
                      setLaborRate(Math.max(isSuperAdmin ? 0 : 25, Number(e.target.value) || 0))
                    }
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Gen. Conditions (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={isSuperAdmin ? 100 : 20}
                    value={genCondPct}
                    onChange={(e) => setGenCondPct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Escalation / Tariff (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={isSuperAdmin ? 100 : 20}
                    value={escalationPct}
                    onChange={(e) => setEscalationPct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Contingency (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={isSuperAdmin ? 100 : 25}
                    value={contingencyPct}
                    onChange={(e) => setContingencyPct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Bond & Insurance (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={isSuperAdmin ? 50 : 10}
                    value={bondInsPct}
                    onChange={(e) => setBondInsPct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">OH&P Markup (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={isSuperAdmin ? 100 : 25}
                    value={ohpPct}
                    onChange={(e) => setOhpPct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#00D2FF]/15">
                <button
                  type="button"
                  onClick={runAiAudit}
                  disabled={auditing}
                  className="min-h-[40px] px-3.5 rounded-lg bg-[#0B172E] hover:bg-[#132548] border border-[#00D2FF]/45 text-[#00D2FF] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {auditing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                  <span>{auditing ? "Auditing Scope..." : "Run AACE AI Audit"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleGenerateProposalFromEstimate}
                  className="min-h-[40px] px-3.5 rounded-lg bg-[#0B172E] hover:bg-[#132548] border border-[#00D2FF]/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <FilePlus2 className="w-4 h-4 text-[#F5B041]" />
                  <span>Issue Proposal</span>
                </button>

                <button
                  type="button"
                  onClick={exportTakeoffCsv}
                  className="min-h-[40px] px-3.5 rounded-lg bg-[#0B172E] hover:bg-[#132548] border border-[#00D2FF]/25 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#00D2FF]" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Totals & AACE Accuracy Envelope Panel */}
            <div className="lg:col-span-5 bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Material (incl. waste)</span>
                  <span className="font-mono-tech text-slate-200 tabular-nums">
                    {formatUSD(breakdown.material)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    Craft Labor ({Math.round(breakdown.laborHours).toLocaleString()} hrs @ ${laborRate})
                  </span>
                  <span className="font-mono-tech text-[#00D2FF] tabular-nums">
                    {formatUSD(breakdown.labor)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Equipment & Sub-Rigging</span>
                  <span className="font-mono-tech text-slate-200 tabular-nums">
                    {formatUSD(breakdown.equipment)}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-white/10 font-medium">
                  <span className="text-slate-300">Direct Cost Subtotal</span>
                  <span className="font-mono-tech text-white tabular-nums">
                    {formatUSD(breakdown.direct)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    GC ({genCondPct}%) + Escalation ({escalationPct}%)
                  </span>
                  <span className="font-mono-tech text-slate-200 tabular-nums">
                    {formatUSD(genCondCost + escalationCost)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    Contingency ({contingencyPct}%) + Bond/Ins ({bondInsPct}%)
                  </span>
                  <span className="font-mono-tech text-slate-200 tabular-nums">
                    {formatUSD(contingencyCost + bondInsCost)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Overhead & Profit ({ohpPct}%)</span>
                  <span className="font-mono-tech text-slate-200 tabular-nums">
                    {formatUSD(ohpCost)}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#00D2FF]/25 space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-slate-200">Total Bid Proposal</span>
                  <span className="font-mono-tech text-2xl font-bold text-[#F5B041] tabular-nums">
                    {formatUSD(grandTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>AACE Confidence Range</span>
                  <span className="font-mono-tech text-[#00D2FF] tabular-nums">
                    {formatUSD(lowBand)} – {formatUSD(highBand)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* CSI MasterFormat Division Summary Strip */}
          <div className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-4">
            <div className="flex items-center justify-between gap-4 mb-3">
              <h2 className="text-xs font-semibold text-[#00D2FF] tracking-wide">
                CSI MasterFormat Direct Cost Allocation
              </h2>
              <span className="font-mono-tech text-xs text-slate-400 tabular-nums">
                {Object.keys(divisionTotals).length} Active Divisions
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(divisionTotals).map(([divName, amt]) => {
                const pct = breakdown.direct > 0 ? (amt / breakdown.direct) * 100 : 0;
                return (
                  <div
                    key={divName}
                    className="p-3 rounded-lg bg-[#040812] border border-[#00D2FF]/20 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{divName}</span>
                      <span className="font-mono-tech text-[#00D2FF] tabular-nums">
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                    <p className="font-mono-tech text-sm font-bold text-white tabular-nums">
                      {formatUSD(amt)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Audit Findings Panel */}
          {auditError && (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/30 flex items-start gap-3 text-sm text-rose-200">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <span>{auditError}</span>
            </div>
          )}

          {auditResult && (
            <div className="bg-[#091122] border border-[#00D2FF]/30 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#00D2FF]">
                    2026 AACE / CSI Engineering Audit
                  </p>
                  <p className="text-sm text-white mt-1 leading-relaxed">{auditResult.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAuditResult(null)}
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/8 text-xs">
                <div className="space-y-1.5">
                  <p className="font-semibold text-rose-300">Scope & Cost Risk Flags</p>
                  <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                    {auditResult.riskFlags.map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1.5">
                  <p className="font-semibold text-[#F5B041]">Value-Engineering Opportunities</p>
                  <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                    {auditResult.valueEngineering.map((ve, i) => (
                      <li key={i}>{ve}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Desktop CSI Table (Separated Mat / Labor / Equip / Waste) */}
          <div className="hidden md:block bg-[#091122] border border-[#00D2FF]/25 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#00D2FF]/25 text-[11px] font-medium text-slate-400 bg-[#050A15]">
                    <th className="py-3 px-4">CSI Code</th>
                    <th className="py-3 px-4">Scope Description</th>
                    <th className="py-3 px-3 text-right">Qty</th>
                    <th className="py-3 px-2">Unit</th>
                    <th className="py-3 px-3 text-right">Mat $/U</th>
                    <th className="py-3 px-3 text-right">Waste %</th>
                    <th className="py-3 px-3 text-right">Hrs/U</th>
                    <th className="py-3 px-3 text-right">Equip $/U</th>
                    <th className="py-3 px-4 text-right">Line Total</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8 text-sm">
                  {estimateItems.map((item) => {
                    const calc = calcEstimateLine(item, laborRate);
                    return (
                      <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4 font-mono-tech text-xs text-[#00D2FF] whitespace-nowrap">
                          {item.csiCode}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-white">{item.description}</p>
                          <p className="text-xs text-slate-400">
                            {item.division} · {Math.round(calc.laborHours)} labor hrs
                          </p>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={item.quantity}
                            aria-label={`Quantity for ${item.description}`}
                            onChange={(e) =>
                              onUpdateEstimateItem(item.id, {
                                quantity: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-20 min-h-[34px] px-2 rounded bg-[#040812] border border-[#00D2FF]/25 text-right font-mono-tech text-xs text-white"
                          />
                        </td>
                        <td className="py-3 px-2 text-xs text-slate-300">{item.unit}</td>
                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={item.materialUnitCost}
                            aria-label={`Material unit cost for ${item.description}`}
                            onChange={(e) =>
                              onUpdateEstimateItem(item.id, {
                                materialUnitCost: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-22 min-h-[34px] px-2 rounded bg-[#040812] border border-[#00D2FF]/25 text-right font-mono-tech text-xs text-white"
                          />
                        </td>
                        <td className="py-3 px-3 text-right font-mono-tech text-xs text-slate-300 tabular-nums">
                          {item.wastePct}%
                        </td>
                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={item.laborHoursPerUnit}
                            aria-label={`Labor hours per unit for ${item.description}`}
                            onChange={(e) =>
                              onUpdateEstimateItem(item.id, {
                                laborHoursPerUnit: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-16 min-h-[34px] px-2 rounded bg-[#040812] border border-[#00D2FF]/25 text-right font-mono-tech text-xs text-[#00D2FF]"
                          />
                        </td>
                        <td className="py-3 px-3 text-right font-mono-tech text-xs text-slate-300 tabular-nums">
                          {formatUSDExact(item.equipmentUnitCost)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tech font-semibold text-white tabular-nums">
                          {formatUSD(calc.lineTotal)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteEstimateItem(item.id)}
                            aria-label={`Delete ${item.description}`}
                            className="p-2 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Compact Estimate Cards */}
          <div className="md:hidden space-y-3">
            {estimateItems.map((item) => {
              const calc = calcEstimateLine(item, laborRate);
              return (
                <div
                  key={item.id}
                  className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono-tech text-xs text-[#00D2FF]">
                        {item.csiCode} · {item.division}
                      </p>
                      <p className="text-sm font-semibold text-white mt-0.5">{item.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEstimateItem(item.id)}
                      aria-label="Remove item"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-white/8">
                    <div>
                      <span className="text-slate-400 block mb-1">Qty ({item.unit})</span>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) =>
                          onUpdateEstimateItem(item.id, {
                            quantity: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[38px] px-2 rounded bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-white"
                      />
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-1">Mat $/Unit</span>
                      <input
                        type="number"
                        value={item.materialUnitCost}
                        onChange={(e) =>
                          onUpdateEstimateItem(item.id, {
                            materialUnitCost: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[38px] px-2 rounded bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-white"
                      />
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block mb-1">Line Total</span>
                      <p className="font-mono-tech text-sm font-semibold text-[#F5B041] pt-2 tabular-nums">
                        {formatUSD(calc.lineTotal)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PROPOSALS & CHANGE ORDERS VIEW */}
      {subTab === "proposals" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {proposals.map((prop) => (
            <div
              key={prop.id}
              className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-xs text-[#00D2FF]">
                    {prop.number} · {prop.type}
                  </span>
                  <StatusIndicator status={prop.status} />
                </div>
                <h3 className="font-display text-lg font-bold text-white leading-snug">
                  {prop.title}
                </h3>
                <p className="text-xs text-slate-400">{prop.projectName}</p>
                <p className="text-sm text-slate-300 leading-relaxed">{prop.scopeSummary}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-white/8">
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 block">Contract Value</span>
                    <span className="font-mono-tech text-lg font-bold text-white tabular-nums">
                      {formatUSD(prop.amount)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block">Schedule Impact</span>
                    <span className="font-mono-tech text-sm font-semibold text-[#00D2FF] tabular-nums">
                      {prop.scheduleImpactDays > 0
                        ? `+${prop.scheduleImpactDays} Days`
                        : "0 Days"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyProposalBrief(prop)}
                    className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#141B27] hover:bg-[#1B2536] border border-[#00D2FF]/25 text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === prop.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#F5B041]" />
                        <span>Copied Brief</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>Copy Brief</span>
                      </>
                    )}
                  </button>

                  {prop.status !== "Executed" && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProposalStatus(
                          prop.id,
                          prop.status === "Draft" ? "Submitted" : "Executed"
                        )
                      }
                      className="min-h-[40px] px-3.5 rounded-lg bg-[#F5B041] hover:bg-[#FBBF24] text-[#040812] text-xs font-bold cursor-pointer"
                    >
                      {prop.status === "Draft" ? "Submit" : "Mark Executed"}
                    </button>
                  )}

                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => onDeleteProposal?.(prop.id)}
                      aria-label={`Delete ${prop.number}`}
                      className="min-h-[40px] px-2.5 rounded-lg bg-rose-950/50 hover:bg-rose-950/80 border border-rose-500/40 text-rose-300 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Line Item Modal */}
      {addItemOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#091122] border border-[#00D2FF]/30 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">Add CSI Cost Item</h3>
              <button
                type="button"
                onClick={() => setAddItemOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddLineItem} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">CSI Code</label>
                  <input
                    value={csiCode}
                    onChange={(e) => setCsiCode(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Division</label>
                  <select
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white"
                  >
                    <option>23 · HVAC</option>
                    <option>05 · Metals</option>
                    <option>03 · Concrete</option>
                    <option>26 · Electrical</option>
                    <option>01 · General</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Scope Description</label>
                <input
                  required
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="e.g. Variable Frequency Drive 150 HP NEMA 12"
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Qty</label>
                  <input
                    type="number"
                    step="any"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Unit</label>
                  <input
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Waste %</label>
                  <input
                    type="number"
                    step="any"
                    value={wastePct}
                    onChange={(e) => setWastePct(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white font-mono-tech"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Mat $/Unit</label>
                  <input
                    type="number"
                    step="any"
                    value={matUnitCost}
                    onChange={(e) => setMatUnitCost(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Hrs/Unit</label>
                  <input
                    type="number"
                    step="any"
                    value={laborHrsUnit}
                    onChange={(e) => setLaborHrsUnit(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Equip $/Unit</label>
                  <input
                    type="number"
                    step="any"
                    value={equipUnitCost}
                    onChange={(e) => setEquipUnitCost(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white font-mono-tech"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-lg bg-[#F5B041] text-[#040812] font-bold text-sm cursor-pointer"
              >
                Add to Estimate
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Proposal / CO Modal */}
      {addPropOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#091122] border border-[#00D2FF]/30 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">New Proposal / CO</h3>
              <button
                type="button"
                onClick={() => setAddPropOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProposal} className="space-y-3.5">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Title</label>
                <input
                  required
                  value={coTitle}
                  onChange={(e) => setCoTitle(e.target.value)}
                  placeholder="e.g. Seismic Restraint Piping Upgrade"
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Package Type</label>
                  <select
                    value={coType}
                    onChange={(e) => setCoType(e.target.value as ProposalChangeOrder["type"])}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white"
                  >
                    <option value="Change Order">Change Order</option>
                    <option value="Base Proposal">Base Proposal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    value={coAmount}
                    onChange={(e) => setCoAmount(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white font-mono-tech"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Schedule Impact (Days)</label>
                <input
                  type="number"
                  value={coDays}
                  onChange={(e) => setCoDays(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white font-mono-tech"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Scope Summary</label>
                <textarea
                  rows={2}
                  value={coScope}
                  onChange={(e) => setCoScope(e.target.value)}
                  className="w-full p-3 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-lg bg-[#F5B041] text-[#040812] font-bold text-sm cursor-pointer"
              >
                Create Package
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
