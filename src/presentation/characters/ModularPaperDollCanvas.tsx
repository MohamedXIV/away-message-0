import { useEffect, useMemo, useRef } from "react";

import lanternCafeBoothAlbedo from "../../assets/images/lantern_cafe_booth_albedo_1798396749179.jpg";
import maraPortraitSrc from "../../assets/images/mara_cinema_portrait_rgba.png";
import noraNeutralSrc from "../../assets/images/nora_cinema_neutral_rgba.png";
import noraShySrc from "../../assets/images/nora_cinema_shy_rgba.png";
import noraSmileSrc from "../../assets/images/nora_cinema_smile_rgba.png";
import samPortraitSrc from "../../assets/images/sam_cinema_portrait_rgba.png";
import type {
  BodyTypeDefinition,
  CharacterPose,
  ResolvedCharacterVisualState,
  SocketId,
  WardrobeColorChannels,
  WardrobePartDefinition,
} from "../../characters/contracts";
import {
  computeMannequinCageTransform,
  resolveEffectiveRenderMode,
} from "../../characters/semiStylizedRigMath";
import {
  DEFAULT_STUDIO_PHYSICS_CONFIG,
  type StudioGlobalPhysicsConfig,
} from "../../studio/studioStore";
import {
  CharacterPhysicsRig,
  type PhysicsChainPose,
  type PhysicsPoint2D,
} from "../physics/characterPhysicsRig";
import type { TimeOfDayPhase } from "../vn/VnSceneArt";
import {
  createBespokePortraitRuntimeState,
  preloadCharacterBespokeSheet,
  renderBespokeCharacterPortrait,
  type BespokePortraitRuntimeState,
} from "./bespokePortraitRenderer";
import { renderSemiStylizedLayeredPuppet } from "./semiStylizedCompositor";

export interface ModularPaperDollCanvasProps {
  readonly visualState: ResolvedCharacterVisualState;
  readonly physicsConfig?: StudioGlobalPhysicsConfig;
  readonly speaking?: boolean;
  readonly scenePhase?: TimeOfDayPhase;
  readonly seatedBehindCafeTable?: boolean;
  readonly reducedMotion?: boolean;
  readonly showDebugRig?: boolean;
  readonly impulseNonce?: number;
  readonly width?: number;
  readonly height?: number;
  readonly className?: string;
  readonly onClick?: () => void;
}

const BUILTIN_PLATE_MAP: Readonly<Record<string, string>> = {
  plate_nora_neutral: noraNeutralSrc,
  plate_nora_smile: noraSmileSrc,
  plate_nora_shy: noraShySrc,
  plate_mara_default: maraPortraitSrc,
  plate_sam_default: samPortraitSrc,
};

const IMAGE_CACHE = new Map<string, HTMLImageElement>();

function resolvePlateUrl(keyOrUrl: string | null): string | null {
  if (!keyOrUrl) return null;
  return BUILTIN_PLATE_MAP[keyOrUrl] ?? keyOrUrl;
}

function loadImageCached(url: string): Promise<HTMLImageElement> {
  const existing = IMAGE_CACHE.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      IMAGE_CACHE.set(url, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Image load failed: ${url}`));
    img.src = url;
  });
}

function darkenHex(hex: string, factor = 0.72): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#241d1c";
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function lightenHex(hex: string, amount = 0.18): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#f7efe6";
  const r = Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) + (255 - parseInt(clean.slice(0, 2), 16)) * amount));
  const g = Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) + (255 - parseInt(clean.slice(2, 4), 16)) * amount));
  const b = Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) + (255 - parseInt(clean.slice(4, 6), 16)) * amount));
  return `rgb(${r}, ${g}, ${b})`;
}

function resolvePartColors(
  part: WardrobePartDefinition,
  visualState: ResolvedCharacterVisualState,
): WardrobeColorChannels {
  const override = visualState.wardrobe.colorOverrides?.[part.partId];
  const isHair = part.slot === "hair_back" || part.slot === "hair_front";
  if (isHair) {
    return {
      primary: override?.primary ?? visualState.visualDna.hairColorHex,
      secondary: override?.secondary ?? darkenHex(visualState.visualDna.hairColorHex, 0.72),
      accent: override?.accent ?? visualState.visualDna.hairHighlightHex,
    };
  }
  return {
    primary: override?.primary ?? part.defaultColors.primary,
    secondary: override?.secondary ?? part.defaultColors.secondary,
    accent: override?.accent ?? part.defaultColors.accent,
  };
}

function resolveChainColor(
  pose: PhysicsChainPose,
  partColors: ReadonlyMap<string, WardrobeColorChannels>,
  visualState: ResolvedCharacterVisualState,
): { readonly main: string; readonly dark: string; readonly accent: string } {
  if (pose.colorChannel === "hair") {
    const main = visualState.visualDna.hairColorHex;
    return {
      main,
      dark: darkenHex(main, 0.68),
      accent: visualState.visualDna.hairHighlightHex,
    };
  }
  const ownerPart = visualState.resolvedParts.find((part) =>
    part.physicsChains.some((chain) => chain.chainId === pose.chainId),
  );
  const colors = ownerPart
    ? partColors.get(ownerPart.partId) ?? ownerPart.defaultColors
    : { primary: "#8f3434", secondary: "#2f4b44", accent: "#e3c58b" };
  const main =
    pose.colorChannel === "secondary"
      ? colors.secondary
      : pose.colorChannel === "accent"
        ? colors.accent
        : colors.primary;
  return { main, dark: darkenHex(main, 0.68), accent: colors.accent };
}

function drawPhysicsChain(
  ctx: CanvasRenderingContext2D,
  chain: PhysicsChainPose,
  palette: { readonly main: string; readonly dark: string; readonly accent: string },
  elapsedSec: number,
): void {
  if (chain.points.length === 0) return;

  if (chain.renderStyle === "hairpin_glint") {
    const tip = chain.points[chain.points.length - 1] ?? chain.anchor;
    const glint = 0.25 + Math.abs(Math.sin(elapsedSec * 2.4)) * 0.4;
    const grad = ctx.createRadialGradient(tip.x, tip.y, 1, tip.x, tip.y, 14);
    grad.addColorStop(0, `rgba(255, 244, 198, ${glint.toFixed(3)})`);
    grad.addColorStop(1, "rgba(255, 214, 128, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 14, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const spine: PhysicsPoint2D[] = [chain.anchor, ...chain.points];
  const leftEdge: PhysicsPoint2D[] = [];
  const rightEdge: PhysicsPoint2D[] = [];

  for (let i = 0; i < spine.length; i += 1) {
    const curr = spine[i];
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(spine.length - 1, i + 1)];
    if (!curr || !prev || !next) continue;
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.max(0.001, Math.hypot(tx, ty));
    const nx = -ty / len;
    const ny = tx / len;
    const progress = i / Math.max(1, spine.length - 1);
    const halfW = (chain.widthPx * 0.5) * (1 - progress * (1 - chain.taper));
    leftEdge.push({ x: curr.x + nx * halfW, y: curr.y + ny * halfW });
    rightEdge.push({ x: curr.x - nx * halfW, y: curr.y - ny * halfW });
  }

  ctx.save();
  ctx.beginPath();
  const firstL = leftEdge[0];
  if (firstL) ctx.moveTo(firstL.x, firstL.y);
  for (let i = 1; i < leftEdge.length; i += 1) {
    const p = leftEdge[i];
    if (p) ctx.lineTo(p.x, p.y);
  }
  const tip = spine[spine.length - 1];
  if (tip && (chain.renderStyle === "hair_lock" || chain.renderStyle === "ponytail")) {
    ctx.lineTo(tip.x, tip.y + 8);
  }
  for (let i = rightEdge.length - 1; i >= 0; i -= 1) {
    const p = rightEdge[i];
    if (p) ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(
    chain.anchor.x,
    chain.anchor.y,
    tip?.x ?? chain.anchor.x,
    tip?.y ?? chain.anchor.y + 60,
  );
  grad.addColorStop(0, palette.main);
  grad.addColorStop(0.65, palette.main);
  grad.addColorStop(1, palette.dark);
  ctx.fillStyle = grad;
  ctx.fill();

  // Plaid stripes on scarf tail
  if (chain.renderStyle === "scarf_tail") {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.65;
    for (let i = 1; i < spine.length; i += 1) {
      const p = spine[i];
      if (!p) continue;
      ctx.beginPath();
      ctx.moveTo(p.x - chain.widthPx, p.y);
      ctx.lineTo(p.x + chain.widthPx, p.y + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Swinging student ID badge card at the tip of lanyard_charm
  if (chain.renderStyle === "lanyard_charm" && chain.widthPx >= 16 && tip) {
    ctx.fillStyle = "#f4efe4";
    ctx.strokeStyle = "#2b2422";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(tip.x - 13, tip.y - 6, 26, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.accent;
    ctx.fillRect(tip.x - 9, tip.y, 18, 6);
    ctx.fillStyle = "#3a4f66";
    ctx.fillRect(tip.x - 9, tip.y + 10, 12, 10);
  }

  ctx.strokeStyle = "rgba(32, 22, 20, 0.82)";
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Hair highlight streak
  if (
    (chain.renderStyle === "hair_lock" || chain.renderStyle === "ponytail") &&
    spine.length >= 2
  ) {
    ctx.strokeStyle = palette.accent;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = Math.max(1.5, chain.widthPx * 0.14);
    ctx.beginPath();
    ctx.moveTo(spine[0].x, spine[0].y + 8);
    ctx.quadraticCurveTo(
      spine[1].x,
      spine[1].y,
      spine[Math.min(2, spine.length - 1)].x,
      spine[Math.min(2, spine.length - 1)].y,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawBackHairBase(
  ctx: CanvasRenderingContext2D,
  styleKey: string,
  colors: WardrobeColorChannels,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
  headScale: number,
): void {
  const head = sockets.head;
  const crown = sockets.hair_crown;
  const r = 64 * headScale;

  ctx.save();
  const grad = ctx.createLinearGradient(head.x, crown.y - 16, head.x, head.y + 220);
  grad.addColorStop(0, colors.primary);
  grad.addColorStop(0.75, colors.secondary);
  grad.addColorStop(1, darkenHex(colors.primary, 0.56));
  ctx.fillStyle = grad;
  ctx.strokeStyle = "#221817";
  ctx.lineWidth = 2.4;

  ctx.beginPath();
  if (styleKey === "wavy_long") {
    ctx.moveTo(head.x - r * 1.12, head.y - 12);
    ctx.bezierCurveTo(
      head.x - r * 1.45,
      head.y + 80,
      head.x - r * 1.32,
      head.y + 185,
      head.x - r * 0.86,
      head.y + 240,
    );
    ctx.quadraticCurveTo(head.x, head.y + 258, head.x + r * 0.86, head.y + 240);
    ctx.bezierCurveTo(
      head.x + r * 1.32,
      head.y + 185,
      head.x + r * 1.45,
      head.y + 80,
      head.x + r * 1.12,
      head.y - 12,
    );
    ctx.quadraticCurveTo(head.x, crown.y - 36, head.x - r * 1.12, head.y - 12);
  } else if (styleKey === "bob_neat") {
    ctx.moveTo(head.x - r * 1.12, head.y - 14);
    ctx.bezierCurveTo(
      head.x - r * 1.24,
      head.y + 52,
      head.x - r * 1.12,
      head.y + 92,
      head.x - r * 0.68,
      head.y + 106,
    );
    ctx.quadraticCurveTo(head.x, head.y + 114, head.x + r * 0.68, head.y + 106);
    ctx.bezierCurveTo(
      head.x + r * 1.12,
      head.y + 92,
      head.x + r * 1.24,
      head.y + 52,
      head.x + r * 1.12,
      head.y - 14,
    );
    ctx.quadraticCurveTo(head.x, crown.y - 34, head.x - r * 1.12, head.y - 14);
  } else if (styleKey === "high_ponytail" || styleKey === "twin_tails") {
    ctx.ellipse(head.x, head.y + 8, r * 1.06, r * 1.12, 0, 0, Math.PI * 2);
  } else if (styleKey === "messy_shag") {
    ctx.moveTo(head.x - r * 1.08, head.y - 10);
    ctx.lineTo(head.x - r * 1.22, head.y + 55);
    ctx.lineTo(head.x - r * 0.94, head.y + 72);
    ctx.lineTo(head.x - r * 1.06, head.y + 95);
    ctx.quadraticCurveTo(head.x, head.y + 108, head.x + r * 1.06, head.y + 95);
    ctx.lineTo(head.x + r * 0.94, head.y + 72);
    ctx.lineTo(head.x + r * 1.22, head.y + 55);
    ctx.lineTo(head.x + r * 1.08, head.y - 10);
    ctx.quadraticCurveTo(head.x, crown.y - 38, head.x - r * 1.08, head.y - 10);
  } else {
    // short_taper
    ctx.ellipse(head.x, head.y - 4, r * 1.06, r * 1.04, 0, 0, Math.PI * 2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBodyAndArms(
  ctx: CanvasRenderingContext2D,
  bodyType: BodyTypeDefinition,
  pose: CharacterPose,
  skinHex: string,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
  widthScale: number,
  topColors: WardrobeColorChannels,
  outerColors: WardrobeColorChannels | null,
  outerStyle: string,
): void {
  const neck = sockets.neck;
  const torso = sockets.torso;
  const lSh = sockets.left_shoulder;
  const rSh = sockets.right_shoulder;
  const waist = sockets.waist;
  const poseT = bodyType.poseTransforms[pose];
  const skinShadow = darkenHex(skinHex, 0.85);
  const sleeveFill = outerColors && outerStyle !== "none" ? outerColors.primary : topColors.primary;
  const sleeveShadow = darkenHex(sleeveFill, 0.78);

  const neckHalfW = 19 * bodyType.neckWidthRatio * widthScale;
  const waistHalfW = 66 * bodyType.waistWidthRatio * widthScale;
  const hipHalfW = 86 * bodyType.hipWidthRatio * widthScale;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const inkColor = "#2d201d";

  // Arms behind/beside torso based on pose
  const drawArm = (side: "left" | "right", armPose: string) => {
    const sh = side === "left" ? lSh : rSh;
    const dir = side === "left" ? -1 : 1;
    ctx.save();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 1.9;

    const armGrad = ctx.createLinearGradient(sh.x, sh.y, sh.x + dir * 24, waist.y + 90);
    armGrad.addColorStop(0, sleeveFill);
    armGrad.addColorStop(1, sleeveShadow);

    if (armPose === "hip") {
      ctx.fillStyle = armGrad;
      ctx.beginPath();
      ctx.moveTo(sh.x - dir * 8, sh.y + 4);
      ctx.quadraticCurveTo(sh.x + dir * 24, sh.y + 12, sh.x + dir * 50, sh.y + 82);
      ctx.quadraticCurveTo(sh.x + dir * 58, waist.y - 4, waist.x + dir * (waistHalfW - 2), waist.y + 18);
      ctx.lineTo(waist.x + dir * (waistHalfW - 20), waist.y + 4);
      ctx.quadraticCurveTo(sh.x + dir * 26, sh.y + 74, sh.x - dir * 12, sh.y + 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (armPose === "wave" && side === "right") {
      // Graceful outward waving forearm clear of head/ponytail
      ctx.fillStyle = armGrad;
      ctx.beginPath();
      ctx.moveTo(sh.x - 10, sh.y + 4);
      ctx.quadraticCurveTo(sh.x + 34, sh.y + 18, sh.x + 62, sh.y + 38);
      ctx.quadraticCurveTo(sh.x + 92, sh.y + 14, sh.x + 104, sh.y - 54);
      ctx.lineTo(sh.x + 80, sh.y - 60);
      ctx.quadraticCurveTo(sh.x + 68, sh.y - 2, sh.x + 48, sh.y + 14);
      ctx.quadraticCurveTo(sh.x + 22, sh.y + 22, sh.x - 14, sh.y + 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sculpted open waving hand + thumb
      ctx.fillStyle = skinHex;
      ctx.beginPath();
      ctx.ellipse(sh.x + 94, sh.y - 72, 13, 18, 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(sh.x + 81, sh.y - 66, 6, 10, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Smoothly tapered natural hanging sleeve
      ctx.fillStyle = armGrad;
      ctx.beginPath();
      ctx.moveTo(sh.x - dir * 10, sh.y + 2);
      ctx.quadraticCurveTo(sh.x + dir * 20, sh.y + 14, sh.x + dir * 24, sh.y + 82);
      ctx.quadraticCurveTo(sh.x + dir * 24, waist.y + 40, sh.x + dir * 16, waist.y + 92);
      ctx.lineTo(sh.x - dir * 14, waist.y + 92);
      ctx.quadraticCurveTo(sh.x - dir * 10, waist.y + 24, sh.x - dir * 16, sh.y + 32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  drawArm("left", poseT.leftArmPose);
  drawArm("right", poseT.rightArmPose);

  // Graceful sculpted neck & trapezius slope
  ctx.fillStyle = skinHex;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.moveTo(neck.x - neckHalfW * 0.9, neck.y - 34);
  ctx.lineTo(neck.x + neckHalfW * 0.9, neck.y - 34);
  ctx.quadraticCurveTo(neck.x + neckHalfW * 0.94, neck.y + 6, neck.x + neckHalfW * 1.48, neck.y + 28);
  ctx.quadraticCurveTo(neck.x, neck.y + 48, neck.x - neckHalfW * 1.48, neck.y + 28);
  ctx.quadraticCurveTo(neck.x - neckHalfW * 0.94, neck.y + 6, neck.x - neckHalfW * 0.9, neck.y - 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft chin cast shadow + subtle collarbone accents
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.moveTo(neck.x - neckHalfW * 0.9, neck.y - 16);
  ctx.quadraticCurveTo(neck.x, neck.y + 8, neck.x + neckHalfW * 0.9, neck.y - 16);
  ctx.lineTo(neck.x + neckHalfW * 0.9, neck.y - 28);
  ctx.lineTo(neck.x - neckHalfW * 0.9, neck.y - 28);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(neck.x - 24, neck.y + 30);
  ctx.quadraticCurveTo(neck.x - 10, neck.y + 34, neck.x - 4, neck.y + 31);
  ctx.moveTo(neck.x + 24, neck.y + 30);
  ctx.quadraticCurveTo(neck.x + 10, neck.y + 34, neck.x + 4, neck.y + 31);
  ctx.stroke();

  // Anatomically curved torso base
  ctx.fillStyle = skinHex;
  ctx.beginPath();
  ctx.moveTo(lSh.x, lSh.y + 4);
  ctx.quadraticCurveTo(neck.x - 26, neck.y + 18, neck.x, neck.y + 20);
  ctx.quadraticCurveTo(neck.x + 26, neck.y + 18, rSh.x, rSh.y + 4);
  ctx.bezierCurveTo(
    rSh.x + 8,
    torso.y - 12,
    waist.x + waistHalfW * 0.92,
    waist.y - 18,
    waist.x + hipHalfW * 0.95,
    waist.y + 125,
  );
  ctx.lineTo(waist.x - hipHalfW * 0.95, waist.y + 125);
  ctx.bezierCurveTo(
    waist.x - waistHalfW * 0.92,
    waist.y - 18,
    lSh.x - 8,
    torso.y - 12,
    lSh.x,
    lSh.y + 4,
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTopGarment(
  ctx: CanvasRenderingContext2D,
  part: WardrobePartDefinition,
  colors: WardrobeColorChannels,
  bodyType: BodyTypeDefinition,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
  widthScale: number,
): void {
  const neck = sockets.neck;
  const torso = sockets.torso;
  const lSh = sockets.left_shoulder;
  const rSh = sockets.right_shoulder;
  const waist = sockets.waist;
  const waistHalfW = 68 * bodyType.waistWidthRatio * widthScale;
  const hipHalfW = 88 * bodyType.hipWidthRatio * widthScale;

  ctx.save();
  ctx.strokeStyle = "#221817";
  ctx.lineWidth = 2.3;

  const grad = ctx.createLinearGradient(torso.x, lSh.y, torso.x, waist.y + 120);
  grad.addColorStop(0, lightenHex(colors.primary, 0.08));
  grad.addColorStop(0.65, colors.primary);
  grad.addColorStop(1, darkenHex(colors.primary, 0.8));

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(lSh.x - 4, lSh.y);
  ctx.quadraticCurveTo(neck.x, neck.y + 24, rSh.x + 4, rSh.y);
  ctx.bezierCurveTo(
    rSh.x + 8,
    torso.y,
    waist.x + waistHalfW,
    waist.y - 16,
    waist.x + hipHalfW,
    waist.y + 128,
  );
  ctx.lineTo(waist.x - hipHalfW, waist.y + 128);
  ctx.bezierCurveTo(
    waist.x - waistHalfW,
    waist.y - 16,
    lSh.x - 8,
    torso.y,
    lSh.x - 4,
    lSh.y,
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (part.renderStyleKey === "turtleneck") {
    const nw = 23 * bodyType.neckWidthRatio * widthScale;
    ctx.fillStyle = colors.primary;
    ctx.beginPath();
    ctx.roundRect(neck.x - nw, neck.y - 8, nw * 2, 34, 8);
    ctx.fill();
    ctx.stroke();
    // Ribbed knit lines
    ctx.strokeStyle = colors.secondary;
    ctx.lineWidth = 1.4;
    for (let x = -nw + 6; x <= nw - 6; x += 7) {
      ctx.beginPath();
      ctx.moveTo(neck.x + x, neck.y - 4);
      ctx.lineTo(neck.x + x, neck.y + 24);
      ctx.stroke();
    }
  } else if (part.renderStyleKey === "school_shirt_tie") {
    // Crisp collar + tie
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(neck.x - 24, neck.y + 8);
    ctx.lineTo(neck.x, neck.y + 34);
    ctx.lineTo(neck.x - 36, neck.y + 38);
    ctx.closePath();
    ctx.moveTo(neck.x + 24, neck.y + 8);
    ctx.lineTo(neck.x, neck.y + 34);
    ctx.lineTo(neck.x + 36, neck.y + 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.moveTo(neck.x - 8, neck.y + 30);
    ctx.lineTo(neck.x + 8, neck.y + 30);
    ctx.lineTo(neck.x + 12, torso.y + 58);
    ctx.lineTo(neck.x, torso.y + 76);
    ctx.lineTo(neck.x - 12, torso.y + 58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (part.renderStyleKey === "striped_raglan") {
    ctx.fillStyle = colors.secondary;
    ctx.fillRect(torso.x - waistHalfW * 0.9, torso.y - 26, waistHalfW * 1.8, 12);
    ctx.fillStyle = colors.accent;
    ctx.fillRect(torso.x - waistHalfW * 0.9, torso.y - 10, waistHalfW * 1.8, 8);
  } else if (part.renderStyleKey === "waffle_henley") {
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(neck.x, neck.y + 22);
    ctx.lineTo(neck.x, neck.y + 72);
    ctx.stroke();
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(neck.x, neck.y + 34 + i * 16, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (part.renderStyleKey === "barista_apron") {
    ctx.fillStyle = colors.secondary;
    ctx.beginPath();
    ctx.roundRect(
      torso.x - waistHalfW * 0.88,
      lSh.y + 38,
      waistHalfW * 1.76,
      waist.y - lSh.y + 84,
      8,
    );
    ctx.fill();
    ctx.stroke();
    // Apron pocket + brass emblem
    ctx.fillStyle = darkenHex(colors.secondary, 0.82);
    ctx.fillRect(torso.x - 32, waist.y - 4, 64, 40);
    ctx.strokeRect(torso.x - 32, waist.y - 4, 64, 40);
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(torso.x + 26, lSh.y + 62, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (part.renderStyleKey === "market_polo") {
    // Polo collar + name badge
    ctx.fillStyle = colors.secondary;
    ctx.beginPath();
    ctx.moveTo(neck.x - 28, neck.y + 10);
    ctx.lineTo(neck.x, neck.y + 36);
    ctx.lineTo(neck.x + 28, neck.y + 10);
    ctx.lineTo(neck.x + 36, neck.y + 28);
    ctx.lineTo(neck.x, neck.y + 46);
    ctx.lineTo(neck.x - 36, neck.y + 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colors.accent;
    ctx.fillRect(torso.x + 18, lSh.y + 44, 30, 14);
    ctx.strokeRect(torso.x + 18, lSh.y + 44, 30, 14);
  }
  ctx.restore();
}

function drawOuterwearGarment(
  ctx: CanvasRenderingContext2D,
  part: WardrobePartDefinition,
  colors: WardrobeColorChannels,
  bodyType: BodyTypeDefinition,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
  widthScale: number,
): void {
  if (part.renderStyleKey === "none") return;

  const neck = sockets.neck;
  const torso = sockets.torso;
  const lSh = sockets.left_shoulder;
  const rSh = sockets.right_shoulder;
  const waist = sockets.waist;
  const waistHalfW = 74 * bodyType.waistWidthRatio * widthScale;
  const hipHalfW = 94 * bodyType.hipWidthRatio * widthScale;
  const openingGap =
    part.renderStyleKey === "zip_hoodie"
      ? 14
      : part.renderStyleKey === "varsity_jacket"
        ? 10
        : 22;

  ctx.save();
  ctx.strokeStyle = "#2d201d";
  ctx.lineWidth = 1.9;
  ctx.lineJoin = "round";

  // Draw softly sloped, tailored left & right outerwear panels with organic shoulder curves
  for (const dir of [-1, 1] as const) {
    const sh = dir === -1 ? lSh : rSh;
    const grad = ctx.createLinearGradient(
      sh.x - dir * 18,
      sh.y,
      sh.x + dir * 24,
      waist.y + 120,
    );
    grad.addColorStop(0, lightenHex(colors.primary, 0.1));
    grad.addColorStop(0.55, colors.primary);
    grad.addColorStop(1, darkenHex(colors.primary, 0.76));
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(neck.x + dir * 22, neck.y + 12);
    // Natural curved shoulder slope instead of boxy flat top
    ctx.quadraticCurveTo(
      (neck.x + sh.x) * 0.5 + dir * 6,
      neck.y + 16,
      sh.x + dir * 10,
      sh.y + 12,
    );
    ctx.bezierCurveTo(
      sh.x + dir * 18,
      torso.y - 6,
      waist.x + dir * (waistHalfW * 0.94),
      waist.y - 16,
      waist.x + dir * (hipHalfW * 0.96),
      waist.y + 130,
    );
    ctx.lineTo(waist.x + dir * (openingGap + 2), waist.y + 130);
    ctx.quadraticCurveTo(
      torso.x + dir * (openingGap + 10),
      torso.y + 12,
      neck.x + dir * (openingGap + 6),
      neck.y + 38,
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle fabric fold / shading crease along the inner lapel edge
    ctx.strokeStyle = darkenHex(colors.primary, 0.68);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(neck.x + dir * (openingGap + 14), neck.y + 50);
    ctx.quadraticCurveTo(
      torso.x + dir * (openingGap + 22),
      torso.y + 16,
      waist.x + dir * (openingGap + 12),
      waist.y + 108,
    );
    ctx.stroke();
    ctx.strokeStyle = "#2d201d";
    ctx.lineWidth = 1.9;
  }

  if (part.renderStyleKey === "zip_hoodie") {
    // Cozy hood collar behind shoulders
    ctx.fillStyle = colors.secondary;
    ctx.beginPath();
    ctx.moveTo(lSh.x + 12, lSh.y + 6);
    ctx.quadraticCurveTo(neck.x, neck.y + 38, rSh.x - 12, rSh.y + 6);
    ctx.quadraticCurveTo(neck.x, neck.y + 16, lSh.x + 12, lSh.y + 6);
    ctx.fill();
    ctx.stroke();
  } else if (part.renderStyleKey === "knit_cardigan") {
    // Wooden cardigan buttons
    ctx.fillStyle = colors.accent;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(torso.x + openingGap + 12, torso.y - 16 + i * 36, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (part.renderStyleKey === "varsity_jacket") {
    // Cream contrast shoulder stripe + varsity patch "A"
    ctx.fillStyle = colors.secondary;
    ctx.beginPath();
    ctx.roundRect(lSh.x - 12, lSh.y - 2, 26, 68, 10);
    ctx.roundRect(rSh.x - 14, rSh.y - 2, 26, 68, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colors.accent;
    ctx.font = "700 22px 'Fraunces', serif";
    ctx.textAlign = "center";
    ctx.fillText("A", torso.x + 36, torso.y - 22);
  } else if (part.renderStyleKey === "school_blazer") {
    // Crisp lapels + brass crest
    ctx.fillStyle = colors.secondary;
    for (const dir of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(neck.x + dir * 24, neck.y + 10);
      ctx.lineTo(neck.x + dir * 48, neck.y + 64);
      ctx.lineTo(neck.x + dir * 22, neck.y + 92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(torso.x + 42, torso.y - 18, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (part.renderStyleKey === "denim_jacket") {
    // Contrast ochre stitching & chest pockets
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(torso.x - 58, torso.y - 38, 30, 34);
    ctx.strokeRect(torso.x + 28, torso.y - 38, 30, 34);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawForegroundPoseArms(
  ctx: CanvasRenderingContext2D,
  bodyType: BodyTypeDefinition,
  pose: CharacterPose,
  skinHex: string,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
  sleeveColor: string,
): void {
  const poseT = bodyType.poseTransforms[pose];
  const torso = sockets.torso;
  const waist = sockets.waist;

  ctx.save();
  ctx.strokeStyle = "#221817";
  ctx.lineWidth = 2.4;

  if (poseT.leftArmPose === "crossed") {
    // Folded forearms across chest
    ctx.fillStyle = sleeveColor;
    ctx.beginPath();
    ctx.roundRect(torso.x - 84, torso.y + 24, 152, 34, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = darkenHex(sleeveColor, 0.86);
    ctx.beginPath();
    ctx.roundRect(torso.x - 68, torso.y + 42, 152, 32, 15);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skinHex;
    ctx.beginPath();
    ctx.ellipse(torso.x - 74, torso.y + 58, 14, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (poseT.leftArmPose === "book") {
    // Open sketchbook / novel held in front
    ctx.fillStyle = "#5c3b2e";
    ctx.beginPath();
    ctx.roundRect(torso.x - 64, torso.y + 22, 128, 86, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f5ecd8";
    ctx.fillRect(torso.x - 56, torso.y + 28, 52, 72);
    ctx.fillRect(torso.x + 4, torso.y + 28, 52, 72);
    ctx.strokeRect(torso.x - 56, torso.y + 28, 52, 72);
    ctx.strokeRect(torso.x + 4, torso.y + 28, 52, 72);
    // Sketch lines on page
    ctx.strokeStyle = "rgba(80, 62, 48, 0.45)";
    ctx.lineWidth = 1.4;
    for (let l = 0; l < 4; l += 1) {
      ctx.beginPath();
      ctx.moveTo(torso.x - 48, torso.y + 42 + l * 14);
      ctx.lineTo(torso.x - 12, torso.y + 42 + l * 14);
      ctx.moveTo(torso.x + 12, torso.y + 42 + l * 14);
      ctx.lineTo(torso.x + 48, torso.y + 42 + l * 14);
      ctx.stroke();
    }
    // Hands gripping edges
    ctx.strokeStyle = "#221817";
    ctx.lineWidth = 2.2;
    ctx.fillStyle = skinHex;
    ctx.beginPath();
    ctx.ellipse(torso.x - 64, torso.y + 68, 13, 18, 0.15, 0, Math.PI * 2);
    ctx.ellipse(torso.x + 64, torso.y + 68, 13, 18, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (poseT.leftArmPose === "fidget") {
    // Clasped shy hands near waist
    ctx.fillStyle = sleeveColor;
    ctx.beginPath();
    ctx.moveTo(sockets.left_shoulder.x - 8, sockets.left_shoulder.y + 26);
    ctx.quadraticCurveTo(torso.x - 66, waist.y - 2, torso.x - 14, waist.y + 20);
    ctx.lineTo(torso.x - 6, waist.y - 4);
    ctx.quadraticCurveTo(torso.x - 42, torso.y + 42, sockets.left_shoulder.x + 12, sockets.left_shoulder.y + 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(sockets.right_shoulder.x + 8, sockets.right_shoulder.y + 26);
    ctx.quadraticCurveTo(torso.x + 66, waist.y - 2, torso.x + 14, waist.y + 20);
    ctx.lineTo(torso.x + 6, waist.y - 4);
    ctx.quadraticCurveTo(torso.x + 42, torso.y + 42, sockets.right_shoulder.x - 12, sockets.right_shoulder.y + 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skinHex;
    ctx.beginPath();
    ctx.ellipse(torso.x, waist.y + 10, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawNeckAccessoryBase(
  ctx: CanvasRenderingContext2D,
  part: WardrobePartDefinition,
  colors: WardrobeColorChannels,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
): void {
  if (part.renderStyleKey === "none") return;
  const neck = sockets.neck;
  ctx.save();
  ctx.strokeStyle = "#221817";
  ctx.lineWidth = 2.2;

  if (part.renderStyleKey === "plaid_scarf") {
    ctx.fillStyle = colors.primary;
    ctx.beginPath();
    ctx.roundRect(neck.x - 42, neck.y - 2, 84, 34, 15);
    ctx.fill();
    ctx.stroke();
    // Plaid weave accents
    ctx.strokeStyle = colors.secondary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(neck.x - 36, neck.y + 14);
    ctx.lineTo(neck.x + 36, neck.y + 14);
    ctx.stroke();
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(neck.x - 16, neck.y);
    ctx.lineTo(neck.x - 16, neck.y + 30);
    ctx.moveTo(neck.x + 16, neck.y);
    ctx.lineTo(neck.x + 16, neck.y + 30);
    ctx.stroke();
  } else if (part.renderStyleKey === "neck_headphones") {
    // Silver headband + dark ear cups resting on collar
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(neck.x, neck.y + 16, 36, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = "#221817";
    ctx.lineWidth = 2;
    for (const dir of [-1, 1] as const) {
      ctx.fillStyle = colors.secondary;
      ctx.beginPath();
      ctx.ellipse(neck.x + dir * 32, neck.y + 24, 13, 18, dir * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(neck.x + dir * 32, neck.y + 24, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (part.renderStyleKey === "student_lanyard") {
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(neck.x - 20, neck.y + 6);
    ctx.lineTo(neck.x, neck.y + 56);
    ctx.lineTo(neck.x + 20, neck.y + 6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHeadAndFace(
  ctx: CanvasRenderingContext2D,
  visualState: ResolvedCharacterVisualState,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
  gazeX: number,
  gazeY: number,
  blinkAmount: number,
  talkOpen: number,
): void {
  const { visualDna, bodyType, expression } = visualState;
  const head = sockets.head;
  const leftEye = sockets.left_eye;
  const rightEye = sockets.right_eye;
  const mouth = sockets.mouth;
  const r = 58 * bodyType.headScale;
  const isMasc = bodyType.archetype === "masculine";
  const skin = visualDna.skinToneHex;
  const skinShade = darkenHex(skin, 0.88);

  ctx.save();
  ctx.strokeStyle = "#2d201d";
  ctx.lineWidth = 1.85;

  // Ears
  ctx.fillStyle = skinShade;
  for (const dir of [-1, 1] as const) {
    ctx.beginPath();
    ctx.ellipse(head.x + dir * (r * 0.92), head.y + 6, 8, 13.5, dir * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Sculpted 2005 VN jawline & cheeks (refined anime oval tapering softly to chin)
  const faceGrad = ctx.createRadialGradient(
    head.x - 10,
    head.y - 14,
    10,
    head.x,
    head.y + 10,
    r * 1.24,
  );
  faceGrad.addColorStop(0, lightenHex(skin, 0.11));
  faceGrad.addColorStop(0.72, skin);
  faceGrad.addColorStop(1, skinShade);

  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.moveTo(head.x - r * 0.88, head.y - r * 0.2);
  ctx.bezierCurveTo(
    head.x - r * 0.9,
    head.y + r * 0.42,
    head.x - r * (isMasc ? 0.56 : 0.48),
    head.y + r * 0.88,
    head.x,
    head.y + r * 0.98,
  );
  ctx.bezierCurveTo(
    head.x + r * (isMasc ? 0.56 : 0.48),
    head.y + r * 0.88,
    head.x + r * 0.9,
    head.y + r * 0.42,
    head.x + r * 0.88,
    head.y - r * 0.2,
  );
  ctx.bezierCurveTo(
    head.x + r * 0.86,
    head.y - r * 1.04,
    head.x - r * 0.86,
    head.y - r * 1.04,
    head.x - r * 0.88,
    head.y - r * 0.2,
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft forehead hair-cast shadow band
  ctx.save();
  ctx.clip();
  const browShadow = ctx.createLinearGradient(head.x, head.y - r * 0.9, head.x, head.y - 4);
  browShadow.addColorStop(0, "rgba(44, 26, 20, 0.18)");
  browShadow.addColorStop(1, "rgba(44, 26, 20, 0)");
  ctx.fillStyle = browShadow;
  ctx.fillRect(head.x - r, head.y - r, r * 2, r);
  ctx.restore();

  // Cheek blush for shy, happy, smile
  const blushOpacity =
    expression === "shy"
      ? 0.46
      : expression === "happy"
        ? 0.28
        : expression === "smile"
          ? 0.16
          : 0.08;
  for (const cx of [leftEye.x - 4, rightEye.x + 4]) {
    const cy = leftEye.y + 22;
    const bGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    bGrad.addColorStop(0, visualDna.blushTintHex);
    bGrad.addColorStop(1, "rgba(220, 120, 120, 0)");
    ctx.save();
    ctx.globalAlpha = blushOpacity;
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle nose bridge accent
  ctx.strokeStyle = darkenHex(skin, 0.72);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(head.x - 1, leftEye.y + 15);
  ctx.lineTo(head.x + 2, leftEye.y + 23);
  ctx.stroke();

  // Eyes (expression-aware + blink + pointer gaze!)
  const drawEye = (center: PhysicsPoint2D, isLeft: boolean) => {
    const eyeW = isMasc ? 15 : 16.5;
    const eyeH =
      expression === "surprised"
        ? 14.5
        : expression === "tired" || expression === "smug"
          ? 9.5
          : expression === "focused" || expression === "annoyed"
            ? 10.8
            : 12.8;

    const closed = blinkAmount > 0.78 || expression === "happy";
    if (closed) {
      ctx.strokeStyle = "#231917";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (expression === "happy" && blinkAmount < 0.78) {
        // Joyful upward crescent eyes
        ctx.arc(center.x, center.y + 4, eyeW * 0.65, Math.PI * 1.12, Math.PI * 1.88);
      } else {
        // Gentle downward blink curve
        ctx.moveTo(center.x - eyeW * 0.85, center.y + 1);
        ctx.quadraticCurveTo(center.x, center.y + 6, center.x + eyeW * 0.85, center.y + 1);
      }
      ctx.stroke();
      return;
    }

    const effectiveH = Math.max(2, eyeH * (1 - blinkAmount * 0.85));
    // Sclera
    ctx.fillStyle = "#fdfbf8";
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, eyeW * 0.88, effectiveH * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris clipped inside eye opening
    ctx.save();
    ctx.clip();
    const shyOffset = expression === "shy" ? -3.2 : 0;
    const ix = center.x + gazeX * 3.8 + shyOffset;
    const iy = center.y + gazeY * 2.2;
    const irisR = expression === "surprised" ? 6.8 : 8.2;

    const irisGrad = ctx.createLinearGradient(ix, iy - irisR, ix, iy + irisR);
    irisGrad.addColorStop(0, darkenHex(visualDna.eyeColorHex, 0.58));
    irisGrad.addColorStop(0.55, visualDna.eyeColorHex);
    irisGrad.addColorStop(1, lightenHex(visualDna.eyeColorHex, 0.34));
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(ix, iy + 0.6, irisR * 0.92, irisR, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = "#171316";
    ctx.beginPath();
    ctx.arc(ix, iy + 1.2, irisR * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Specular 2005 VN eye catchlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ix - 2.6, iy - 2.6, 2.5, 0, Math.PI * 2);
    ctx.arc(ix + 2.4, iy + 2.6, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Upper lash line
    ctx.strokeStyle = "#1e1615";
    ctx.lineWidth = isMasc ? 2.5 : 3.2;
    ctx.beginPath();
    ctx.moveTo(center.x - eyeW * 0.95, center.y - effectiveH * 0.15);
    ctx.quadraticCurveTo(
      center.x,
      center.y - effectiveH * 1.12,
      center.x + eyeW * 0.95,
      center.y - effectiveH * 0.12,
    );
    ctx.stroke();

    // Tired under-eye mark
    if (expression === "tired") {
      ctx.strokeStyle = "rgba(96, 70, 74, 0.42)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(center.x, center.y + 7, eyeW * 0.55, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    // Eyebrows
    const dir = isLeft ? -1 : 1;
    let browAngle = 0;
    let browLift = 0;
    if (expression === "annoyed") {
      browAngle = -dir * 0.28;
      browLift = 3;
    } else if (expression === "focused") {
      browAngle = -dir * 0.18;
      browLift = 2;
    } else if (expression === "shy" || expression === "tired") {
      browAngle = dir * 0.22;
      browLift = -1;
    } else if (expression === "surprised") {
      browLift = -6;
    } else if (expression === "thoughtful") {
      browAngle = isLeft ? 0.15 : -0.1;
      browLift = isLeft ? -3 : 1;
    } else if (expression === "smug") {
      browAngle = isLeft ? 0.14 : -0.22;
      browLift = isLeft ? -2 : 2;
    }

    ctx.save();
    ctx.translate(center.x, center.y - 16 + browLift);
    ctx.rotate(browAngle);
    ctx.strokeStyle = darkenHex(visualDna.hairColorHex, 0.72);
    ctx.lineWidth = isMasc ? 2.8 : 2.1;
    ctx.beginPath();
    ctx.moveTo(-eyeW * 0.75, 0);
    ctx.quadraticCurveTo(0, -2.5, eyeW * 0.75, 0.5);
    ctx.stroke();
    ctx.restore();
  };

  drawEye(leftEye, true);
  drawEye(rightEye, false);

  // Mouth (10 expressions + live talking cadence!)
  ctx.strokeStyle = "#542f2a";
  ctx.lineWidth = 2.1;
  ctx.fillStyle = "#c96e6b";

  if (talkOpen > 0.22) {
    const openH = 4 + talkOpen * 8;
    ctx.beginPath();
    ctx.ellipse(mouth.x, mouth.y + 1, 9.5, openH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === "happy" || expression === "smile") {
    ctx.beginPath();
    ctx.moveTo(mouth.x - 11, mouth.y - 1);
    ctx.quadraticCurveTo(
      mouth.x,
      mouth.y + (expression === "happy" ? 10 : 7),
      mouth.x + 11,
      mouth.y - 1,
    );
    ctx.stroke();
  } else if (expression === "surprised") {
    ctx.beginPath();
    ctx.ellipse(mouth.x, mouth.y + 2, 5.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === "shy") {
    ctx.beginPath();
    ctx.moveTo(mouth.x - 6, mouth.y + 1);
    ctx.quadraticCurveTo(mouth.x, mouth.y + 4.5, mouth.x + 6, mouth.y + 1);
    ctx.stroke();
  } else if (expression === "annoyed" || expression === "tired") {
    ctx.beginPath();
    ctx.moveTo(mouth.x - 9, mouth.y + 3);
    ctx.quadraticCurveTo(mouth.x, mouth.y - 2, mouth.x + 9, mouth.y + 3);
    ctx.stroke();
  } else if (expression === "smug") {
    ctx.beginPath();
    ctx.moveTo(mouth.x - 10, mouth.y + 2);
    ctx.quadraticCurveTo(mouth.x + 2, mouth.y + 4, mouth.x + 13, mouth.y - 4);
    ctx.stroke();
  } else if (expression === "thoughtful" || expression === "focused") {
    ctx.beginPath();
    ctx.moveTo(mouth.x - 7, mouth.y + 1);
    ctx.lineTo(mouth.x + 7, mouth.y + 1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(mouth.x - 8, mouth.y + 1);
    ctx.quadraticCurveTo(mouth.x, mouth.y + 3.5, mouth.x + 8, mouth.y + 1);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFrontHair(
  ctx: CanvasRenderingContext2D,
  styleKey: string,
  colors: WardrobeColorChannels,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
  headScale: number,
): void {
  const head = sockets.head;
  const crown = sockets.hair_crown;
  const r = 60 * headScale;

  ctx.save();
  const grad = ctx.createLinearGradient(head.x, crown.y - 22, head.x, head.y + 30);
  grad.addColorStop(0, colors.primary);
  grad.addColorStop(0.55, colors.primary);
  grad.addColorStop(1, colors.secondary);
  ctx.fillStyle = grad;
  ctx.strokeStyle = "#221817";
  ctx.lineWidth = 2.2;

  ctx.beginPath();
  if (styleKey === "blunt_bangs") {
    ctx.moveTo(head.x - r * 1.05, head.y - 16);
    ctx.quadraticCurveTo(head.x, crown.y - 42, head.x + r * 1.05, head.y - 16);
    ctx.lineTo(head.x + r * 0.96, head.y - 2);
    ctx.lineTo(head.x + r * 0.42, head.y - 8);
    ctx.lineTo(head.x + r * 0.25, head.y - 1);
    ctx.lineTo(head.x - r * 0.2, head.y - 4);
    ctx.lineTo(head.x - r * 0.45, head.y - 9);
    ctx.lineTo(head.x - r * 0.96, head.y - 2);
    ctx.closePath();
  } else if (styleKey === "curtain_2005") {
    ctx.moveTo(head.x - r * 1.06, head.y - 10);
    ctx.quadraticCurveTo(head.x, crown.y - 44, head.x + r * 1.06, head.y - 10);
    ctx.quadraticCurveTo(head.x + r * 0.54, head.y + 8, head.x + 6, head.y - 22);
    ctx.quadraticCurveTo(head.x - r * 0.54, head.y + 8, head.x - r * 1.06, head.y - 10);
    ctx.closePath();
  } else if (styleKey === "swept_side") {
    ctx.moveTo(head.x - r * 1.06, head.y - 8);
    ctx.quadraticCurveTo(head.x - 6, crown.y - 46, head.x + r * 1.08, head.y - 12);
    ctx.quadraticCurveTo(head.x + r * 0.72, head.y + 18, head.x - r * 0.35, head.y - 16);
    ctx.lineTo(head.x - r * 0.74, head.y + 12);
    ctx.closePath();
  } else if (styleKey === "spiky_fringe") {
    ctx.moveTo(head.x - r * 1.02, head.y - 16);
    ctx.quadraticCurveTo(head.x, crown.y - 44, head.x + r * 1.02, head.y - 16);
    ctx.lineTo(head.x + r * 0.7, head.y - 4);
    ctx.lineTo(head.x + r * 0.36, head.y - 22);
    ctx.lineTo(head.x + r * 0.1, head.y + 2);
    ctx.lineTo(head.x - r * 0.18, head.y - 20);
    ctx.lineTo(head.x - r * 0.52, head.y - 2);
    ctx.lineTo(head.x - r * 0.76, head.y - 18);
    ctx.closePath();
  } else {
    // soft_part
    ctx.moveTo(head.x - r * 1.08, head.y - 4);
    ctx.quadraticCurveTo(head.x, crown.y - 44, head.x + r * 1.08, head.y - 4);
    ctx.quadraticCurveTo(head.x + r * 0.55, head.y + 6, head.x + r * 0.12, head.y - 14);
    ctx.lineTo(head.x - r * 0.08, head.y + 4);
    ctx.lineTo(head.x - r * 0.32, head.y - 16);
    ctx.quadraticCurveTo(head.x - r * 0.65, head.y + 6, head.x - r * 1.08, head.y - 4);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Iconic 2005 cel-shaded hair halo highlight arc
  ctx.strokeStyle = colors.accent;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(head.x, head.y - 8, r * 0.76, Math.PI * 1.18, Math.PI * 1.48);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(head.x, head.y - 8, r * 0.76, Math.PI * 1.58, Math.PI * 1.82);
  ctx.stroke();
  ctx.restore();
}

function drawFaceAndHeadAccessories(
  ctx: CanvasRenderingContext2D,
  visualState: ResolvedCharacterVisualState,
  partColors: ReadonlyMap<string, WardrobeColorChannels>,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
  headScale: number,
): void {
  const leftEye = sockets.left_eye;
  const rightEye = sockets.right_eye;
  const headAcc = sockets.accessory_head;
  const crown = sockets.hair_crown;
  const head = sockets.head;

  for (const part of visualState.resolvedParts) {
    if (part.renderStyleKey === "none") continue;
    const colors = partColors.get(part.partId) ?? part.defaultColors;
    ctx.save();

    if (part.slot === "accessory_face") {
      if (part.renderStyleKey === "wire_glasses" || part.renderStyleKey === "thick_frames") {
        const thick = part.renderStyleKey === "thick_frames";
        ctx.strokeStyle = colors.primary;
        ctx.fillStyle = "rgba(218, 238, 250, 0.2)";
        ctx.lineWidth = thick ? 3.4 : 1.9;
        for (const eye of [leftEye, rightEye]) {
          ctx.beginPath();
          ctx.roundRect(eye.x - 19, eye.y - 12, 38, 24, thick ? 6 : 11);
          ctx.fill();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(leftEye.x + 19, leftEye.y - 2);
        ctx.lineTo(rightEye.x - 19, rightEye.y - 2);
        ctx.stroke();
      } else if (part.renderStyleKey === "cheek_bandaid") {
        ctx.translate(rightEye.x + 10, rightEye.y + 24);
        ctx.rotate(-0.22);
        ctx.fillStyle = colors.primary;
        ctx.strokeStyle = "#5c4330";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-12, -5, 24, 10, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = colors.accent;
        ctx.fillRect(-5, -3.5, 10, 7);
      }
    } else if (part.slot === "accessory_head") {
      if (part.renderStyleKey === "brass_hairpin") {
        ctx.translate(headAcc.x, headAcc.y);
        ctx.rotate(-0.35);
        ctx.fillStyle = colors.primary;
        ctx.strokeStyle = "#4d3414";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = colors.secondary;
        ctx.beginPath();
        ctx.ellipse(-3, -1, 6, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (part.renderStyleKey === "ribbon_bow") {
        ctx.translate(headAcc.x, headAcc.y);
        ctx.fillStyle = colors.primary;
        ctx.strokeStyle = "#2b1417";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-20, -11);
        ctx.lineTo(-16, 11);
        ctx.closePath();
        ctx.moveTo(0, 0);
        ctx.lineTo(20, -11);
        ctx.lineTo(16, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = colors.secondary;
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (part.renderStyleKey === "knit_beanie") {
        const r = 64 * headScale;
        ctx.fillStyle = colors.primary;
        ctx.strokeStyle = "#201a18";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(head.x, crown.y + 18, r * 1.05, Math.PI * 0.96, Math.PI * 2.04);
        ctx.quadraticCurveTo(head.x, crown.y + 40, head.x - r * 1.05, crown.y + 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Ribbed beanie cuff
        ctx.fillStyle = colors.secondary;
        ctx.beginPath();
        ctx.roundRect(head.x - r * 1.08, crown.y + 10, r * 2.16, 22, 10);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawDebugRigOverlay(
  ctx: CanvasRenderingContext2D,
  sockets: Readonly<Record<SocketId, PhysicsPoint2D>>,
  chains: readonly PhysicsChainPose[],
): void {
  ctx.save();
  // Anchor sockets
  for (const [id, pt] of Object.entries(sockets)) {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pt.x - 5, pt.y);
    ctx.lineTo(pt.x + 5, pt.y);
    ctx.moveTo(pt.x, pt.y - 5);
    ctx.lineTo(pt.x, pt.y + 5);
    ctx.stroke();
    if (id === "head" || id === "neck" || id === "torso" || id === "waist") {
      ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
      ctx.font = "10px 'IBM Plex Mono', monospace";
      ctx.fillText(id, pt.x + 7, pt.y + 3);
    }
  }

  // Physics chains (Amber = Rapier2D, Teal = Spring Bone)
  for (const chain of chains) {
    const isRapier = chain.engineActive === "rapier2d";
    const color = isRapier ? "#f59e0b" : "#14b8a6";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(chain.anchor.x, chain.anchor.y);
    for (const p of chain.points) {
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(chain.anchor.x, chain.anchor.y, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const p of chain.points) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function ModularPaperDollCanvas({
  visualState,
  physicsConfig = DEFAULT_STUDIO_PHYSICS_CONFIG,
  speaking = false,
  scenePhase = "night",
  seatedBehindCafeTable = false,
  reducedMotion = false,
  showDebugRig = false,
  impulseNonce = 0,
  width = 560,
  height = 740,
  className = "layered-puppet__canvas",
  onClick,
}: ModularPaperDollCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rigRef = useRef<CharacterPhysicsRig | null>(null);
  const visualStateRef = useRef(visualState);
  const speakingRef = useRef(speaking);
  const scenePhaseRef = useRef(scenePhase);
  const seatedRef = useRef(seatedBehindCafeTable);
  const reducedMotionRef = useRef(reducedMotion);
  const showDebugRef = useRef(showDebugRig);
  const physicsConfigRef = useRef(physicsConfig);
  const pointerNormRef = useRef({ x: 0, y: 0 });
  const pointerPxRef = useRef<PhysicsPoint2D | null>(null);
  const pointerVelRef = useRef<PhysicsPoint2D>({ x: 0, y: 0 });
  const plateImageRef = useRef<HTMLImageElement | null>(null);
  const customPartImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const bespokeRuntimeRef = useRef<BespokePortraitRuntimeState>(
    createBespokePortraitRuntimeState(),
  );
  const bespokeImpulseRef = useRef(0);

  visualStateRef.current = visualState;
  speakingRef.current = speaking;
  scenePhaseRef.current = scenePhase;
  seatedRef.current = seatedBehindCafeTable;
  reducedMotionRef.current = reducedMotion;
  showDebugRef.current = showDebugRig;
  physicsConfigRef.current = physicsConfig;

  const chainsSignature = useMemo(
    () =>
      visualState.activePhysicsChains
        .map(
          (c) =>
            `${c.chainId}_${c.engine}_${c.segments}_${c.segmentLengthPx}_${c.stiffness}_${c.damping}_${c.gravityScale}`,
        )
        .join("|"),
    [visualState.activePhysicsChains],
  );

  // Preload all expression frames for the active character's bespoke spritesheet
  useEffect(() => {
    preloadCharacterBespokeSheet(visualState);
  }, [visualState.characterId, visualState.spriteSheet, visualState]);

  // Sync physics rig chains & global config
  useEffect(() => {
    if (!rigRef.current) {
      rigRef.current = new CharacterPhysicsRig(physicsConfigRef.current);
    }
    rigRef.current.updateConfig(physicsConfig);
    void rigRef.current.configureChains(visualState.activePhysicsChains);
  }, [chainsSignature, physicsConfig, visualState.activePhysicsChains]);

  // Trigger gentle bounded physics follow-through impulse on pose, expression, or Studio poke button
  useEffect(() => {
    const dir = Math.random() > 0.5 ? 1 : -1;
    rigRef.current?.triggerImpulse(dir * 18, -6);
    bespokeImpulseRef.current += dir * 24;
  }, [visualState.pose, visualState.expression, impulseNonce]);

  // Preload illustrated plate override if character uses illustrated_plate_hybrid mode
  useEffect(() => {
    let cancelled = false;
    const url =
      visualState.visualDna.renderMode === "illustrated_plate_hybrid"
        ? resolvePlateUrl(visualState.plateOverrideUrl)
        : null;
    if (!url) {
      plateImageRef.current = null;
      return;
    }
    void loadImageCached(url)
      .then((img) => {
        if (!cancelled) plateImageRef.current = img;
      })
      .catch(() => {
        if (!cancelled) plateImageRef.current = null;
      });
    return () => {
      cancelled = true;
    };
  }, [visualState.visualDna.renderMode, visualState.plateOverrideUrl]);

  // Preload any custom uploaded PNG layer images attached to modular parts
  useEffect(() => {
    let cancelled = false;
    for (const part of visualState.resolvedParts) {
      if (!part.customLayerImageUrl) continue;
      void loadImageCached(part.customLayerImageUrl)
        .then((img) => {
          if (!cancelled) {
            customPartImagesRef.current.set(part.partId, img);
          }
        })
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [visualState.resolvedParts]);

  // Pointer gaze & physics brush tracking
  useEffect(() => {
    let prevX = 0;
    let prevY = 0;
    const onPointerMove = (event: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerNormRef.current = {
        x: (event.clientX / w) * 2 - 1,
        y: (event.clientY / h) * 2 - 1,
      };
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const cx = ((event.clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((event.clientY - rect.top) / rect.height) * canvas.height;
      pointerVelRef.current = { x: (cx - prevX) * 24, y: (cy - prevY) * 24 };
      prevX = cx;
      prevY = cy;
      pointerPxRef.current = { x: cx, y: cy };
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  // Main 60fps Canvas2D + Rapier2D/Spring-Bone loop (mounted once; never triggers React setState)
  useEffect(() => {
    if (!rigRef.current) {
      rigRef.current = new CharacterPhysicsRig(physicsConfigRef.current);
      void rigRef.current.configureChains(visualStateRef.current.activePhysicsChains);
    }

    let rafId = 0;
    let lastMs = performance.now();
    let elapsedSec = 0;
    let blinkClockSec = 0;
    let nextBlinkSec = 2.6 + Math.random() * 2.4;

    const renderFrame = (nowMs: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      elapsedSec += dtSec;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      const rig = rigRef.current;
      if (!canvas || !ctx || !rig) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const vs = visualStateRef.current;
      const cfg = physicsConfigRef.current;
      const rm = reducedMotionRef.current;
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);

      const breath = rm ? 0 : Math.sin(elapsedSec * 1.75);
      const talkOpen =
        speakingRef.current && !rm
          ? Math.max(0, Math.sin(elapsedSec * 15) * 0.5 + Math.sin(elapsedSec * 8.3) * 0.5)
          : 0;
      const talkBob = speakingRef.current && !rm ? talkOpen * 2.4 : 0;
      const gazeX = rm ? 0 : pointerNormRef.current.x;
      const gazeY = rm ? 0 : pointerNormRef.current.y;

      // Natural blinking
      blinkClockSec += dtSec;
      let blinkAmount = vs.expression === "tired" ? 0.34 : 0;
      if (!rm && blinkClockSec >= nextBlinkSec) {
        const elapsed = blinkClockSec - nextBlinkSec;
        if (elapsed < 0.16) {
          blinkAmount = Math.max(blinkAmount, Math.sin((elapsed / 0.16) * Math.PI));
        } else {
          blinkClockSec = 0;
          nextBlinkSec = 2.8 + Math.random() * 3.0;
        }
      }

      const poseT = vs.bodyType.poseTransforms[vs.pose];
      const swayX = rm ? 0 : gazeX * 5 * cfg.headSwayScale;
      const swayY = rm ? 0 : breath * 2.8 + gazeY * 2.2 - talkBob;

      const effectiveMode = resolveEffectiveRenderMode(vs.visualDna.renderMode);
      const isBespokeMode = effectiveMode === "bespoke_spritesheet";
      const isSemiStylizedMode = effectiveMode === "semi_stylized_png_rig";

      // Compute pixel positions of all body-type sockets
      const sockets = {} as Record<SocketId, PhysicsPoint2D>;
      const headSocketSet = new Set<SocketId>([
        "head",
        "left_eye",
        "right_eye",
        "mouth",
        "cheeks",
        "hair_crown",
        "hair_back",
        "hair_left_lock",
        "hair_right_lock",
        "accessory_head",
      ]);

      const heightOffset = (1 - vs.heightScale) * ch * 0.22;

      for (const [key, norm] of Object.entries(vs.bodyType.sockets) as [
        SocketId,
        PhysicsPoint2D,
      ][]) {
        const isHead = headSocketSet.has(key);
        const dx = isHead ? poseT.headOffsetX + swayX : swayX * 0.25;
        const dy = isHead
          ? poseT.headOffsetY + swayY
          : poseT.shoulderOffsetY + breath * 1.8;
        sockets[key] = {
          x: cw * 0.5 + (norm.x - 0.5) * cw * vs.heightScale + dx,
          y: norm.y * ch * vs.heightScale + heightOffset + dy,
        };
      }

      const semiStylizedCage = isSemiStylizedMode
        ? computeMannequinCageTransform({
            canvasWidth: cw,
            canvasHeight: ch,
            bodyType: vs.bodyType,
            heightScale: vs.heightScale,
            widthScale: vs.visualDna.widthScale,
            swayX: poseT.headOffsetX * 0.45 + swayX,
            breathingOffsetY: poseT.headOffsetY * 0.35 + swayY + breath * 1.8,
          })
        : null;

      const physicsAnchorSockets = semiStylizedCage ? semiStylizedCage.sockets : sockets;

      const chainPoses = rig.step({
        dtSec,
        anchors: physicsAnchorSockets,
        pointerPx: pointerPxRef.current,
        pointerVelPx: pointerVelRef.current,
        reducedMotion: rm,
        characterBounds: vs.physicsBounds,
      });
      pointerVelRef.current = {
        x: pointerVelRef.current.x * 0.72,
        y: pointerVelRef.current.y * 0.72,
      };

      const partColors = new Map<string, WardrobeColorChannels>();
      for (const part of vs.resolvedParts) {
        partColors.set(part.partId, resolvePartColors(part, vs));
      }

      const plateImg = plateImageRef.current;
      let bespokeRendered = false;
      let semiStylizedRendered = false;

      if (isBespokeMode) {
        const pendingImpulse = bespokeImpulseRef.current;
        bespokeImpulseRef.current *= 0.22;
        bespokeRendered = renderBespokeCharacterPortrait({
          ctx,
          width: cw,
          height: ch,
          visualState: vs,
          runtime: bespokeRuntimeRef.current,
          physicsPoses: chainPoses,
          scenePhase: scenePhaseRef.current,
          elapsedSec,
          dtSec,
          gazeX,
          gazeY,
          talkOpen,
          blinkAmount,
          pendingImpulseX: pendingImpulse,
          reducedMotion: rm,
          showDebugRig: showDebugRef.current,
        });
      } else if (isSemiStylizedMode && semiStylizedCage) {
        semiStylizedRendered = renderSemiStylizedLayeredPuppet({
          ctx,
          width: cw,
          height: ch,
          visualState: vs,
          partColors,
          physicsPoses: chainPoses,
          cage: semiStylizedCage,
          scenePhase: scenePhaseRef.current,
          blinkAmount,
          talkOpen,
          gazeX,
          gazeY,
          headTiltRad: poseT.headTiltRad * 0.55 + (rm ? 0 : gazeX * 0.012),
          torsoLeanRad: poseT.torsoLeanRad + (rm ? 0 : gazeX * 0.008),
          showDebugRig: showDebugRef.current,
        });
      }

      const handledAtmosphere = bespokeRendered || semiStylizedRendered;

      if (bespokeRendered || semiStylizedRendered) {
        // Rendered via Bespoke Per-Character Spritesheet or Semi-Stylized Layered PNG Engine
      } else if (effectiveMode === "illustrated_plate_hybrid" && plateImg) {
        // Hybrid illustrated plate mode (preserves Nora/Mara/Sam painted artwork or uploaded PNG plates)
        ctx.save();
        const drawW = cw * 0.92 * vs.heightScale;
        const drawH = (plateImg.naturalHeight / Math.max(1, plateImg.naturalWidth)) * drawW;
        const baseX = (cw - drawW) * 0.5 + swayX * 0.5;
        const baseY = ch - drawH + 14 + breath * 2.2;
        ctx.translate(cw * 0.5, ch * 0.88);
        ctx.rotate(poseT.headTiltRad * 0.5 + gazeX * 0.012);
        ctx.translate(-cw * 0.5, -ch * 0.88);
        ctx.drawImage(plateImg, baseX, baseY, drawW, drawH);
        ctx.restore();
      } else {
        // Procedural Fallback Paper-Doll Compositor (strict anatomical Z-order)
        const hairBackPart = vs.resolvedParts.find((p) => p.slot === "hair_back");
        const hairFrontPart = vs.resolvedParts.find((p) => p.slot === "hair_front");
        const topPart = vs.resolvedParts.find((p) => p.slot === "top");
        const outerPart = vs.resolvedParts.find((p) => p.slot === "outerwear");
        const neckAccPart = vs.resolvedParts.find((p) => p.slot === "accessory_neck");

        const backChainIds = new Set(
          (hairBackPart?.physicsChains ?? []).map((c) => c.chainId),
        );

        ctx.save();
        ctx.translate(cw * 0.5, ch * 0.88);
        ctx.rotate(poseT.torsoLeanRad + (rm ? 0 : gazeX * 0.008));
        ctx.translate(-cw * 0.5, -ch * 0.88);

        // 1. Back Hair & Back Rapier2D Hair Chains (ponytails, waves)
        if (hairBackPart) {
          drawBackHairBase(
            ctx,
            hairBackPart.renderStyleKey,
            partColors.get(hairBackPart.partId) ?? hairBackPart.defaultColors,
            sockets,
            vs.bodyType.headScale * vs.heightScale,
          );
        }
        for (const chain of chainPoses) {
          if (backChainIds.has(chain.chainId)) {
            drawPhysicsChain(
              ctx,
              chain,
              resolveChainColor(chain, partColors, vs),
              elapsedSec,
            );
          }
        }

        // 2. Body Silhouette & Base Pose Arms
        const topColors = topPart
          ? partColors.get(topPart.partId) ?? topPart.defaultColors
          : { primary: "#e8dfd1", secondary: "#c8b8a4", accent: "#8c6d4e" };
        const outerColors = outerPart
          ? partColors.get(outerPart.partId) ?? outerPart.defaultColors
          : null;

        drawBodyAndArms(
          ctx,
          vs.bodyType,
          vs.pose,
          vs.visualDna.skinToneHex,
          sockets,
          vs.visualDna.widthScale * vs.heightScale,
          topColors,
          outerColors,
          outerPart?.renderStyleKey ?? "none",
        );

        // 3. Modular Top
        if (topPart) {
          drawTopGarment(
            ctx,
            topPart,
            topColors,
            vs.bodyType,
            sockets,
            vs.visualDna.widthScale * vs.heightScale,
          );
        }

        // 4. Modular Outerwear
        if (outerPart && outerColors) {
          drawOuterwearGarment(
            ctx,
            outerPart,
            outerColors,
            vs.bodyType,
            sockets,
            vs.visualDna.widthScale * vs.heightScale,
          );
        }

        // 5. Foreground Pose Arms (crossed / reading book / shy fidget)
        drawForegroundPoseArms(
          ctx,
          vs.bodyType,
          vs.pose,
          vs.visualDna.skinToneHex,
          sockets,
          outerColors && outerPart?.renderStyleKey !== "none"
            ? outerColors.primary
            : topColors.primary,
        );

        // 6. Neck Accessories (scarf wrap, headphones, lanyard) + Scarf/Lanyard Rapier2D chains
        if (neckAccPart) {
          drawNeckAccessoryBase(
            ctx,
            neckAccPart,
            partColors.get(neckAccPart.partId) ?? neckAccPart.defaultColors,
            sockets,
          );
        }
        for (const chain of chainPoses) {
          if (
            chain.renderStyle === "scarf_tail" ||
            chain.renderStyle === "lanyard_charm"
          ) {
            drawPhysicsChain(
              ctx,
              chain,
              resolveChainColor(chain, partColors, vs),
              elapsedSec,
            );
          }
        }

        // 7. Head & Expressive Face
        ctx.save();
        ctx.translate(sockets.head.x, sockets.head.y);
        ctx.rotate(poseT.headTiltRad + (rm ? 0 : gazeX * 0.014));
        ctx.translate(-sockets.head.x, -sockets.head.y);

        drawHeadAndFace(
          ctx,
          vs,
          sockets,
          gazeX,
          gazeY,
          blinkAmount,
          talkOpen,
        );

        // 8. Front Hair Bangs + Rapier2D Side Locks
        if (hairFrontPart) {
          drawFrontHair(
            ctx,
            hairFrontPart.renderStyleKey,
            partColors.get(hairFrontPart.partId) ?? hairFrontPart.defaultColors,
            sockets,
            vs.bodyType.headScale * vs.heightScale,
          );
        }

        // 9. Face & Head Accessories
        drawFaceAndHeadAccessories(
          ctx,
          vs,
          partColors,
          sockets,
          vs.bodyType.headScale * vs.heightScale,
        );

        // 10. Custom Uploaded PNG Part Overrides
        for (const part of vs.resolvedParts) {
          if (!part.customLayerImageUrl) continue;
          const customImg = customPartImagesRef.current.get(part.partId);
          if (!customImg) continue;
          const adj = part.bodyTypeAdjustments?.[vs.bodyType.bodyTypeId];
          const anchor =
            part.slot === "top" || part.slot === "outerwear"
              ? sockets.torso
              : part.slot === "accessory_neck"
                ? sockets.neck
                : sockets.head;
          const drawW = 220 * (adj?.scaleX ?? 1) * vs.heightScale;
          const drawH =
            (customImg.naturalHeight / Math.max(1, customImg.naturalWidth)) * drawW * (adj?.scaleY ?? 1);
          ctx.drawImage(
            customImg,
            anchor.x - drawW * 0.5 + (adj?.offsetX ?? 0),
            anchor.y - drawH * 0.5 + (adj?.offsetY ?? 0),
            drawW,
            drawH,
          );
        }
        ctx.restore();

        // 11. Front Hair Locks, Ribbon Tails & Hairpin Glints (world-space Rapier2D chains!)
        for (const chain of chainPoses) {
          if (
            !backChainIds.has(chain.chainId) &&
            chain.renderStyle !== "scarf_tail" &&
            chain.renderStyle !== "lanyard_charm"
          ) {
            drawPhysicsChain(
              ctx,
              chain,
              resolveChainColor(chain, partColors, vs),
              elapsedSec,
            );
          }
        }
        ctx.restore();
      }

      // Real-time scene phase ambient & rim lighting strictly over opaque pixels
      // (Bespoke & Semi-stylized compositors already apply their unified 4-phase atmosphere wash,
      //  so only add the warm café tabletop candle bounce if seated there.)
      if (!handledAtmosphere || seatedRef.current) {
        ctx.save();
        ctx.globalCompositeOperation = "source-atop";
        const phase = scenePhaseRef.current;
        if (seatedRef.current) {
          const flicker = rm ? 1 : 0.94 + Math.sin(elapsedSec * 9.5) * 0.06;
          const grad = ctx.createLinearGradient(0, ch * 0.82, cw, ch * 0.22);
          const bounceBoost = handledAtmosphere ? 0.55 : 1.0;
          if (phase === "night") {
            grad.addColorStop(
              0,
              `rgba(255, 168, 78, ${(0.28 * bounceBoost * flicker).toFixed(3)})`,
            );
            grad.addColorStop(0.55, `rgba(24, 22, 36, ${(0.12 * bounceBoost).toFixed(3)})`);
            grad.addColorStop(1, `rgba(86, 128, 196, ${(0.18 * bounceBoost).toFixed(3)})`);
          } else if (phase === "sunset") {
            grad.addColorStop(
              0,
              `rgba(255, 174, 88, ${(0.2 * bounceBoost * flicker).toFixed(3)})`,
            );
            grad.addColorStop(1, `rgba(255, 134, 68, ${(0.14 * bounceBoost).toFixed(3)})`);
          } else {
            grad.addColorStop(0, `rgba(255, 224, 182, ${(0.09 * bounceBoost).toFixed(3)})`);
            grad.addColorStop(1, `rgba(214, 236, 255, ${(0.08 * bounceBoost).toFixed(3)})`);
          }
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, cw, ch);
        } else if (phase === "night") {
          ctx.fillStyle = "rgba(18, 28, 56, 0.22)";
          ctx.fillRect(0, 0, cw, ch);
        } else if (phase === "sunset") {
          ctx.fillStyle = "rgba(255, 134, 64, 0.15)";
          ctx.fillRect(0, 0, cw, ch);
        }
        ctx.restore();
      }

      // Optional Game Studio Rig & Rapier2D Bones Debug Overlay (procedural / plate modes)
      if (showDebugRef.current && !handledAtmosphere) {
        drawDebugRigOverlay(ctx, sockets, chainPoses);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      rigRef.current?.dispose();
      rigRef.current = null;
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={className}
        data-testid={`character-puppet-${visualState.characterId}`}
        data-pose={visualState.pose}
        data-expression={visualState.expression}
        data-body-type={visualState.bodyType.bodyTypeId}
        onClick={onClick}
        aria-label={`${visualState.displayName} (${visualState.pose}, ${visualState.expression})`}
      />
      {seatedBehindCafeTable && (
        <div className="cafe-foreground-table-occluder" aria-hidden="true">
          <img
            src={lanternCafeBoothAlbedo}
            alt=""
            referrerPolicy="no-referrer"
            className="cafe-foreground-table-occluder__img"
          />
        </div>
      )}
    </>
  );
}
