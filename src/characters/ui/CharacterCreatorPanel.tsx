import {
  Check,
  Lock,
  Palette,
  Shirt,
  Sliders,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

import {
  listCompatiblePartsForSlot,
  mapLegacyAppearanceToModular,
  resolveCharacterVisualState,
} from "../bodyTypesAndWardrobe";
import {
  PROTAGONIST_BASE_PRESETS,
  applyProtagonistPreset,
  resolveCharacterBible,
} from "../characterBible";
import { validateCharacterDraft } from "../characterCreation";
import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_POSES,
  CORE_ATTRIBUTE_IDS,
  type CharacterDraft,
  type CharacterExpression,
  type CharacterPose,
  type CharacterVisualDna,
  type CoreAttributeId,
  type ModularWardrobeLoadout,
  type ProtagonistBasePresetId,
  type WardrobeSlot,
} from "../contracts";
import { evaluateCondition } from "../extensibility";
import {
  INITIAL_CHARACTER_CATALOG,
  PROTAGONIST_CHARACTER_ID,
} from "../initialCharacterCatalog";
import { ModularPaperDollCanvas } from "../../presentation/characters/ModularPaperDollCanvas";
import {
  createDefaultStudioBundle,
  type GameStudioBundle,
} from "../../studio/studioStore";
import "./characterCreator.css";

type CreatorTab = "identity" | "wardrobe" | "stats";

export interface CharacterCreatorPanelProps {
  readonly initialDraft: CharacterDraft;
  readonly studioBundle?: GameStudioBundle;
  readonly onApplyDraft: (draft: CharacterDraft) => void;
  readonly onClose: () => void;
}

const CREATOR_SLOTS: readonly {
  readonly slot: WardrobeSlot;
  readonly label: string;
}[] = [
  { slot: "top", label: "Top & Layer" },
  { slot: "outerwear", label: "Outerwear & Coat" },
  { slot: "accessory_neck", label: "Neck / Scarf" },
  { slot: "accessory_head", label: "Headwear & Clips" },
  { slot: "accessory_face", label: "Glasses & Face" },
];

const FALLBACK_BUNDLE = createDefaultStudioBundle();

function formatLabel(raw: string): string {
  return raw
    .split("_")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

export function CharacterCreatorPanel({
  initialDraft,
  studioBundle,
  onApplyDraft,
  onClose,
}: CharacterCreatorPanelProps) {
  const bundle = studioBundle ?? FALLBACK_BUNDLE;
  const protagonistSeed = useMemo(
    () =>
      bundle.characters.find((c) => c.characterId === PROTAGONIST_CHARACTER_ID) ??
      bundle.characters[0],
    [bundle],
  );

  const initialPresetId: ProtagonistBasePresetId =
    initialDraft.protagonistPresetId ??
    protagonistSeed.protagonistPresetId ??
    "protagonist_masc";

  const initialVisuals = useMemo(() => {
    const presetCharacter = applyProtagonistPreset(
      protagonistSeed,
      initialPresetId,
    );
    const baseDna: CharacterVisualDna =
      initialDraft.visualDna ?? presetCharacter.visualDna;
    const baseWardrobe: ModularWardrobeLoadout =
      initialDraft.modularWardrobe ??
      mapLegacyAppearanceToModular(
        initialDraft.appearance,
        presetCharacter.activeWardrobe,
      );
    return {
      visualDna: baseDna,
      modularWardrobe: baseWardrobe,
    };
  }, [initialDraft, protagonistSeed, initialPresetId]);

  const [draft, setDraft] = useState<CharacterDraft>(() => ({
    ...initialDraft,
    protagonistPresetId: initialPresetId,
    visualDna: initialVisuals.visualDna,
    modularWardrobe: initialVisuals.modularWardrobe,
    defaultPose:
      initialDraft.defaultPose ?? protagonistSeed?.defaultPose ?? "relaxed",
  }));

  const [activeTab, setActiveTab] = useState<CreatorTab>("identity");
  const [previewPose, setPreviewPose] = useState<CharacterPose>(
    draft.defaultPose ?? "relaxed",
  );
  const [previewExpression, setPreviewExpression] =
    useState<CharacterExpression>("smile");
  const [impulseNonce, setImpulseNonce] = useState(0);
  const [showBones, setShowBones] = useState(false);

  const activePresetId: ProtagonistBasePresetId =
    draft.protagonistPresetId ?? initialPresetId;
  const activePreset = PROTAGONIST_BASE_PRESETS[activePresetId];

  const activeCharacterModel = useMemo(
    () => applyProtagonistPreset(protagonistSeed, activePresetId),
    [protagonistSeed, activePresetId],
  );

  const validation = useMemo(() => validateCharacterDraft(draft), [draft]);
  const rules = INITIAL_CHARACTER_CATALOG.rules;
  const activeVisualDna: CharacterVisualDna =
    draft.visualDna ?? activeCharacterModel.visualDna;
  const activeWardrobe: ModularWardrobeLoadout =
    draft.modularWardrobe ?? activeCharacterModel.activeWardrobe;
  const activeBible =
    resolveCharacterBible(activeCharacterModel) ?? activePreset.bible;

  const resolvedVisualState = useMemo(
    () =>
      resolveCharacterVisualState({
        character: {
          ...activeCharacterModel,
          displayName: draft.displayName || "Protagonist",
        },
        bodyTypes: bundle.bodyTypes,
        wardrobeParts: bundle.wardrobeParts,
        poseOverride: previewPose,
        expressionOverride: previewExpression,
        visualDnaOverride: activeVisualDna,
        wardrobeOverride: activeWardrobe,
      }),
    [
      activeCharacterModel,
      draft.displayName,
      activeVisualDna,
      activeWardrobe,
      previewPose,
      previewExpression,
      bundle.bodyTypes,
      bundle.wardrobeParts,
    ],
  );

  const selectProtagonistPreset = (presetId: ProtagonistBasePresetId): void => {
    const switched = applyProtagonistPreset(protagonistSeed, presetId);
    setDraft((prev) => ({
      ...prev,
      protagonistPresetId: presetId,
      visualDna: switched.visualDna,
      modularWardrobe: switched.activeWardrobe,
      defaultPose: switched.defaultPose,
    }));
    setPreviewPose(switched.defaultPose);
    setImpulseNonce((n) => n + 1);
  };

  const applyOutfitPreset = (wardrobe: ModularWardrobeLoadout): void => {
    setDraft((prev) => ({
      ...prev,
      modularWardrobe: { ...wardrobe },
    }));
    setImpulseNonce((n) => n + 1);
  };

  const updateWardrobeSlot = (slot: WardrobeSlot, partId: string): void => {
    setDraft((prev) => {
      const current = prev.modularWardrobe ?? activeWardrobe;
      return {
        ...prev,
        modularWardrobe: {
          ...current,
          [slot]: partId,
        },
      };
    });
    setImpulseNonce((n) => n + 1);
  };

  const updatePartTint = (partId: string, primary: string): void => {
    setDraft((prev) => {
      const current = prev.modularWardrobe ?? activeWardrobe;
      const existing = current.colorOverrides?.[partId] ?? {};
      return {
        ...prev,
        modularWardrobe: {
          ...current,
          colorOverrides: {
            ...(current.colorOverrides ?? {}),
            [partId]: {
              ...existing,
              primary,
            },
          },
        },
      };
    });
  };

  const adjustAttribute = (attrId: CoreAttributeId, delta: number): void => {
    const current = draft.allocatedAttributes[attrId];
    const next = Math.max(
      rules.minAttributeValue,
      Math.min(rules.maxAttributeValue, current + delta),
    );
    setDraft((prev) => ({
      ...prev,
      allocatedAttributes: {
        ...prev.allocatedAttributes,
        [attrId]: next,
      },
    }));
  };

  const toggleTrait = (traitId: string): void => {
    setDraft((prev) => {
      const exists = prev.traitIds.includes(traitId);
      return {
        ...prev,
        traitIds: exists
          ? prev.traitIds.filter((id) => id !== traitId)
          : [...prev.traitIds, traitId],
      };
    });
  };

  const togglePerk = (perkId: string): void => {
    setDraft((prev) => {
      const exists = prev.perkIds.includes(perkId);
      return {
        ...prev,
        perkIds: exists
          ? prev.perkIds.filter((id) => id !== perkId)
          : [...prev.perkIds, perkId],
      };
    });
  };

  const isPartUnlocked = (
    partId: string,
  ): { unlocked: boolean; reason?: string } => {
    const part = bundle.wardrobeParts.find((p) => p.partId === partId);
    if (!part?.unlockRule) return { unlocked: true };
    const ok = evaluateCondition(part.unlockRule, {
      stats: {
        ...validation.resolvedProfile.effectiveAttributes,
        starting_cash_cents: validation.resolvedProfile.startingCashBonusCents,
      },
      traitIds: draft.traitIds,
      perkIds: draft.perkIds,
    });
    if (ok) return { unlocked: true };
    if (part.unlockRule.kind === "min_stat") {
      return {
        unlocked: false,
        reason: `Requires ${formatLabel(part.unlockRule.stat)} ${part.unlockRule.min}+`,
      };
    }
    if (part.unlockRule.kind === "has_trait") {
      return {
        unlocked: false,
        reason: `Requires trait: ${formatLabel(part.unlockRule.traitId.replace("trait_", ""))}`,
      };
    }
    if (part.unlockRule.kind === "has_perk") {
      return {
        unlocked: false,
        reason: `Requires perk: ${formatLabel(part.unlockRule.perkId.replace("perk_", ""))}`,
      };
    }
    return { unlocked: false, reason: "Requires character trait or perk" };
  };

  return (
    <section
      className="cc-shell"
      aria-label="Protagonist character creation"
    >
      <header className="cc-header">
        <div>
          <span className="cc-kicker">Alderbrook · Senior Year Profile</span>
          <h2 className="cc-title">
            {draft.displayName.trim() || "Protagonist"}
          </h2>
        </div>

        <div className="cc-header-right">
          <span className="cc-budget">
            {`Points ${validation.remainingPoints} / ${rules.defaultPointBudget}`}
          </span>
          <button
            type="button"
            className="cc-btn cc-btn--primary"
            disabled={!validation.ok}
            onClick={() =>
              onApplyDraft({
                ...draft,
                protagonistPresetId: activePresetId,
                defaultPose: previewPose,
              })
            }
          >
            <Check size={15} />
            Apply Profile
          </button>
          <button type="button" className="cc-btn" onClick={onClose}>
            <X size={15} />
            Close
          </button>
        </div>
      </header>

      <div className="cc-grid">
        <aside className="cc-stage">
          <div className="cc-stage-canvas-wrap">
            <ModularPaperDollCanvas
              visualState={resolvedVisualState}
              physicsConfig={bundle.physicsConfig}
              scenePhase="afternoon"
              showDebugRig={showBones}
              impulseNonce={impulseNonce}
              width={440}
              height={560}
              className="cc-stage-canvas"
            />
          </div>

          <div className="cc-stage-controls">
            <div className="cc-stage-row">
              <label className="cc-mini-field">
                <span>Pose</span>
                <select
                  value={previewPose}
                  onChange={(e) => {
                    setPreviewPose(e.target.value as CharacterPose);
                    setImpulseNonce((n) => n + 1);
                  }}
                >
                  {CHARACTER_POSES.map((poseId) => (
                    <option key={poseId} value={poseId}>
                      {formatLabel(poseId)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cc-mini-field">
                <span>Expression</span>
                <select
                  value={previewExpression}
                  onChange={(e) => {
                    setPreviewExpression(e.target.value as CharacterExpression);
                    setImpulseNonce((n) => n + 1);
                  }}
                >
                  {CHARACTER_EXPRESSIONS.map((expr) => (
                    <option key={expr} value={expr}>
                      {formatLabel(expr)}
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
                Test Hair &amp; Cloth Physics
              </button>
              <button
                type="button"
                className={
                  showBones
                    ? "cc-btn cc-btn--sm cc-btn--active"
                    : "cc-btn cc-btn--sm"
                }
                onClick={() => setShowBones((v) => !v)}
              >
                {showBones ? "Hide Bones" : "Show Bones"}
              </button>
            </div>

            <div className="cc-stage-meta">
              <span>{activePreset.label}</span>
              <span>{`${activeVisualDna.heightCm} cm`}</span>
              <span>{`${resolvedVisualState.activePhysicsChains.length} physics chains`}</span>
            </div>
          </div>
        </aside>

        <div className="cc-editor">
          <nav className="cc-tabs" role="tablist" aria-label="Character sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "identity"}
              className={
                activeTab === "identity" ? "cc-tab cc-tab--active" : "cc-tab"
              }
              onClick={() => setActiveTab("identity")}
            >
              <User size={15} />
              Preset &amp; Name
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "wardrobe"}
              className={
                activeTab === "wardrobe" ? "cc-tab cc-tab--active" : "cc-tab"
              }
              onClick={() => setActiveTab("wardrobe")}
            >
              <Shirt size={15} />
              Outfits &amp; Wardrobe
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "stats"}
              className={
                activeTab === "stats" ? "cc-tab cc-tab--active" : "cc-tab"
              }
              onClick={() => setActiveTab("stats")}
            >
              <Sliders size={15} />
              Attributes &amp; Traits
            </button>
          </nav>

          <div className="cc-panel-scroll">
            {activeTab === "identity" && (
              <div className="cc-stack">
                <div className="cc-block">
                  <label className="cc-label" htmlFor="cc-display-name">
                    Display Name
                  </label>
                  <input
                    id="cc-display-name"
                    type="text"
                    className="cc-input"
                    value={draft.displayName}
                    maxLength={40}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        displayName: event.target.value,
                      }))
                    }
                  />
                </div>

                <div className="cc-block">
                  <span className="cc-label">Locked Senior Look (Room 206)</span>
                  <div className="cc-preset-grid">
                    {(
                      Object.values(PROTAGONIST_BASE_PRESETS) as readonly (typeof PROTAGONIST_BASE_PRESETS)[ProtagonistBasePresetId][]
                    ).map((preset) => {
                      const active = preset.presetId === activePresetId;
                      return (
                        <button
                          key={preset.presetId}
                          type="button"
                          aria-pressed={active}
                          className={
                            active
                              ? "cc-preset-card cc-preset-card--active"
                              : "cc-preset-card"
                          }
                          onClick={() =>
                            selectProtagonistPreset(preset.presetId)
                          }
                        >
                          <div className="cc-preset-card-head">
                            <strong>{preset.label}</strong>
                            {active && <Check size={14} />}
                          </div>
                          <span className="cc-preset-sub">
                            {preset.subtitle}
                          </span>
                          <span className="cc-preset-meta">
                            {`${preset.visualDna.heightCm} cm · ${preset.bible.imHandle}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="cc-lock-banner">
                  <Lock size={15} />
                  <div>
                    <strong>Identity-Locked Bespoke Art</strong>
                    <p>
                      Core silhouette, skin tone, and features stay locked to
                      keep every 2005 portrait and animation loop consistent.
                      Customize your Name, Outfits, Attributes, and Traits
                      freely.
                    </p>
                  </div>
                </div>

                <div className="cc-bible-summary">
                  <div className="cc-bible-row">
                    <span>Archetype</span>
                    <strong>{activeBible.archetype}</strong>
                  </div>
                  <div className="cc-bible-row">
                    <span>Personality</span>
                    <p>{activeBible.personalityCore}</p>
                  </div>
                  <div className="cc-bible-row">
                    <span>Posture &amp; Vibe</span>
                    <p>{activeBible.postureAndBodyLanguage}</p>
                  </div>
                  <div className="cc-bible-row">
                    <span>2005 Style</span>
                    <p>{activeBible.signatureStyle2005}</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "wardrobe" && (
              <div className="cc-stack">
                {activeCharacterModel.outfitPresets.length > 0 && (
                  <div className="cc-block">
                    <span className="cc-label">Quick Outfit Presets</span>
                    <div className="cc-part-grid">
                      {activeCharacterModel.outfitPresets.map((preset) => (
                        <button
                          key={preset.presetId}
                          type="button"
                          className="cc-part-btn"
                          onClick={() => applyOutfitPreset(preset.wardrobe)}
                        >
                          <span>{preset.label}</span>
                          <small>Apply look</small>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {CREATOR_SLOTS.map(({ slot, label }) => {
                  const compatible = listCompatiblePartsForSlot(
                    bundle.wardrobeParts,
                    slot,
                    activeVisualDna.bodyTypeId,
                  );
                  const equippedId = activeWardrobe[slot];
                  const equippedPart = compatible.find(
                    (p) => p.partId === equippedId,
                  );
                  const overrideHex =
                    (equippedId &&
                      activeWardrobe.colorOverrides?.[equippedId]?.primary) ||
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
                                value={overrideHex}
                                onChange={(e) =>
                                  updatePartTint(
                                    equippedPart.partId,
                                    e.target.value,
                                  )
                                }
                              />
                            </label>
                          )}
                      </div>

                      <div className="cc-part-grid">
                        {compatible.map((part) => {
                          const lock = isPartUnlocked(part.partId);
                          const isEquipped = equippedId === part.partId;
                          return (
                            <button
                              key={part.partId}
                              type="button"
                              disabled={!lock.unlocked}
                              title={lock.reason ?? part.displayName}
                              className={
                                isEquipped
                                  ? "cc-part-btn cc-part-btn--active"
                                  : "cc-part-btn"
                              }
                              onClick={() =>
                                updateWardrobeSlot(slot, part.partId)
                              }
                            >
                              <span>{part.displayName}</span>
                              {!lock.unlocked && lock.reason && (
                                <small>{lock.reason}</small>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === "stats" && (
              <div className="cc-stack">
                <div className="cc-block">
                  <span className="cc-label">Core Attributes</span>
                  <div className="cc-attr-grid">
                    {CORE_ATTRIBUTE_IDS.map((attrId) => {
                      const base = draft.allocatedAttributes[attrId];
                      const effective =
                        validation.resolvedProfile.effectiveAttributes[attrId];
                      const bonus = effective - base;
                      return (
                        <div key={attrId} className="cc-attr-row">
                          <div className="cc-attr-name">
                            <strong>{formatLabel(attrId)}</strong>
                            {bonus !== 0 && (
                              <span className="cc-attr-mod">
                                {bonus > 0 ? `+${bonus} trait` : `${bonus} trait`}
                              </span>
                            )}
                          </div>
                          <div className="cc-attr-controls">
                            <button
                              type="button"
                              className="cc-step-btn"
                              onClick={() => adjustAttribute(attrId, -1)}
                              disabled={base <= rules.minAttributeValue}
                            >
                              -
                            </button>
                            <span className="cc-attr-val">{effective}</span>
                            <button
                              type="button"
                              className="cc-step-btn"
                              onClick={() => adjustAttribute(attrId, 1)}
                              disabled={base >= rules.maxAttributeValue}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="cc-block">
                  <span className="cc-label">Personality Traits</span>
                  <div className="cc-part-grid">
                    {INITIAL_CHARACTER_CATALOG.traits.map((trait) => {
                      const selected = draft.traitIds.includes(trait.traitId);
                      const costLabel =
                        trait.pointCost >= 0
                          ? `+${trait.pointCost} pt`
                          : `${trait.pointCost} pt`;
                      return (
                        <button
                          key={trait.traitId}
                          type="button"
                          className={
                            selected
                              ? "cc-part-btn cc-part-btn--active"
                              : "cc-part-btn"
                          }
                          onClick={() => toggleTrait(trait.traitId)}
                        >
                          <span>{trait.displayName}</span>
                          <small>{costLabel}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="cc-block">
                  <span className="cc-label">Starting Perks</span>
                  <div className="cc-part-grid">
                    {INITIAL_CHARACTER_CATALOG.perks.map((perk) => {
                      const selected = draft.perkIds.includes(perk.perkId);
                      return (
                        <button
                          key={perk.perkId}
                          type="button"
                          className={
                            selected
                              ? "cc-part-btn cc-part-btn--active"
                              : "cc-part-btn"
                          }
                          onClick={() => togglePerk(perk.perkId)}
                        >
                          <span>{perk.displayName}</span>
                          <small>{`+${perk.pointCost} pt`}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {!validation.ok && validation.errors.length > 0 && (
              <p className="cc-error" role="alert">
                {validation.errors[0]}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
