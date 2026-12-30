import { useState, type ChangeEvent } from "react";

import {
  CHROMA_KEY_LIMITS,
  CHROMA_KEY_PRESETS,
  clampChromaKeySettings,
  DEFAULT_ANIMATED_MEDIA_CONFIG,
  DEFAULT_CHROMA_KEY_SETTINGS,
} from "../characters/chromaKeyMath";
import {
  CHARACTER_EXPRESSIONS,
  type AnimatedExpressionMediaSlot,
  type AnimatedMediaSlotKey,
  type CharacterAnimatedMediaConfig,
  type CharacterExpression,
  type ChromaKeySettings,
  type LivingCharacterDefinition,
} from "../characters/contracts";
import {
  bakeVideoToTransparentSpritesheet,
  resolveBakePainterlyConfig,
  type BakePainterlyPresetOption,
  type BakedSpritesheetResult,
} from "../presentation/characters/chromaVideoEngine";

const ANIMATED_SLOT_OPTIONS: readonly {
  readonly key: AnimatedMediaSlotKey;
  readonly label: string;
  readonly previewExpression: CharacterExpression;
}[] = [
  { key: "default", label: "Default Idle Loop", previewExpression: "neutral" },
  ...CHARACTER_EXPRESSIONS.map((expr) => ({
    key: expr as AnimatedMediaSlotKey,
    label: expr.charAt(0).toUpperCase() + expr.slice(1),
    previewExpression: expr,
  })),
  { key: "talk_open", label: "Talking Loop", previewExpression: "smile" },
];

export interface StudioVideoChromaEditorProps {
  readonly character: LivingCharacterDefinition;
  readonly onUpdateCharacter: (next: LivingCharacterDefinition) => void;
  readonly onPreviewExpression: (expression: CharacterExpression) => void;
}

export function StudioVideoChromaEditor({
  character,
  onUpdateCharacter,
  onPreviewExpression,
}: StudioVideoChromaEditorProps) {
  const [selectedSlotKey, setSelectedSlotKey] =
    useState<AnimatedMediaSlotKey>("neutral");
  const [bakeFps, setBakeFps] = useState(12);
  const [bakeMaxDurationSec, setBakeMaxDurationSec] = useState(3.5);
  const [bakeFrameHeight, setBakeFrameHeight] = useState(384);
  const [bakePainterlyEnabled, setBakePainterlyEnabled] = useState(false);
  const [bakePainterlyPreset, setBakePainterlyPreset] =
    useState<BakePainterlyPresetOption>("live_graphics_lab");
  const [bakingStatus, setBakingStatus] = useState<string | null>(null);
  const [bakeError, setBakeError] = useState<string | null>(null);
  const [lastBakeResult, setLastBakeResult] =
    useState<BakedSpritesheetResult | null>(null);

  const animatedConfig: CharacterAnimatedMediaConfig =
    character.visualDna.animatedMedia ?? DEFAULT_ANIMATED_MEDIA_CONFIG;

  const activeSlot = animatedConfig.slots[selectedSlotKey] ?? null;
  const currentChroma: ChromaKeySettings = clampChromaKeySettings(
    activeSlot?.chromaKey ?? DEFAULT_CHROMA_KEY_SETTINGS,
  );

  const updateAnimatedConfig = (
    updater: (prev: CharacterAnimatedMediaConfig) => CharacterAnimatedMediaConfig,
  ) => {
    const nextConfig = updater(animatedConfig);
    onUpdateCharacter({
      ...character,
      visualDna: {
        ...character.visualDna,
        animatedMedia: nextConfig,
      },
    });
  };

  const updateActiveSlot = (
    patch: Partial<AnimatedExpressionMediaSlot>,
  ) => {
    if (!activeSlot) return;
    updateAnimatedConfig((prev) => ({
      ...prev,
      slots: {
        ...prev.slots,
        [selectedSlotKey]: {
          ...activeSlot,
          ...patch,
        },
      },
    }));
  };

  const updateChroma = (patch: Partial<ChromaKeySettings>) => {
    const nextChroma = clampChromaKeySettings({
      ...currentChroma,
      ...patch,
    });
    if (!activeSlot) return;
    updateActiveSlot({ chromaKey: nextChroma });
  };

  const handleSelectSlot = (slotKey: AnimatedMediaSlotKey) => {
    setSelectedSlotKey(slotKey);
    setBakeError(null);
    const meta = ANIMATED_SLOT_OPTIONS.find((item) => item.key === slotKey);
    if (meta) {
      onPreviewExpression(meta.previewExpression);
    }
  };

  const handleUploadVideo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBakeError(null);
    const objectUrl = URL.createObjectURL(file);
    const slotMeta = ANIMATED_SLOT_OPTIONS.find((s) => s.key === selectedSlotKey);

    const probe = document.createElement("video");
    probe.muted = true;
    probe.preload = "metadata";
    probe.src = objectUrl;
    probe.onloadedmetadata = () => {
      const w = probe.videoWidth || 512;
      const h = probe.videoHeight || 560;
      const nextSlot: AnimatedExpressionMediaSlot = {
        slotId: `anim_${character.characterId}_${selectedSlotKey}`,
        label: slotMeta?.label ?? selectedSlotKey,
        mode: "live_video",
        mediaUrl: objectUrl,
        sourceVideoUrl: objectUrl,
        fps: bakeFps,
        frameCount: Math.max(1, Math.round(Math.min(4, probe.duration || 3) * bakeFps)),
        cols: 1,
        rows: 1,
        frameWidth: w,
        frameHeight: h,
        playbackRate: activeSlot?.playbackRate ?? 1.0,
        chromaKey: currentChroma,
      };
      updateAnimatedConfig((prev) => ({
        ...prev,
        enabled: true,
        slots: {
          ...prev.slots,
          [selectedSlotKey]: nextSlot,
        },
      }));
      if (slotMeta) {
        onPreviewExpression(slotMeta.previewExpression);
      }
    };
    probe.onerror = () => {
      setBakeError("Unable to load video metadata. Try an MP4 (H.264) or WebM clip.");
    };
    event.target.value = "";
  };

  const handleUploadBakedSheetPng = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBakeError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const dataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        const cols = activeSlot?.cols && activeSlot.cols > 1 ? activeSlot.cols : 4;
        const rows = activeSlot?.rows && activeSlot.rows > 1 ? activeSlot.rows : 2;
        const frameWidth = Math.max(64, Math.floor(img.naturalWidth / cols));
        const frameHeight = Math.max(64, Math.floor(img.naturalHeight / rows));
        const slotMeta = ANIMATED_SLOT_OPTIONS.find((s) => s.key === selectedSlotKey);
        const nextSlot: AnimatedExpressionMediaSlot = {
          slotId: `sheet_${character.characterId}_${selectedSlotKey}`,
          label: slotMeta?.label ?? selectedSlotKey,
          mode: "baked_spritesheet",
          mediaUrl: dataUrl,
          sourceVideoUrl: activeSlot?.sourceVideoUrl,
          fps: bakeFps,
          frameCount: cols * rows,
          cols,
          rows,
          frameWidth,
          frameHeight,
          playbackRate: activeSlot?.playbackRate ?? 1.0,
          chromaKey: currentChroma,
        };
        updateAnimatedConfig((prev) => ({
          ...prev,
          enabled: true,
          slots: {
            ...prev.slots,
            [selectedSlotKey]: nextSlot,
          },
        }));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleBakeVideoToSpritesheet = async () => {
    const sourceVideo = activeSlot?.sourceVideoUrl ?? (
      activeSlot?.mode === "live_video" ? activeSlot.mediaUrl : undefined
    );
    if (!sourceVideo) {
      setBakeError("Upload a 3–4s chroma-key video first before baking a spritesheet.");
      return;
    }
    const painterlyConfig = resolveBakePainterlyConfig(
      bakePainterlyEnabled,
      bakePainterlyPreset,
    );
    setBakeError(null);
    setBakingStatus("Decoding video frames...");
    try {
      const baked = await bakeVideoToTransparentSpritesheet({
        videoUrl: sourceVideo,
        fps: bakeFps,
        maxDurationSec: bakeMaxDurationSec,
        targetFrameHeight: bakeFrameHeight,
        chromaKey: currentChroma,
        painterlyUnifier: painterlyConfig,
        onProgress: (_ratio, frameIdx, total) => {
          setBakingStatus(
            `Keying${painterlyConfig ? " + painterly" : ""} & packing frame ${frameIdx} / ${total}...`,
          );
        },
      });
      setLastBakeResult(baked);
      setBakingStatus(null);
      updateActiveSlot({
        mode: "baked_spritesheet",
        mediaUrl: baked.dataUrl,
        sourceVideoUrl: sourceVideo,
        fps: baked.fps,
        frameCount: baked.frameCount,
        cols: baked.cols,
        rows: baked.rows,
        frameWidth: baked.frameWidth,
        frameHeight: baked.frameHeight,
      });
    } catch (err) {
      setBakingStatus(null);
      setBakeError(
        err instanceof Error ? err.message : "Failed to bake transparent spritesheet.",
      );
    }
  };

  const handleDownloadBakedPng = () => {
    const url =
      lastBakeResult?.dataUrl ??
      (activeSlot?.mode === "baked_spritesheet" ? activeSlot.mediaUrl : null);
    if (!url) return;
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${character.characterId}_${selectedSlotKey}_spritesheet.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleRemoveSlot = () => {
    updateAnimatedConfig((prev) => {
      const nextSlots = { ...prev.slots };
      delete nextSlots[selectedSlotKey];
      return {
        ...prev,
        slots: nextSlots,
      };
    });
    setLastBakeResult(null);
    setBakeError(null);
  };

  const assignedCount = Object.values(animatedConfig.slots).filter(
    (s) => Boolean(s?.mediaUrl),
  ).length;

  return (
    <div className="studio-form-stack">
      <div className="studio-section-head">
        <h3>Video Loops &amp; Chroma-Key Spritesheet Lab</h3>
        <span className="studio-inline-meta">
          {`${assignedCount} animated slot(s) · Automatically falls back to still expressions when unmapped`}
        </span>
      </div>

      <div className="studio-block">
        <div className="studio-grid-2">
          <label className="studio-toggle-row">
            <input
              type="checkbox"
              checked={animatedConfig.enabled}
              onChange={(e) =>
                updateAnimatedConfig((prev) => ({
                  ...prev,
                  enabled: e.target.checked,
                }))
              }
            />
            <span>{`Enable Living Video / Animated Sheets for ${character.shortName}`}</span>
          </label>

          <label className="studio-toggle-row">
            <input
              type="checkbox"
              checked={animatedConfig.fallbackToStillPortraits}
              onChange={(e) =>
                updateAnimatedConfig((prev) => ({
                  ...prev,
                  fallbackToStillPortraits: e.target.checked,
                }))
              }
            />
            <span>Auto-fallback to still expression portraits if no video</span>
          </label>
        </div>

        <label className="studio-toggle-row">
          <input
            type="checkbox"
            checked={animatedConfig.fallbackToDefaultLoop}
            onChange={(e) =>
              updateAnimatedConfig((prev) => ({
                ...prev,
                fallbackToDefaultLoop: e.target.checked,
              }))
            }
          />
          <span>Use Default Idle Loop on Neutral (keep specific still faces on other emotions)</span>
        </label>
      </div>

      <div className="studio-block">
        <div className="studio-section-head">
          <h4>1. Pick Expression Slot</h4>
          <span className="studio-inline-meta">
            Existing 45 still portraits stay intact as automatic fallback
          </span>
        </div>
        <div className="studio-btn-wrap">
          {ANIMATED_SLOT_OPTIONS.map(({ key, label }) => {
            const slot = animatedConfig.slots[key];
            const isSelected = selectedSlotKey === key;
            const statusTag = slot
              ? slot.mode === "baked_spritesheet"
                ? " [Sheet]"
                : " [Video]"
              : "";
            return (
              <button
                key={key}
                type="button"
                className={
                  isSelected
                    ? "studio-btn studio-btn--active"
                    : slot
                      ? "studio-btn studio-btn--accent"
                      : "studio-btn"
                }
                onClick={() => handleSelectSlot(key)}
              >
                {`${label}${statusTag}`}
              </button>
            );
          })}
        </div>
      </div>

      <div className="studio-block">
        <div className="studio-section-head">
          <h4>{`2. Attach Chroma-Key Video or Transparent Sheet (${selectedSlotKey})`}</h4>
          {activeSlot && (
            <button
              type="button"
              className="studio-btn studio-btn--danger"
              onClick={handleRemoveSlot}
            >
              Remove Slot (Use Still Fallback)
            </button>
          )}
        </div>

        <div className="studio-grid-2">
          <label className="studio-field">
            <span>Upload 3–4s Chroma-Key Video (.mp4 / .webm)</span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              onChange={handleUploadVideo}
            />
          </label>
          <label className="studio-field">
            <span>Or Import Transparent Spritesheet PNG</span>
            <input
              type="file"
              accept="image/png,image/webp"
              onChange={handleUploadBakedSheetPng}
            />
          </label>
        </div>

        {activeSlot ? (
          <div className="studio-chroma-active-bar">
            <span>
              <strong>Active Mode:</strong>{" "}
              {activeSlot.mode === "live_video"
                ? "Direct Live Chroma-Key Video"
                : `Baked Transparent Spritesheet (${activeSlot.cols}×${activeSlot.rows} · ${activeSlot.frameCount} frames @ ${activeSlot.fps} fps)`}
            </span>
            <div className="studio-btn-wrap">
              {activeSlot.sourceVideoUrl && (
                <button
                  type="button"
                  className={
                    activeSlot.mode === "live_video"
                      ? "studio-btn studio-btn--active"
                      : "studio-btn"
                  }
                  onClick={() =>
                    updateActiveSlot({
                      mode: "live_video",
                      mediaUrl: activeSlot.sourceVideoUrl!,
                    })
                  }
                >
                  Use Live Video
                </button>
              )}
              {activeSlot.mode === "baked_spritesheet" && (
                <button
                  type="button"
                  className="studio-btn"
                  onClick={handleDownloadBakedPng}
                >
                  Download Transparent PNG
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="studio-empty">
            {`No animated clip assigned for "${selectedSlotKey}". Currently falling back cleanly to ${character.shortName}'s still bespoke portrait.`}
          </p>
        )}
      </div>

      <div className="studio-block">
        <div className="studio-section-head">
          <h4>3. Real-Time Chroma-Key &amp; Spill Suppression</h4>
          <label className="studio-toggle-row">
            <input
              type="checkbox"
              checked={currentChroma.enabled}
              disabled={!activeSlot}
              onChange={(e) => updateChroma({ enabled: e.target.checked })}
            />
            <span>Apply Chroma Key</span>
          </label>
        </div>

        <div className="studio-btn-wrap">
          {(
            Object.entries(CHROMA_KEY_PRESETS) as [
              keyof typeof CHROMA_KEY_PRESETS,
              (typeof CHROMA_KEY_PRESETS)[keyof typeof CHROMA_KEY_PRESETS],
            ][]
          ).map(([presetId, preset]) => (
            <button
              key={presetId}
              type="button"
              className={
                currentChroma.keyColorHex === preset.settings.keyColorHex
                  ? "studio-btn studio-btn--active"
                  : "studio-btn"
              }
              disabled={!activeSlot}
              onClick={() => updateChroma(preset.settings)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="studio-grid-3">
          <label className="studio-field">
            <span>{`Key Color (${currentChroma.keyColorHex})`}</span>
            <input
              type="color"
              value={currentChroma.keyColorHex}
              disabled={!activeSlot}
              onChange={(e) => updateChroma({ keyColorHex: e.target.value })}
            />
          </label>
          <label className="studio-field">
            <span>{`Similarity (${Math.round(currentChroma.similarity * 100)}%)`}</span>
            <input
              type="range"
              min={CHROMA_KEY_LIMITS.similarity.min}
              max={CHROMA_KEY_LIMITS.similarity.max}
              step={CHROMA_KEY_LIMITS.similarity.step}
              value={currentChroma.similarity}
              disabled={!activeSlot}
              onChange={(e) =>
                updateChroma({ similarity: Number(e.target.value) })
              }
            />
          </label>
          <label className="studio-field">
            <span>{`Edge Smoothness (${Math.round(currentChroma.smoothness * 100)}%)`}</span>
            <input
              type="range"
              min={CHROMA_KEY_LIMITS.smoothness.min}
              max={CHROMA_KEY_LIMITS.smoothness.max}
              step={CHROMA_KEY_LIMITS.smoothness.step}
              value={currentChroma.smoothness}
              disabled={!activeSlot}
              onChange={(e) =>
                updateChroma({ smoothness: Number(e.target.value) })
              }
            />
          </label>
          <label className="studio-field">
            <span>{`Spill Suppression / Despill (${Math.round(currentChroma.spillSuppression * 100)}%)`}</span>
            <input
              type="range"
              min={CHROMA_KEY_LIMITS.spillSuppression.min}
              max={CHROMA_KEY_LIMITS.spillSuppression.max}
              step={CHROMA_KEY_LIMITS.spillSuppression.step}
              value={currentChroma.spillSuppression}
              disabled={!activeSlot}
              onChange={(e) =>
                updateChroma({ spillSuppression: Number(e.target.value) })
              }
            />
          </label>
          <label className="studio-field">
            <span>{`Edge Choke (${currentChroma.edgeChokePx} px)`}</span>
            <input
              type="range"
              min={CHROMA_KEY_LIMITS.edgeChokePx.min}
              max={CHROMA_KEY_LIMITS.edgeChokePx.max}
              step={CHROMA_KEY_LIMITS.edgeChokePx.step}
              value={currentChroma.edgeChokePx}
              disabled={!activeSlot}
              onChange={(e) =>
                updateChroma({ edgeChokePx: Number(e.target.value) })
              }
            />
          </label>
          <label className="studio-field">
            <span>{`Playback Speed (${(activeSlot?.playbackRate ?? 1).toFixed(2)}×)`}</span>
            <input
              type="range"
              min={CHROMA_KEY_LIMITS.playbackRate.min}
              max={CHROMA_KEY_LIMITS.playbackRate.max}
              step={CHROMA_KEY_LIMITS.playbackRate.step}
              value={activeSlot?.playbackRate ?? 1}
              disabled={!activeSlot}
              onChange={(e) =>
                updateActiveSlot({ playbackRate: Number(e.target.value) })
              }
            />
          </label>
        </div>
      </div>

      <div className="studio-block">
        <div className="studio-section-head">
          <h4>4. Bake Video → Transparent Spritesheet PNG</h4>
          <span className="studio-inline-meta">
            Converts a 3–4s chroma-key video into a single RGBA spritesheet with zero live CPU keying
          </span>
        </div>

        <div className="studio-grid-3">
          <label className="studio-field">
            <span>{`Bake FPS (${bakeFps} fps)`}</span>
            <input
              type="range"
              min={CHROMA_KEY_LIMITS.fps.min}
              max={CHROMA_KEY_LIMITS.fps.max}
              step={CHROMA_KEY_LIMITS.fps.step}
              value={bakeFps}
              onChange={(e) => setBakeFps(Number(e.target.value))}
            />
          </label>
          <label className="studio-field">
            <span>{`Max Duration (${bakeMaxDurationSec.toFixed(1)} s)`}</span>
            <input
              type="range"
              min={CHROMA_KEY_LIMITS.maxDurationSec.min}
              max={CHROMA_KEY_LIMITS.maxDurationSec.max}
              step={CHROMA_KEY_LIMITS.maxDurationSec.step}
              value={bakeMaxDurationSec}
              onChange={(e) => setBakeMaxDurationSec(Number(e.target.value))}
            />
          </label>
          <label className="studio-field">
            <span>Frame Resolution</span>
            <select
              value={bakeFrameHeight}
              onChange={(e) => setBakeFrameHeight(Number(e.target.value))}
            >
              <option value={256}>Compact (256px height)</option>
              <option value={384}>Balanced (384px height)</option>
              <option value={448}>High Detail (448px height)</option>
            </select>
          </label>
        </div>

        <div className="studio-grid-2">
          <label className="studio-toggle-row">
            <input
              type="checkbox"
              checked={bakePainterlyEnabled}
              onChange={(e) => setBakePainterlyEnabled(e.target.checked)}
            />
            <span>Bake Painterly Style Unifier into Spritesheet Frames</span>
          </label>

          <label className="studio-field">
            <span>Painterly Bake Preset</span>
            <select
              value={bakePainterlyPreset}
              disabled={!bakePainterlyEnabled}
              onChange={(e) =>
                setBakePainterlyPreset(
                  e.target.value as BakePainterlyPresetOption,
                )
              }
            >
              <option value="live_graphics_lab">Match Live Graphics Lab</option>
              <option value="subtle_studio">Subtle Studio (Default)</option>
              <option value="soft_painterly">Soft Painterly</option>
              <option value="storybook_gouache">Storybook Gouache</option>
            </select>
          </label>
        </div>

        {activeSlot?.mode === "baked_spritesheet" && (
          <div className="studio-grid-3">
            <label className="studio-field">
              <span>Grid Columns</span>
              <input
                type="number"
                min={1}
                max={16}
                value={activeSlot.cols}
                onChange={(e) => {
                  const cols = Math.max(1, Number(e.target.value) || 1);
                  updateActiveSlot({
                    cols,
                    frameCount: Math.max(1, cols * activeSlot.rows),
                  });
                }}
              />
            </label>
            <label className="studio-field">
              <span>Grid Rows</span>
              <input
                type="number"
                min={1}
                max={16}
                value={activeSlot.rows}
                onChange={(e) => {
                  const rows = Math.max(1, Number(e.target.value) || 1);
                  updateActiveSlot({
                    rows,
                    frameCount: Math.max(1, activeSlot.cols * rows),
                  });
                }}
              />
            </label>
            <label className="studio-field">
              <span>Sheet FPS</span>
              <input
                type="number"
                min={1}
                max={30}
                value={activeSlot.fps}
                onChange={(e) =>
                  updateActiveSlot({ fps: Math.max(1, Number(e.target.value) || 12) })
                }
              />
            </label>
          </div>
        )}

        <div className="studio-btn-wrap">
          <button
            type="button"
            className="studio-btn studio-btn--active"
            disabled={!activeSlot?.sourceVideoUrl || Boolean(bakingStatus)}
            onClick={() => void handleBakeVideoToSpritesheet()}
          >
            {bakingStatus ?? "Bake Video → Transparent Spritesheet PNG"}
          </button>
          {(lastBakeResult || activeSlot?.mode === "baked_spritesheet") && (
            <button
              type="button"
              className="studio-btn"
              onClick={handleDownloadBakedPng}
            >
              Download Baked Spritesheet PNG
            </button>
          )}
        </div>

        {bakeError && <p className="studio-error-note">{bakeError}</p>}

        {lastBakeResult && (
          <p className="studio-inline-meta">
            {`Baked ${lastBakeResult.frameCount} transparent frames (${lastBakeResult.cols}×${lastBakeResult.rows} grid, ${lastBakeResult.sheetWidth}×${lastBakeResult.sheetHeight}px @ ${lastBakeResult.fps}fps${lastBakeResult.painterlyApplied ? " · Painterly Baked" : ""}) and applied to ${character.shortName}.`}
          </p>
        )}
      </div>
    </div>
  );
}
