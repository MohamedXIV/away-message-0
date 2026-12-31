import {
  computeBoundedSpringSway,
  resolveBespokeExpressionAssetKey,
  type BoundedSpringSwayState,
} from "../../characters/bespokeSpritesheetDefaults";
import { resolveCharacterAnimatedMediaSlot } from "../../characters/chromaKeyMath";
import type {
  CharacterPhysicsBounds,
  ResolvedCharacterVisualState,
} from "../../characters/contracts";
import type { PhysicsChainPose } from "../physics/characterPhysicsRig";
import {
  applyPainterlyPassToCanvas,
  getActivePainterlyUnifierConfig,
  type PainterlyUnifierConfig,
} from "../shaders/painterlyUnifierShader";
import {
  applyPortraitPbrToCanvas,
  getActivePortraitPbrConfig,
  type ExtractedPortraitPbrMaps,
  type PortraitPbrConfig,
} from "../shaders/portraitPbrMaterial";
import type { TimeOfDayPhase } from "../vn/VnSceneArt";
import { resolveBespokeAssetUrl, resolveLegacyBespokeAssetUrl } from "./bespokeAssetCatalog";
import { resolvePrebakedPbrUrls } from "./pbrPortraitManifest";
import {
  drawBakedSpritesheetFrame,
  drawLiveChromaVideoFrame,
} from "./chromaVideoEngine";

/**
 * Presentation-only renderer for Bespoke Per-Character Expression Spritesheets
 * paired with strictly-bounded Spring-Bone + Rapier2D living portrait motion,
 * Still-Portrait PBR (Normal + packed ORM + Dynamic Wetness), and the
 * configurable Painterly Style Unifier pass.
 */

const BESPOKE_IMAGE_CACHE = new Map<string, HTMLImageElement>();
const BESPOKE_LOADING = new Set<string>();

let sharedStageCanvas: HTMLCanvasElement | null = null;
let sharedStageCtx: CanvasRenderingContext2D | null = null;
let sharedNormalCanvas: HTMLCanvasElement | null = null;
let sharedNormalCtx: CanvasRenderingContext2D | null = null;
let sharedOrmCanvas: HTMLCanvasElement | null = null;
let sharedOrmCtx: CanvasRenderingContext2D | null = null;

function getOffscreenPbrBuffers(
  width: number,
  height: number,
): {
  normalCtx: CanvasRenderingContext2D;
  ormCtx: CanvasRenderingContext2D;
} | null {
  if (typeof document === "undefined") return null;
  if (!sharedNormalCanvas) {
    sharedNormalCanvas = document.createElement("canvas");
    sharedNormalCtx = sharedNormalCanvas.getContext("2d");
  }
  if (!sharedOrmCanvas) {
    sharedOrmCanvas = document.createElement("canvas");
    sharedOrmCtx = sharedOrmCanvas.getContext("2d");
  }
  if (!sharedNormalCanvas || !sharedNormalCtx || !sharedOrmCanvas || !sharedOrmCtx) {
    return null;
  }
  if (sharedNormalCanvas.width !== width || sharedNormalCanvas.height !== height) {
    sharedNormalCanvas.width = width;
    sharedNormalCanvas.height = height;
  }
  if (sharedOrmCanvas.width !== width || sharedOrmCanvas.height !== height) {
    sharedOrmCanvas.width = width;
    sharedOrmCanvas.height = height;
  }
  sharedNormalCtx.clearRect(0, 0, width, height);
  sharedOrmCtx.clearRect(0, 0, width, height);
  return { normalCtx: sharedNormalCtx, ormCtx: sharedOrmCtx };
}

function getOffscreenBuffer(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  if (!sharedStageCanvas) {
    sharedStageCanvas = document.createElement("canvas");
    sharedStageCtx = sharedStageCanvas.getContext("2d");
  }
  if (!sharedStageCanvas || !sharedStageCtx) return null;
  if (sharedStageCanvas.width !== width || sharedStageCanvas.height !== height) {
    sharedStageCanvas.width = width;
    sharedStageCanvas.height = height;
  }
  sharedStageCtx.clearRect(0, 0, width, height);
  return { canvas: sharedStageCanvas, ctx: sharedStageCtx };
}

export function getBespokeImageOrLoad(keyOrDataUrl: string | null): HTMLImageElement | null {
  const url = resolveBespokeAssetUrl(keyOrDataUrl);
  if (!url) return null;
  const cached = BESPOKE_IMAGE_CACHE.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  if (!BESPOKE_LOADING.has(url) && typeof Image !== "undefined") {
    BESPOKE_LOADING.add(url);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      BESPOKE_IMAGE_CACHE.set(url, img);
      BESPOKE_LOADING.delete(url);
    };
    img.onerror = () => {
      const legacyUrl = resolveLegacyBespokeAssetUrl(keyOrDataUrl);
      if (legacyUrl && legacyUrl !== url && img.src !== legacyUrl) {
        img.src = legacyUrl;
        return;
      }
      BESPOKE_LOADING.delete(url);
    };
    img.src = url;
  }
  return null;
}

export function getPrebakedPbrImagesOrLoad(
  keyOrDataUrl: string | null,
): { normalImg: HTMLImageElement; ormImg: HTMLImageElement } | null {
  const pbr = resolvePrebakedPbrUrls(keyOrDataUrl);
  if (!pbr) return null;
  const normalImg = getBespokeImageOrLoad(pbr.normalUrl);
  const ormImg = getBespokeImageOrLoad(pbr.ormUrl);
  if (normalImg && ormImg) {
    return { normalImg, ormImg };
  }
  return null;
}

export function preloadCharacterBespokeSheet(
  visualState: ResolvedCharacterVisualState,
): void {
  const sheet = visualState.spriteSheet;
  if (!sheet) return;
  for (const assetKey of Object.values(sheet.frameMap)) {
    if (assetKey) {
      getBespokeImageOrLoad(assetKey);
      getPrebakedPbrImagesOrLoad(assetKey);
    }
  }
  if (sheet.wetFrameMap) {
    for (const wetAssetKey of Object.values(sheet.wetFrameMap)) {
      if (wetAssetKey) {
        getBespokeImageOrLoad(wetAssetKey);
        getPrebakedPbrImagesOrLoad(wetAssetKey);
      }
    }
  }
}

export interface BespokePortraitRuntimeState {
  currentCharacterId: string;
  currentKey: string | null;
  previousKey: string | null;
  crossfadeElapsedMs: number;
  crossfadeDurationMs: number;
  swayState: BoundedSpringSwayState;
}

export function createBespokePortraitRuntimeState(): BespokePortraitRuntimeState {
  return {
    currentCharacterId: "",
    currentKey: null,
    previousKey: null,
    crossfadeElapsedMs: 999,
    crossfadeDurationMs: 170,
    swayState: { x: 0, vx: 0, angleRad: 0, vAngle: 0 },
  };
}

function applySceneAtmosphereToBuffer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: TimeOfDayPhase,
): void {
  if (phase === "afternoon") return;
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  if (phase === "morning") {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "rgba(255, 240, 212, 0.11)");
    grad.addColorStop(1, "rgba(170, 206, 244, 0.09)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (phase === "sunset") {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "rgba(255, 166, 92, 0.18)");
    grad.addColorStop(0.6, "rgba(210, 118, 72, 0.08)");
    grad.addColorStop(1, "rgba(84, 52, 92, 0.15)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (phase === "night") {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "rgba(38, 62, 114, 0.22)");
    grad.addColorStop(0.55, "rgba(22, 34, 68, 0.18)");
    grad.addColorStop(1, "rgba(255, 186, 112, 0.12)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

function drawBoundedPhysicsDebugOverlay(params: {
  readonly ctx: CanvasRenderingContext2D;
  readonly pivotX: number;
  readonly pivotY: number;
  readonly headX: number;
  readonly headY: number;
  readonly swayX: number;
  readonly swayAngleRad: number;
  readonly rapierDx: number;
  readonly bounds: CharacterPhysicsBounds;
  readonly physicsPoses: readonly PhysicsChainPose[];
  readonly mediaBadge?: string;
}): void {
  const {
    ctx,
    pivotX,
    pivotY,
    headX,
    headY,
    swayX,
    swayAngleRad,
    rapierDx,
    bounds,
    physicsPoses,
    mediaBadge,
  } = params;

  ctx.save();
  // 1. Angular Sway Cone from waist pivot upward to head
  const coneLen = Math.max(120, Math.abs(pivotY - headY));
  const maxRad = (bounds.maxChainAngleDeg * Math.PI) / 180;
  ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
  ctx.fillStyle = "rgba(251, 191, 36, 0.09)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.arc(
    pivotX,
    pivotY,
    coneLen,
    -Math.PI * 0.5 - maxRad,
    -Math.PI * 0.5 + maxRad,
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  // 2. Live Spring-Bone torso spine line
  const liveTipX = pivotX + Math.sin(swayAngleRad) * coneLen + swayX;
  const liveTipY = pivotY - Math.cos(swayAngleRad) * coneLen;
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(liveTipX, liveTipY);
  ctx.stroke();

  // Waist pivot marker
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // 3. Hard displacement boundary ring around head center
  const ringR = Math.max(8, bounds.maxChainDisplacementPx * 2.4);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(headX, headY, ringR, 0, Math.PI * 2);
  ctx.stroke();

  // Live bounded head offset dot
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(headX + swayX * 2.2, headY, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // 4. Bounded Rapier2D micro-pendulum visualizer (anchored near collar/hair right)
  const pendAnchorX = headX + 64;
  const pendAnchorY = headY + 62;
  const pendLen = 68;
  const pendMaxRad = (bounds.maxChainAngleDeg * Math.PI) / 180;
  ctx.strokeStyle = "rgba(52, 211, 153, 0.5)";
  ctx.fillStyle = "rgba(52, 211, 153, 0.08)";
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(pendAnchorX, pendAnchorY);
  ctx.arc(
    pendAnchorX,
    pendAnchorY,
    pendLen,
    Math.PI * 0.5 - pendMaxRad,
    Math.PI * 0.5 + pendMaxRad,
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  const clampedPendX = Math.max(
    -bounds.maxChainDisplacementPx,
    Math.min(bounds.maxChainDisplacementPx, rapierDx),
  );
  const bobX = pendAnchorX + clampedPendX * 1.4;
  const bobY = pendAnchorY + Math.sqrt(Math.max(200, pendLen * pendLen - clampedPendX * clampedPendX));
  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pendAnchorX, pendAnchorY);
  ctx.lineTo(bobX, bobY);
  ctx.stroke();
  ctx.fillStyle = "#34d399";
  ctx.beginPath();
  ctx.arc(bobX, bobY, 5, 0, Math.PI * 2);
  ctx.fill();

  // 5. Compact telemetry pill inside canvas debug mode only
  const rapierCount = physicsPoses.filter((p) => p.engineActive === "rapier2d").length;
  const mediaSuffix = mediaBadge ? ` · ${mediaBadge}` : "";
  const label = `Bounds: ±${bounds.maxChainAngleDeg.toFixed(0)}° · ±${bounds.maxChainDisplacementPx.toFixed(0)}px · Sway ${bounds.headSwayMaxDeg.toFixed(1)}° · ${rapierCount > 0 ? "Rapier2D" : "Spring"}${mediaSuffix}`;
  ctx.font = "600 11px 'IBM Plex Mono', monospace";
  const textW = ctx.measureText(label).width;
  ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
  ctx.beginPath();
  ctx.roundRect(12, 12, textW + 18, 24, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#fde68a";
  ctx.fillText(label, 21, 28);

  ctx.restore();
}

export interface RenderBespokePortraitParams {
  readonly ctx: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;
  readonly visualState: ResolvedCharacterVisualState;
  readonly runtime: BespokePortraitRuntimeState;
  readonly physicsPoses: readonly PhysicsChainPose[];
  readonly scenePhase: TimeOfDayPhase;
  readonly elapsedSec: number;
  readonly dtSec: number;
  readonly gazeX: number;
  readonly gazeY: number;
  readonly talkOpen: number;
  readonly blinkAmount: number;
  readonly pendingImpulseX: number;
  readonly reducedMotion: boolean;
  readonly showDebugRig: boolean;
  readonly isRainSoaked?: boolean;
  readonly pbrConfig?: PortraitPbrConfig;
  readonly painterlyConfig?: PainterlyUnifierConfig;
}

/**
 * Renders a character's bespoke still portrait (including dedicated `_wet` rain-soaked variants)
 * or optional hero chroma-key video with smooth 170ms expression crossfade, Still-Portrait PBR
 * (Normal + ORM + Dynamic Wetness), configurable Painterly Style Unifier pass, scene relighting,
 * and strictly-clamped Spring-Bone & Rapier2D physics motion.
 * Returns true if a bespoke frame was drawn; false if still loading or unavailable.
 */
export function renderBespokeCharacterPortrait(
  params: RenderBespokePortraitParams,
): boolean {
  const {
    ctx,
    width,
    height,
    visualState,
    runtime,
    physicsPoses,
    scenePhase,
    elapsedSec,
    dtSec,
    gazeX,
    gazeY,
    talkOpen,
    blinkAmount,
    pendingImpulseX,
    reducedMotion,
    showDebugRig,
    isRainSoaked = false,
    pbrConfig,
    painterlyConfig,
  } = params;

  const sheet = visualState.spriteSheet;
  const bounds = visualState.physicsBounds;
  if (!sheet) return false;

  const speakingOpen = talkOpen > 0.36;
  const blinkActive = blinkAmount > 0.72;
  const targetKey = resolveBespokeExpressionAssetKey(
    sheet,
    visualState.expression,
    speakingOpen,
    blinkActive,
    isRainSoaked,
  );
  if (!targetKey) return false;

  const activeImg = getBespokeImageOrLoad(targetKey);
  const prevImg = runtime.previousKey
    ? getBespokeImageOrLoad(runtime.previousKey)
    : null;
  const fallbackNeutral = getBespokeImageOrLoad(
    resolveBespokeExpressionAssetKey(sheet, "neutral", false, false, isRainSoaked),
  );

  // Reset crossfade cleanly when switching characters or base spritesheets (e.g., Male/Female Protagonist preset)
  const sheetIdentityKey = `${visualState.characterId}__${sheet.sheetId}`;
  if (runtime.currentCharacterId !== sheetIdentityKey) {
    runtime.currentCharacterId = sheetIdentityKey;
    runtime.currentKey = targetKey;
    runtime.previousKey = null;
    runtime.crossfadeElapsedMs = bounds.expressionCrossfadeMs;
    runtime.crossfadeDurationMs = bounds.expressionCrossfadeMs;
    runtime.swayState = { x: 0, vx: 0, angleRad: 0, vAngle: 0 };
  } else if (runtime.currentKey !== targetKey) {
    runtime.previousKey = runtime.currentKey;
    runtime.currentKey = targetKey;
    runtime.crossfadeElapsedMs = 0;
    runtime.crossfadeDurationMs = speakingOpen
      ? Math.min(85, bounds.expressionCrossfadeMs)
      : bounds.expressionCrossfadeMs;
  } else if (activeImg) {
    runtime.crossfadeElapsedMs = Math.min(
      runtime.crossfadeDurationMs,
      runtime.crossfadeElapsedMs + dtSec * 1000,
    );
    if (runtime.crossfadeElapsedMs >= runtime.crossfadeDurationMs) {
      runtime.previousKey = null;
    }
  }

  const primaryImg = activeImg ?? prevImg ?? fallbackNeutral;
  if (!primaryImg) {
    return false;
  }

  const motionActive =
    !reducedMotion && bounds.enabled && bounds.mode !== "static_plate";

  // 1. Subtle natural breathing from bottom waist anchor
  const breathWave = motionActive
    ? Math.sin(elapsedSec * bounds.breathingSpeedHz * Math.PI * 2)
    : 0;
  const breathPx = breathWave * bounds.breathingAmplitudePx;
  const breathScaleY = motionActive
    ? 1 + (breathPx / Math.max(240, height)) * 0.45
    : 1;
  const breathScaleX = motionActive
    ? 1 - (breathPx / Math.max(240, height)) * 0.12
    : 1;

  // 2. Critically-damped bounded Spring-Bone sway driven by pose, gaze, breeze & poke
  const poseT = visualState.bodyType.poseTransforms[visualState.pose];
  const poseTiltRad = poseT.headTiltRad * 0.28;
  const breezeWave = motionActive
    ? Math.sin(elapsedSec * 0.95) * bounds.windMultiplier * 1.6
    : 0;
  const targetSwayX =
    poseT.headOffsetX * 0.18 + gazeX * bounds.headSwayMaxPx * 0.72 + breezeWave;
  const targetAngleRad =
    poseTiltRad +
    (gazeX * bounds.headSwayMaxDeg * 0.65 * Math.PI) / 180 +
    (breezeWave * 0.004);

  const sway = computeBoundedSpringSway({
    state: runtime.swayState,
    bounds,
    targetX: targetSwayX,
    targetAngleRad,
    impulseX: pendingImpulseX,
    dtSec,
    reducedMotion,
  });

  // 3. Extract tightly bounded Rapier2D micro-offset (never stretches face; subtle breeze sway only)
  let rapierDx = 0;
  if (motionActive && physicsPoses.length > 0) {
    let sumDx = 0;
    let count = 0;
    for (const pose of physicsPoses) {
      const tip = pose.points[pose.points.length - 1];
      if (!tip) continue;
      sumDx += tip.x - pose.anchor.x;
      count += 1;
    }
    if (count > 0) {
      const avgDx = sumDx / count;
      rapierDx = Math.max(
        -bounds.maxChainDisplacementPx,
        Math.min(bounds.maxChainDisplacementPx, avgDx),
      );
    }
  }

  // Only blend micro Rapier2D sway when mode is bounded_rapier_chains (capped to <= 1.8px visual drift)
  const microRapierDriftX =
    bounds.mode === "bounded_rapier_chains"
      ? Math.max(-1.8, Math.min(1.8, rapierDx * 0.22))
      : Math.max(-0.9, Math.min(0.9, rapierDx * 0.1));

  // Talk cadence micro-lift (gentle 1.2px speaking bounce)
  const talkLiftY = motionActive && speakingOpen ? -Math.min(1.5, talkOpen * 1.4) : 0;

  const activeAnimatedSlot = resolveCharacterAnimatedMediaSlot(
    visualState.animatedMedia,
    visualState.expression,
    speakingOpen,
    reducedMotion,
  );

  // Compute crisp waist-anchored portrait dimensions (uses animated slot aspect if present and ready)
  const fallbackAspect = primaryImg
    ? primaryImg.naturalWidth / Math.max(1, primaryImg.naturalHeight)
    : 512 / 560;
  const aspect =
    activeAnimatedSlot && activeAnimatedSlot.frameWidth > 0 && activeAnimatedSlot.frameHeight > 0
      ? activeAnimatedSlot.frameWidth / activeAnimatedSlot.frameHeight
      : fallbackAspect;
  const clampedScale = Math.max(0.84, Math.min(1.12, visualState.heightScale * sheet.scale));
  const targetH = height * 0.96 * clampedScale;
  const targetW = targetH * aspect;
  const drawX = (width - targetW) * 0.5 + sway.x + microRapierDriftX;
  const drawY = height - targetH + 6 + sheet.offsetY + breathPx * 0.35 + talkLiftY + gazeY * 0.8;

  const pivotX = width * 0.5;
  const pivotY = height * 0.96;

  // Smooth expression crossfade factor
  const fadeT =
    runtime.crossfadeDurationMs > 0
      ? Math.max(0, Math.min(1, runtime.crossfadeElapsedMs / runtime.crossfadeDurationMs))
      : 1;
  // Smoothstep easing for zero-pop VN expression swaps
  const easedFade = fadeT * fadeT * (3 - 2 * fadeT);

  const buffer = getOffscreenBuffer(width, height);
  const targetCtx = buffer ? buffer.ctx : ctx;

  targetCtx.save();
  targetCtx.translate(pivotX, pivotY);
  targetCtx.rotate(sway.angleRad);
  targetCtx.scale(breathScaleX, breathScaleY);
  targetCtx.translate(-pivotX, -pivotY);

  let drewAnimated = false;
  let mediaBadge: string | undefined;
  if (activeAnimatedSlot) {
    if (activeAnimatedSlot.mode === "baked_spritesheet") {
      drewAnimated = drawBakedSpritesheetFrame({
        targetCtx,
        slot: activeAnimatedSlot,
        elapsedSec,
        drawX,
        drawY,
        drawW: targetW,
        drawH: targetH,
      });
      if (drewAnimated) mediaBadge = `Sheet ${activeAnimatedSlot.fps}fps`;
    } else {
      drewAnimated = drawLiveChromaVideoFrame({
        targetCtx,
        slot: activeAnimatedSlot,
        drawX,
        drawY,
        drawW: targetW,
        drawH: targetH,
      });
      if (drewAnimated) mediaBadge = "Live Video";
    }
  }

  // Automatic seamless fallback to bespoke still expression portraits whenever no video/sheet is active or ready
  if (!drewAnimated) {
    if (prevImg && activeImg && prevImg !== activeImg && easedFade < 0.995) {
      const prevAlpha = Math.pow(1 - easedFade, 1.8);
      if (prevAlpha > 0.01) {
        targetCtx.globalAlpha = prevAlpha;
        targetCtx.drawImage(prevImg, drawX, drawY, targetW, targetH);
      }
      targetCtx.globalAlpha = easedFade;
      targetCtx.drawImage(activeImg, drawX, drawY, targetW, targetH);
      targetCtx.globalAlpha = 1;
    } else {
      targetCtx.drawImage(primaryImg, drawX, drawY, targetW, targetH);
    }
  }
  targetCtx.restore();

  if (buffer) {
    const basePbr = pbrConfig ?? getActivePortraitPbrConfig();
    const effectivePbr =
      isRainSoaked && basePbr.wetness < 0.35
        ? { ...basePbr, wetness: 0.45 }
        : basePbr;
    if (effectivePbr.enabled) {
      let precomputedMaps: ExtractedPortraitPbrMaps | undefined;
      if (!drewAnimated) {
        const prebakedKey = activeImg ? targetKey : runtime.previousKey;
        const pbrImgs = getPrebakedPbrImagesOrLoad(prebakedKey);
        const pbrBufs = pbrImgs ? getOffscreenPbrBuffers(width, height) : null;
        if (pbrImgs && pbrBufs) {
          for (const [mCtx, mImg] of [
            [pbrBufs.normalCtx, pbrImgs.normalImg],
            [pbrBufs.ormCtx, pbrImgs.ormImg],
          ] as const) {
            mCtx.save();
            mCtx.translate(pivotX, pivotY);
            mCtx.rotate(sway.angleRad);
            mCtx.scale(breathScaleX, breathScaleY);
            mCtx.translate(-pivotX, -pivotY);
            mCtx.drawImage(mImg, drawX, drawY, targetW, targetH);
            mCtx.restore();
          }
          precomputedMaps = {
            width,
            height,
            normalRgba: pbrBufs.normalCtx.getImageData(0, 0, width, height).data,
            ormRgba: pbrBufs.ormCtx.getImageData(0, 0, width, height).data,
          };
        }
      }
      applyPortraitPbrToCanvas(
        buffer.canvas,
        effectivePbr,
        buffer.canvas,
        precomputedMaps,
      );
    }
    const activePainterly = painterlyConfig ?? getActivePainterlyUnifierConfig();
    if (activePainterly.enabled && activePainterly.strength > 0.001) {
      applyPainterlyPassToCanvas(buffer.canvas, activePainterly, buffer.canvas);
    }
    applySceneAtmosphereToBuffer(buffer.ctx, width, height, scenePhase);
    ctx.drawImage(buffer.canvas, 0, 0);
  }

  if (showDebugRig) {
    drawBoundedPhysicsDebugOverlay({
      ctx,
      pivotX,
      pivotY,
      headX: width * 0.5,
      headY: drawY + targetH * 0.28,
      swayX: sway.x,
      swayAngleRad: sway.angleRad,
      rapierDx,
      bounds,
      physicsPoses,
      mediaBadge,
    });
  }

  return true;
}
