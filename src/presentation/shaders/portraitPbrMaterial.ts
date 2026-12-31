/**
 * Still-Portrait PBR Material Engine (Tangent Normal + Packed ORM + Dynamic Wetness + Emissive Rim).
 *
 * Designed for 800x1200 WebP neutral-studio character portraits paired with dedicated
 * rain-soaked (`_wet`) variants and the Painterly Style Unifier pass:
 *   - Packs Ambient Occlusion (R), Roughness (G), and Metalness (B) into a single ORM buffer
 *   - Applies soft painterly specular lighting + dynamic wetness cloth darkening/sheen
 *   - Preserves transparent alpha (0% opacity outside silhouette) with deterministic CPU fallback
 */

export interface PortraitPbrConfig {
  readonly enabled: boolean;
  /** Normal map relief intensity (0.0..2.5) */
  readonly normalDepth: number;
  /** Cavity ambient occlusion strength (0.0..1.0) */
  readonly aoStrength: number;
  /** Soft painterly specular highlight multiplier (0.0..1.0) */
  readonly specularStrength: number;
  /** Dynamic wetness sheen and fabric darkening (0.0..1.0); supplements dedicated _wet art */
  readonly wetness: number;
  /** Optional subtle emissive rim accent for streetlights / CRT / neon (0.0..1.0) */
  readonly emissiveRimStrength: number;
  /** Normalized stage light X position (0.0..1.0) */
  readonly lightX: number;
  /** Normalized stage light Y position (0.0..1.0) */
  readonly lightY: number;
  /** Normalized RGB light color (0.0..1.0 each) */
  readonly lightColorRgb: readonly [number, number, number];
  /** Normalized RGB ambient fill color (0.0..1.0 each) */
  readonly ambientColorRgb: readonly [number, number, number];
}

export interface ExtractedPortraitPbrMaps {
  readonly width: number;
  readonly height: number;
  /** Tangent-space RGB normal map (RGBA Uint8ClampedArray) */
  readonly normalRgba: Uint8ClampedArray;
  /** Channel-packed ORM texture: R = AO, G = Roughness, B = Metalness, A = Alpha */
  readonly ormRgba: Uint8ClampedArray;
}

export const DEFAULT_PORTRAIT_PBR_CONFIG: PortraitPbrConfig = {
  enabled: true,
  normalDepth: 1.15,
  aoStrength: 0.45,
  specularStrength: 0.42,
  wetness: 0.0,
  emissiveRimStrength: 0.22,
  lightX: 0.66,
  lightY: 0.32,
  lightColorRgb: [1.0, 0.84, 0.64],
  ambientColorRgb: [0.46, 0.5, 0.58],
};

let activePortraitPbrConfig: PortraitPbrConfig = DEFAULT_PORTRAIT_PBR_CONFIG;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return value < min ? min : value > max ? max : value;
}

function clampRgb(
  rgb: readonly [number, number, number] | undefined,
  fallback: readonly [number, number, number],
): readonly [number, number, number] {
  if (!rgb) return fallback;
  return [
    clamp(rgb[0], 0, 1.5),
    clamp(rgb[1], 0, 1.5),
    clamp(rgb[2], 0, 1.5),
  ];
}

export function normalizePortraitPbrConfig(
  partial?: Partial<PortraitPbrConfig>,
): PortraitPbrConfig {
  const base = DEFAULT_PORTRAIT_PBR_CONFIG;
  return {
    enabled: partial?.enabled ?? base.enabled,
    normalDepth: clamp(partial?.normalDepth ?? base.normalDepth, 0, 2.5),
    aoStrength: clamp(partial?.aoStrength ?? base.aoStrength, 0, 1),
    specularStrength: clamp(
      partial?.specularStrength ?? base.specularStrength,
      0,
      1,
    ),
    wetness: clamp(partial?.wetness ?? base.wetness, 0, 1),
    emissiveRimStrength: clamp(
      partial?.emissiveRimStrength ?? base.emissiveRimStrength,
      0,
      1,
    ),
    lightX: clamp(partial?.lightX ?? base.lightX, 0, 1),
    lightY: clamp(partial?.lightY ?? base.lightY, 0, 1),
    lightColorRgb: clampRgb(partial?.lightColorRgb, base.lightColorRgb),
    ambientColorRgb: clampRgb(partial?.ambientColorRgb, base.ambientColorRgb),
  };
}

export function getActivePortraitPbrConfig(): PortraitPbrConfig {
  return activePortraitPbrConfig;
}

export function setActivePortraitPbrConfig(
  partial: Partial<PortraitPbrConfig>,
): PortraitPbrConfig {
  activePortraitPbrConfig = normalizePortraitPbrConfig({
    ...activePortraitPbrConfig,
    ...partial,
  });
  return activePortraitPbrConfig;
}

/**
 * Deterministically extracts Tangent Normal + Packed ORM (R=AO, G=Roughness, B=Metalness)
 * maps from a neutral-studio portrait RGBA buffer.
 */
export function extractPortraitPbrMaps(
  albedoRgba: Uint8ClampedArray,
  width: number,
  height: number,
): ExtractedPortraitPbrMaps {
  const pixelCount = width * height;
  const lum = new Float32Array(pixelCount);

  for (let i = 0; i < pixelCount; i += 1) {
    const idx = i * 4;
    lum[i] =
      (0.299 * albedoRgba[idx] +
        0.587 * albedoRgba[idx + 1] +
        0.114 * albedoRgba[idx + 2]) /
      255;
  }

  const normalRgba = new Uint8ClampedArray(pixelCount * 4);
  const ormRgba = new Uint8ClampedArray(pixelCount * 4);

  for (let y = 0; y < height; y += 1) {
    const ym = y > 0 ? y - 1 : 0;
    const yp = y + 1 < height ? y + 1 : height - 1;
    const y2m = y > 2 ? y - 2 : 0;
    const y2p = y + 2 < height ? y + 2 : height - 1;

    for (let x = 0; x < width; x += 1) {
      const xm = x > 0 ? x - 1 : 0;
      const xp = x + 1 < width ? x + 1 : width - 1;
      const x2m = x > 2 ? x - 2 : 0;
      const x2p = x + 2 < width ? x + 2 : width - 1;
      const i = y * width + x;
      const idx = i * 4;
      const alpha = albedoRgba[idx + 3];

      if (alpha < 4) {
        normalRgba[idx] = 128;
        normalRgba[idx + 1] = 128;
        normalRgba[idx + 2] = 255;
        normalRgba[idx + 3] = 0;
        ormRgba[idx] = 255;
        ormRgba[idx + 1] = 220;
        ormRgba[idx + 2] = 0;
        ormRgba[idx + 3] = 0;
        continue;
      }

      const tl = lum[ym * width + xm];
      const t = lum[ym * width + x];
      const tr = lum[ym * width + xp];
      const l = lum[y * width + xm];
      const r = lum[y * width + xp];
      const bl = lum[yp * width + xm];
      const b = lum[yp * width + x];
      const br = lum[yp * width + xp];

      const dx = tr + 2 * r + br - (tl + 2 * l + bl);
      const dy = bl + 2 * b + br - (tl + 2 * t + tr);

      const nxCurve = (x / Math.max(1, width) - 0.5) * 0.52;
      const nyCurve = (y / Math.max(1, height) - 0.42) * 0.16;
      let nx = -dx * 2.1 + nxCurve;
      let ny = -dy * 2.1 + nyCurve;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      normalRgba[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normalRgba[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalRgba[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalRgba[idx + 3] = alpha;

      const avgNeighborhood =
        (lum[y2m * width + x2m] +
          lum[y2m * width + x] +
          lum[y2m * width + x2p] +
          lum[y * width + x2m] +
          lum[y * width + x2p] +
          lum[y2p * width + x2m] +
          lum[y2p * width + x] +
          lum[y2p * width + x2p]) *
        0.125;
      const ao = clamp(
        0.72 + (lum[i] - avgNeighborhood) * 2.4 + lum[i] * 0.28,
        0,
        1,
      );

      const rCol = albedoRgba[idx] / 255;
      const gCol = albedoRgba[idx + 1] / 255;
      const bCol = albedoRgba[idx + 2] / 255;
      const sat = Math.max(rCol, gCol, bCol) - Math.min(rCol, gCol, bCol);
      const isSkin =
        rCol > 0.45 &&
        rCol > gCol &&
        gCol > bCol &&
        rCol - bCol > 0.08 &&
        y < height * 0.35;
      const isMetal =
        lum[i] > 0.72 && sat < 0.14 && y > height * 0.08 && y < height * 0.55;
      const baseRough = isMetal ? 0.24 : isSkin ? 0.52 : 0.78;
      const roughness = clamp(baseRough - (lum[i] - 0.5) * 0.12, 0.15, 0.95);
      const metalness = isMetal ? 0.85 : 0.04;

      ormRgba[idx] = Math.round(ao * 255);
      ormRgba[idx + 1] = Math.round(roughness * 255);
      ormRgba[idx + 2] = Math.round(metalness * 255);
      ormRgba[idx + 3] = alpha;
    }
  }

  return { width, height, normalRgba, ormRgba };
}

/**
 * Applies Normal-mapped soft PBR lighting, AO, ORM roughness/metalness,
 * dynamic wetness darkening/sheen, and subtle emissive rim strictly inside opaque alpha.
 */
export function applyPortraitPbrToImageData(
  albedoRgba: Uint8ClampedArray,
  width: number,
  height: number,
  config: PortraitPbrConfig,
  precomputedMaps?: ExtractedPortraitPbrMaps,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(albedoRgba.length);
  if (!config.enabled) {
    out.set(albedoRgba);
    return out;
  }

  const maps =
    precomputedMaps ?? extractPortraitPbrMaps(albedoRgba, width, height);
  const norm = maps.normalRgba;
  const orm = maps.ormRgba;

  const [lr, lg, lb] = config.lightColorRgb;
  const [ar, ag, ab] = config.ambientColorRgb;

  for (let y = 0; y < height; y += 1) {
    const uvY = y / Math.max(1, height);
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const alpha = albedoRgba[idx + 3];
      if (alpha < 4) {
        out[idx] = 0;
        out[idx + 1] = 0;
        out[idx + 2] = 0;
        out[idx + 3] = 0;
        continue;
      }

      const uvX = x / Math.max(1, width);
      const rawAo = orm[idx] / 255;
      const rawRough = orm[idx + 1] / 255;
      const metalness = orm[idx + 2] / 255;

      const ao = 1 + (rawAo - 1) * config.aoStrength;
      const roughness = clamp(
        rawRough * (1 - config.wetness * 0.62),
        0.12,
        0.96,
      );

      // Wet cloth absorbs light realistically
      const wetDarken = 1 - config.wetness * 0.24 * (1 - metalness);
      const albR = (albedoRgba[idx] / 255) * wetDarken;
      const albG = (albedoRgba[idx + 1] / 255) * wetDarken;
      const albB = (albedoRgba[idx + 2] / 255) * wetDarken;

      let nx = ((norm[idx] / 255) * 2 - 1) * config.normalDepth;
      let ny = ((norm[idx + 1] / 255) * 2 - 1) * config.normalDepth;
      let nz = (norm[idx + 2] / 255) * 2 - 1;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;

      let lx = (config.lightX - uvX) * 1.9;
      let ly = (config.lightY - uvY) * 1.9;
      let lz = 0.55;
      const lLen = Math.hypot(lx, ly, lz) || 1;
      lx /= lLen;
      ly /= lLen;
      lz /= lLen;

      const nDotL = Math.max(0, nx * lx + ny * ly + nz * lz);
      const wrapDiffuse = Math.max(0, (nx * lx + ny * ly + nz * lz + 0.35) / 1.35);

      let hx = lx;
      let hy = ly;
      let hz = lz + 1;
      const hLen = Math.hypot(hx, hy, hz) || 1;
      hx /= hLen;
      hy /= hLen;
      hz /= hLen;

      const nDotH = Math.max(0, nx * hx + ny * hy + nz * hz);
      const shininess = 42 - roughness * 36;
      const specPow = Math.pow(nDotH, shininess);
      const specMask =
        (1 - roughness * 0.85) * (config.specularStrength + config.wetness * 0.55) * 0.65;

      const specR = (1 + (albR - 1) * metalness) * lr * specPow * specMask;
      const specG = (1 + (albG - 1) * metalness) * lg * specPow * specMask;
      const specB = (1 + (albB - 1) * metalness) * lb * specPow * specMask;

      const rim =
        Math.pow(1 - Math.max(0, nz), 2.4) *
        (0.25 + nDotL * 0.75) *
        (config.emissiveRimStrength * 0.7 + config.wetness * 0.22);

      const outR = (albR * (ar * 0.95 + lr * wrapDiffuse * 0.82) + specR + lr * rim) * ao;
      const outG = (albG * (ag * 0.95 + lg * wrapDiffuse * 0.82) + specG + lg * rim) * ao;
      const outB = (albB * (ab * 0.95 + lb * wrapDiffuse * 0.82) + specB + lb * rim) * ao;

      out[idx] = Math.round(clamp(outR, 0, 1) * 255);
      out[idx + 1] = Math.round(clamp(outG, 0, 1) * 255);
      out[idx + 2] = Math.round(clamp(outB, 0, 1) * 255);
      out[idx + 3] = alpha;
    }
  }

  return out;
}

export function applyPortraitPbrToCanvas(
  sourceCanvas: HTMLCanvasElement,
  config: PortraitPbrConfig,
  targetCanvas: HTMLCanvasElement = sourceCanvas,
  precomputedMaps?: ExtractedPortraitPbrMaps,
): boolean {
  if (!config.enabled) return false;
  const srcCtx = sourceCanvas.getContext("2d");
  const dstCtx = targetCanvas.getContext("2d");
  if (!srcCtx || !dstCtx) return false;

  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  if (width <= 0 || height <= 0) return false;

  const imageData = srcCtx.getImageData(0, 0, width, height);
  const lit = applyPortraitPbrToImageData(
    imageData.data,
    width,
    height,
    config,
    precomputedMaps,
  );
  const outImageData = dstCtx.createImageData(width, height);
  outImageData.data.set(lit);
  dstCtx.putImageData(outImageData, 0, 0);
  return true;
}
