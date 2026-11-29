import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  X,
} from "lucide-react";

const STORAGE_KEY = "abscon_super_admin_hash";

async function hashPassword(raw: string): Promise<string> {
  const data = new TextEncoder().encode(`abscon2.0::${raw}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

interface SuperAdminAuthModalProps {
  open: boolean;
  isAlreadySuperAdmin: boolean;
  onClose: () => void;
  onGrantSuperAdmin: () => void;
}

export function SuperAdminAuthModal({
  open,
  isAlreadySuperAdmin,
  onClose,
  onGrantSuperAdmin,
}: SuperAdminAuthModalProps) {
  const [hasExistingHash, setHasExistingHash] = useState(false);
  const [mode, setMode] = useState<"create" | "unlock">("create");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const existing = localStorage.getItem(STORAGE_KEY);
    setHasExistingHash(Boolean(existing));
    setMode(existing ? "unlock" : "create");
    setPassword("");
    setConfirmPassword("");
    setError("");
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (mode === "create") {
      if (password.length < 6) {
        setError("Create a Super Admin password of at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setSubmitting(true);
      try {
        const hashed = await hashPassword(password);
        localStorage.setItem(STORAGE_KEY, hashed);
        onGrantSuperAdmin();
        onClose();
      } catch {
        setError("Unable to store password hash securely in this browser.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Unlock mode
    if (!password) {
      setError("Enter your Super Admin password.");
      return;
    }
    setSubmitting(true);
    try {
      const storedHash = localStorage.getItem(STORAGE_KEY);
      const enteredHash = await hashPassword(password);
      if (storedHash && enteredHash === storedHash) {
        onGrantSuperAdmin();
        onClose();
      } else {
        setError("Incorrect Super Admin password.");
      }
    } catch {
      setError("Verification failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md hud-panel-gold rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F5B041]/15 border border-[#F5B041]/60 flex items-center justify-center text-[#F5B041]">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#00D2FF]">
                    Elevated Authorization
                  </p>
                  <h2 className="font-display text-xl font-bold text-white">
                    {mode === "create"
                      ? "Create Super Admin Password"
                      : "Unlock Super Admin"}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#040812]/90 border border-[#00D2FF]/25 text-xs text-slate-200 leading-relaxed">
              {isAlreadySuperAdmin
                ? "Super Admin Status (Full Unrestricted Status) is currently active. You can update your password below."
                : mode === "create"
                ? "Create a Super Admin password to activate Full Unrestricted Status across all projects, estimating overrides, submittals, procurement, and deletions."
                : "Enter your Super Admin password to restore Full Unrestricted Status."}
            </div>

            {hasExistingHash && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#040812] border border-[#00D2FF]/25">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setMode("unlock");
                  }}
                  className={`min-h-[38px] rounded-md text-xs font-semibold cursor-pointer ${
                    mode === "unlock"
                      ? "bg-[#112240] text-[#00D2FF]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Unlock Access
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setMode("create");
                  }}
                  className={`min-h-[38px] rounded-md text-xs font-semibold cursor-pointer ${
                    mode === "create"
                      ? "bg-[#112240] text-[#F5B041]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Create New Password
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {mode === "create" ? "New Super Admin Password" : "Super Admin Password"}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#F5B041] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/35 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B041]"
                  />
                </div>
              </div>

              {mode === "create" && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Confirm Super Admin Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#00D2FF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg bg-[#040812] border border-[#00D2FF]/35 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B041]"
                    />
                  </div>
                </div>
              )}

              {error && <p className="text-xs font-medium text-rose-400">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-lg bg-gradient-to-r from-[#F5B041] to-[#FBBF24] hover:brightness-110 text-[#040812] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {mode === "create"
                    ? "Save Password & Activate Super Admin"
                    : "Unlock Full Unrestricted Status"}
                </span>
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface SuperAdminControlsModalProps {
  open: boolean;
  onClose: () => void;
  onApproveAllSubmittals: () => void;
  onExecuteAllProposals: () => void;
  onRevokeSuperAdmin: () => void;
  onChangePassword: () => void;
}

export function SuperAdminControlsModal({
  open,
  onClose,
  onApproveAllSubmittals,
  onExecuteAllProposals,
  onRevokeSuperAdmin,
  onChangePassword,
}: SuperAdminControlsModalProps) {
  const [actionDone, setActionDone] = useState("");

  if (!open) return null;

  const triggerAction = (label: string, fn: () => void) => {
    fn();
    setActionDone(label);
    setTimeout(() => setActionDone(""), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg hud-panel-gold rounded-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F5B041]/15 border border-[#F5B041]/60 flex items-center justify-center text-[#F5B041]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#F5B041]">
                Super Admin · Full Unrestricted Status
              </p>
              <h2 className="font-display text-xl font-bold text-white">
                Unrestricted Platform Overrides
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close super admin panel"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 text-xs text-slate-300 bg-[#040812] border border-[#00D2FF]/25 rounded-xl p-4">
          <p className="font-semibold text-white">Active Unrestricted Privileges:</p>
          <ul className="space-y-1 list-disc pl-4">
            <li>Delete any project, submittal, estimate line item, proposal, or equipment record</li>
            <li>Override project status (On Track / At Risk / Critical) & force-stamp submittals</li>
            <li>Unrestricted OH&P (0%–100%), Contingency, Escalation & Labor Rate overrides</li>
            <li>Bulk-approve engineering submittals and bulk-execute pending proposals</li>
          </ul>
        </div>

        {actionDone && (
          <div className="p-3 rounded-lg bg-[#00D2FF]/15 border border-[#00D2FF]/45 text-xs font-semibold text-[#00D2FF] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionDone}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() =>
              triggerAction("All pending submittals stamped Approved.", onApproveAllSubmittals)
            }
            className="min-h-[44px] px-4 rounded-lg bg-[#09152B] hover:bg-[#112548] border border-[#00D2FF]/45 text-xs font-semibold text-[#00D2FF] cursor-pointer"
          >
            Force-Approve All Submittals
          </button>
          <button
            type="button"
            onClick={() =>
              triggerAction("All draft/submitted proposals marked Executed.", onExecuteAllProposals)
            }
            className="min-h-[44px] px-4 rounded-lg bg-[#09152B] hover:bg-[#112548] border border-[#F5B041]/55 text-xs font-semibold text-[#F5B041] cursor-pointer"
          >
            Force-Execute All Proposals
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onChangePassword();
            }}
            className="min-h-[44px] px-4 rounded-lg bg-[#040812] hover:bg-[#0C1629] border border-[#00D2FF]/25 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Update Super Admin Password
          </button>
          <button
            type="button"
            onClick={() => {
              onRevokeSuperAdmin();
              onClose();
            }}
            className="min-h-[44px] px-4 rounded-lg bg-rose-950/50 hover:bg-rose-950/80 border border-rose-500/40 text-xs font-semibold text-rose-300 cursor-pointer"
          >
            Lock Super Admin Status
          </button>
        </div>
      </div>
    </div>
  );
}
