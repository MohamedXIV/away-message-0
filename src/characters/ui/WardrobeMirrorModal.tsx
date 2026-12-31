import { Check, Palette, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";

import {
  listCompatiblePartsForSlot,
  resolveCharacterVisualState,
} from "../bodyTypesAndWardrobe";
import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_POSES,
  type CharacterExpression,
  type CharacterPose,
  type LivingCharacterDefinition,
  type ModularWardrobeLoadout,
  type WardrobeSlot,
} from "../contracts";
import { ModularPaperDollCanvas } from "../../presentation/characters/ModularPaperDollCanvas";
import type { GameStudioBundle } from "../../studio/studioStore";
import "./characterCreator.css";

export interface WardrobeMirrorModalProps {
  readonly bundle: GameStudioBundle;
  readonly protagonist: LivingCharacterDefinition;
  readonly onSaveWardrobe: (
    nextWardrobe: ModularWardrobeLoadout,
    nextHairColorHex: string,
  ) => void;
  readonly onClose: () => void;
}

const MIRROR_SLOTS: readonly {
  readonly slot: WardrobeSlot;
  readonly label: string;
}[] = [
  { slot: "hair_back", label: "Back Hair" },
  { slot: "hair_front", label: "Front Hair" },
  { slot: "top", label: "Top" },
  { slot: "outerwear", label: "Outerwear" },
  { slot: "accessory_neck", label: "Scarf / Neck" },
  { slot: "accessory_head", label: "Headwear" },
  { slot: "accessory_face", label: "Glasses" },
];

const HAIR_TINTS = [
  "#261e1c",
  "#4c3224",
  "#7b462a",
  "#b87e42",
  "#313b4d",
  "#6b3343",
] as const;

export function WardrobeMirrorModal({
  bundle,
  protagonist,
  onSaveWardrobe,
  onClose,
}: WardrobeMirrorModalProps) {
  const [wardrobe, setWardrobe] = useState<ModularWardrobeLoadout>(
    protagonist.activeWardrobe,
  );
  const [hairColorHex, setHairColorHex] = useState<string>(
    protagonist.visualDna.hairColorHex,
  );
  const [pose, setPose] = useState<CharacterPose>(protagonist.defaultPose);
  const [expression, setExpression] = useState<CharacterExpression>("smile");
  const [impulseNonce, setImpulseNonce] = useState(0);

  const visualState = useMemo(
    () =>
      resolveCharacterVisualState({
        character: protagonist,
        bodyTypes: bundle.bodyTypes,
        wardrobeParts: bundle.wardrobeParts,
        poseOverride: pose,
        expressionOverride: expression,
        visualDnaOverride: {
          ...protagonist.visualDna,
          hairColorHex,
        },
        wardrobeOverride: wardrobe,
      }),
    [protagonist, hairColorHex, wardrobe, pose, expression, bundle],
  );

  const equipPart = (slot: WardrobeSlot, partId: string) => {
    setWardrobe((prev) => ({
      ...prev,
      [slot]: partId,
    }));
    setImpulseNonce((n) => n + 1);
  };

  const setPartTint = (partId: string, primary: string) => {
    setWardrobe((prev) => ({
      ...prev,
      colorOverrides: {
        ...(prev.colorOverrides ?? {}),
        [partId]: {
          ...(prev.colorOverrides?.[partId] ?? {}),
          primary,
        },
      },
    }));
  };

  return (
    <div
      className="vn-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Room 206 Wardrobe Mirror"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="vn-modal-card vn-modal-card--wide cc-mirror-card">
        <header className="cc-header">
          <div>
            <span className="cc-kicker">
              Cedarway Motel · Room 206 Closet &amp; Mirror
            </span>
            <h2 className="cc-title">Change Outfit &amp; Hair</h2>
          </div>
          <div className="cc-header-right">
            <button
              type="button"
              className="cc-btn cc-btn--primary"
              onClick={() => onSaveWardrobe(wardrobe, hairColorHex)}
            >
              <Check size={15} />
              Wear This Look
            </button>
            <button type="button" className="cc-btn" onClick={onClose}>
              <X size={15} />
              Step Back
            </button>
          </div>
        </header>

        <div className="cc-grid">
          <aside className="cc-stage">
            <div className="cc-stage-canvas-wrap">
              <ModularPaperDollCanvas
                visualState={visualState}
                physicsConfig={bundle.physicsConfig}
                scenePhase="sunset"
                impulseNonce={impulseNonce}
                width={420}
                height={540}
                className="cc-stage-canvas"
              />
            </div>

            <div className="cc-stage-controls">
              <div className="cc-stage-row">
                <label className="cc-mini-field">
                  <span>Pose</span>
                  <select
                    value={pose}
                    onChange={(e) => {
                      setPose(e.target.value as CharacterPose);
                      setImpulseNonce((n) => n + 1);
                    }}
                  >
                    {CHARACTER_POSES.map((p) => (
                      <option key={p} value={p}>
                        {p.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="cc-mini-field">
                  <span>Expression</span>
                  <select
                    value={expression}
                    onChange={(e) =>
                      setExpression(e.target.value as CharacterExpression)
                    }
                  >
                    {CHARACTER_EXPRESSIONS.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="cc-stage-actions">
                <button
                  type="button"
                  className="cc-btn cc-btn--sm"
                  onClick={() => setImpulseNonce((n) => n + 1)}
                >
                  <Sparkles size={13} />
                  Shake Coat &amp; Hair
                </button>
              </div>
            </div>
          </aside>

          <div className="cc-editor">
            <div className="cc-panel-scroll">
              <div className="cc-stack">
                {protagonist.outfitPresets.length > 0 && (
                  <div className="cc-block">
                    <span className="cc-label">Saved Outfits</span>
                    <div className="cc-part-grid">
                      {protagonist.outfitPresets.map((preset) => (
                        <button
                          key={preset.presetId}
                          type="button"
                          className="cc-part-btn"
                          onClick={() => {
                            setWardrobe(preset.wardrobe);
                            setImpulseNonce((n) => n + 1);
                          }}
                        >
                          <span>{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!protagonist.identityLocked && (
                  <div className="cc-block">
                    <span className="cc-label">Hair Tint</span>
                    <div className="cc-swatches">
                      {HAIR_TINTS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={
                            hairColorHex.toLowerCase() === hex
                              ? "cc-swatch cc-swatch--active"
                              : "cc-swatch"
                          }
                          style={{ background: hex }}
                          aria-label={`Hair tint ${hex}`}
                          onClick={() => setHairColorHex(hex)}
                        />
                      ))}
                      <input
                        type="color"
                        value={hairColorHex}
                        aria-label="Custom hair tint"
                        onChange={(e) => setHairColorHex(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {MIRROR_SLOTS.filter(
                  ({ slot }) =>
                    !protagonist.identityLocked ||
                    (slot !== "hair_back" && slot !== "hair_front"),
                ).map(({ slot, label }) => {
                  const compatible = listCompatiblePartsForSlot(
                    bundle.wardrobeParts,
                    slot,
                    protagonist.visualDna.bodyTypeId,
                  );
                  const equippedId = wardrobe[slot];
                  const equippedPart = compatible.find(
                    (p) => p.partId === equippedId,
                  );
                  const tintHex =
                    (equippedId &&
                      wardrobe.colorOverrides?.[equippedId]?.primary) ||
                    equippedPart?.defaultColors.primary ||
                    "#566678";

                  return (
                    <div key={slot} className="cc-block">
                      <div className="cc-label-row">
                        <span className="cc-label">{label}</span>
                        {equippedPart &&
                          slot !== "hair_back" &&
                          slot !== "hair_front" &&
                          equippedPart.renderStyleKey !== "none" && (
                            <label className="cc-tint-picker">
                              <Palette size={13} />
                              <span>Tint</span>
                              <input
                                type="color"
                                value={tintHex}
                                onChange={(e) =>
                                  setPartTint(
                                    equippedPart.partId,
                                    e.target.value,
                                  )
                                }
                              />
                            </label>
                          )}
                      </div>
                      <div className="cc-part-grid">
                        {compatible.map((part) => (
                          <button
                            key={part.partId}
                            type="button"
                            className={
                              equippedId === part.partId
                                ? "cc-part-btn cc-part-btn--active"
                                : "cc-part-btn"
                            }
                            onClick={() => equipPart(slot, part.partId)}
                          >
                            <span>{part.displayName}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
