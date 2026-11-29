import React, { useState } from "react";
import {
  Check,
  Eye,
  FileText,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";
import { PLATFORM_IMAGES } from "../data/engineeringData";
import type { Project, SubmittalDrawing } from "../types";
import { ResilientImage, StatusIndicator, formatUSD } from "./EngineeringPrimitives";

interface ProjectsSubmittalsScreenProps {
  projects: Project[];
  submittals: SubmittalDrawing[];
  initialSubTab?: string;
  isSuperAdmin?: boolean;
  onAddProject: (project: Project) => void;
  onUpdateProjectProgress: (id: string, progress: number) => void;
  onUpdateProjectStatus?: (id: string, status: Project["status"]) => void;
  onDeleteProject?: (id: string) => void;
  onUpdateSubmittalStatus: (id: string, status: SubmittalDrawing["status"]) => void;
  onDeleteSubmittal?: (id: string) => void;
  onAddSubmittal: (submittal: SubmittalDrawing) => void;
}

export function ProjectsSubmittalsScreen({
  projects,
  submittals,
  initialSubTab,
  isSuperAdmin = false,
  onAddProject,
  onUpdateProjectProgress,
  onUpdateProjectStatus,
  onDeleteProject,
  onUpdateSubmittalStatus,
  onDeleteSubmittal,
  onAddSubmittal,
}: ProjectsSubmittalsScreenProps) {
  const [subTab, setSubTab] = useState<"projects" | "submittals">(
    initialSubTab === "submittals" ? "submittals" : "projects"
  );
  const [search, setSearch] = useState("");
  const [disciplineFilter, setDisciplineFilter] = useState("All");
  const [selectedDrawing, setSelectedDrawing] = useState<SubmittalDrawing | null>(null);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [newSubmittalOpen, setNewSubmittalOpen] = useState(false);

  // New project form state
  const [pName, setPName] = useState("");
  const [pClient, setPClient] = useState("");
  const [pLocation, setPLocation] = useState("");
  const [pDiscipline, setPDiscipline] = useState<Project["discipline"]>("Commercial HVAC");
  const [pBudget, setPBudget] = useState("2500000");

  // New submittal form state
  const [sSheet, setSSheet] = useState("");
  const [sTitle, setSTitle] = useState("");
  const [sProjectId, setSProjectId] = useState(projects[0]?.id || "prj-01");
  const [sDiscipline, setSDiscipline] = useState<SubmittalDrawing["discipline"]>("Mechanical");
  const [sNotes, setSNotes] = useState("");

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase()) ||
      p.client.toLowerCase().includes(search.toLowerCase());
    const matchesDisc = disciplineFilter === "All" || p.discipline === disciplineFilter;
    return matchesSearch && matchesDisc;
  });

  const filteredSubmittals = submittals.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.sheetNo.toLowerCase().includes(search.toLowerCase()) ||
      s.projectCode.toLowerCase().includes(search.toLowerCase());
    const matchesDisc = disciplineFilter === "All" || s.discipline === disciplineFilter;
    return matchesSearch && matchesDisc;
  });

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pClient.trim()) return;
    const budgetNum = Math.max(100000, Number(pBudget) || 1000000);
    const imageMap: Record<Project["discipline"], string> = {
      "Commercial HVAC": PLATFORM_IMAGES.rooftopMep,
      "Structural Steel": PLATFORM_IMAGES.structuralBuild,
      "MEP Central Plant": PLATFORM_IMAGES.hvacPlant,
      "Industrial Core": PLATFORM_IMAGES.steelShop,
    };
    const nextNum = 2615 + projects.length;
    onAddProject({
      id: `prj-${Date.now()}`,
      code: `ABS-${nextNum}`,
      name: pName.trim(),
      client: pClient.trim(),
      location: pLocation.trim() || "Dallas, TX",
      discipline: pDiscipline,
      status: "On Track",
      progress: 12,
      budget: budgetNum,
      committed: Math.round(budgetNum * 0.28),
      targetDate: "2027-06-30",
      leadEngineer: "Elena Vance, PE",
      image: imageMap[pDiscipline],
      summary: `${pDiscipline} engineering delivery package for ${pClient.trim()}.`,
    });
    setPName("");
    setPClient("");
    setPLocation("");
    setNewProjectOpen(false);
  };

  const handleCreateSubmittal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sSheet.trim() || !sTitle.trim()) return;
    const proj = projects.find((p) => p.id === sProjectId) ?? projects[0];
    onAddSubmittal({
      id: `sub-${Date.now()}`,
      sheetNo: sSheet.trim().toUpperCase(),
      title: sTitle.trim(),
      projectId: proj.id,
      projectCode: proj.code,
      discipline: sDiscipline,
      revision: "Rev 01",
      status: "In Review",
      reviewer: proj.leadEngineer,
      dueDate: "2026-12-15",
      image: PLATFORM_IMAGES.blueprintCad,
      notes: sNotes.trim() || "Issued for engineering review and stamp.",
    });
    setSSheet("");
    setSTitle("");
    setSNotes("");
    setNewSubmittalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D2FF]">Field Execution & Documentation</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            {subTab === "projects" ? "Project Management" : "Drawings & Submittals"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-lg bg-[#091122] border border-[#00D2FF]/25">
            <button
              type="button"
              onClick={() => {
                setSubTab("projects");
                setDisciplineFilter("All");
              }}
              className={`min-h-[40px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === "projects"
                  ? "bg-[#192233] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Projects ({projects.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab("submittals");
                setDisciplineFilter("All");
              }}
              className={`min-h-[40px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === "submittals"
                  ? "bg-[#192233] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Drawings & Submittals ({submittals.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              subTab === "projects" ? setNewProjectOpen(true) : setNewSubmittalOpen(true)
            }
            className="min-h-[44px] px-4 rounded-lg bg-[#F5B041] hover:bg-[#FBBF24] text-[#07090D] font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{subTab === "projects" ? "New Project" : "Log Submittal"}</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              subTab === "projects"
                ? "Search by project code, name, or client..."
                : "Search sheet number, drawing title, or project code..."
            }
            className="w-full min-h-[44px] pl-10 pr-4 rounded-lg bg-[#091122] border border-[#00D2FF]/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D2FF]"
          />
        </div>

        <select
          value={disciplineFilter}
          onChange={(e) => setDisciplineFilter(e.target.value)}
          aria-label="Filter by discipline"
          className="min-h-[44px] px-3.5 rounded-lg bg-[#091122] border border-[#00D2FF]/25 text-sm text-white focus:outline-none focus:border-[#00D2FF]"
        >
          <option value="All">All Disciplines</option>
          {subTab === "projects" ? (
            <>
              <option value="MEP Central Plant">MEP Central Plant</option>
              <option value="Structural Steel">Structural Steel</option>
              <option value="Commercial HVAC">Commercial HVAC</option>
              <option value="Industrial Core">Industrial Core</option>
            </>
          ) : (
            <>
              <option value="Mechanical">Mechanical</option>
              <option value="Structural">Structural</option>
              <option value="Electrical">Electrical</option>
              <option value="Architectural">Architectural</option>
            </>
          )}
        </select>
      </div>

      {/* PROJECTS VIEW */}
      {subTab === "projects" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredProjects.length === 0 ? (
            <div className="lg:col-span-2 bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-slate-300">No projects match your current filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setDisciplineFilter("All");
                }}
                className="min-h-[40px] px-4 rounded-lg bg-[#161E2C] text-xs font-semibold text-white cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredProjects.map((project) => (
              <div
                key={project.id}
                className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="relative h-44 sm:h-48">
                  <ResilientImage
                    src={project.image}
                    alt={project.name}
                    className="w-full h-full object-cover"
                    fallbackTitle={project.name}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0E1219] via-[#0E1219]/35 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="font-mono-tech text-xs text-[#00D2FF]">
                        {project.code} · {project.discipline}
                      </p>
                      <h2 className="font-display text-lg sm:text-xl font-bold text-white mt-0.5">
                        {project.name}
                      </h2>
                    </div>
                    <StatusIndicator status={project.status} />
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <p className="text-sm text-slate-300 leading-relaxed">{project.summary}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        {project.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        {project.leadEngineer}
                      </span>
                      <span className="font-mono-tech">Target: {project.targetDate}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/8 space-y-3">
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <p className="text-slate-400">Contract Budget</p>
                        <p className="font-mono-tech text-sm font-semibold text-white mt-0.5 tabular-nums">
                          {formatUSD(project.budget)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Committed</p>
                        <p className="font-mono-tech text-sm font-semibold text-[#00D2FF] mt-0.5 tabular-nums">
                          {formatUSD(project.committed)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Completion</p>
                        <p className="font-mono-tech text-sm font-semibold text-[#F5B041] mt-0.5 tabular-nums">
                          {project.progress}%
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={project.progress}
                        aria-label={`Update progress for ${project.name}`}
                        onChange={(e) =>
                          onUpdateProjectProgress(project.id, Number(e.target.value))
                        }
                        className="flex-1 accent-[#F5B041] cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">
                        Adjust Field %
                      </span>
                    </div>

                    {isSuperAdmin && (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F5B041]/25">
                        <select
                          value={project.status}
                          aria-label={`Override status for ${project.name}`}
                          onChange={(e) =>
                            onUpdateProjectStatus?.(
                              project.id,
                              e.target.value as Project["status"]
                            )
                          }
                          className="min-h-[36px] px-2.5 rounded bg-[#040812] border border-[#F5B041]/40 text-xs text-[#F5B041] font-medium"
                        >
                          <option value="On Track">On Track</option>
                          <option value="At Risk">At Risk</option>
                          <option value="Critical">Critical</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onDeleteProject?.(project.id)}
                          className="min-h-[36px] px-3 rounded bg-rose-950/50 hover:bg-rose-950/80 border border-rose-500/40 text-xs font-medium text-rose-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* DRAWINGS & SUBMITTALS VIEW */}
      {subTab === "submittals" && (
        <div className="space-y-4">
          {filteredSubmittals.length === 0 ? (
            <div className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-10 text-center">
              <p className="text-sm text-slate-300">No submittals match your query.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSubmittals.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setSelectedDrawing(sub)}
                      className="w-24 h-24 rounded-lg overflow-hidden border border-white/12 shrink-0 relative group cursor-pointer"
                      aria-label={`Inspect drawing ${sub.sheetNo}`}
                    >
                      <ResilientImage
                        src={sub.image}
                        alt={sub.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        fallbackTitle={sub.sheetNo}
                      />
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Eye className="w-5 h-5 text-white" />
                      </div>
                    </button>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-xs text-[#00D2FF]">
                          {sub.sheetNo} · {sub.revision} · {sub.projectCode}
                        </span>
                        <StatusIndicator status={sub.status} />
                      </div>
                      <h3 className="text-sm sm:text-base font-semibold text-white leading-snug">
                        {sub.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2">{sub.notes}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/8 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">
                      {sub.discipline} · Reviewer: {sub.reviewer} · Due {sub.dueDate}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDrawing(sub)}
                        className="min-h-[38px] px-3 rounded-lg bg-[#141B27] hover:bg-[#1C2636] border border-[#00D2FF]/25 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#00D2FF]" />
                        <span>Inspect Sheet</span>
                      </button>

                      {sub.status !== "Approved" && (
                        <button
                          type="button"
                          onClick={() => onUpdateSubmittalStatus(sub.id, "Approved")}
                          className="min-h-[38px] px-3 rounded-lg bg-[#F5B041] hover:bg-[#FBBF24] text-[#07090D] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      )}

                      {sub.status !== "Revise & Resubmit" && (
                        <button
                          type="button"
                          onClick={() => onUpdateSubmittalStatus(sub.id, "Revise & Resubmit")}
                          className="min-h-[38px] px-3 rounded-lg bg-[#141B27] hover:bg-rose-950/60 border border-[#00D2FF]/25 text-xs font-medium text-rose-300 flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Revise</span>
                        </button>
                      )}

                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => onDeleteSubmittal?.(sub.id)}
                          aria-label={`Delete submittal ${sub.sheetNo}`}
                          className="min-h-[38px] px-2.5 rounded-lg bg-rose-950/50 hover:bg-rose-950/80 border border-rose-500/40 text-rose-300 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Blueprint Drawing Viewer Modal */}
      {selectedDrawing && (
        <BlueprintViewerModal
          drawing={selectedDrawing}
          onClose={() => setSelectedDrawing(null)}
          onApprove={() => {
            onUpdateSubmittalStatus(selectedDrawing.id, "Approved");
            setSelectedDrawing(null);
          }}
        />
      )}

      {/* New Project Modal */}
      {newProjectOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#091122] border border-white/12 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">Create Project</h3>
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-3.5">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Project Name</label>
                <input
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="e.g. Data Center Central Chiller Expansion"
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Client Organization</label>
                <input
                  required
                  value={pClient}
                  onChange={(e) => setPClient(e.target.value)}
                  placeholder="e.g. Horizon Cloud Infrastructure"
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Location</label>
                  <input
                    value={pLocation}
                    onChange={(e) => setPLocation(e.target.value)}
                    placeholder="Phoenix, AZ"
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Budget (USD)</label>
                  <input
                    type="number"
                    value={pBudget}
                    onChange={(e) => setPBudget(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white font-mono-tech"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Primary Discipline</label>
                <select
                  value={pDiscipline}
                  onChange={(e) => setPDiscipline(e.target.value as Project["discipline"])}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                >
                  <option value="Commercial HVAC">Commercial HVAC</option>
                  <option value="MEP Central Plant">MEP Central Plant</option>
                  <option value="Structural Steel">Structural Steel</option>
                  <option value="Industrial Core">Industrial Core</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-lg bg-[#F5B041] text-[#07090D] font-semibold text-sm cursor-pointer"
              >
                Create Project
              </button>
            </form>
          </div>
        </div>
      )}

      {/* New Submittal Modal */}
      {newSubmittalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#091122] border border-white/12 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">Log Drawing Submittal</h3>
              <button
                type="button"
                onClick={() => setNewSubmittalOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmittal} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Sheet No.</label>
                  <input
                    required
                    value={sSheet}
                    onChange={(e) => setSSheet(e.target.value)}
                    placeholder="M-502"
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Discipline</label>
                  <select
                    value={sDiscipline}
                    onChange={(e) =>
                      setSDiscipline(e.target.value as SubmittalDrawing["discipline"])
                    }
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                  >
                    <option value="Mechanical">Mechanical</option>
                    <option value="Structural">Structural</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Architectural">Architectural</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Project</label>
                <select
                  value={sProjectId}
                  onChange={(e) => setSProjectId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Drawing / Submittal Title</label>
                <input
                  required
                  value={sTitle}
                  onChange={(e) => setSTitle(e.target.value)}
                  placeholder="Condenser Water Pump Skid Shop Drawing"
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Engineering Notes</label>
                <textarea
                  rows={2}
                  value={sNotes}
                  onChange={(e) => setSNotes(e.target.value)}
                  className="w-full p-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-lg bg-[#B8FF3C] text-[#07090D] font-semibold text-sm cursor-pointer"
              >
                Submit for Review
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function BlueprintViewerModal({
  drawing,
  onClose,
  onApprove,
}: {
  drawing: SubmittalDrawing;
  onClose: () => void;
  onApprove: () => void;
}) {
  const [zoom, setZoom] = useState(1);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-[#091122] border border-[#00D2FF]/35 rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#00D2FF]/25">
          <div>
            <p className="font-mono-tech text-xs text-[#00D2FF]">
              {drawing.sheetNo} · {drawing.revision} · {drawing.projectCode}
            </p>
            <h3 className="font-display text-lg font-bold text-white">{drawing.title}</h3>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1 bg-[#040812] border border-[#00D2FF]/30 rounded-lg px-2 py-1 text-xs">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                className="px-2 py-1 text-slate-300 hover:text-white cursor-pointer"
              >
                -
              </button>
              <span className="font-mono-tech text-[#00D2FF] w-12 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                className="px-2 py-1 text-slate-300 hover:text-white cursor-pointer"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawing modal"
              className="min-w-[44px] min-h-[44px] rounded-lg hover:bg-white/5 flex items-center justify-center text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="p-5 space-y-4">
          <div className="rounded-xl overflow-auto border border-[#00D2FF]/25 max-h-[380px] bg-[#040812]">
            <div
              className="transition-transform origin-center"
              style={{ transform: `scale(${zoom})` }}
            >
              <ResilientImage
                src={drawing.image}
                alt={drawing.title}
                className="w-full h-full max-h-[380px] object-cover"
                fallbackTitle={drawing.sheetNo}
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="space-y-1">
              <StatusIndicator status={drawing.status} />
              <p className="text-sm text-slate-300">{drawing.notes}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onApprove}
                className="min-h-[44px] px-4 rounded-lg bg-[#F5B041] text-[#07090D] font-semibold text-xs cursor-pointer"
              >
                Stamp Approved
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

