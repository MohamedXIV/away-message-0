import type {
  ArchetypeLayerTransform,
  BodyArchetype,
  BodyTypeDefinition,
  CharacterExpression,
  CharacterRenderMode,
  LivingCharacterDefinition,
  ResolvedCharacterVisualState,
  SocketId,
} from "./contracts";

/**
 * Pure, DOM-free math & asset-resolution engine for the Semi-Stylized Layered PNG
 * + 2D Mesh Rigging Engine (strictly honoring D-005 engine-agnostic boundary).
 */

export interface RgbTuple {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface TexturedTriangle2D {
  readonly src: readonly [Point2D, Point2D, Point2D];
  readonly dst: readonly [Point2D, Point2D, Point2D];
}

export interface MeshStripQuad {
  readonly topLeft: Point2D;
  readonly topRight: Point2D;
  readonly bottomRight: Point2D;
  readonly bottomLeft: Point2D;
  readonly triangles: readonly [TexturedTriangle2D, TexturedTriangle2D];
}

export interface MannequinCageTransform {
  readonly masterArchetype: "feminine" | "masculine";
  readonly baseAssetKey: "base_fem_waistup" | "base_masc_waistup";
  readonly drawX: number;
  readonly drawY: number;
  readonly drawW: number;
  readonly drawH: number;
  readonly headCenterX: number;
  readonly headCenterY: number;
  readonly headRadiusPx: number;
  readonly sockets: Readonly<Record<SocketId, Point2D>>;
}

export interface ExpressionVisemeSelection {
  readonly eyeAssetKey: string | null;
  readonly mouthAssetKey: string | null;
  readonly blushOpacity: number;
  readonly mouthScaleY: number;
  readonly browShiftY: number;
}

export interface InochiRigManifest {
  readonly manifestVersion: 1;
  readonly format: "away_inochi2d_ready_manifest";
  readonly characterId: string;
  readonly displayName: string;
  readonly masterArchetype: "feminine" | "masculine";
  readonly bodyTypeId: string;
  readonly renderMode: CharacterRenderMode;
  readonly canvasReferenceSize: { readonly width: number; readonly height: number };
  readonly layers: readonly {
    readonly partId: string;
    readonly slot: string;
    readonly assetKey: string;
    readonly zOrder: number;
    readonly recolorMode: string;
    readonly recolorStrength: number;
    readonly contactShadowEnabled: boolean;
  }[];
  readonly meshDeformChains: readonly {
    readonly chainId: string;
    readonly engine: string;
    readonly socketId: SocketId;
    readonly assetKey: string;
    readonly slices: number;
    readonly segments: number;
  }[];
}

/**
 * Normalizes legacy renderMode values so existing saves upgrade smoothly to
 * the bespoke per-character spritesheet engine while keeping optional legacy modes.
 */
export function resolveEffectiveRenderMode(
  mode: CharacterRenderMode | undefined,
):
  | "bespoke_spritesheet"
  | "semi_stylized_png_rig"
  | "illustrated_plate_hybrid"
  | "procedural_fallback" {
  if (mode === "semi_stylized_png_rig") return "semi_stylized_png_rig";
  if (mode === "illustrated_plate_hybrid") return "illustrated_plate_hybrid";
  if (mode === "procedural_fallback") return "procedural_fallback";
  return "bespoke_spritesheet";
}

export function hexToRgb(hex: string): RgbTuple {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) {
    return { r: 120, g: 82, b: 64 };
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return { r: 120, g: 82, b: 64 };
  }
  return { r, g, b };
}

export function shiftRgbTone(
  rgb: RgbTuple,
  factor: number,
  warmBias = 0,
): RgbTuple {
  return {
    r: Math.max(0, Math.min(255, Math.round(rgb.r * factor + warmBias * 12))),
    g: Math.max(0, Math.min(255, Math.round(rgb.g * factor + warmBias * 4))),
    b: Math.max(0, Math.min(255, Math.round(rgb.b * factor - warmBias * 6))),
  };
}

/**
 * Builds a 256-entry 3-Tone Luminance Gradient-Map LUT (Shadow -> Midtone -> Highlight).
 * Preserves warm/cool hue shifts across luminance so painterly hair and fabric recoloring
 * stays rich instead of flat multiply-tinted.
 */
export function buildGradientMapLut(
  shadowHex: string,
  midtoneHex: string,
  highlightHex: string,
): Uint8Array {
  const shadow = hexToRgb(shadowHex);
  const mid = hexToRgb(midtoneHex);
  const high = hexToRgb(highlightHex);
  const lut = new Uint8Array(256 * 3);

  for (let i = 0; i < 256; i += 1) {
    const t = i / 255;
    let r: number;
    let g: number;
    let b: number;

    if (t < 0.5) {
      // Smooth ease from shadow to midtone
      const k = Math.pow(t / 0.5, 0.92);
      r = shadow.r + (mid.r - shadow.r) * k;
      g = shadow.g + (mid.g - shadow.g) * k;
      b = shadow.b + (mid.b - shadow.b) * k;
    } else {
      // Smooth ease from midtone to highlight
      const k = Math.pow((t - 0.5) / 0.5, 1.05);
      r = mid.r + (high.r - mid.r) * k;
      g = mid.g + (high.g - mid.g) * k;
      b = mid.b + (high.b - mid.b) * k;
    }

    lut[i * 3] = Math.max(0, Math.min(255, Math.round(r)));
    lut[i * 3 + 1] = Math.max(0, Math.min(255, Math.round(g)));
    lut[i * 3 + 2] = Math.max(0, Math.min(255, Math.round(b)));
  }

  return lut;
}

/**
 * Applies a 3-Tone Gradient Map LUT to an RGBA pixel buffer in-place.
 * Protects dark ink outlines (luma < 42) so painted semi-stylized linework remains crisp.
 */
export function applyGradientMapToRgba(
  rgba: Uint8ClampedArray,
  lut: Uint8Array,
  strength: number,
  inkProtectThreshold = 42,
): Uint8ClampedArray {
  const clampedStrength = Math.max(0, Math.min(1, strength));
  if (clampedStrength <= 0.001) return rgba;

  for (let i = 0; i < rgba.length; i += 4) {
    const alpha = rgba[i + 3] ?? 0;
    if (alpha === 0) continue;

    const r = rgba[i] ?? 0;
    const g = rgba[i + 1] ?? 0;
    const b = rgba[i + 2] ?? 0;

    // Perceived luminance (Rec. 709)
    const luma = Math.max(
      0,
      Math.min(255, Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b)),
    );

    // Protect dark painted ink lines so they stay dark espresso rather than turning bright
    const inkFactor =
      luma < inkProtectThreshold
        ? Math.max(0.12, luma / Math.max(1, inkProtectThreshold))
        : 1.0;

    // Remap typical painted midtone range (38..228) across the full LUT for rich contrast
    const normLuma = Math.max(
      0,
      Math.min(255, Math.round(((luma - 28) / 205) * 255)),
    );
    const lr = lut[normLuma * 3] ?? r;
    const lg = lut[normLuma * 3 + 1] ?? g;
    const lb = lut[normLuma * 3 + 2] ?? b;

    const blend = clampedStrength * inkFactor;
    rgba[i] = Math.round(r + (lr - r) * blend);
    rgba[i + 1] = Math.round(g + (lg - g) * blend);
    rgba[i + 2] = Math.round(b + (lb - b) * blend);
  }
  return rgba;
}

/**
 * Applies a subtle luminance-preserving warm/cool skin tone shift relative to
 * the neutral studio base mannequin skin (#E7BEA0).
 */
export function applySkinToneShiftToRgba(
  rgba: Uint8ClampedArray,
  targetSkinHex: string,
  baseSkinHex = "#e7bea0",
  strength = 0.72,
): Uint8ClampedArray {
  const base = hexToRgb(baseSkinHex);
  const target = hexToRgb(targetSkinHex);
  const dist = Math.hypot(target.r - base.r, target.g - base.g, target.b - base.b);
  if (dist < 4) return rgba;

  const ratioR = target.r / Math.max(1, base.r);
  const ratioG = target.g / Math.max(1, base.g);
  const ratioB = target.b / Math.max(1, base.b);

  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3] ?? 0;
    if (a === 0) continue;
    const r = rgba[i] ?? 0;
    const g = rgba[i + 1] ?? 0;
    const b = rgba[i + 2] ?? 0;

    // Detect warm skin pixels (exclude neutral grey/cream undershirts, dark eyes, sclera)
    const warmth = r - b;
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const isSkin = warmth > 14 && r > g - 4 && luma > 76 && luma < 240;
    if (!isSkin) continue;

    const weight = Math.min(1, (warmth - 14) / 28) * strength;
    const nr = Math.max(0, Math.min(255, Math.round(r * ratioR)));
    const ng = Math.max(0, Math.min(255, Math.round(g * ratioG)));
    const nb = Math.max(0, Math.min(255, Math.round(b * ratioB)));
    rgba[i] = Math.round(r + (nr - r) * weight);
    rgba[i + 1] = Math.round(g + (ng - g) * weight);
    rgba[i + 2] = Math.round(b + (nb - b) * weight);
  }
  return rgba;
}

/**
 * Evaluates a smooth Catmull-Rom point along a polyline spine at t in [0, 1].
 */
export function sampleSpinePoint(
  spine: readonly Point2D[],
  t: number,
): Point2D {
  if (spine.length === 0) return { x: 0, y: 0 };
  if (spine.length === 1) return spine[0]!;
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (spine.length - 1);
  const idx = Math.min(spine.length - 2, Math.floor(scaled));
  const localT = scaled - idx;

  const p0 = spine[Math.max(0, idx - 1)]!;
  const p1 = spine[idx]!;
  const p2 = spine[Math.min(spine.length - 1, idx + 1)]!;
  const p3 = spine[Math.min(spine.length - 1, idx + 2)]!;

  const t2 = localT * localT;
  const t3 = t2 * localT;

  const x =
    0.5 *
    (2 * p1.x +
      (-p0.x + p2.x) * localT +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  const y =
    0.5 *
    (2 * p1.y +
      (-p0.y + p2.y) * localT +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);

  return { x, y };
}

/**
 * Builds an array of N textured 2D quad slices (each split into 2 UV-mapped triangles)
 * deformed smoothly along a live Rapier2D or Spring-Bone chain spine.
 */
export function buildPhysicsMeshStripQuads(params: {
  readonly spine: readonly Point2D[];
  readonly slices: number;
  readonly stripWidthPx: number;
  readonly taper: number;
  readonly imageWidth: number;
  readonly imageHeight: number;
  readonly pivotTopRatio?: number;
}): readonly MeshStripQuad[] {
  const { spine, imageWidth, imageHeight } = params;
  if (spine.length < 2 || imageWidth <= 0 || imageHeight <= 0) {
    return [];
  }

  const slices = Math.max(2, Math.min(16, Math.round(params.slices)));
  const pivotTop = Math.max(0, Math.min(0.25, params.pivotTopRatio ?? 0.04));
  const sampled: Point2D[] = [];

  for (let i = 0; i <= slices; i += 1) {
    sampled.push(sampleSpinePoint(spine, i / slices));
  }

  // Extend the top anchor slightly upward by pivotTopRatio so the root tucks cleanly under crown/collar
  if (sampled.length >= 2 && pivotTop > 0) {
    const first = sampled[0]!;
    const second = sampled[1]!;
    const dx = second.x - first.x;
    const dy = second.y - first.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen > 0.001) {
      const ext = segLen * slices * pivotTop;
      sampled[0] = {
        x: first.x - (dx / segLen) * ext,
        y: first.y - (dy / segLen) * ext,
      };
    }
  }

  const leftEdge: Point2D[] = [];
  const rightEdge: Point2D[] = [];

  for (let i = 0; i <= slices; i += 1) {
    const curr = sampled[i]!;
    const prev = sampled[Math.max(0, i - 1)]!;
    const next = sampled[Math.min(slices, i + 1)]!;
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.max(0.001, Math.hypot(tx, ty));
    // Perpendicular right normal in screen coordinates (+Y down)
    const nx = ty / len;
    const ny = -tx / len;

    const progress = i / slices;
    const widthFactor = 1 - progress * (1 - Math.max(0.35, Math.min(1.15, params.taper)));
    const halfW = params.stripWidthPx * 0.5 * widthFactor;

    leftEdge.push({ x: curr.x - nx * halfW, y: curr.y - ny * halfW });
    rightEdge.push({ x: curr.x + nx * halfW, y: curr.y + ny * halfW });
  }

  const quads: MeshStripQuad[] = [];
  for (let i = 0; i < slices; i += 1) {
    const v0 = (i / slices) * imageHeight;
    const v1 = ((i + 1) / slices) * imageHeight;

    const tl = leftEdge[i]!;
    const tr = rightEdge[i]!;
    const br = rightEdge[i + 1]!;
    const bl = leftEdge[i + 1]!;

    const sTL: Point2D = { x: 0, y: v0 };
    const sTR: Point2D = { x: imageWidth, y: v0 };
    const sBR: Point2D = { x: imageWidth, y: v1 };
    const sBL: Point2D = { x: 0, y: v1 };

    quads.push({
      topLeft: tl,
      topRight: tr,
      bottomRight: br,
      bottomLeft: bl,
      triangles: [
        { src: [sTL, sTR, sBR], dst: [tl, tr, br] },
        { src: [sTL, sBR, sBL], dst: [tl, br, bl] },
      ],
    });
  }

  return quads;
}

/**
 * Selects which of the two generated Master Waist-Up Base Mannequins (Fem or Masc)
 * drives a given BodyTypeDefinition and computes its proportional cage dimensions
 * and pixel-locked normalized sockets.
 */
export function computeMannequinCageTransform(params: {
  readonly bodyType: BodyTypeDefinition;
  readonly canvasWidth: number;
  readonly canvasHeight: number;
  readonly heightScale: number;
  readonly widthScale: number;
  readonly breathingOffsetY?: number;
  readonly swayX?: number;
}): MannequinCageTransform {
  const { bodyType, canvasWidth, canvasHeight } = params;
  const masterArchetype: "feminine" | "masculine" =
    bodyType.archetype === "masculine" ? "masculine" : "feminine";
  const baseAssetKey =
    masterArchetype === "masculine" ? "base_masc_waistup" : "base_fem_waistup";

  // Reference aspect ratio of both generated 896x1200 waist-up mannequins
  const mannequinAspect = 896 / 1200;

  // Apply gentle proportional cage scaling across all 5 body types without distorting facial art
  const archetypeWidthBase = masterArchetype === "masculine" ? 1.12 : 0.94;
  const relWidth =
    (bodyType.shoulderWidthRatio / archetypeWidthBase) * params.widthScale;
  const clampedCageWidth = Math.max(0.86, Math.min(1.14, relWidth));
  const clampedHeight = Math.max(0.88, Math.min(1.08, params.heightScale));

  const targetH = canvasHeight * 0.96 * clampedHeight;
  const targetW = targetH * mannequinAspect * clampedCageWidth;

  const swayX = params.swayX ?? 0;
  const breathY = params.breathingOffsetY ?? 0;
  const drawX = (canvasWidth - targetW) * 0.5 + swayX;
  // Anchor waist cleanly to the bottom edge of the VN stage
  const drawY = canvasHeight - targetH + 14 + breathY;

  const isMasc = masterArchetype === "masculine";
  const pt = (rx: number, ry: number): Point2D => ({
    x: drawX + targetW * rx,
    y: drawY + targetH * ry,
  });

  // Pixel-locked anatomical landmarks measured directly on base_fem_waistup & base_masc_waistup (896x1200)
  const sockets: Record<SocketId, Point2D> = isMasc
    ? {
        head: pt(0.5, 0.198),
        left_eye: pt(0.434, 0.203),
        right_eye: pt(0.566, 0.203),
        mouth: pt(0.5, 0.296),
        cheeks: pt(0.5, 0.252),
        hair_crown: pt(0.5, 0.045),
        hair_back: pt(0.5, 0.195),
        hair_left_lock: pt(0.31, 0.238),
        hair_right_lock: pt(0.69, 0.238),
        neck: pt(0.5, 0.405),
        torso: pt(0.5, 0.68),
        left_shoulder: pt(0.22, 0.46),
        right_shoulder: pt(0.78, 0.46),
        waist: pt(0.5, 0.92),
        accessory_head: pt(0.615, 0.125),
      }
    : {
        head: pt(0.5, 0.215),
        left_eye: pt(0.422, 0.228),
        right_eye: pt(0.578, 0.228),
        mouth: pt(0.5, 0.334),
        cheeks: pt(0.5, 0.278),
        hair_crown: pt(0.5, 0.046),
        hair_back: pt(0.5, 0.21),
        hair_left_lock: pt(0.295, 0.255),
        hair_right_lock: pt(0.705, 0.255),
        neck: pt(0.5, 0.445),
        torso: pt(0.5, 0.705),
        left_shoulder: pt(0.24, 0.505),
        right_shoulder: pt(0.76, 0.505),
        waist: pt(0.5, 0.93),
        accessory_head: pt(0.62, 0.135),
      };

  return {
    masterArchetype,
    baseAssetKey,
    drawX,
    drawY,
    drawW: targetW,
    drawH: targetH,
    headCenterX: sockets.head.x,
    headCenterY: sockets.head.y,
    headRadiusPx: targetW * (isMasc ? 0.16 : 0.168),
    sockets,
  };
}

/**
 * Resolves per-archetype alignment adjustments for a modular PNG layer,
 * falling back smoothly from exact archetype -> feminine default -> identity.
 */
export function resolveArchetypeLayerTransform(
  archetype: BodyArchetype,
  overrides?: Readonly<Partial<Record<BodyArchetype, ArchetypeLayerTransform>>>,
): ArchetypeLayerTransform {
  const exact = overrides?.[archetype];
  if (exact) return exact;
  if (archetype === "androgynous" && overrides?.feminine) {
    return overrides.feminine;
  }
  return (
    overrides?.feminine ??
    overrides?.masculine ?? {
      offsetX: 0,
      offsetY: 0,
      scaleX: 1,
      scaleY: 1,
      rotationDeg: 0,
    }
  );
}

/**
 * Maps any of the 10 CharacterExpressions + live blinking & speaking cadence
 * to our sliced semi-stylized eye & mouth viseme PNG assets.
 */
export function resolveExpressionVisemeAssets(params: {
  readonly expression: CharacterExpression;
  readonly blinkAmount: number;
  readonly talkOpen: number;
}): ExpressionVisemeSelection {
  const { expression, blinkAmount, talkOpen } = params;

  let eyeAssetKey: string | null = null;
  if (blinkAmount > 0.35) {
    eyeAssetKey = "eyes_blink";
  } else {
    switch (expression) {
      case "neutral":
      case "smile":
      case "thoughtful":
        eyeAssetKey = null; // Show the seamless hand-painted eyes on the master mannequin
        break;
      case "happy":
        eyeAssetKey = "eyes_happy";
        break;
      case "focused":
      case "annoyed":
        eyeAssetKey = "eyes_focused";
        break;
      case "surprised":
        eyeAssetKey = "eyes_surprised";
        break;
      case "tired":
        eyeAssetKey = "eyes_tired";
        break;
      case "shy":
        eyeAssetKey = "eyes_shy";
        break;
      case "smug":
        eyeAssetKey = "eyes_smug";
        break;
    }
  }

  let mouthAssetKey: string | null;
  let mouthScaleY = 1.0;
  if (talkOpen > 0.56) {
    mouthAssetKey = "mouth_happy_open";
    mouthScaleY = 0.72 + talkOpen * 0.36;
  } else if (talkOpen > 0.24) {
    mouthAssetKey = "mouth_surprised_o";
    mouthScaleY = 0.7 + talkOpen * 0.35;
  } else {
    switch (expression) {
      case "smile":
        mouthAssetKey = "mouth_smile";
        break;
      case "happy":
        mouthAssetKey = "mouth_happy_open";
        break;
      case "surprised":
        mouthAssetKey = "mouth_surprised_o";
        break;
      case "smug":
        mouthAssetKey = "mouth_smug";
        break;
      case "shy":
        mouthAssetKey = "mouth_smile";
        mouthScaleY = 0.84;
        break;
      default:
        mouthAssetKey = null; // Use natural resting painted lips of the mannequin
        break;
    }
  }

  const blushOpacity =
    expression === "shy"
      ? 0.44
      : expression === "happy"
        ? 0.28
        : expression === "smile"
          ? 0.16
          : 0.06;

  const browShiftY =
    expression === "surprised"
      ? -3
      : expression === "annoyed" || expression === "focused"
        ? 2
        : 0;

  return {
    eyeAssetKey,
    mouthAssetKey,
    blushOpacity,
    mouthScaleY,
    browShiftY,
  };
}

/**
 * Builds an Inochi2D-ready JSON Rig Manifest for a resolved character visual state
 * (zero colons in all identifiers, honoring D-001).
 */
export function buildInochiRigManifest(
  character: LivingCharacterDefinition,
  visualState: ResolvedCharacterVisualState,
): InochiRigManifest {
  const masterArchetype: "feminine" | "masculine" =
    visualState.bodyType.archetype === "masculine" ? "masculine" : "feminine";

  return {
    manifestVersion: 1,
    format: "away_inochi2d_ready_manifest",
    characterId: character.characterId,
    displayName: character.displayName,
    masterArchetype,
    bodyTypeId: visualState.bodyType.bodyTypeId,
    renderMode: resolveEffectiveRenderMode(visualState.visualDna.renderMode),
    canvasReferenceSize: { width: 896, height: 1200 },
    layers: visualState.resolvedParts
      .filter((p) => p.renderStyleKey !== "none" && p.slot !== "portrait_frame")
      .map((part) => ({
        partId: part.partId,
        slot: part.slot,
        assetKey: part.customLayerImageUrl
          ? "custom_uploaded_png"
          : part.spriteLayer?.assetKey ?? "procedural_fallback",
        zOrder: part.zOrder,
        recolorMode: part.spriteLayer?.recolorMode ?? "none",
        recolorStrength: part.spriteLayer?.recolorStrength ?? 0,
        contactShadowEnabled: part.spriteLayer?.contactShadow.enabled ?? false,
      })),
    meshDeformChains: visualState.activePhysicsChains
      .filter((chain) => chain.meshStrip !== undefined)
      .map((chain) => ({
        chainId: chain.chainId,
        engine: chain.engine,
        socketId: chain.socketId,
        assetKey: chain.meshStrip!.assetKey,
        slices: chain.meshStrip!.slices,
        segments: chain.segments,
      })),
  };
}
