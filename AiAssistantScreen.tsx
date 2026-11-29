import { apiUrl } from "@/src/lib/api";
import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Bot, Check, Copy, Loader2, Send, Sparkles, Trash2, User } from "lucide-react";
import { calcEstimateLine } from "../data/engineeringData";
import type { ChatMessage, EstimateItem, Project } from "../types";
import { formatUSD } from "./EngineeringPrimitives";

interface AiAssistantScreenProps {
  projects: Project[];
  estimateItems: EstimateItem[];
  pendingPrompt?: string | null;
  onClearPendingPrompt: () => void;
}

type FreeGeminiModel = "gemini-4-hydrogen" | "gemini-3.1-flash-lite";

export function AiAssistantScreen({
  projects,
  estimateItems,
  pendingPrompt,
  onClearPendingPrompt,
}: AiAssistantScreenProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-ai",
      role: "assistant",
      text: "AbsCon Gemini Flash (Free Tier) ready. Ask about ASHRAE 90.1/62.1 HVAC load checks, AISC 360-22 steel framing, 2026 AACE/CSI MasterFormat takeoff gaps, RFI drafting, or change order cost reviews.",
      timestamp: "Ready",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<FreeGeminiModel>("gemini-4-hydrogen");
  const [aiStatus, setAiStatus] = useState<{ connected: boolean; tier: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(apiUrl("api/ai/status"))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setAiStatus({ connected: Boolean(data.connected), tier: data.tier });
      })
      .catch(() => setAiStatus(null));
  }, []);

  const buildWorkspaceContext = () => {
    const estSubtotal = estimateItems.reduce((s, i) => s + calcEstimateLine(i).lineTotal, 0);
    const projectSummary = projects
      .map(
        (p) =>
          `${p.code} (${p.name}): ${p.discipline}, ${p.progress}% complete, budget ${formatUSD(
            p.budget
          )}, status ${p.status}`
      )
      .join("\n");
    return `Active Projects:\n${projectSummary}\nActive Estimate Direct Subtotal: ${formatUSD(
      estSubtotal
    )} across ${estimateItems.length} CSI line items.`;
  };

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(apiUrl("api/ai/assistant"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.filter((m) => !m.isError),
          projectContext: buildWorkspaceContext(),
          model: selectedModel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to reach AbsCon Gemini AI service.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply,
          timestamp: `${
            data.modelUsed === "gemini-3.1-flash-lite" ? "Flash-Lite Free" : "Gemini Flash Free"
          } · ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
        },
      ]);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text:
            err instanceof Error
              ? err.message
              : "Engineering assistant request failed. Verify GEMINI_API_KEY in Settings > Secrets.",
          timestamp: "Error",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt) {
      sendMessage(pendingPrompt);
      onClearPendingPrompt();
    }
  }, [pendingPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const quickPrompts = [
    "Audit our active projects for critical path schedule risks",
    "Verify CHW pipe diameter and pump GPM for two 1,200-ton chillers at 12°F ΔT",
    "Draft a formal RFI for Level 14 collector beam bolt clearance",
    "List commonly missed CSI Division 23 commissioning & balancing items",
  ];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-14rem)] min-h-[520px] hud-panel rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#00D2FF]/30 flex flex-wrap items-center justify-between gap-3 bg-[#060C1A]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0D1A33] border border-[#E6C57B]/55 flex items-center justify-center shadow-[0_0_18px_rgba(245,176,65,0.25)]">
            <Bot className="w-5 h-5 text-[#E6C57B]" />
          </div>
          <div>
            <h1 className="lettering-chrome text-lg font-extrabold leading-tight">
              Gemini AI Engineering Core
            </h1>
            <p className="text-xs text-[#00D2FF]">
              {aiStatus?.connected === false
                ? "Add GEMINI_API_KEY in Settings > Secrets to connect Free Tier"
                : "Free Tier Attached · Live portfolio & CSI estimate context"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 rounded-lg bg-[#040812] border border-[#00D2FF]/30">
            <button
              type="button"
              onClick={() => setSelectedModel("gemini-4-hydrogen")}
              className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                selectedModel === "gemini-4-hydrogen"
                  ? "bg-[#112546] text-[#00D2FF]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gemini Flash (Free)</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedModel("gemini-3.1-flash-lite")}
              className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                selectedModel === "gemini-3.1-flash-lite"
                  ? "bg-[#112546] text-[#E6C57B]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span>Flash-Lite (Fast Free)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setMessages([
                {
                  id: "reset-ai",
                  role: "assistant",
                  text: "Session cleared. Ready for your next engineering query.",
                  timestamp: "Ready",
                },
              ])
            }
            className="min-h-[36px] px-3 rounded-lg bg-[#0C172B] hover:bg-[#162746] border border-[#00D2FF]/30 text-xs text-slate-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  msg.isError
                    ? "bg-rose-950/60 border border-rose-500/40 text-rose-400"
                    : "bg-[#121F38] border border-[#00D2FF]/35 text-[#E6C57B]"
                }`}
              >
                {msg.isError ? <AlertCircle className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
            )}

            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                msg.role === "user"
                  ? "bg-[#132544] border border-[#00D2FF]/45 text-white"
                  : msg.isError
                  ? "bg-rose-950/35 border border-rose-500/30 text-rose-200"
                  : "bg-[#050A16] border border-[#00D2FF]/25 text-slate-100"
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.text}</div>

              <div className="flex items-center justify-between gap-4 pt-1 text-[11px] text-slate-400">
                <span className="font-mono-tech">{msg.timestamp}</span>
                {msg.role === "assistant" && !msg.isError && (
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.id, msg.text)}
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3 h-3 text-[#F5B041]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {msg.role === "user" && (
              <div className="w-8 h-8 rounded-lg bg-[#192233] border border-[#00D2FF]/30 flex items-center justify-center shrink-0 mt-0.5 text-[#00D2FF]">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <Loader2 className="w-4 h-4 animate-spin text-[#E6C57B]" />
            <span>Querying Gemini Free Tier with active portfolio & CSI specifications...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompts & Input */}
      <div className="p-4 border-t border-[#00D2FF]/25 bg-[#060C1A] space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => sendMessage(qp)}
              className="min-h-[36px] px-3 rounded-lg bg-[#0B152A] hover:bg-[#132544] border border-[#00D2FF]/30 text-xs text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {qp}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Gemini Free AI about HVAC tonnage, pipe sizing, steel, RFIs, or bids..."
            className="flex-1 min-h-[46px] px-4 rounded-lg bg-[#040812] border border-[#00D2FF]/30 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D2FF]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[46px] px-5 rounded-lg bg-gradient-to-r from-[#E6C57B] to-[#F5B041] hover:brightness-110 disabled:opacity-50 text-[#040812] font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
