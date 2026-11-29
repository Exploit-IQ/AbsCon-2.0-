import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  Building2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileSpreadsheet,
  Lock,
  Mail,
  ShieldCheck,
  User,
  Wrench,
  X,
} from "lucide-react";
import { PLATFORM_IMAGES } from "../data/engineeringData";
import type { UserProfile } from "../types";
import { AbsConLogo, ResilientImage } from "./EngineeringPrimitives";

interface WelcomeScreenProps {
  onAuthenticate: (profile: UserProfile) => void;
  onSecretTrigger: () => void;
}

const TOUR_SLIDES = [
  {
    step: "01. Command Center & Field Control",
    title: "Philadelphia & National Project Command",
    description:
      "Monitor live structural steel erection, chilled-water plant builds, submittal reviews, and critical path deadlines across every active commercial site.",
    image: PLATFORM_IMAGES.hudSkyline,
    metricLabel: "Active Portfolio",
    metricValue: "$18.1M Tracked",
  },
  {
    step: "02. Smart Estimating & Proposals",
    title: "CSI MasterFormat Live Cost Engine",
    description:
      "Build multi-division estimates with real-time labor hours, unit pricing, markup modeling, and instant client proposal or change order generation.",
    image: PLATFORM_IMAGES.phillySkyline,
    metricLabel: "Estimating Precision",
    metricValue: "CSI Div 01–26",
  },
  {
    step: "03. Mechanical & Structural Calculators",
    title: "Field-Ready Engineering Formulas",
    description:
      "Size HVAC tonnage, CFM ductwork friction, hydronic pipe GPM, concrete yardage, W-shape steel beams, and crane rigging picks on desktop or mobile.",
    image: PLATFORM_IMAGES.hvacPlant,
    metricLabel: "6 Specialized Tools",
    metricValue: "ASHRAE & AISC",
  },
  {
    step: "04. AbsCon AI Engineering Assistant",
    title: "Construction Intelligence. Evolved.",
    description:
      "Audit estimates for scope gaps, draft formal RFIs, verify ASHRAE ventilation criteria, and evaluate change order pricing directly inside your workspace.",
    image: PLATFORM_IMAGES.steelShop,
    metricLabel: "Live Workspace Context",
    metricValue: "Instant Audit",
  },
];

export function WelcomeScreen({ onAuthenticate, onSecretTrigger }: WelcomeScreenProps) {
  const [authModal, setAuthModal] = useState<"signin" | "create" | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const crestTapCount = React.useRef(0);
  const crestTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCrestTap = () => {
    crestTapCount.current += 1;
    if (crestTimer.current) clearTimeout(crestTimer.current);
    if (crestTapCount.current >= 13) {
      crestTapCount.current = 0;
      onSecretTrigger();
      return;
    }
    crestTimer.current = setTimeout(() => {
      crestTapCount.current = 0;
    }, 3000);
  };

  const [email, setEmail] = useState("ryan.hain@abscon-eng.com");
  const [password, setPassword] = useState("••••••••••••");
  const [fullName, setFullName] = useState("Ryan Hain");
  const [role, setRole] = useState("Principal Contractor & PE");
  const [organization, setOrganization] = useState("AbsCon Philadelphia");
  const [formError, setFormError] = useState("");

  const handleSubmitAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setFormError("Enter a valid engineering work email.");
      return;
    }
    if (authModal === "create" && !fullName.trim()) {
      setFormError("Enter your full name to register your workspace profile.");
      return;
    }
    setFormError("");
    const resolvedName =
      authModal === "create" ? fullName.trim() : email.split("@")[0].replace(".", " ");
    const displayName =
      authModal === "create"
        ? resolvedName
        : resolvedName.replace(/\b\w/g, (c) => c.toUpperCase());
    const initials = displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("");

    onAuthenticate({
      name: displayName,
      email: email.trim(),
      role: authModal === "create" ? role : "Pro License · Philadelphia",
      organization: organization.trim() || "AbsCon Engineering",
      initials: initials || "RH",
    });
  };

  const enterInstantWorkspace = () => {
    onAuthenticate({
      name: "Ryan Hain",
      email: "ryan.hain@abscon-eng.com",
      role: "Pro License · Philadelphia, PA",
      organization: "AbsCon Contracting & Engineering",
      initials: "RH",
    });
  };

  const currentTour = TOUR_SLIDES[tourIndex];

  return (
    <div className="relative min-h-screen w-full bg-[#040812] text-[#E6F1FF] overflow-hidden flex flex-col justify-between">
      {/* Full-Screen User-Styled AbsCon 2.0 Industrial Skyline Backdrop */}
      <div className="absolute inset-0 z-0">
        <ResilientImage
          src={PLATFORM_IMAGES.welcomeHero}
          alt="AbsCon 2.0 Contracting Estimating and Project Management skyline"
          className="w-full h-full object-cover object-center scale-[1.01]"
          fallbackTitle="AbsCon 2.0 Industrial Command"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040812] via-[#040812]/84 to-[#040812]/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040812] via-[#040812]/25 to-[#040812]/80" />
        <div className="absolute inset-0 blueprint-grid opacity-55" />
      </div>

      {/* Top Navigation Contract (3 Zones) */}
      <header className="relative z-20 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-5 flex items-center justify-between gap-8">
        <AbsConLogo onSecretTrigger={onSecretTrigger} />

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-200">
          <button
            type="button"
            onClick={() => {
              setTourIndex(0);
              setTourOpen(true);
            }}
            className="hover:text-[#00D2FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Platform Tour
          </button>
          <button
            type="button"
            onClick={() => {
              setTourIndex(1);
              setTourOpen(true);
            }}
            className="hover:text-[#00D2FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Smart Estimating
          </button>
          <button
            type="button"
            onClick={() => {
              setTourIndex(2);
              setTourOpen(true);
            }}
            className="hover:text-[#00D2FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Engineering Tools
          </button>
          <button
            type="button"
            onClick={() => {
              setTourIndex(3);
              setTourOpen(true);
            }}
            className="hover:text-[#00D2FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            AI Intelligence
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setFormError("");
              setAuthModal("signin");
            }}
            className="px-5 py-2.5 min-h-[44px] text-sm font-bold text-[#040812] bg-gradient-to-r from-[#F5B041] to-[#FBBF24] hover:brightness-110 rounded-lg transition-all shadow-[0_0_20px_rgba(245,176,65,0.35)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Main Hero Content */}
      <main className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-10 flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center w-full">
          {/* Left Hero Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-[0.18em] text-[#9BF0FF]">
              <span>CONTRACTING</span>
              <span aria-hidden="true" className="text-[#E6C57B]">·</span>
              <span>ESTIMATING</span>
              <span aria-hidden="true" className="text-[#E6C57B]">·</span>
              <span>PROJECT MANAGEMENT</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.06] text-balance max-w-2xl">
              <span className="lettering-chrome">Build Smarter.</span>{" "}
              <span className="lettering-gold">Work Smarter.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              AbsCon 2.0 unifies CSI MasterFormat estimating, commercial HVAC and structural engineering calculators, WiFi multi-device field sync, and Free-Tier Gemini AI project intelligence in one 3D/4D orbital command HUD.
            </p>

            {/* Primary Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setAuthModal("signin");
                }}
                className="min-h-[48px] px-6 py-3 rounded-lg bg-gradient-to-r from-[#E6C57B] to-[#F5B041] hover:brightness-110 text-[#040812] font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-[0_0_24px_rgba(245,176,65,0.35)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Sign In to Command</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setAuthModal("create");
                }}
                className="min-h-[48px] px-6 py-3 rounded-lg bg-[#091224]/90 hover:bg-[#10203D] border border-[#00D2FF]/45 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Create Account</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTourIndex(0);
                  setTourOpen(true);
                }}
                className="min-h-[48px] px-5 py-3 rounded-lg bg-[#070E1C]/80 hover:bg-[#0D1A33] border border-[#00D2FF]/60 text-[#00D2FF] font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_16px_rgba(0,210,255,0.2)]"
              >
                <Compass className="w-4 h-4" />
                <span>Take a Tour</span>
              </button>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={enterInstantWorkspace}
                className="text-xs font-medium text-slate-300 hover:text-[#E6C57B] underline underline-offset-4 transition-colors cursor-pointer"
              >
                Launch Pro License workspace as Ryan Hain · Philadelphia, PA
              </button>
            </div>
          </motion.div>

          {/* Right Branded HUD Showcase Panel */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="hud-panel-gold rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-4 border-b border-[#00D2FF]/20 pb-4">
                <button
                  type="button"
                  onClick={handleCrestTap}
                  aria-label="AbsCon 2.0 Metallic Crest"
                  className="w-16 h-16 rounded-xl overflow-hidden border border-[#E6C57B]/65 shadow-[0_0_24px_rgba(0,210,255,0.32)] shrink-0 active:scale-95 transition-transform cursor-pointer"
                >
                  <ResilientImage
                    src={PLATFORM_IMAGES.brandCrest}
                    alt="AbsCon 2.0 Metallic Crest"
                    className="w-full h-full object-cover"
                    fallbackTitle="AbsCon 2.0"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#00D2FF] tracking-wide">
                    Construction Intelligence. Evolved.
                  </p>
                  <h2 className="lettering-chrome text-xl font-extrabold mt-0.5">
                    AbsCon 2.0 Command Suite
                  </h2>
                  <p className="text-xs text-[#E6C57B] mt-0.5 font-semibold">
                    Plan · Estimate · Manage · Deliver
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#050A15]/90 border border-[#00D2FF]/25 space-y-1.5">
                  <Building2 className="w-4 h-4 text-[#F5B041]" />
                  <h3 className="text-sm font-semibold text-white">Project & Submittals</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Schedules, RFI alerts, and CAD drawing approvals.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#050A15]/90 border border-[#00D2FF]/25 space-y-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-[#00D2FF]" />
                  <h3 className="text-sm font-semibold text-white">Smart Estimating</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    CSI division takeoffs, markups, and change orders.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#050A15]/90 border border-[#00D2FF]/25 space-y-1.5">
                  <Calculator className="w-4 h-4 text-[#00D2FF]" />
                  <h3 className="text-sm font-semibold text-white">MEP & Structural Math</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    HVAC CFM, hydronic pipes, concrete, steel, and rigging.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#050A15]/90 border border-[#00D2FF]/25 space-y-1.5">
                  <Wrench className="w-4 h-4 text-[#F5B041]" />
                  <h3 className="text-sm font-semibold text-white">Vendor Procurement</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Equipment lead times and side-by-side RFQ awards.
                  </p>
                </div>
              </div>

              <div className="relative rounded-xl overflow-hidden border border-[#00D2FF]/35 h-36">
                <ResilientImage
                  src={PLATFORM_IMAGES.hudSkyline}
                  alt="AbsCon 2.0 Philadelphia Engineering Command HUD"
                  className="w-full h-full object-cover"
                  fallbackTitle="Philadelphia Engineering Command"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#040812] via-[#040812]/30 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Philadelphia Metro Command
                    </p>
                    <p className="text-[11px] text-[#00D2FF]">
                      Harper Square · Schuylkill Yards · Transit Terminal
                    </p>
                  </div>
                  <span className="font-mono-tech text-xs font-bold text-[#F5B041] tabular-nums">
                    $18.1M
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Clean Footer */}
      <footer className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-4 border-t border-[#00D2FF]/20 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-300">
        <span>AbsCon 2.0 — Contracting · Estimating · Project Management</span>
        <span className="text-[#00D2FF]">Build Smarter. Work Smarter.</span>
      </footer>

      {/* Sign In / Create Account Modal */}
      <AnimatePresence>
        {authModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md hud-panel rounded-2xl p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#00D2FF]">
                    {authModal === "signin" ? "Pro License Access" : "New Engineering Profile"}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                    {authModal === "signin" ? "Sign In to AbsCon" : "Create Account"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthModal(null)}
                  aria-label="Close modal"
                  className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#040812] border border-[#00D2FF]/25">
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setAuthModal("signin");
                  }}
                  className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    authModal === "signin"
                      ? "bg-[#112240] text-[#00D2FF]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setAuthModal("create");
                  }}
                  className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    authModal === "create"
                      ? "bg-[#112240] text-[#00D2FF]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmitAuth} className="space-y-4">
                {authModal === "create" && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Full Name & Credentials
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#00D2FF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Ryan Hain"
                          className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B041]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Engineering Role
                        </label>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white focus:outline-none focus:border-[#F5B041]"
                        >
                          <option>Principal Contractor & PE</option>
                          <option>Structural Estimator</option>
                          <option>Project Director</option>
                          <option>HVAC Lead Engineer</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Firm / City
                        </label>
                        <input
                          type="text"
                          value={organization}
                          onChange={(e) => setOrganization(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white focus:outline-none focus:border-[#F5B041]"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#00D2FF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="engineer@firm.com"
                      className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B041]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#00D2FF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white focus:outline-none focus:border-[#F5B041]"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs text-rose-400 font-medium">{formError}</p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-lg bg-gradient-to-r from-[#F5B041] to-[#FBBF24] hover:brightness-110 text-[#040812] font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {authModal === "signin" ? "Enter Command Center" : "Create & Launch Workspace"}
                  </span>
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Platform Tour Modal */}
      <AnimatePresence>
        {tourOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="w-full max-w-2xl hud-panel rounded-2xl overflow-hidden"
            >
              <div className="relative h-56 sm:h-72">
                <ResilientImage
                  src={currentTour.image}
                  alt={currentTour.title}
                  className="w-full h-full object-cover"
                  fallbackTitle={currentTour.title}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060C18] via-[#060C18]/35 to-transparent" />
                <button
                  type="button"
                  onClick={() => setTourOpen(false)}
                  aria-label="Close tour"
                  className="absolute top-4 right-4 min-w-[44px] min-h-[44px] rounded-lg bg-[#040812]/85 border border-[#00D2FF]/40 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#00D2FF]">{currentTour.step}</p>
                    <h3 className="font-display text-2xl font-bold text-white">
                      {currentTour.title}
                    </h3>
                  </div>
                  <div className="text-right shrink-0 hidden sm:block">
                    <p className="text-[11px] text-slate-300">{currentTour.metricLabel}</p>
                    <p className="font-mono-tech text-sm font-bold text-[#F5B041]">
                      {currentTour.metricValue}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {currentTour.description}
                </p>

                <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#00D2FF]/20">
                  <div className="flex items-center gap-2">
                    {TOUR_SLIDES.map((s, idx) => (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => setTourIndex(idx)}
                        aria-label={`Slide ${idx + 1}`}
                        className={`h-2 rounded-sm transition-all cursor-pointer ${
                          idx === tourIndex ? "w-7 bg-[#F5B041]" : "w-2 bg-slate-700 hover:bg-slate-500"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={tourIndex === 0}
                      onClick={() => setTourIndex((i) => Math.max(0, i - 1))}
                      className="min-h-[44px] px-3.5 rounded-lg border border-[#00D2FF]/30 text-slate-200 hover:text-white disabled:opacity-40 flex items-center gap-1 text-xs font-semibold cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>

                    {tourIndex < TOUR_SLIDES.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setTourIndex((i) => Math.min(TOUR_SLIDES.length - 1, i + 1))}
                        className="min-h-[44px] px-4 rounded-lg bg-[#00D2FF] hover:bg-[#38BDF8] text-[#040812] font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setTourOpen(false);
                          enterInstantWorkspace();
                        }}
                        className="min-h-[44px] px-5 rounded-lg bg-gradient-to-r from-[#F5B041] to-[#FBBF24] text-[#040812] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Launch Command Center</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
