import {
  applyChromaKeyToRgbaBuffer,
  clampChromaKeySettings,
  computeSpritesheetFrameCoords,
  computeSpritesheetGridLayout,
} from "../../characters/chromaKeyMath";
import type {
  AnimatedExpressionMediaSlot,
  ChromaKeySettings,
} from "../../characters/contracts";
import {
  PAINTERLY_UNIFIER_PRESETS,
  applyPainterlyPassToCanvas,
  getActivePainterlyUnifierConfig,
  normalizePainterlyConfig,
  type PainterlyUnifierConfig,
  type PainterlyUnifierPresetId,
} from "../shaders/painterlyUnifierShader";

/**
 * Presentation-only browser engine for:
 * 1) Real-time looping Chroma-Key Video portraits (<video> -> YCbCr key + despill -> <canvas>)
 * 2) Baked Transparent RGBA Spritesheet playback
 * 3) Studio Video-to-Transparent-Spritesheet PNG Baker (with optional bake-time Painterly Unifier)
 */

export type BakePainterlyPresetOption =
  | "live_graphics_lab"
  | PainterlyUnifierPresetId;

export function resolveBakePainterlyConfig(
  enabled: boolean,
  preset: BakePainterlyPresetOption,
): PainterlyUnifierConfig | null {
  if (!enabled) return null;
  const candidate =
    preset === "live_graphics_lab"
      ? normalizePainterlyConfig(getActivePainterlyUnifierConfig())
      : normalizePainterlyConfig(PAINTERLY_UNIFIER_PRESETS[preset]);
  return candidate.enabled && candidate.strength > 0.005 ? candidate : null;
}

interface PooledVideoEntry {
  readonly video: HTMLVideoElement;
  readonly url: string;
  lastUsedMs: number;
  failed: boolean;
}

const VIDEO_POOL = new Map<string, PooledVideoEntry>();
const BAKED_SHEET_CACHE = new Map<string, HTMLImageElement>();
const BAKED_SHEET_LOADING = new Set<string>();

let workCanvas: HTMLCanvasElement | null = null;
let workCtx: CanvasRenderingContext2D | null = null;

function getWorkCanvas(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  if (!workCanvas) {
    workCanvas = document.createElement("canvas");
    workCtx = workCanvas.getContext("2d", { willReadFrequently: true });
  }
  if (!workCanvas || !workCtx) return null;
  if (workCanvas.width !== width || workCanvas.height !== height) {
    workCanvas.width = width;
    workCanvas.height = height;
  }
  return { canvas: workCanvas, ctx: workCtx };
}

export function getOrCreateLoopingVideo(
  url: string,
  playbackRate = 1,
): HTMLVideoElement | null {
  if (typeof document === "undefined" || !url) return null;
  const existing = VIDEO_POOL.get(url);
  if (existing) {
    existing.lastUsedMs = Date.now();
    if (existing.failed) return null;
    if (Math.abs(existing.video.playbackRate - playbackRate) > 0.02) {
      existing.video.playbackRate = playbackRate;
    }
    if (existing.video.paused && existing.video.readyState >= 2) {
      void existing.video.play().catch(() => {});
    }
    return existing.video;
  }

  const video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.crossOrigin = "anonymous";
  video.preload = "auto";
  video.playbackRate = playbackRate;
  video.src = url;

  const entry: PooledVideoEntry = {
    video,
    url,
    lastUsedMs: Date.now(),
    failed: false,
  };
  video.onerror = () => {
    entry.failed = true;
  };
  video.onloadeddata = () => {
    void video.play().catch(() => {});
  };

  VIDEO_POOL.set(url, entry);
  void video.play().catch(() => {});

  // Keep pool compact
  if (VIDEO_POOL.size > 16) {
    const oldest = [...VIDEO_POOL.values()].sort((a, b) => a.lastUsedMs - b.lastUsedMs)[0];
    if (oldest && oldest.url !== url) {
      oldest.video.pause();
      oldest.video.removeAttribute("src");
      oldest.video.load();
      VIDEO_POOL.delete(oldest.url);
    }
  }

  return video;
}

export function getOrLoadBakedSpritesheetImage(
  dataOrAssetUrl: string,
): HTMLImageElement | null {
  if (!dataOrAssetUrl || typeof Image === "undefined") return null;
  const cached = BAKED_SHEET_CACHE.get(dataOrAssetUrl);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  if (!BAKED_SHEET_LOADING.has(dataOrAssetUrl)) {
    BAKED_SHEET_LOADING.add(dataOrAssetUrl);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      BAKED_SHEET_CACHE.set(dataOrAssetUrl, img);
      BAKED_SHEET_LOADING.delete(dataOrAssetUrl);
    };
    img.onerror = () => {
      BAKED_SHEET_LOADING.delete(dataOrAssetUrl);
    };
    img.src = dataOrAssetUrl;
  }
  return null;
}

/**
 * Draws a live chroma-keyed <video> frame onto `targetCtx` at `(drawX, drawY, drawW, drawH)`.
 * Returns true if a real video frame was drawn; false if still loading or unavailable
 * (so caller can seamlessly fall back to still bespoke expression portrait).
 */
export function drawLiveChromaVideoFrame(params: {
  readonly targetCtx: CanvasRenderingContext2D;
  readonly slot: AnimatedExpressionMediaSlot;
  readonly drawX: number;
  readonly drawY: number;
  readonly drawW: number;
  readonly drawH: number;
}): boolean {
  const { targetCtx, slot, drawX, drawY, drawW, drawH } = params;
  const video = getOrCreateLoopingVideo(slot.mediaUrl, slot.playbackRate);
  if (!video || video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
    return false;
  }

  const chroma = clampChromaKeySettings(slot.chromaKey);
  if (!chroma.enabled) {
    targetCtx.drawImage(video, drawX, drawY, drawW, drawH);
    return true;
  }

  // Process chroma key at efficient portrait resolution (capped <= 420px wide for silky 60fps CPU budget)
  const aspect = video.videoWidth / Math.max(1, video.videoHeight);
  const procH = Math.max(160, Math.min(460, Math.round(drawH)));
  const procW = Math.max(120, Math.round(procH * aspect));
  const work = getWorkCanvas(procW, procH);
  if (!work) return false;

  work.ctx.clearRect(0, 0, procW, procH);
  work.ctx.drawImage(video, 0, 0, procW, procH);
  const imageData = work.ctx.getImageData(0, 0, procW, procH);
  applyChromaKeyToRgbaBuffer(imageData.data, procW, procH, chroma);
  work.ctx.putImageData(imageData, 0, 0);

  targetCtx.drawImage(work.canvas, drawX, drawY, drawW, drawH);
  return true;
}

/**
 * Draws the time-indexed transparent frame from a baked RGBA spritesheet onto `targetCtx`.
 */
export function drawBakedSpritesheetFrame(params: {
  readonly targetCtx: CanvasRenderingContext2D;
  readonly slot: AnimatedExpressionMediaSlot;
  readonly elapsedSec: number;
  readonly drawX: number;
  readonly drawY: number;
  readonly drawW: number;
  readonly drawH: number;
}): boolean {
  const { targetCtx, slot, elapsedSec, drawX, drawY, drawW, drawH } = params;
  const img = getOrLoadBakedSpritesheetImage(slot.mediaUrl);
  if (!img) return false;

  const rect = computeSpritesheetFrameCoords(elapsedSec, slot);
  targetCtx.drawImage(
    img,
    rect.sx,
    rect.sy,
    rect.sw,
    rect.sh,
    drawX,
    drawY,
    drawW,
    drawH,
  );
  return true;
}

export interface BakeVideoSpritesheetOptions {
  readonly videoUrl: string;
  readonly fps: number;
  readonly maxDurationSec: number;
  readonly targetFrameHeight: number;
  readonly chromaKey: ChromaKeySettings;
  /** Optional Painterly Style Unifier config baked into each keyed frame for zero runtime shader cost. */
  readonly painterlyUnifier?: PainterlyUnifierConfig | null;
  readonly onProgress?: (ratio: number, frameIndex: number, totalFrames: number) => void;
}

export interface BakedSpritesheetResult {
  readonly dataUrl: string;
  readonly cols: number;
  readonly rows: number;
  readonly frameCount: number;
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly fps: number;
  readonly sheetWidth: number;
  readonly sheetHeight: number;
  readonly durationSec: number;
  readonly painterlyApplied: boolean;
}

function seekVideoTo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onErr);
      resolve();
    };
    const onSeeked = () => finish();
    const onErr = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onErr);
      reject(new Error("Video seek failed during spritesheet bake."));
    };
    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onErr, { once: true });
    try {
      video.currentTime = Math.max(0, timeSec);
    } catch (err) {
      reject(err);
      return;
    }
    // Safety fallback if seeking to identical timestamp (e.g. 0s)
    window.setTimeout(() => finish(), 350);
  });
}

function loadVideoMetadata(videoUrl: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.preload = "auto";
    video.src = videoUrl;

    const cleanup = () => {
      video.onloadeddata = null;
      video.onerror = null;
    };
    video.onloadeddata = () => {
      cleanup();
      resolve(video);
    };
    video.onerror = () => {
      cleanup();
      reject(new Error("Could not decode uploaded video file in browser."));
    };
    video.load();
  });
}

/**
 * Converts a chroma-key video (3-4s clip) into a packed RGBA transparent PNG spritesheet
 * right in the browser with YCbCr chroma-keying, spill suppression, edge choke, and optional
 * bake-time Painterly Style Unifier post-pass.
 */
export async function bakeVideoToTransparentSpritesheet(
  options: BakeVideoSpritesheetOptions,
): Promise<BakedSpritesheetResult> {
  const video = await loadVideoMetadata(options.videoUrl);
  const rawDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 3;
  const durationSec = Math.max(0.25, Math.min(options.maxDurationSec, rawDuration));
  const fps = Math.max(4, Math.min(24, Math.round(options.fps)));
  const requestedFrames = Math.max(2, Math.round(durationSec * fps));

  const aspect = video.videoWidth / Math.max(1, video.videoHeight);
  const frameH = Math.max(160, Math.min(512, Math.round(options.targetFrameHeight)));
  const frameW = Math.max(120, Math.round(frameH * aspect));

  const layout = computeSpritesheetGridLayout(requestedFrames, frameW, frameH, 4096);
  const sheetCanvas = document.createElement("canvas");
  sheetCanvas.width = layout.sheetWidth;
  sheetCanvas.height = layout.sheetHeight;
  const sheetCtx = sheetCanvas.getContext("2d");
  if (!sheetCtx) {
    throw new Error("2D canvas unavailable for spritesheet baking.");
  }

  const frameCanvas = document.createElement("canvas");
  frameCanvas.width = layout.frameWidth;
  frameCanvas.height = layout.frameHeight;
  const frameCtx = frameCanvas.getContext("2d", { willReadFrequently: true });
  if (!frameCtx) {
    throw new Error("Frame 2D context unavailable for spritesheet baking.");
  }

  const chroma = clampChromaKeySettings(options.chromaKey);
  const painterly = options.painterlyUnifier
    ? normalizePainterlyConfig(options.painterlyUnifier)
    : null;
  const applyPainterly = Boolean(
    painterly && painterly.enabled && painterly.strength > 0.005,
  );

  for (let i = 0; i < layout.frameCount; i += 1) {
    const t = Math.min(durationSec - 0.01, (i / layout.frameCount) * durationSec);
    await seekVideoTo(video, t);
    frameCtx.clearRect(0, 0, layout.frameWidth, layout.frameHeight);
    frameCtx.drawImage(video, 0, 0, layout.frameWidth, layout.frameHeight);

    if (chroma.enabled) {
      const imgData = frameCtx.getImageData(0, 0, layout.frameWidth, layout.frameHeight);
      applyChromaKeyToRgbaBuffer(
        imgData.data,
        layout.frameWidth,
        layout.frameHeight,
        chroma,
      );
      frameCtx.putImageData(imgData, 0, 0);
    }

    if (applyPainterly && painterly) {
      applyPainterlyPassToCanvas(frameCanvas, painterly, frameCanvas);
    }

    const col = i % layout.cols;
    const row = Math.floor(i / layout.cols);
    sheetCtx.drawImage(
      frameCanvas,
      col * layout.frameWidth,
      row * layout.frameHeight,
    );
    options.onProgress?.((i + 1) / layout.frameCount, i + 1, layout.frameCount);
  }

  video.pause();
  video.removeAttribute("src");
  video.load();

  const dataUrl = sheetCanvas.toDataURL("image/png");
  return {
    dataUrl,
    cols: layout.cols,
    rows: layout.rows,
    frameCount: layout.frameCount,
    frameWidth: layout.frameWidth,
    frameHeight: layout.frameHeight,
    fps,
    sheetWidth: layout.sheetWidth,
    sheetHeight: layout.sheetHeight,
    durationSec,
    painterlyApplied: applyPainterly,
  };
}
