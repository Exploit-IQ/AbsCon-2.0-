import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Bot,
  Calculator,
  Check,
  Construction,
  Fan,
  Gauge,
  Ruler,
  Weight,
  Wrench,
} from "lucide-react";
import type { EstimateItem, Project } from "../types";
import { AiAssistantScreen } from "./AiAssistantScreen";
import { formatUSD } from "./EngineeringPrimitives";

interface EngineeringCalculatorsScreenProps {
  initialSubTab?: string;
  projects?: Project[];
  estimateItems?: EstimateItem[];
  pendingPrompt?: string | null;
  onClearPendingPrompt?: () => void;
  onPushToEstimate: (item: EstimateItem) => void;
}

type CalcId =
  | "hvac_load"
  | "duct_sizing"
  | "pipe_sizing"
  | "concrete_rebar"
  | "steel_beam"
  | "crane_pick";

const W_SHAPES: { label: string; lbPerFt: number; depthIn: number }[] = [
  { label: "W12x26", lbPerFt: 26, depthIn: 12.2 },
  { label: "W16x40", lbPerFt: 40, depthIn: 16.0 },
  { label: "W18x50", lbPerFt: 50, depthIn: 18.0 },
  { label: "W21x62", lbPerFt: 62, depthIn: 21.0 },
  { label: "W24x84", lbPerFt: 84, depthIn: 24.1 },
  { label: "W30x108", lbPerFt: 108, depthIn: 29.8 },
];

export function EngineeringCalculatorsScreen({
  initialSubTab,
  projects = [],
  estimateItems = [],
  pendingPrompt = null,
  onClearPendingPrompt,
  onPushToEstimate,
}: EngineeringCalculatorsScreenProps) {
  const [category, setCategory] = useState<"mechanical" | "construction" | "ai">(
    pendingPrompt || initialSubTab === "ai"
      ? "ai"
      : initialSubTab === "construction"
      ? "construction"
      : "mechanical"
  );
  const [activeCalc, setActiveCalc] = useState<CalcId>(
    initialSubTab === "construction" ? "concrete_rebar" : "hvac_load"
  );
  const [pushedId, setPushedId] = useState<string | null>(null);

  useEffect(() => {
    if (pendingPrompt) {
      setCategory("ai");
    }
  }, [pendingPrompt]);

  // 1. HVAC Load state (ASHRAE 90.1 / 62.1)
  const [areaSqFt, setAreaSqFt] = useState(18500);
  const [ceilingFt, setCeilingFt] = useState(14);
  const [occupants, setOccupants] = useState(120);
  const [equipWattsSqFt, setEquipWattsSqFt] = useState(4.5);
  const [envelopeFactor, setEnvelopeFactor] = useState(1.1);

  // 2. Duct Sizing state (SMACNA)
  const [ductCfm, setDuctCfm] = useState(12000);
  const [targetFpm, setTargetFpm] = useState(1600);
  const [aspectRatio, setAspectRatio] = useState(2);

  // 3. Hydronic Pipe state (High-Delta-T CHW)
  const [pipeGpm, setPipeGpm] = useState(480);
  const [deltaT, setDeltaT] = useState(12);

  // 4. Concrete & Rebar state (ACI 318-19)
  const [slabLength, setSlabLength] = useState(140);
  const [slabWidth, setSlabWidth] = useState(85);
  const [slabThickIn, setSlabThickIn] = useState(8);
  const [wastePct, setWastePct] = useState(7);
  const [rebarSpacingIn, setRebarSpacingIn] = useState(12);

  // 5. Structural Steel state (AISC 360-22)
  const [beamShape, setBeamShape] = useState("W24x84");
  const [beamSpanFt, setBeamSpanFt] = useState(38);
  const [beamCount, setBeamCount] = useState(24);
  const [steelRatePerTon, setSteelRatePerTon] = useState(4150);

  // 6. Crane Pick state (ASME B30.5 / OSHA 1926)
  const [netLoadLbs, setNetLoadLbs] = useState(18400);
  const [riggingLbs, setRiggingLbs] = useState(1450);
  const [safetyFactor, setSafetyFactor] = useState(1.25);

  // Mechanical Calculations
  const envelopeBtu = areaSqFt * (ceilingFt / 10) * 23 * envelopeFactor;
  const internalEquipBtu = areaSqFt * equipWattsSqFt * 3.412;
  const peopleBtu = occupants * 450;
  const outdoorVentCfm = Math.round(occupants * 5 + areaSqFt * 0.06); // ASHRAE 62.1 office/assembly baseline
  const totalBtuHr = Math.round(envelopeBtu + internalEquipBtu + peopleBtu);
  const coolingTons = totalBtuHr / 12000;
  const supplyCfm = Math.round(coolingTons * 400);
  const chwGpm = coolingTons * 2.0; // 12 deg F delta-T standard

  // Duct Calculations
  const areaSqFtDuct = ductCfm / Math.max(400, targetFpm);
  const eqRoundIn = Math.sqrt((areaSqFtDuct * 144 * 4) / Math.PI);
  const rectHeightIn = Math.max(8, Math.round(Math.sqrt((areaSqFtDuct * 144) / aspectRatio)));
  const rectWidthIn = Math.round(rectHeightIn * aspectRatio);
  const frictionLoss = 0.08 * Math.pow(targetFpm / 1500, 1.85);

  // Pipe Calculations
  const pipeCapacityMbh = (pipeGpm * 500 * deltaT) / 1000;
  const pipeTons = pipeCapacityMbh / 12;
  const recommendedPipeIn =
    pipeGpm <= 45
      ? 2
      : pipeGpm <= 115
      ? 3
      : pipeGpm <= 220
      ? 4
      : pipeGpm <= 560
      ? 6
      : pipeGpm <= 1100
      ? 8
      : pipeGpm <= 1900
      ? 10
      : 12;
  const pipeAreaSqFt = (Math.PI * Math.pow(recommendedPipeIn / 12, 2)) / 4;
  const pipeVelocityFps = (pipeGpm * 0.002228) / pipeAreaSqFt;

  // Concrete Calculations
  const rawCuFt = slabLength * slabWidth * (slabThickIn / 12);
  const netCuYd = rawCuFt / 27;
  const grossCuYd = netCuYd * (1 + wastePct / 100);
  const readyMixTrucks = Math.ceil(grossCuYd / 10);
  const numBarsLength = Math.floor((slabWidth * 12) / rebarSpacingIn) + 1;
  const numBarsWidth = Math.floor((slabLength * 12) / rebarSpacingIn) + 1;
  const rebarTotalLf = numBarsLength * slabLength + numBarsWidth * slabWidth;
  const rebarTons = (rebarTotalLf * 0.668) / 2000;

  // Steel Calculations
  const selectedShapeObj = W_SHAPES.find((s) => s.label === beamShape) ?? W_SHAPES[4];
  const totalSteelLbs = selectedShapeObj.lbPerFt * beamSpanFt * beamCount;
  const totalSteelTons = totalSteelLbs / 2000;
  const estSteelCost = totalSteelTons * steelRatePerTon;

  // Crane Pick Calculations
  const grossPickLbs = (netLoadLbs + riggingLbs) * safetyFactor;
  const grossPickTons = grossPickLbs / 2000;
  const minCraneTons = Math.ceil((grossPickTons / 0.75) / 5) * 5; // 75% OSHA critical lift chart limit

  const triggerPush = (id: string, item: EstimateItem) => {
    onPushToEstimate(item);
    setPushedId(id);
    setTimeout(() => setPushedId(null), 2000);
  };

  const mechCalcs: { id: CalcId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "hvac_load", label: "HVAC Load & 62.1 OA", icon: Fan },
    { id: "duct_sizing", label: "SMACNA Duct Sizing", icon: Gauge },
    { id: "pipe_sizing", label: "Hydronic Pipe GPM", icon: Wrench },
  ];

  const constCalcs: { id: CalcId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "concrete_rebar", label: "ACI Concrete & Rebar", icon: Construction },
    { id: "steel_beam", label: "AISC Steel W-Beam", icon: Ruler },
    { id: "crane_pick", label: "ASME Crane Pick", icon: Weight },
  ];

  const visibleCalcs = category === "mechanical" ? mechCalcs : constCalcs;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D2FF]">
            ASHRAE 90.1 / 62.1 · SMACNA · AISC 360-22 · ACI 318
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            {category === "mechanical"
              ? "Mechanical & HVAC Engineering"
              : category === "construction"
              ? "Structural & Civil Engineering"
              : "AI Engineering Core"}
          </h1>
        </div>

        <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#091122] border border-[#00D2FF]/25 self-start">
          <button
            type="button"
            onClick={() => {
              setCategory("mechanical");
              setActiveCalc("hvac_load");
            }}
            className={`min-h-[40px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === "mechanical"
                ? "bg-[#192233] text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Mechanical (3)
          </button>
          <button
            type="button"
            onClick={() => {
              setCategory("construction");
              setActiveCalc("concrete_rebar");
            }}
            className={`min-h-[40px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === "construction"
                ? "bg-[#192233] text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Structural (3)
          </button>
          <button
            type="button"
            onClick={() => setCategory("ai")}
            className={`min-h-[40px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
              category === "ai"
                ? "bg-[#192233] text-[#E6C57B]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Engineering Core</span>
          </button>
        </div>
      </div>

      {category === "ai" ? (
        <AiAssistantScreen
          projects={projects}
          estimateItems={estimateItems}
          pendingPrompt={pendingPrompt}
          onClearPendingPrompt={() => onClearPendingPrompt?.()}
        />
      ) : (
        <>
      {/* Calculator Selector Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {visibleCalcs.map((c) => {
          const Icon = c.icon;
          const active = activeCalc === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCalc(c.id)}
              className={`min-h-[54px] px-4 py-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                active
                  ? "bg-[#141D2C] border-[#F5B041]/60 text-white"
                  : "bg-[#091122] border-[#00D2FF]/25 text-slate-400 hover:text-white hover:border-white/20"
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${active ? "text-[#F5B041]" : "text-[#00D2FF]"}`} />
              <span className="text-sm font-semibold whitespace-nowrap truncate">{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Calculator Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Inputs Panel */}
        <div className="lg:col-span-7 bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-white/8 pb-3">
            <Calculator className="w-4 h-4 text-[#00D2FF]" />
            <h2 className="font-display text-lg font-semibold text-white">Design Parameters</h2>
          </div>

          {activeCalc === "hvac_load" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Conditioned Area (sq ft)</label>
                <input
                  type="number"
                  value={areaSqFt}
                  onChange={(e) => setAreaSqFt(Math.max(100, Number(e.target.value) || 0))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Ceiling Height (ft)</label>
                <input
                  type="number"
                  value={ceilingFt}
                  onChange={(e) => setCeilingFt(Math.max(8, Number(e.target.value) || 8))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Peak Occupancy (People)</label>
                <input
                  type="number"
                  value={occupants}
                  onChange={(e) => setOccupants(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Internal Load (W/sq ft)</label>
                <input
                  type="number"
                  step="0.5"
                  value={equipWattsSqFt}
                  onChange={(e) => setEquipWattsSqFt(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1.5">
                  ASHRAE 90.1-2022 Envelope Tier
                </label>
                <select
                  value={envelopeFactor}
                  onChange={(e) => setEnvelopeFactor(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white"
                >
                  <option value={0.95}>ASHRAE 90.1-2022 High-Performance Glazing (0.95x)</option>
                  <option value={1.1}>Standard Commercial Envelope (1.10x)</option>
                  <option value={1.35}>High Solar / Industrial Warehouse (1.35x)</option>
                </select>
              </div>
            </div>
          )}

          {activeCalc === "duct_sizing" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Design Airflow (CFM)</label>
                <input
                  type="number"
                  value={ductCfm}
                  onChange={(e) => setDuctCfm(Math.max(100, Number(e.target.value) || 100))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Target Velocity (FPM)</label>
                <input
                  type="number"
                  value={targetFpm}
                  onChange={(e) => setTargetFpm(Math.max(400, Number(e.target.value) || 400))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1.5">Rectangular Aspect Ratio (W:H)</label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white"
                >
                  <option value={1}>1:1 Square Trunk</option>
                  <option value={1.5}>1.5:1 Balanced Plenum</option>
                  <option value={2}>2:1 Low-Clearance Ceiling</option>
                  <option value={3}>3:1 Tight Joist Bay</option>
                </select>
              </div>
            </div>
          )}

          {activeCalc === "pipe_sizing" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Flow Rate (GPM)</label>
                <input
                  type="number"
                  value={pipeGpm}
                  onChange={(e) => setPipeGpm(Math.max(5, Number(e.target.value) || 5))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Water Delta-T (°F)</label>
                <input
                  type="number"
                  value={deltaT}
                  onChange={(e) => setDeltaT(Math.max(2, Number(e.target.value) || 12))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
            </div>
          )}

          {activeCalc === "concrete_rebar" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Slab Length (ft)</label>
                <input
                  type="number"
                  value={slabLength}
                  onChange={(e) => setSlabLength(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Slab Width (ft)</label>
                <input
                  type="number"
                  value={slabWidth}
                  onChange={(e) => setSlabWidth(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Slab Thickness (in)</label>
                <input
                  type="number"
                  value={slabThickIn}
                  onChange={(e) => setSlabThickIn(Math.max(2, Number(e.target.value) || 4))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Rebar Grid Spacing (in O.C.)</label>
                <input
                  type="number"
                  value={rebarSpacingIn}
                  onChange={(e) => setRebarSpacingIn(Math.max(6, Number(e.target.value) || 12))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Placement Waste Factor</span>
                  <span className="font-mono-tech text-white">{wastePct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={15}
                  value={wastePct}
                  onChange={(e) => setWastePct(Number(e.target.value))}
                  className="w-full accent-[#F5B041] cursor-pointer"
                />
              </div>
            </div>
          )}

          {activeCalc === "steel_beam" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">AISC 360-22 W-Shape</label>
                <select
                  value={beamShape}
                  onChange={(e) => setBeamShape(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                >
                  {W_SHAPES.map((s) => (
                    <option key={s.label} value={s.label}>
                      {s.label} ({s.lbPerFt} lb/ft)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Span Length (ft)</label>
                <input
                  type="number"
                  value={beamSpanFt}
                  onChange={(e) => setBeamSpanFt(Math.max(4, Number(e.target.value) || 4))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Member Count (Qty)</label>
                <input
                  type="number"
                  value={beamCount}
                  onChange={(e) => setBeamCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">2026 Fabricated Rate ($/Ton)</label>
                <input
                  type="number"
                  value={steelRatePerTon}
                  onChange={(e) => setSteelRatePerTon(Math.max(500, Number(e.target.value) || 3500))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
            </div>
          )}

          {activeCalc === "crane_pick" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Net Equipment / Steel Load (lbs)</label>
                <input
                  type="number"
                  value={netLoadLbs}
                  onChange={(e) => setNetLoadLbs(Math.max(100, Number(e.target.value) || 100))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Hook, Block & Rigging (lbs)</label>
                <input
                  type="number"
                  value={riggingLbs}
                  onChange={(e) => setRiggingLbs(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 font-mono-tech text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1.5">
                  OSHA 1926 / ASME B30.5 Dynamic Factor
                </label>
                <select
                  value={safetyFactor}
                  onChange={(e) => setSafetyFactor(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25 text-sm text-white"
                >
                  <option value={1.15}>Standard Lift (1.15x)</option>
                  <option value={1.25}>Critical Engineered Pick (1.25x · 75% Chart Max)</option>
                  <option value={1.5}>Tandem / Blind Pick (1.50x · 75% Chart Max)</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Live Output Panel */}
        <div className="lg:col-span-5 bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/8 pb-3">
              <span className="text-xs font-medium text-[#F5B041]">Calculated Engineering Output</span>
              <span className="font-mono-tech text-xs text-[#00D2FF]">2026 SPEC</span>
            </div>

            {activeCalc === "hvac_load" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Cooling Capacity</p>
                  <p className="font-mono-tech text-2xl font-bold text-[#F5B041] mt-0.5 tabular-nums">
                    {coolingTons.toFixed(1)} Tons
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">ASHRAE 62.1 OA Vent</p>
                  <p className="font-mono-tech text-xl font-bold text-white mt-0.5 tabular-nums">
                    {outdoorVentCfm.toLocaleString()} CFM
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Design Supply Air</p>
                  <p className="font-mono-tech text-xl font-bold text-[#00D2FF] mt-0.5 tabular-nums">
                    {supplyCfm.toLocaleString()} CFM
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">CHW Flow (@12°F ΔT)</p>
                  <p className="font-mono-tech text-xl font-bold text-white mt-0.5 tabular-nums">
                    {chwGpm.toFixed(0)} GPM
                  </p>
                </div>
              </div>
            )}

            {activeCalc === "duct_sizing" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Equivalent Round</p>
                  <p className="font-mono-tech text-2xl font-bold text-[#F5B041] mt-0.5 tabular-nums">
                    {Math.ceil(eqRoundIn)} in Ø
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Rectangular Trunk</p>
                  <p className="font-mono-tech text-xl font-bold text-[#00D2FF] mt-0.5 tabular-nums">
                    {rectWidthIn}&quot; × {rectHeightIn}&quot;
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Cross-Section Area</p>
                  <p className="font-mono-tech text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {areaSqFtDuct.toFixed(2)} sq ft
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Est. Friction Loss</p>
                  <p className="font-mono-tech text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {frictionLoss.toFixed(2)} in.wg/100ft
                  </p>
                </div>
              </div>
            )}

            {activeCalc === "pipe_sizing" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Recommended Pipe</p>
                  <p className="font-mono-tech text-2xl font-bold text-[#F5B041] mt-0.5 tabular-nums">
                    {recommendedPipeIn} in Sch 40
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Thermal Transfer</p>
                  <p className="font-mono-tech text-xl font-bold text-[#00D2FF] mt-0.5 tabular-nums">
                    {pipeTons.toFixed(0)} Tons
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Fluid Velocity</p>
                  <p className="font-mono-tech text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {pipeVelocityFps.toFixed(2)} FPS
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Heat Load</p>
                  <p className="font-mono-tech text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {pipeCapacityMbh.toFixed(0)} MBH
                  </p>
                </div>
              </div>
            )}

            {activeCalc === "concrete_rebar" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Gross Ready-Mix</p>
                  <p className="font-mono-tech text-2xl font-bold text-[#F5B041] mt-0.5 tabular-nums">
                    {grossCuYd.toFixed(1)} CY
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">10-CY Mixer Trucks</p>
                  <p className="font-mono-tech text-xl font-bold text-[#00D2FF] mt-0.5 tabular-nums">
                    {readyMixTrucks} Trucks
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">#4 Rebar Length</p>
                  <p className="font-mono-tech text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {rebarTotalLf.toLocaleString()} LF
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Rebar Tonnage</p>
                  <p className="font-mono-tech text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {rebarTons.toFixed(2)} Tons
                  </p>
                </div>
              </div>
            )}

            {activeCalc === "steel_beam" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Total Steel Weight</p>
                  <p className="font-mono-tech text-2xl font-bold text-[#F5B041] mt-0.5 tabular-nums">
                    {totalSteelTons.toFixed(2)} Tons
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Est. Package Cost</p>
                  <p className="font-mono-tech text-xl font-bold text-[#00D2FF] mt-0.5 tabular-nums">
                    {formatUSD(estSteelCost)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Total Poundage</p>
                  <p className="font-mono-tech text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {totalSteelLbs.toLocaleString()} lbs
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Section Depth</p>
                  <p className="font-mono-tech text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {selectedShapeObj.depthIn} in
                  </p>
                </div>
              </div>
            )}

            {activeCalc === "crane_pick" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Min Crane Rating (75%)</p>
                  <p className="font-mono-tech text-2xl font-bold text-[#F5B041] mt-0.5 tabular-nums">
                    {minCraneTons} Ton
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Factored Gross Pick</p>
                  <p className="font-mono-tech text-xl font-bold text-[#00D2FF] mt-0.5 tabular-nums">
                    {grossPickTons.toFixed(2)} Tons
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Total Hook Load (incl. dynamic factor)</p>
                  <p className="font-mono-tech text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {Math.round(grossPickLbs).toLocaleString()} lbs
                  </p>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (activeCalc === "hvac_load") {
                triggerPush("hvac_load", {
                  id: `est-calc-${Date.now()}`,
                  csiCode: "23 73 13",
                  division: "23 · HVAC",
                  description: `R-454B Cooling Package (${Math.round(coolingTons)} Tons / ${supplyCfm.toLocaleString()} CFM)`,
                  unit: "TON",
                  quantity: Math.round(coolingTons),
                  materialUnitCost: 1420,
                  laborHoursPerUnit: 2.2,
                  equipmentUnitCost: 185,
                  wastePct: 0,
                });
              } else if (activeCalc === "duct_sizing") {
                triggerPush("duct_sizing", {
                  id: `est-calc-${Date.now()}`,
                  csiCode: "23 31 13",
                  division: "23 · HVAC",
                  description: `SMACNA Class A Ductwork ${rectWidthIn}x${rectHeightIn} in (${ductCfm.toLocaleString()} CFM)`,
                  unit: "LF",
                  quantity: 250,
                  materialUnitCost: 68,
                  laborHoursPerUnit: 0.56,
                  equipmentUnitCost: 6,
                  wastePct: 6,
                });
              } else if (activeCalc === "pipe_sizing") {
                triggerPush("pipe_sizing", {
                  id: `est-calc-${Date.now()}`,
                  csiCode: "23 21 13",
                  division: "23 · HVAC",
                  description: `${recommendedPipeIn}-in Sch 40S Hydronic Piping (${pipeGpm} GPM)`,
                  unit: "LF",
                  quantity: 320,
                  materialUnitCost: recommendedPipeIn * 14,
                  laborHoursPerUnit: 0.55,
                  equipmentUnitCost: 10,
                  wastePct: 5,
                });
              } else if (activeCalc === "concrete_rebar") {
                triggerPush("concrete_rebar", {
                  id: `est-calc-${Date.now()}`,
                  csiCode: "03 30 00",
                  division: "03 · Concrete",
                  description: `ACI 318 Slab ${slabLength}x${slabWidth}ft (${slabThickIn} in) + #4 Rebar`,
                  unit: "CY",
                  quantity: Math.ceil(grossCuYd),
                  materialUnitCost: 235,
                  laborHoursPerUnit: 1.8,
                  equipmentUnitCost: 42,
                  wastePct: wastePct,
                });
              } else if (activeCalc === "steel_beam") {
                triggerPush("steel_beam", {
                  id: `est-calc-${Date.now()}`,
                  csiCode: "05 12 23",
                  division: "05 · Metals",
                  description: `${beamCount}x ${beamShape} AISC 360-22 Beams (${beamSpanFt} ft span)`,
                  unit: "TON",
                  quantity: Number(totalSteelTons.toFixed(1)),
                  materialUnitCost: Math.round(steelRatePerTon * 0.72),
                  laborHoursPerUnit: 6.2,
                  equipmentUnitCost: 410,
                  wastePct: 2,
                });
              } else {
                triggerPush("crane_pick", {
                  id: `est-calc-${Date.now()}`,
                  csiCode: "01 54 19",
                  division: "01 · General",
                  description: `${minCraneTons}-Ton Hydraulic Crane Mobilization (ASME B30.5)`,
                  unit: "DAY",
                  quantity: 2,
                  materialUnitCost: 0,
                  laborHoursPerUnit: 16,
                  equipmentUnitCost: 4800,
                  wastePct: 0,
                });
              }
            }}
            className="w-full min-h-[46px] px-4 rounded-lg bg-[#F5B041] hover:bg-[#FBBF24] text-[#040812] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {pushedId === activeCalc ? (
              <>
                <Check className="w-4 h-4" />
                <span>Added to Active Estimate</span>
              </>
            ) : (
              <>
                <span>Push Calculated Takeoff to Smart Estimate</span>
                <ArrowUpRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
