import type {
  ArchitecturalGeometryProfile,
  EmissiveProfile,
} from "../../world/sceneAnchors";
import type {
  DioramaPropPbrProfile,
  WindowPortalDefinition,
} from "../../world/sceneDiorama";

export interface SurfaceSynthesisOptions {
  readonly cacheKey: string;
  readonly albedoUrl?: string;
  readonly cutoutBackground: boolean;
  readonly geometryProfile?: ArchitecturalGeometryProfile;
  readonly emissiveProfile: EmissiveProfile;
  readonly windowPortal?: WindowPortalDefinition;
  readonly normalStrength: number;
  readonly aoStrength: number;
  readonly heightScale?: number;
  readonly maxResolution?: number;
}

export interface RawSurfaceBuffers {
  readonly width: number;
  readonly height: number;
  readonly diffuse: Uint8ClampedArray;
  readonly normalHeight: Uint8ClampedArray;
  readonly heightMap: Uint8ClampedArray;
  readonly specular: Uint8ClampedArray;
  readonly ao: Uint8ClampedArray;
  readonly emissive: Uint8ClampedArray | null;
  readonly windowMask: Uint8ClampedArray | null;
  readonly portalGlassMask: Uint8ClampedArray | null;
  readonly hasAlpha: boolean;
}

export interface CanvasSurfaceBundle {
  readonly key: string;
  readonly width: number;
  readonly height: number;
  readonly diffuseCanvas: HTMLCanvasElement;
  readonly normalCanvas: HTMLCanvasElement;
  readonly heightCanvas: HTMLCanvasElement;
  readonly emissiveCanvas: HTMLCanvasElement | null;
  readonly windowMaskCanvas: HTMLCanvasElement | null;
  readonly portalGlassMaskCanvas: HTMLCanvasElement | null;
  readonly hasAlpha: boolean;
}

export interface PixelBufferInput {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

export interface ArchitecturalSurfaceSample {
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly specR: number;
  readonly specG: number;
  readonly specB: number;
  readonly cornerAo: number;
  readonly microBumpWeight: number;
}

const RAW_BUFFER_CACHE = new Map<string, Promise<RawSurfaceBuffers>>();
const CANVAS_BUNDLE_CACHE = new Map<string, Promise<CanvasSurfaceBundle>>();
const DECODED_IMAGE_CACHE = new Map<string, Promise<PixelBufferInput>>();

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

async function loadImagePixels(
  url: string,
  maxDim: number,
): Promise<PixelBufferInput> {
  const key = `${url}@max${maxDim}`;
  const cached = DECODED_IMAGE_CACHE.get(key);
  if (cached) {
    return cached;
  }

  const promise = (async () => {
    const img = await loadHtmlImage(url);
    const scale = Math.min(
      1,
      maxDim / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const w = Math.max(32, Math.round(img.naturalWidth * scale));
    const h = Math.max(32, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("2D canvas context unavailable for surface synthesis");
    }
    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    return { width: w, height: h, data: imgData.data };
  })();

  DECODED_IMAGE_CACHE.set(key, promise);
  return promise;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) {
    return x >= edge1 ? 1 : 0;
  }
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function rectFeather(
  u: number,
  v: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  featherU: number,
  featherV: number,
): number {
  const left = smoothstep(u0 - featherU, u0 + featherU, u);
  const right = 1 - smoothstep(u1 - featherU, u1 + featherU, u);
  const top = smoothstep(v0 - featherV, v0 + featherV, v);
  const bottom = 1 - smoothstep(v1 - featherV, v1 + featherV, v);
  return left * right * top * bottom;
}

function ellipseFeather(
  u: number,
  v: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  innerRatio = 0.2,
): number {
  const dx = (u - cx) / Math.max(0.0001, rx);
  const dy = (v - cy) / Math.max(0.0001, ry);
  const dist = Math.sqrt(dx * dx + dy * dy);
  return 1 - smoothstep(innerRatio, 1, dist);
}

function mixSurface(
  a: ArchitecturalSurfaceSample,
  b: ArchitecturalSurfaceSample,
  tRaw: number,
): ArchitecturalSurfaceSample {
  const t = clamp01(tRaw);
  if (t <= 0.0001) return a;
  if (t >= 0.9999) return b;
  const nx = a.nx + (b.nx - a.nx) * t;
  const ny = a.ny + (b.ny - a.ny) * t;
  const nz = a.nz + (b.nz - a.nz) * t;
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  return {
    nx: nx / len,
    ny: ny / len,
    nz: nz / len,
    specR: Math.round(a.specR + (b.specR - a.specR) * t),
    specG: Math.round(a.specG + (b.specG - a.specG) * t),
    specB: Math.round(a.specB + (b.specB - a.specB) * t),
    cornerAo: a.cornerAo + (b.cornerAo - a.cornerAo) * t,
    microBumpWeight:
      a.microBumpWeight + (b.microBumpWeight - a.microBumpWeight) * t,
  };
}

/**
 * Pure 2.5D architectural surface-orientation & material sampler for single-image VN rooms
 * and exterior streets. Uses continuous smoothstep plane blending across all boundaries so
 * Phaser 4.3's WebGL `setLighting(true)` shader renders natural, seamless light gradients
 * with zero sharp rectangular, vertical, or diagonal lighting artifacts.
 */
export function sampleArchitecturalSurface(
  profile: ArchitecturalGeometryProfile,
  u: number,
  v: number,
  lum: number,
): ArchitecturalSurfaceSample {
  if (profile === "bedroom_single") {
    const yCeil =
      u <= 0.43
        ? Math.max(0, ((u - 0.03) / 0.4) * 0.222)
        : u <= 0.972
          ? 0.222 + ((u - 0.43) / 0.542) * (0.138 - 0.222)
          : Math.max(0, 0.138 * (1 - (u - 0.972) / 0.028));

    const yFloor =
      u <= 0.43
        ? 0.97 + (u / 0.43) * (0.737 - 0.97)
        : 0.737 + ((u - 0.43) / 0.542) * (0.8 - 0.737);

    const distCeil = Math.abs(v - yCeil);
    const distFloor = Math.abs(v - yFloor);
    const distLeftCorner =
      v >= yCeil - 0.03 && v <= yFloor + 0.04 ? Math.abs(u - 0.43) : 1;
    const distRightCorner =
      v >= yCeil - 0.03 && v <= yFloor + 0.04 ? Math.abs(u - 0.972) : 1;
    const cornerAo =
      Math.exp(-distCeil / 0.045) * 0.1 +
      Math.exp(-distFloor / 0.045) * 0.12 +
      Math.exp(-distLeftCorner / 0.042) * 0.1 +
      Math.exp(-distRightCorner / 0.038) * 0.08;

    const inWindowGlass = rectFeather(u, v, 0.546, 0.824, 0.268, 0.575, 0.018, 0.018);

    const backWall: ArchitecturalSurfaceSample = {
      nx: -0.22,
      ny: 0,
      nz: 0.97,
      specR: Math.round(lerpNum(20, 16, inWindowGlass)),
      specG: Math.round(lerpNum(20, 18, inWindowGlass)),
      specB: 22,
      cornerAo: cornerAo * (1 - inWindowGlass),
      microBumpWeight: lerpNum(0.26, 0.1, inWindowGlass),
    };
    const leftWall: ArchitecturalSurfaceSample = {
      nx: 0.68,
      ny: 0,
      nz: 0.73,
      specR: 22,
      specG: 21,
      specB: 20,
      cornerAo,
      microBumpWeight: 0.28,
    };
    const rightWall: ArchitecturalSurfaceSample = {
      nx: -0.74,
      ny: 0,
      nz: 0.67,
      specR: 18,
      specG: 18,
      specB: 20,
      cornerAo,
      microBumpWeight: 0.22,
    };
    const ceiling: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: -0.78,
      nz: 0.62,
      specR: 16,
      specG: 16,
      specB: 18,
      cornerAo,
      microBumpWeight: 0.18,
    };
    const plankSheen = 0.55 + 0.45 * Math.min(1, lum * 1.35);
    const floor: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.78,
      nz: 0.62,
      specR: Math.round(162 * plankSheen),
      specG: Math.round(138 * plankSheen),
      specB: Math.round(104 * plankSheen),
      cornerAo,
      microBumpWeight: 0.36,
    };

    let s = backWall;
    s = mixSurface(s, leftWall, 1 - smoothstep(0.36, 0.49, u));
    s = mixSurface(s, rightWall, smoothstep(0.93, 0.99, u));
    s = mixSurface(s, ceiling, 1 - smoothstep(yCeil - 0.045, yCeil + 0.045, v));
    s = mixSurface(s, floor, smoothstep(yFloor - 0.055, yFloor + 0.055, v));
    return s;
  }

  if (profile === "genkan_hallway") {
    const yAlcoveCeil = lerpNum(0.11, 0.19, Math.sin(clamp01((u - 0.28) / 0.38) * Math.PI));
    const yBaseboard = lerpNum(0.77, 0.72, smoothstep(0.3, 0.52, u)) +
      lerpNum(0, 0.08, smoothstep(0.62, 0.96, u));

    const cornerAo =
      Math.exp(-Math.abs(v - yBaseboard) / 0.05) * 0.1 +
      Math.exp(-Math.abs(v - yAlcoveCeil) / 0.05) * 0.08;

    const backWall: ArchitecturalSurfaceSample = {
      nx: -0.06,
      ny: 0,
      nz: 0.99,
      specR: 42,
      specG: 46,
      specB: 50,
      cornerAo,
      microBumpWeight: 0.26,
    };
    const leftSide: ArchitecturalSurfaceSample = {
      nx: 0.34,
      ny: 0,
      nz: 0.94,
      specR: 32,
      specG: 30,
      specB: 28,
      cornerAo: cornerAo * 0.6,
      microBumpWeight: 0.22,
    };
    const rightSide: ArchitecturalSurfaceSample = {
      nx: -0.22,
      ny: 0,
      nz: 0.97,
      specR: 22,
      specG: 22,
      specB: 24,
      cornerAo: cornerAo * 0.6,
      microBumpWeight: 0.2,
    };
    const ceiling: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: -0.64,
      nz: 0.77,
      specR: 18,
      specG: 18,
      specB: 20,
      cornerAo,
      microBumpWeight: 0.2,
    };
    const tileGloss = 0.55 + 0.45 * Math.min(1, lum * 1.25);
    const tileFloor: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.76,
      nz: 0.65,
      specR: Math.round(192 * tileGloss),
      specG: Math.round(195 * tileGloss),
      specB: Math.round(204 * tileGloss),
      cornerAo,
      microBumpWeight: 0.32,
    };

    let s = backWall;
    s = mixSurface(s, leftSide, 1 - smoothstep(0.24, 0.42, u));
    s = mixSurface(s, rightSide, smoothstep(0.62, 0.78, u));
    const ceilW =
      (1 - smoothstep(yAlcoveCeil - 0.055, yAlcoveCeil + 0.055, v)) *
      smoothstep(0.22, 0.34, u) *
      (1 - smoothstep(0.62, 0.74, u));
    s = mixSurface(s, ceiling, ceilW);
    const floorW =
      smoothstep(yBaseboard - 0.05, yBaseboard + 0.04, v) *
      smoothstep(0.22, 0.34, u);
    s = mixSurface(s, tileFloor, floorW);
    return s;
  }

  if (profile === "neighborhood_street") {
    const yGround = lerpNum(0.84, 0.66, smoothstep(0.12, 0.56, u)) +
      lerpNum(0, 0.1, smoothstep(0.58, 0.96, u));

    const skyMid: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0,
      nz: 1,
      specR: 12,
      specG: 12,
      specB: 14,
      cornerAo: 0,
      microBumpWeight: 0.14,
    };
    const leftFacade: ArchitecturalSurfaceSample = {
      nx: 0.36,
      ny: 0,
      nz: 0.93,
      specR: 26,
      specG: 26,
      specB: 28,
      cornerAo: 0.04,
      microBumpWeight: 0.28,
    };
    const rightFacade: ArchitecturalSurfaceSample = {
      nx: -0.36,
      ny: 0,
      nz: 0.93,
      specR: 38,
      specG: 40,
      specB: 44,
      cornerAo: 0.04,
      microBumpWeight: 0.28,
    };
    const asphaltSheen = 0.45 + 0.55 * Math.min(1, lum * 1.2);
    const ground: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.74,
      nz: 0.67,
      specR: Math.round(108 * asphaltSheen),
      specG: Math.round(110 * asphaltSheen),
      specB: Math.round(118 * asphaltSheen),
      cornerAo: Math.exp(-Math.abs(v - yGround) / 0.055) * 0.08,
      microBumpWeight: 0.32,
    };

    let s = skyMid;
    const leftW = (1 - smoothstep(0.32, 0.52, u)) * smoothstep(0.14, 0.34, v);
    const rightW = smoothstep(0.54, 0.74, u) * smoothstep(0.14, 0.32, v);
    s = mixSurface(s, leftFacade, leftW);
    s = mixSurface(s, rightFacade, rightW);
    s = mixSurface(s, ground, smoothstep(yGround - 0.085, yGround + 0.085, v));
    return s;
  }

  if (profile === "corner_mart") {
    const yCeil = lerpNum(0.14, 0.22, smoothstep(0.08, 0.34, u)) -
      lerpNum(0, 0.08, smoothstep(0.76, 0.98, u));
    const yFloor = lerpNum(0.76, 0.72, smoothstep(0.32, 0.52, u));
    const cornerAo =
      Math.exp(-Math.abs(v - yCeil) / 0.055) * 0.08 +
      Math.exp(-Math.abs(v - yFloor) / 0.055) * 0.09;

    const backWall: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0,
      nz: 0.99,
      specR: 26,
      specG: 26,
      specB: 28,
      cornerAo: cornerAo * 0.5,
      microBumpWeight: 0.22,
    };
    const leftWall: ArchitecturalSurfaceSample = {
      nx: 0.36,
      ny: 0,
      nz: 0.93,
      specR: 34,
      specG: 34,
      specB: 36,
      cornerAo,
      microBumpWeight: 0.28,
    };
    const rightGlassWall: ArchitecturalSurfaceSample = {
      nx: -0.34,
      ny: 0,
      nz: 0.94,
      specR: 84,
      specG: 90,
      specB: 98,
      cornerAo: cornerAo * 0.4,
      microBumpWeight: 0.22,
    };
    const ceiling: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: -0.68,
      nz: 0.73,
      specR: 20,
      specG: 20,
      specB: 22,
      cornerAo,
      microBumpWeight: 0.2,
    };
    const tileGloss = 0.55 + 0.45 * Math.min(1, lum * 1.25);
    const tileFloor: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.76,
      nz: 0.65,
      specR: Math.round(186 * tileGloss),
      specG: Math.round(188 * tileGloss),
      specB: Math.round(196 * tileGloss),
      cornerAo,
      microBumpWeight: 0.3,
    };

    let s = backWall;
    s = mixSurface(s, leftWall, 1 - smoothstep(0.26, 0.46, u));
    s = mixSurface(s, rightGlassWall, smoothstep(0.74, 0.92, u));
    s = mixSurface(s, ceiling, 1 - smoothstep(yCeil - 0.065, yCeil + 0.065, v));
    const floorMask =
      smoothstep(yFloor - 0.07, yFloor + 0.07, v) *
      smoothstep(0.14, 0.3, u) *
      (1 - smoothstep(0.84, 0.98, u));
    s = mixSurface(s, tileFloor, floorMask);
    return s;
  }

  if (profile === "school_hallway") {
    // 1-point corridor perspective vanishing toward Library double doors (u=0.53, v=0.47)
    const distFromCenterU = Math.abs(u - 0.53);
    const yCeil = lerpNum(0.325, 0.0, smoothstep(0.09, 0.32, distFromCenterU));
    const yFloor = lerpNum(0.625, 0.96, smoothstep(0.1, 0.36, distFromCenterU));
    const cornerAo =
      Math.exp(-Math.abs(v - yCeil) / 0.05) * 0.14 +
      Math.exp(-Math.abs(v - yFloor) / 0.055) * 0.15 +
      Math.exp(-Math.abs(u - 0.44) / 0.045) * 0.07 +
      Math.exp(-Math.abs(u - 0.62) / 0.045) * 0.07;

    const backWall: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0,
      nz: 0.99,
      specR: 28,
      specG: 26,
      specB: 24,
      cornerAo: cornerAo * 0.72,
      microBumpWeight: 0.28,
    };
    const lockerMetal = smoothstep(0.42, 0.72, v) * (1 - smoothstep(0.18, 0.22, u)) * 0 +
      smoothstep(0.39, 0.45, v) * (1 - smoothstep(0.84, 0.94, v)) * smoothstep(0.2, 0.24, u) * (1 - smoothstep(0.42, 0.45, u));
    const leftWall: ArchitecturalSurfaceSample = {
      nx: 0.48,
      ny: 0,
      nz: 0.87,
      specR: Math.round(36 + lockerMetal * 64),
      specG: Math.round(38 + lockerMetal * 70),
      specB: Math.round(40 + lockerMetal * 74),
      cornerAo,
      microBumpWeight: 0.34,
    };
    const rightWall: ArchitecturalSurfaceSample = {
      nx: -0.48,
      ny: 0,
      nz: 0.87,
      specR: 38,
      specG: 34,
      specB: 30,
      cornerAo,
      microBumpWeight: 0.32,
    };
    const ceiling: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: -0.74,
      nz: 0.67,
      specR: 22,
      specG: 23,
      specB: 26,
      cornerAo,
      microBumpWeight: 0.22,
    };
    const terrazzoGloss = 0.62 + 0.38 * Math.min(1, lum * 1.25);
    const terrazzoFloor: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.78,
      nz: 0.62,
      specR: Math.round(218 * terrazzoGloss),
      specG: Math.round(196 * terrazzoGloss),
      specB: Math.round(158 * terrazzoGloss),
      cornerAo: cornerAo * 0.85,
      microBumpWeight: 0.26,
    };

    let s = backWall;
    s = mixSurface(s, leftWall, 1 - smoothstep(0.41, 0.47, u));
    s = mixSurface(s, rightWall, smoothstep(0.59, 0.66, u));
    s = mixSurface(s, ceiling, 1 - smoothstep(yCeil - 0.055, yCeil + 0.055, v));
    const floorLeftEdge = lerpNum(0.43, 0.21, smoothstep(0.62, 1.0, v));
    const floorRightEdge = lerpNum(0.63, 0.86, smoothstep(0.62, 1.0, v));
    const floorMask =
      smoothstep(0.6, 0.65, v) *
      smoothstep(floorLeftEdge - 0.03, floorLeftEdge + 0.03, u) *
      (1 - smoothstep(floorRightEdge - 0.03, floorRightEdge + 0.03, u));
    s = mixSurface(s, terrazzoFloor, floorMask);
    return s;
  }

  if (profile === "school_classroom") {
    const yCeil = lerpNum(0.06, 0.24, smoothstep(0.05, 0.52, u)) -
      lerpNum(0, 0.08, smoothstep(0.54, 0.96, u));
    const yFloor = lerpNum(0.61, 0.67, smoothstep(0.42, 0.62, u));
    const cornerAo =
      Math.exp(-Math.abs(v - yCeil) / 0.055) * 0.08 +
      Math.exp(-Math.abs(u - 0.52) / 0.065) * 0.07;

    const rightWall: ArchitecturalSurfaceSample = {
      nx: -0.16,
      ny: 0,
      nz: 0.98,
      specR: 22,
      specG: 24,
      specB: 24,
      cornerAo,
      microBumpWeight: 0.24,
    };
    const leftWindowWall: ArchitecturalSurfaceSample = {
      nx: 0.42,
      ny: 0,
      nz: 0.9,
      specR: 24,
      specG: 24,
      specB: 26,
      cornerAo,
      microBumpWeight: 0.24,
    };
    const ceiling: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: -0.68,
      nz: 0.73,
      specR: 18,
      specG: 18,
      specB: 20,
      cornerAo,
      microBumpWeight: 0.2,
    };
    const woodSheen = 0.52 + 0.48 * Math.min(1, lum * 1.3);
    const floor: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.74,
      nz: 0.67,
      specR: Math.round(156 * woodSheen),
      specG: Math.round(134 * woodSheen),
      specB: Math.round(100 * woodSheen),
      cornerAo,
      microBumpWeight: 0.32,
    };

    let s = rightWall;
    s = mixSurface(s, leftWindowWall, 1 - smoothstep(0.4, 0.6, u));
    s = mixSurface(s, ceiling, 1 - smoothstep(yCeil - 0.065, yCeil + 0.065, v));
    s = mixSurface(s, floor, smoothstep(yFloor - 0.075, yFloor + 0.075, v));
    return s;
  }

  if (profile === "school_library") {
    const yCeil = lerpNum(0.06, 0.2, smoothstep(0.06, 0.44, u)) -
      lerpNum(0, 0.07, smoothstep(0.46, 0.94, u));
    const yFloor = lerpNum(0.84, 0.72, smoothstep(0.08, 0.44, u)) +
      lerpNum(0, 0.04, smoothstep(0.46, 0.94, u));
    const cornerAo =
      Math.exp(-Math.abs(v - yCeil) / 0.055) * 0.08 +
      Math.exp(-Math.abs(v - yFloor) / 0.055) * 0.09;

    const backWall: ArchitecturalSurfaceSample = {
      nx: -0.12,
      ny: 0,
      nz: 0.99,
      specR: 22,
      specG: 22,
      specB: 24,
      cornerAo,
      microBumpWeight: 0.24,
    };
    const leftWall: ArchitecturalSurfaceSample = {
      nx: 0.4,
      ny: 0,
      nz: 0.91,
      specR: 32,
      specG: 28,
      specB: 24,
      cornerAo,
      microBumpWeight: 0.28,
    };
    const rightWall: ArchitecturalSurfaceSample = {
      nx: -0.36,
      ny: 0,
      nz: 0.93,
      specR: 18,
      specG: 18,
      specB: 20,
      cornerAo,
      microBumpWeight: 0.22,
    };
    const ceiling: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: -0.68,
      nz: 0.73,
      specR: 16,
      specG: 16,
      specB: 18,
      cornerAo,
      microBumpWeight: 0.18,
    };
    const woodSheen = 0.55 + 0.45 * Math.min(1, lum * 1.32);
    const floor: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.74,
      nz: 0.67,
      specR: Math.round(160 * woodSheen),
      specG: Math.round(134 * woodSheen),
      specB: Math.round(98 * woodSheen),
      cornerAo,
      microBumpWeight: 0.34,
    };

    let s = backWall;
    s = mixSurface(s, leftWall, 1 - smoothstep(0.32, 0.52, u));
    s = mixSurface(s, rightWall, smoothstep(0.84, 0.98, u));
    s = mixSurface(s, ceiling, 1 - smoothstep(yCeil - 0.065, yCeil + 0.065, v));
    s = mixSurface(s, floor, smoothstep(yFloor - 0.075, yFloor + 0.075, v));
    return s;
  }

  if (profile === "motel_room_104") {
    const yCeil = 0.095;
    const yFloor = 0.79;
    const cornerAo =
      Math.exp(-Math.abs(v - yCeil) / 0.055) * 0.08 +
      Math.exp(-Math.abs(v - yFloor) / 0.065) * 0.09;

    const inWin = rectFeather(u, v, 0.35, 0.608, 0.16, 0.555, 0.025, 0.025);
    const backWall: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0,
      nz: 0.99,
      specR: Math.round(lerpNum(22, 18, inWin)),
      specG: Math.round(lerpNum(21, 20, inWin)),
      specB: Math.round(lerpNum(20, 24, inWin)),
      cornerAo: cornerAo * (1 - inWin),
      microBumpWeight: lerpNum(0.24, 0.1, inWin),
    };
    const leftWall: ArchitecturalSurfaceSample = {
      nx: 0.34,
      ny: 0,
      nz: 0.94,
      specR: 34,
      specG: 30,
      specB: 26,
      cornerAo,
      microBumpWeight: 0.26,
    };
    const rightWall: ArchitecturalSurfaceSample = {
      nx: -0.34,
      ny: 0,
      nz: 0.94,
      specR: 48,
      specG: 40,
      specB: 32,
      cornerAo,
      microBumpWeight: 0.28,
    };
    const ceiling: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: -0.62,
      nz: 0.78,
      specR: 16,
      specG: 16,
      specB: 18,
      cornerAo,
      microBumpWeight: 0.18,
    };
    const fabricWarmth = 0.55 + 0.45 * lum;
    const floor: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.66,
      nz: 0.75,
      specR: Math.round(132 * fabricWarmth),
      specG: Math.round(112 * fabricWarmth),
      specB: Math.round(86 * fabricWarmth),
      cornerAo,
      microBumpWeight: 0.3,
    };

    let s = backWall;
    s = mixSurface(s, leftWall, 1 - smoothstep(0.14, 0.36, u));
    s = mixSurface(s, rightWall, smoothstep(0.64, 0.86, u));
    s = mixSurface(s, ceiling, 1 - smoothstep(yCeil - 0.065, yCeil + 0.065, v));
    s = mixSurface(s, floor, smoothstep(yFloor - 0.085, yFloor + 0.085, v));
    return s;
  }

  if (profile === "maple_bus_stop") {
    // Smooth continuous horizon/road curve so there is zero diagonal bar across the road or shops
    const yGround = lerpNum(0.82, 0.66, smoothstep(0.32, 0.68, u));
    const wetGloss = 0.62 + 0.38 * Math.min(1, lum * 1.35);

    const skyMid: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0,
      nz: 1,
      specR: 20,
      specG: 22,
      specB: 26,
      cornerAo: 0,
      microBumpWeight: 0.16,
    };
    const leftShelter: ArchitecturalSurfaceSample = {
      nx: 0.32,
      ny: 0.02,
      nz: 0.94,
      specR: 72,
      specG: 68,
      specB: 66,
      cornerAo: 0.04,
      microBumpWeight: 0.28,
    };
    const rightShops: ArchitecturalSurfaceSample = {
      nx: -0.32,
      ny: 0,
      nz: 0.94,
      specR: 44,
      specG: 42,
      specB: 40,
      cornerAo: 0.04,
      microBumpWeight: 0.28,
    };
    const ground: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.68,
      nz: 0.73,
      specR: Math.round(176 * wetGloss),
      specG: Math.round(172 * wetGloss),
      specB: Math.round(168 * wetGloss),
      cornerAo: Math.exp(-Math.abs(v - yGround) / 0.06) * 0.08,
      microBumpWeight: 0.34,
    };

    let s = skyMid;
    s = mixSurface(s, leftShelter, 1 - smoothstep(0.36, 0.56, u));
    s = mixSurface(s, rightShops, smoothstep(0.64, 0.84, u));
    s = mixSurface(s, ground, smoothstep(yGround - 0.1, yGround + 0.1, v));
    return s;
  }

  if (profile === "starlight_cafe") {
    const woodGloss = 0.56 + 0.44 * Math.min(1, lum * 1.35);
    const backWall: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0,
      nz: 0.99,
      specR: 26,
      specG: 24,
      specB: 22,
      cornerAo: 0.05,
      microBumpWeight: 0.24,
    };
    const leftBooth: ArchitecturalSurfaceSample = {
      nx: 0.32,
      ny: 0,
      nz: 0.94,
      specR: 48,
      specG: 42,
      specB: 36,
      cornerAo: 0.05,
      microBumpWeight: 0.26,
    };
    const rightWindow: ArchitecturalSurfaceSample = {
      nx: -0.34,
      ny: 0,
      nz: 0.94,
      specR: 54,
      specG: 60,
      specB: 72,
      cornerAo: 0.04,
      microBumpWeight: 0.2,
    };
    const tableTop: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.72,
      nz: 0.69,
      specR: Math.round(180 * woodGloss),
      specG: Math.round(146 * woodGloss),
      specB: Math.round(100 * woodGloss),
      cornerAo: Math.exp(-Math.abs(v - 0.755) / 0.055) * 0.08,
      microBumpWeight: 0.34,
    };

    let s = backWall;
    s = mixSurface(s, leftBooth, 1 - smoothstep(0.28, 0.46, u));
    s = mixSurface(s, rightWindow, smoothstep(0.54, 0.7, u));
    s = mixSurface(s, tableTop, smoothstep(0.68, 0.82, v));
    return s;
  }

  if (profile === "school_courtyard") {
    // Clean red-brick Alderbrook High facade + pitched slate roof + wet flagstone & curved asphalt drive
    const yRoofBottom = 0.275;
    const yGround = 0.695;
    const eaveShadowAo =
      Math.exp(-Math.abs(v - yRoofBottom) / 0.036) * 0.22 +
      Math.exp(-Math.abs(v - yGround) / 0.044) * 0.16;

    // Projecting central pediment & flanking brick wings catch directional porch sconces & moonlight cleanly
    const centralPediment = rectFeather(u, v, 0.402, 0.598, 0.14, 0.64, 0.022, 0.024);
    const leftWingBevel = rectFeather(u, v, 0.215, 0.262, 0.27, 0.68, 0.015, 0.02);
    const rightWingBevel = rectFeather(u, v, 0.738, 0.785, 0.27, 0.68, 0.015, 0.02);
    const wingNx = (leftWingBevel - rightWingBevel) * 0.32 + (u - 0.5) * -0.22;

    // Subtle recessed vertical window bays so sconce & moon light carve architectural depth
    const winUpperL = rectFeather(u, v, 0.262, 0.416, 0.302, 0.405, 0.01, 0.01);
    const winUpperR = rectFeather(u, v, 0.588, 0.744, 0.302, 0.405, 0.01, 0.01);
    const winLowerL = rectFeather(u, v, 0.262, 0.416, 0.466, 0.57, 0.01, 0.01);
    const winLowerR = rectFeather(u, v, 0.588, 0.744, 0.466, 0.57, 0.01, 0.01);
    const winRecess = Math.max(winUpperL, winUpperR, winLowerL, winLowerR);

    const brickFacade: ArchitecturalSurfaceSample = {
      nx: wingNx * (1 - centralPediment * 0.4),
      ny: -0.06 + winRecess * 0.12,
      nz: 0.94,
      specR: Math.round(lerpNum(26, 68, winRecess)),
      specG: Math.round(lerpNum(22, 72, winRecess)),
      specB: Math.round(lerpNum(20, 82, winRecess)),
      cornerAo: eaveShadowAo + winRecess * 0.14,
      microBumpWeight: lerpNum(0.84, 0.32, winRecess),
    };

    const roofPitchNx = u < 0.5 ? 0.28 : -0.28;
    const slateRoof: ArchitecturalSurfaceSample = {
      nx: roofPitchNx,
      ny: -0.68,
      nz: 0.68,
      specR: 92,
      specG: 98,
      specB: 112,
      cornerAo: eaveShadowAo * 0.9,
      microBumpWeight: 0.66,
    };

    const stoneGloss = 0.56 + 0.44 * Math.min(1, lum * 1.3);
    const courtyardGround: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.76,
      nz: 0.65,
      specR: Math.round(168 * stoneGloss),
      specG: Math.round(166 * stoneGloss),
      specB: Math.round(172 * stoneGloss),
      cornerAo: eaveShadowAo,
      microBumpWeight: 0.56,
    };

    // Raised stone entrance stairs & central pediment relief
    const stairsMask = rectFeather(u, v, 0.405, 0.595, 0.575, 0.75, 0.025, 0.025);
    const stairsSurf: ArchitecturalSurfaceSample = {
      nx: 0,
      ny: 0.52,
      nz: 0.85,
      specR: 96,
      specG: 92,
      specB: 88,
      cornerAo: eaveShadowAo * 0.95,
      microBumpWeight: 0.76,
    };

    // Two low brick courtyard pillars flanking the walkway
    const pillarLeft = rectFeather(u, v, 0.318, 0.376, 0.648, 0.822, 0.012, 0.014);
    const pillarRight = rectFeather(u, v, 0.628, 0.686, 0.648, 0.822, 0.012, 0.014);
    const pillarMask = Math.max(pillarLeft, pillarRight);
    const pillarSurf: ArchitecturalSurfaceSample = {
      nx: u < 0.5 ? 0.24 : -0.24,
      ny: -0.08,
      nz: 0.95,
      specR: 40,
      specG: 34,
      specB: 30,
      cornerAo: 0.18,
      microBumpWeight: 0.78,
    };

    let s = brickFacade;
    const roofMask =
      (1 - smoothstep(yRoofBottom - 0.03, yRoofBottom + 0.03, v)) *
      rectFeather(u, v, 0.21, 0.79, 0.1, 0.3, 0.02, 0.02);
    s = mixSurface(s, slateRoof, roofMask);
    s = mixSurface(s, courtyardGround, smoothstep(yGround - 0.045, yGround + 0.05, v));
    s = mixSurface(s, stairsSurf, stairsMask);
    s = mixSurface(s, pillarSurf, pillarMask);
    return s;
  }

  return {
    nx: 0,
    ny: 0,
    nz: 1,
    specR: 36,
    specG: 36,
    specB: 38,
    cornerAo: 0,
    microBumpWeight: 0.65,
  };
}

export interface WindowPortalPixelMaskSample {
  readonly cutoutAlpha: number;
  readonly glassWeight: number;
  readonly edgeCondensation: number;
}

/**
 * Pure deterministic window-portal cutout & refractive glass mask evaluator.
 * Supports perspective trapezoid window bays, keepout boxes (e.g. overlapping library
 * banker's lamps), and warm-wood / dark-sash mullion protection so wooden window frames
 * stay 100% opaque while exterior sky and foliage are cleanly punched to alpha = 0.
 */
export function evaluateWindowPortalPixelMask(
  portal: WindowPortalDefinition,
  u: number,
  v: number,
  rByte: number,
  gByte: number,
  bByte: number,
): WindowPortalPixelMaskSample {
  let maxGlassWeight = 0;
  let edgeCondensation = 0;

  const r = rByte / 255;
  const g = gByte / 255;
  const b = bByte / 255;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  // Warm walnut/chestnut wood mullions & dark iron sash hardware stay solid opaque
  const isVeryDark = 1 - smoothstep(0.18, 0.29, lum);
  const isWarmWood =
    smoothstep(0.065, 0.13, r - b) *
    smoothstep(0.028, 0.075, r - g) *
    (1 - smoothstep(0.41, 0.53, lum));
  const mullionProtect = clamp01(Math.max(isVeryDark, isWarmWood));

  let keepoutWeight = 0;
  if (portal.keepouts && portal.keepouts.length > 0) {
    for (let k = 0; k < portal.keepouts.length; k += 1) {
      const ko = portal.keepouts[k];
      if (!ko) continue;
      const f = ko.feather ?? 0.004;
      const wKo = rectFeather(u, v, ko.u0, ko.u1, ko.v0, ko.v1, f, f);
      if (wKo > keepoutWeight) {
        keepoutWeight = wKo;
      }
    }
  }
  const keepoutMask = 1 - keepoutWeight;

  for (let i = 0; i < portal.panes.length; i += 1) {
    const pane = portal.panes[i];
    if (!pane) continue;
    const f = pane.feather ?? 0.003;
    if (u < pane.u0 - f * 2 || u > pane.u1 + f * 2) {
      continue;
    }
    const spanU = Math.max(0.0001, pane.u1 - pane.u0);
    const t = clamp01((u - pane.u0) / spanU);
    const vTop = pane.vTop0 + (pane.vTop1 - pane.vTop0) * t;
    const vBot = pane.vBot0 + (pane.vBot1 - pane.vBot0) * t;
    if (v < vTop - f * 2 || v > vBot + f * 2) {
      continue;
    }

    const left = smoothstep(pane.u0 - f, pane.u0 + f, u);
    const right = 1 - smoothstep(pane.u1 - f, pane.u1 + f, u);
    const top = smoothstep(vTop - f, vTop + f, v);
    const bottom = 1 - smoothstep(vBot - f, vBot + f, v);
    const quadW = left * right * top * bottom;
    if (quadW <= 0.001) {
      continue;
    }

    const protectMullions =
      pane.protectWoodMullions ?? portal.cutoutMode === "wood_mullion_guard";
    const glassW = quadW * keepoutMask * (protectMullions ? 1 - mullionProtect : 1);

    if (glassW > maxGlassWeight) {
      maxGlassWeight = glassW;
      const spanV = Math.max(0.0001, vBot - vTop);
      const localV = clamp01((v - vTop) / spanV);
      const distEdgeU = Math.min(t, 1 - t);
      const distEdgeV = Math.min(localV, 1 - localV);
      const borderProximity =
        1 - smoothstep(0.0, 0.28, Math.min(distEdgeU * 1.4, distEdgeV));
      const sillBias = smoothstep(0.45, 1.0, localV) * 0.45;
      edgeCondensation = clamp01(0.32 + borderProximity * 0.48 + sillBias);
    }
  }

  const clampedGlass = clamp01(maxGlassWeight);
  return {
    cutoutAlpha: clamp01(1 - clampedGlass),
    glassWeight: clampedGlass,
    edgeCondensation: clampedGlass > 0.01 ? edgeCondensation : 0,
  };
}

/**
 * Pure pixel-level 2.5D surface map synthesis:
 * 1. OpenGL 2D Architectural Normal Map (+R right, +G up, +B toward camera).
 * 2. Material Specular & Subtle Corner AO Map (gently baked into diffuse for crisp 2D VN depth).
 * 3. Authored Semantic Emissive, Smoothly Feathered Exterior Sky/Window Glass Mask,
 *    and optional Mullion-Safe Living Window Portal Cutout + Pixel-Locked Refractive Glass Mask.
 */
export function synthesizePbrBuffersFromImageData(
  source: PixelBufferInput,
  options: {
    readonly cutoutBackground: boolean;
    readonly geometryProfile?: ArchitecturalGeometryProfile;
    readonly emissiveProfile: EmissiveProfile;
    readonly windowPortal?: WindowPortalDefinition;
    readonly normalStrength: number;
    readonly aoStrength: number;
    readonly heightScale?: number;
    readonly preserveSourceAlpha?: boolean;
  },
): RawSurfaceBuffers {
  const { width: w, height: h } = source;
  const diffuse = new Uint8ClampedArray(source.data);
  const alphaMask = new Uint8Array(w * h);

  if (options.cutoutBackground) {
    alphaMask.fill(255);
    const sr = diffuse[0] ?? 252;
    const sg = diffuse[1] ?? 248;
    const sb = diffuse[2] ?? 240;

    const visited = new Uint8Array(w * h);
    const stack: number[] = [];

    const isStudioBg = (idx: number): boolean => {
      const p = idx * 4;
      const r = diffuse[p] ?? 0;
      const g = diffuse[p + 1] ?? 0;
      const b = diffuse[p + 2] ?? 0;
      const dist = Math.abs(r - sr) + Math.abs(g - sg) + Math.abs(b - sb);
      return dist < 64 && r > 196 && g > 190 && b > 176;
    };

    const pushIfBg = (x: number, y: number): void => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      if (isStudioBg(idx)) {
        visited[idx] = 1;
        stack.push(idx);
      }
    };

    for (let x = 0; x < w; x += 1) {
      pushIfBg(x, 0);
      pushIfBg(x, h - 1);
    }
    for (let y = 0; y < h; y += 1) {
      pushIfBg(0, y);
      pushIfBg(w - 1, y);
    }

    while (stack.length > 0) {
      const idx = stack.pop() as number;
      diffuse[idx * 4 + 3] = 0;
      alphaMask[idx] = 0;
      const x = idx % w;
      const y = (idx - x) / w;
      pushIfBg(x + 1, y);
      pushIfBg(x - 1, y);
      pushIfBg(x, y + 1);
      pushIfBg(x, y - 1);
    }
  } else {
    for (let i = 0; i < w * h; i += 1) {
      alphaMask[i] = diffuse[i * 4 + 3] ?? 255;
    }
  }

  // Optional Living Interior Window Portal cutout: punches transparent glass apertures
  // while preserving curtains, aluminum tracks, brick piers, wooden mullions, and keepout lamps.
  let portalGlassMask: Uint8ClampedArray | null = null;
  if (options.windowPortal) {
    const portal = options.windowPortal;
    portalGlassMask = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y += 1) {
      const v = (y + 0.5) / h;
      for (let x = 0; x < w; x += 1) {
        const idx = y * w + x;
        const p = idx * 4;
        const u = (x + 0.5) / w;
        const sample = evaluateWindowPortalPixelMask(
          portal,
          u,
          v,
          diffuse[p] ?? 0,
          diffuse[p + 1] ?? 0,
          diffuse[p + 2] ?? 0,
        );
        const nextAlpha = Math.round((alphaMask[idx] ?? 255) * sample.cutoutAlpha);
        diffuse[p + 3] = nextAlpha;
        alphaMask[idx] = nextAlpha;

        portalGlassMask[p] = Math.round(sample.edgeCondensation * 255);
        portalGlassMask[p + 1] = Math.round(sample.glassWeight * 255);
        portalGlassMask[p + 2] = 0;
        portalGlassMask[p + 3] = 255;
      }
    }
  }

  const heightField = new Float32Array(w * h);
  const heightMap = new Uint8ClampedArray(w * h * 4);
  const heightScale = options.heightScale ?? 0.65;
  for (let i = 0; i < w * h; i += 1) {
    const p = i * 4;
    const lum =
      (0.299 * (diffuse[p] ?? 0) +
        0.587 * (diffuse[p + 1] ?? 0) +
        0.114 * (diffuse[p + 2] ?? 0)) /
      255;
    heightField[i] = lum;
    const hVal = Math.round(
      Math.max(0, Math.min(255, (0.5 + (lum - 0.5) * heightScale) * 255)),
    );
    heightMap[p] = hVal;
    heightMap[p + 1] = hVal;
    heightMap[p + 2] = hVal;
    heightMap[p + 3] = alphaMask[i] ?? 255;
  }

  const sampleH = (x: number, y: number): number => {
    const cx = x < 0 ? 0 : x >= w ? w - 1 : x;
    const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
    return heightField[cy * w + cx] ?? 0.5;
  };

  const normalHeight = new Uint8ClampedArray(w * h * 4);
  const specular = new Uint8ClampedArray(w * h * 4);
  const geomProfile: ArchitecturalGeometryProfile =
    options.geometryProfile ?? "none";
  const strength = Math.max(
    0.1,
    options.normalStrength * (1.7 + heightScale * 0.65),
  );

  for (let y = 0; y < h; y += 1) {
    const vNorm = y / Math.max(1, h - 1);
    for (let x = 0; x < w; x += 1) {
      const uNorm = x / Math.max(1, w - 1);
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const idx = y * w + x;
      const lum = heightField[idx] ?? 0.5;
      const surf = sampleArchitecturalSurface(geomProfile, uNorm, vNorm, lum);

      const microScale = strength * surf.microBumpWeight;
      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * microScale;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * microScale;

      const rawNx = surf.nx - dX * 0.42;
      const rawNy = surf.ny + dY * 0.42;
      const rawNz = Math.max(0.28, surf.nz);
      const invLen =
        1 / Math.sqrt(rawNx * rawNx + rawNy * rawNy + rawNz * rawNz);

      const p = idx * 4;
      normalHeight[p] = Math.round((rawNx * invLen * 0.5 + 0.5) * 255);
      normalHeight[p + 1] = Math.round((rawNy * invLen * 0.5 + 0.5) * 255);
      normalHeight[p + 2] = Math.round((rawNz * invLen * 0.5 + 0.5) * 255);
      normalHeight[p + 3] = 255;

      specular[p] = surf.specR;
      specular[p + 1] = surf.specG;
      specular[p + 2] = surf.specB;
      specular[p + 3] = 255;
    }
  }

  const ao = new Uint8ClampedArray(w * h * 4);
  const aoWeight = Math.max(0, Math.min(1, options.aoStrength));
  const step = 3;

  for (let y = 0; y < h; y += 1) {
    const vNorm = y / Math.max(1, h - 1);
    for (let x = 0; x < w; x += 1) {
      const uNorm = x / Math.max(1, w - 1);
      const idx = y * w + x;
      const center = heightField[idx] ?? 0.5;
      const localAvg =
        (sampleH(x - step, y) +
          sampleH(x + step, y) +
          sampleH(x, y - step) +
          sampleH(x, y + step) +
          sampleH(x - step * 2, y - step * 2) +
          sampleH(x + step * 2, y + step * 2)) /
        6;

      const cavity = Math.max(0, (localAvg - center) * 1.6);
      const surf = sampleArchitecturalSurface(geomProfile, uNorm, vNorm, center);

      const occlusion = Math.max(
        0.58,
        1 - (cavity + surf.cornerAo) * aoWeight * 0.65,
      );
      const val = Math.round(occlusion * 255);
      const p = idx * 4;
      ao[p] = val;
      ao[p + 1] = val;
      ao[p + 2] = val;
      ao[p + 3] = 255;

      if (geomProfile !== "none") {
        const aoFactor = 0.72 + 0.28 * occlusion;
        diffuse[p] = Math.round((diffuse[p] ?? 0) * aoFactor);
        diffuse[p + 1] = Math.round((diffuse[p + 1] ?? 0) * aoFactor);
        diffuse[p + 2] = Math.round((diffuse[p + 2] ?? 0) * aoFactor);
      }
    }
  }

  const needsWindowMask =
    options.emissiveProfile === "bedroom_window" ||
    options.emissiveProfile === "motel_room_104" ||
    options.emissiveProfile === "maple_bus_stop" ||
    options.emissiveProfile === "starlight_cafe" ||
    options.emissiveProfile === "genkan_closed_glass" ||
    options.emissiveProfile === "genkan_door_open" ||
    options.emissiveProfile === "street_lamps" ||
    options.emissiveProfile === "mart_coolers" ||
    options.emissiveProfile === "classroom_windows" ||
    options.emissiveProfile === "school_hallway" ||
    options.emissiveProfile === "library_windows";

  let emissive: Uint8ClampedArray | null = null;
  const windowMask = needsWindowMask
    ? new Uint8ClampedArray(w * h * 4)
    : null;

  if (options.emissiveProfile !== "none") {
    emissive = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y += 1) {
      const v = y / Math.max(1, h - 1);
      for (let x = 0; x < w; x += 1) {
        const idx = y * w + x;
        const p = idx * 4;
        if ((alphaMask[idx] ?? 0) < 20) {
          emissive[p + 3] = 0;
          continue;
        }
        const ux = x / Math.max(1, w - 1);
        const r = diffuse[p] ?? 0;
        const g = diffuse[p + 1] ?? 0;
        const b = diffuse[p + 2] ?? 0;
        const lum = heightField[idx] ?? 0;

        // Smooth continuous neutral-sky chroma weight (eliminates binary salt-and-pepper noise)
        const neutralSkyWeight =
          (1 - smoothstep(10, 30, Math.abs(r - g))) *
          (1 - smoothstep(12, 34, Math.abs(g - b))) *
          (1 - smoothstep(8, 28, r - b));
        const notWoodMullion = 1 - smoothstep(16, 30, r - b);

        let eR = 0;
        let eG = 0;
        let eB = 0;
        let maskAlpha = 0;

        switch (options.emissiveProfile) {
          case "bedroom_window": {
            const tWin = clamp01((ux - 0.55) / (0.824 - 0.55));
            const vTop = 0.292 - tWin * 0.025;
            const vBot = 0.568 + tWin * 0.011;
            const winEnv = rectFeather(ux, v, 0.552, 0.822, vTop, vBot, 0.012, 0.012);
            const lampCutout = 1 - ellipseFeather(ux, v, 0.573, 0.468, 0.019, 0.026, 0.45);
            const crtCutout = 1 - rectFeather(ux, v, 0.586, 0.642, 0.506, 0.62, 0.01, 0.01);
            const glassW = winEnv * lampCutout * crtCutout * notWoodMullion * smoothstep(0.4, 0.56, lum);
            if (glassW > 0.01) {
              maskAlpha = Math.round(255 * glassW);
              const strengthW = smoothstep(0.6, 0.86, lum) * glassW;
              eR = r * strengthW;
              eG = g * strengthW;
              eB = b * strengthW;
            }
            break;
          }
          case "genkan_closed_glass":
          case "genkan_door_open": {
            const skyEnv =
              rectFeather(ux, v, 0.56, 1.05, -0.05, 0.46, 0.08, 0.08) *
              smoothstep(0.4, 0.62, lum) *
              neutralSkyWeight;
            maskAlpha = Math.round(210 * skyEnv);

            const b1 = ellipseFeather(ux, v, 0.485, 0.175, 0.028, 0.036, 0.18);
            const b2 = ellipseFeather(ux, v, 0.508, 0.282, 0.024, 0.028, 0.18);
            const bulkW = Math.max(b1, b2) * smoothstep(0.36, 0.62, lum);
            if (bulkW > 0.01) {
              eR = 255 * bulkW;
              eG = 216 * bulkW;
              eB = 148 * bulkW;
            }
            break;
          }
          case "mart_coolers": {
            // Smoothly feathered right timber storefront window (zero hard vertical seam or speckles)
            const winEnv =
              rectFeather(ux, v, 0.79, 0.995, 0.09, 0.84, 0.038, 0.045) *
              smoothstep(0.46, 0.72, lum) *
              neutralSkyWeight *
              notWoodMullion;
            maskAlpha = Math.round(225 * winEnv);

            const coolerEnv =
              rectFeather(ux, v, 0.29, 0.7, 0.33, 0.61, 0.04, 0.04) *
              smoothstep(0.48, 0.74, lum);
            if (coolerEnv > 0.01) {
              eR = r * coolerEnv * 0.76;
              eG = g * coolerEnv * 0.86;
              eB = Math.min(255, b * 1.04 * coolerEnv);
            }
            break;
          }
          case "classroom_windows": {
            const winEnv =
              rectFeather(ux, v, -0.02, 0.52, 0.03, 0.61, 0.032, 0.032) *
              notWoodMullion *
              smoothstep(0.44, 0.66, lum);
            maskAlpha = Math.round(230 * winEnv);
            const s = smoothstep(0.62, 0.88, lum) * winEnv;
            if (s > 0.01) {
              eR = r * s * 0.9;
              eG = g * s * 0.9;
              eB = b * s * 0.9;
            }
            break;
          }
          case "school_hallway": {
            // Left clerestory window panes (for fallback tint if living windows toggled off)
            const winEnv =
              rectFeather(ux, v, 0.2, 0.43, 0.04, 0.465, 0.015, 0.015) *
              notWoodMullion *
              smoothstep(0.44, 0.68, lum);
            maskAlpha = Math.round(224 * winEnv);

            // 3 overhead ceiling fluorescent troffers receding along centerline
            const trofferFront =
              rectFeather(ux, v, 0.415, 0.628, 0.06, 0.11, 0.012, 0.01) *
              smoothstep(0.62, 0.86, lum);
            const trofferMid =
              rectFeather(ux, v, 0.455, 0.596, 0.208, 0.24, 0.01, 0.008) *
              smoothstep(0.6, 0.84, lum);
            const trofferFar =
              rectFeather(ux, v, 0.476, 0.58, 0.288, 0.312, 0.008, 0.007) *
              smoothstep(0.58, 0.82, lum);
            const fluoW = Math.min(1, trofferFront + trofferMid * 0.9 + trofferFar * 0.8);

            // Warm interior amber glow behind the far-end Ridge Library glazed double doors
            const libDoorGlass =
              rectFeather(ux, v, 0.486, 0.576, 0.434, 0.522, 0.01, 0.01) *
              notWoodMullion *
              smoothstep(0.36, 0.68, lum);

            if (fluoW > 0.01 || libDoorGlass > 0.01) {
              eR = Math.min(255, 226 * fluoW + 255 * libDoorGlass * 0.95);
              eG = Math.min(255, 238 * fluoW + 204 * libDoorGlass * 0.95);
              eB = Math.min(255, 255 * fluoW + 124 * libDoorGlass * 0.95);
            }
            break;
          }
          case "library_windows": {
            const winEnv =
              rectFeather(ux, v, 0.51, 0.99, 0.1, 0.56, 0.032, 0.032) *
              notWoodMullion *
              smoothstep(0.44, 0.66, lum);
            maskAlpha = Math.round(228 * winEnv);

            const crtW =
              ellipseFeather(ux, v, 0.9, 0.568, 0.042, 0.056, 0.2) *
              smoothstep(0.18, 0.52, lum);
            const bankerW =
              Math.max(
                ellipseFeather(ux, v, 0.43, 0.53, 0.048, 0.042, 0.15),
                ellipseFeather(ux, v, 0.55, 0.525, 0.048, 0.042, 0.15),
              ) * smoothstep(0.36, 0.64, lum);
            const sunS = smoothstep(0.64, 0.88, lum) * winEnv;

            eR = r * sunS * 0.85 + 115 * crtW * 0.65 + 245 * bankerW * 0.85;
            eG = g * sunS * 0.85 + 184 * crtW * 0.65 + 206 * bankerW * 0.85;
            eB = b * sunS * 0.85 + 246 * crtW * 0.65 + 126 * bankerW * 0.85;
            break;
          }
          case "street_lamps": {
            // Smooth upper-left sky gradient (zero dark box edge or pine-tree speckles)
            const skyEnv =
              rectFeather(ux, v, -0.05, 0.54, -0.05, 0.34, 0.12, 0.09) *
              smoothstep(0.58, 0.78, lum) *
              neutralSkyWeight;
            maskAlpha = Math.round(230 * skyEnv);

            const shopGlassW =
              rectFeather(ux, v, 0.63, 0.96, 0.43, 0.74, 0.045, 0.045) *
              smoothstep(0.24, 0.56, lum);
            const lampHeadW =
              ellipseFeather(ux, v, 0.314, 0.418, 0.018, 0.026, 0.12) *
              smoothstep(0.25, 0.62, lum);
            const warmW = Math.min(1, shopGlassW * 0.42 + lampHeadW * 0.95);
            if (warmW > 0.01) {
              eR = 242 * warmW;
              eG = 198 * warmW;
              eB = 128 * warmW;
            }
            break;
          }
          case "motel_room_104": {
            // Room 206 recessed aluminum window panes (soft mullion & frame feathering)
            const mullionCut = 1 - rectFeather(ux, v, 0.476, 0.487, 0.15, 0.56, 0.005, 0.01);
            const winEnv =
              rectFeather(ux, v, 0.354, 0.604, 0.165, 0.55, 0.012, 0.012) *
              mullionCut *
              smoothstep(0.24, 0.46, lum);
            maskAlpha = Math.round(228 * winEnv);

            // Soft elliptical CRT glass sheen + warm underside lamp pool (zero rectangular borders)
            const crtW =
              ellipseFeather(ux, v, 0.205, 0.515, 0.028, 0.052, 0.15) *
              smoothstep(0.16, 0.48, lum);
            const lampW =
              ellipseFeather(ux, v, 0.104, 0.51, 0.036, 0.046, 0.12) *
              smoothstep(0.32, 0.68, lum);
            eR = 110 * crtW * 0.42 + Math.min(255, r * 1.18) * lampW * 0.72;
            eG = 178 * crtW * 0.42 + Math.min(255, g * 1.02) * lampW * 0.72;
            eB = 240 * crtW * 0.42 + b * 0.66 * lampW * 0.72;
            break;
          }
          case "maple_bus_stop": {
            // Smooth upper-right misty sky without horizontal cutoff seams
            const skyEnv =
              rectFeather(ux, v, 0.44, 1.04, -0.04, 0.34, 0.11, 0.085) *
              smoothstep(0.56, 0.78, lum) *
              neutralSkyWeight;
            maskAlpha = Math.round(222 * skyEnv);

            // Tight radial streetlamp lanterns + subtle lower shop window glint (no yellow wall boxes)
            const l1 = ellipseFeather(ux, v, 0.635, 0.41, 0.02, 0.026, 0.12);
            const l2 = ellipseFeather(ux, v, 0.695, 0.532, 0.016, 0.022, 0.12);
            const l3 = ellipseFeather(ux, v, 0.978, 0.352, 0.022, 0.028, 0.12);
            const lampW = Math.max(l1, l2, l3);
            const shopW =
              rectFeather(ux, v, 0.87, 0.985, 0.54, 0.72, 0.035, 0.035) *
              smoothstep(0.28, 0.58, lum) *
              0.42;
            const glowW = Math.min(1, lampW * 0.92 + shopW);
            if (glowW > 0.01) {
              eR = 250 * glowW;
              eG = 210 * glowW;
              eB = 136 * glowW;
            }
            break;
          }
          case "starlight_cafe": {
            const winEnv =
              rectFeather(ux, v, 0.6, 1.02, 0.02, 0.9, 0.032, 0.032) *
              notWoodMullion *
              smoothstep(0.24, 0.48, lum);
            maskAlpha = Math.round(220 * winEnv);

            const candleW =
              ellipseFeather(ux, v, 0.217, 0.795, 0.036, 0.056, 0.12) *
              smoothstep(0.32, 0.68, lum);
            const p1 =
              ellipseFeather(ux, v, 0.506, 0.18, 0.036, 0.068, 0.12) *
              smoothstep(0.45, 0.74, lum);
            const p2 =
              ellipseFeather(ux, v, 0.275, 0.195, 0.034, 0.044, 0.12) *
              smoothstep(0.45, 0.74, lum);
            const warmW = Math.min(1, candleW * 0.95 + Math.max(p1, p2) * 0.75);
            if (warmW > 0.01) {
              eR = Math.min(255, Math.max(r * 1.12, 224)) * warmW;
              eG = Math.min(255, Math.max(g * 0.96, 170)) * warmW;
              eB = b * 0.7 * warmW;
            }
            break;
          }
          case "school_courtyard": {
            // Warm glowing interior classroom & gable windows + arched entrance door transom + wall sconces
            const notRedBrick = 1 - smoothstep(14, 34, r - b);
            const notDarkFrame = smoothstep(0.14, 0.32, lum);
            const windowGlassGuard = notRedBrick * notDarkFrame;

            // Upper floor left wing (4 windows) & right wing (4 windows)
            const upperLeft = rectFeather(ux, v, 0.264, 0.415, 0.305, 0.402, 0.008, 0.008);
            const upperRight = rectFeather(ux, v, 0.59, 0.742, 0.305, 0.402, 0.008, 0.008);
            // Center gable trio windows
            const gableTrio = rectFeather(ux, v, 0.454, 0.551, 0.282, 0.382, 0.007, 0.007);
            // Ground floor left wing & right wing windows
            const lowerLeft = rectFeather(ux, v, 0.264, 0.415, 0.468, 0.568, 0.008, 0.008);
            const lowerRight = rectFeather(ux, v, 0.59, 0.742, 0.468, 0.568, 0.008, 0.008);
            // Arched double wooden front door transom & glass panes
            const entryDoorGlass =
              rectFeather(ux, v, 0.471, 0.533, 0.475, 0.578, 0.008, 0.008) *
              smoothstep(0.1, 0.26, lum);
            // Flanking entrance wall lanterns
            const sconceL = ellipseFeather(ux, v, 0.447, 0.498, 0.012, 0.019, 0.15);
            const sconceR = ellipseFeather(ux, v, 0.557, 0.498, 0.012, 0.019, 0.15);

            // Slight natural variation so not every classroom window glows identically
            const roomWave = 0.76 + 0.24 * Math.sin(ux * 34.0 + v * 12.0);
            const winGlow =
              Math.max(upperLeft, upperRight, gableTrio, lowerLeft, lowerRight) *
              windowGlassGuard *
              roomWave;
            const totalWarm = Math.min(
              1,
              winGlow * 0.88 +
                entryDoorGlass * 0.65 +
                Math.max(sconceL, sconceR) * 1.15,
            );
            if (totalWarm > 0.015) {
              eR = 255 * totalWarm;
              eG = 208 * totalWarm;
              eB = 128 * totalWarm;
            }
            break;
          }
          default:
            break;
        }

        if (windowMask && maskAlpha > 0) {
          windowMask[p] = 255;
          windowMask[p + 1] = 255;
          windowMask[p + 2] = 255;
          windowMask[p + 3] = Math.min(255, maskAlpha);
        }

        const intensity = Math.max(eR, eG, eB);
        emissive[p] = Math.round(Math.min(255, eR));
        emissive[p + 1] = Math.round(Math.min(255, eG));
        emissive[p + 2] = Math.round(Math.min(255, eB));
        emissive[p + 3] = Math.round(Math.min(255, intensity));
      }
    }
  }

  return {
    width: w,
    height: h,
    diffuse,
    normalHeight,
    heightMap,
    specular,
    ao,
    emissive,
    windowMask,
    portalGlassMask,
    hasAlpha: Boolean(
      options.cutoutBackground ||
        options.preserveSourceAlpha ||
        options.windowPortal,
    ),
  };
}

const EMPTY_STUB_CANVAS_CACHE = { canvas: null as HTMLCanvasElement | null };

function getStubHeightCanvas(): HTMLCanvasElement {
  if (!EMPTY_STUB_CANVAS_CACHE.canvas) {
    const c = document.createElement("canvas");
    c.width = 2;
    c.height = 2;
    EMPTY_STUB_CANVAS_CACHE.canvas = c;
  }
  return EMPTY_STUB_CANVAS_CACHE.canvas;
}

function pixelsToCanvas(
  width: number,
  height: number,
  pixels: Uint8ClampedArray,
  softBlurPx = 0,
): HTMLCanvasElement {
  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext("2d");
  if (srcCtx) {
    const clamped =
      pixels.buffer instanceof ArrayBuffer
        ? new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength)
        : new Uint8ClampedArray(pixels);
    const imgData = new ImageData(clamped, width, height);
    srcCtx.putImageData(imgData, 0, 0);
  }

  if (softBlurPx <= 0) {
    return srcCanvas;
  }

  // Blur emissive & window masks at half resolution for 4x-6x faster software canvas blur
  // while GPU bilinear filtering keeps glows silky smooth.
  const blurW = Math.max(32, Math.round(width * 0.5));
  const blurH = Math.max(32, Math.round(height * 0.5));
  const blurred = document.createElement("canvas");
  blurred.width = blurW;
  blurred.height = blurH;
  const blurCtx = blurred.getContext("2d");
  if (!blurCtx) {
    return srcCanvas;
  }
  blurCtx.filter = `blur(${Math.max(1, softBlurPx * 0.5)}px)`;
  blurCtx.drawImage(srcCanvas, 0, 0, blurW, blurH);
  blurCtx.filter = "none";
  return blurred;
}

const DIFFUSE_ONLY_CANVAS_CACHE = new Map<
  string,
  Promise<{ readonly canvas: HTMLCanvasElement; readonly width: number; readonly height: number }>
>();

/**
 * Fast zero-PBR diffuse-only canvas loader for unlit atmospheric plates (e.g., far mountain horizons)
 * that do not consume normal, AO, or emissive channels.
 */
export async function loadDiffuseCanvasOnly(
  cacheKey: string,
  albedoUrl: string,
  maxResolution = 1024,
): Promise<{ readonly canvas: HTMLCanvasElement; readonly width: number; readonly height: number }> {
  const cached = DIFFUSE_ONLY_CANVAS_CACHE.get(cacheKey);
  if (cached) {
    return cached;
  }
  const promise = (async () => {
    const img = await loadHtmlImage(albedoUrl);
    const scale = Math.min(
      1,
      maxResolution / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const width = Math.max(32, Math.round(img.naturalWidth * scale));
    const height = Math.max(32, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(img, 0, 0, width, height);
    }
    return { canvas, width, height };
  })();
  DIFFUSE_ONLY_CANVAS_CACHE.set(cacheKey, promise);
  return promise;
}

async function getOrComputeRawBuffers(
  options: SurfaceSynthesisOptions,
): Promise<RawSurfaceBuffers> {
  const existing = RAW_BUFFER_CACHE.get(options.cacheKey);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    if (!options.albedoUrl) {
      const fallback = new ImageData(64, 64);
      return synthesizePbrBuffersFromImageData(fallback, {
        cutoutBackground: false,
        geometryProfile: "none",
        emissiveProfile: "none",
        normalStrength: 0.5,
        aoStrength: 0.5,
      });
    }

    const maxDim = options.maxResolution ?? 1024;
    const sourcePixels = await loadImagePixels(options.albedoUrl, maxDim);
    return synthesizePbrBuffersFromImageData(sourcePixels, {
      cutoutBackground: options.cutoutBackground,
      geometryProfile: options.geometryProfile ?? "none",
      emissiveProfile: options.emissiveProfile,
      windowPortal: options.windowPortal,
      normalStrength: options.normalStrength,
      aoStrength: options.aoStrength,
      heightScale: options.heightScale ?? 0.65,
    });
  })();

  RAW_BUFFER_CACHE.set(options.cacheKey, promise);
  return promise;
}

/**
 * Builds and caches engine-ready HTMLCanvasElement bundles (Diffuse + AO, OpenGL Normal Map,
 * Softly Blurred Emissive Overlay, Smooth Exterior Sky/Window Mask, and Crisp Portal Glass Mask)
 * for Phaser 4.3's TextureManager.
 */
export async function buildCanvasSurfaceBundle(
  options: SurfaceSynthesisOptions,
): Promise<CanvasSurfaceBundle> {
  const cached = CANVAS_BUNDLE_CACHE.get(options.cacheKey);
  if (cached) {
    return cached;
  }

  const promise = (async () => {
    const buffers = await getOrComputeRawBuffers(options);
    return {
      key: options.cacheKey,
      width: buffers.width,
      height: buffers.height,
      diffuseCanvas: pixelsToCanvas(
        buffers.width,
        buffers.height,
        buffers.diffuse,
      ),
      normalCanvas: pixelsToCanvas(
        buffers.width,
        buffers.height,
        buffers.normalHeight,
      ),
      heightCanvas: getStubHeightCanvas(),
      emissiveCanvas: buffers.emissive
        ? pixelsToCanvas(buffers.width, buffers.height, buffers.emissive, 5)
        : null,
      windowMaskCanvas: buffers.windowMask
        ? pixelsToCanvas(buffers.width, buffers.height, buffers.windowMask, 4)
        : null,
      portalGlassMaskCanvas: buffers.portalGlassMask
        ? pixelsToCanvas(buffers.width, buffers.height, buffers.portalGlassMask, 0)
        : null,
      hasAlpha: buffers.hasAlpha,
    };
  })();

  CANVAS_BUNDLE_CACHE.set(options.cacheKey, promise);
  return promise;
}

const DIORAMA_PROP_PBR_CACHE = new Map<string, Promise<CanvasSurfaceBundle>>();

/**
 * Pure volumetric PBR map synthesizer for standalone true-RGBA diorama props
 * (trees, evergreen pines, ornamental shrubs, and cast-iron courtyard lanterns).
 * Preserves the exact native 32-bit RGBA alpha channel untouched while generating:
 *  - Volumetric 3D macro + micro-detail Normal Map (canopy domes, pine cones, fluted iron cylinders)
 *  - Interior core & crevice Ambient Occlusion (AO) gently baked into diffuse RGB
 *  - Elevation Height Map
 *  - Isolated Emissive Map (warm glowing frosted lantern glass panes for iron_lantern props)
 */
export function synthesizeDioramaPropPbrBuffers(
  source: PixelBufferInput,
  options: {
    readonly pbrProfile: DioramaPropPbrProfile;
    readonly normalStrength: number;
    readonly aoStrength: number;
    readonly heightScale: number;
  },
): RawSurfaceBuffers {
  const { width: w, height: h } = source;
  const diffuse = new Uint8ClampedArray(source.data);
  const heightField = new Float32Array(w * h);
  const heightMap = new Uint8ClampedArray(w * h * 4);
  const normalHeight = new Uint8ClampedArray(w * h * 4);
  const specular = new Uint8ClampedArray(w * h * 4);
  const ao = new Uint8ClampedArray(w * h * 4);
  const emissive =
    options.pbrProfile === "iron_lantern"
      ? new Uint8ClampedArray(w * h * 4)
      : null;

  // Compute alpha bounding box of the prop so macro volume normals fit the actual silhouette
  let minU = 1;
  let maxU = 0;
  let minV = 1;
  let maxV = 0;
  for (let y = 0; y < h; y += 1) {
    const v = y / Math.max(1, h - 1);
    for (let x = 0; x < w; x += 1) {
      const idx = y * w + x;
      const p = idx * 4;
      const a = diffuse[p + 3] ?? 0;
      const lum =
        (0.299 * (diffuse[p] ?? 0) +
          0.587 * (diffuse[p + 1] ?? 0) +
          0.114 * (diffuse[p + 2] ?? 0)) /
        255;
      heightField[idx] = lum;
      const hVal = Math.round(
        clamp01(0.5 + (lum - 0.5) * options.heightScale) * 255,
      );
      heightMap[p] = hVal;
      heightMap[p + 1] = hVal;
      heightMap[p + 2] = hVal;
      heightMap[p + 3] = a;

      if (a > 24) {
        const u = x / Math.max(1, w - 1);
        if (u < minU) minU = u;
        if (u > maxU) maxU = u;
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
    }
  }

  const spanU = Math.max(0.08, maxU - minU);
  const spanV = Math.max(0.08, maxV - minV);
  const centerU = (minU + maxU) * 0.5;
  const centerV =
    options.pbrProfile === "foliage_canopy"
      ? minV + spanV * 0.42
      : options.pbrProfile === "pine_spire"
        ? minV + spanV * 0.56
        : minV + spanV * 0.5;

  const sampleH = (x: number, y: number): number => {
    const cx = x < 0 ? 0 : x >= w ? w - 1 : x;
    const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
    return heightField[cy * w + cx] ?? 0.5;
  };

  const microStrength = Math.max(0.05, options.normalStrength * 1.45);
  const aoWeight = clamp01(options.aoStrength);

  for (let y = 0; y < h; y += 1) {
    const v = y / Math.max(1, h - 1);
    const localV = clamp01((v - minV) / spanV);
    for (let x = 0; x < w; x += 1) {
      const idx = y * w + x;
      const p = idx * 4;
      const a = diffuse[p + 3] ?? 0;

      if (a < 4) {
        normalHeight[p] = 128;
        normalHeight[p + 1] = 128;
        normalHeight[p + 2] = 255;
        normalHeight[p + 3] = 255;
        ao[p] = 255;
        ao[p + 1] = 255;
        ao[p + 2] = 255;
        ao[p + 3] = 255;
        continue;
      }

      const u = x / Math.max(1, w - 1);
      const dx = (u - centerU) / (spanU * 0.5);
      const dy = (v - centerV) / (spanV * 0.5);

      // 1. Macro volumetric normal per prop archetype
      let macroNx: number;
      let macroNy: number;
      let macroNz: number;
      let coreAo: number;

      if (options.pbrProfile === "foliage_canopy") {
        // Rounded 3D tree canopy dome + cylindrical trunk below 72%
        const isTrunk = smoothstep(0.66, 0.78, localV);
        const domeNx = clamp01((dx + 1) * 0.5) * 2 - 1;
        const domeNy = clamp01((dy + 1) * 0.5) * 2 - 1;
        macroNx = lerpNum(domeNx * 0.58, clamp01((dx * 2.5 + 1) * 0.5) * 1.1 - 0.55, isTrunk);
        macroNy = lerpNum(-domeNy * 0.52, 0.05, isTrunk);
        macroNz = 0.74;
        const distFromCrown = Math.sqrt(dx * dx + dy * dy);
        coreAo = (1 - smoothstep(0.15, 0.95, distFromCrown)) * 0.22;
      } else if (options.pbrProfile === "pine_spire") {
        // Tapered conical spire normals catching sky/sun from above & sides
        const coneWidth = Math.max(0.18, localV * 0.95);
        const relX = Math.max(-1, Math.min(1, dx / coneWidth));
        macroNx = relX * 0.58;
        macroNy = -0.34;
        macroNz = 0.74;
        coreAo = (1 - smoothstep(0.1, 0.85, Math.abs(relX))) * 0.24 * localV;
      } else if (options.pbrProfile === "shrub_mound") {
        // Compact dome mound with grounded dark underside AO
        macroNx = Math.max(-1, Math.min(1, dx)) * 0.62;
        macroNy = -Math.max(-1, Math.min(1, dy)) * 0.56;
        macroNz = 0.72;
        coreAo = smoothstep(0.55, 0.96, localV) * 0.28;
      } else {
        // Fluted cast-iron lamp post & hexagonal lantern hood (cylindrical metallic normals)
        const cylX = Math.max(-1, Math.min(1, dx * 1.35));
        macroNx = cylX * 0.68;
        macroNy = localV < 0.22 ? -0.42 : 0.04;
        macroNz = 0.72;
        coreAo = smoothstep(0.76, 0.98, localV) * 0.2;
      }

      // 2. Micro-detail Sobel brushstroke bump
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const rPx = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dX = (tr + 2 * rPx + br - (tl + 2 * l + bl)) * microStrength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * microStrength;

      const rawNx = macroNx * options.normalStrength - dX * 0.36;
      const rawNy = macroNy * options.normalStrength + dY * 0.36;
      const rawNz = Math.max(0.32, macroNz);
      const invLen =
        1 / Math.sqrt(rawNx * rawNx + rawNy * rawNy + rawNz * rawNz);

      normalHeight[p] = Math.round((rawNx * invLen * 0.5 + 0.5) * 255);
      normalHeight[p + 1] = Math.round((rawNy * invLen * 0.5 + 0.5) * 255);
      normalHeight[p + 2] = Math.round((rawNz * invLen * 0.5 + 0.5) * 255);
      normalHeight[p + 3] = 255;

      // 3. Crevice + Core Ambient Occlusion (gently darkened into diffuse RGB, alpha untouched!)
      const centerLum = heightField[idx] ?? 0.5;
      const avgLum =
        (sampleH(x - 3, y) +
          sampleH(x + 3, y) +
          sampleH(x, y - 3) +
          sampleH(x, y + 3)) *
        0.25;
      const cavity = Math.max(0, (avgLum - centerLum) * 1.45);
      const occlusion = Math.max(0.62, 1 - (cavity + coreAo) * aoWeight * 0.72);
      const aoByte = Math.round(occlusion * 255);
      ao[p] = aoByte;
      ao[p + 1] = aoByte;
      ao[p + 2] = aoByte;
      ao[p + 3] = a;

      if (aoWeight > 0.01) {
        const factor = 0.78 + 0.22 * occlusion;
        diffuse[p] = Math.round((diffuse[p] ?? 0) * factor);
        diffuse[p + 1] = Math.round((diffuse[p + 1] ?? 0) * factor);
        diffuse[p + 2] = Math.round((diffuse[p + 2] ?? 0) * factor);
      }

      const specVal = options.pbrProfile === "iron_lantern" ? 132 : 34;
      specular[p] = specVal;
      specular[p + 1] = specVal;
      specular[p + 2] = specVal + 6;
      specular[p + 3] = a;

      // 4. Isolated Lantern Glass Pane Emissive Map (only warm frosted glass inside lantern head!)
      if (emissive) {
        const dr = diffuse[p] ?? 0;
        const db = diffuse[p + 2] ?? 0;
        const headBox = rectFeather(localV, u, 0.14, 0.42, minU + spanU * 0.16, maxU - spanU * 0.16, 0.02, 0.02);
        const glassBright = smoothstep(0.46, 0.68, centerLum);
        const warmNeutral = 1 - smoothstep(26, 62, Math.abs(dr - db));
        const glassW = headBox * glassBright * (0.45 + 0.55 * warmNeutral) * (a / 255);
        if (glassW > 0.02) {
          emissive[p] = Math.round(Math.min(255, 255 * glassW));
          emissive[p + 1] = Math.round(Math.min(255, 212 * glassW));
          emissive[p + 2] = Math.round(Math.min(255, 134 * glassW));
          emissive[p + 3] = Math.round(Math.min(255, 255 * glassW));
        }
      }
    }
  }

  return {
    width: w,
    height: h,
    diffuse,
    normalHeight,
    heightMap,
    specular,
    ao,
    emissive,
    windowMask: null,
    portalGlassMask: null,
    hasAlpha: true,
  };
}

/**
 * Loads, synthesizes, and caches full volumetric PBR canvas bundles (Diffuse+AO,
 * Volumetric Normal, Height, and Lantern Glass Emissive) for standalone RGBA diorama props.
 */
export async function buildDioramaPropPbrBundle(options: {
  readonly cacheKey: string;
  readonly albedoUrl: string;
  readonly pbrProfile: DioramaPropPbrProfile;
  readonly normalStrength: number;
  readonly aoStrength: number;
  readonly heightScale: number;
  readonly maxResolution?: number;
}): Promise<CanvasSurfaceBundle> {
  const cached = DIORAMA_PROP_PBR_CACHE.get(options.cacheKey);
  if (cached) {
    return cached;
  }

  const promise = (async () => {
    const sourcePixels = await loadImagePixels(
      options.albedoUrl,
      options.maxResolution ?? 960,
    );
    const buffers = synthesizeDioramaPropPbrBuffers(sourcePixels, {
      pbrProfile: options.pbrProfile,
      normalStrength: options.normalStrength,
      aoStrength: options.aoStrength,
      heightScale: options.heightScale,
    });
    return {
      key: options.cacheKey,
      width: buffers.width,
      height: buffers.height,
      diffuseCanvas: pixelsToCanvas(
        buffers.width,
        buffers.height,
        buffers.diffuse,
      ),
      normalCanvas: pixelsToCanvas(
        buffers.width,
        buffers.height,
        buffers.normalHeight,
      ),
      heightCanvas: getStubHeightCanvas(),
      emissiveCanvas: buffers.emissive
        ? pixelsToCanvas(buffers.width, buffers.height, buffers.emissive, 3)
        : null,
      windowMaskCanvas: null,
      portalGlassMaskCanvas: null,
      hasAlpha: true,
    };
  })();

  DIORAMA_PROP_PBR_CACHE.set(options.cacheKey, promise);
  return promise;
}
