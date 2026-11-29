export type ScreenId =
  | "welcome"
  | "dashboard"
  | "projects"
  | "estimating"
  | "project_management"
  | "plans"
  | "engineering"
  | "contractor_tools"
  | "materials"
  | "workforce"
  | "financial"
  | "analytics"
  | "documents"
  | "client_portal"
  | "settings";

export type DashboardViewMode = "holographic_city" | "architectural_model" | "conventional";

export interface GyroSettings {
  enabled: boolean;
  permissionState: "prompt" | "granted" | "denied" | "unsupported";
  sensitivity: number;
  invertAxes: boolean;
  reducedMotion: boolean;
}

export type AaceEstimateClass =
  | "Class 1 · Bid (-3%/+10%)"
  | "Class 2 · Control (-5%/+15%)"
  | "Class 3 · Budget (-10%/+20%)"
  | "Class 4 · Feasibility (-15%/+30%)"
  | "Class 5 · Concept (-30%/+50%)";

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  organization: string;
  initials: string;
  isSuperAdmin?: boolean;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  client: string;
  location: string;
  discipline: "Commercial HVAC" | "Structural Steel" | "MEP Central Plant" | "Industrial Core";
  status: "On Track" | "At Risk" | "Critical";
  progress: number;
  budget: number;
  committed: number;
  targetDate: string;
  leadEngineer: string;
  image: string;
  summary: string;
}

export interface SubmittalDrawing {
  id: string;
  sheetNo: string;
  title: string;
  projectId: string;
  projectCode: string;
  discipline: "Mechanical" | "Structural" | "Electrical" | "Architectural";
  revision: string;
  status: "Approved" | "In Review" | "Revise & Resubmit";
  reviewer: string;
  dueDate: string;
  image: string;
  notes: string;
}

export interface EstimateItem {
  id: string;
  csiCode: string;
  division: string;
  description: string;
  unit: string;
  quantity: number;
  materialUnitCost: number;
  laborHoursPerUnit: number;
  equipmentUnitCost: number;
  wastePct: number;
}

export interface ProposalChangeOrder {
  id: string;
  number: string;
  title: string;
  projectId: string;
  projectName: string;
  type: "Base Proposal" | "Change Order";
  amount: number;
  scheduleImpactDays: number;
  status: "Executed" | "Submitted" | "Draft";
  issuedDate: string;
  scopeSummary: string;
}

export interface MaterialEquipment {
  id: string;
  tag: string;
  name: string;
  category: "HVAC Chiller / RTU" | "Structural Steel" | "Hydronic Piping" | "Switchgear";
  spec: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  leadTimeWeeks: number;
  stockStatus: "In Yard" | "Fabrication" | "On Order";
}

export interface VendorQuote {
  id: string;
  rfqNumber: string;
  itemTag: string;
  itemName: string;
  vendorName: string;
  quotedTotal: number;
  leadTimeWeeks: number;
  warrantyYears: number;
  compliance: "Spec Compliant" | "Alt Equal";
  awarded: boolean;
}

export interface ProjectAlert {
  id: string;
  title: string;
  projectCode: string;
  category: "Submittal" | "Deadline" | "Procurement" | "RFI";
  severity: "Critical" | "Warning" | "Nominal";
  dueLabel: string;
  owner: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  isError?: boolean;
}

export interface WorkforceMember {
  id: string;
  name: string;
  trade: string;
  unionLocal: string;
  assignedProjectCode: string;
  shift: "Day (06:30–15:00)" | "Swing (14:30–23:00)";
  hoursThisWeek: number;
  status: "On Site" | "En Route" | "Off Shift";
  certifications: string;
}

export interface RfiMilestone {
  id: string;
  rfiNumber: string;
  projectCode: string;
  subject: string;
  assignee: string;
  dueDate: string;
  priority: "Critical" | "High" | "Standard";
  status: "Open" | "Answered" | "Closed";
  scheduleImpactDays: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  projectCode: string;
  projectName: string;
  billingPeriod: string;
  amount: number;
  retainagePct: number;
  dueDate: string;
  status: "Outstanding" | "Paid" | "Overdue";
}

export interface ContractDocument {
  id: string;
  docNumber: string;
  title: string;
  category: "AIA Prime Contract" | "Subcontract" | "Insurance / COI" | "Permit & Safety";
  projectCode: string;
  counterparty: string;
  effectiveDate: string;
  status: "Executed" | "Pending Signature" | "Renewal Due";
}

export interface ModuleMetadata {
  id: Exclude<ScreenId, "welcome">;
  index: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  accentColor: string;
  secondaryColor: string;
  iconKey:
    | "command"
    | "projects"
    | "estimating"
    | "manage"
    | "plans"
    | "engineering"
    | "tools"
    | "materials"
    | "workforce"
    | "financial"
    | "analytics"
    | "documents"
    | "portal"
    | "settings";
}
