"use client";

import * as THREE from "three";

/**
 * Deterministic client-only CanvasTexture helpers so 3D chat bubbles, clause plates,
 * checkmarks, and Change Request blocks display razor-sharp printed typography
 * without external assets or React 19 drei <Html> portal issues.
 */
export function createCardLabelTexture(options: {
  bg: string;
  fg: string;
  border?: string;
  text: string;
  subtext?: string;
  check?: boolean;
  dashed?: boolean;
  width?: number;
  height?: number;
}): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const w = options.width ?? 256;
  const h = options.height ?? 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const r = 20;
  ctx.clearRect(0, 0, w, h);

  // Rounded card fill
  ctx.beginPath();
  ctx.moveTo(r, 6);
  ctx.lineTo(w - r, 6);
  ctx.quadraticCurveTo(w - 6, 6, w - 6, r);
  ctx.lineTo(w - 6, h - r);
  ctx.quadraticCurveTo(w - 6, h - 6, w - r, h - 6);
  ctx.lineTo(r, h - 6);
  ctx.quadraticCurveTo(6, h - 6, 6, h - r);
  ctx.lineTo(6, r);
  ctx.quadraticCurveTo(6, 6, r, 6);
  ctx.closePath();

  ctx.fillStyle = options.bg;
  ctx.fill();

  if (options.border) {
    ctx.strokeStyle = options.border;
    ctx.lineWidth = 6;
    if (options.dashed) {
      ctx.setLineDash([16, 12]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Optional crisp checkmark on right/left
  if (options.check) {
    ctx.strokeStyle = options.fg;
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h * 0.52);
    ctx.lineTo(w * 0.72, h * 0.64);
    ctx.lineTo(w * 0.87, h * 0.36);
    ctx.stroke();
  }

  // Main printed text
  ctx.fillStyle = options.fg;
  ctx.textBaseline = "middle";
  ctx.textAlign = options.check ? "left" : "center";
  const fontSize = options.text.length > 14 ? 26 : options.text.length > 8 ? 32 : 46;
  ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
  const tx = options.check ? 28 : w / 2;
  const ty = options.subtext ? h * 0.42 : h * 0.52;
  ctx.fillText(options.text, tx, ty);

  if (options.subtext) {
    ctx.globalAlpha = 0.82;
    ctx.font = `600 18px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText(options.subtext, tx, h * 0.72);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
