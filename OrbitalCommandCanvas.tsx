import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { DashboardViewMode, GyroSettings, ModuleMetadata, ScreenId } from "../types";
import { formatCompactUSD } from "./EngineeringPrimitives";

export interface OrbitalLiveMetrics {
  activeProjects: number;
  avgProgress: number;
  totalValue: number;
  openSubmittals: number;
  estimateTotal: number;
  openRfis: number;
  outstandingInvoices: number;
  crewOnSite: number;
}

export type GyroFormation = "wheel" | "sphere" | "helix";

export interface WheelCommandSignal {
  seq: number;
  type: "step" | "focus_index" | "zoom" | "tilt" | "reset" | "pulse";
  value: number;
}

interface OrbitalCommandCanvasProps {
  modules: ModuleMetadata[];
  viewMode: Exclude<DashboardViewMode, "conventional">;
  gyroSettings: GyroSettings;
  metrics: OrbitalLiveMetrics;
  resetCounter: number;
  autoSpin?: boolean;
  formation?: GyroFormation;
  expanded?: boolean;
  wheelCommand?: WheelCommandSignal | null;
  onSelectModule: (id: Exclude<ScreenId, "welcome">) => void;
  onHoverModuleChange?: (mod: ModuleMetadata | null) => void;
  onActiveModuleChange?: (mod: ModuleMetadata, index: number) => void;
  onGyroInteract?: (part: "core" | "outer_gimbal" | "mid_gimbal", label: string | null) => void;
}

// Pre-allocated math helpers outside the render loop (zero GC)
const _targetVec = new THREE.Vector3();

function playGyroDetentTick(pitchBoost = 0) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(620 + pitchBoost * 80, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.038);
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.045);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 120);
  } catch {
    // Audio playback optional if gesture policy blocks
  }
}

function getModuleLiveBadge(id: Exclude<ScreenId, "welcome">, m: OrbitalLiveMetrics): string {
  switch (id) {
    case "dashboard":
      return `${m.avgProgress}% VELOCITY`;
    case "projects":
      return `${m.activeProjects} ACTIVE SITES`;
    case "estimating":
      return `${formatCompactUSD(m.estimateTotal)} EST`;
    case "project_management":
      return `${m.openRfis} OPEN RFIS`;
    case "plans":
      return `${m.openSubmittals} SUBMITTALS`;
    case "engineering":
      return "6 CALCS + AI";
    case "contractor_tools":
      return "FIELD JHA READY";
    case "materials":
      return "5 PACKAGES";
    case "workforce":
      return `${m.crewOnSite} CREW ON SITE`;
    case "financial":
      return `${formatCompactUSD(m.outstandingInvoices)} AR`;
    case "analytics":
      return `${formatCompactUSD(m.totalValue)} VALUE`;
    case "documents":
      return "AIA & COIS";
    case "client_portal":
      return "OWNER FEED";
    case "settings":
      return "4D GYRO & HUD";
  }
}

function drawModuleIcon(
  ctx: CanvasRenderingContext2D,
  iconKey: ModuleMetadata["iconKey"],
  cx: number,
  cy: number,
  accent: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = accent;
  ctx.shadowBlur = 14;

  switch (iconKey) {
    case "command": {
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(-20, 0);
      ctx.moveTo(20, 0);
      ctx.lineTo(42, 0);
      ctx.moveTo(0, -42);
      ctx.lineTo(0, -20);
      ctx.moveTo(0, 20);
      ctx.lineTo(0, 42);
      ctx.stroke();
      break;
    }
    case "projects": {
      // Glowing 3D skyscraper wireframe cluster matching attached image
      const bldgs: [number, number, number, number][] = [
        [-48, -14, 24, 54],
        [-20, -44, 34, 84],
        [18, -28, 28, 68],
      ];
      bldgs.forEach(([x, y, w, h]) => {
        ctx.fillStyle = "rgba(0, 210, 255, 0.14)";
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        ctx.lineWidth = 1.4;
        for (let gx = x + 8; gx < x + w; gx += 8) {
          ctx.beginPath();
          ctx.moveTo(gx, y);
          ctx.lineTo(gx, y + h);
          ctx.stroke();
        }
        for (let gy = y + 12; gy < y + h; gy += 12) {
          ctx.beginPath();
          ctx.moveTo(x, gy);
          ctx.lineTo(x + w, gy);
          ctx.stroke();
        }
        ctx.lineWidth = 3;
      });
      ctx.beginPath();
      ctx.moveTo(-58, 40);
      ctx.lineTo(58, 40);
      ctx.stroke();
      break;
    }
    case "estimating": {
      // Glowing calculator + stacked metallic gold coins matching attached image
      ctx.strokeStyle = "#4EE2FF";
      ctx.fillStyle = "rgba(0, 180, 255, 0.16)";
      ctx.fillRect(-44, -36, 46, 68);
      ctx.strokeRect(-44, -36, 46, 68);
      ctx.strokeRect(-36, -28, 30, 14);
      ctx.fillStyle = "#8DF0FF";
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillRect(-35 + c * 11, -6 + r * 11, 6, 6);
        }
      }
      // Gold coin stack
      const goldGrad = ctx.createLinearGradient(6, -10, 44, 32);
      goldGrad.addColorStop(0, "#FFF1B8");
      goldGrad.addColorStop(0.5, "#F5B041");
      goldGrad.addColorStop(1, "#9A6212");
      ctx.fillStyle = goldGrad;
      ctx.strokeStyle = "#FFE59E";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const cyCoin = 24 - i * 10;
        ctx.beginPath();
        ctx.ellipse(24, cyCoin, 18, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case "manage": {
      // Sculpted metallic champagne-gold hard hat matching attached image
      const hatGrad = ctx.createLinearGradient(-34, -34, 34, 24);
      hatGrad.addColorStop(0, "#FFF4C7");
      hatGrad.addColorStop(0.45, "#E6C57B");
      hatGrad.addColorStop(1, "#8D5B14");
      ctx.fillStyle = hatGrad;
      ctx.strokeStyle = "#FFE7A3";
      ctx.shadowColor = "#F5B041";
      ctx.beginPath();
      ctx.arc(0, 6, 30, Math.PI, 0);
      ctx.lineTo(38, 16);
      ctx.quadraticCurveTo(0, 24, -38, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, -26);
      ctx.lineTo(6, -26);
      ctx.lineTo(8, 8);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "plans": {
      // Angled holographic CAD blueprint sheet
      ctx.save();
      ctx.rotate(-0.18);
      ctx.fillStyle = "rgba(0, 185, 255, 0.14)";
      ctx.fillRect(-42, -28, 84, 56);
      ctx.strokeRect(-42, -28, 84, 56);
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-32, -18, 34, 36);
      ctx.strokeRect(2, -18, 30, 18);
      ctx.beginPath();
      ctx.arc(17, 10, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "engineering": {
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22);
        ctx.lineTo(Math.cos(a) * 33, Math.sin(a) * 33);
        ctx.stroke();
      }
      break;
    }
    case "tools": {
      // Dual contractor silhouettes with gold hard hats matching attached image
      [-18, 18].forEach((ox, idx) => {
        ctx.strokeStyle = idx === 0 ? "#00D2FF" : "#E6C57B";
        ctx.fillStyle = idx === 0 ? "#00D2FF" : "#E6C57B";
        ctx.beginPath();
        ctx.arc(ox, -12, 11, Math.PI, 0);
        ctx.lineTo(ox + 15, -9);
        ctx.lineTo(ox - 15, -9);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ox, -4, 9, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ox, 30, 20, Math.PI, 0);
        ctx.stroke();
      });
      break;
    }
    case "materials": {
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(30, -17);
      ctx.lineTo(30, 17);
      ctx.lineTo(0, 34);
      ctx.lineTo(-30, 17);
      ctx.lineTo(-30, -17);
      ctx.closePath();
      ctx.moveTo(0, -34);
      ctx.lineTo(0, 0);
      ctx.lineTo(30, -17);
      ctx.moveTo(0, 0);
      ctx.lineTo(-30, -17);
      ctx.stroke();
      break;
    }
    case "workforce": {
      ctx.beginPath();
      ctx.arc(-14, -12, 11, 0, Math.PI * 2);
      ctx.arc(16, -9, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-14, 24, 19, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(16, 24, 15, Math.PI, 0);
      ctx.stroke();
      break;
    }
    case "financial": {
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "400 42px Michroma, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("$", 0, 2);
      break;
    }
    case "analytics": {
      // Glowing ascending analytics bars + trend arrow matching attached image
      ctx.fillStyle = "rgba(0, 210, 255, 0.35)";
      ctx.fillRect(-34, 8, 12, 22);
      ctx.fillRect(-14, -2, 12, 32);
      ctx.fillRect(6, -12, 12, 42);
      ctx.fillRect(26, -24, 12, 54);
      ctx.beginPath();
      ctx.moveTo(-40, 32);
      ctx.lineTo(44, 32);
      ctx.moveTo(-34, 2);
      ctx.lineTo(-10, -16);
      ctx.lineTo(8, -8);
      ctx.lineTo(36, -34);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(22, -34);
      ctx.lineTo(36, -34);
      ctx.lineTo(36, -20);
      ctx.stroke();
      break;
    }
    case "documents": {
      ctx.beginPath();
      ctx.moveTo(-22, -30);
      ctx.lineTo(12, -30);
      ctx.lineTo(24, -18);
      ctx.lineTo(24, 30);
      ctx.lineTo(-22, 30);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.lineTo(14, -6);
      ctx.moveTo(-12, 8);
      ctx.lineTo(14, 8);
      ctx.stroke();
      break;
    }
    case "portal": {
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "settings": {
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.setLineDash([9, 7]);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawHexPath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  inset: number
) {
  const x0 = inset;
  const x1 = w - inset;
  const y0 = inset;
  const y1 = h - inset;
  const cx = w / 2;
  const sideY = h * 0.5;
  const topWidthHalf = (w - inset * 2) * 0.34;
  ctx.beginPath();
  ctx.moveTo(cx - topWidthHalf, y0);
  ctx.lineTo(cx + topWidthHalf, y0);
  ctx.lineTo(x1, sideY);
  ctx.lineTo(cx + topWidthHalf, y1);
  ctx.lineTo(cx - topWidthHalf, y1);
  ctx.lineTo(x0, sideY);
  ctx.closePath();
}

function drawPanelToCanvas(
  canvas: HTMLCanvasElement,
  mod: ModuleMetadata,
  badgeText: string
) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);

  ctx.save();
  drawHexPath(ctx, W, H, 8);
  ctx.clip();

  // Translucent dark obsidian-holographic glass interior
  const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.38, 24, W * 0.5, H * 0.5, W * 0.56);
  bgGrad.addColorStop(0, "rgba(12, 42, 86, 0.90)");
  bgGrad.addColorStop(0.55, "rgba(6, 17, 40, 0.94)");
  bgGrad.addColorStop(1, "rgba(3, 8, 20, 0.98)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Blueprint scanlines inside hexagon
  ctx.strokeStyle = "rgba(0, 210, 255, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Holographic icon centered in upper hexagon
  drawModuleIcon(ctx, mod.iconKey, W * 0.5, H * 0.37, mod.accentColor);

  // Sculpted liquid-chrome gradient lettering (Michroma architectural display)
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const titleFontSize = mod.shortTitle.length > 11 ? 26 : mod.shortTitle.length > 8 ? 30 : 34;
  ctx.font = `400 ${titleFontSize}px Michroma, sans-serif`;
  const titleGrad = ctx.createLinearGradient(0, H * 0.61, 0, H * 0.75);
  titleGrad.addColorStop(0, "#FFFFFF");
  titleGrad.addColorStop(0.32, "#D8F1FF");
  titleGrad.addColorStop(0.52, "#6E89AA");
  titleGrad.addColorStop(0.76, "#F5FBFF");
  titleGrad.addColorStop(1, "#A8C3E0");
  ctx.save();
  ctx.shadowColor = "rgba(0, 210, 255, 0.8)";
  ctx.shadowBlur = 16;
  ctx.fillStyle = titleGrad;
  ctx.fillText(mod.shortTitle.toUpperCase(), W * 0.5, H * 0.675);
  ctx.restore();

  // Precision telemetry sub-metric badge (Share Tech Mono + Oxanium)
  ctx.font = "700 16px 'Share Tech Mono', 'Oxanium', monospace";
  ctx.fillStyle = "#FFE08A";
  ctx.fillText(`// ${badgeText}`, W * 0.5, H * 0.815);

  ctx.restore();

  // Outer sculpted chrome + champagne-gold + cyan hexagonal rims
  ctx.save();
  drawHexPath(ctx, W, H, 10);
  const rimGrad = ctx.createLinearGradient(0, 0, W, H);
  rimGrad.addColorStop(0, "#DCE7F5");
  rimGrad.addColorStop(0.35, "#E6C57B");
  rimGrad.addColorStop(0.68, "#00D2FF");
  rimGrad.addColorStop(1, "#E6C57B");
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 7;
  ctx.shadowColor = mod.accentColor;
  ctx.shadowBlur = 18;
  ctx.stroke();

  drawHexPath(ctx, W, H, 20);
  ctx.strokeStyle = "rgba(0, 210, 255, 0.72)";
  ctx.lineWidth = 2.2;
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.restore();
}

function createAstrolabeDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer vernier degree ticks
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r0 = isMajor ? 415 : 445;
    const r1 = 482;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.strokeStyle = isMajor ? "rgba(230, 197, 123, 0.92)" : "rgba(0, 210, 255, 0.52)";
    ctx.lineWidth = isMajor ? 4.5 : 2;
    ctx.stroke();
  }

  // Concentric calibration rings
  [486, 405, 342].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 1 ? "rgba(230, 197, 123, 0.45)" : "rgba(0, 210, 255, 0.45)";
    ctx.lineWidth = idx === 0 ? 3 : 2;
    if (idx === 2) ctx.setLineDash([18, 12]);
    else ctx.setLineDash([]);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Sacred geometry astrolabe hexagram chords
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let k = 0; k <= 3; k++) {
      const a = (k / 3) * Math.PI * 2 + pass * (Math.PI / 3);
      const px = cx + Math.cos(a) * 392;
      const py = cy + Math.sin(a) * 392;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = pass === 0 ? "rgba(0, 210, 255, 0.28)" : "rgba(230, 197, 123, 0.26)";
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Azimuth degree numerals in Share Tech Mono
  ctx.font = "400 22px 'Share Tech Mono', monospace";
  ctx.fillStyle = "rgba(184, 245, 255, 0.82)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let deg = 0; deg < 360; deg += 30) {
    const a = (deg * Math.PI) / 180;
    const rx = cx + Math.cos(a) * 368;
    const ry = cy + Math.sin(a) * 368;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(`${String(deg).padStart(3, "0")}°`, 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createPanelCanvasTexture(
  mod: ModuleMetadata,
  badgeText: string,
  maxAnisotropy: number
): { texture: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 440;
  drawPanelToCanvas(canvas, mod, badgeText);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;

  const redraw = () => {
    drawPanelToCanvas(canvas, mod, badgeText);
    texture.needsUpdate = true;
  };
  return { texture, redraw };
}

function createHexPanelFrameGeometry(): THREE.ExtrudeGeometry {
  const w = 1.24;
  const h = 0.85;
  const topW = w * 0.62;
  const shape = new THREE.Shape();
  shape.moveTo(-topW, h);
  shape.lineTo(topW, h);
  shape.lineTo(w, 0);
  shape.lineTo(topW, -h);
  shape.lineTo(-topW, -h);
  shape.lineTo(-w, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.028,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function buildOrbitalPedestal(): {
  group: THREE.Group;
  ringSpinners: THREE.Object3D[];
} {
  const group = new THREE.Group();
  const ringSpinners: THREE.Object3D[] = [];
  group.position.y = -2.04;

  const darkMetalMat = new THREE.MeshPhysicalMaterial({
    color: 0x091326,
    metalness: 0.9,
    roughness: 0.22,
    clearcoat: 0.8,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce7f5,
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 1.0,
    iridescence: 0.45,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6c57b,
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.9,
    emissive: 0x4b3309,
    emissiveIntensity: 0.42,
  });
  const cyanGlowMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.92,
  });

  // 4 Stepped concentric obsidian/chrome pedestal tiers
  const outerBase = new THREE.Mesh(new THREE.CylinderGeometry(4.22, 4.55, 0.13, 72), darkMetalMat);
  group.add(outerBase);

  const midBase = new THREE.Mesh(new THREE.CylinderGeometry(3.52, 3.74, 0.16, 72), darkMetalMat);
  midBase.position.y = 0.08;
  group.add(midBase);

  const innerBase = new THREE.Mesh(new THREE.CylinderGeometry(2.82, 3.02, 0.2, 64), darkMetalMat);
  innerBase.position.y = 0.14;
  group.add(innerBase);

  // Glowing cyan plasma pedestal rings
  [4.32, 3.82, 3.22, 2.66].forEach((rad, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(rad, i === 0 ? 0.042 : 0.026, 12, 108),
      cyanGlowMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08 + i * 0.045;
    group.add(ring);
  });

  // 24 Radial glowing cyan floor spokes via InstancedMesh
  const spokeCount = 24;
  const radialBeamGeo = new THREE.BoxGeometry(0.032, 0.018, 1.55);
  const radialSpokes = new THREE.InstancedMesh(radialBeamGeo, cyanGlowMat, spokeCount);
  const d = new THREE.Object3D();
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    d.position.set(Math.sin(a) * 3.45, 0.15, Math.cos(a) * 3.45);
    d.rotation.set(0, a, 0);
    d.updateMatrix();
    radialSpokes.setMatrixAt(i, d.matrix);
  }
  radialSpokes.instanceMatrix.needsUpdate = true;
  radialSpokes.computeBoundingSphere();
  group.add(radialSpokes);

  // 12 Champagne-gold perimeter anchor clamps via InstancedMesh
  const clampCount = 12;
  const clampGeo = new THREE.BoxGeometry(0.24, 0.14, 0.36);
  const clampInst = new THREE.InstancedMesh(clampGeo, goldMat, clampCount);
  for (let i = 0; i < clampCount; i++) {
    const a = (i / clampCount) * Math.PI * 2;
    d.position.set(Math.sin(a) * 4.02, 0.12, Math.cos(a) * 4.02);
    d.rotation.set(0, a, 0);
    d.updateMatrix();
    clampInst.setMatrixAt(i, d.matrix);
  }
  clampInst.instanceMatrix.needsUpdate = true;
  clampInst.computeBoundingSphere();
  group.add(clampInst);

  // Counter-rotating segmented champagne-gold & chrome plasma tracks
  const goldTrackA = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(3.62, 0.052, 12, 26, Math.PI / 4.4),
      goldMat
    );
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = (i * Math.PI) / 3;
    arc.position.y = 0.14;
    goldTrackA.add(arc);
  }
  group.add(goldTrackA);
  ringSpinners.push(goldTrackA);

  const chromeTrackB = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(2.98, 0.038, 10, 22, Math.PI / 6.2),
      chromeMat
    );
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = (i * Math.PI) / 4 + 0.18;
    arc.position.y = 0.2;
    chromeTrackB.add(arc);
  }
  group.add(chromeTrackB);
  ringSpinners.push(chromeTrackB);

  return { group, ringSpinners };
}

function buildHolographicCityGroup(): {
  group: THREE.Group;
  cranes: THREE.Object3D[];
} {
  const group = new THREE.Group();
  const cranes: THREE.Object3D[] = [];

  // Base glowing plinth
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x0b162d,
    metalness: 0.85,
    roughness: 0.25,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6c57b,
    metalness: 0.92,
    roughness: 0.18,
  });
  const cyanEdgeMat = new THREE.LineBasicMaterial({
    color: 0x00d2ff,
    transparent: true,
    opacity: 0.85,
  });
  const towerBodyMat = new THREE.MeshStandardMaterial({
    color: 0x07152e,
    metalness: 0.65,
    roughness: 0.3,
    emissive: 0x062952,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.82,
  });

  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.16, 48), plinthMat);
  baseDisc.position.y = -0.92;
  baseDisc.receiveShadow = true;
  group.add(baseDisc);

  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.038, 12, 64), goldTrimMat);
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = -0.84;
  group.add(goldRing);

  // Procedural Philadelphia-inspired skyline towers
  const towers: [number, number, number, number, number][] = [
    [0, 0, 0.42, 2.35, 0.42], // Comcast Tech Center spire
    [-0.58, 0.25, 0.36, 1.95, 0.36], // Liberty One
    [0.54, -0.22, 0.34, 1.78, 0.34], // Liberty Two
    [-1.08, -0.34, 0.38, 1.35, 0.38],
    [1.04, 0.36, 0.36, 1.48, 0.36],
    [-0.45, -0.78, 0.32, 1.18, 0.32],
    [0.42, 0.72, 0.32, 1.26, 0.32],
    [-1.45, 0.35, 0.3, 0.95, 0.3],
    [1.42, -0.45, 0.3, 1.02, 0.3],
    [0.08, -1.12, 0.34, 0.86, 0.34],
    [-0.12, 1.08, 0.32, 0.92, 0.32],
  ];

  towers.forEach(([x, z, w, h, d], idx) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, towerBodyMat);
    mesh.position.set(x, -0.84 + h / 2, z);
    mesh.castShadow = true;
    group.add(mesh);

    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), cyanEdgeMat);
    edges.position.copy(mesh.position);
    group.add(edges);

    // Spire crown on hero towers
    if (idx < 3) {
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(w * 0.36, 0.42, 4),
        idx === 0 ? goldTrimMat : towerBodyMat
      );
      spire.rotation.y = Math.PI / 4;
      spire.position.set(x, -0.84 + h + 0.21, z);
      group.add(spire);
    }
  });

  // Suspension Bridge Span on left flank
  const bridgeGroup = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.22), goldTrimMat);
  deck.position.set(-1.35, -0.48, 1.15);
  deck.rotation.y = 0.42;
  bridgeGroup.add(deck);

  [-0.55, 0.55].forEach((offset) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.16), plinthMat);
    pylon.position.set(offset, 0.28, 0);
    deck.add(pylon);
  });
  group.add(bridgeGroup);

  // Twin articulated tower cranes
  [
    { x: 1.48, z: 0.72, rot: -0.6 },
    { x: -1.32, z: -0.95, rot: 2.1 },
  ].forEach((cfg) => {
    const crane = new THREE.Group();
    crane.position.set(cfg.x, -0.84, cfg.z);

    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.85, 0.08), goldTrimMat);
    mast.position.y = 0.92;
    crane.add(mast);

    const jibPivot = new THREE.Group();
    jibPivot.position.y = 1.84;
    jibPivot.rotation.y = cfg.rot;

    const jib = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.055, 0.07), goldTrimMat);
    jib.position.x = 0.35;
    jibPivot.add(jib);

    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6),
      new THREE.MeshBasicMaterial({ color: 0x00d2ff })
    );
    cable.position.set(0.76, -0.22, 0);
    jibPivot.add(cable);

    crane.add(jibPivot);
    group.add(crane);
    cranes.push(jibPivot);
  });

  return { group, cranes };
}

function buildArchitecturalModelGroup(): {
  group: THREE.Group;
  fans: THREE.Object3D[];
} {
  const group = new THREE.Group();
  const fans: THREE.Object3D[] = [];

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x1a263b,
    metalness: 0.2,
    roughness: 0.78,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xb9cce2,
    metalness: 0.9,
    roughness: 0.24,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6c57b,
    metalness: 0.92,
    roughness: 0.18,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x00b8ff,
    metalness: 0.15,
    roughness: 0.1,
    transparent: true,
    opacity: 0.38,
    emissive: 0x004b7a,
    emissiveIntensity: 0.4,
  });

  // 1. Podium Concrete Pad
  const podium = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 2.2), concreteMat);
  podium.position.y = -0.82;
  podium.receiveShadow = true;
  group.add(podium);

  // 2. Central Concrete Structural Core
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.25, 0.72), concreteMat);
  core.position.y = 0.42;
  core.castShadow = true;
  group.add(core);

  // 3. Multi-story Composite Floor Plates + Curtain Glass Spandrels
  for (let floor = 0; floor < 6; floor++) {
    const y = -0.5 + floor * 0.36;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.055, 1.65), steelMat);
    slab.position.y = y;
    slab.castShadow = true;
    group.add(slab);

    const glassCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.29, 1.56), glassMat);
    glassCurtain.position.y = y + 0.17;
    group.add(glassCurtain);
  }

  // 4. Perimeter Wide-Flange Columns via InstancedMesh
  const colGeo = new THREE.BoxGeometry(0.075, 2.2, 0.075);
  const colPositions: [number, number][] = [];
  for (let ix = -1; ix <= 1; ix++) {
    for (let iz = -1; iz <= 1; iz++) {
      if (ix === 0 && iz === 0) continue;
      colPositions.push([ix * 0.96, iz * 0.76]);
    }
  }
  const colInst = new THREE.InstancedMesh(colGeo, goldMat, colPositions.length);
  const dummy = new THREE.Object3D();
  colPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 0.4, z);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);
  });
  colInst.instanceMatrix.needsUpdate = true;
  colInst.computeBoundingSphere();
  group.add(colInst);

  // 5. Rooftop MEP Chiller Plant & Cooling Fans
  const mechRoofY = -0.5 + 6 * 0.36;
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 1.7), steelMat);
  roofSlab.position.y = mechRoofY;
  group.add(roofSlab);

  [-0.52, 0.52].forEach((x) => {
    const rtu = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.95), concreteMat);
    rtu.position.set(x, mechRoofY + 0.17, 0);
    group.add(rtu);

    const fanBlade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.08), goldMat);
    fanBlade.position.set(x, mechRoofY + 0.33, 0);
    group.add(fanBlade);
    fans.push(fanBlade);
  });

  // Hydronic Supply Header Pipe
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1.4, 12),
    new THREE.MeshStandardMaterial({
      color: 0x00d2ff,
      metalness: 0.7,
      roughness: 0.2,
      emissive: 0x005577,
      emissiveIntensity: 0.6,
    })
  );
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(0, mechRoofY + 0.14, 0.62);
  group.add(pipe);

  return { group, fans };
}

export function OrbitalCommandCanvas({
  modules,
  viewMode,
  gyroSettings,
  metrics,
  resetCounter,
  autoSpin = false,
  formation = "wheel",
  expanded = false,
  wheelCommand,
  onSelectModule,
  onHoverModuleChange,
  onActiveModuleChange,
  onGyroInteract,
}: OrbitalCommandCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<Exclude<ScreenId, "welcome"> | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Mutable refs so React prop changes never tear down WebGL context
  const onSelectRef = useRef(onSelectModule);
  onSelectRef.current = onSelectModule;

  const onHoverRef = useRef(onHoverModuleChange);
  onHoverRef.current = onHoverModuleChange;

  const onActiveChangeRef = useRef(onActiveModuleChange);
  onActiveChangeRef.current = onActiveModuleChange;

  const onGyroInteractRef = useRef(onGyroInteract);
  onGyroInteractRef.current = onGyroInteract;

  const gyroSettingsRef = useRef(gyroSettings);
  gyroSettingsRef.current = gyroSettings;

  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;

  const autoSpinRef = useRef(autoSpin);
  autoSpinRef.current = autoSpin;

  const formationRef = useRef<GyroFormation>(formation);
  formationRef.current = formation;

  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;

  // Exposed imperative refs for switching central model & turning 4D wheel
  const sceneControlRef = useRef<{
    setMode: (mode: Exclude<DashboardViewMode, "conventional">) => void;
    resetView: () => void;
    stepWheel: (steps: number) => void;
    focusIndex: (index: number) => void;
    adjustZoom: (delta: number) => void;
    adjustTilt: (delta: number) => void;
    triggerPulse: () => void;
  } | null>(null);

  useEffect(() => {
    sceneControlRef.current?.setMode(viewMode);
  }, [viewMode]);

  useEffect(() => {
    if (resetCounter > 0) {
      sceneControlRef.current?.resetView();
    }
  }, [resetCounter]);

  useEffect(() => {
    if (!wheelCommand) return;
    const ctrl = sceneControlRef.current;
    if (!ctrl) return;
    if (wheelCommand.type === "step") ctrl.stepWheel(wheelCommand.value);
    else if (wheelCommand.type === "focus_index") ctrl.focusIndex(wheelCommand.value);
    else if (wheelCommand.type === "zoom") ctrl.adjustZoom(wheelCommand.value);
    else if (wheelCommand.type === "tilt") ctrl.adjustTilt(wheelCommand.value);
    else if (wheelCommand.type === "reset") ctrl.resetView();
    else if (wheelCommand.type === "pulse") ctrl.triggerPulse();
  }, [wheelCommand]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Software-WebGL Detection (per Three.js skill directive)
    const isSoftwareGl = (() => {
      const probe = document.createElement("canvas").getContext("webgl2");
      if (!probe) return true;
      const ext = probe.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040812, 0.022);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.5, 11.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", handleContextRestored);

    container.appendChild(renderer.domElement);

    // 2. Studio Environment Map for Metallic Chrome & Champagne-Gold
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3. 3-Point Warm Champagne / Cool Cyan Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x4fc3f7, 0x050a18, 1.0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf6d89c, 2.25);
    keyLight.position.set(7, 10, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x00d2ff, 1.85);
    rimLight.position.set(-8, 4, -7);
    scene.add(rimLight);

    // 4. Subtle Ambient Star/Blueprint Node Dust (InstancedMesh)
    const particleCount = 90;
    const pGeo = new THREE.OctahedronGeometry(0.032, 0);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0x00d2ff,
      transparent: true,
      opacity: 0.45,
    });
    const particles = new THREE.InstancedMesh(pGeo, pMat, particleCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < particleCount; i++) {
      const r = 6.4 + (i % 7) * 0.7;
      const theta = (i * 2.39996) % (Math.PI * 2);
      const y = ((i % 15) - 7) * 0.52;
      dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      dummy.updateMatrix();
      particles.setMatrixAt(i, dummy.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
    particles.computeBoundingSphere();
    scene.add(particles);

    // 5. Central 3D Construction Environment (City vs Architectural Model)
    const centerRoot = new THREE.Group();
    scene.add(centerRoot);

    const { group: cityGroup, cranes } = buildHolographicCityGroup();
    const { group: archGroup, fans } = buildArchitecturalModelGroup();
    centerRoot.add(cityGroup);
    centerRoot.add(archGroup);

    const applyCenterMode = (mode: Exclude<DashboardViewMode, "conventional">) => {
      cityGroup.visible = mode === "holographic_city";
      archGroup.visible = mode === "architectural_model";
    };
    applyCenterMode(viewModeRef.current);

    // 6. Sculpted Armored Multi-Band Gyroscope Exoskeleton (Matching Reference Chrome/Gold/Cyan Sphere)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const gimbalRoot = new THREE.Group();
    scene.add(gimbalRoot);

    const armorObsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d1b36,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 1.0,
      iridescence: 0.65,
      anisotropy: 0.8,
    });
    const chromeRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xdce9f7,
      metalness: 0.95,
      roughness: 0.13,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.78,
      iridescenceIOR: 1.35,
      anisotropy: 0.85,
    });
    const goldRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6c57b,
      metalness: 0.95,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.35,
      anisotropy: 0.82,
      emissive: 0x452d08,
      emissiveIntensity: 0.32,
    });
    const cyanTrackMat = new THREE.MeshBasicMaterial({
      color: 0x00d2ff,
      transparent: true,
      opacity: 0.88,
    });
    const plasmaFilamentMat = new THREE.MeshStandardMaterial({
      color: 0x2ae5ff,
      metalness: 0.35,
      roughness: 0.1,
      emissive: 0x00c2ff,
      emissiveIntensity: 1.45,
      transparent: true,
      opacity: 0.9,
    });

    const trunnionCapGeo = new THREE.OctahedronGeometry(0.13, 0);
    const trunnionPinGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.42, 12);
    const collarGeo = new THREE.BoxGeometry(0.22, 0.24, 0.24);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

    // Composite Outer Meridian Armor Ring (4-part assembly + raycast proxy)
    const outerGimbal = new THREE.Group();
    const outerBand = new THREE.Mesh(new THREE.TorusGeometry(3.52, 0.088, 16, 112), armorObsidianMat);
    outerBand.scale.set(1, 1, 1.8);
    outerGimbal.add(outerBand);
    [-0.085, 0.085].forEach((zOff) => {
      const neonEdge = new THREE.Mesh(new THREE.TorusGeometry(3.58, 0.018, 8, 112), cyanTrackMat);
      neonEdge.position.z = zOff;
      outerGimbal.add(neonEdge);
    });
    for (let s = 0; s < 6; s++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(3.64, 0.036, 12, 28, Math.PI / 4.8),
        goldRingMat
      );
      arc.rotation.z = s * (Math.PI / 3) + 0.14;
      outerGimbal.add(arc);
    }
    [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].forEach((ang) => {
      const jewel = new THREE.Mesh(trunnionCapGeo, goldRingMat);
      jewel.position.set(Math.cos(ang) * 3.52, Math.sin(ang) * 3.52, 0);
      outerGimbal.add(jewel);
    });
    const outerProxyGeo = new THREE.TorusGeometry(3.55, 0.34, 8, 36);
    const outerProxy = new THREE.Mesh(outerProxyGeo, proxyMat);
    outerProxy.layers.set(1);
    outerProxy.userData.gyroPart = "outer_gimbal";
    outerGimbal.add(outerProxy);
    outerGimbal.rotation.x = 0.32;
    gimbalRoot.add(outerGimbal);

    // Composite Mid Equatorial Armor Ring
    const midGimbal = new THREE.Group();
    const midBand = new THREE.Mesh(new THREE.TorusGeometry(3.16, 0.072, 16, 108), chromeRingMat);
    midBand.scale.set(1, 1, 1.55);
    midGimbal.add(midBand);
    const midGoldInlay = new THREE.Mesh(new THREE.TorusGeometry(3.23, 0.028, 10, 108), goldRingMat);
    midGimbal.add(midGoldInlay);
    const midCyanRail = new THREE.Mesh(new THREE.TorusGeometry(3.04, 0.018, 8, 108), cyanTrackMat);
    midGimbal.add(midCyanRail);
    for (let c = 0; c < 8; c++) {
      const ang = (c / 8) * Math.PI * 2;
      const collar = new THREE.Mesh(collarGeo, goldRingMat);
      collar.position.set(Math.cos(ang) * 3.16, Math.sin(ang) * 3.16, 0);
      collar.rotation.z = ang;
      midGimbal.add(collar);
    }
    [0, Math.PI].forEach((ang) => {
      const pin = new THREE.Mesh(trunnionPinGeo, chromeRingMat);
      pin.position.set(Math.cos(ang) * 3.16, Math.sin(ang) * 3.16, 0);
      pin.rotation.z = ang + Math.PI / 2;
      midGimbal.add(pin);
    });
    const midProxyGeo = new THREE.TorusGeometry(3.16, 0.28, 8, 36);
    const midProxy = new THREE.Mesh(midProxyGeo, proxyMat);
    midProxy.layers.set(1);
    midProxy.userData.gyroPart = "mid_gimbal";
    midGimbal.add(midProxy);
    midGimbal.rotation.y = 0.58;
    midGimbal.rotation.x = -0.46;
    gimbalRoot.add(midGimbal);

    // Sweeping Diagonal Orbital Armor Rib Bands (Iconic Reference Silhouette)
    const diagRibA = new THREE.Group();
    const diagA1 = new THREE.Mesh(new THREE.TorusGeometry(3.78, 0.068, 14, 108), chromeRingMat);
    diagA1.scale.set(1, 1, 1.5);
    diagRibA.add(diagA1);
    diagRibA.add(new THREE.Mesh(new THREE.TorusGeometry(3.86, 0.022, 8, 108), cyanTrackMat));
    diagRibA.rotation.set(0.75, 0.42, -0.58);
    gimbalRoot.add(diagRibA);

    const diagRibB = new THREE.Group();
    const diagB1 = new THREE.Mesh(new THREE.TorusGeometry(3.66, 0.056, 14, 108), goldRingMat);
    diagB1.scale.set(1, 1, 1.45);
    diagRibB.add(diagB1);
    diagRibB.add(new THREE.Mesh(new THREE.TorusGeometry(3.56, 0.02, 8, 108), cyanTrackMat));
    diagRibB.rotation.set(-0.68, -0.45, 0.64);
    gimbalRoot.add(diagRibB);

    const innerGimbal = new THREE.Group();
    innerGimbal.add(new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.036, 14, 84), chromeRingMat));
    innerGimbal.rotation.z = 0.65;
    innerGimbal.rotation.x = 0.72;
    gimbalRoot.add(innerGimbal);

    // Interactive Central Core Sphere Proxy (Tap to Pulse 4D Wave & Swap City/Model)
    const coreProxyGeo = new THREE.SphereGeometry(1.72, 14, 12);
    const coreProxy = new THREE.Mesh(coreProxyGeo, proxyMat);
    coreProxy.layers.set(1);
    coreProxy.userData.gyroPart = "core";
    gimbalRoot.add(coreProxy);

    // 4D Stereographic Hyper-Orbit Filaments (Parametric Torus-Harmonic Tubes)
    const makeHyperTube = (p: number, q: number, radMajor: number, radMinor: number, tubeR: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = 96;
      for (let i = 0; i < steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const r = radMajor + radMinor * Math.cos(q * t);
        pts.push(
          new THREE.Vector3(
            r * Math.cos(p * t),
            radMinor * 1.45 * Math.sin(q * t),
            r * Math.sin(p * t)
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      return new THREE.TubeGeometry(curve, 128, tubeR, 8, true);
    };

    const hyperTubeCyanGeo = makeHyperTube(2, 3, 2.55, 0.34, 0.018);
    const hyperRibbonCyan = new THREE.Mesh(hyperTubeCyanGeo, plasmaFilamentMat);
    gimbalRoot.add(hyperRibbonCyan);

    const hyperTubeGoldGeo = makeHyperTube(3, 2, 2.74, 0.28, 0.016);
    const hyperRibbonGold = new THREE.Mesh(hyperTubeGoldGeo, goldRingMat);
    gimbalRoot.add(hyperRibbonGold);

    // Engraved Holographic Astrolabe Calibration Disc
    const astrolabeTex = createAstrolabeDialTexture(maxAniso);
    const astrolabeGeo = new THREE.RingGeometry(2.38, 3.16, 96);
    const astrolabeMat = new THREE.MeshBasicMaterial({
      map: astrolabeTex,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const astrolabeDisc = new THREE.Mesh(astrolabeGeo, astrolabeMat);
    astrolabeDisc.rotation.x = Math.PI / 2;
    astrolabeDisc.position.y = -0.35;
    gimbalRoot.add(astrolabeDisc);

    // 4D Pulse Shockwave Ring
    const pulseRingGeo = new THREE.TorusGeometry(2.8, 0.055, 12, 96);
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRing.rotation.x = Math.PI / 2;
    gimbalRoot.add(pulseRing);

    // 6b. Glowing Circular Stepped Base Pedestal beneath the 4D Gyro
    const { group: pedestalGroup, ringSpinners } = buildOrbitalPedestal();
    scene.add(pedestalGroup);

    // 7. INTERACTIVE 4D GYROSCOPIC WHEEL (Tilter -> Rotor -> Rim, Prism Chevrons, Spokes & 14 Hex Pods)
    const wheelTilter = new THREE.Group();
    wheelTilter.position.y = 0.15;
    scene.add(wheelTilter);

    const wheelRadius = 4.32;
    const lockGateGroup = new THREE.Group();
    lockGateGroup.position.set(0, 0, wheelRadius);
    const gateArcGeo = new THREE.TorusGeometry(1.42, 0.028, 10, 48, Math.PI * 0.82);
    const gateArcTop = new THREE.Mesh(gateArcGeo, goldRingMat);
    gateArcTop.rotation.z = Math.PI * 0.09;
    lockGateGroup.add(gateArcTop);
    const gateArcBottom = new THREE.Mesh(gateArcGeo, cyanTrackMat);
    gateArcBottom.rotation.z = Math.PI * 1.09;
    lockGateGroup.add(gateArcBottom);

    const holoBeamGeo = new THREE.ConeGeometry(1.15, 2.2, 32, 1, true);
    const holoBeamMat = new THREE.MeshBasicMaterial({
      color: 0x00d2ff,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const holoBeam = new THREE.Mesh(holoBeamGeo, holoBeamMat);
    holoBeam.position.y = -1.1;
    lockGateGroup.add(holoBeam);
    wheelTilter.add(lockGateGroup);

    const wheelRotor = new THREE.Group();
    wheelTilter.add(wheelRotor);

    // Precision Gyro Wheel Rim Rings (Anisotropic Titanium Torus + Cyan Plasma Rail + Gold Inner Track)
    const wheelTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x0c1932,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 1.0,
      iridescence: 0.55,
      anisotropy: 0.75,
    });
    const wheelMainRimGeo = new THREE.TorusGeometry(wheelRadius, 0.088, 16, 112);
    const wheelMainRim = new THREE.Mesh(wheelMainRimGeo, wheelTitaniumMat);
    wheelMainRim.rotation.x = Math.PI / 2;
    wheelRotor.add(wheelMainRim);

    const wheelCyanRailGeo = new THREE.TorusGeometry(wheelRadius + 0.075, 0.022, 10, 112);
    const wheelCyanRail = new THREE.Mesh(wheelCyanRailGeo, cyanTrackMat);
    wheelCyanRail.rotation.x = Math.PI / 2;
    wheelRotor.add(wheelCyanRail);

    const wheelInnerTrackGeo = new THREE.TorusGeometry(2.85, 0.034, 12, 96);
    const wheelInnerTrack = new THREE.Mesh(wheelInnerTrackGeo, goldRingMat);
    wheelInnerTrack.rotation.x = Math.PI / 2;
    wheelRotor.add(wheelInnerTrack);

    // 36 Sculpted Chamfered Prism Chevrons around Outer Wheel Perimeter via InstancedMesh
    const chevronShape = new THREE.Shape();
    chevronShape.moveTo(-0.08, -0.05);
    chevronShape.lineTo(0.08, -0.05);
    chevronShape.lineTo(0.045, 0.12);
    chevronShape.lineTo(-0.045, 0.12);
    chevronShape.closePath();
    const toothCount = 36;
    const toothGeo = new THREE.ExtrudeGeometry(chevronShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    toothGeo.center();
    const toothInst = new THREE.InstancedMesh(toothGeo, goldRingMat, toothCount);
    for (let i = 0; i < toothCount; i++) {
      const a = (i / toothCount) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * (wheelRadius + 0.16), 0, Math.cos(a) * (wheelRadius + 0.16));
      dummy.rotation.set(Math.PI / 2, a, 0);
      dummy.updateMatrix();
      toothInst.setMatrixAt(i, dummy.matrix);
    }
    toothInst.instanceMatrix.needsUpdate = true;
    toothInst.computeBoundingSphere();
    wheelRotor.add(toothInst);

    // 56 Luminous Fiber-Optic Photon Energy Nodes orbiting along the wheel track
    const photonCount = 56;
    const photonGeo = new THREE.OctahedronGeometry(0.036, 0);
    const photonInst = new THREE.InstancedMesh(photonGeo, plasmaFilamentMat, photonCount);
    for (let i = 0; i < photonCount; i++) {
      const a = (i / photonCount) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * (wheelRadius - 0.15), 0.04, Math.cos(a) * (wheelRadius - 0.15));
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      photonInst.setMatrixAt(i, dummy.matrix);
    }
    photonInst.instanceMatrix.needsUpdate = true;
    photonInst.computeBoundingSphere();
    wheelRotor.add(photonInst);

    // Beveled Hexagonal Module Panels mounted to Radial Wheel Spokes
    const frameGeo = createHexPanelFrameGeometry();
    const frameRimEdgesGeo = new THREE.EdgesGeometry(frameGeo, 24);
    const frameEdgeMat = new THREE.LineBasicMaterial({
      color: 0x00d2ff,
      transparent: true,
      opacity: 0.72,
    });
    const faceGeo = new THREE.PlaneGeometry(2.38, 1.64);
    const proxyGeo = new THREE.BoxGeometry(2.58, 1.82, 0.36);
    const spokeGeo = new THREE.CylinderGeometry(0.022, 0.032, wheelRadius - 2.82, 8);
    const knuckleGeo = new THREE.OctahedronGeometry(0.11, 0);

    const bezelChromeMat = new THREE.MeshPhysicalMaterial({
      color: 0x16243d,
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 0.8,
      iridescence: 0.45,
    });
    const bezelGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6c57b,
      metalness: 0.94,
      roughness: 0.14,
      clearcoat: 1.0,
      emissive: 0x6b4b12,
      emissiveIntensity: 0.55,
    });

    const disposables: { dispose: () => void }[] = [
      envTex,
      pGeo,
      pMat,
      armorObsidianMat,
      chromeRingMat,
      goldRingMat,
      cyanTrackMat,
      plasmaFilamentMat,
      trunnionCapGeo,
      trunnionPinGeo,
      collarGeo,
      outerProxyGeo,
      midProxyGeo,
      coreProxyGeo,
      hyperTubeCyanGeo,
      hyperTubeGoldGeo,
      astrolabeTex,
      astrolabeGeo,
      astrolabeMat,
      pulseRingGeo,
      pulseRingMat,
      gateArcGeo,
      holoBeamGeo,
      holoBeamMat,
      wheelTitaniumMat,
      wheelMainRimGeo,
      wheelCyanRailGeo,
      wheelInnerTrackGeo,
      toothGeo,
      photonGeo,
      frameGeo,
      frameRimEdgesGeo,
      frameEdgeMat,
      faceGeo,
      proxyGeo,
      proxyMat,
      spokeGeo,
      knuckleGeo,
      bezelChromeMat,
      bezelGoldMat,
    ];

    interface PanelEntry {
      module: ModuleMetadata;
      index: number;
      wheelTheta: number;
      pivot: THREE.Group;
      cardGroup: THREE.Group;
      bezel: THREE.Mesh;
      knuckle: THREE.Mesh;
      spoke: THREE.Mesh;
      faceMat: THREE.MeshBasicMaterial;
      proxy: THREE.Mesh;
    }

    const panelEntries: PanelEntry[] = [];
    const clickProxies: THREE.Object3D[] = [outerProxy, midProxy, coreProxy];
    const textureRedraws: Array<() => void> = [];

    const totalModules = modules.length;
    const stepAngle = (Math.PI * 2) / totalModules;

    modules.forEach((mod, i) => {
      // Negative theta progression so turning CW (increasing wheelAngle) brings next index forward
      const wheelTheta = -i * stepAngle;
      const sx = Math.sin(wheelTheta);
      const cz = Math.cos(wheelTheta);

      // Radial spoke from inner gyro ring to outer wheel pod
      const spoke = new THREE.Mesh(spokeGeo, cyanTrackMat);
      const midR = (2.85 + wheelRadius) * 0.5;
      spoke.position.set(sx * midR, 0, cz * midR);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = Math.atan2(-cz, sx);
      wheelRotor.add(spoke);

      // Bearing knuckle on wheel rim
      const knuckle = new THREE.Mesh(knuckleGeo, goldRingMat);
      knuckle.position.set(sx * wheelRadius, 0, cz * wheelRadius);
      wheelRotor.add(knuckle);

      // Interactive Pod Pivot mounted directly on the turning wheel
      const pivot = new THREE.Group();
      pivot.position.set(sx * wheelRadius, 0, cz * wheelRadius);

      const cardGroup = new THREE.Group();
      const bezel = new THREE.Mesh(frameGeo, bezelChromeMat);
      bezel.castShadow = !isSoftwareGl;
      cardGroup.add(bezel);
      const edgeHighlight = new THREE.LineSegments(frameRimEdgesGeo, frameEdgeMat);
      cardGroup.add(edgeHighlight);

      const { texture: tex, redraw } = createPanelCanvasTexture(
        mod,
        getModuleLiveBadge(mod.id, metrics),
        maxAniso
      );
      disposables.push(tex);
      textureRedraws.push(redraw);
      const faceMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.04,
        opacity: 0.98,
      });
      disposables.push(faceMat);

      const faceMesh = new THREE.Mesh(faceGeo, faceMat);
      faceMesh.position.z = 0.056;
      cardGroup.add(faceMesh);

      const backFace = new THREE.Mesh(faceGeo, faceMat);
      backFace.rotation.y = Math.PI;
      backFace.position.z = -0.056;
      cardGroup.add(backFace);

      // Raycast collision proxy on Layer 1
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.layers.set(1);
      proxy.userData.moduleId = mod.id;
      proxy.userData.moduleIndex = i;
      cardGroup.add(proxy);

      pivot.add(cardGroup);
      wheelRotor.add(pivot);

      clickProxies.push(proxy);
      panelEntries.push({
        module: mod,
        index: i,
        wheelTheta,
        pivot,
        cardGroup,
        bezel,
        knuckle,
        spoke,
        faceMat,
        proxy,
      });
    });

    // 8. 4D Gyro Wheel Physics / Circular Kinematics / Detent State
    let disposed = false;

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) {
          textureRedraws.forEach((fn) => fn());
        }
      });
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let wheelAngle = 0; // Rotor angle around Y axis (0 = Index 0 locked front-center)
    let targetWheelAngle = 0;
    let velWheel = 0;

    let wheelTiltX = 0.44; // 4D plane tilt: 0.16 (flat orbital) -> 1.18 (upright helm wheel)
    let targetTiltX = 0.44;
    let velTiltX = 0;

    let wheelRollZ = 0; // 4D lateral gyro bank
    let targetRollZ = 0;

    let camDistance = 11.8;
    let targetDistance = 11.8;

    let gyroPitch = 0;
    let gyroYaw = 0;
    let targetGyroPitch = 0;
    let targetGyroYaw = 0;

    let hoveredModuleId: Exclude<ScreenId, "welcome"> | null = null;
    let hoveredGyroPart: "core" | "outer_gimbal" | "mid_gimbal" | null = null;
    let grabbedGyroPart: "core" | "outer_gimbal" | "mid_gimbal" | null = null;
    let activeStationIndex = 0;
    let selectedEntry: PanelEntry | null = null;
    let selectProgress = 0;
    let selectTimer: number | null = null;

    // Interactive Gyro Ring Overrides & 4D Pulse Wave State
    let pulseWave = 0;
    let expandFactor = 0;
    let userOuterSpin = 0;
    let velOuterSpin = 0;
    let userMidSpin = 0;
    let velMidSpin = 0;

    const triggerGyroPulse = () => {
      pulseWave = 1.0;
      velOuterSpin += 2.6;
      velMidSpin -= 3.1;
      playGyroDetentTick(1.4);
    };

    const getStationIndexForAngle = (angle: number) => {
      const rawIdx = Math.round(angle / stepAngle);
      return ((rawIdx % totalModules) + totalModules) % totalModules;
    };

    const snapAngleToNearest = (angle: number) => Math.round(angle / stepAngle) * stepAngle;

    const notifyActiveStation = (idx: number, withSound = false) => {
      if (idx !== activeStationIndex) {
        activeStationIndex = idx;
        onActiveChangeRef.current?.(modules[idx], idx);
        if (withSound) {
          playGyroDetentTick((idx % 4) * 0.25);
        }
      }
    };
    onActiveChangeRef.current?.(modules[0], 0);

    // 9. Pointer Circular Wheel Turning, Interactive Gyro Ring Grabbing, Pinch-Zoom & Raycasting
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();

    const activePointers = new Map<number, { x: number; y: number }>();
    let isDragging = false;
    let dragDistancePx = 0;
    let lastX = 0;
    let lastY = 0;
    let lastPinchDist = 0;
    let lastHoverCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    interface RayPickResult {
      moduleId: Exclude<ScreenId, "welcome"> | null;
      gyroPart: "core" | "outer_gimbal" | "mid_gimbal" | null;
    }

    const pickTarget = (clientX: number, clientY: number): RayPickResult => {
      updateNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickProxies, false);
      if (hits.length > 0) {
        for (const h of hits) {
          if (h.object.userData.moduleId) {
            return {
              moduleId: h.object.userData.moduleId as Exclude<ScreenId, "welcome">,
              gyroPart: null,
            };
          }
        }
        const gPart = hits[0].object.userData.gyroPart as
          | "core"
          | "outer_gimbal"
          | "mid_gimbal"
          | undefined;
        if (gPart) {
          return { moduleId: null, gyroPart: gPart };
        }
      }
      return { moduleId: null, gyroPart: null };
    };

    const focusStationIndex = (idx: number, withSound = true) => {
      const targetModAngle = idx * stepAngle;
      let delta = targetModAngle - targetWheelAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      targetWheelAngle += delta;
      velWheel = 0;
      if (withSound) playGyroDetentTick(0.4);
    };

    const triggerSelection = (id: Exclude<ScreenId, "welcome">) => {
      if (selectedEntry) return;
      const entry = panelEntries.find((p) => p.module.id === id);
      if (!entry) return;

      if (gyroSettingsRef.current.reducedMotion) {
        onSelectRef.current(id);
        return;
      }

      selectedEntry = entry;
      entry.bezel.material = bezelGoldMat;
      velWheel = 0;
      velTiltX = 0;

      focusStationIndex(entry.index, true);
      targetTiltX = THREE.MathUtils.clamp(targetTiltX, 0.25, 0.65);

      selectTimer = window.setTimeout(() => {
        onSelectRef.current(id);
      }, 390);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (selectedEntry) return;
      renderer.domElement.setPointerCapture(e.pointerId);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        isDragging = true;
        dragDistancePx = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        velWheel = 0;
        velTiltX = 0;
        const pick = pickTarget(e.clientX, e.clientY);
        grabbedGyroPart = pick.gyroPart;
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const deltaPinch = dist - lastPinchDist;
        lastPinchDist = dist;
        targetDistance = THREE.MathUtils.clamp(targetDistance - deltaPinch * 0.025, 7.6, 16.5);
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();

      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        dragDistancePx += Math.hypot(dx, dy);

        // If grabbing a specific gyro gimbal ring directly, torque that ring interactively!
        if (grabbedGyroPart === "outer_gimbal") {
          userOuterSpin += dx * 0.015;
          velOuterSpin = dx * 0.12;
          targetTiltX = THREE.MathUtils.clamp(targetTiltX + dy * 0.004, 0.1, 1.25);
          return;
        }
        if (grabbedGyroPart === "mid_gimbal") {
          userMidSpin += (dx - dy) * 0.016;
          velMidSpin = (dx - dy) * 0.14;
          return;
        }

        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const rx = e.clientX - cx;
        const ry = e.clientY - cy;
        const r = Math.hypot(rx, ry);

        let dWheel = 0;
        let dTilt = 0;

        if (r > 52) {
          const tx = -ry / r;
          const ty = rx / r;
          const tangentMove = dx * tx + dy * ty;
          const radialMove = dx * (rx / r) + dy * (ry / r);
          dWheel = -(tangentMove / Math.max(r * 0.65, 95)) * 1.15;
          dTilt = (radialMove * (ry >= 0 ? 1 : -1)) * 0.0034;
        } else {
          dWheel = dx * 0.0085;
          dTilt = dy * 0.0055;
        }

        targetWheelAngle += dWheel;
        targetTiltX = THREE.MathUtils.clamp(targetTiltX + dTilt, 0.12, 1.22);
        targetRollZ = THREE.MathUtils.clamp(dx * 0.004, -0.22, 0.22);

        velWheel = THREE.MathUtils.clamp(dWheel * 42, -5.5, 5.5);
        velTiltX = dTilt * 24;

        const nextIdx = getStationIndexForAngle(targetWheelAngle);
        notifyActiveStation(nextIdx, true);
        return;
      }

      if (!gyroSettingsRef.current.enabled || gyroSettingsRef.current.permissionState !== "granted") {
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        const mult = gyroSettingsRef.current.sensitivity * (gyroSettingsRef.current.invertAxes ? -1 : 1);
        targetGyroYaw = nx * 0.45 * mult;
        targetGyroPitch = ny * 0.3 * mult;
      }

      const now = performance.now();
      if (now - lastHoverCheck > 48) {
        lastHoverCheck = now;
        const pick = pickTarget(e.clientX, e.clientY);
        if (pick.moduleId !== hoveredModuleId) {
          hoveredModuleId = pick.moduleId;
          setHoveredId(pick.moduleId);
          const found = pick.moduleId ? modules.find((m) => m.id === pick.moduleId) ?? null : null;
          onHoverRef.current?.(found);
        }
        if (pick.gyroPart !== hoveredGyroPart) {
          hoveredGyroPart = pick.gyroPart;
          const label =
            pick.gyroPart === "core"
              ? "Holographic Core · Tap to Pulse & Switch Model"
              : pick.gyroPart === "outer_gimbal"
              ? "Outer Meridian Gimbal · Drag to torque or tap to morph"
              : pick.gyroPart === "mid_gimbal"
              ? "Equatorial Gyro Band · Drag to spin axis"
              : null;
          onGyroInteractRef.current?.(pick.gyroPart ?? "core", label);
        }
        renderer.domElement.style.cursor = pick.moduleId || pick.gyroPart ? "pointer" : "grab";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0 && isDragging) {
        isDragging = false;
        grabbedGyroPart = null;
        targetRollZ = 0;
        if (dragDistancePx < 9) {
          const pick = pickTarget(e.clientX, e.clientY);
          if (pick.moduleId) {
            triggerSelection(pick.moduleId);
          } else if (pick.gyroPart) {
            triggerGyroPulse();
            onGyroInteractRef.current?.(pick.gyroPart, "__ACTION__");
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey || e.altKey) {
        targetDistance = THREE.MathUtils.clamp(targetDistance + e.deltaY * 0.008, 7.6, 16.5);
      } else {
        const delta = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.0034;
        targetWheelAngle += delta;
        velWheel = delta * 14;
        const nextIdx = getStationIndexForAngle(targetWheelAngle);
        notifyActiveStation(nextIdx, true);
      }
    };

    const onDeviceOrientation = (ev: DeviceOrientationEvent) => {
      const cfg = gyroSettingsRef.current;
      if (!cfg.enabled || cfg.reducedMotion) return;
      const gamma = ev.gamma ?? 0;
      const beta = ev.beta ?? 45;
      const mult = cfg.sensitivity * (cfg.invertAxes ? -1 : 1);
      targetGyroYaw = THREE.MathUtils.clamp((gamma / 45) * 0.65 * mult, -0.75, 0.75);
      targetGyroPitch = THREE.MathUtils.clamp(((beta - 45) / 45) * 0.48 * mult, -0.55, 0.55);
      targetRollZ = THREE.MathUtils.clamp((gamma / 90) * 0.28 * mult, -0.32, 0.32);
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("deviceorientation", onDeviceOrientation);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 340);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    sceneControlRef.current = {
      setMode: applyCenterMode,
      resetView: () => {
        selectedEntry = null;
        selectProgress = 0;
        targetWheelAngle = 0;
        targetTiltX = 0.44;
        targetRollZ = 0;
        targetDistance = 11.8;
        velWheel = 0;
        velTiltX = 0;
        targetGyroPitch = 0;
        targetGyroYaw = 0;
        userOuterSpin = 0;
        userMidSpin = 0;
        notifyActiveStation(0, false);
      },
      stepWheel: (steps: number) => {
        if (selectedEntry) return;
        const currentSnapped = snapAngleToNearest(targetWheelAngle);
        targetWheelAngle = currentSnapped + steps * stepAngle;
        velWheel = 0;
        const nextIdx = getStationIndexForAngle(targetWheelAngle);
        notifyActiveStation(nextIdx, true);
      },
      focusIndex: (index: number) => {
        if (selectedEntry) return;
        focusStationIndex(index, true);
        notifyActiveStation(index, false);
      },
      adjustZoom: (delta: number) => {
        targetDistance = THREE.MathUtils.clamp(targetDistance + delta, 7.6, 16.5);
      },
      adjustTilt: (delta: number) => {
        targetTiltX = THREE.MathUtils.clamp(targetTiltX + delta, 0.12, 1.22);
      },
      triggerPulse: triggerGyroPulse,
    };

    // 10. Main 60 FPS Animation Loop with Software-WebGL Pacing
    const clock = new THREE.Clock();
    let frameId = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const reduced = gyroSettingsRef.current.reducedMotion;
      const mode = formationRef.current;

      if (!isDragging && !selectedEntry) {
        if (Math.abs(velWheel) > 0.015) {
          targetWheelAngle += velWheel * dt;
          velWheel *= Math.exp(-3.4 * dt);
        } else if (autoSpinRef.current && !reduced && !hoveredModuleId) {
          targetWheelAngle += dt * 0.24;
        } else {
          const snapped = snapAngleToNearest(targetWheelAngle);
          targetWheelAngle = THREE.MathUtils.damp(targetWheelAngle, snapped, 7.5, dt);
        }

        if (Math.abs(velTiltX) > 0.005) {
          targetTiltX = THREE.MathUtils.clamp(targetTiltX + velTiltX * dt, 0.12, 1.22);
          velTiltX *= Math.exp(-5.0 * dt);
        }

        const currentIdx = getStationIndexForAngle(targetWheelAngle);
        if (currentIdx !== activeStationIndex) {
          notifyActiveStation(currentIdx, Math.abs(velWheel) > 0.08);
        }
      }

      // Interactive gimbal torque inertia & 4D Pulse Wave decay
      if (Math.abs(velOuterSpin) > 0.005) {
        userOuterSpin += velOuterSpin * dt;
        velOuterSpin *= Math.exp(-2.8 * dt);
      }
      if (Math.abs(velMidSpin) > 0.005) {
        userMidSpin += velMidSpin * dt;
        velMidSpin *= Math.exp(-2.8 * dt);
      }
      if (pulseWave > 0.001) {
        pulseWave = Math.max(0, pulseWave - dt * 1.45);
      }

      expandFactor = THREE.MathUtils.damp(expandFactor, expandedRef.current ? 1 : 0, 6.5, dt);
      const shellBoost = 1 + expandFactor * 0.22 + pulseWave * 0.12;

      // Pulse shockwave ring expansion
      const pProgress = 1 - pulseWave;
      pulseRing.scale.setScalar(1 + pProgress * 1.25);
      pulseRingMat.opacity = pulseWave > 0.01 ? pulseWave * 0.85 : 0;

      // Smooth exponential damping on all 4D wheel & gyro axes
      const dampRate = reduced ? 18 : 8.5;
      wheelAngle = THREE.MathUtils.damp(wheelAngle, targetWheelAngle, dampRate, dt);
      wheelTiltX = THREE.MathUtils.damp(wheelTiltX, targetTiltX, dampRate, dt);
      wheelRollZ = THREE.MathUtils.damp(wheelRollZ, targetRollZ, 6.5, dt);
      camDistance = THREE.MathUtils.damp(camDistance, targetDistance, dampRate, dt);
      gyroYaw = THREE.MathUtils.damp(gyroYaw, targetGyroYaw, 5.5, dt);
      gyroPitch = THREE.MathUtils.damp(gyroPitch, targetGyroPitch, 5.5, dt);

      wheelTilter.rotation.x = mode === "sphere" ? (wheelTiltX - 0.44) * 0.55 + 0.12 : wheelTiltX;
      wheelTilter.rotation.z = wheelRollZ + gyroYaw * 0.22;
      wheelRotor.rotation.y = wheelAngle;

      // Central construction model, interactive armored gimbals, diagonal ribs & hyper-ribbons
      outerGimbal.scale.setScalar(1 + expandFactor * 0.18 + pulseWave * 0.08);
      midGimbal.scale.setScalar(1 + expandFactor * 0.1);
      diagRibA.scale.setScalar(1 + expandFactor * 0.24);
      diagRibB.scale.setScalar(1 + expandFactor * 0.15);

      if (!reduced) {
        centerRoot.rotation.y = elapsed * 0.14 + gyroYaw * 0.25 + pulseWave * 0.8;
        outerGimbal.rotation.y = -wheelAngle * 0.45 - elapsed * 0.18 + userOuterSpin;
        outerGimbal.rotation.x = 0.32 + (wheelTiltX - 0.44) * 0.55;
        midGimbal.rotation.z = wheelAngle * 0.65 + elapsed * 0.26 + userMidSpin;
        innerGimbal.rotation.y = -elapsed * 0.35 + wheelAngle * 0.35;
        diagRibA.rotation.y = 0.42 + elapsed * 0.21 + userOuterSpin * 0.5;
        diagRibB.rotation.y = -0.45 - elapsed * 0.19 - userMidSpin * 0.5;
        hyperRibbonCyan.rotation.y = elapsed * 0.32 + wheelAngle * 0.28;
        hyperRibbonCyan.rotation.x = Math.sin(elapsed * 0.4) * 0.24;
        hyperRibbonGold.rotation.y = -elapsed * 0.24 - wheelAngle * 0.22;
        hyperRibbonGold.rotation.z = Math.cos(elapsed * 0.35) * 0.22;
        astrolabeDisc.rotation.z = -elapsed * 0.12 - wheelAngle * 0.5;
        lockGateGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.04;
        ringSpinners.forEach((r, idx) => {
          r.rotation.y = (idx % 2 === 0 ? -1 : 1) * (elapsed * 0.24 + wheelAngle * 0.2);
        });
        cranes.forEach((c, idx) => {
          c.rotation.y = Math.sin(elapsed * 0.35 + idx * 1.8) * 0.55;
        });
        fans.forEach((f) => {
          f.rotation.y += dt * 5.2;
        });
      }

      // 4D Camera Parallax
      _targetVec.set(gyroYaw * 1.15, 1.45 + gyroPitch * 0.85, camDistance);
      camera.position.lerp(_targetVec, 1 - Math.exp(-6.5 * dt));
      camera.lookAt(0, -0.08, 0);

      if (selectedEntry) {
        selectProgress = Math.min(1, selectProgress + dt * 2.8);
      }

      // 4D Formation Morphing (Wheel / Sphere / Helix) + Harmonic Depth + Active Lock Crown
      for (let i = 0; i < panelEntries.length; i++) {
        const entry = panelEntries[i];
        const isHovered = entry.module.id === hoveredModuleId;
        const isSelected = selectedEntry === entry;
        const worldTheta = entry.wheelTheta + wheelAngle;
        const frontness = Math.cos(worldTheta);
        const isActiveSlot = i === activeStationIndex;

        let targetR = wheelRadius * shellBoost;
        let targetY = 0;

        if (mode === "sphere") {
          const isUpper = i % 2 === 0;
          targetY = (isUpper ? 1.08 : -0.98) * (1 + expandFactor * 0.25);
          targetR = (isUpper ? 4.35 : 4.28) * shellBoost;
        } else if (mode === "helix") {
          const normalized = ((i - activeStationIndex + totalModules) % totalModules) / totalModules;
          targetY = (normalized - 0.5) * 3.1;
          targetR = (3.85 + Math.sin(normalized * Math.PI) * 0.8) * shellBoost;
        } else {
          // Turnable 4D Gyro Wheel with gentle 4D harmonic lift
          const wLift = Math.sin(worldTheta * 2 + (reduced ? 0 : elapsed * 0.8)) * 0.28;
          const frontLift = Math.max(0, frontness) * 0.22;
          targetY = wLift + frontLift;
        }

        const tx = Math.sin(entry.wheelTheta) * targetR;
        const tz = Math.cos(entry.wheelTheta) * targetR;
        entry.pivot.position.x = THREE.MathUtils.damp(entry.pivot.position.x, tx, 9, dt);
        entry.pivot.position.y = THREE.MathUtils.damp(entry.pivot.position.y, targetY, 9, dt);
        entry.pivot.position.z = THREE.MathUtils.damp(entry.pivot.position.z, tz, 9, dt);
        entry.spoke.visible = mode === "wheel" && expandFactor < 0.3;

        entry.pivot.lookAt(camera.position);

        if (isSelected) {
          entry.bezel.material = bezelGoldMat;
          entry.knuckle.material = bezelGoldMat;
          entry.cardGroup.scale.setScalar(
            THREE.MathUtils.damp(entry.cardGroup.scale.x, 1.48, 10, dt)
          );
          entry.cardGroup.position.z = THREE.MathUtils.damp(
            entry.cardGroup.position.z,
            2.15 * selectProgress,
            10,
            dt
          );
          entry.faceMat.opacity = 1;
        } else {
          const highlight = isHovered || isActiveSlot || hoveredGyroPart !== null;
          entry.bezel.material = isHovered || isActiveSlot ? bezelGoldMat : bezelChromeMat;
          entry.knuckle.material = highlight ? bezelGoldMat : goldRingMat;
          const depthScale = 0.78 + (frontness + 1) * 0.16;
          const targetS = isHovered ? 1.24 : isActiveSlot ? 1.18 : depthScale;
          entry.cardGroup.scale.setScalar(
            THREE.MathUtils.damp(entry.cardGroup.scale.x, targetS, 10, dt)
          );
          entry.cardGroup.position.z = THREE.MathUtils.damp(
            entry.cardGroup.position.z,
            isActiveSlot ? 0.36 : 0,
            10,
            dt
          );
          const targetOp = selectedEntry ? 0.22 : frontness < -0.15 ? 0.64 : 0.98;
          entry.faceMat.opacity = THREE.MathUtils.damp(entry.faceMat.opacity, targetOp, 9, dt);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (selectTimer) clearTimeout(selectTimer);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", handleContextRestored);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("deviceorientation", onDeviceOrientation);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modules, metrics]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[420px] sm:min-h-[500px] lg:min-h-[560px] select-none cursor-grab active:cursor-grabbing"
      aria-label="AbsCon 2.0 Interactive 4D Gyroscopic Wheel"
      data-hovered-module={hoveredId || ""}
    >
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#040812]/80 text-xs text-[#00D2FF]">
          Restoring 4D Gyroscopic Wheel context…
        </div>
      )}
    </div>
  );
}
