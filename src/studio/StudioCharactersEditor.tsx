import { Lock } from "lucide-react";
import { useState, type ChangeEvent } from "react";

import {
  listCompatiblePartsForSlot,
} from "../characters/bodyTypesAndWardrobe";
import {
  clampCharacterPhysicsBounds,
  PHYSICS_BOUND_PRESETS,
  PHYSICS_BOUNDS_LIMITS,
  resolveBespokeSpriteSheet,
  resolveCharacterPhysicsBounds,
} from "../characters/bespokeSpritesheetDefaults";
import {
  applyProtagonistPreset,
  PROTAGONIST_BASE_PRESETS,
} from "../characters/characterBible";
import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_FACETS,
  CHARACTER_POSES,
  CORE_ATTRIBUTE_IDS,
  TEMPERAMENT_AXES,
  WARDROBE_SLOTS,
  type CharacterChannel,
  type CharacterExpression,
  type CharacterPhysicsBounds,
  type CharacterPhysicsMode,
  type CharacterPose,
  type CharacterRenderMode,
  type CharacterRoutineBlock,
  type LivingCharacterDefinition,
  type ProtagonistBasePresetId,
  type SpriteSheetFrameSlot,
  type WardrobeSlot,
} from "../characters/contracts";
import { PROTAGONIST_CHARACTER_ID } from "../characters/initialCharacterCatalog";
import { deriveCharacterMindGoals } from "../characters/livingCharacterRoster";
import { resolveEffectiveRenderMode } from "../characters/semiStylizedRigMath";
import {
  listBespokeAssetsForCharacter,
  resolveBespokeAssetUrl,
} from "../presentation/characters/bespokeAssetCatalog";
import type { Weekday } from "../simulation/clock/worldClock";
import type { GameStudioBundle } from "./studioStore";
import { StudioCharacterBiblePanel } from "./StudioCharacterBiblePanel";
import { StudioVideoChromaEditor } from "./StudioVideoChromaEditor";

type CharacterSubTab =
  | "bible"
  | "portraits"
  | "video_chroma"
  | "physics_bounds"
  | "identity"
  | "wardrobe"
  | "stats"
  | "routine"
  | "mind";

const SPRITESHEET_SLOTS: readonly {
  readonly slot: SpriteSheetFrameSlot;
  readonly label: string;
  readonly previewExpression: CharacterExpression;
}[] = [
  ...CHARACTER_EXPRESSIONS.map((expr) => ({
    slot: expr as SpriteSheetFrameSlot,
    label: expr.charAt(0).toUpperCase() + expr.slice(1),
    previewExpression: expr,
  })),
  { slot: "talk_open", label: "Talking Open", previewExpression: "smile" },
  { slot: "blink", label: "Blink / Closed", previewExpression: "neutral" },
];

const SLOT_LABELS: Readonly<Record<WardrobeSlot, string>> = {
  hair_back: "Hair (Back)",
  hair_front: "Hair (Front & Bangs)",
  top: "Top / Base Shirt",
  outerwear: "Outerwear / Jacket",
  accessory_head: "Head Accessory",
  accessory_neck: "Neck Accessory",
  accessory_face: "Face Accessory",
  portrait_frame: "Portrait Frame",
};

const ALL_DAYS: readonly Weekday[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const PLACE_VIEW_OPTIONS: readonly {
  readonly placeId: string;
  readonly viewId: string;
  readonly label: string;
}[] = [
  { placeId: "place_starlight_cafe", viewId: "view_starlight_cafe", label: "Lantern & Steam Café" },
  { placeId: "place_school", viewId: "view_school_entrance", label: "Alderbrook High — Entrance" },
  { placeId: "place_school", viewId: "view_school_hallway", label: "Alderbrook High — Hallway" },
  { placeId: "place_school", viewId: "view_school_classroom", label: "Alderbrook High — Classroom" },
  { placeId: "place_school", viewId: "view_school_library", label: "Ridge Library" },
  { placeId: "place_neighborhood", viewId: "view_neighborhood_corner_mart", label: "Cedar Corner Market" },
  { placeId: "place_neighborhood", viewId: "view_neighborhood_bus_stop", label: "Alder Ave. Bus Stop" },
  { placeId: "place_neighborhood", viewId: "view_neighborhood_street", label: "Alder Ave. Street" },
  { placeId: "place_home", viewId: "view_home_bedroom", label: "Cedarway Motel Room 206" },
];

export interface StudioCharactersEditorProps {
  readonly bundle: GameStudioBundle;
  readonly character: LivingCharacterDefinition;
  readonly previewExpression?: CharacterExpression;
  readonly onUpdateCharacter: (next: LivingCharacterDefinition) => void;
  readonly onPreviewPose: (pose: CharacterPose) => void;
  readonly onPreviewExpression: (expression: CharacterExpression) => void;
}

export function StudioCharactersEditor({
  bundle,
  character,
  previewExpression,
  onUpdateCharacter,
  onPreviewPose,
  onPreviewExpression,
}: StudioCharactersEditorProps) {
  const [subTab, setSubTab] = useState<CharacterSubTab>("bible");
  const [newPresetName, setNewPresetName] = useState("");
  const [newPlateKey, setNewPlateKey] = useState("relaxed_neutral");
  const isIdentityLocked = Boolean(character.identityLocked);
  const isProtagonist = character.characterId === PROTAGONIST_CHARACTER_ID;

  const derivedGoals = deriveCharacterMindGoals(character.needs);
  const currentBodyType =
    bundle.bodyTypes.find((b) => b.bodyTypeId === character.visualDna.bodyTypeId) ??
    bundle.bodyTypes[0];

  const resolvedSheet = resolveBespokeSpriteSheet(
    character.characterId,
    character.visualDna.spriteSheet,
  ) ?? {
    sheetId: `sheet_${character.characterId}`,
    displayName: `${character.displayName} Spritesheet`,
    scale: 1.0,
    offsetY: 0,
    frameMap: {},
  };
  const resolvedBounds = resolveCharacterPhysicsBounds(
    character.characterId,
    character.visualDna.physicsBounds,
  );
  const assetOptions = listBespokeAssetsForCharacter(character.characterId);

  const updateSpriteSheet = (
    updater: (
      prev: typeof resolvedSheet,
    ) => typeof resolvedSheet,
  ) => {
    const nextSheet = updater(resolvedSheet);
    onUpdateCharacter({
      ...character,
      visualDna: {
        ...character.visualDna,
        spriteSheet: nextSheet,
      },
    });
  };

  const updatePhysicsBounds = (patch: Partial<CharacterPhysicsBounds>) => {
    const nextBounds = clampCharacterPhysicsBounds(
      { ...resolvedBounds, ...patch },
      resolvedBounds,
    );
    onUpdateCharacter({
      ...character,
      visualDna: {
        ...character.visualDna,
        physicsBounds: nextBounds,
      },
    });
  };

  const handleUploadSpriteFrame = (
    slot: SpriteSheetFrameSlot,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      updateSpriteSheet((prev) => ({
        ...prev,
        frameMap: {
          ...prev.frameMap,
          [slot]: reader.result as string,
        },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadPlate = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const cleanKey = newPlateKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_") || "default";
      onUpdateCharacter({
        ...character,
        visualDna: {
          ...character.visualDna,
          portraitPlateOverrides: {
            ...(character.visualDna.portraitPlateOverrides ?? {}),
            [cleanKey]: reader.result,
          },
        },
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSlotChange = (slot: WardrobeSlot, partId: string) => {
    onUpdateCharacter({
      ...character,
      activeWardrobe: {
        ...character.activeWardrobe,
        [slot]: partId,
      },
    });
  };

  const handlePartColorOverride = (
    partId: string,
    channel: "primary" | "secondary" | "accent",
    hex: string,
  ) => {
    const prevOverrides = character.activeWardrobe.colorOverrides ?? {};
    onUpdateCharacter({
      ...character,
      activeWardrobe: {
        ...character.activeWardrobe,
        colorOverrides: {
          ...prevOverrides,
          [partId]: {
            ...(prevOverrides[partId] ?? {}),
            [channel]: hex,
          },
        },
      },
    });
  };

  const handleSavePreset = () => {
    const label = newPresetName.trim();
    if (!label) return;
    const presetId = `preset_${label.toLowerCase().replace(/[^a-z0-9_]/g, "_")}`;
    const existing = character.outfitPresets.filter((p) => p.presetId !== presetId);
    onUpdateCharacter({
      ...character,
      outfitPresets: [
        ...existing,
        { presetId, label, wardrobe: { ...character.activeWardrobe } },
      ],
    });
    setNewPresetName("");
  };

  const handleAddRoutineBlock = () => {
    const nextBlock: CharacterRoutineBlock = {
      blockId: `block_${Date.now().toString(36)}`,
      label: "Afternoon Visit",
      days: ALL_DAYS,
      startMinuteOfDay: 780,
      endMinuteOfDay: 1020,
      placeId: "place_starlight_cafe",
      viewId: "view_starlight_cafe",
      activityLabel: "Hanging out at Lantern & Steam Café",
      outfitPresetId: character.outfitPresets[0]?.presetId ?? "",
      pose: character.defaultPose,
      expression: character.defaultExpression,
      channelWillingness: { in_person: 80, sms: 70, im: 70 },
    };
    onUpdateCharacter({
      ...character,
      routine: [...character.routine, nextBlock],
    });
  };

  return (
    <div className="studio-editor">
      <div className="studio-subtabs" role="tablist" aria-label="Character editor sections">
        {(
          [
            ["bible", "Bible & Prompts"],
            ["portraits", "Spritesheet & Expressions"],
            ["video_chroma", "Video & Chroma-Key"],
            ["physics_bounds", "Physics & Bounds"],
            ["identity", "Identity & Engine"],
            ["wardrobe", "Wardrobe & Outfits"],
            ["stats", "Stats & Traits"],
            ["routine", "Routine"],
            ["mind", "Mind & Relations"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            className={
              subTab === id
                ? "studio-subtab studio-subtab--active"
                : "studio-subtab"
            }
            onClick={() => setSubTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === "bible" && (
        <StudioCharacterBiblePanel
          character={character}
          previewExpression={previewExpression}
          onUpdateCharacter={onUpdateCharacter}
          onPreviewExpression={onPreviewExpression}
        />
      )}

      {subTab === "identity" && (
        <div className="studio-form-stack">
          {isIdentityLocked && (
            <div className="studio-lock-banner studio-lock-banner--locked">
              <div className="studio-lock-banner__title">
                <Lock size={14} aria-hidden="true" />
                <strong>Core Silhouette Locked</strong>
              </div>
              <span className="studio-inline-meta">
                Body Type, Height, and Width Scale are locked to preserve canonical character identity. Display Name, Role, Voice, Bio, and Render Engine remain editable.
              </span>
            </div>
          )}

          {isProtagonist && (
            <div className="studio-block">
              <div className="studio-section-head">
                <h3>Protagonist Locked Base Preset</h3>
                <span className="studio-inline-meta">
                  Switch between Male Senior and Female Senior
                </span>
              </div>
              <div className="studio-btn-wrap">
                {(
                  Object.values(PROTAGONIST_BASE_PRESETS) as readonly (typeof PROTAGONIST_BASE_PRESETS)[ProtagonistBasePresetId][]
                ).map((preset) => {
                  const active =
                    (character.protagonistPresetId ?? "protagonist_masc") ===
                    preset.presetId;
                  return (
                    <button
                      key={preset.presetId}
                      type="button"
                      className={
                        active ? "studio-btn studio-btn--active" : "studio-btn"
                      }
                      onClick={() => {
                        onUpdateCharacter(
                          applyProtagonistPreset(character, preset.presetId),
                        );
                        onPreviewExpression(preset.defaultExpression);
                      }}
                    >
                      {`${preset.label} (${preset.visualDna.heightCm} cm)`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="studio-grid-2">
            <label className="studio-field">
              <span>Display Name</span>
              <input
                type="text"
                value={character.displayName}
                onChange={(e) =>
                  onUpdateCharacter({
                    ...character,
                    displayName: e.target.value,
                    shortName: e.target.value.split(" ")[0] || e.target.value,
                  })
                }
              />
            </label>
            <label className="studio-field">
              <span>Role Label</span>
              <input
                type="text"
                value={character.roleLabel}
                onChange={(e) =>
                  onUpdateCharacter({ ...character, roleLabel: e.target.value })
                }
              />
            </label>
          </div>

          <div className="studio-grid-3">
            <label className="studio-field">
              <span>
                {isIdentityLocked ? "Shared Body Type (Locked)" : "Shared Body Type"}
              </span>
              <select
                disabled={isIdentityLocked}
                value={character.visualDna.bodyTypeId}
                onChange={(e) => {
                  if (isIdentityLocked) return;
                  const nextBt = bundle.bodyTypes.find(
                    (b) => b.bodyTypeId === e.target.value,
                  );
                  onUpdateCharacter({
                    ...character,
                    visualDna: {
                      ...character.visualDna,
                      bodyTypeId: e.target.value,
                      heightCm: nextBt?.defaultHeightCm ?? character.visualDna.heightCm,
                    },
                  });
                }}
              >
                {bundle.bodyTypes.map((bt) => (
                  <option key={bt.bodyTypeId} value={bt.bodyTypeId}>
                    {`${bt.displayName} (${bt.archetype})`}
                  </option>
                ))}
              </select>
            </label>
            <label className="studio-field">
              <span>
                {isIdentityLocked
                  ? `Height (${character.visualDna.heightCm} cm · Locked)`
                  : `Height (${character.visualDna.heightCm} cm)`}
              </span>
              <input
                type="range"
                disabled={isIdentityLocked}
                min={currentBodyType?.minHeightCm ?? 150}
                max={currentBodyType?.maxHeightCm ?? 196}
                step={1}
                value={character.visualDna.heightCm}
                onChange={(e) => {
                  if (isIdentityLocked) return;
                  onUpdateCharacter({
                    ...character,
                    visualDna: {
                      ...character.visualDna,
                      heightCm: Number(e.target.value),
                    },
                  });
                }}
              />
            </label>
            <label className="studio-field">
              <span>
                {isIdentityLocked
                  ? `Width Scale (${character.visualDna.widthScale.toFixed(2)}x · Locked)`
                  : `Width Scale (${character.visualDna.widthScale.toFixed(2)}x)`}
              </span>
              <input
                type="range"
                disabled={isIdentityLocked}
                min={0.85}
                max={1.18}
                step={0.01}
                value={character.visualDna.widthScale}
                onChange={(e) => {
                  if (isIdentityLocked) return;
                  onUpdateCharacter({
                    ...character,
                    visualDna: {
                      ...character.visualDna,
                      widthScale: Number(e.target.value),
                    },
                  });
                }}
              />
            </label>
          </div>

          <div className="studio-grid-3">
            <label className="studio-field">
              <span>Render Engine Mode</span>
              <select
                value={resolveEffectiveRenderMode(character.visualDna.renderMode)}
                onChange={(e) =>
                  onUpdateCharacter({
                    ...character,
                    visualDna: {
                      ...character.visualDna,
                      renderMode: e.target.value as CharacterRenderMode,
                    },
                  })
                }
              >
                <option value="bespoke_spritesheet">
                  Bespoke Spritesheet (Default)
                </option>
                <option value="semi_stylized_png_rig">
                  Experimental Modular PNG Rig
                </option>
                <option value="illustrated_plate_hybrid">
                  Illustrated Story Plate Hybrid
                </option>
                <option value="procedural_fallback">
                  Legacy Procedural Fallback
                </option>
              </select>
            </label>
            <label className="studio-field">
              <span>Active Facet</span>
              <select
                value={character.activeFacet}
                onChange={(e) =>
                  onUpdateCharacter({
                    ...character,
                    activeFacet: e.target.value as LivingCharacterDefinition["activeFacet"],
                  })
                }
              >
                {CHARACTER_FACETS.map((facet) => (
                  <option key={facet} value={facet}>
                    {facet}
                  </option>
                ))}
              </select>
            </label>
            <label className="studio-field">
              <span>Voice Cadence Tag</span>
              <input
                type="text"
                value={character.voiceTag}
                onChange={(e) =>
                  onUpdateCharacter({ ...character, voiceTag: e.target.value })
                }
              />
            </label>
          </div>

          <label className="studio-field">
            <span>Character Bio &amp; Notes</span>
            <textarea
              rows={3}
              value={character.bio}
              onChange={(e) =>
                onUpdateCharacter({ ...character, bio: e.target.value })
              }
            />
          </label>
        </div>
      )}

      {subTab === "wardrobe" && (
        <div className="studio-form-stack">
          <div className="studio-section-head">
            <h3>
              {isIdentityLocked
                ? "Visual DNA Palette (Identity Locked)"
                : "Visual DNA Palette"}
            </h3>
            <span className="studio-inline-meta">
              {isIdentityLocked
                ? `Locked · ${currentBodyType?.displayName ?? character.visualDna.bodyTypeId} · ${character.visualDna.heightCm} cm`
                : `${currentBodyType?.displayName ?? character.visualDna.bodyTypeId} · ${character.visualDna.heightCm} cm`}
            </span>
          </div>

          <div className="studio-color-row">
            {(
              [
                ["skinToneHex", "Skin"],
                ["eyeColorHex", "Eyes"],
                ["hairColorHex", "Hair"],
                ["hairHighlightHex", "Highlight"],
                ["blushTintHex", "Blush"],
              ] as const
            ).map(([field, label]) => (
              <label
                key={field}
                className={
                  isIdentityLocked
                    ? "studio-color-chip studio-color-chip--locked"
                    : "studio-color-chip"
                }
              >
                <input
                  type="color"
                  disabled={isIdentityLocked}
                  value={character.visualDna[field]}
                  onChange={(e) => {
                    if (isIdentityLocked) return;
                    onUpdateCharacter({
                      ...character,
                      visualDna: {
                        ...character.visualDna,
                        [field]: e.target.value,
                      },
                    });
                  }}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="studio-divider" />

          <div className="studio-section-head">
            <h3>Outfit Presets</h3>
            <div className="studio-inline-form">
              <input
                type="text"
                placeholder="New preset name..."
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
              />
              <button
                type="button"
                className="studio-btn"
                onClick={handleSavePreset}
              >
                Save Current
              </button>
            </div>
          </div>

          <div className="studio-btn-wrap">
            {character.outfitPresets.map((preset) => (
              <button
                key={preset.presetId}
                type="button"
                className="studio-btn"
                onClick={() =>
                  onUpdateCharacter({
                    ...character,
                    activeWardrobe: { ...preset.wardrobe },
                  })
                }
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="studio-divider" />

          <div className="studio-section-head">
            <h3>Mix-and-Match Slots</h3>
            <span className="studio-inline-meta">
              Filtered for shared body-type compatibility
            </span>
          </div>

          <div className="studio-wardrobe-grid">
            {WARDROBE_SLOTS.map((slot) => {
              const compatible = listCompatiblePartsForSlot(
                bundle.wardrobeParts,
                slot,
                character.visualDna.bodyTypeId,
              );
              const selectedPartId = character.activeWardrobe[slot];
              const selectedPart = compatible.find((p) => p.partId === selectedPartId);
              const overridePrimary =
                character.activeWardrobe.colorOverrides?.[selectedPartId]?.primary ??
                selectedPart?.defaultColors.primary ??
                "#4f6478";
              const isHairSlot = slot === "hair_back" || slot === "hair_front";

              return (
                <div key={slot} className="studio-slot-row">
                  <label className="studio-field">
                    <span>{SLOT_LABELS[slot]}</span>
                    <select
                      value={selectedPartId}
                      onChange={(e) => handleSlotChange(slot, e.target.value)}
                    >
                      {compatible.map((part) => (
                        <option key={part.partId} value={part.partId}>
                          {part.displayName}
                          {part.physicsChains.length > 0
                            ? ` (${part.physicsChains.length} physics)`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!isHairSlot &&
                    selectedPart &&
                    selectedPart.renderStyleKey !== "none" && (
                      <label
                        className="studio-tint-picker"
                        title={`Tint ${selectedPart.displayName}`}
                      >
                        <input
                          type="color"
                          aria-label={`Primary tint for ${SLOT_LABELS[slot]}`}
                          value={overridePrimary}
                          onChange={(e) =>
                            handlePartColorOverride(
                              selectedPartId,
                              "primary",
                              e.target.value,
                            )
                          }
                        />
                      </label>
                    )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "portraits" && (
        <div className="studio-form-stack">
          <div className="studio-section-head">
            <h3>Bespoke Character Spritesheet</h3>
            <span className="studio-inline-meta">
              {`${resolvedSheet.displayName} · Click any expression card to preview live`}
            </span>
          </div>

          <div className="studio-grid-3">
            <label className="studio-field">
              <span>Spritesheet Title</span>
              <input
                type="text"
                value={resolvedSheet.displayName}
                onChange={(e) =>
                  updateSpriteSheet((prev) => ({
                    ...prev,
                    displayName: e.target.value,
                  }))
                }
              />
            </label>
            <label className="studio-field">
              <span>{`Portrait Scale (${resolvedSheet.scale.toFixed(2)}x)`}</span>
              <input
                type="range"
                min={0.85}
                max={1.2}
                step={0.01}
                value={resolvedSheet.scale}
                onChange={(e) =>
                  updateSpriteSheet((prev) => ({
                    ...prev,
                    scale: Number(e.target.value),
                  }))
                }
              />
            </label>
            <label className="studio-field">
              <span>{`Vertical Anchor (${resolvedSheet.offsetY} px)`}</span>
              <input
                type="range"
                min={-40}
                max={40}
                step={1}
                value={resolvedSheet.offsetY}
                onChange={(e) =>
                  updateSpriteSheet((prev) => ({
                    ...prev,
                    offsetY: Number(e.target.value),
                  }))
                }
              />
            </label>
          </div>

          <div className="studio-expr-grid">
            {SPRITESHEET_SLOTS.map(({ slot, label, previewExpression: targetExpr }) => {
              const assignedKey = resolvedSheet.frameMap[slot] ?? "";
              const thumbUrl = resolveBespokeAssetUrl(assignedKey);
              const isSelected =
                (previewExpression ?? character.defaultExpression) === slot;
              const isCustomUpload = assignedKey.startsWith("data:");
              return (
                <div
                  key={slot}
                  className={
                    isSelected
                      ? "studio-expr-card studio-expr-card--active"
                      : "studio-expr-card"
                  }
                >
                  <button
                    type="button"
                    className="studio-expr-card__thumb"
                    onClick={() => {
                      onPreviewExpression(targetExpr);
                      if (slot !== "talk_open" && slot !== "blink") {
                        onUpdateCharacter({ ...character, defaultExpression: targetExpr });
                      }
                    }}
                    aria-label={`Preview ${character.shortName} ${label}`}
                  >
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={`${character.shortName} ${label}`}
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="studio-inline-meta">Unassigned</span>
                    )}
                  </button>
                  <div className="studio-expr-card__meta">
                    <strong>{label}</strong>
                    <select
                      aria-label={`Asset for ${label}`}
                      value={isCustomUpload ? "__custom__" : assignedKey}
                      onChange={(e) => {
                        if (e.target.value === "__custom__") return;
                        updateSpriteSheet((prev) => ({
                          ...prev,
                          frameMap: {
                            ...prev.frameMap,
                            [slot]: e.target.value,
                          },
                        }));
                        onPreviewExpression(targetExpr);
                      }}
                    >
                      {isCustomUpload && (
                        <option value="__custom__">Uploaded Custom PNG</option>
                      )}
                      {assetOptions.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <label className="studio-expr-card__upload">
                      <span>Upload PNG</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadSpriteFrame(slot, e)}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="studio-divider" />

          <div className="studio-field">
            <span>Default Pose</span>
            <div className="studio-btn-wrap">
              {CHARACTER_POSES.map((pose) => (
                <button
                  key={pose}
                  type="button"
                  className={
                    character.defaultPose === pose
                      ? "studio-btn studio-btn--active"
                      : "studio-btn"
                  }
                  onClick={() => {
                    onUpdateCharacter({ ...character, defaultPose: pose });
                    onPreviewPose(pose);
                  }}
                >
                  {pose.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          <div className="studio-divider" />

          <div className="studio-section-head">
            <h3>Illustrated Plate Overrides (Legacy Hybrid Mode)</h3>
            <span className="studio-inline-meta">
              Used only when Render Engine Mode is Illustrated Story Plate Hybrid
            </span>
          </div>

          <div className="studio-grid-2">
            <label className="studio-field">
              <span>Override Key (e.g. relaxed_smile or default)</span>
              <input
                type="text"
                value={newPlateKey}
                onChange={(e) => setNewPlateKey(e.target.value)}
              />
            </label>
            <label className="studio-field">
              <span>Upload PNG / WebP Portrait Plate</span>
              <input type="file" accept="image/*" onChange={handleUploadPlate} />
            </label>
          </div>

          <div className="studio-table">
            {Object.entries(character.visualDna.portraitPlateOverrides ?? {}).length ===
            0 ? (
              <p className="studio-empty">
                No legacy plate overrides attached. Using bespoke spritesheet frames above.
              </p>
            ) : (
              Object.entries(character.visualDna.portraitPlateOverrides ?? {}).map(
                ([key, value]) => (
                  <div key={key} className="studio-table-row">
                    <span className="studio-mono">{key}</span>
                    <span className="studio-inline-meta">
                      {value.startsWith("data:") ? "Uploaded PNG" : value}
                    </span>
                    <button
                      type="button"
                      className="studio-btn studio-btn--danger"
                      onClick={() => {
                        const next = {
                          ...(character.visualDna.portraitPlateOverrides ?? {}),
                        };
                        delete next[key];
                        onUpdateCharacter({
                          ...character,
                          visualDna: {
                            ...character.visualDna,
                            portraitPlateOverrides: next,
                          },
                        });
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ),
              )
            )}
          </div>
        </div>
      )}

      {subTab === "video_chroma" && (
        <StudioVideoChromaEditor
          character={character}
          onUpdateCharacter={onUpdateCharacter}
          onPreviewExpression={onPreviewExpression}
        />
      )}

      {subTab === "physics_bounds" && (
        <div className="studio-form-stack">
          <div className="studio-section-head">
            <h3>Per-Character Spring-Bone &amp; Rapier2D Bounds</h3>
            <span className="studio-inline-meta">
              {`Strictly clamped for ${character.shortName} · Toggle "Rig & Bounds" on stage to inspect limits`}
            </span>
          </div>

          <div className="studio-block">
            <div className="studio-section-head">
              <label className="studio-toggle-row">
                <input
                  type="checkbox"
                  checked={resolvedBounds.enabled}
                  onChange={(e) =>
                    updatePhysicsBounds({ enabled: e.target.checked })
                  }
                />
                <span>{`Enable Living Physics for ${character.shortName}`}</span>
              </label>

              <div className="studio-btn-wrap">
                <button
                  type="button"
                  className="studio-btn"
                  onClick={() =>
                    updatePhysicsBounds(PHYSICS_BOUND_PRESETS.calm_realistic)
                  }
                >
                  Calm Realistic
                </button>
                <button
                  type="button"
                  className="studio-btn"
                  onClick={() =>
                    updatePhysicsBounds(PHYSICS_BOUND_PRESETS.gentle_breeze)
                  }
                >
                  Gentle Breeze
                </button>
                <button
                  type="button"
                  className="studio-btn"
                  onClick={() =>
                    updatePhysicsBounds(PHYSICS_BOUND_PRESETS.still_plate)
                  }
                >
                  Static Plate
                </button>
              </div>
            </div>

            <label className="studio-field">
              <span>Character Physics Mode</span>
              <select
                value={resolvedBounds.mode}
                onChange={(e) =>
                  updatePhysicsBounds({
                    mode: e.target.value as CharacterPhysicsMode,
                    enabled: e.target.value !== "static_plate",
                  })
                }
              >
                <option value="subtle_portrait_rig">
                  Subtle Portrait Rig (Critically-Damped Spring Breathing &amp; Sway)
                </option>
                <option value="bounded_rapier_chains">
                  Bounded Rapier2D + Spring Breeze (Strictly Clamped)
                </option>
                <option value="static_plate">
                  Static Portrait Plate (Zero Motion)
                </option>
              </select>
            </label>
          </div>

          <div className="studio-sliders-grid">
            <label className="studio-slider-row">
              <span>Head Sway (°)</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.headSwayMaxDeg.min}
                max={PHYSICS_BOUNDS_LIMITS.headSwayMaxDeg.max}
                step={0.1}
                value={resolvedBounds.headSwayMaxDeg}
                onChange={(e) =>
                  updatePhysicsBounds({ headSwayMaxDeg: Number(e.target.value) })
                }
              />
              <strong className="studio-mono">
                {`${resolvedBounds.headSwayMaxDeg.toFixed(1)}°`}
              </strong>
            </label>

            <label className="studio-slider-row">
              <span>Head Shift (px)</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.headSwayMaxPx.min}
                max={PHYSICS_BOUNDS_LIMITS.headSwayMaxPx.max}
                step={0.2}
                value={resolvedBounds.headSwayMaxPx}
                onChange={(e) =>
                  updatePhysicsBounds({ headSwayMaxPx: Number(e.target.value) })
                }
              />
              <strong className="studio-mono">
                {`${resolvedBounds.headSwayMaxPx.toFixed(1)}`}
              </strong>
            </label>

            <label className="studio-slider-row">
              <span>Chain Angle (°)</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.maxChainAngleDeg.min}
                max={PHYSICS_BOUNDS_LIMITS.maxChainAngleDeg.max}
                step={1}
                value={resolvedBounds.maxChainAngleDeg}
                onChange={(e) =>
                  updatePhysicsBounds({ maxChainAngleDeg: Number(e.target.value) })
                }
              />
              <strong className="studio-mono">
                {`±${resolvedBounds.maxChainAngleDeg.toFixed(0)}°`}
              </strong>
            </label>

            <label className="studio-slider-row">
              <span>Chain Shift (px)</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.maxChainDisplacementPx.min}
                max={PHYSICS_BOUNDS_LIMITS.maxChainDisplacementPx.max}
                step={0.5}
                value={resolvedBounds.maxChainDisplacementPx}
                onChange={(e) =>
                  updatePhysicsBounds({
                    maxChainDisplacementPx: Number(e.target.value),
                  })
                }
              />
              <strong className="studio-mono">
                {`±${resolvedBounds.maxChainDisplacementPx.toFixed(1)}`}
              </strong>
            </label>

            <label className="studio-slider-row">
              <span>Breathing (px)</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.breathingAmplitudePx.min}
                max={PHYSICS_BOUNDS_LIMITS.breathingAmplitudePx.max}
                step={0.1}
                value={resolvedBounds.breathingAmplitudePx}
                onChange={(e) =>
                  updatePhysicsBounds({
                    breathingAmplitudePx: Number(e.target.value),
                  })
                }
              />
              <strong className="studio-mono">
                {`${resolvedBounds.breathingAmplitudePx.toFixed(1)}`}
              </strong>
            </label>

            <label className="studio-slider-row">
              <span>Breath Hz</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.breathingSpeedHz.min}
                max={PHYSICS_BOUNDS_LIMITS.breathingSpeedHz.max}
                step={0.01}
                value={resolvedBounds.breathingSpeedHz}
                onChange={(e) =>
                  updatePhysicsBounds({
                    breathingSpeedHz: Number(e.target.value),
                  })
                }
              />
              <strong className="studio-mono">
                {`${resolvedBounds.breathingSpeedHz.toFixed(2)}`}
              </strong>
            </label>

            <label className="studio-slider-row">
              <span>Wind Scale</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.windMultiplier.min}
                max={PHYSICS_BOUNDS_LIMITS.windMultiplier.max}
                step={0.02}
                value={resolvedBounds.windMultiplier}
                onChange={(e) =>
                  updatePhysicsBounds({ windMultiplier: Number(e.target.value) })
                }
              />
              <strong className="studio-mono">
                {`${Math.round(resolvedBounds.windMultiplier * 100)}%`}
              </strong>
            </label>

            <label className="studio-slider-row">
              <span>Crossfade (ms)</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.expressionCrossfadeMs.min}
                max={PHYSICS_BOUNDS_LIMITS.expressionCrossfadeMs.max}
                step={10}
                value={resolvedBounds.expressionCrossfadeMs}
                onChange={(e) =>
                  updatePhysicsBounds({
                    expressionCrossfadeMs: Number(e.target.value),
                  })
                }
              />
              <strong className="studio-mono">
                {`${Math.round(resolvedBounds.expressionCrossfadeMs)}`}
              </strong>
            </label>

            <label className="studio-slider-row">
              <span>Stiffness</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.stiffness.min}
                max={PHYSICS_BOUNDS_LIMITS.stiffness.max}
                step={2}
                value={resolvedBounds.stiffness}
                onChange={(e) =>
                  updatePhysicsBounds({ stiffness: Number(e.target.value) })
                }
              />
              <strong className="studio-mono">
                {Math.round(resolvedBounds.stiffness)}
              </strong>
            </label>

            <label className="studio-slider-row">
              <span>Damping</span>
              <input
                type="range"
                min={PHYSICS_BOUNDS_LIMITS.damping.min}
                max={PHYSICS_BOUNDS_LIMITS.damping.max}
                step={0.5}
                value={resolvedBounds.damping}
                onChange={(e) =>
                  updatePhysicsBounds({ damping: Number(e.target.value) })
                }
              />
              <strong className="studio-mono">
                {resolvedBounds.damping.toFixed(1)}
              </strong>
            </label>
          </div>
        </div>
      )}

      {subTab === "stats" && (
        <div className="studio-form-stack">
          <h3>Core Attributes (1–10)</h3>
          <div className="studio-sliders-grid">
            {CORE_ATTRIBUTE_IDS.map((attr) => (
              <label key={attr} className="studio-slider-row">
                <span>{attr}</span>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={character.baseAttributes[attr]}
                  onChange={(e) =>
                    onUpdateCharacter({
                      ...character,
                      baseAttributes: {
                        ...character.baseAttributes,
                        [attr]: Number(e.target.value),
                      },
                    })
                  }
                />
                <strong className="studio-mono">
                  {character.baseAttributes[attr]}
                </strong>
              </label>
            ))}
          </div>

          <div className="studio-divider" />

          <h3>5-Axis Stable Temperament (0–100)</h3>
          <div className="studio-sliders-grid">
            {TEMPERAMENT_AXES.map((axis) => (
              <label key={axis} className="studio-slider-row">
                <span>{axis}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={character.temperament[axis]}
                  onChange={(e) =>
                    onUpdateCharacter({
                      ...character,
                      temperament: {
                        ...character.temperament,
                        [axis]: Number(e.target.value),
                      },
                    })
                  }
                />
                <strong className="studio-mono">
                  {character.temperament[axis]}
                </strong>
              </label>
            ))}
          </div>

          <div className="studio-divider" />

          <h3>Traits &amp; Channels</h3>
          <div className="studio-btn-wrap">
            {bundle.traits.map((trait) => {
              const active = character.traitIds.includes(trait.traitId);
              return (
                <button
                  key={trait.traitId}
                  type="button"
                  className={
                    active ? "studio-btn studio-btn--active" : "studio-btn"
                  }
                  onClick={() =>
                    onUpdateCharacter({
                      ...character,
                      traitIds: active
                        ? character.traitIds.filter((id) => id !== trait.traitId)
                        : [...character.traitIds, trait.traitId],
                    })
                  }
                >
                  {trait.displayName}
                </button>
              );
            })}
          </div>

          <div className="studio-btn-wrap">
            {(["in_person", "sms", "im"] as readonly CharacterChannel[]).map(
              (channel) => {
                const enabled = character.supportedChannels.includes(channel);
                return (
                  <button
                    key={channel}
                    type="button"
                    className={
                      enabled ? "studio-btn studio-btn--active" : "studio-btn"
                    }
                    onClick={() =>
                      onUpdateCharacter({
                        ...character,
                        supportedChannels: enabled
                          ? character.supportedChannels.filter((c) => c !== channel)
                          : [...character.supportedChannels, channel],
                      })
                    }
                  >
                    {`Channel: ${channel.replace("_", " ")}`}
                  </button>
                );
              },
            )}
          </div>
        </div>
      )}

      {subTab === "routine" && (
        <div className="studio-form-stack">
          <div className="studio-section-head">
            <h3>Daily Routine Timeline</h3>
            <button
              type="button"
              className="studio-btn studio-btn--primary"
              onClick={handleAddRoutineBlock}
            >
              Add Routine Block
            </button>
          </div>

          {character.routine.length === 0 ? (
            <p className="studio-empty">
              No scheduled blocks (Protagonist is player-controlled, or NPC stays off-screen).
            </p>
          ) : (
            character.routine.map((block, index) => (
              <div key={block.blockId} className="studio-block">
                <div className="studio-section-head">
                  <input
                    type="text"
                    className="studio-title-input"
                    value={block.label}
                    onChange={(e) => {
                      const next = character.routine.map((r, idx) =>
                        idx === index ? { ...r, label: e.target.value } : r,
                      );
                      onUpdateCharacter({ ...character, routine: next });
                    }}
                  />
                  <button
                    type="button"
                    className="studio-btn studio-btn--danger"
                    onClick={() =>
                      onUpdateCharacter({
                        ...character,
                        routine: character.routine.filter((_, idx) => idx !== index),
                      })
                    }
                  >
                    Delete
                  </button>
                </div>

                <div className="studio-grid-3">
                  <label className="studio-field">
                    <span>Location View</span>
                    <select
                      value={`${block.placeId}|${block.viewId}`}
                      onChange={(e) => {
                        const [placeId, viewId] = e.target.value.split("|");
                        const next = character.routine.map((r, idx) =>
                          idx === index
                            ? { ...r, placeId: placeId ?? r.placeId, viewId: viewId ?? r.viewId }
                            : r,
                        );
                        onUpdateCharacter({ ...character, routine: next });
                      }}
                    >
                      {PLACE_VIEW_OPTIONS.map((opt) => (
                        <option
                          key={`${opt.placeId}|${opt.viewId}`}
                          value={`${opt.placeId}|${opt.viewId}`}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="studio-field">
                    <span>Start Minute (0–1439)</span>
                    <input
                      type="number"
                      min={0}
                      max={1420}
                      step={15}
                      value={block.startMinuteOfDay}
                      onChange={(e) => {
                        const next = character.routine.map((r, idx) =>
                          idx === index
                            ? { ...r, startMinuteOfDay: Number(e.target.value) }
                            : r,
                        );
                        onUpdateCharacter({ ...character, routine: next });
                      }}
                    />
                  </label>
                  <label className="studio-field">
                    <span>End Minute (1–1440)</span>
                    <input
                      type="number"
                      min={15}
                      max={1440}
                      step={15}
                      value={block.endMinuteOfDay}
                      onChange={(e) => {
                        const next = character.routine.map((r, idx) =>
                          idx === index
                            ? { ...r, endMinuteOfDay: Number(e.target.value) }
                            : r,
                        );
                        onUpdateCharacter({ ...character, routine: next });
                      }}
                    />
                  </label>
                </div>

                <div className="studio-grid-3">
                  <label className="studio-field">
                    <span>Pose</span>
                    <select
                      value={block.pose}
                      onChange={(e) => {
                        const next = character.routine.map((r, idx) =>
                          idx === index
                            ? { ...r, pose: e.target.value as CharacterPose }
                            : r,
                        );
                        onUpdateCharacter({ ...character, routine: next });
                      }}
                    >
                      {CHARACTER_POSES.map((p) => (
                        <option key={p} value={p}>
                          {p.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="studio-field">
                    <span>Expression</span>
                    <select
                      value={block.expression}
                      onChange={(e) => {
                        const next = character.routine.map((r, idx) =>
                          idx === index
                            ? { ...r, expression: e.target.value as CharacterExpression }
                            : r,
                        );
                        onUpdateCharacter({ ...character, routine: next });
                      }}
                    >
                      {CHARACTER_EXPRESSIONS.map((ex) => (
                        <option key={ex} value={ex}>
                          {ex}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="studio-field">
                    <span>Outfit Preset</span>
                    <select
                      value={block.outfitPresetId}
                      onChange={(e) => {
                        const next = character.routine.map((r, idx) =>
                          idx === index
                            ? { ...r, outfitPresetId: e.target.value }
                            : r,
                        );
                        onUpdateCharacter({ ...character, routine: next });
                      }}
                    >
                      {character.outfitPresets.map((p) => (
                        <option key={p.presetId} value={p.presetId}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="studio-field">
                  <span>Activity Caption</span>
                  <input
                    type="text"
                    value={block.activityLabel}
                    onChange={(e) => {
                      const next = character.routine.map((r, idx) =>
                        idx === index ? { ...r, activityLabel: e.target.value } : r,
                      );
                      onUpdateCharacter({ ...character, routine: next });
                    }}
                  />
                </label>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === "mind" && (
        <div className="studio-form-stack">
          <div className="studio-section-head">
            <h3>Living Needs &amp; Derived Mind Goals</h3>
            <span className="studio-inline-meta">
              {derivedGoals.length > 0
                ? `Top goal: ${derivedGoals[0].label} (urgency ${derivedGoals[0].urgency})`
                : "All needs balanced"}
            </span>
          </div>

          <div className="studio-sliders-grid">
            {(
              Object.keys(character.needs) as (keyof LivingCharacterDefinition["needs"])[]
            ).map((needKey) => (
              <label key={needKey} className="studio-slider-row">
                <span>{needKey}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={character.needs[needKey]}
                  onChange={(e) =>
                    onUpdateCharacter({
                      ...character,
                      needs: {
                        ...character.needs,
                        [needKey]: Number(e.target.value),
                      },
                    })
                  }
                />
                <strong className="studio-mono">{character.needs[needKey]}</strong>
              </label>
            ))}
          </div>

          <div className="studio-divider" />

          <h3>Multidimensional Relationships (9 Axes)</h3>
          {character.relationships.length === 0 ? (
            <p className="studio-empty">No initial relationship edges defined yet.</p>
          ) : (
            character.relationships.map((edge, edgeIndex) => {
              const target = bundle.characters.find(
                (c) => c.characterId === edge.targetCharacterId,
              );
              return (
                <div key={edge.targetCharacterId} className="studio-block">
                  <div className="studio-section-head">
                    <strong>{target?.displayName ?? edge.targetCharacterId}</strong>
                    <span className="studio-inline-meta">
                      {`Familiarity ${edge.familiarity} · Trust ${edge.trust} · Comfort ${edge.comfort}`}
                    </span>
                  </div>
                  <div className="studio-sliders-grid">
                    {(
                      [
                        "familiarity",
                        "trust",
                        "comfort",
                        "respect",
                        "affection",
                        "attraction",
                        "annoyance",
                        "suspicion",
                        "resentment",
                      ] as const
                    ).map((dim) => (
                      <label key={dim} className="studio-slider-row">
                        <span>{dim}</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={edge[dim]}
                          onChange={(e) => {
                            const nextEdges = character.relationships.map(
                              (item, i) =>
                                i === edgeIndex
                                  ? { ...item, [dim]: Number(e.target.value) }
                                  : item,
                            );
                            onUpdateCharacter({
                              ...character,
                              relationships: nextEdges,
                            });
                          }}
                        />
                        <strong className="studio-mono">{edge[dim]}</strong>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
