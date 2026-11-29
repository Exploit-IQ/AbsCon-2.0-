import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Compass } from "lucide-react";
import { PLATFORM_IMAGES } from "../data/engineeringData";

export function formatUSD(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatUSDExact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCompactUSD(value: number): string {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}K`;
  }
  return formatUSD(value);
}

export function AbsConLogo({
  compact = false,
  onSecretTrigger,
}: {
  compact?: boolean;
  onSecretTrigger?: () => void;
}) {
  const tapCountRef = React.useRef(0);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSymbolTap = () => {
    if (!onSecretTrigger) return;
    tapCountRef.current += 1;
    if (timerRef.current) clearTimeout(timerRef.current);
    if (tapCountRef.current >= 13) {
      tapCountRef.current = 0;
      onSecretTrigger();
      return;
    }
    timerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 3000);
  };

  return (
    <div className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 select-none">
      <button
        type="button"
        onClick={handleSymbolTap}
        aria-label="AbsCon symbol"
        className="w-11 h-11 rounded-xl bg-[#050C1B] border border-[#00D2FF]/65 overflow-hidden shrink-0 shadow-[0_0_22px_rgba(0,210,255,0.42)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B041] active:scale-95 transition-transform cursor-pointer"
      >
        <img
          src={PLATFORM_IMAGES.brandCrest}
          alt="AbsCon 2.0 emblem"
          className="w-full h-full object-cover"
        />
      </button>
      {!compact && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className="lettering-brand-wordmark font-normal text-lg sm:text-xl uppercase">
              AbsCon
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="h-[1.5px] w-5 bg-gradient-to-r from-transparent via-[#00D2FF] to-[#E6C57B]" />
            <span className="lettering-gold text-[10px] tracking-[0.2em]">2.0</span>
            <span className="h-[1.5px] w-5 bg-gradient-to-l from-transparent via-[#00D2FF] to-[#E6C57B]" />
          </div>
          <span className="font-tech text-[9px] font-bold tracking-[0.22em] text-[#9BF0FF] uppercase mt-1">
            BUILD SMARTER. WORK SMARTER.
          </span>
        </div>
      )}
    </div>
  );
}

export function ResilientImage({
  src,
  alt,
  className = "",
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`bg-gradient-to-br from-[#0B1528] via-[#060C18] to-[#112240] flex flex-col items-center justify-center p-4 text-center border border-[#00D2FF]/25 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Compass className="w-7 h-7 text-[#00D2FF] mb-2 opacity-80" />
        <span className="text-xs font-medium text-slate-200 max-w-[180px] truncate">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function StatusIndicator({
  status,
}: {
  status:
    | "On Track"
    | "At Risk"
    | "Critical"
    | "Approved"
    | "In Review"
    | "Revise & Resubmit"
    | "Executed"
    | "Submitted"
    | "Draft"
    | "Nominal"
    | "Warning"
    | "In Yard"
    | "Fabrication"
    | "On Order";
}) {
  const isPositive =
    status === "On Track" ||
    status === "Approved" ||
    status === "Executed" ||
    status === "Nominal" ||
    status === "In Yard";

  const isWarning =
    status === "At Risk" ||
    status === "In Review" ||
    status === "Submitted" ||
    status === "Warning" ||
    status === "Fabrication" ||
    status === "On Order";

  if (isPositive) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00D2FF] whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (isWarning) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B041] whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (status === "Draft") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 whitespace-nowrap shrink-0">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
