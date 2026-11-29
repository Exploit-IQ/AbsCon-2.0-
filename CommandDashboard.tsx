import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudSun,
  Compass,
  DollarSign,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  Layers,
  LayoutGrid,
  Maximize2,
  Navigation,
  Orbit,
  Receipt,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  Smartphone,
  Sparkles,
  Users,
  Waves,
  Wifi,
  Wrench,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { calcEstimateLine, PLATFORM_IMAGES, PLATFORM_MODULES } from "../data/engineeringData";
import type {
  DashboardViewMode,
  EstimateItem,
  GyroSettings,
  InvoiceRecord,
  ModuleMetadata,
  Project,
  ProjectAlert,
  ProposalChangeOrder,
  RfiMilestone,
  ScreenId,
  SubmittalDrawing,
  WorkforceMember,
} from "../types";
import {
  ResilientImage,
  StatusIndicator,
  formatCompactUSD,
  formatUSD,
} from "./EngineeringPrimitives";
import {
  OrbitalCommandCanvas,
  type GyroFormation,
  type WheelCommandSignal,
} from "./OrbitalCommandCanvas";

interface CommandDashboardProps {
  projects: Project[];
  submittals: SubmittalDrawing[];
  estimateItems: EstimateItem[];
  proposals: ProposalChangeOrder[];
  alerts: ProjectAlert[];
  rfis: RfiMilestone[];
  invoices: InvoiceRecord[];
  workforce: WorkforceMember[];
  viewMode: DashboardViewMode;
  gyroSettings: GyroSettings;
  wifiConnected: boolean;
  geminiConnected: boolean | null;
  onChangeViewMode: (mode: DashboardViewMode) => void;
  onRequestGyroPermission: () => void;
  onToggleReducedMotion: () => void;
  onOpenWifiModal: () => void;
  onOpenModuleLauncher: () => void;
  onLogoSecretTrigger: () => void;
  onNavigate: (screen: Exclude<ScreenId, "welcome">, subTab?: string) => void;
  onQuickAskAI: (prompt: string) => void;
}

export function CommandDashboard({
  projects,
  submittals,
  estimateItems,
  proposals,
  alerts,
  rfis,
  invoices,
  workforce,
  viewMode,
  gyroSettings,
  wifiConnected,
  geminiConnected,
  onChangeViewMode,
  onRequestGyroPermission,
  onToggleReducedMotion,
  onOpenWifiModal,
  onOpenModuleLauncher,
  onLogoSecretTrigger,
  onNavigate,
  onQuickAskAI,
}: CommandDashboardProps) {
  const [aiPrompt, setAiPrompt] = useState("");
  const [resetCounter, setResetCounter] = useState(0);
  const [hoveredModule, setHoveredModule] = useState<ModuleMetadata | null>(null);
  const [activeWheelModule, setActiveWheelModule] = useState<ModuleMetadata>(PLATFORM_MODULES[0]);
  const [activeWheelIndex, setActiveWheelIndex] = useState(0);
  const [autoSpin, setAutoSpin] = useState(false);
  const [formation, setFormation] = useState<GyroFormation>("sphere");
  const [expanded, setExpanded] = useState(false);
  const [gyroHint, setGyroHint] = useState<string | null>(null);
  const [wheelCommand, setWheelCommand] = useState<WheelCommandSignal | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [clockLabel, setClockLabel] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
  const [dateLabel] = useState(() =>
    new Date().toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })
  );

  const sendWheelCmd = (type: WheelCommandSignal["type"], value: number) => {
    setWheelCommand({ seq: Date.now() + Math.random(), type, value });
  };

  const crestTapRef = React.useRef(0);
  const crestTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockLabel(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }, 30000);
    return () => clearInterval(id);
  }, []);

  const handleCenterOrbCrestClick = () => {
    crestTapRef.current += 1;
    if (crestTimerRef.current) clearTimeout(crestTimerRef.current);
    if (crestTapRef.current >= 13) {
      crestTapRef.current = 0;
      onLogoSecretTrigger();
      return;
    }
    crestTimerRef.current = setTimeout(() => {
      crestTapRef.current = 0;
    }, 3000);
    onOpenModuleLauncher();
  };

  const totalPortfolioBudget = projects.reduce((sum, p) => sum + p.budget, 0);
  const totalCommitted = projects.reduce((sum, p) => sum + p.committed, 0);
  const avgProgress = Math.round(
    projects.reduce((sum, p) => sum + p.progress, 0) / Math.max(projects.length, 1)
  );
  const estimateSubtotal = estimateItems.reduce(
    (sum, item) => sum + calcEstimateLine(item).lineTotal,
    0
  );
  const pendingSubmittals = submittals.filter((s) => s.status !== "Approved").length;
  const openRfis = rfis.filter((r) => r.status === "Open").length;
  const outstandingInvoicesTotal = invoices
    .filter((i) => i.status !== "Paid")
    .reduce((sum, i) => sum + i.amount, 0);
  const pendingEstimatesTotal = proposals
    .filter((p) => p.status !== "Executed")
    .reduce((sum, p) => sum + p.amount, 0);
  const crewOnSite = workforce.filter((w) => w.status === "On Site").length;

  const orbitalMetrics = useMemo(
    () => ({
      activeProjects: projects.length,
      avgProgress,
      totalValue: totalPortfolioBudget,
      openSubmittals: pendingSubmittals,
      estimateTotal: estimateSubtotal,
      openRfis,
      outstandingInvoices: outstandingInvoicesTotal,
      crewOnSite,
    }),
    [
      projects.length,
      avgProgress,
      totalPortfolioBudget,
      pendingSubmittals,
      estimateSubtotal,
      openRfis,
      outstandingInvoicesTotal,
      crewOnSite,
    ]
  );

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    onQuickAskAI(aiPrompt.trim());
    setAiPrompt("");
  };

  return (
    <div className="space-y-6">
      {/* =====================================================================
          HERO 3D/4D ORBITAL COMMAND STAGE (Matches Reference HUD Composition)
          ===================================================================== */}
      {viewMode !== "conventional" ? (
        <section className="relative rounded-2xl overflow-hidden border border-[#00D2FF]/50 bg-[#040812] shadow-[0_0_54px_rgba(0,210,255,0.22)] flex flex-col justify-between">
          {/* Glowing Philadelphia Skyline Twilight Backdrop */}
          <ResilientImage
            src={PLATFORM_IMAGES.orbitalHud}
            alt="AbsCon 2.0 Philadelphia Orbital Skyline"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55 pointer-events-none"
            fallbackTitle="AbsCon 2.0 Orbital Command"
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(0,180,255,0.16)_0%,rgba(4,8,18,0.52)_55%,rgba(4,8,18,0.92)_100%)] pointer-events-none" />
          <div className="absolute inset-0 holo-ambient-stage pointer-events-none" aria-hidden="true" />
          <div
            className="absolute inset-0 holo-screen-scanlines opacity-75 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 top-0 holo-sweep-overlay opacity-90 pointer-events-none"
            aria-hidden="true"
          />

          {/* Main 3-Column HUD Composition: Quick Access Left | 3D Sphere Center | Telemetry Right */}
          <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-3 p-3 sm:p-5 items-center">
            {/* LEFT FLOATING RAIL: QUICK ACCESS (Desktop xl side rail, mobile responsive row below) */}
            <aside className="hidden xl:flex xl:col-span-2 flex-col gap-3">
              <div className="hud-webgl-surface hud-chamfer p-3.5 space-y-2.5">
                <p className="lettering-hud-title text-xs font-bold tracking-[0.14em] text-center border-b border-[#00D2FF]/30 pb-2">
                  QUICK ACCESS
                </p>
                <div className="space-y-1.5">
                  {[
                    {
                      label: "New Project",
                      icon: Zap,
                      color: "text-[#F5B041]",
                      action: () => onNavigate("projects"),
                    },
                    {
                      label: "New Estimate",
                      icon: FileSpreadsheet,
                      color: "text-[#00D2FF]",
                      action: () => onNavigate("estimating"),
                    },
                    {
                      label: "Open Project",
                      icon: FolderOpen,
                      color: "text-[#60A5FA]",
                      action: () => onNavigate("projects"),
                    },
                    {
                      label: "Search",
                      icon: Search,
                      color: "text-[#9BF0FF]",
                      action: onOpenModuleLauncher,
                    },
                    {
                      label: "Notifications",
                      icon: Bell,
                      color: "text-[#00D2FF]",
                      badge: alerts.length,
                      action: () => onNavigate("project_management"),
                    },
                    {
                      label: "WiFi Sync",
                      icon: RefreshCw,
                      color: wifiConnected ? "text-emerald-400" : "text-rose-400",
                      action: onOpenWifiModal,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={item.action}
                        className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#050C1B]/80 hover:bg-[#0F2347] border border-transparent hover:border-[#00D2FF]/45 flex items-center justify-between gap-2 text-left transition-all cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${item.color}`} />
                          <span className="text-xs font-semibold text-slate-100 truncate">
                            {item.label}
                          </span>
                        </span>
                        {item.badge !== undefined && (
                          <span className="font-mono-tech text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500 text-white">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* CENTER 4D GYROSCOPIC WHEEL */}
            <div className="xl:col-span-8 flex flex-col">
              {/* Top Interactive 4D Wheel Turn & Active Station Lock Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => sendWheelCmd("step", -1)}
                    aria-label="Turn 4D Wheel Counter-Clockwise"
                    className="min-h-[38px] px-2.5 rounded-xl hud-webgl-surface hover:border-[#00D2FF] text-xs font-bold text-[#00D2FF] flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Turn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate((hoveredModule ?? activeWheelModule).id)}
                    className="min-h-[38px] hud-webgl-surface-gold rounded-xl px-3 py-1.5 flex items-center gap-2 min-w-0 flex-1 text-left hover:brightness-110 transition-all cursor-pointer"
                  >
                    <Compass className="w-4 h-4 text-[#00D2FF] shrink-0" />
                    <div className="min-w-0 flex-1">
                      {!hoveredModule && gyroHint ? (
                        <p className="text-xs text-[#9BF0FF] font-semibold truncate">
                          {gyroHint}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-100 truncate">
                          <span className="font-mono-tech text-[#00D2FF] mr-1.5">
                            {String((hoveredModule ?? activeWheelModule).index).padStart(2, "0")}
                          </span>
                          <span className="lettering-gold font-bold mr-1.5">
                            {(hoveredModule ?? activeWheelModule).title}
                          </span>
                          <span className="text-slate-300 hidden md:inline">
                            — {(hoveredModule ?? activeWheelModule).subtitle}
                          </span>
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-[#00D2FF] whitespace-nowrap shrink-0">
                      Open →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => sendWheelCmd("step", 1)}
                    aria-label="Turn 4D Wheel Clockwise"
                    className="min-h-[38px] px-2.5 rounded-xl hud-webgl-surface hover:border-[#00D2FF] text-xs font-bold text-[#00D2FF] flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    <span className="hidden sm:inline">Turn</span>
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setDockCollapsed((c) => !c)}
                  className="min-h-[38px] px-3 rounded-xl hud-webgl-surface text-[11px] font-bold text-[#E6C57B] flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {dockCollapsed ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Controls</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </>
                  )}
                </button>
              </div>

              {/* WebGL 4D Gyro Wheel Viewport */}
              <div className="relative min-h-[410px] sm:min-h-[480px] lg:min-h-[530px] w-full">
                <OrbitalCommandCanvas
                  modules={PLATFORM_MODULES}
                  viewMode={viewMode}
                  gyroSettings={gyroSettings}
                  metrics={orbitalMetrics}
                  resetCounter={resetCounter}
                  autoSpin={autoSpin}
                  formation={formation}
                  expanded={expanded}
                  wheelCommand={wheelCommand}
                  onSelectModule={(id) => onNavigate(id)}
                  onHoverModuleChange={setHoveredModule}
                  onActiveModuleChange={(mod, idx) => {
                    setActiveWheelModule(mod);
                    setActiveWheelIndex(idx);
                  }}
                  onGyroInteract={(part, label) => {
                    if (label === "__ACTION__") {
                      if (part === "core") {
                        onChangeViewMode(
                          viewMode === "holographic_city"
                            ? "architectural_model"
                            : "holographic_city"
                        );
                      } else {
                        setFormation((prev) =>
                          prev === "sphere" ? "wheel" : prev === "wheel" ? "helix" : "sphere"
                        );
                      }
                      return;
                    }
                    setGyroHint(label);
                  }}
                />
              </div>

              {/* 14-Station Interactive Wheel Scrubber + 4D Gyro Controls */}
              {!dockCollapsed && (
                <div className="mx-auto mt-1 w-full max-w-3xl space-y-2">
                  {/* Direct 14-Option Wheel Station Dial */}
                  <div className="hud-webgl-surface rounded-xl p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {PLATFORM_MODULES.map((mod, idx) => {
                      const isLocked = idx === activeWheelIndex;
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => sendWheelCmd("focus_index", idx)}
                          className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                            isLocked
                              ? "bg-gradient-to-r from-[#00D2FF]/25 to-[#E6C57B]/25 border border-[#E6C57B]/70 text-[#E6C57B]"
                              : "bg-[#040812]/80 border border-transparent text-slate-300 hover:text-white hover:border-[#00D2FF]/35"
                          }`}
                        >
                          <span className="font-mono-tech mr-1 opacity-75">
                            {String(mod.index).padStart(2, "0")}
                          </span>
                          <span>{mod.shortTitle}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Environment / 4D Tilt / Auto-Spin / Zoom / Gyro / Reset Bar */}
                  <div className="hud-webgl-surface-gold rounded-xl p-1.5 sm:px-3 flex flex-wrap items-center justify-center gap-2">
                    <div className="inline-flex p-0.5 rounded-lg bg-[#040812] border border-[#00D2FF]/25">
                      <button
                        type="button"
                        onClick={() => onChangeViewMode("holographic_city")}
                        className={`min-h-[32px] px-2.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                          viewMode === "holographic_city"
                            ? "bg-[#112546] text-[#00D2FF]"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Holographic City</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeViewMode("architectural_model")}
                        className={`min-h-[32px] px-2.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                          viewMode === "architectural_model"
                            ? "bg-[#112546] text-[#E6C57B]"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>Arch Model</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeViewMode("conventional")}
                        className="min-h-[32px] px-2.5 rounded-md text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>2D Grid</span>
                      </button>
                    </div>

                    {/* 4D Formation Mode Switcher */}
                    <div className="inline-flex p-0.5 rounded-lg bg-[#040812] border border-[#E6C57B]/30">
                      {(
                        [
                          { id: "sphere", label: "Sphere" },
                          { id: "wheel", label: "4D Wheel" },
                          { id: "helix", label: "Helix" },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setFormation(mode.id)}
                          className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                            formation === mode.id
                              ? "bg-[#E6C57B]/20 text-[#E6C57B]"
                              : "text-slate-300 hover:text-white"
                          }`}
                        >
                          {mode.id === "sphere" && <Orbit className="w-3 h-3" />}
                          <span>{mode.label}</span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => sendWheelCmd("pulse", 1)}
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#040812] hover:bg-[#0B2240] border border-[#00D2FF]/45 text-xs font-semibold text-[#00D2FF] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Waves className="w-3.5 h-3.5" />
                      <span>Pulse 4D</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpanded((e) => !e)}
                      className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        expanded
                          ? "bg-[#E6C57B]/20 border-[#E6C57B]/70 text-[#E6C57B]"
                          : "bg-[#040812] border-[#00D2FF]/30 text-slate-200 hover:text-white"
                      }`}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>{expanded ? "Collapse" : "Expand 4D"}</span>
                    </button>

                    <div className="inline-flex items-center rounded-lg bg-[#040812] border border-[#00D2FF]/25 p-0.5 gap-0.5">
                      <button
                        type="button"
                        onClick={() => sendWheelCmd("tilt", -0.2)}
                        className="min-h-[30px] px-2 rounded text-[11px] font-semibold text-slate-200 hover:text-[#00D2FF] cursor-pointer whitespace-nowrap"
                      >
                        Flat
                      </button>
                      <button
                        type="button"
                        onClick={() => sendWheelCmd("tilt", 0.2)}
                        className="min-h-[30px] px-2 rounded text-[11px] font-semibold text-slate-200 hover:text-[#E6C57B] cursor-pointer whitespace-nowrap"
                      >
                        4D Tilt
                      </button>
                    </div>

                    <div className="inline-flex items-center rounded-lg bg-[#040812] border border-[#00D2FF]/25 p-0.5">
                      <button
                        type="button"
                        aria-label="Zoom out"
                        onClick={() => sendWheelCmd("zoom", 1.1)}
                        className="min-h-[30px] px-2 rounded text-slate-200 hover:text-[#00D2FF] cursor-pointer"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Zoom in"
                        onClick={() => sendWheelCmd("zoom", -1.1)}
                        className="min-h-[30px] px-2 rounded text-slate-200 hover:text-[#00D2FF] cursor-pointer"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAutoSpin((s) => !s)}
                      className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        autoSpin
                          ? "bg-[#00D2FF]/15 border-[#00D2FF]/60 text-[#00D2FF]"
                          : "bg-[#040812] border-[#00D2FF]/30 text-slate-200 hover:text-white"
                      }`}
                    >
                      {autoSpin ? "Auto-Spin On" : "Manual Wheel"}
                    </button>

                    <button
                      type="button"
                      onClick={onRequestGyroPermission}
                      className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        gyroSettings.enabled && gyroSettings.permissionState === "granted"
                          ? "bg-[#00D2FF]/15 border-[#00D2FF]/60 text-[#00D2FF]"
                          : "bg-[#040812] border-[#00D2FF]/30 text-slate-200 hover:text-white"
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>
                        {gyroSettings.enabled && gyroSettings.permissionState === "granted"
                          ? "4D Gyro Active"
                          : "4D Gyro"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAutoSpin(false);
                        setExpanded(false);
                        setResetCounter((c) => c + 1);
                      }}
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#040812] hover:bg-[#0E1B34] border border-[#E6C57B]/45 text-xs font-semibold text-[#E6C57B] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleReducedMotion}
                      className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        gyroSettings.reducedMotion
                          ? "bg-[#E6C57B]/15 border-[#E6C57B]/60 text-[#E6C57B]"
                          : "bg-[#040812] border-white/15 text-slate-300 hover:text-white"
                      }`}
                    >
                      {gyroSettings.reducedMotion ? "Reduced" : "60 FPS"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT FLOATING RAIL: SYSTEM ONLINE + WIFI + TIME/WEATHER + RECENT ACTIVITY + ACTIVE PROJECTS */}
            <aside className="hidden xl:flex xl:col-span-2 flex-col gap-2.5">
              {/* System Online / WiFi / Clock / Weather Card */}
              <div className="hud-webgl-surface hud-chamfer p-3 space-y-2.5">
                <button
                  type="button"
                  onClick={onOpenWifiModal}
                  className="w-full flex items-center gap-2 text-left hover:brightness-125 cursor-pointer"
                >
                  <Wifi
                    className={`w-4 h-4 shrink-0 ${
                      wifiConnected ? "text-emerald-400" : "text-rose-400"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white leading-tight">
                      {wifiConnected ? "WiFi Connected" : "WiFi Offline"}
                    </p>
                    <p className="text-[10px] text-[#00D2FF] truncate">Tap for LAN Sync & QR</p>
                  </div>
                </button>

                <div className="border-t border-[#00D2FF]/20 pt-2 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#9BF0FF] shrink-0" />
                  <div>
                    <p className="font-mono-tech text-xs font-bold text-white">{clockLabel}</p>
                    <p className="text-[10px] text-slate-400">{dateLabel}</p>
                  </div>
                </div>

                <div className="border-t border-[#00D2FF]/20 pt-2 flex items-center gap-2">
                  <CloudSun className="w-4 h-4 text-[#E6C57B] shrink-0" />
                  <div>
                    <p className="font-mono-tech text-xs font-bold text-white">48°F</p>
                    <p className="text-[10px] text-slate-400">Philadelphia, PA</p>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="hud-webgl-surface hud-chamfer p-3 space-y-2">
                <p className="lettering-hud-title text-[11px] font-bold tracking-[0.12em] border-b border-[#00D2FF]/25 pb-1.5">
                  RECENT ACTIVITY
                </p>
                <div className="space-y-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onNavigate("projects")}
                    className="w-full flex items-start gap-2 text-left hover:text-[#00D2FF] cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white leading-tight">Project Updated</p>
                      <p className="text-[10px] text-slate-400">2m ago</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("estimating")}
                    className="w-full flex items-start gap-2 text-left hover:text-[#00D2FF] cursor-pointer"
                  >
                    <DollarSign className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white leading-tight">Estimate Approved</p>
                      <p className="text-[10px] text-slate-400">5m ago</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("plans")}
                    className="w-full flex items-start gap-2 text-left hover:text-[#00D2FF] cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5 text-[#00D2FF] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white leading-tight">New Plan Added</p>
                      <p className="text-[10px] text-slate-400">12m ago</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Active Projects Hero Counter */}
              <button
                type="button"
                onClick={() => onNavigate("projects")}
                className="hud-webgl-surface-gold hud-chamfer p-3 text-left hover:brightness-110 transition-all cursor-pointer"
              >
                <p className="lettering-hud-title text-[10px] font-bold tracking-[0.12em]">
                  ACTIVE PROJECTS
                </p>
                <div className="flex items-end justify-between mt-1">
                  <span className="lettering-cyan text-3xl font-black tabular-nums leading-none">
                    {projects.length}
                  </span>
                  <div className="flex items-end gap-1 h-7">
                    <span className="w-1.5 h-2.5 bg-[#00D2FF]/65 rounded-t-xs" />
                    <span className="w-1.5 h-4 bg-[#00D2FF]/80 rounded-t-xs" />
                    <span className="w-1.5 h-5 bg-[#00D2FF] rounded-t-xs" />
                    <span className="w-1.5 h-7 bg-[#E6C57B] rounded-t-xs" />
                  </div>
                </div>
                <p className="text-[11px] font-semibold text-emerald-400 mt-1">
                  +2 This Week ▲
                </p>
              </button>
            </aside>
          </div>

          {/* BOTTOM CHAMFERED COMMAND DOCK (Exact Match to Attached Image's Bottom Bar) */}
          <div className="relative z-10 px-3 sm:px-6 pb-3 space-y-2">
            <div className="hud-webgl-surface-gold rounded-2xl px-2 sm:px-4 py-2 flex items-center justify-between gap-1 sm:gap-2">
              {/* Left Wing Dock Items */}
              <div className="flex-1 grid grid-cols-4 gap-1">
                {[
                  { label: "Command", icon: Compass, action: () => setResetCounter((c) => c + 1) },
                  { label: "Projects", icon: Building2, action: () => onNavigate("projects") },
                  {
                    label: "Estimate",
                    icon: FileSpreadsheet,
                    action: () => onNavigate("estimating"),
                  },
                  {
                    label: "Manage",
                    icon: Layers,
                    action: () => onNavigate("project_management"),
                  },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={btn.action}
                      className="min-h-[44px] px-1.5 rounded-xl hover:bg-[#00D2FF]/15 flex flex-col items-center justify-center gap-0.5 text-slate-200 hover:text-[#00D2FF] transition-colors cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-[#00D2FF]" />
                      <span className="text-[10px] sm:text-[11px] font-semibold truncate max-w-full">
                        {btn.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Center Glowing Circular AbsCon Orb Crest */}
              <button
                type="button"
                onClick={handleCenterOrbCrestClick}
                aria-label="AbsCon Center Command Crest"
                className="w-12 h-12 sm:w-14 sm:h-14 -my-3 rounded-full border-2 border-[#E6C57B] bg-[#040812] overflow-hidden shrink-0 shadow-[0_0_24px_rgba(0,210,255,0.6)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              >
                <img
                  src={PLATFORM_IMAGES.brandCrest}
                  alt="AbsCon 2.0 Center Crest"
                  className="w-full h-full object-cover"
                />
              </button>

              {/* Right Wing Dock Items */}
              <div className="flex-1 grid grid-cols-4 gap-1">
                {[
                  {
                    label: "Tools",
                    icon: Wrench,
                    action: () => onNavigate("contractor_tools"),
                  },
                  {
                    label: "WiFi Link",
                    icon: Wifi,
                    action: onOpenWifiModal,
                  },
                  {
                    label: "Gemini AI",
                    icon: Bot,
                    action: () => onNavigate("engineering", "ai"),
                  },
                  {
                    label: "More",
                    icon: LayoutGrid,
                    action: onOpenModuleLauncher,
                  },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={btn.action}
                      className="min-h-[44px] px-1.5 rounded-xl hover:bg-[#E6C57B]/15 flex flex-col items-center justify-center gap-0.5 text-slate-200 hover:text-[#E6C57B] transition-colors cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-[#E6C57B]" />
                      <span className="text-[10px] sm:text-[11px] font-semibold truncate max-w-full">
                        {btn.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Tagline Ribbon matching reference image */}
            <div className="hud-webgl-surface hud-bevel-trapezoid py-1.5 px-6 text-center">
              <p className="lettering-chrome text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase">
                CONSTRUCTION INTELLIGENCE • PROJECT MANAGEMENT • REAL-TIME INSIGHTS
              </p>
            </div>
          </div>
        </section>
      ) : (
        /* CONVENTIONAL ACCESSIBLE 2D COMMAND VIEW */
        <section className="hud-panel-gold rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#00D2FF]/20 pb-4">
            <div>
              <p className="text-xs font-semibold text-[#00D2FF] tracking-wider">
                CONVENTIONAL ACCESSIBILITY LAYOUT · ALL 14 MODULES
              </p>
              <h1 className="lettering-chrome text-2xl font-extrabold mt-0.5">
                AbsCon 2.0 Command Operations Grid
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeViewMode("holographic_city")}
                className="min-h-[40px] px-4 rounded-lg bg-gradient-to-r from-[#00D2FF] to-[#2563EB] text-[#040812] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-4 h-4" />
                <span>Return to 3D/4D Orbital Sphere</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            {PLATFORM_MODULES.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="hud-panel hud-chamfer text-left p-3.5 hover:border-[#E6C57B]/65 transition-all flex flex-col justify-between gap-2 min-h-[96px] cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[11px] font-semibold text-[#E6C57B]">
                    {String(mod.index).padStart(2, "0")}
                  </span>
                  <span
                    className="w-2.5 h-2.5 rounded-sm"
                    style={{ backgroundColor: mod.accentColor }}
                  />
                </div>
                <div>
                  <p className="font-display text-xs sm:text-sm font-bold text-white leading-tight">
                    {mod.shortTitle}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{mod.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* COMPREHENSIVE EXECUTIVE TELEMETRY KPI STRIP */}
      <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <button
          type="button"
          onClick={() => onNavigate("projects")}
          className="hud-panel rounded-xl p-3.5 text-left hover:border-[#00D2FF]/60 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-slate-400">Active Projects</p>
          <p className="font-mono-tech text-lg font-bold text-white mt-0.5 tabular-nums">
            {projects.length} Sites
          </p>
          <p className="text-[11px] text-[#00D2FF] mt-0.5">{avgProgress}% avg complete</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("analytics")}
          className="hud-panel rounded-xl p-3.5 text-left hover:border-[#00D2FF]/60 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-slate-400">Total Est. Value</p>
          <p className="font-mono-tech text-lg font-bold text-[#E6C57B] mt-0.5 tabular-nums">
            {formatCompactUSD(totalPortfolioBudget)}
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5">Portfolio cap</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("financial")}
          className="hud-panel rounded-xl p-3.5 text-left hover:border-[#00D2FF]/60 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-slate-400">Current Budgets</p>
          <p className="font-mono-tech text-lg font-bold text-[#00D2FF] mt-0.5 tabular-nums">
            {formatCompactUSD(totalCommitted)}
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5">
            {Math.round((totalCommitted / Math.max(totalPortfolioBudget, 1)) * 100)}% committed
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("estimating")}
          className="hud-panel rounded-xl p-3.5 text-left hover:border-[#00D2FF]/60 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-slate-400">Pending Estimates</p>
          <p className="font-mono-tech text-lg font-bold text-white mt-0.5 tabular-nums">
            {formatCompactUSD(pendingEstimatesTotal || estimateSubtotal)}
          </p>
          <p className="text-[11px] text-[#E6C57B] mt-0.5">
            {proposals.filter((p) => p.status !== "Executed").length} open bids/COs
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("financial")}
          className="hud-panel rounded-xl p-3.5 text-left hover:border-[#00D2FF]/60 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-slate-400">Outstanding Invoices</p>
          <p className="font-mono-tech text-lg font-bold text-[#F5B041] mt-0.5 tabular-nums">
            {formatCompactUSD(outstandingInvoicesTotal)}
          </p>
          <p className="text-[11px] text-rose-300 mt-0.5">
            {invoices.filter((i) => i.status !== "Paid").length} AIA draws open
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("project_management")}
          className="hud-panel rounded-xl p-3.5 text-left hover:border-[#00D2FF]/60 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-slate-400">Deadlines & RFIs</p>
          <p className="font-mono-tech text-lg font-bold text-white mt-0.5 tabular-nums">
            {openRfis} Open RFIs
          </p>
          <p className="text-[11px] text-[#00D2FF] mt-0.5">{pendingSubmittals} submittals</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("workforce")}
          className="hud-panel rounded-xl p-3.5 text-left hover:border-[#00D2FF]/60 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-slate-400">Workforce Activity</p>
          <p className="font-mono-tech text-lg font-bold text-[#00D2FF] mt-0.5 tabular-nums">
            {crewOnSite}/{workforce.length} Active
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5">
            {workforce.reduce((s, w) => s + w.hoursThisWeek, 0)} hrs logged
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("analytics")}
          className="hud-panel rounded-xl p-3.5 text-left hover:border-[#00D2FF]/60 transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-slate-400">Performance Index</p>
          <p className="font-mono-tech text-lg font-bold text-emerald-400 mt-0.5 tabular-nums">
            1.04 CPI
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5">0.98 SPI · Nominal</p>
        </button>
      </section>

      {/* QUICK-ACTION CONTROLS + FREE GEMINI AI INTELLIGENCE CONSOLE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 hud-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="lettering-chrome text-base sm:text-lg font-bold">
              Quick Actions & 14-Module Matrix
            </h2>
            <button
              type="button"
              onClick={onOpenWifiModal}
              className="text-xs font-semibold text-[#00D2FF] hover:text-[#E6C57B] flex items-center gap-1.5 cursor-pointer"
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>WiFi Field Sync</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: "Projects", id: "projects" as const, icon: Building2, gold: true },
              { label: "Estimating", id: "estimating" as const, icon: FileSpreadsheet, gold: false },
              { label: "Project Mgmt", id: "project_management" as const, icon: Layers, gold: true },
              { label: "Plans & CAD", id: "plans" as const, icon: FileCheck2, gold: false },
              { label: "Engineering", id: "engineering" as const, icon: Activity, gold: false },
              { label: "Workforce", id: "workforce" as const, icon: Users, gold: true },
              { label: "Financials", id: "financial" as const, icon: DollarSign, gold: true },
              { label: "Analytics", id: "analytics" as const, icon: BarChart3, gold: false },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="min-h-[46px] px-3 py-2 rounded-xl bg-[#050B18] hover:bg-[#0D1C38] border border-[#00D2FF]/25 hover:border-[#00D2FF]/60 flex items-center gap-2.5 text-left transition-all cursor-pointer"
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.gold ? "text-[#E6C57B]" : "text-[#00D2FF]"
                    }`}
                  />
                  <span className="text-xs font-semibold text-white truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#00D2FF]/15 flex flex-wrap gap-2">
            {PLATFORM_MODULES.slice(6).map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="min-h-[34px] px-3 rounded-lg bg-[#081226] hover:bg-[#112344] border border-[#E6C57B]/30 text-xs font-medium text-slate-200 hover:text-[#E6C57B] transition-colors cursor-pointer"
              >
                {mod.shortTitle}
              </button>
            ))}
          </div>
        </div>

        {/* Free Gemini AI Quick Command Console */}
        <div className="lg:col-span-5 hud-panel-gold rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#E6C57B] tracking-wide">
                {geminiConnected === false
                  ? "Gemini AI · Configure Secret"
                  : "Gemini Flash AI · Free Tier Attached"}
              </p>
              <h2 className="lettering-gold text-lg font-extrabold mt-0.5">
                AI Engineering & Cost Assistant
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("engineering", "ai")}
              className="min-h-[38px] px-3 rounded-lg bg-[#081224] hover:bg-[#10203E] border border-[#00D2FF]/45 text-xs font-semibold text-[#00D2FF] flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Bot className="w-3.5 h-3.5 text-[#E6C57B]" />
              <span>AI Console</span>
            </button>
          </div>

          <form onSubmit={handlePromptSubmit} className="space-y-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ask Gemini Free AI about HVAC, steel, or CSI bids..."
                className="flex-1 min-h-[44px] px-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/35 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#E6C57B]"
              />
              <button
                type="submit"
                aria-label="Send prompt to Gemini AI assistant"
                className="min-h-[44px] min-w-[44px] px-3.5 rounded-lg bg-gradient-to-r from-[#E6C57B] to-[#F5B041] hover:brightness-110 text-[#040812] font-bold flex items-center justify-center cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                "Audit Harper Square chiller scope",
                "Draft RFI-042 bolt clearance",
                "Verify 2026 steel escalation %",
              ].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onQuickAskAI(s)}
                  className="min-h-[32px] px-2.5 rounded-md bg-[#050B18] hover:bg-[#0D1E3A] border border-[#00D2FF]/25 text-[11px] text-slate-200 hover:text-[#00D2FF] cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </form>
        </div>
      </div>

      {/* ACTIVE PROJECTS PROGRESS & NOTIFICATIONS / DEADLINES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="lettering-chrome text-base sm:text-lg font-bold">
              Active Commercial Projects & Completion
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("projects")}
              className="text-xs font-semibold text-[#00D2FF] hover:text-[#E6C57B] cursor-pointer"
            >
              Open Projects Workspace
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => onNavigate("projects")}
                className="hud-panel text-left rounded-xl overflow-hidden hover:border-[#00D2FF]/60 transition-all flex flex-col cursor-pointer"
              >
                <div className="relative h-28 w-full">
                  <ResilientImage
                    src={project.image}
                    alt={project.name}
                    className="w-full h-full object-cover"
                    fallbackTitle={project.name}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060C18] via-[#060C18]/30 to-transparent" />
                  <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-xs font-semibold text-[#00D2FF]">
                      {project.code}
                    </span>
                    <StatusIndicator status={project.status} />
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <h3 className="text-sm font-semibold text-white leading-snug">{project.name}</h3>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">{project.discipline}</span>
                    <span className="font-mono-tech text-white tabular-nums">
                      {project.progress}% ·{" "}
                      <span className="text-[#E6C57B]">{formatCompactUSD(project.budget)}</span>
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-sm bg-[#040812] overflow-hidden">
                    <div
                      className={`h-full ${
                        project.status === "Critical"
                          ? "bg-rose-500"
                          : project.status === "At Risk"
                          ? "bg-[#F5B041]"
                          : "bg-[#00D2FF]"
                      }`}
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4">
          <div className="hud-panel rounded-xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#00D2FF]" />
                <h2 className="lettering-chrome text-base font-bold">
                  Upcoming Deadlines & Notifications
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("project_management")}
                className="text-xs font-semibold text-[#00D2FF] hover:text-[#E6C57B] cursor-pointer"
              >
                Manage
              </button>
            </div>

            <div className="divide-y divide-[#00D2FF]/15">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-slate-100 leading-snug">
                      {alert.title}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {alert.projectCode} · {alert.category} · {alert.owner}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <StatusIndicator status={alert.severity} />
                    <p className="font-mono-tech text-[11px] text-slate-300">{alert.dueLabel}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hud-panel rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="lettering-gold text-base font-bold">
                Outstanding Invoices & Cash Flow
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("financial")}
                className="text-xs font-semibold text-[#E6C57B] hover:underline cursor-pointer"
              >
                Financials
              </button>
            </div>
            <div className="divide-y divide-[#00D2FF]/15">
              {invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{inv.invoiceNumber}</p>
                    <p className="text-slate-400 truncate">{inv.billingPeriod}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-tech font-bold text-white tabular-nums">
                      {formatUSD(inv.amount)}
                    </p>
                    <p
                      className={`text-[11px] font-semibold ${
                        inv.status === "Paid"
                          ? "text-[#00D2FF]"
                          : inv.status === "Overdue"
                          ? "text-rose-400"
                          : "text-[#E6C57B]"
                      }`}
                    >
                      {inv.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
