import type {
  AnimatedExpressionMediaSlot,
  CharacterAnimatedMediaConfig,
  CharacterExpression,
  ChromaKeySettings,
} from "./contracts";

/**
 * Pure, engine-agnostic chroma-key matting, spill suppression, spritesheet packing,
 * and animated-to-still fallback resolver for living character video portraits.
 * Never imports DOM, Canvas, React, or Phaser (D-005).
 */

export const CHROMA_KEY_LIMITS = {
  similarity: { min: 0.04, max: 0.65, step: 0.01 },
  smoothness: { min: 0.01, max: 0.4, step: 0.01 },
  spillSuppression: { min: 0, max: 1, step: 0.02 },
  edgeChokePx: { min: 0, max: 2, step: 1 },
  fps: { min: 4, max: 24, step: 1 },
  maxDurationSec: { min: 1, max: 6, step: 0.5 },
  playbackRate: { min: 0.4, max: 2.0, step: 0.05 },
} as const;

export const DEFAULT_CHROMA_KEY_SETTINGS: ChromaKeySettings = {
  enabled: true,
  keyColorHex: "#00ff00",
  similarity: 0.24,
  smoothness: 0.1,
  spillSuppression: 0.72,
  edgeChokePx: 1,
};

export const CHROMA_KEY_PRESETS: Readonly<
  Record<
    "green_screen" | "studio_green" | "blue_screen" | "magenta_key",
    { readonly label: string; readonly settings: ChromaKeySettings }
  >
> = {
  green_screen: {
    label: "Pure Green (#00FF00)",
    settings: {
      enabled: true,
      keyColorHex: "#00ff00",
      similarity: 0.24,
      smoothness: 0.1,
      spillSuppression: 0.75,
      edgeChokePx: 1,
    },
  },
  studio_green: {
    label: "Studio Green (#00B140)",
    settings: {
      enabled: true,
      keyColorHex: "#00b140",
      similarity: 0.22,
      smoothness: 0.11,
      spillSuppression: 0.7,
      edgeChokePx: 1,
    },
  },
  blue_screen: {
    label: "Blue Screen (#0000FF)",
    settings: {
      enabled: true,
      keyColorHex: "#0000ff",
      similarity: 0.23,
      smoothness: 0.1,
      spillSuppression: 0.68,
      edgeChokePx: 1,
    },
  },
  magenta_key: {
    label: "Magenta (#FF00FF)",
    settings: {
      enabled: true,
      keyColorHex: "#ff00ff",
      similarity: 0.22,
      smoothness: 0.1,
      spillSuppression: 0.7,
      edgeChokePx: 1,
    },
  },
};

export const DEFAULT_ANIMATED_MEDIA_CONFIG: CharacterAnimatedMediaConfig = {
  enabled: true,
  fallbackToDefaultLoop: true,
  fallbackToStillPortraits: true,
  slots: {},
};

function clampNum(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function normalizeHexColor(hex: string | undefined, fallback = "#00ff00"): string {
  if (!hex || typeof hex !== "string") return fallback;
  const cleaned = hex.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(cleaned)) return cleaned;
  return fallback;
}

export function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeHexColor(hex);
  return {
    r: parseInt(safe.slice(1, 3), 16),
    g: parseInt(safe.slice(3, 5), 16),
    b: parseInt(safe.slice(5, 7), 16),
  };
}

export function clampChromaKeySettings(
  input: Partial<ChromaKeySettings> | undefined,
  fallback: ChromaKeySettings = DEFAULT_CHROMA_KEY_SETTINGS,
): ChromaKeySettings {
  return {
    enabled: typeof input?.enabled === "boolean" ? input.enabled : fallback.enabled,
    keyColorHex: normalizeHexColor(input?.keyColorHex, fallback.keyColorHex),
    similarity: clampNum(
      input?.similarity ?? fallback.similarity,
      CHROMA_KEY_LIMITS.similarity.min,
      CHROMA_KEY_LIMITS.similarity.max,
      fallback.similarity,
    ),
    smoothness: clampNum(
      input?.smoothness ?? fallback.smoothness,
      CHROMA_KEY_LIMITS.smoothness.min,
      CHROMA_KEY_LIMITS.smoothness.max,
      fallback.smoothness,
    ),
    spillSuppression: clampNum(
      input?.spillSuppression ?? fallback.spillSuppression,
      CHROMA_KEY_LIMITS.spillSuppression.min,
      CHROMA_KEY_LIMITS.spillSuppression.max,
      fallback.spillSuppression,
    ),
    edgeChokePx: Math.round(
      clampNum(
        input?.edgeChokePx ?? fallback.edgeChokePx,
        CHROMA_KEY_LIMITS.edgeChokePx.min,
        CHROMA_KEY_LIMITS.edgeChokePx.max,
        fallback.edgeChokePx,
      ),
    ),
  };
}

/**
 * Converts 8-bit RGB (0..255) to normalized YCbCr chroma coordinates (Cb, Cr in [-0.5, 0.5]).
 */
export function rgbToCbCr(r: number, g: number, b: number): { cb: number; cr: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const cb = -0.168736 * rn - 0.331264 * gn + 0.5 * bn;
  const cr = 0.5 * rn - 0.418688 * gn - 0.081312 * bn;
  return { cb, cr };
}

export interface KeyedPixelResult {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

/**
 * Computes YCbCr chroma-key alpha and channel-aware spill suppression for a single pixel.
 */
export function computeChromaKeyPixel(
  r: number,
  g: number,
  b: number,
  keyCb: number,
  keyCr: number,
  dominantChannel: "green" | "blue" | "magenta",
  settings: ChromaKeySettings,
): KeyedPixelResult {
  const { cb, cr } = rgbToCbCr(r, g, b);
  const dist = Math.hypot(cb - keyCb, cr - keyCr);
  const sim = settings.similarity;
  const smooth = Math.max(0.005, settings.smoothness);

  let alpha = 1;
  if (dist <= sim) {
    alpha = 0;
  } else if (dist < sim + smooth) {
    const t = (dist - sim) / smooth;
    alpha = t * t * (3 - 2 * t);
  }

  let outR = r;
  let outG = g;
  let outB = b;

  // Spill suppression neutralizes green/blue/magenta bounce light along hair & clothing edges
  if (alpha > 0 && settings.spillSuppression > 0) {
    const spillProx = Math.max(0, Math.min(1, 1 - (dist - sim) / (smooth * 2.4 + 0.12)));
    const despillAmt = settings.spillSuppression * (0.35 + 0.65 * spillProx);

    if (dominantChannel === "green") {
      const avgRB = (r + b) * 0.5;
      if (g > avgRB) {
        outG = Math.round(g - (g - avgRB) * despillAmt);
      }
    } else if (dominantChannel === "blue") {
      const avgRG = (r + g) * 0.5;
      if (b > avgRG) {
        outB = Math.round(b - (b - avgRG) * despillAmt);
      }
    } else {
      const excessR = Math.max(0, r - g);
      const excessB = Math.max(0, b - g);
      const magExcess = Math.min(excessR, excessB);
      if (magExcess > 0) {
        outR = Math.round(r - magExcess * despillAmt * 0.85);
        outB = Math.round(b - magExcess * despillAmt * 0.85);
      }
    }
  }

  return {
    r: Math.max(0, Math.min(255, outR)),
    g: Math.max(0, Math.min(255, outG)),
    b: Math.max(0, Math.min(255, outB)),
    a: Math.max(0, Math.min(255, Math.round(alpha * 255))),
  };
}

function detectDominantKeyChannel(keyR: number, keyG: number, keyB: number): "green" | "blue" | "magenta" {
  if (keyR > 160 && keyB > 160 && keyG < 120) return "magenta";
  if (keyB >= keyG && keyB > keyR) return "blue";
  return "green";
}

/**
 * Applies YCbCr chroma-key matting, spill suppression, and optional edge choke
 * directly in-place onto a 32-bit RGBA pixel buffer (Uint8ClampedArray or Uint8Array).
 */
export function applyChromaKeyToRgbaBuffer(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  rawSettings: ChromaKeySettings,
): void {
  const settings = clampChromaKeySettings(rawSettings);
  if (!settings.enabled || width <= 0 || height <= 0) return;

  const { r: keyR, g: keyG, b: keyB } = parseHexRgb(settings.keyColorHex);
  const { cb: keyCb, cr: keyCr } = rgbToCbCr(keyR, keyG, keyB);
  const dominant = detectDominantKeyChannel(keyR, keyG, keyB);
  const totalPixels = width * height;

  for (let i = 0; i < totalPixels; i += 1) {
    const off = i * 4;
    const origAlpha = rgba[off + 3] ?? 255;
    if (origAlpha === 0) continue;

    const keyed = computeChromaKeyPixel(
      rgba[off] ?? 0,
      rgba[off + 1] ?? 0,
      rgba[off + 2] ?? 0,
      keyCb,
      keyCr,
      dominant,
      settings,
    );

    const combinedAlpha = Math.round((keyed.a * origAlpha) / 255);
    if (combinedAlpha <= 3) {
      rgba[off] = 0;
      rgba[off + 1] = 0;
      rgba[off + 2] = 0;
      rgba[off + 3] = 0;
    } else {
      rgba[off] = keyed.r;
      rgba[off + 1] = keyed.g;
      rgba[off + 2] = keyed.b;
      rgba[off + 3] = combinedAlpha;
    }
  }

  // Optional 1-2px edge choke to trim subtle chroma compression halo without eating hair
  const choke = settings.edgeChokePx;
  if (choke > 0) {
    for (let pass = 0; pass < choke; pass += 1) {
      const prevAlpha = new Uint8Array(totalPixels);
      for (let i = 0; i < totalPixels; i += 1) {
        prevAlpha[i] = rgba[i * 4 + 3] ?? 0;
      }
      for (let y = 1; y < height - 1; y += 1) {
        const row = y * width;
        for (let x = 1; x < width - 1; x += 1) {
          const idx = row + x;
          const a = prevAlpha[idx] ?? 0;
          if (a === 0) continue;
          const minNeighbor = Math.min(
            prevAlpha[idx - 1] ?? 0,
            prevAlpha[idx + 1] ?? 0,
            prevAlpha[idx - width] ?? 0,
            prevAlpha[idx + width] ?? 0,
          );
          if (minNeighbor < a) {
            const nextA = Math.round(minNeighbor * 0.55 + a * 0.45);
            rgba[idx * 4 + 3] = nextA <= 6 ? 0 : nextA;
          }
        }
      }
    }
  }
}

export interface SpritesheetGridLayout {
  readonly cols: number;
  readonly rows: number;
  readonly frameCount: number;
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly sheetWidth: number;
  readonly sheetHeight: number;
}

/**
 * Computes a compact, GPU-safe RGBA spritesheet grid layout (respecting maxTextureSize).
 */
export function computeSpritesheetGridLayout(
  requestedFrames: number,
  frameWidth: number,
  frameHeight: number,
  maxTextureSize = 4096,
): SpritesheetGridLayout {
  const safeW = Math.max(64, Math.round(frameWidth));
  const safeH = Math.max(64, Math.round(frameHeight));
  const maxCols = Math.max(1, Math.floor(maxTextureSize / safeW));
  const maxRows = Math.max(1, Math.floor(maxTextureSize / safeH));
  const cappedFrames = Math.max(1, Math.min(Math.round(requestedFrames), maxCols * maxRows));

  const idealCols = Math.ceil(Math.sqrt(cappedFrames * (safeH / safeW)));
  const cols = Math.max(1, Math.min(maxCols, Math.min(cappedFrames, idealCols)));
  const rows = Math.max(1, Math.ceil(cappedFrames / cols));

  return {
    cols,
    rows,
    frameCount: cappedFrames,
    frameWidth: safeW,
    frameHeight: safeH,
    sheetWidth: cols * safeW,
    sheetHeight: rows * safeH,
  };
}

export interface SpritesheetFrameRect {
  readonly frameIndex: number;
  readonly col: number;
  readonly row: number;
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
}

/**
 * Resolves the active looping frame coordinates for a baked transparent spritesheet.
 */
export function computeSpritesheetFrameCoords(
  elapsedSec: number,
  slot: Pick<
    AnimatedExpressionMediaSlot,
    "fps" | "frameCount" | "cols" | "frameWidth" | "frameHeight" | "playbackRate"
  >,
): SpritesheetFrameRect {
  const total = Math.max(1, Math.floor(slot.frameCount));
  const fps = Math.max(1, slot.fps * Math.max(0.1, slot.playbackRate));
  const rawFrame = Math.floor(Math.max(0, elapsedSec) * fps);
  const frameIndex = rawFrame % total;
  const cols = Math.max(1, Math.floor(slot.cols));
  const col = frameIndex % cols;
  const row = Math.floor(frameIndex / cols);

  return {
    frameIndex,
    col,
    row,
    sx: col * slot.frameWidth,
    sy: row * slot.frameHeight,
    sw: slot.frameWidth,
    sh: slot.frameHeight,
  };
}

/**
 * Resolves the active animated media slot (direct chroma-key video or baked spritesheet)
 * for a character & expression. Returns null when none matches (triggering automatic
 * fallback to bespoke still expression portraits).
 */
export function resolveCharacterAnimatedMediaSlot(
  config: CharacterAnimatedMediaConfig | null | undefined,
  expression: CharacterExpression,
  speakingOpen = false,
  reducedMotion = false,
): AnimatedExpressionMediaSlot | null {
  if (!config || !config.enabled || reducedMotion) return null;

  if (speakingOpen && config.slots.talk_open?.mediaUrl) {
    return config.slots.talk_open;
  }
  const exact = config.slots[expression];
  if (exact?.mediaUrl) {
    return exact;
  }
  // Only fall back to default loop when enabled AND expression is neutral/default
  // (or whenever user opted into default loop fallback for all unmapped expressions)
  if (config.fallbackToDefaultLoop && config.slots.default?.mediaUrl) {
    if (!config.fallbackToStillPortraits || expression === "neutral") {
      return config.slots.default;
    }
  }
  return null;
}
