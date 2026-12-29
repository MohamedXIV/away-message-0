import type {
  ContactShadowConfig,
  LayerRecolorMode,
  ResolvedCharacterVisualState,
  SocketId,
  WardrobeColorChannels,
  WardrobePartDefinition,
} from "../../characters/contracts";
import {
  applyGradientMapToRgba,
  applySkinToneShiftToRgba,
  buildGradientMapLut,
  buildPhysicsMeshStripQuads,
  resolveArchetypeLayerTransform,
  resolveExpressionVisemeAssets,
  type MannequinCageTransform,
  type MeshStripQuad,
  type Point2D,
  type TexturedTriangle2D,
} from "../../characters/semiStylizedRigMath";
import type { PhysicsChainPose } from "../physics/characterPhysicsRig";
import type { TimeOfDayPhase } from "../vn/VnSceneArt";
import {
  SEMI_STYLIZED_ASSET_CATALOG,
  resolveSemiStylizedAssetUrl,
} from "./semiStylizedAssetCatalog";

/**
 * Presentation-only Semi-Stylized Layered PNG + 2D Mesh Deformation + 3-Tone Gradient-Map
 * + Dynamic Contact Shadow (AO) compositor.
 */

const IMAGE_POOL = new Map<string, HTMLImageElement>();
const PENDING_LOADS = new Set<string>();
const PROCESSED_BITMAP_CACHE = new Map<string, HTMLCanvasElement>();
const MAX_CACHE_ENTRIES = 160;

function trimMap<K, V>(map: Map<K, V>): void {
  if (map.size <= MAX_CACHE_ENTRIES) return;
  const firstKey = map.keys().next().value;
  if (firstKey !== undefined) map.delete(firstKey);
}

let REUSABLE_COMPOSITE_BUFFER: HTMLCanvasElement | null = null;

function getReusableCompositeBuffer(
  width: number,
  height: number,
): HTMLCanvasElement {
  if (!REUSABLE_COMPOSITE_BUFFER) {
    REUSABLE_COMPOSITE_BUFFER = document.createElement("canvas");
  }
  if (
    REUSABLE_COMPOSITE_BUFFER.width !== width ||
    REUSABLE_COMPOSITE_BUFFER.height !== height
  ) {
    REUSABLE_COMPOSITE_BUFFER.width = width;
    REUSABLE_COMPOSITE_BUFFER.height = height;
  }
  return REUSABLE_COMPOSITE_BUFFER;
}

let ASSETS_PRELOADED = false;

export function preloadAllSemiStylizedAssets(): void {
  if (ASSETS_PRELOADED || typeof Image === "undefined") return;
  ASSETS_PRELOADED = true;
  const entries = SEMI_STYLIZED_ASSET_CATALOG;
  const BATCH_SIZE = 4;
  let index = 0;
  const pump = () => {
    const end = Math.min(entries.length, index + BATCH_SIZE);
    for (let i = index; i < end; i += 1) {
      const entry = entries[i];
      if (entry) getOrLoadImage(entry.url);
    }
    index = end;
    if (index < entries.length && typeof window !== "undefined") {
      window.setTimeout(pump, 55);
    }
  };
  if (typeof window !== "undefined") {
    window.setTimeout(pump, 120);
  }
}

export function getOrLoadImage(url: string | null): HTMLImageElement | null {
  if (!url) return null;
  const existing = IMAGE_POOL.get(url);
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : null;
  }
  if (!PENDING_LOADS.has(url)) {
    PENDING_LOADS.add(url);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      IMAGE_POOL.set(url, img);
      PENDING_LOADS.delete(url);
    };
    img.onerror = () => {
      PENDING_LOADS.delete(url);
    };
    img.src = url;
  }
  return null;
}

const FEATHERED_VISEME_CACHE = new Map<string, HTMLCanvasElement>();

/**
 * Applies a soft elliptical radial-gradient alpha feather around eye/mouth
 * viseme bitmaps so they blend seamlessly into the painted base mannequin skin
 * with zero hard rectangular seams.
 */
function getFeatheredVisemeCanvas(
  cacheId: string,
  source: HTMLImageElement | HTMLCanvasElement,
  kind: "eyes" | "mouth",
): HTMLCanvasElement | HTMLImageElement {
  const key = `${cacheId}_feather_${kind}`;
  const cached = FEATHERED_VISEME_CACHE.get(key);
  if (cached) return cached;

  const w = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const h = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  if (w <= 0 || h <= 0) return source;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return source;

  ctx.drawImage(source, 0, 0, w, h);

  // Soft elliptical mask in normalized space
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.translate(w * 0.5, h * 0.5);
  ctx.scale(w * 0.5, h * 0.5);
  const grad = ctx.createRadialGradient(0, 0, kind === "eyes" ? 0.48 : 0.42, 0, 0, 0.96);
  grad.addColorStop(0, "rgba(0,0,0,1)");
  grad.addColorStop(0.72, "rgba(0,0,0,0.92)");
  grad.addColorStop(0.88, "rgba(0,0,0,0.45)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  FEATHERED_VISEME_CACHE.set(key, canvas);
  trimMap(FEATHERED_VISEME_CACHE);
  return canvas;
}

function darkenHex(hex: string, factor = 0.65): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return "#241916";
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function lightenHex(hex: string, amount = 0.25): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return "#f0dac6";
  const r0 = parseInt(clean.slice(0, 2), 16);
  const g0 = parseInt(clean.slice(2, 4), 16);
  const b0 = parseInt(clean.slice(4, 6), 16);
  const r = Math.min(255, Math.round(r0 + (255 - r0) * amount));
  const g = Math.min(255, Math.round(g0 + (255 - g0) * amount));
  const b = Math.min(255, Math.round(b0 + (255 - b0) * amount));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

/**
 * Returns a cached Offscreen/HTMLCanvasElement processed with either:
 * - 3-Tone Luminance Gradient-Map LUT (for rich painterly hair/fabric recoloring)
 * - Soft luminance-preserving tint
 * - Skin-tone shift (for Fem/Masc mannequins & facial expression patches)
 */
function getProcessedLayerCanvas(params: {
  readonly cacheId: string;
  readonly source: HTMLImageElement;
  readonly mode: LayerRecolorMode | "skin_shift";
  readonly strength: number;
  readonly shadowHex: string;
  readonly midHex: string;
  readonly highlightHex: string;
}): HTMLCanvasElement | HTMLImageElement {
  const { cacheId, source, mode, strength, shadowHex, midHex, highlightHex } = params;
  if (mode === "none" || strength <= 0.01) {
    return source;
  }

  const key = `${cacheId}_${mode}_${Math.round(strength * 100)}_${shadowHex}_${midHex}_${highlightHex}`;
  const cached = PROCESSED_BITMAP_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return source;

  ctx.drawImage(source, 0, 0);

  if (mode === "tint") {
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = Math.max(0, Math.min(0.65, strength));
    ctx.fillStyle = midHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  } else if (mode === "gradient_map") {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const lut = buildGradientMapLut(shadowHex, midHex, highlightHex);
    applyGradientMapToRgba(imgData.data, lut, strength);
    ctx.putImageData(imgData, 0, 0);
  } else if (mode === "skin_shift") {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    applySkinToneShiftToRgba(imgData.data, midHex, "#e7bea0", strength);
    ctx.putImageData(imgData, 0, 0);
  }

  PROCESSED_BITMAP_CACHE.set(key, canvas);
  trimMap(PROCESSED_BITMAP_CACHE);
  return canvas;
}

/**
 * Generates a pre-blurred tinted silhouette bitmap from any layer's alpha channel
 * at half resolution for soft Contact Shadow (AO) grounding with zero per-frame blur cost.
 */
interface CachedShadowBitmap {
  readonly canvas: HTMLCanvasElement;
  readonly padRatioX: number;
  readonly padRatioY: number;
}

const PREBLURRED_SHADOW_CACHE = new Map<string, CachedShadowBitmap>();

function getContactShadowBitmap(
  cacheId: string,
  source: HTMLImageElement | HTMLCanvasElement,
  tintHex: string,
  blurPx: number,
): CachedShadowBitmap {
  const roundedBlur = Math.max(0, Math.min(14, Math.round(blurPx)));
  const key = `${cacheId}_${tintHex}_${roundedBlur}`;
  const existing = PREBLURRED_SHADOW_CACHE.get(key);
  if (existing) return existing;

  const srcW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  // Render at half-res (capped at 360px) for soft natural AO + tiny memory footprint
  const scale = Math.min(0.5, 360 / Math.max(1, srcW, srcH));
  const innerW = Math.max(1, Math.round(srcW * scale));
  const innerH = Math.max(1, Math.round(srcH * scale));
  const scaledBlur = Math.max(0, Math.round(roundedBlur * Math.max(0.5, scale * 1.4)));
  const pad = scaledBlur * 2 + 4;

  // Step 1: tinted silhouette
  const sil = document.createElement("canvas");
  sil.width = innerW;
  sil.height = innerH;
  const sctx = sil.getContext("2d");
  if (sctx) {
    sctx.drawImage(source, 0, 0, innerW, innerH);
    sctx.globalCompositeOperation = "source-in";
    sctx.fillStyle = tintHex;
    sctx.fillRect(0, 0, innerW, innerH);
  }

  // Step 2: bake blur ONCE onto padded offscreen bitmap
  const out = document.createElement("canvas");
  out.width = innerW + pad * 2;
  out.height = innerH + pad * 2;
  const octx = out.getContext("2d");
  if (octx) {
    if (scaledBlur > 0) {
      octx.filter = `blur(${scaledBlur}px)`;
    }
    octx.drawImage(sil, pad, pad, innerW, innerH);
    octx.filter = "none";
  }

  const entry: CachedShadowBitmap = {
    canvas: out,
    padRatioX: pad / Math.max(1, innerW),
    padRatioY: pad / Math.max(1, innerH),
  };
  PREBLURRED_SHADOW_CACHE.set(key, entry);
  trimMap(PREBLURRED_SHADOW_CACHE);
  return entry;
}

/**
 * Draws a single UV-mapped affine triangle onto Canvas2D with subtle vertex expansion
 * to eliminate sub-pixel seams between adjacent mesh quads.
 */
function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLCanvasElement,
  tri: TexturedTriangle2D,
): void {
  const [s0, s1, s2] = tri.src;
  const [d0, d1, d2] = tri.dst;

  const denom =
    s0.x * (s1.y - s2.y) + s1.x * (s2.y - s0.y) + s2.x * (s0.y - s1.y);
  if (Math.abs(denom) < 0.0001) return;

  // Expand clip triangle outward by 0.55px from centroid to hide antialias hairline seams
  const cx = (d0.x + d1.x + d2.x) / 3;
  const cy = (d0.y + d1.y + d2.y) / 3;
  const expand = (p: Point2D): Point2D => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.max(0.001, Math.hypot(dx, dy));
    return { x: p.x + (dx / len) * 0.55, y: p.y + (dy / len) * 0.55 };
  };
  const e0 = expand(d0);
  const e1 = expand(d1);
  const e2 = expand(d2);

  const a =
    (d0.x * (s1.y - s2.y) + d1.x * (s2.y - s0.y) + d2.x * (s0.y - s1.y)) / denom;
  const b =
    (d0.y * (s1.y - s2.y) + d1.y * (s2.y - s0.y) + d2.y * (s0.y - s1.y)) / denom;
  const c =
    (d0.x * (s2.x - s1.x) + d1.x * (s0.x - s2.x) + d2.x * (s1.x - s0.x)) / denom;
  const d =
    (d0.y * (s2.x - s1.x) + d1.y * (s0.x - s2.x) + d2.y * (s1.x - s0.x)) / denom;
  const e =
    (d0.x * (s1.x * s2.y - s2.x * s1.y) +
      d1.x * (s2.x * s0.y - s0.x * s2.y) +
      d2.x * (s0.x * s1.y - s1.x * s0.y)) /
    denom;
  const f =
    (d0.y * (s1.x * s2.y - s2.x * s1.y) +
      d1.y * (s2.x * s0.y - s0.x * s2.y) +
      d2.y * (s0.x * s1.y - s1.x * s0.y)) /
    denom;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(e0.x, e0.y);
  ctx.lineTo(e1.x, e1.y);
  ctx.lineTo(e2.x, e2.y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(source, 0, 0);
  ctx.restore();
}

export function drawTexturedMeshStrip(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLCanvasElement,
  quads: readonly MeshStripQuad[],
): void {
  for (const quad of quads) {
    drawTexturedTriangle(ctx, source, quad.triangles[0]);
    drawTexturedTriangle(ctx, source, quad.triangles[1]);
  }
}

function drawAlignedSpriteWithAO(params: {
  readonly ctx: CanvasRenderingContext2D;
  readonly cacheId: string;
  readonly source: HTMLImageElement | HTMLCanvasElement;
  readonly centerX: number;
  readonly topY: number;
  readonly width: number;
  readonly height: number;
  readonly scaleXSign?: 1 | -1;
  readonly rotationRad?: number;
  readonly contactShadow?: ContactShadowConfig;
}): void {
  const {
    ctx,
    cacheId,
    source,
    centerX,
    topY,
    width,
    height,
    scaleXSign = 1,
    rotationRad = 0,
    contactShadow,
  } = params;

  // 1. Dynamic Contact Shadow (AO) pass (pre-blurred, zero per-frame filter!)
  if (contactShadow?.enabled && contactShadow.opacity > 0.01) {
    const shadow = getContactShadowBitmap(
      cacheId,
      source,
      contactShadow.tintHex || "#241612",
      contactShadow.blurPx,
    );
    const padW = width * shadow.padRatioX;
    const padH = height * shadow.padRatioY;
    ctx.save();
    ctx.translate(centerX + contactShadow.offsetX, topY + contactShadow.offsetY);
    if (rotationRad) ctx.rotate(rotationRad);
    if (scaleXSign < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = contactShadow.opacity;
    ctx.drawImage(
      shadow.canvas,
      -width * 0.5 - padW,
      -padH,
      width + padW * 2,
      height + padH * 2,
    );
    ctx.restore();
  }

  // 2. Primary crisp semi-stylized PNG layer
  ctx.save();
  ctx.translate(centerX, topY);
  if (rotationRad) ctx.rotate(rotationRad);
  if (scaleXSign < 0) ctx.scale(-1, 1);
  ctx.drawImage(source, -width * 0.5, 0, width, height);
  ctx.restore();
}

function resolvePartAssetImage(
  part: WardrobePartDefinition,
): { readonly img: HTMLImageElement; readonly cacheId: string } | null {
  const url =
    part.customLayerImageUrl ??
    resolveSemiStylizedAssetUrl(part.spriteLayer?.assetKey);
  if (!url) return null;
  const img = getOrLoadImage(url);
  if (!img) return null;
  return { img, cacheId: `${part.partId}_${part.spriteLayer?.assetKey ?? "custom"}` };
}

function drawModularWardrobeLayer(params: {
  readonly ctx: CanvasRenderingContext2D;
  readonly part: WardrobePartDefinition;
  readonly colors: WardrobeColorChannels;
  readonly cage: MannequinCageTransform;
  readonly archetype: "feminine" | "masculine" | "androgynous";
  readonly headTiltRad: number;
}): boolean {
  const { ctx, part, colors, cage, archetype, headTiltRad } = params;
  if (part.renderStyleKey === "none") return true;

  const resolved = resolvePartAssetImage(part);
  if (!resolved) return false;

  const binding = part.spriteLayer;
  const recolorMode: LayerRecolorMode = binding?.recolorMode ?? "none";
  const recolorStrength = binding?.recolorStrength ?? 0;

  const processed = getProcessedLayerCanvas({
    cacheId: resolved.cacheId,
    source: resolved.img,
    mode: recolorMode,
    strength: recolorStrength,
    shadowHex: darkenHex(colors.primary, 0.56),
    midHex: colors.primary,
    highlightHex: colors.accent || lightenHex(colors.primary, 0.28),
  });

  const tf = resolveArchetypeLayerTransform(archetype, binding?.archetypeTransforms);
  const scaleXSign: 1 | -1 = tf.scaleX < 0 ? -1 : 1;
  const absScaleX = Math.abs(tf.scaleX);
  const absScaleY = Math.abs(tf.scaleY);
  const aspect =
    resolved.img.naturalHeight / Math.max(1, resolved.img.naturalWidth);
  const isMasc = cage.masterArchetype === "masculine";

  let targetW: number;
  let anchorX: number;
  let topY: number;
  let rotRad = ((tf.rotationDeg ?? 0) * Math.PI) / 180;

  switch (part.slot) {
    case "hair_back": {
      const baseWidthRatio =
        part.renderStyleKey === "wavy_long"
          ? 0.58
          : part.renderStyleKey === "bob_neat"
            ? 0.52
            : part.renderStyleKey === "high_ponytail"
              ? 0.54
              : 0.5;
      targetW = cage.drawW * baseWidthRatio * absScaleX;
      anchorX = cage.sockets.head.x + tf.offsetX * cage.drawW;
      topY = cage.sockets.hair_crown.y - cage.drawH * 0.028 + tf.offsetY * cage.drawH;
      rotRad += headTiltRad * 0.7;
      break;
    }
    case "hair_front": {
      const baseWidthRatio =
        part.renderStyleKey === "blunt_bangs"
          ? 0.44
          : part.renderStyleKey === "curtain_2005" ||
              part.renderStyleKey === "spiky_fringe"
            ? 0.44
            : 0.47;
      targetW = cage.drawW * baseWidthRatio * absScaleX;
      anchorX = cage.sockets.head.x + tf.offsetX * cage.drawW;
      topY = cage.sockets.hair_crown.y - cage.drawH * 0.026 + tf.offsetY * cage.drawH;
      rotRad += headTiltRad;
      break;
    }
    case "top": {
      const baseWidthRatio = isMasc ? 1.05 : 0.96;
      targetW = cage.drawW * baseWidthRatio * absScaleX;
      anchorX = cage.sockets.torso.x + tf.offsetX * cage.drawW;
      const collarDrop =
        part.renderStyleKey === "turtleneck"
          ? -0.036
          : part.renderStyleKey === "school_shirt_tie"
            ? -0.03
            : -0.014;
      topY =
        cage.sockets.neck.y +
        (collarDrop + tf.offsetY) * cage.drawH;
      break;
    }
    case "outerwear": {
      const baseWidthRatio = isMasc ? 1.1 : 1.03;
      targetW = cage.drawW * baseWidthRatio * absScaleX;
      anchorX = cage.sockets.torso.x + tf.offsetX * cage.drawW;
      topY = cage.sockets.neck.y + (-0.036 + tf.offsetY) * cage.drawH;
      break;
    }
    case "accessory_neck": {
      const baseWidthRatio =
        part.renderStyleKey === "plaid_scarf"
          ? 0.34
          : part.renderStyleKey === "neck_headphones"
            ? 0.36
            : 0.27;
      targetW = cage.drawW * baseWidthRatio * absScaleX;
      anchorX = cage.sockets.neck.x + tf.offsetX * cage.drawW;
      const drop =
        part.renderStyleKey === "plaid_scarf"
          ? -0.042
          : part.renderStyleKey === "neck_headphones"
            ? -0.02
            : 0.0;
      topY = cage.sockets.neck.y + (drop + tf.offsetY) * cage.drawH;
      break;
    }
    case "accessory_face": {
      const baseWidthRatio = isMasc ? 0.28 : 0.305;
      targetW = cage.drawW * baseWidthRatio * absScaleX;
      const eyeMidX = (cage.sockets.left_eye.x + cage.sockets.right_eye.x) * 0.5;
      const eyeMidY = (cage.sockets.left_eye.y + cage.sockets.right_eye.y) * 0.5;
      anchorX = eyeMidX + tf.offsetX * cage.drawW;
      const estH = targetW * aspect * absScaleY;
      topY = eyeMidY - estH * 0.44 + tf.offsetY * cage.drawH;
      rotRad += headTiltRad;
      break;
    }
    case "accessory_head": {
      const isBeanie = part.renderStyleKey === "knit_beanie";
      const baseWidthRatio = isBeanie ? 0.42 : 0.24;
      targetW = cage.drawW * baseWidthRatio * absScaleX;
      anchorX =
        (isBeanie ? cage.sockets.head.x : cage.sockets.accessory_head.x) +
        tf.offsetX * cage.drawW;
      topY =
        (isBeanie
          ? cage.sockets.hair_crown.y - cage.drawH * 0.045
          : cage.sockets.accessory_head.y - cage.drawH * 0.025) +
        tf.offsetY * cage.drawH;
      rotRad += headTiltRad;
      break;
    }
    default:
      return false;
  }

  const targetH = targetW * aspect * absScaleY;

  drawAlignedSpriteWithAO({
    ctx,
    cacheId: resolved.cacheId,
    source: processed,
    centerX: anchorX,
    topY,
    width: targetW,
    height: targetH,
    scaleXSign,
    rotationRad: rotRad,
    contactShadow: binding?.contactShadow,
  });

  return true;
}

function drawMeshPhysicsChainsForLayer(params: {
  readonly ctx: CanvasRenderingContext2D;
  readonly chains: readonly PhysicsChainPose[];
  readonly targetZ: "behind_body" | "front_layer";
  readonly visualState: ResolvedCharacterVisualState;
  readonly partColors: ReadonlyMap<string, WardrobeColorChannels>;
  readonly outDebugQuads: MeshStripQuad[];
}): void {
  const { ctx, chains, targetZ, visualState, partColors, outDebugQuads } = params;

  for (const chain of chains) {
    const strip = chain.meshStrip;
    if (!strip) continue;
    const chainZ =
      strip.zLayer ??
      (chain.renderStyle === "ponytail" || chain.chainId.includes("back")
        ? "behind_body"
        : "front_layer");
    if (chainZ !== targetZ) continue;

    const url = resolveSemiStylizedAssetUrl(strip.assetKey);
    const img = getOrLoadImage(url);
    if (!img) continue;

    let mainHex = visualState.visualDna.hairColorHex;
    let hiHex = visualState.visualDna.hairHighlightHex;
    if (chain.colorChannel !== "hair") {
      const owner = visualState.resolvedParts.find((p) =>
        p.physicsChains.some((c) => c.chainId === chain.chainId),
      );
      const cols = owner
        ? partColors.get(owner.partId) ?? owner.defaultColors
        : { primary: "#8f3434", secondary: "#2f4b44", accent: "#e3c58b" };
      mainHex =
        chain.colorChannel === "secondary"
          ? cols.secondary
          : chain.colorChannel === "accent"
            ? cols.accent
            : cols.primary;
      hiHex = cols.accent;
    }

    const processed = getProcessedLayerCanvas({
      cacheId: `mesh_${chain.chainId}_${strip.assetKey}`,
      source: img,
      mode: strip.recolorMode,
      strength: strip.recolorStrength,
      shadowHex: darkenHex(mainHex, 0.56),
      midHex: mainHex,
      highlightHex: hiHex || lightenHex(mainHex, 0.28),
    });

    // Scale chain points subtly by lengthScale while keeping anchor locked
    const spine: Point2D[] = [
      chain.anchor,
      ...chain.points.map((pt) => ({
        x: chain.anchor.x + (pt.x - chain.anchor.x) * strip.lengthScale,
        y: chain.anchor.y + (pt.y - chain.anchor.y) * strip.lengthScale,
      })),
    ];

    const quads = buildPhysicsMeshStripQuads({
      spine,
      slices: strip.slices,
      stripWidthPx: chain.widthPx * strip.widthScale,
      taper: Math.max(0.7, chain.taper),
      imageWidth: img.naturalWidth,
      imageHeight: img.naturalHeight,
      pivotTopRatio: strip.pivotTopRatio,
    });

    outDebugQuads.push(...quads);
    drawTexturedMeshStrip(ctx, processed, quads);
  }
}

function drawFacialVisemesOverlay(params: {
  readonly ctx: CanvasRenderingContext2D;
  readonly visualState: ResolvedCharacterVisualState;
  readonly cage: MannequinCageTransform;
  readonly blinkAmount: number;
  readonly talkOpen: number;
  readonly gazeX: number;
  readonly gazeY: number;
  readonly headTiltRad: number;
}): void {
  const { ctx, visualState, cage, blinkAmount, talkOpen, gazeX, gazeY, headTiltRad } =
    params;
  const viseme = resolveExpressionVisemeAssets({
    expression: visualState.expression,
    blinkAmount,
    talkOpen,
  });

  const isMasc = cage.masterArchetype === "masculine";
  const eyeMidX = (cage.sockets.left_eye.x + cage.sockets.right_eye.x) * 0.5;
  const eyeMidY = (cage.sockets.left_eye.y + cage.sockets.right_eye.y) * 0.5;

  // 1. Soft cheek blush (warm watercolor wash)
  if (viseme.blushOpacity > 0.08) {
    for (const dir of [-1, 1] as const) {
      const cx = eyeMidX + dir * cage.drawW * (isMasc ? 0.068 : 0.078);
      const cy = eyeMidY + cage.drawH * 0.044;
      const rad = cage.drawW * 0.056;
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rad);
      grad.addColorStop(0, visualState.visualDna.blushTintHex);
      grad.addColorStop(1, "rgba(225, 130, 125, 0)");
      ctx.save();
      ctx.globalAlpha = viseme.blushOpacity;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rad, rad * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 2. Modular painted eye expression layer (smoothly feathered & skin-tone matched!)
  if (viseme.eyeAssetKey) {
    const eyeImg = getOrLoadImage(resolveSemiStylizedAssetUrl(viseme.eyeAssetKey));
    if (eyeImg) {
      const skinMatched = getProcessedLayerCanvas({
        cacheId: `viseme_${viseme.eyeAssetKey}`,
        source: eyeImg,
        mode: "skin_shift",
        strength: 0.78,
        shadowHex: darkenHex(visualState.visualDna.skinToneHex, 0.72),
        midHex: visualState.visualDna.skinToneHex,
        highlightHex: lightenHex(visualState.visualDna.skinToneHex, 0.2),
      });
      const featheredEyes = getFeatheredVisemeCanvas(
        `viseme_${viseme.eyeAssetKey}_${visualState.visualDna.skinToneHex}`,
        skinMatched,
        "eyes",
      );
      const eyeW = cage.drawW * (isMasc ? 0.236 : 0.264);
      const eyeH = eyeW * (eyeImg.naturalHeight / Math.max(1, eyeImg.naturalWidth));
      ctx.save();
      ctx.translate(
        eyeMidX + gazeX * 1.4,
        eyeMidY - eyeH * 0.52 + viseme.browShiftY + gazeY * 0.8,
      );
      if (headTiltRad) ctx.rotate(headTiltRad);
      ctx.drawImage(featheredEyes, -eyeW * 0.5, 0, eyeW, eyeH);
      ctx.restore();
    }
  }

  // 3. Modular painted mouth / talking viseme layer (feathered for zero seam)
  if (viseme.mouthAssetKey) {
    const mouthImg = getOrLoadImage(
      resolveSemiStylizedAssetUrl(viseme.mouthAssetKey),
    );
    if (mouthImg) {
      const featheredMouth = getFeatheredVisemeCanvas(
        `viseme_${viseme.mouthAssetKey}`,
        mouthImg,
        "mouth",
      );
      const isNarrowO = viseme.mouthAssetKey === "mouth_surprised_o";
      const mouthW = cage.drawW * (isNarrowO ? 0.056 : 0.118);
      const mouthH =
        mouthW *
        (mouthImg.naturalHeight / Math.max(1, mouthImg.naturalWidth)) *
        viseme.mouthScaleY;
      ctx.save();
      ctx.translate(cage.sockets.mouth.x, cage.sockets.mouth.y - mouthH * 0.45);
      if (headTiltRad) ctx.rotate(headTiltRad);
      ctx.drawImage(featheredMouth, -mouthW * 0.5, 0, mouthW, mouthH);
      ctx.restore();
    }
  }
}

export interface RenderSemiStylizedPuppetParams {
  readonly ctx: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;
  readonly visualState: ResolvedCharacterVisualState;
  readonly partColors: ReadonlyMap<string, WardrobeColorChannels>;
  readonly physicsPoses: readonly PhysicsChainPose[];
  readonly cage: MannequinCageTransform;
  readonly scenePhase: TimeOfDayPhase;
  readonly blinkAmount: number;
  readonly talkOpen: number;
  readonly gazeX: number;
  readonly gazeY: number;
  readonly headTiltRad: number;
  readonly torsoLeanRad: number;
  readonly showDebugRig: boolean;
}

/**
 * Full Semi-Stylized Layered PNG + 2D Mesh Deformation + Contact Shadow (AO) +
 * Unified Scene Atmosphere Relighting render pass.
 * Returns false if the base mannequin PNG is still loading (caller can briefly draw fallback).
 */
export function renderSemiStylizedLayeredPuppet(
  params: RenderSemiStylizedPuppetParams,
): boolean {
  const {
    ctx,
    width,
    height,
    visualState,
    partColors,
    physicsPoses,
    cage,
    scenePhase,
    blinkAmount,
    talkOpen,
    gazeX,
    gazeY,
    headTiltRad,
    torsoLeanRad,
    showDebugRig,
  } = params;

  preloadAllSemiStylizedAssets();

  const baseUrl = resolveSemiStylizedAssetUrl(cage.baseAssetKey);
  const baseImg = getOrLoadImage(baseUrl);
  if (!baseImg) return false;

  // Reusable offscreen character buffer so unified scene relighting applies ONLY to opaque character pixels (source-atop)!
  const buffer = getReusableCompositeBuffer(width, height);
  const bctx = buffer.getContext("2d");
  if (!bctx) return false;
  bctx.clearRect(0, 0, width, height);

  const debugQuads: MeshStripQuad[] = [];
  const archetype = visualState.bodyType.archetype;

  const findPart = (slot: WardrobePartDefinition["slot"]) =>
    visualState.resolvedParts.find((p) => p.slot === slot);

  const hairBackPart = findPart("hair_back");
  const topPart = findPart("top");
  const outerPart = findPart("outerwear");
  const neckAccPart = findPart("accessory_neck");
  const hairFrontPart = findPart("hair_front");
  const faceAccPart = findPart("accessory_face");
  const headAccPart = findPart("accessory_head");

  bctx.save();
  // Apply subtle organic pose torso lean pivoted around waist bottom
  if (Math.abs(torsoLeanRad) > 0.0005) {
    bctx.translate(cage.sockets.waist.x, cage.sockets.waist.y);
    bctx.rotate(torsoLeanRad * 0.55);
    bctx.translate(-cage.sockets.waist.x, -cage.sockets.waist.y);
  }

  // LAYER 1: Back Hair PNG + Behind-Body 2D Physics Mesh Strips (Long waves / Ponytail plume)
  if (hairBackPart) {
    drawModularWardrobeLayer({
      ctx: bctx,
      part: hairBackPart,
      colors: partColors.get(hairBackPart.partId) ?? hairBackPart.defaultColors,
      cage,
      archetype,
      headTiltRad,
    });
  }
  drawMeshPhysicsChainsForLayer({
    ctx: bctx,
    chains: physicsPoses,
    targetZ: "behind_body",
    visualState,
    partColors,
    outDebugQuads: debugQuads,
  });

  // LAYER 2: Master Neutral-Lit Base Mannequin (Fem or Masc) with Proportional Cage + Skin Tone Shift
  const skinProcessedBase = getProcessedLayerCanvas({
    cacheId: cage.baseAssetKey,
    source: baseImg,
    mode: "skin_shift",
    strength: 0.72,
    shadowHex: darkenHex(visualState.visualDna.skinToneHex, 0.72),
    midHex: visualState.visualDna.skinToneHex,
    highlightHex: lightenHex(visualState.visualDna.skinToneHex, 0.2),
  });
  bctx.drawImage(
    skinProcessedBase,
    cage.drawX,
    cage.drawY,
    cage.drawW,
    cage.drawH,
  );

  // LAYER 3: Inner Top Garment PNG + Dynamic AO
  if (topPart) {
    drawModularWardrobeLayer({
      ctx: bctx,
      part: topPart,
      colors: partColors.get(topPart.partId) ?? topPart.defaultColors,
      cage,
      archetype,
      headTiltRad,
    });
  }

  // LAYER 4: Outerwear Garment PNG + Dynamic AO
  if (outerPart && outerPart.renderStyleKey !== "none") {
    drawModularWardrobeLayer({
      ctx: bctx,
      part: outerPart,
      colors: partColors.get(outerPart.partId) ?? outerPart.defaultColors,
      cage,
      archetype,
      headTiltRad,
    });
  }

  // LAYER 5: Modular Facial Expressions (Eyes + Blink + Cheek Blush + Mouth Visemes)
  drawFacialVisemesOverlay({
    ctx: bctx,
    visualState,
    cage,
    blinkAmount,
    talkOpen,
    gazeX,
    gazeY,
    headTiltRad,
  });

  // LAYER 6: Neck Accessories (Scarf Collar, Headphones, Layered Pendant)
  if (neckAccPart && neckAccPart.renderStyleKey !== "none") {
    drawModularWardrobeLayer({
      ctx: bctx,
      part: neckAccPart,
      colors: partColors.get(neckAccPart.partId) ?? neckAccPart.defaultColors,
      cage,
      archetype,
      headTiltRad,
    });
  }

  // LAYER 7: Front-Layer 2D Mesh Physics Strips (Side Hair Locks, Scarf Tail, Ribbon Tails!)
  drawMeshPhysicsChainsForLayer({
    ctx: bctx,
    chains: physicsPoses,
    targetZ: "front_layer",
    visualState,
    partColors,
    outDebugQuads: debugQuads,
  });

  // LAYER 8: Front Hair / Bangs PNG casting soft Forehead Contact Shadow (AO)
  if (hairFrontPart) {
    drawModularWardrobeLayer({
      ctx: bctx,
      part: hairFrontPart,
      colors: partColors.get(hairFrontPart.partId) ?? hairFrontPart.defaultColors,
      cage,
      archetype,
      headTiltRad,
    });
  }

  // LAYER 9: Face Accessories (Wire-Rim Glasses / 2005 Tortoise Frames / Cheek Bandage)
  if (faceAccPart && faceAccPart.renderStyleKey !== "none") {
    const drawnFaceAcc = drawModularWardrobeLayer({
      ctx: bctx,
      part: faceAccPart,
      colors: partColors.get(faceAccPart.partId) ?? faceAccPart.defaultColors,
      cage,
      archetype,
      headTiltRad,
    });
    if (!drawnFaceAcc && faceAccPart.renderStyleKey === "cheek_bandaid") {
      const bx = cage.sockets.right_eye.x + cage.drawW * 0.014;
      const by = cage.sockets.cheeks.y + cage.drawH * 0.014;
      const bw = cage.drawW * 0.068;
      const bh = cage.drawH * 0.015;
      bctx.save();
      bctx.translate(bx, by);
      bctx.rotate(-0.18 + headTiltRad);
      bctx.fillStyle = "rgba(44, 24, 18, 0.2)";
      bctx.beginPath();
      bctx.roundRect(-bw * 0.5, -bh * 0.5 + 2, bw, bh, 4);
      bctx.fill();
      bctx.fillStyle = "#e7cba8";
      bctx.strokeStyle = "#8f6a50";
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 4);
      bctx.fill();
      bctx.stroke();
      bctx.fillStyle = "#f4dfc4";
      bctx.fillRect(-bw * 0.16, -bh * 0.34, bw * 0.32, bh * 0.68);
      bctx.restore();
    }
  }

  // LAYER 10: Head Accessories (Velvet Ribbon Bow Knot, Hairpin, Slouchy Autumn Beanie)
  if (headAccPart && headAccPart.renderStyleKey !== "none") {
    drawModularWardrobeLayer({
      ctx: bctx,
      part: headAccPart,
      colors: partColors.get(headAccPart.partId) ?? headAccPart.defaultColors,
      cage,
      archetype,
      headTiltRad,
    });
  }

  bctx.restore();

  // LAYER 11: Unified Scene Atmosphere Relighting Pass (harmonizes every modular PNG into one painting!)
  bctx.save();
  bctx.globalCompositeOperation = "source-atop";
  if (scenePhase === "night") {
    const nightWash = bctx.createLinearGradient(0, 0, width, height);
    nightWash.addColorStop(0, "rgba(26, 36, 68, 0.24)");
    nightWash.addColorStop(0.55, "rgba(44, 34, 52, 0.12)");
    nightWash.addColorStop(1, "rgba(255, 168, 92, 0.18)");
    bctx.fillStyle = nightWash;
    bctx.fillRect(0, 0, width, height);
  } else if (scenePhase === "sunset") {
    const sunsetWash = bctx.createLinearGradient(width * 0.1, 0, width * 0.9, height);
    sunsetWash.addColorStop(0, "rgba(255, 152, 74, 0.22)");
    sunsetWash.addColorStop(0.55, "rgba(220, 118, 72, 0.08)");
    sunsetWash.addColorStop(1, "rgba(62, 34, 56, 0.18)");
    bctx.fillStyle = sunsetWash;
    bctx.fillRect(0, 0, width, height);
  } else if (scenePhase === "morning") {
    const morningWash = bctx.createLinearGradient(0, 0, width, height);
    morningWash.addColorStop(0, "rgba(182, 218, 255, 0.14)");
    morningWash.addColorStop(1, "rgba(255, 224, 178, 0.08)");
    bctx.fillStyle = morningWash;
    bctx.fillRect(0, 0, width, height);
  } else {
    // Afternoon cozy warm amber rim hint
    const dayWash = bctx.createLinearGradient(0, 0, width, height * 0.65);
    dayWash.addColorStop(0, "rgba(255, 236, 206, 0.07)");
    dayWash.addColorStop(1, "rgba(46, 32, 24, 0.05)");
    bctx.fillStyle = dayWash;
    bctx.fillRect(0, 0, width, height);
  }
  bctx.restore();

  // Blit unified character onto main canvas
  ctx.drawImage(buffer, 0, 0);

  // LAYER 12: Optional Game Studio 2D Mesh Wireframe + Bone + Socket Debug Overlay
  if (showDebugRig) {
    drawMeshAndBoneDebugOverlay(ctx, cage.sockets, physicsPoses, debugQuads);
  }

  return true;
}

export function drawMeshAndBoneDebugOverlay(
  ctx: CanvasRenderingContext2D,
  sockets: Readonly<Record<SocketId, Point2D>>,
  physicsPoses: readonly PhysicsChainPose[],
  meshQuads: readonly MeshStripQuad[],
): void {
  ctx.save();

  // 1. 2D Mesh Strip Triangle Wireframe (Cyan)
  ctx.strokeStyle = "rgba(92, 228, 245, 0.68)";
  ctx.lineWidth = 1;
  for (const quad of meshQuads) {
    ctx.beginPath();
    ctx.moveTo(quad.topLeft.x, quad.topLeft.y);
    ctx.lineTo(quad.topRight.x, quad.topRight.y);
    ctx.lineTo(quad.bottomRight.x, quad.bottomRight.y);
    ctx.lineTo(quad.bottomLeft.x, quad.bottomLeft.y);
    ctx.closePath();
    // Diagonal split line showing the 2 affine triangles
    ctx.moveTo(quad.topLeft.x, quad.topLeft.y);
    ctx.lineTo(quad.bottomRight.x, quad.bottomRight.y);
    ctx.stroke();
  }

  // 2. Normalized Mannequin Anchor Sockets (Gold)
  for (const [id, pt] of Object.entries(sockets)) {
    ctx.fillStyle = "#f7d47c";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "10px 'JetBrains Mono', monospace";
    ctx.fillStyle = "rgba(255, 244, 214, 0.85)";
    ctx.fillText(id, pt.x + 5, pt.y + 3);
  }

  // 3. Live Rapier2D (Amber) & Spring-Bone (Teal) Skeleton Chains
  for (const chain of physicsPoses) {
    const isRapier = chain.engineActive === "rapier2d";
    ctx.strokeStyle = isRapier ? "#f59e0b" : "#2dd4bf";
    ctx.fillStyle = isRapier ? "#fbbf24" : "#5eead4";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(chain.anchor.x, chain.anchor.y);
    for (const pt of chain.points) {
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    for (const pt of [chain.anchor, ...chain.points]) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
