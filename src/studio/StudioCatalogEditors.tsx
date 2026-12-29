import { useState, type ChangeEvent } from "react";

import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_POSES,
  SOCKET_IDS,
  WARDROBE_SLOTS,
  type BodyTypeDefinition,
  type CharacterExpression,
  type CharacterPhysicsChainDef,
  type CharacterPose,
  type ContactShadowConfig,
  type LayerRecolorMode,
  type LivingCharacterDefinition,
  type PhysicsChainEngine,
  type PhysicsChainRenderStyle,
  type PhysicsMeshStripBinding,
  type ResolvedCharacterVisualState,
  type SocketId,
  type SpriteLayerBinding,
  type WardrobePartDefinition,
  type WardrobeSlot,
} from "../characters/contracts";
import { buildInochiRigManifest } from "../characters/semiStylizedRigMath";
import {
  listSemiStylizedAssetsByCategory,
  resolveSemiStylizedAssetUrl,
  type SemiStylizedAssetCategory,
} from "../presentation/characters/semiStylizedAssetCatalog";
import {
  parseStudioBundleJson,
  serializeStudioBundle,
  type GameStudioBundle,
  type StudioValidationReport,
} from "./studioStore";

export interface StudioBodyTypesEditorProps {
  readonly bodyType: BodyTypeDefinition;
  readonly onUpdateBodyType: (next: BodyTypeDefinition) => void;
}

export function StudioBodyTypesEditor({
  bodyType,
  onUpdateBodyType,
}: StudioBodyTypesEditorProps) {
  return (
    <div className="studio-editor studio-form-stack">
      <div className="studio-section-head">
        <h3>{bodyType.displayName}</h3>
        <span className="studio-inline-meta">
          {`${bodyType.bodyTypeId} · ${bodyType.archetype} · ${bodyType.defaultHeightCm} cm`}
        </span>
      </div>

      <div className="studio-grid-2">
        <label className="studio-field">
          <span>Display Name</span>
          <input
            type="text"
            value={bodyType.displayName}
            onChange={(e) =>
              onUpdateBodyType({ ...bodyType, displayName: e.target.value })
            }
          />
        </label>
        <label className="studio-field">
          <span>Default Height (cm)</span>
          <input
            type="number"
            min={bodyType.minHeightCm}
            max={bodyType.maxHeightCm}
            value={bodyType.defaultHeightCm}
            onChange={(e) =>
              onUpdateBodyType({
                ...bodyType,
                defaultHeightCm: Number(e.target.value),
              })
            }
          />
        </label>
      </div>

      <div className="studio-sliders-grid">
        {(
          [
            ["shoulderWidthRatio", "Shoulder Width", 0.72, 1.38],
            ["torsoWidthRatio", "Torso Width", 0.72, 1.3],
            ["waistWidthRatio", "Waist Width", 0.68, 1.25],
            ["hipWidthRatio", "Hip Width", 0.78, 1.28],
            ["headScale", "Head Scale", 0.85, 1.15],
            ["neckWidthRatio", "Neck Width", 0.75, 1.32],
          ] as const
        ).map(([field, label, min, max]) => (
          <label key={field} className="studio-slider-row">
            <span>{label}</span>
            <input
              type="range"
              min={min}
              max={max}
              step={0.01}
              value={bodyType[field]}
              onChange={(e) =>
                onUpdateBodyType({
                  ...bodyType,
                  [field]: Number(e.target.value),
                })
              }
            />
            <strong className="studio-mono">{bodyType[field].toFixed(2)}</strong>
          </label>
        ))}
      </div>

      <div className="studio-divider" />

      <div className="studio-section-head">
        <h3>Anatomical Anchor Sockets (Normalized 0–1)</h3>
        <span className="studio-inline-meta">
          Enable Rig Overlay on right to inspect live
        </span>
      </div>

      <div className="studio-table">
        {(
          [
            "head",
            "left_eye",
            "right_eye",
            "mouth",
            "hair_crown",
            "hair_left_lock",
            "hair_right_lock",
            "neck",
            "left_shoulder",
            "right_shoulder",
            "torso",
            "waist",
            "accessory_head",
          ] as readonly SocketId[]
        ).map((socketId) => {
          const pt = bodyType.sockets[socketId];
          return (
            <div key={socketId} className="studio-socket-row">
              <span className="studio-mono">{socketId}</span>
              <label className="studio-inline-num">
                <span>X</span>
                <input
                  type="number"
                  min={0.05}
                  max={0.95}
                  step={0.005}
                  value={pt.x}
                  onChange={(e) =>
                    onUpdateBodyType({
                      ...bodyType,
                      sockets: {
                        ...bodyType.sockets,
                        [socketId]: { ...pt, x: Number(e.target.value) },
                      },
                    })
                  }
                />
              </label>
              <label className="studio-inline-num">
                <span>Y</span>
                <input
                  type="number"
                  min={0.05}
                  max={0.95}
                  step={0.005}
                  value={pt.y}
                  onChange={(e) =>
                    onUpdateBodyType({
                      ...bodyType,
                      sockets: {
                        ...bodyType.sockets,
                        [socketId]: { ...pt, y: Number(e.target.value) },
                      },
                    })
                  }
                />
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface StudioWardrobePartEditorProps {
  readonly bundle: GameStudioBundle;
  readonly part: WardrobePartDefinition;
  readonly onUpdatePart: (next: WardrobePartDefinition) => void;
  readonly onEquipOnPreview: (part: WardrobePartDefinition) => void;
}

export function StudioWardrobePartEditor({
  bundle,
  part,
  onUpdatePart,
  onEquipOnPreview,
}: StudioWardrobePartEditorProps) {
  const [alignTarget, setAlignTarget] = useState<"feminine" | "masculine">(
    "feminine",
  );
  const isUniversal = part.compatibleBodyTypes.includes("all");

  const slotCategories: readonly SemiStylizedAssetCategory[] =
    part.slot === "hair_back"
      ? ["hair_back", "hair_front"]
      : part.slot === "hair_front"
        ? ["hair_front", "hair_back"]
        : part.slot === "top"
          ? ["top", "outerwear"]
          : part.slot === "outerwear"
            ? ["outerwear", "top"]
            : ["accessory", "hair_front", "top", "outerwear"];

  const pngAssetOptions = listSemiStylizedAssetsByCategory(slotCategories);
  const meshStripOptions = listSemiStylizedAssetsByCategory(["mesh_strip"]);

  const defaultContactShadow: ContactShadowConfig = {
    enabled: true,
    offsetX: 0,
    offsetY: 3,
    blurPx: 5,
    opacity: 0.24,
    tintHex: "#2a1914",
  };

  const spriteLayer: SpriteLayerBinding = part.spriteLayer ?? {
    assetKey: "",
    recolorMode:
      part.slot === "hair_back" || part.slot === "hair_front"
        ? "gradient_map"
        : "none",
    recolorStrength: 0.72,
    contactShadow: defaultContactShadow,
  };

  const activeAlignTransform =
    spriteLayer.archetypeTransforms?.[alignTarget] ?? {
      offsetX: 0,
      offsetY: 0,
      scaleX: 1,
      scaleY: 1,
    };

  const activeContactShadow: ContactShadowConfig =
    spriteLayer.contactShadow ?? {
      ...defaultContactShadow,
      enabled: false,
    };

  const activePreviewUrl =
    part.customLayerImageUrl ||
    resolveSemiStylizedAssetUrl(spriteLayer.assetKey) ||
    null;

  const updateSpriteLayer = (patch: Partial<SpriteLayerBinding>) => {
    onUpdatePart({
      ...part,
      spriteLayer: {
        ...spriteLayer,
        ...patch,
      },
    });
  };

  const updateAlignTransform = (
    patch: Partial<{
      offsetX: number;
      offsetY: number;
      scaleX: number;
      scaleY: number;
    }>,
  ) => {
    const nextTransform = {
      ...activeAlignTransform,
      ...patch,
    };
    updateSpriteLayer({
      archetypeTransforms: {
        ...(spriteLayer.archetypeTransforms ?? {}),
        [alignTarget]: nextTransform,
      },
    });
  };

  const toggleBodyCompatibility = (bodyTypeId: string) => {
    if (bodyTypeId === "all") {
      onUpdatePart({
        ...part,
        compatibleBodyTypes: isUniversal
          ? [bundle.bodyTypes[0]?.bodyTypeId ?? "body_fem_avg"]
          : ["all"],
      });
      return;
    }
    const base = isUniversal
      ? bundle.bodyTypes.map((b) => b.bodyTypeId)
      : [...part.compatibleBodyTypes];
    const next = base.includes(bodyTypeId)
      ? base.filter((id) => id !== bodyTypeId)
      : [...base, bodyTypeId];
    onUpdatePart({
      ...part,
      compatibleBodyTypes: next.length === 0 ? ["all"] : next,
    });
  };

  const handleUploadLayerPng = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      onUpdatePart({ ...part, customLayerImageUrl: reader.result });
    };
    reader.readAsDataURL(file);
  };

  const handleAddPhysicsChain = () => {
    const nextChain: CharacterPhysicsChainDef = {
      chainId: `${part.partId}_chain_${part.physicsChains.length + 1}`,
      label: `${part.displayName} Strand`,
      engine: "rapier2d",
      socketId:
        part.slot === "accessory_neck"
          ? "neck"
          : part.slot === "accessory_head"
            ? "accessory_head"
            : "hair_right_lock",
      localOffsetX: 10,
      localOffsetY: 16,
      segments: 3,
      segmentLengthPx: 24,
      stiffness: 30,
      damping: 3.2,
      gravityScale: 1.0,
      windSensitivity: 1.15,
      maxAngleRad: 0.55,
      widthPx: 18,
      taper: 0.5,
      colorChannel:
        part.slot === "hair_back" || part.slot === "hair_front"
          ? "hair"
          : "primary",
      renderStyle:
        part.slot === "accessory_neck"
          ? "scarf_tail"
          : part.slot === "accessory_head"
            ? "ribbon_tail"
            : "hair_lock",
    };
    onUpdatePart({
      ...part,
      physicsChains: [...part.physicsChains, nextChain],
    });
  };

  return (
    <div className="studio-editor studio-form-stack">
      <div className="studio-section-head">
        <h3>{part.displayName}</h3>
        <button
          type="button"
          className="studio-btn studio-btn--primary"
          onClick={() => onEquipOnPreview(part)}
        >
          Equip on Preview Puppet
        </button>
      </div>

      <div className="studio-grid-3">
        <label className="studio-field">
          <span>Display Name</span>
          <input
            type="text"
            value={part.displayName}
            onChange={(e) =>
              onUpdatePart({ ...part, displayName: e.target.value })
            }
          />
        </label>
        <label className="studio-field">
          <span>Slot</span>
          <select
            value={part.slot}
            onChange={(e) =>
              onUpdatePart({ ...part, slot: e.target.value as WardrobeSlot })
            }
          >
            {WARDROBE_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </label>
        <label className="studio-field">
          <span>Render Style Key</span>
          <input
            type="text"
            value={part.renderStyleKey}
            onChange={(e) =>
              onUpdatePart({ ...part, renderStyleKey: e.target.value })
            }
          />
        </label>
      </div>

      <div className="studio-field">
        <span>Shared Body-Type Compatibility</span>
        <div className="studio-btn-wrap">
          <button
            type="button"
            className={
              isUniversal ? "studio-btn studio-btn--active" : "studio-btn"
            }
            onClick={() => toggleBodyCompatibility("all")}
          >
            All Body Types (Universal)
          </button>
          {bundle.bodyTypes.map((bt) => {
            const active =
              isUniversal || part.compatibleBodyTypes.includes(bt.bodyTypeId);
            return (
              <button
                key={bt.bodyTypeId}
                type="button"
                className={active ? "studio-btn studio-btn--active" : "studio-btn"}
                onClick={() => toggleBodyCompatibility(bt.bodyTypeId)}
              >
                {bt.displayName}
              </button>
            );
          })}
        </div>
      </div>

      <div className="studio-color-row">
        {(["primary", "secondary", "accent"] as const).map((channel) => (
          <label key={channel} className="studio-color-chip">
            <input
              type="color"
              value={part.defaultColors[channel]}
              onChange={(e) =>
                onUpdatePart({
                  ...part,
                  defaultColors: {
                    ...part.defaultColors,
                    [channel]: e.target.value,
                  },
                })
              }
            />
            <span>{channel}</span>
          </label>
        ))}
      </div>

      <div className="studio-divider" />

      <div className="studio-section-head">
        <h3>Semi-Stylized PNG Layer, Recolor &amp; Contact Shadow (AO)</h3>
        <span className="studio-inline-meta">
          {spriteLayer.assetKey || "No built-in PNG bound"}
        </span>
      </div>

      <div className="studio-block">
        <div className="studio-png-preview-row">
          <div className="studio-png-thumb">
            {activePreviewUrl ? (
              <img
                src={activePreviewUrl}
                alt={part.displayName}
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="studio-inline-meta">None</span>
            )}
          </div>
          <div className="studio-png-fields">
            <div className="studio-grid-2">
              <label className="studio-field">
                <span>Built-In Modular PNG Asset</span>
                <select
                  value={spriteLayer.assetKey}
                  onChange={(e) =>
                    updateSpriteLayer({ assetKey: e.target.value })
                  }
                >
                  <option value="">None / Procedural Only</option>
                  {pngAssetOptions.map((entry) => (
                    <option key={entry.assetKey} value={entry.assetKey}>
                      {entry.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="studio-field">
                <span>Upload Custom Transparent PNG</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadLayerPng}
                />
              </label>
            </div>
            <div className="studio-grid-3">
              <label className="studio-field">
                <span>Recolor Pipeline</span>
                <select
                  value={spriteLayer.recolorMode}
                  onChange={(e) =>
                    updateSpriteLayer({
                      recolorMode: e.target.value as LayerRecolorMode,
                    })
                  }
                >
                  <option value="none">Original Painted Palette</option>
                  <option value="gradient_map">3-Tone Gradient Map LUT</option>
                  <option value="tint">Soft Color Tint</option>
                </select>
              </label>
              <label className="studio-field">
                <span>{`Recolor Strength (${Math.round(spriteLayer.recolorStrength * 100)}%)`}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={spriteLayer.recolorStrength}
                  onChange={(e) =>
                    updateSpriteLayer({
                      recolorStrength: Number(e.target.value),
                    })
                  }
                />
              </label>
              {part.customLayerImageUrl ? (
                <div className="studio-field">
                  <span>Custom Upload</span>
                  <button
                    type="button"
                    className="studio-btn studio-btn--danger"
                    onClick={() =>
                      onUpdatePart({ ...part, customLayerImageUrl: undefined })
                    }
                  >
                    Clear Upload
                  </button>
                </div>
              ) : (
                <div className="studio-field">
                  <span>Contact Shadow (AO)</span>
                  <button
                    type="button"
                    className={
                      activeContactShadow.enabled
                        ? "studio-btn studio-btn--active"
                        : "studio-btn"
                    }
                    onClick={() =>
                      updateSpriteLayer({
                        contactShadow: {
                          ...activeContactShadow,
                          enabled: !activeContactShadow.enabled,
                        },
                      })
                    }
                  >
                    {activeContactShadow.enabled ? "AO Enabled" : "AO Off"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="studio-section-head">
          <span className="studio-inline-meta">
            Per-Archetype Socket Alignment
          </span>
          <div className="studio-inline-form">
            <button
              type="button"
              className={
                alignTarget === "feminine"
                  ? "studio-mini-btn studio-mini-btn--active"
                  : "studio-mini-btn"
              }
              onClick={() => setAlignTarget("feminine")}
            >
              Fem Base
            </button>
            <button
              type="button"
              className={
                alignTarget === "masculine"
                  ? "studio-mini-btn studio-mini-btn--active"
                  : "studio-mini-btn"
              }
              onClick={() => setAlignTarget("masculine")}
            >
              Masc Base
            </button>
          </div>
        </div>

        <div className="studio-sliders-grid">
          <label className="studio-slider-row">
            <span>Offset X</span>
            <input
              type="range"
              min={-0.18}
              max={0.18}
              step={0.005}
              value={activeAlignTransform.offsetX}
              onChange={(e) =>
                updateAlignTransform({ offsetX: Number(e.target.value) })
              }
            />
            <strong className="studio-mono">
              {activeAlignTransform.offsetX.toFixed(3)}
            </strong>
          </label>
          <label className="studio-slider-row">
            <span>Offset Y</span>
            <input
              type="range"
              min={-0.18}
              max={0.18}
              step={0.005}
              value={activeAlignTransform.offsetY}
              onChange={(e) =>
                updateAlignTransform({ offsetY: Number(e.target.value) })
              }
            />
            <strong className="studio-mono">
              {activeAlignTransform.offsetY.toFixed(3)}
            </strong>
          </label>
          <label className="studio-slider-row">
            <span>Scale X</span>
            <input
              type="range"
              min={0.6}
              max={1.45}
              step={0.01}
              value={activeAlignTransform.scaleX}
              onChange={(e) =>
                updateAlignTransform({ scaleX: Number(e.target.value) })
              }
            />
            <strong className="studio-mono">
              {activeAlignTransform.scaleX.toFixed(2)}
            </strong>
          </label>
          <label className="studio-slider-row">
            <span>Scale Y</span>
            <input
              type="range"
              min={0.6}
              max={1.45}
              step={0.01}
              value={activeAlignTransform.scaleY}
              onChange={(e) =>
                updateAlignTransform({ scaleY: Number(e.target.value) })
              }
            />
            <strong className="studio-mono">
              {activeAlignTransform.scaleY.toFixed(2)}
            </strong>
          </label>
        </div>

        {activeContactShadow.enabled && (
          <div className="studio-sliders-grid">
            <label className="studio-slider-row">
              <span>AO Opacity</span>
              <input
                type="range"
                min={0.05}
                max={0.6}
                step={0.01}
                value={activeContactShadow.opacity}
                onChange={(e) =>
                  updateSpriteLayer({
                    contactShadow: {
                      ...activeContactShadow,
                      opacity: Number(e.target.value),
                    },
                  })
                }
              />
              <strong className="studio-mono">
                {activeContactShadow.opacity.toFixed(2)}
              </strong>
            </label>
            <label className="studio-slider-row">
              <span>AO Blur (px)</span>
              <input
                type="range"
                min={1}
                max={14}
                step={1}
                value={activeContactShadow.blurPx}
                onChange={(e) =>
                  updateSpriteLayer({
                    contactShadow: {
                      ...activeContactShadow,
                      blurPx: Number(e.target.value),
                    },
                  })
                }
              />
              <strong className="studio-mono">{activeContactShadow.blurPx}</strong>
            </label>
          </div>
        )}
      </div>

      <div className="studio-divider" />

      <div className="studio-section-head">
        <h3>{`Attached Physics Chains (${part.physicsChains.length})`}</h3>
        <button
          type="button"
          className="studio-btn studio-btn--primary"
          onClick={handleAddPhysicsChain}
        >
          Add Rapier2D / Spring Chain
        </button>
      </div>

      {part.physicsChains.length === 0 ? (
        <p className="studio-empty">
          No secondary physics chains on this part yet. Add one to drive hair locks, ribbons, or scarf tails.
        </p>
      ) : (
        part.physicsChains.map((chain, idx) => (
          <div key={chain.chainId} className="studio-block">
            <div className="studio-section-head">
              <strong className="studio-mono">{chain.label}</strong>
              <button
                type="button"
                className="studio-btn studio-btn--danger"
                onClick={() =>
                  onUpdatePart({
                    ...part,
                    physicsChains: part.physicsChains.filter((_, i) => i !== idx),
                  })
                }
              >
                Remove
              </button>
            </div>
            <div className="studio-grid-3">
              <label className="studio-field">
                <span>Engine</span>
                <select
                  value={chain.engine}
                  onChange={(e) => {
                    const next = part.physicsChains.map((c, i) =>
                      i === idx
                        ? { ...c, engine: e.target.value as PhysicsChainEngine }
                        : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                >
                  <option value="rapier2d">Rapier2D Rigid Chain</option>
                  <option value="spring_bone">Damped Spring Bone</option>
                </select>
              </label>
              <label className="studio-field">
                <span>Anchor Socket</span>
                <select
                  value={chain.socketId}
                  onChange={(e) => {
                    const next = part.physicsChains.map((c, i) =>
                      i === idx
                        ? { ...c, socketId: e.target.value as SocketId }
                        : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                >
                  {SOCKET_IDS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="studio-field">
                <span>Visual Style</span>
                <select
                  value={chain.renderStyle}
                  onChange={(e) => {
                    const next = part.physicsChains.map((c, i) =>
                      i === idx
                        ? {
                            ...c,
                            renderStyle: e.target.value as PhysicsChainRenderStyle,
                          }
                        : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                >
                  {(
                    [
                      "hair_lock",
                      "ponytail",
                      "scarf_tail",
                      "ribbon_tail",
                      "lanyard_charm",
                      "hairpin_glint",
                    ] as const
                  ).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="studio-sliders-grid">
              <label className="studio-slider-row">
                <span>Segments</span>
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={1}
                  value={chain.segments}
                  onChange={(e) => {
                    const next = part.physicsChains.map((c, i) =>
                      i === idx ? { ...c, segments: Number(e.target.value) } : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                />
                <strong className="studio-mono">{chain.segments}</strong>
              </label>
              <label className="studio-slider-row">
                <span>Stiffness</span>
                <input
                  type="range"
                  min={10}
                  max={80}
                  step={1}
                  value={chain.stiffness}
                  onChange={(e) => {
                    const next = part.physicsChains.map((c, i) =>
                      i === idx ? { ...c, stiffness: Number(e.target.value) } : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                />
                <strong className="studio-mono">{chain.stiffness}</strong>
              </label>
              <label className="studio-slider-row">
                <span>Damping</span>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={0.1}
                  value={chain.damping}
                  onChange={(e) => {
                    const next = part.physicsChains.map((c, i) =>
                      i === idx ? { ...c, damping: Number(e.target.value) } : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                />
                <strong className="studio-mono">{chain.damping.toFixed(1)}</strong>
              </label>
              <label className="studio-slider-row">
                <span>Wind</span>
                <input
                  type="range"
                  min={0}
                  max={2.2}
                  step={0.05}
                  value={chain.windSensitivity}
                  onChange={(e) => {
                    const next = part.physicsChains.map((c, i) =>
                      i === idx
                        ? { ...c, windSensitivity: Number(e.target.value) }
                        : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                />
                <strong className="studio-mono">
                  {chain.windSensitivity.toFixed(2)}
                </strong>
              </label>
            </div>

            <div className="studio-grid-3">
              <label className="studio-field">
                <span>2D Mesh Strip PNG</span>
                <select
                  value={chain.meshStrip?.assetKey ?? ""}
                  onChange={(e) => {
                    const assetKey = e.target.value;
                    const nextMesh: PhysicsMeshStripBinding | undefined =
                      assetKey
                        ? {
                            assetKey,
                            slices: chain.meshStrip?.slices ?? 8,
                            widthScale: chain.meshStrip?.widthScale ?? 1.2,
                            lengthScale: chain.meshStrip?.lengthScale ?? 1.15,
                            pivotTopRatio: chain.meshStrip?.pivotTopRatio ?? 0.04,
                            recolorMode:
                              chain.meshStrip?.recolorMode ??
                              (chain.colorChannel === "hair"
                                ? "gradient_map"
                                : "none"),
                            recolorStrength:
                              chain.meshStrip?.recolorStrength ??
                              (chain.colorChannel === "hair" ? 0.85 : 0.25),
                            zLayer: chain.meshStrip?.zLayer ?? "front_layer",
                          }
                        : undefined;
                    const next = part.physicsChains.map((c, i) =>
                      i === idx ? { ...c, meshStrip: nextMesh } : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                >
                  <option value="">None (Fallback Ribbon)</option>
                  {meshStripOptions.map((opt) => (
                    <option key={opt.assetKey} value={opt.assetKey}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="studio-field">
                <span>{`Mesh Slices (${chain.meshStrip?.slices ?? 8})`}</span>
                <input
                  type="range"
                  min={4}
                  max={12}
                  step={1}
                  disabled={!chain.meshStrip}
                  value={chain.meshStrip?.slices ?? 8}
                  onChange={(e) => {
                    if (!chain.meshStrip) return;
                    const next = part.physicsChains.map((c, i) =>
                      i === idx && c.meshStrip
                        ? {
                            ...c,
                            meshStrip: {
                              ...c.meshStrip,
                              slices: Number(e.target.value),
                            },
                          }
                        : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                />
              </label>
              <label className="studio-field">
                <span>Mesh Z-Layer</span>
                <select
                  disabled={!chain.meshStrip}
                  value={chain.meshStrip?.zLayer ?? "front_layer"}
                  onChange={(e) => {
                    if (!chain.meshStrip) return;
                    const next = part.physicsChains.map((c, i) =>
                      i === idx && c.meshStrip
                        ? {
                            ...c,
                            meshStrip: {
                              ...c.meshStrip,
                              zLayer: e.target.value as
                                | "behind_body"
                                | "front_layer",
                            },
                          }
                        : c,
                    );
                    onUpdatePart({ ...part, physicsChains: next });
                  }}
                >
                  <option value="front_layer">Front (Over Torso)</option>
                  <option value="behind_body">Behind Body (Back Hair)</option>
                </select>
              </label>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export interface StudioPhysicsLabEditorProps {
  readonly bundle: GameStudioBundle;
  readonly activeCharacter: LivingCharacterDefinition;
  readonly showDebugRig: boolean;
  readonly onToggleDebugRig: () => void;
  readonly onTriggerImpulse: () => void;
  readonly onUpdateBundle: (next: GameStudioBundle) => void;
}

export function StudioPhysicsLabEditor({
  bundle,
  activeCharacter,
  showDebugRig,
  onToggleDebugRig,
  onTriggerImpulse,
  onUpdateBundle,
}: StudioPhysicsLabEditorProps) {
  const cfg = bundle.physicsConfig;
  const updatePhysics = (patch: Partial<GameStudioBundle["physicsConfig"]>) => {
    onUpdateBundle({
      ...bundle,
      physicsConfig: { ...cfg, ...patch },
    });
  };

  return (
    <div className="studio-editor studio-form-stack">
      <div className="studio-section-head">
        <h3>Hybrid Rapier2D &amp; Spring-Bone Physics Lab</h3>
        <div className="studio-inline-form">
          <button
            type="button"
            className={showDebugRig ? "studio-btn studio-btn--active" : "studio-btn"}
            onClick={onToggleDebugRig}
          >
            {showDebugRig ? "Hide Mesh & Bones" : "Show Mesh & Bones"}
          </button>
          <button
            type="button"
            className="studio-btn studio-btn--primary"
            onClick={onTriggerImpulse}
          >
            Test Impulse Poke
          </button>
        </div>
      </div>

      <div className="studio-btn-wrap">
        <button
          type="button"
          className={
            cfg.enableRapier2d ? "studio-btn studio-btn--active" : "studio-btn"
          }
          onClick={() => updatePhysics({ enableRapier2d: !cfg.enableRapier2d })}
        >
          {`Rapier2D Chains: ${cfg.enableRapier2d ? "Enabled" : "Disabled"}`}
        </button>
        <button
          type="button"
          className={
            cfg.enableSpringBones ? "studio-btn studio-btn--active" : "studio-btn"
          }
          onClick={() =>
            updatePhysics({ enableSpringBones: !cfg.enableSpringBones })
          }
        >
          {`Spring Bones: ${cfg.enableSpringBones ? "Enabled" : "Disabled"}`}
        </button>
      </div>

      <div className="studio-sliders-grid">
        {(
          [
            ["gravityY", "Gravity Y (m/s²)", 2, 20, 0.2],
            ["windStrength", "Ambient Wind", 0, 2.0, 0.05],
            ["turbulence", "Gust Turbulence", 0, 1.5, 0.05],
            ["pointerBrushStrength", "Cursor Brush Force", 0, 2.5, 0.05],
            ["headSwayScale", "Head Gaze Sway", 0, 2.0, 0.05],
          ] as const
        ).map(([field, label, min, max, step]) => (
          <label key={field} className="studio-slider-row">
            <span>{label}</span>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={cfg[field]}
              onChange={(e) =>
                updatePhysics({ [field]: Number(e.target.value) })
              }
            />
            <strong className="studio-mono">{cfg[field].toFixed(2)}</strong>
          </label>
        ))}
      </div>

      <div className="studio-divider" />

      <h3>{`Equipped Chains & 2D Meshes on ${activeCharacter.displayName}`}</h3>
      <p className="studio-inline-meta">
        Cyan wireframe = live 2D Mesh Strip deformation · Amber bones = Rapier2D rigid-body chains · Teal = Spring Bones · Gold dots = mannequin sockets.
      </p>
      {(() => {
        const equippedIds = new Set([
          activeCharacter.activeWardrobe.hair_back,
          activeCharacter.activeWardrobe.hair_front,
          activeCharacter.activeWardrobe.top,
          activeCharacter.activeWardrobe.outerwear,
          activeCharacter.activeWardrobe.accessory_head,
          activeCharacter.activeWardrobe.accessory_neck,
          activeCharacter.activeWardrobe.accessory_face,
        ]);
        const equippedParts = bundle.wardrobeParts.filter((p) =>
          equippedIds.has(p.partId),
        );
        const chains = equippedParts.flatMap((part) =>
          part.physicsChains.map((chain) => ({ partName: part.displayName, chain })),
        );
        if (chains.length === 0) {
          return (
            <p className="studio-inline-meta">
              No active physics chains equipped on this character. Equip long hair, ponytail, scarf, or ribbon parts to inspect live chains.
            </p>
          );
        }
        return (
          <div className="studio-issue-list">
            {chains.map(({ partName, chain }) => (
              <div
                key={`${partName}_${chain.chainId}`}
                className="studio-issue studio-issue--ok"
              >
                <span className="studio-mono">
                  {chain.engine === "rapier2d" ? "RAPIER2D" : "SPRING"}
                </span>
                <div>
                  <strong>{`${chain.label} (${partName})`}</strong>
                  <p className="studio-inline-meta">
                    {`Socket: ${chain.socketId} · ${chain.segments} segs · ${
                      chain.meshStrip
                        ? `Mesh PNG: ${chain.meshStrip.assetKey} (${chain.meshStrip.slices} slices)`
                        : "Procedural ribbon"
                    }`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        );
      })()}
    </div>
  );
}

export interface StudioWorldAndDialogueEditorProps {
  readonly bundle: GameStudioBundle;
  readonly onUpdateBundle: (next: GameStudioBundle) => void;
}

export function StudioWorldAndDialogueEditor({
  bundle,
  onUpdateBundle,
}: StudioWorldAndDialogueEditorProps) {
  return (
    <div className="studio-editor studio-form-stack">
      <h3>Town Places &amp; Atmosphere</h3>
      {bundle.placeOverrides.map((place, idx) => (
        <div key={place.placeId} className="studio-block">
          <div className="studio-grid-2">
            <label className="studio-field">
              <span>{`Place Name (${place.placeId})`}</span>
              <input
                type="text"
                value={place.displayName}
                onChange={(e) => {
                  const next = bundle.placeOverrides.map((p, i) =>
                    i === idx ? { ...p, displayName: e.target.value } : p,
                  );
                  onUpdateBundle({ ...bundle, placeOverrides: next });
                }}
              />
            </label>
            <label className="studio-field">
              <span>Ambient Mood</span>
              <input
                type="text"
                value={place.ambientMood}
                onChange={(e) => {
                  const next = bundle.placeOverrides.map((p, i) =>
                    i === idx ? { ...p, ambientMood: e.target.value } : p,
                  );
                  onUpdateBundle({ ...bundle, placeOverrides: next });
                }}
              />
            </label>
          </div>
          <label className="studio-field">
            <span>Description</span>
            <input
              type="text"
              value={place.description}
              onChange={(e) => {
                const next = bundle.placeOverrides.map((p, i) =>
                  i === idx ? { ...p, description: e.target.value } : p,
                );
                onUpdateBundle({ ...bundle, placeOverrides: next });
              }}
            />
          </label>
        </div>
      ))}

      <div className="studio-divider" />

      <h3>Character Dialogue Cues &amp; Expression Links</h3>
      {bundle.dialogueCues.map((cue, idx) => {
        const speaker = bundle.characters.find(
          (c) => c.characterId === cue.characterId,
        );
        return (
          <div key={cue.cueId} className="studio-block">
            <div className="studio-section-head">
              <strong>
                {`${speaker?.displayName ?? cue.characterId} · ${cue.topicId.replace("_", " ")}`}
              </strong>
              <div className="studio-inline-form">
                <select
                  aria-label={`Pose for ${cue.cueId}`}
                  value={cue.pose}
                  onChange={(e) => {
                    const next = bundle.dialogueCues.map((c, i) =>
                      i === idx
                        ? { ...c, pose: e.target.value as CharacterPose }
                        : c,
                    );
                    onUpdateBundle({ ...bundle, dialogueCues: next });
                  }}
                >
                  {CHARACTER_POSES.map((p) => (
                    <option key={p} value={p}>
                      {p.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={`Expression for ${cue.cueId}`}
                  value={cue.expression}
                  onChange={(e) => {
                    const next = bundle.dialogueCues.map((c, i) =>
                      i === idx
                        ? {
                            ...c,
                            expression: e.target.value as CharacterExpression,
                          }
                        : c,
                    );
                    onUpdateBundle({ ...bundle, dialogueCues: next });
                  }}
                >
                  {CHARACTER_EXPRESSIONS.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <textarea
              rows={2}
              value={cue.line}
              onChange={(e) => {
                const next = bundle.dialogueCues.map((c, i) =>
                  i === idx ? { ...c, line: e.target.value } : c,
                );
                onUpdateBundle({ ...bundle, dialogueCues: next });
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

export interface StudioJsonAndValidationEditorProps {
  readonly bundle: GameStudioBundle;
  readonly validation: StudioValidationReport;
  readonly activeCharacter?: LivingCharacterDefinition;
  readonly previewVisualState?: ResolvedCharacterVisualState;
  readonly onImportBundle: (bundle: GameStudioBundle) => void;
  readonly onResetDefaults: () => void;
}

export function StudioJsonAndValidationEditor({
  bundle,
  validation,
  activeCharacter,
  previewVisualState,
  onImportBundle,
  onResetDefaults,
}: StudioJsonAndValidationEditorProps) {
  const [importText, setImportText] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleDownloadJson = () => {
    const raw = serializeStudioBundle(bundle);
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "away_message_studio_bundle.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMessage("Downloaded away_message_studio_bundle.json.");
  };

  const handleDownloadInochiManifest = () => {
    if (!activeCharacter || !previewVisualState) return;
    const manifest = buildInochiRigManifest(activeCharacter, previewVisualState);
    const raw = JSON.stringify(manifest, null, 2);
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${manifest.characterId}_inochi_rig_manifest.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMessage(
      `Exported Inochi2D rig manifest for ${activeCharacter.displayName}.`,
    );
  };

  const handleCopyJson = () => {
    const raw = serializeStudioBundle(bundle);
    void navigator.clipboard?.writeText(raw).then(() => {
      setStatusMessage("Copied full Studio JSON bundle to clipboard.");
    });
  };

  const handleImportSubmit = () => {
    const parsed = parseStudioBundleJson(importText);
    if (!parsed.ok) {
      setStatusMessage(parsed.error);
      return;
    }
    onImportBundle(parsed.bundle);
    setImportText("");
    setStatusMessage("Imported & validated Studio bundle successfully.");
  };

  return (
    <div className="studio-editor studio-form-stack">
      <div className="studio-section-head">
        <h3>Schema Validation Report</h3>
        <span className="studio-inline-meta">
          {`${validation.errorCount} errors · ${validation.warningCount} warnings`}
        </span>
      </div>

      {validation.issues.length === 0 ? (
        <p className="studio-ok-note">
          All characters, shared body types, wardrobe parts, physics chains, and routines passed schema validation.
        </p>
      ) : (
        <div className="studio-table">
          {validation.issues.map((issue, i) => (
            <div key={`${issue.entityId}_${i}`} className="studio-table-row">
              <strong
                className={
                  issue.severity === "error"
                    ? "studio-status-err"
                    : "studio-status-warn"
                }
              >
                {issue.severity.toUpperCase()}
              </strong>
              <span className="studio-mono">{`${issue.domain}/${issue.entityId}`}</span>
              <span>{issue.message}</span>
            </div>
          ))}
        </div>
      )}

      <div className="studio-divider" />

      <div className="studio-section-head">
        <h3>Export, Inochi2D Manifest &amp; Data Pack</h3>
        <div className="studio-inline-form">
          {previewVisualState && (
            <button
              type="button"
              className="studio-btn studio-btn--primary"
              onClick={handleDownloadInochiManifest}
            >
              Export Inochi2D Manifest
            </button>
          )}
          <button type="button" className="studio-btn" onClick={handleDownloadJson}>
            Download JSON
          </button>
          <button type="button" className="studio-btn" onClick={handleCopyJson}>
            Copy JSON
          </button>
          <button
            type="button"
            className="studio-btn studio-btn--danger"
            onClick={onResetDefaults}
          >
            Reset to Defaults
          </button>
        </div>
      </div>

      <label className="studio-field">
        <span>Paste JSON Bundle to Import</span>
        <textarea
          rows={6}
          className="studio-mono"
          placeholder='{"schemaVersion": 1, "bodyTypes": [...], ...}'
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
        />
      </label>

      <div className="studio-inline-form">
        <button
          type="button"
          className="studio-btn studio-btn--primary"
          disabled={!importText.trim()}
          onClick={handleImportSubmit}
        >
          Validate &amp; Import JSON
        </button>
        {statusMessage && (
          <span className="studio-inline-meta">{statusMessage}</span>
        )}
      </div>
    </div>
  );
}
