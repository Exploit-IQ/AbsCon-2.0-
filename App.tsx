import { apiUrl } from "@/src/lib/api";
import React, { useEffect, useState } from "react";
import {
  BarChart3,
  Bot,
  Building2,
  ClipboardList,
  Compass,
  Cpu,
  DollarSign,
  Eye,
  FileCheck2,
  FileSignature,
  FileSpreadsheet,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MapPin,
  Package,
  Settings,
  ShieldCheck,
  Users,
  Wifi,
  Wrench,
  X,
} from "lucide-react";
import { CommandDashboard } from "./components/CommandDashboard";
import { EngineeringCalculatorsScreen } from "./components/EngineeringCalculatorsScreen";
import { AbsConLogo } from "./components/EngineeringPrimitives";
import { EstimatingProposalsScreen } from "./components/EstimatingProposalsScreen";
import {
  AnalyticsReportingModule,
  ClientPortalModule,
  ContractorToolsModule,
  DocumentsContractsModule,
  FinancialManagementModule,
  ProjectManagementModule,
  SettingsModule,
  WorkforceSchedulingModule,
} from "./components/OperationsModules";
import { ProcurementQuotesScreen } from "./components/ProcurementQuotesScreen";
import { ProjectsSubmittalsScreen } from "./components/ProjectsSubmittalsScreen";
import {
  SuperAdminAuthModal,
  SuperAdminControlsModal,
} from "./components/SuperAdminModal";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { WifiConnectModal } from "./components/WifiConnectModal";
import {
  INITIAL_ALERTS,
  INITIAL_CONTRACTS,
  INITIAL_ESTIMATE_ITEMS,
  INITIAL_INVOICES,
  INITIAL_MATERIALS,
  INITIAL_PROJECTS,
  INITIAL_PROPOSALS,
  INITIAL_QUOTES,
  INITIAL_RFIS,
  INITIAL_SUBMITTALS,
  INITIAL_WORKFORCE,
  PLATFORM_IMAGES,
  PLATFORM_MODULES,
} from "./data/engineeringData";
import type {
  ContractDocument,
  DashboardViewMode,
  EstimateItem,
  GyroSettings,
  InvoiceRecord,
  MaterialEquipment,
  ModuleMetadata,
  Project,
  ProposalChangeOrder,
  RfiMilestone,
  ScreenId,
  SubmittalDrawing,
  UserProfile,
  VendorQuote,
  WorkforceMember,
} from "./types";

const MODULE_ICONS: Record<
  ModuleMetadata["iconKey"],
  React.ComponentType<{ className?: string }>
> = {
  command: LayoutDashboard,
  projects: Building2,
  estimating: FileSpreadsheet,
  manage: ClipboardList,
  plans: FileCheck2,
  engineering: Cpu,
  tools: Wrench,
  materials: Package,
  workforce: Users,
  financial: DollarSign,
  analytics: BarChart3,
  documents: FileSignature,
  portal: Eye,
  settings: Settings,
};

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeScreen, setActiveScreen] = useState<ScreenId>("welcome");
  const [subTabHint, setSubTabHint] = useState<string | undefined>(undefined);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);
  const [moduleDrawerOpen, setModuleDrawerOpen] = useState(false);

  // 3D/4D Command Center & Gyroscope State
  const [viewMode, setViewMode] = useState<DashboardViewMode>("holographic_city");
  const [gyroSettings, setGyroSettings] = useState<GyroSettings>(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const hasOrientation = typeof window !== "undefined" && "DeviceOrientationEvent" in window;
    return {
      enabled: true,
      permissionState: hasOrientation ? "prompt" : "unsupported",
      sensitivity: 1.0,
      invertAxes: false,
      reducedMotion: Boolean(prefersReduced),
    };
  });

  // Super Admin elevation modals
  const [superAdminAuthOpen, setSuperAdminAuthOpen] = useState(false);
  const [superAdminControlsOpen, setSuperAdminControlsOpen] = useState(false);

  // Connected Platform Datasets across all 14 modules
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [submittals, setSubmittals] = useState<SubmittalDrawing[]>(INITIAL_SUBMITTALS);
  const [estimateItems, setEstimateItems] = useState<EstimateItem[]>(INITIAL_ESTIMATE_ITEMS);
  const [proposals, setProposals] = useState<ProposalChangeOrder[]>(INITIAL_PROPOSALS);
  const [materials, setMaterials] = useState<MaterialEquipment[]>(INITIAL_MATERIALS);
  const [quotes, setQuotes] = useState<VendorQuote[]>(INITIAL_QUOTES);
  const [alerts] = useState(INITIAL_ALERTS);
  const [workforce, setWorkforce] = useState<WorkforceMember[]>(INITIAL_WORKFORCE);
  const [rfis, setRfis] = useState<RfiMilestone[]>(INITIAL_RFIS);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(INITIAL_INVOICES);
  const [contracts, setContracts] = useState<ContractDocument[]>(INITIAL_CONTRACTS);

  // WiFi LAN Sync & Free Gemini AI Status
  const [wifiModalOpen, setWifiModalOpen] = useState(false);
  const [wifiConnected, setWifiConnected] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [syncRoom, setSyncRoom] = useState("abscon-wifi-hub");
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastSyncRevision, setLastSyncRevision] = useState(0);
  const [lastSyncedBy, setLastSyncedBy] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [geminiConnected, setGeminiConnected] = useState<boolean | null>(null);

  const isSuperAdmin = Boolean(user?.isSuperAdmin);

  const applySyncedPayload = (payload: Record<string, unknown>) => {
    if (Array.isArray(payload.projects)) setProjects(payload.projects as Project[]);
    if (Array.isArray(payload.submittals)) setSubmittals(payload.submittals as SubmittalDrawing[]);
    if (Array.isArray(payload.estimateItems)) setEstimateItems(payload.estimateItems as EstimateItem[]);
    if (Array.isArray(payload.proposals)) setProposals(payload.proposals as ProposalChangeOrder[]);
    if (Array.isArray(payload.rfis)) setRfis(payload.rfis as RfiMilestone[]);
    if (Array.isArray(payload.invoices)) setInvoices(payload.invoices as InvoiceRecord[]);
    if (Array.isArray(payload.workforce)) setWorkforce(payload.workforce as WorkforceMember[]);
  };

  const pushToWifi = async () => {
    setIsSyncing(true);
    try {
      const payload = {
        projects,
        submittals,
        estimateItems,
        proposals,
        rfis,
        invoices,
        workforce,
      };
      const res = await fetch(apiUrl("api/sync/state"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room: syncRoom,
          updatedBy: user?.name || "Operator",
          payload,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setLastSyncRevision(data.revision ?? 1);
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        setLastSyncedBy(data.updatedBy || user?.name || "Operator");
        if (typeof BroadcastChannel !== "undefined") {
          const ch = new BroadcastChannel("abscon-wifi-sync");
          ch.postMessage({ room: syncRoom, revision: data.revision, payload });
          ch.close();
        }
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const pullFromWifi = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch(apiUrl(`api/sync/state?room=${encodeURIComponent(syncRoom)}`));
      if (res.ok) {
        const data = await res.json();
        if (data.payload && typeof data.payload === "object") {
          applySyncedPayload(data.payload);
          setLastSyncRevision(data.revision ?? 0);
          setLastSyncedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
          setLastSyncedBy(data.updatedBy || "WiFi Peer");
        }
      }
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModuleDrawerOpen(false);
    };
    const onOnline = () => setWifiConnected(true);
    const onOffline = () => setWifiConnected(false);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    fetch(apiUrl("api/ai/status"))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setGeminiConnected(Boolean(d.connected));
      })
      .catch(() => setGeminiConnected(null));

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel("abscon-wifi-sync");
      bc.onmessage = (ev) => {
        if (ev.data?.room === syncRoom && ev.data?.payload) {
          applySyncedPayload(ev.data.payload);
          setLastSyncRevision(ev.data.revision ?? 1);
          setLastSyncedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        }
      };
    }

    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      bc?.close();
    };
  }, [syncRoom]);

  useEffect(() => {
    if (!autoSyncEnabled) return;
    const id = window.setInterval(() => {
      pullFromWifi();
    }, 10000);
    return () => clearInterval(id);
  }, [autoSyncEnabled, syncRoom]);

  const handleRequestGyroPermission = async () => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      setGyroSettings((g) => ({ ...g, permissionState: "unsupported", enabled: false }));
      return;
    }

    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };

    if (typeof DevOrient.requestPermission === "function") {
      try {
        const res = await DevOrient.requestPermission();
        setGyroSettings((g) => ({
          ...g,
          enabled: res === "granted",
          permissionState: res,
        }));
      } catch {
        setGyroSettings((g) => ({ ...g, permissionState: "denied", enabled: false }));
      }
    } else {
      setGyroSettings((g) => ({
        ...g,
        enabled: true,
        permissionState: "granted",
      }));
    }
  };

  const handleAuthenticate = (profile: UserProfile) => {
    setUser(profile);
    setActiveScreen("dashboard");
  };

  const handleGrantSuperAdmin = () => {
    setUser((prev) =>
      prev
        ? {
            ...prev,
            role: "Super Admin · Unrestricted",
            isSuperAdmin: true,
          }
        : {
            name: "Ryan Hain",
            email: "ryan.hain@abscon-eng.com",
            role: "Super Admin · Unrestricted",
            organization: "AbsCon Contracting & Engineering",
            initials: "SA",
            isSuperAdmin: true,
          }
    );
    if (activeScreen === "welcome") {
      setActiveScreen("dashboard");
    }
  };

  const handleRevokeSuperAdmin = () => {
    setUser((prev) =>
      prev
        ? {
            ...prev,
            role: "Pro License · Philadelphia, PA",
            isSuperAdmin: false,
          }
        : null
    );
  };

  const handleNavigate = (screen: ScreenId, subTab?: string) => {
    setSubTabHint(subTab);
    setActiveScreen(screen);
    setModuleDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: gyroSettings.reducedMotion ? "auto" : "smooth" });
  };

  const handleQuickAskAI = (prompt: string) => {
    setPendingAiPrompt(prompt);
    setSubTabHint("ai");
    setActiveScreen("engineering");
  };

  const handleSignOut = () => {
    setUser(null);
    setActiveScreen("welcome");
  };

  const currentModule =
    PLATFORM_MODULES.find((m) => m.id === activeScreen) ?? PLATFORM_MODULES[0];

  return (
    <>
      {!user || activeScreen === "welcome" ? (
        <WelcomeScreen
          onAuthenticate={handleAuthenticate}
          onSecretTrigger={() => setSuperAdminAuthOpen(true)}
        />
      ) : (
        <div
          className={`relative min-h-screen bg-[#040812] text-[#E6F1FF] flex flex-col lg:flex-row blueprint-grid ${
            gyroSettings.reducedMotion ? "reduce-motion-mode" : ""
          }`}
        >
          {/* Ambient Holographic Dashboard Background & Screen Scanline Layers */}
          <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
            <div className="absolute inset-0 holo-ambient-stage" />
            <div className="absolute inset-0 holo-screen-scanlines opacity-45" />
            <div className="absolute inset-x-0 top-0 holo-sweep-overlay opacity-70" />
          </div>

          {/* Desktop Sidebar (14 Modules) */}
          <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#060C1A]/95 border-r border-[#00D2FF]/25 z-30 justify-between p-4">
            <div className="space-y-5 min-h-0 flex flex-col flex-1">
              <div className="px-1 shrink-0">
                <AbsConLogo onSecretTrigger={() => setSuperAdminAuthOpen(true)} />
              </div>

              <nav
                className="space-y-1 overflow-y-auto pr-1 flex-1"
                aria-label="Primary 14-Module Navigation"
              >
                {PLATFORM_MODULES.map((mod) => {
                  const Icon = MODULE_ICONS[mod.iconKey];
                  const isActive = activeScreen === mod.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => handleNavigate(mod.id)}
                      className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? "bg-gradient-to-r from-[#0C1E3E] to-[#081329] text-white border border-[#00D2FF]/55 shadow-[0_0_16px_rgba(0,210,255,0.2)]"
                          : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-[#E6C57B]" : "text-[#00D2FF]/75"
                        }`}
                      />
                      <span className="truncate">{mod.title}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* User Profile & Super Admin Controls */}
            <div className="pt-3 border-t border-[#00D2FF]/20 space-y-2.5 shrink-0">
              <div className="flex items-center gap-2.5 px-1">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold text-xs shrink-0 border ${
                    isSuperAdmin
                      ? "bg-[#F5B041]/20 border-[#F5B041] text-[#F5B041]"
                      : "bg-[#0C1B36] border-[#E6C57B]/50 text-[#E6C57B]"
                  }`}
                >
                  {user.initials}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                  <p
                    className={`text-[11px] truncate ${
                      isSuperAdmin ? "text-[#F5B041] font-semibold" : "text-[#00D2FF]"
                    }`}
                  >
                    {user.role}
                  </p>
                </div>
              </div>

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => setSuperAdminControlsOpen(true)}
                  className="w-full min-h-[36px] px-3 rounded-lg bg-[#F5B041]/15 hover:bg-[#F5B041]/25 border border-[#F5B041]/55 text-xs font-bold text-[#F5B041] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Unrestricted Controls</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="w-full min-h-[36px] px-3 rounded-lg bg-[#0A1428] hover:bg-[#11203E] border border-[#00D2FF]/25 text-xs font-medium text-slate-200 hover:text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>

          {/* Main Content Shell */}
          <div className="relative z-10 flex-1 lg:pl-64 flex flex-col min-h-screen">
            {/* Top Bar */}
            <header className="sticky top-0 z-20 h-[52px] lg:h-16 bg-[#040812]/95 border-b border-[#00D2FF]/25 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="lg:hidden">
                  <AbsConLogo
                    compact
                    onSecretTrigger={() => setSuperAdminAuthOpen(true)}
                  />
                </div>
                <div className="flex items-center gap-2 text-sm min-w-0">
                  <span className="hidden lg:inline-flex items-center gap-1 text-[#00D2FF] text-xs font-medium">
                    <MapPin className="w-3.5 h-3.5" />
                    Philadelphia, PA
                  </span>
                  <span className="hidden lg:inline text-slate-600">/</span>
                  <span className="lettering-chrome font-extrabold text-sm sm:text-base truncate">
                    {currentModule.title}
                  </span>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => setSuperAdminControlsOpen(true)}
                      className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#F5B041] hover:underline ml-2 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Super Admin</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeScreen !== "dashboard" && (
                  <button
                    type="button"
                    onClick={() => handleNavigate("dashboard")}
                    className="min-h-[38px] px-3 rounded-lg bg-[#08152B] hover:bg-[#102447] border border-[#00D2FF]/45 text-xs font-semibold text-[#00D2FF] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">3D Command Sphere</span>
                    <span className="sm:hidden">3D Hub</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setWifiModalOpen(true)}
                  className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    wifiConnected
                      ? "bg-[#07182E] hover:bg-[#0D274A] border-[#00D2FF]/50 text-[#00D2FF]"
                      : "bg-rose-950/40 border-rose-500/50 text-rose-300"
                  }`}
                >
                  <Wifi className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">WiFi Sync</span>
                </button>

                <button
                  type="button"
                  onClick={() => setModuleDrawerOpen(true)}
                  className="min-h-[38px] px-3 rounded-lg bg-[#091224] hover:bg-[#10203E] border border-[#E6C57B]/40 text-xs font-semibold text-[#E6C57B] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">All 14 Modules</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNavigate("engineering", "ai")}
                  className="min-h-[38px] px-3.5 rounded-lg bg-gradient-to-r from-[#E6C57B] to-[#F5B041] hover:brightness-110 text-[#040812] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Gemini AI</span>
                </button>

                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => setSuperAdminControlsOpen(true)}
                    aria-label="Open Super Admin controls"
                    className="lg:hidden min-w-[38px] min-h-[38px] rounded-lg bg-[#F5B041]/15 border border-[#F5B041]/50 flex items-center justify-center text-[#F5B041]"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="lg:hidden min-w-[38px] min-h-[38px] rounded-lg bg-[#091224] border border-[#00D2FF]/30 flex items-center justify-center text-slate-200"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Active Workspace Content across all 14 Modules */}
            <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 lg:pb-10">
              {activeScreen === "dashboard" && (
                <CommandDashboard
                  projects={projects}
                  submittals={submittals}
                  estimateItems={estimateItems}
                  proposals={proposals}
                  alerts={alerts}
                  rfis={rfis}
                  invoices={invoices}
                  workforce={workforce}
                  viewMode={viewMode}
                  gyroSettings={gyroSettings}
                  wifiConnected={wifiConnected}
                  geminiConnected={geminiConnected}
                  onChangeViewMode={setViewMode}
                  onRequestGyroPermission={handleRequestGyroPermission}
                  onToggleReducedMotion={() =>
                    setGyroSettings((g) => ({ ...g, reducedMotion: !g.reducedMotion }))
                  }
                  onOpenWifiModal={() => setWifiModalOpen(true)}
                  onOpenModuleLauncher={() => setModuleDrawerOpen(true)}
                  onLogoSecretTrigger={() => setSuperAdminAuthOpen(true)}
                  onNavigate={(scr, sub) => handleNavigate(scr, sub)}
                  onQuickAskAI={handleQuickAskAI}
                />
              )}

              {(activeScreen === "projects" || activeScreen === "plans") && (
                <ProjectsSubmittalsScreen
                  key={`proj-${activeScreen}-${subTabHint || "default"}`}
                  projects={projects}
                  submittals={submittals}
                  initialSubTab={activeScreen === "plans" ? "submittals" : subTabHint}
                  isSuperAdmin={isSuperAdmin}
                  onAddProject={(proj) => setProjects((prev) => [proj, ...prev])}
                  onUpdateProjectProgress={(id, progress) =>
                    setProjects((prev) =>
                      prev.map((p) => (p.id === id ? { ...p, progress } : p))
                    )
                  }
                  onUpdateProjectStatus={(id, status) =>
                    setProjects((prev) =>
                      prev.map((p) => (p.id === id ? { ...p, status } : p))
                    )
                  }
                  onDeleteProject={(id) =>
                    setProjects((prev) => prev.filter((p) => p.id !== id))
                  }
                  onUpdateSubmittalStatus={(id, status) =>
                    setSubmittals((prev) =>
                      prev.map((s) => (s.id === id ? { ...s, status } : s))
                    )
                  }
                  onDeleteSubmittal={(id) =>
                    setSubmittals((prev) => prev.filter((s) => s.id !== id))
                  }
                  onAddSubmittal={(sub) => setSubmittals((prev) => [sub, ...prev])}
                />
              )}

              {activeScreen === "estimating" && (
                <EstimatingProposalsScreen
                  key={`est-${subTabHint || "default"}`}
                  projects={projects}
                  estimateItems={estimateItems}
                  proposals={proposals}
                  initialSubTab={subTabHint}
                  isSuperAdmin={isSuperAdmin}
                  onAddEstimateItem={(item) => setEstimateItems((prev) => [...prev, item])}
                  onUpdateEstimateItem={(id, patch) =>
                    setEstimateItems((prev) =>
                      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
                    )
                  }
                  onDeleteEstimateItem={(id) =>
                    setEstimateItems((prev) => prev.filter((item) => item.id !== id))
                  }
                  onAddProposal={(prop) => setProposals((prev) => [prop, ...prev])}
                  onUpdateProposalStatus={(id, status) =>
                    setProposals((prev) =>
                      prev.map((p) => (p.id === id ? { ...p, status } : p))
                    )
                  }
                  onDeleteProposal={(id) =>
                    setProposals((prev) => prev.filter((p) => p.id !== id))
                  }
                />
              )}

              {activeScreen === "project_management" && (
                <ProjectManagementModule
                  projects={projects}
                  rfis={rfis}
                  onAddRfi={(rfi) => setRfis((prev) => [rfi, ...prev])}
                  onUpdateRfiStatus={(id, status) =>
                    setRfis((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
                  }
                  onUpdateProjectProgress={(id, progress) =>
                    setProjects((prev) =>
                      prev.map((p) => (p.id === id ? { ...p, progress } : p))
                    )
                  }
                />
              )}

              {activeScreen === "engineering" && (
                <EngineeringCalculatorsScreen
                  key={`eng-${subTabHint || "default"}`}
                  initialSubTab={subTabHint}
                  projects={projects}
                  estimateItems={estimateItems}
                  pendingPrompt={pendingAiPrompt}
                  onClearPendingPrompt={() => setPendingAiPrompt(null)}
                  onPushToEstimate={(item) => setEstimateItems((prev) => [...prev, item])}
                />
              )}

              {activeScreen === "contractor_tools" && <ContractorToolsModule />}

              {activeScreen === "materials" && (
                <ProcurementQuotesScreen
                  key={`proc-${subTabHint || "default"}`}
                  materials={materials}
                  quotes={quotes}
                  initialSubTab={subTabHint}
                  isSuperAdmin={isSuperAdmin}
                  onAddMaterial={(mat) => setMaterials((prev) => [mat, ...prev])}
                  onDeleteMaterial={(id) =>
                    setMaterials((prev) => prev.filter((m) => m.id !== id))
                  }
                  onAwardQuote={(quoteId) => {
                    const target = quotes.find((q) => q.id === quoteId);
                    if (!target) return;
                    setQuotes((prev) =>
                      prev.map((q) =>
                        q.rfqNumber === target.rfqNumber
                          ? { ...q, awarded: q.id === quoteId }
                          : q
                      )
                    );
                  }}
                />
              )}

              {activeScreen === "workforce" && (
                <WorkforceSchedulingModule
                  workforce={workforce}
                  projects={projects}
                  onAddWorker={(w) => setWorkforce((prev) => [w, ...prev])}
                  onToggleWorkerStatus={(id) =>
                    setWorkforce((prev) =>
                      prev.map((w) =>
                        w.id === id
                          ? {
                              ...w,
                              status:
                                w.status === "On Site"
                                  ? "En Route"
                                  : w.status === "En Route"
                                  ? "Off Shift"
                                  : "On Site",
                            }
                          : w
                      )
                    )
                  }
                />
              )}

              {activeScreen === "financial" && (
                <FinancialManagementModule
                  projects={projects}
                  invoices={invoices}
                  proposals={proposals}
                  onMarkInvoicePaid={(id) =>
                    setInvoices((prev) =>
                      prev.map((inv) => (inv.id === id ? { ...inv, status: "Paid" } : inv))
                    )
                  }
                  onAddInvoice={(inv) => setInvoices((prev) => [inv, ...prev])}
                  onUpdateProposalStatus={(id, status) =>
                    setProposals((prev) =>
                      prev.map((p) => (p.id === id ? { ...p, status } : p))
                    )
                  }
                />
              )}

              {activeScreen === "analytics" && (
                <AnalyticsReportingModule projects={projects} estimateItems={estimateItems} />
              )}

              {activeScreen === "documents" && (
                <DocumentsContractsModule
                  documents={contracts}
                  onAddDocument={(doc) => setContracts((prev) => [doc, ...prev])}
                  onToggleStatus={(id) =>
                    setContracts((prev) =>
                      prev.map((d) =>
                        d.id === id
                          ? {
                              ...d,
                              status:
                                d.status === "Executed" ? "Pending Signature" : "Executed",
                            }
                          : d
                      )
                    )
                  }
                />
              )}

              {activeScreen === "client_portal" && (
                <ClientPortalModule
                  projects={projects}
                  proposals={proposals}
                  submittals={submittals}
                  onApproveProposal={(id) =>
                    setProposals((prev) =>
                      prev.map((p) => (p.id === id ? { ...p, status: "Executed" } : p))
                    )
                  }
                  onApproveSubmittal={(id) =>
                    setSubmittals((prev) =>
                      prev.map((s) => (s.id === id ? { ...s, status: "Approved" } : s))
                    )
                  }
                />
              )}

              {activeScreen === "settings" && (
                <SettingsModule
                  user={user}
                  viewMode={viewMode}
                  gyroSettings={gyroSettings}
                  onChangeViewMode={setViewMode}
                  onUpdateGyroSettings={(patch) =>
                    setGyroSettings((g) => ({ ...g, ...patch }))
                  }
                  onRequestGyroPermission={handleRequestGyroPermission}
                  onOpenSuperAdminModal={() => setSuperAdminControlsOpen(true)}
                  onOpenWifiModal={() => setWifiModalOpen(true)}
                />
              )}
            </main>
          </div>

          {/* Mobile Bottom Command Bar (matches attached HUD dock style) */}
          <nav
            aria-label="Mobile Navigation"
            className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#060C1A]/95 border-t border-[#00D2FF]/35 pb-safe"
          >
            <div className="grid grid-cols-5 h-[60px] items-center">
              <button
                type="button"
                onClick={() => handleNavigate("dashboard")}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                <LayoutDashboard
                  className={`w-[18px] h-[18px] ${
                    activeScreen === "dashboard" ? "text-[#E6C57B]" : "text-[#00D2FF]"
                  }`}
                />
                <span className="text-[10px] font-medium text-slate-200">Command</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate("projects")}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                <Building2
                  className={`w-[18px] h-[18px] ${
                    activeScreen === "projects" ? "text-[#E6C57B]" : "text-[#00D2FF]"
                  }`}
                />
                <span className="text-[10px] font-medium text-slate-200">Projects</span>
              </button>

              {/* Center Emblem Button opens All 14 Modules Launcher */}
              <button
                type="button"
                onClick={() => setModuleDrawerOpen(true)}
                aria-label="Open all 14 AbsCon modules"
                className="flex items-center justify-center -mt-3 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full border-2 border-[#E6C57B] bg-[#040812] overflow-hidden shadow-[0_0_20px_rgba(0,210,255,0.45)]">
                  <img
                    src={PLATFORM_IMAGES.brandCrest}
                    alt="AbsCon 14 Modules"
                    className="w-full h-full object-cover"
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate("estimating")}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                <FileSpreadsheet
                  className={`w-[18px] h-[18px] ${
                    activeScreen === "estimating" ? "text-[#E6C57B]" : "text-[#00D2FF]"
                  }`}
                />
                <span className="text-[10px] font-medium text-slate-200">Estimate</span>
              </button>

              <button
                type="button"
                onClick={() => setModuleDrawerOpen(true)}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                <LayoutGrid className="w-[18px] h-[18px] text-[#E6C57B]" />
                <span className="text-[10px] font-medium text-slate-200">Modules</span>
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Accessible 14-Module Quick Launcher Drawer */}
      {moduleDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl hud-panel-gold rounded-2xl p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#00D2FF]/20 pb-3">
              <div>
                <p className="text-xs font-semibold text-[#00D2FF]">
                  CONVENTIONAL TOUCH NAVIGATION · 14 MODULES
                </p>
                <h2 className="font-display text-xl font-bold text-white">
                  AbsCon 2.0 Module Matrix
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModuleDrawerOpen(false)}
                aria-label="Close modules launcher"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {PLATFORM_MODULES.map((mod) => {
                const Icon = MODULE_ICONS[mod.iconKey];
                const isActive = activeScreen === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleNavigate(mod.id)}
                    className={`hud-panel text-left p-3.5 rounded-xl flex flex-col justify-between gap-2 min-h-[92px] cursor-pointer transition-all ${
                      isActive
                        ? "border-[#E6C57B] bg-[#0F1E3A]"
                        : "hover:border-[#00D2FF]/65"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon className="w-4 h-4 text-[#00D2FF]" />
                      <span className="font-mono-tech text-[11px] text-[#E6C57B]">
                        #{String(mod.index).padStart(2, "0")}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-white leading-tight">
                        {mod.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                        {mod.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 13-Tap Super Admin Password Setup / Elevation Modal */}
      <SuperAdminAuthModal
        open={superAdminAuthOpen}
        isAlreadySuperAdmin={isSuperAdmin}
        onClose={() => setSuperAdminAuthOpen(false)}
        onGrantSuperAdmin={handleGrantSuperAdmin}
      />

      {/* Super Admin Full Unrestricted Controls Modal */}
      <SuperAdminControlsModal
        open={superAdminControlsOpen}
        onClose={() => setSuperAdminControlsOpen(false)}
        onApproveAllSubmittals={() =>
          setSubmittals((prev) => prev.map((s) => ({ ...s, status: "Approved" })))
        }
        onExecuteAllProposals={() =>
          setProposals((prev) => prev.map((p) => ({ ...p, status: "Executed" })))
        }
        onRevokeSuperAdmin={handleRevokeSuperAdmin}
        onChangePassword={() => setSuperAdminAuthOpen(true)}
      />

      {/* WiFi LAN Connect & Multi-Device Sync Modal */}
      <WifiConnectModal
        open={wifiModalOpen}
        onClose={() => setWifiModalOpen(false)}
        syncRoom={syncRoom}
        onChangeSyncRoom={setSyncRoom}
        autoSyncEnabled={autoSyncEnabled}
        onToggleAutoSync={() => setAutoSyncEnabled((v) => !v)}
        lastSyncedAt={lastSyncedAt}
        lastSyncRevision={lastSyncRevision}
        lastSyncedBy={lastSyncedBy}
        isSyncing={isSyncing}
        onPushToWifi={pushToWifi}
        onPullFromWifi={pullFromWifi}
      />
    </>
  );
}
