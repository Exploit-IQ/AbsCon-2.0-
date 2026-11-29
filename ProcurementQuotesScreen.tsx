import React, { useState } from "react";
import { Award, CheckCircle2, Plus, Search, ShieldCheck, Trash2, Truck, X } from "lucide-react";
import type { MaterialEquipment, VendorQuote } from "../types";
import { StatusIndicator, formatUSD } from "./EngineeringPrimitives";

interface ProcurementQuotesScreenProps {
  materials: MaterialEquipment[];
  quotes: VendorQuote[];
  initialSubTab?: string;
  isSuperAdmin?: boolean;
  onAddMaterial: (item: MaterialEquipment) => void;
  onDeleteMaterial?: (id: string) => void;
  onAwardQuote: (quoteId: string) => void;
}

export function ProcurementQuotesScreen({
  materials,
  quotes,
  initialSubTab,
  isSuperAdmin = false,
  onAddMaterial,
  onDeleteMaterial,
  onAwardQuote,
}: ProcurementQuotesScreenProps) {
  const [subTab, setSubTab] = useState<"materials" | "quotes">(
    initialSubTab === "quotes" ? "quotes" : "materials"
  );
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add material state
  const [tag, setTag] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] =
    useState<MaterialEquipment["category"]>("HVAC Chiller / RTU");
  const [spec, setSpec] = useState("");
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState("EA");
  const [price, setPrice] = useState("45000");
  const [leadWeeks, setLeadWeeks] = useState("6");

  const filteredMaterials = materials.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.tag.toLowerCase().includes(search.toLowerCase()) ||
      m.spec.toLowerCase().includes(search.toLowerCase());
    const matchesCat = categoryFilter === "All" || m.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const filteredQuotes = quotes.filter(
    (q) =>
      q.vendorName.toLowerCase().includes(search.toLowerCase()) ||
      q.itemName.toLowerCase().includes(search.toLowerCase()) ||
      q.rfqNumber.toLowerCase().includes(search.toLowerCase())
  );

  const totalInventoryValue = materials.reduce((s, m) => s + m.quantity * m.unitPrice, 0);
  const awardedSpend = quotes.filter((q) => q.awarded).reduce((s, q) => s + q.quotedTotal, 0);

  const handleCreateMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tag.trim() || !name.trim()) return;
    onAddMaterial({
      id: `mat-${Date.now()}`,
      tag: tag.trim().toUpperCase(),
      name: name.trim(),
      category,
      spec: spec.trim() || "Commercial Grade Spec",
      quantity: Math.max(1, Number(qty) || 1),
      unit: unit.trim().toUpperCase() || "EA",
      unitPrice: Math.max(0, Number(price) || 0),
      leadTimeWeeks: Math.max(1, Number(leadWeeks) || 4),
      stockStatus: "On Order",
    });
    setTag("");
    setName("");
    setSpec("");
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00D2FF]">Supply Chain & Procurement</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            {subTab === "materials" ? "Materials & Equipment" : "Vendor Quotes & RFQs"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-lg bg-[#091122] border border-[#00D2FF]/25">
            <button
              type="button"
              onClick={() => setSubTab("materials")}
              className={`min-h-[40px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === "materials"
                  ? "bg-[#192233] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Equipment ({materials.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("quotes")}
              className={`min-h-[40px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === "quotes"
                  ? "bg-[#192233] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Vendor Quotes ({quotes.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="min-h-[44px] px-4 rounded-lg bg-[#F5B041] hover:bg-[#FBBF24] text-[#07090D] font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Equipment</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-4">
          <p className="text-xs text-slate-400">Scheduled Asset Value</p>
          <p className="font-mono-tech text-lg sm:text-xl font-bold text-white mt-1 tabular-nums">
            {formatUSD(totalInventoryValue)}
          </p>
        </div>
        <div className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-4">
          <p className="text-xs text-slate-400">Awarded Vendor RFQs</p>
          <p className="font-mono-tech text-lg sm:text-xl font-bold text-[#F5B041] mt-1 tabular-nums">
            {formatUSD(awardedSpend)}
          </p>
        </div>
        <div className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-4">
          <p className="text-xs text-slate-400">Items In Yard</p>
          <p className="font-mono-tech text-lg sm:text-xl font-bold text-[#00D2FF] mt-1 tabular-nums">
            {materials.filter((m) => m.stockStatus === "In Yard").length} Packages
          </p>
        </div>
        <div className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-4">
          <p className="text-xs text-slate-400">Max Lead Time</p>
          <p className="font-mono-tech text-lg sm:text-xl font-bold text-white mt-1 tabular-nums">
            {Math.max(...materials.map((m) => m.leadTimeWeeks))} Weeks
          </p>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              subTab === "materials"
                ? "Search tag, equipment model, or engineering spec..."
                : "Search vendor, RFQ number, or equipment tag..."
            }
            className="w-full min-h-[44px] pl-10 pr-4 rounded-lg bg-[#091122] border border-[#00D2FF]/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D2FF]"
          />
        </div>
        {subTab === "materials" && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[44px] px-3.5 rounded-lg bg-[#091122] border border-[#00D2FF]/25 text-sm text-white"
          >
            <option value="All">All Trades</option>
            <option value="HVAC Chiller / RTU">HVAC Chiller / RTU</option>
            <option value="Structural Steel">Structural Steel</option>
            <option value="Hydronic Piping">Hydronic Piping</option>
            <option value="Switchgear">Switchgear</option>
          </select>
        )}
      </div>

      {/* MATERIALS & EQUIPMENT */}
      {subTab === "materials" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMaterials.map((item) => (
            <div
              key={item.id}
              className="bg-[#091122] border border-[#00D2FF]/25 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-xs text-[#00D2FF]">
                    {item.tag} · {item.category}
                  </span>
                  <StatusIndicator status={item.stockStatus} />
                </div>
                <h3 className="font-display text-lg font-semibold text-white">{item.name}</h3>
                <p className="text-xs text-slate-400">{item.spec}</p>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/8 text-xs">
                <div>
                  <span className="text-slate-400 block">Quantity</span>
                  <span className="font-mono-tech text-sm font-semibold text-white tabular-nums">
                    {item.quantity.toLocaleString()} {item.unit}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Lead Time</span>
                  <span className="font-mono-tech text-sm font-semibold text-[#00D2FF] tabular-nums">
                    {item.leadTimeWeeks} wks
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block">Extended Total</span>
                  <span className="font-mono-tech text-sm font-semibold text-[#F5B041] tabular-nums">
                    {formatUSD(item.quantity * item.unitPrice)}
                  </span>
                </div>
              </div>

              {isSuperAdmin && (
                <div className="flex justify-end pt-2 border-t border-white/8">
                  <button
                    type="button"
                    onClick={() => onDeleteMaterial?.(item.id)}
                    className="min-h-[34px] px-3 rounded bg-rose-950/50 hover:bg-rose-950/80 border border-rose-500/40 text-xs font-medium text-rose-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Item</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* VENDOR QUOTES MATRIX */}
      {subTab === "quotes" && (
        <div className="space-y-3">
          {filteredQuotes.map((quote) => (
            <div
              key={quote.id}
              className={`bg-[#091122] border rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                quote.awarded ? "border-[#F5B041]/45" : "border-[#00D2FF]/25"
              }`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-tech text-[#00D2FF]">{quote.rfqNumber}</span>
                  <span className="text-slate-600">·</span>
                  <span className="font-mono-tech text-slate-300">{quote.itemTag}</span>
                  <span className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#00D2FF]" />
                    {quote.compliance}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-white">{quote.vendorName}</h3>
                <p className="text-sm text-slate-300">{quote.itemName}</p>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between md:justify-end gap-5 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-white/8">
                <div className="flex items-center gap-5 text-xs">
                  <div>
                    <span className="text-slate-400 block">Delivery</span>
                    <span className="font-mono-tech text-sm font-semibold text-white inline-flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-slate-400" />
                      {quote.leadTimeWeeks} wks
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Warranty</span>
                    <span className="font-mono-tech text-sm font-semibold text-white">
                      {quote.warrantyYears} yrs
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block">Quoted Bid</span>
                    <span className="font-mono-tech text-base font-bold text-white tabular-nums">
                      {formatUSD(quote.quotedTotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onAwardQuote(quote.id)}
                  className={`min-h-[44px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    quote.awarded
                      ? "bg-[#F5B041] text-[#07090D]"
                      : "bg-[#151D2B] hover:bg-[#1E293B] border border-white/12 text-white"
                  }`}
                >
                  {quote.awarded ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Awarded</span>
                    </>
                  ) : (
                    <>
                      <Award className="w-4 h-4 text-[#F5B041]" />
                      <span>Award Bid</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Equipment Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#091122] border border-white/12 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">Schedule Equipment</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateMaterial} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Equipment Tag</label>
                  <input
                    required
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    placeholder="AHU-04"
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MaterialEquipment["category"])}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                  >
                    <option value="HVAC Chiller / RTU">HVAC Chiller / RTU</option>
                    <option value="Structural Steel">Structural Steel</option>
                    <option value="Hydronic Piping">Hydronic Piping</option>
                    <option value="Switchgear">Switchgear</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Equipment / Material Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Custom Air Handling Unit 45,000 CFM"
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Technical Spec</label>
                <input
                  value={spec}
                  onChange={(e) => setSpec(e.target.value)}
                  placeholder="480V VFD · Dual Energy Recovery Wheel"
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Qty</label>
                  <input
                    type="number"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Unit Cost ($)</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Lead (Wks)</label>
                  <input
                    type="number"
                    value={leadWeeks}
                    onChange={(e) => setLeadWeeks(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#07090D] border border-white/12 text-sm text-white font-mono-tech"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-lg bg-[#F5B041] text-[#07090D] font-semibold text-sm cursor-pointer"
              >
                Add to Schedule
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
