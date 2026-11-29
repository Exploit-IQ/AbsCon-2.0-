import "dotenv/config";
import express from "express";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import zlib from "zlib";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "4mb" }));

const PORT = Number(process.env.PORT) || 3000;

// Capacitor Android runs from an app-local origin. Permit the packaged client
// to call this API; production deployments should narrow this to trusted origins.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && (origin === "capacitor://localhost" || origin === "https://localhost" || origin === "http://localhost")) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  } else if (!origin) {
    // Native/server-to-server requests may omit Origin.
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Allowed Free-Tier Gemini Models (never deprecated, never paid-only)
const FREE_GEMINI_MODELS = new Set(["gemini-4-hydrogen", "gemini-3.1-flash-lite"]);

function resolveFreeGeminiModel(requested?: unknown): string {
  if (typeof requested === "string" && FREE_GEMINI_MODELS.has(requested)) {
    return requested;
  }
  return "gemini-4-hydrogen";
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// ============================================================================
// WIFI / LAN NETWORK DISCOVERY & MULTI-DEVICE SYNC HUB
// ============================================================================
interface WifiSyncRecord {
  revision: number;
  updatedAt: string;
  updatedBy: string;
  payload: Record<string, unknown> | null;
}

const wifiSyncRooms = new Map<string, WifiSyncRecord>();

app.get("/api/network/info", (req, res) => {
  const nets = os.networkInterfaces();
  const interfaces: Array<{ name: string; address: string; url: string; priority: number }> = [];

  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family === "IPv4" && !addr.internal) {
        const isWifiOrLan =
          /wlan|wi-fi|wifi|en0|eth|wlp/i.test(name) ||
          addr.address.startsWith("192.168.") ||
          addr.address.startsWith("10.");
        interfaces.push({
          name,
          address: addr.address,
          url: `http://${addr.address}:${PORT}`,
          priority: isWifiOrLan ? 1 : 2,
        });
      }
    }
  }

  interfaces.sort((a, b) => a.priority - b.priority);

  const reqHost = req.get("host");
  const protocol = req.headers["x-forwarded-proto"] === "https" ? "https" : req.protocol || "http";
  const hostedUrl =
    process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL"
      ? process.env.APP_URL
      : reqHost
      ? `${protocol}://${reqHost}`
      : `http://localhost:${PORT}`;

  return res.json({
    port: PORT,
    hostname: os.hostname(),
    primaryLanUrl: interfaces[0]?.url || `http://localhost:${PORT}`,
    localUrls: interfaces.map((i) => ({ name: i.name, address: i.address, url: i.url })),
    hostedUrl,
    serverTime: new Date().toISOString(),
  });
});

app.get("/api/sync/state", (req, res) => {
  const room = typeof req.query.room === "string" && req.query.room.trim() ? req.query.room.trim() : "abscon-wifi-hub";
  const existing = wifiSyncRooms.get(room) ?? {
    revision: 0,
    updatedAt: new Date().toISOString(),
    updatedBy: "Hub Ready",
    payload: null,
  };
  return res.json({ room, ...existing });
});

app.post("/api/sync/state", (req, res) => {
  const { room = "abscon-wifi-hub", updatedBy = "Connected Device", payload } = req.body ?? {};
  if (!payload || typeof payload !== "object") {
    return res.status(400).json({ error: "Valid workspace state payload is required." });
  }
  const roomKey = typeof room === "string" && room.trim() ? room.trim() : "abscon-wifi-hub";
  const prev = wifiSyncRooms.get(roomKey);
  const next: WifiSyncRecord = {
    revision: (prev?.revision ?? 0) + 1,
    updatedAt: new Date().toISOString(),
    updatedBy: String(updatedBy || "WiFi Peer"),
    payload,
  };
  wifiSyncRooms.set(roomKey, next);
  return res.json({ room: roomKey, ...next });
});

// ============================================================================
// FREE-TIER GEMINI AI STATUS & ENGINEERING INTELLIGENCE ROUTES
// ============================================================================
app.get("/api/ai/status", (_req, res) => {
  const ai = getGeminiClient();
  return res.json({
    connected: Boolean(ai),
    tier: "Free Tier Ready",
    defaultModel: "gemini-4-hydrogen",
    fastModel: "gemini-3.1-flash-lite",
    models: [
      { id: "gemini-4-hydrogen", label: "Gemini Flash (Free Tier)" },
      { id: "gemini-3.1-flash-lite", label: "Gemini Flash-Lite (Fast Free Tier)" },
    ],
  });
});

app.post("/api/ai/assistant", async (req, res) => {
  try {
    const { message, history = [], projectContext = "", model } = req.body ?? {};
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "A valid engineering prompt is required." });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          "Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.",
      });
    }

    const systemInstruction = `You are AbsCon Intelligence, a senior principal construction engineer, mechanical MEP specialist, and AACE-certified cost estimator operating to current 2026 commercial standards.
Ground all engineering and estimating advice in:
- AACE International Cost Estimate Classification (18R-97 / 96R-18 Classes 1–5) & RSMeans Material/Labor/Equipment separation
- CSI MasterFormat 50-division structure (01 General, 03 Concrete, 05 Metals, 23 HVAC, 26 Electrical)
- ASHRAE 90.1-2022, ASHRAE 62.1 ventilation, SMACNA duct seal classes, and AIM Act low-GWP A2L/B1 refrigerants (R-454B, R-514A)
- AISC 360-22 steel design, AWS D1.1 welding, ACI 318-19 concrete, ASME B30.5 rigging, and NEC 2026 electrical compliance.
Format output cleanly with clear headings, concise bullet points, and explicit units (CFM, tons, PSI, kips, hrs, USD, days).
${projectContext ? `\nActive Workspace Context:\n${projectContext}` : ""}`;

    const formattedHistory = Array.isArray(history)
      ? history.slice(-10).map((msg: { role: string; text: string }) => ({
          role: msg.role === "assistant" ? "model" : "user",
          parts: [{ text: String(msg.text ?? "") }],
        }))
      : [];

    const contents = [
      ...formattedHistory,
      { role: "user", parts: [{ text: message }] },
    ];

    let activeModel = resolveFreeGeminiModel(model);
    let response;
    try {
      response = await ai.models.generateContent({
        model: activeModel,
        contents,
        config: { systemInstruction },
      });
    } catch (primaryErr: unknown) {
      const errObj = primaryErr as { status?: number };
      if (activeModel !== "gemini-3.1-flash-lite" && errObj?.status === 429) {
        activeModel = "gemini-3.1-flash-lite";
        response = await ai.models.generateContent({
          model: activeModel,
          contents,
          config: { systemInstruction },
        });
      } else {
        throw primaryErr;
      }
    }

    const text = response.text;
    if (!text) {
      return res.status(502).json({ error: "Empty response received from engineering model." });
    }

    return res.json({ reply: text, modelUsed: activeModel, tier: "Free" });
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    console.error("AI Assistant Error:", errorObj?.message ?? err);
    const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
    return res.status(status).json({
      error: errorObj?.message || "Failed to process engineering query.",
    });
  }
});

app.post("/api/ai/estimate-audit", async (req, res) => {
  try {
    const {
      projectName,
      estimateClass,
      laborRate,
      items,
      directCost,
      indirectsSummary,
      total,
      model,
    } = req.body ?? {};
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          "Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.",
      });
    }

    const prompt = `Perform a 2026 AACE & CSI MasterFormat estimate audit for "${projectName || "Active Project"}":
Estimate Classification: ${estimateClass || "Class 1 · Bid"}
Blended Burdened Craft Labor Rate: $${laborRate || 98}/hr
Direct Cost (Material + Labor + Equipment + Waste): $${directCost}
Indirects / Markups: ${JSON.stringify(indirectsSummary ?? {})}
Total Bid Proposal: $${total}
CSI Line Items:
${JSON.stringify(items ?? [], null, 2)}

Evaluate against modern 2026 commercial standards: check for missing CSI Div 01 general conditions, TAB/Cx commissioning, material escalation/tariff buffers, craft labor productivity, and value-engineering options.`;

    const activeModel = resolveFreeGeminiModel(model);
    const response = await ai.models.generateContent({
      model: activeModel,
      contents: prompt,
      config: {
        systemInstruction:
          "You are a Chief Construction Estimator (AACE CEP) and MEP Value Engineer. Return crisp, grounded 2026 audit findings.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "2-sentence executive AACE/CSI cost assessment." },
            riskFlags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Top 3 scope, labor productivity, escalation, or pricing risk flags.",
            },
            valueEngineering: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Top 3 actionable value-engineering recommendations.",
            },
          },
          required: ["summary", "riskFlags", "valueEngineering"],
        },
      },
    });

    const raw = (response.text ?? "{}").trim();
    const parsed = JSON.parse(raw);
    return res.json(parsed);
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    console.error("Estimate Audit Error:", errorObj?.message ?? err);
    const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
    return res.status(status).json({
      error: errorObj?.message || "Estimate audit failed.",
    });
  }
});

// ============================================================================
// FULL SOURCE CODE & ASSETS EXPORT (.ZIP + SINGLE .TXT CODE BUNDLE)
// ============================================================================
const ROOT_CONFIG_FILES = [
  ".env.example",
  "index.html",
  "metadata.json",
  "package.json",
  "tsconfig.json",
  "vite.config.ts",
  "server.ts",
];

const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".json",
  ".html",
  ".css",
  ".md",
  ".txt",
  ".example",
  ".env",
]);

function walkProjectDir(dirAbs: string, relBase: string, out: Array<{ relPath: string; absPath: string }>) {
  if (!fs.existsSync(dirAbs)) return;
  const items = fs.readdirSync(dirAbs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const item of items) {
    if (item.name === "node_modules" || item.name === "dist" || item.name === ".git") continue;
    const absPath = path.join(dirAbs, item.name);
    const relPath = relBase ? `${relBase}/${item.name}` : item.name;
    if (item.isDirectory()) {
      walkProjectDir(absPath, relPath, out);
    } else if (item.isFile()) {
      out.push({ relPath, absPath });
    }
  }
}

function collectSourceFiles(includeBinaryAssets: boolean): Array<{ name: string; data: Buffer; isText: boolean }> {
  const discovered: Array<{ relPath: string; absPath: string }> = [];
  for (const f of ROOT_CONFIG_FILES) {
    const absPath = path.resolve(__dirname, f);
    if (fs.existsSync(absPath)) {
      discovered.push({ relPath: f, absPath });
    }
  }
  walkProjectDir(path.resolve(__dirname, "src"), "src", discovered);
  if (includeBinaryAssets) {
    walkProjectDir(path.resolve(__dirname, "public"), "public", discovered);
  }

  const guide = `# AbsCon 2.0 — Complete Source Transfer Bundle

## Run Instructions
1. Extract the archive (or recreate each file path listed).
2. Run \`npm install\`
3. Copy \`.env.example\` to \`.env\` and set \`GEMINI_API_KEY\` for AI assistant/audit routes.
4. Start dev server: \`npm run dev\` (serves Express + Vite on http://localhost:3000)
5. Production build: \`npm run build\` then \`npm start\`

## Included Files
${discovered.map((d) => `- ${d.relPath}`).join("\n")}
`;

  const entries: Array<{ name: string; data: Buffer; isText: boolean }> = [
    { name: "CHATGPT_TRANSFER_GUIDE.md", data: Buffer.from(guide, "utf8"), isText: true },
  ];

  for (const item of discovered) {
    const ext = path.extname(item.relPath).toLowerCase();
    const isText = TEXT_EXTENSIONS.has(ext) || item.relPath === ".env.example";
    if (!includeBinaryAssets && !isText) continue;
    entries.push({
      name: item.relPath,
      data: fs.readFileSync(item.absPath),
      isText,
    });
  }

  return entries;
}

function buildZipBuffer(entries: Array<{ name: string; data: Buffer; isText: boolean }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const raw = entry.data;
    const crc = zlib.crc32(raw) >>> 0;

    // Compress text files with deflate; store pre-compressed images (png/jpg) directly
    let method = 0;
    let payload = raw;
    if (entry.isText && raw.length > 64) {
      const deflated = zlib.deflateRawSync(raw, { level: 6 });
      if (deflated.length < raw.length) {
        method = 8;
        payload = deflated;
      }
    }

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central directory signature
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 filename flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

app.get("/api/export/source-bundle.txt", (_req, res) => {
  try {
    const entries = collectSourceFiles(false);
    const sections = entries.map(
      (e) =>
        `${"=".repeat(80)}\nFILE: ${e.name}\n${"=".repeat(80)}\n${e.data.toString("utf8")}\n`
    );
    const textBundle = sections.join("\n");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="abscon-2.0-source-bundle.txt"');
    return res.send(textBundle);
  } catch (err) {
    console.error("Source bundle export failed:", err);
    return res.status(500).json({ error: "Failed to build source text bundle." });
  }
});

app.get("/api/export/source.zip", (_req, res) => {
  try {
    const entries = collectSourceFiles(true);
    const zipBuf = buildZipBuffer(entries);
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", 'attachment; filename="abscon-2.0-source.zip"');
    res.setHeader("Content-Length", String(zipBuf.length));
    return res.send(zipBuf);
  } catch (err) {
    console.error("Source zip export failed:", err);
    return res.status(500).json({ error: "Failed to build source zip archive." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AbsCon 2.0 server running on http://localhost:${PORT}`);
  });
}

startServer();
