import { apiUrl } from "@/src/lib/api";
import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  Globe,
  RefreshCw,
  Smartphone,
  Upload,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

export interface NetworkInfoResponse {
  port: number;
  hostname: string;
  primaryLanUrl: string;
  localUrls: Array<{ name: string; address: string; url: string }>;
  hostedUrl: string;
  serverTime: string;
}

interface WifiConnectModalProps {
  open: boolean;
  onClose: () => void;
  syncRoom: string;
  onChangeSyncRoom: (room: string) => void;
  autoSyncEnabled: boolean;
  onToggleAutoSync: () => void;
  lastSyncedAt: string | null;
  lastSyncRevision: number;
  lastSyncedBy: string | null;
  isSyncing: boolean;
  onPushToWifi: () => Promise<void>;
  onPullFromWifi: () => Promise<void>;
}

export function WifiConnectModal({
  open,
  onClose,
  syncRoom,
  onChangeSyncRoom,
  autoSyncEnabled,
  onToggleAutoSync,
  lastSyncedAt,
  lastSyncRevision,
  lastSyncedBy,
  isSyncing,
  onPushToWifi,
  onPullFromWifi,
}: WifiConnectModalProps) {
  const [netInfo, setNetInfo] = useState<NetworkInfoResponse | null>(null);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [linkMode, setLinkMode] = useState<"lan" | "cloud">("lan");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [syncMessage, setSyncMessage] = useState<string>("");

  const activeUrl =
    linkMode === "lan"
      ? netInfo?.primaryLanUrl ||
        (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000")
      : netInfo?.hostedUrl ||
        (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");

  const fetchNetworkStatus = async () => {
    const start = performance.now();
    try {
      const res = await fetch(apiUrl("api/network/info"));
      if (res.ok) {
        const data: NetworkInfoResponse = await res.json();
        setNetInfo(data);
        setPingMs(Math.round(performance.now() - start));
        // Default to cloud link if LAN IP is only localhost
        if (data.localUrls.length === 0 && data.hostedUrl) {
          setLinkMode("cloud");
        }
      }
    } catch {
      setPingMs(null);
    }
  };

  useEffect(() => {
    if (!open) return;
    fetchNetworkStatus();
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !activeUrl) return;
    QRCode.toDataURL(activeUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: "#040812",
        light: "#E6F6FF",
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(""));
  }, [open, activeUrl]);

  if (!open) return null;

  const navConn =
    typeof navigator !== "undefined"
      ? (navigator as unknown as {
          connection?: { effectiveType?: string; downlink?: number; type?: string };
        }).connection
      : undefined;

  const handleCopy = () => {
    navigator.clipboard?.writeText(activeUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  const handlePush = async () => {
    await onPushToWifi();
    setSyncMessage("Pushed active projects, estimates & RFIs to WiFi Hub.");
    setTimeout(() => setSyncMessage(""), 3000);
  };

  const handlePull = async () => {
    await onPullFromWifi();
    setSyncMessage("Pulled latest peer snapshot from WiFi Hub.");
    setTimeout(() => setSyncMessage(""), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl hud-panel-gold rounded-2xl p-5 sm:p-6 space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#00D2FF]/25 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#07152D] border border-[#00D2FF]/60 flex items-center justify-center shadow-[0_0_20px_rgba(0,210,255,0.3)]">
              {online ? (
                <Wifi className="w-5 h-5 text-[#00D2FF]" />
              ) : (
                <WifiOff className="w-5 h-5 text-rose-400" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-widest text-[#E6C57B]">
                LOCAL WIFI LAN & MULTI-DEVICE SYNC HUB
              </p>
              <h2 className="lettering-chrome text-xl sm:text-2xl font-extrabold mt-0.5">
                Connect Through WiFi
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close WiFi connect modal"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Network Telemetry Diagnostics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-[#040812] border border-[#00D2FF]/25">
            <p className="text-[11px] text-slate-400">Link Status</p>
            <p
              className={`font-mono-tech text-sm font-bold mt-0.5 ${
                online ? "text-[#00D2FF]" : "text-rose-400"
              }`}
            >
              {online ? "ONLINE" : "OFFLINE"}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#040812] border border-[#00D2FF]/25">
            <p className="text-[11px] text-slate-400">Adapter / Type</p>
            <p className="font-mono-tech text-sm font-bold text-white mt-0.5 uppercase">
              {navConn?.type || navConn?.effectiveType || "WIFI / LAN"}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#040812] border border-[#00D2FF]/25">
            <p className="text-[11px] text-slate-400">Server Ping</p>
            <p className="font-mono-tech text-sm font-bold text-[#E6C57B] mt-0.5">
              {pingMs !== null ? `${pingMs} ms` : "Checking"}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#040812] border border-[#00D2FF]/25">
            <p className="text-[11px] text-slate-400">Sync Revision</p>
            <p className="font-mono-tech text-sm font-bold text-emerald-400 mt-0.5">
              REV #{lastSyncRevision}
            </p>
          </div>
        </div>

        {/* QR Code + WiFi LAN URL Pairing */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center hud-panel rounded-xl p-4">
          <div className="sm:col-span-5 flex flex-col items-center gap-2">
            <div className="p-2.5 rounded-xl bg-[#E6F6FF] border-2 border-[#00D2FF] shadow-[0_0_24px_rgba(0,210,255,0.35)]">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Scan QR code to connect device over WiFi"
                  className="w-40 h-40 block"
                />
              ) : (
                <div className="w-40 h-40 flex items-center justify-center text-xs text-slate-800">
                  Generating QR...
                </div>
              )}
            </div>
            <p className="text-[11px] text-center text-slate-300 flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-[#00D2FF]" />
              <span>Scan with Android / iPhone camera on WiFi</span>
            </p>
          </div>

          <div className="sm:col-span-7 space-y-3">
            <div className="inline-flex p-0.5 rounded-lg bg-[#040812] border border-[#00D2FF]/30 w-full">
              <button
                type="button"
                onClick={() => setLinkMode("lan")}
                className={`flex-1 min-h-[36px] px-2.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  linkMode === "lan"
                    ? "bg-[#112546] text-[#00D2FF]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                <span>Local WiFi LAN</span>
              </button>
              <button
                type="button"
                onClick={() => setLinkMode("cloud")}
                className={`flex-1 min-h-[36px] px-2.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  linkMode === "cloud"
                    ? "bg-[#112546] text-[#E6C57B]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Cloud WiFi Link</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-300 font-medium block">
                {linkMode === "lan"
                  ? "Local WiFi Network Address (Same Router)"
                  : "Shared Cloud / Field WiFi Address"}
              </label>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={activeUrl}
                  className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/35 font-mono-tech text-xs text-[#00D2FF]"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-[40px] px-3 rounded-lg bg-[#0B1B36] hover:bg-[#132B52] border border-[#E6C57B]/45 text-xs font-semibold text-[#E6C57B] flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            {netInfo && netInfo.localUrls.length > 0 && (
              <div className="text-[11px] text-slate-400 space-y-1">
                <p className="text-[#E6C57B] font-semibold">Detected Host Interfaces:</p>
                <div className="flex flex-wrap gap-1.5">
                  {netInfo.localUrls.map((iface) => (
                    <span
                      key={iface.address}
                      className="font-mono-tech px-2 py-0.5 rounded bg-[#040812] border border-white/10 text-slate-300"
                    >
                      {iface.name}: {iface.address}:{netInfo.port}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Multi-Device WiFi State Sync Controls */}
        <div className="hud-panel rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                WiFi Live Workspace Sync Channel
              </h3>
              <p className="text-xs text-slate-400">
                Share projects, CSI estimates, RFIs & drawings between laptop and mobile on WiFi.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleAutoSync}
              className={`min-h-[34px] px-3 rounded-lg border text-xs font-bold cursor-pointer ${
                autoSyncEnabled
                  ? "bg-[#00D2FF]/20 border-[#00D2FF] text-[#00D2FF]"
                  : "bg-[#040812] border-white/15 text-slate-300"
              }`}
            >
              {autoSyncEnabled ? "Auto-Sync: ON" : "Auto-Sync: OFF"}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={syncRoom}
              onChange={(e) => onChangeSyncRoom(e.target.value)}
              placeholder="WiFi Room ID (e.g. abscon-wifi-hub)"
              className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#040812] border border-[#00D2FF]/35 font-mono-tech text-xs text-white"
            />
            <button
              type="button"
              disabled={isSyncing}
              onClick={handlePush}
              className="min-h-[42px] px-4 rounded-lg bg-gradient-to-r from-[#E6C57B] to-[#F5B041] text-[#040812] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Push to WiFi Hub</span>
            </button>
            <button
              type="button"
              disabled={isSyncing}
              onClick={handlePull}
              className="min-h-[42px] px-4 rounded-lg bg-[#0B1D3B] hover:bg-[#132E5C] border border-[#00D2FF]/50 text-[#00D2FF] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Pull from WiFi Hub</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              {lastSyncedAt
                ? `Last synced ${lastSyncedAt}${lastSyncedBy ? ` by ${lastSyncedBy}` : ""}`
                : "Ready to pair multiple devices on your WiFi network."}
            </span>
            {syncMessage && <span className="text-[#00D2FF] font-semibold">{syncMessage}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
