import {
  Activity,
  Box,
  Check,
  Code2,
  Copy,
  Globe,
  Lock,
  Plus,
  Shirt,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

import { resolveCharacterVisualState } from "../characters/bodyTypesAndWardrobe";
import {
  enforceIdentityLock,
  resolveCharacterBible,
} from "../characters/characterBible";
import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_POSES,
  type CharacterExpression,
  type CharacterPose,
  type LivingCharacterDefinition,
  type WardrobePartDefinition,
} from "../characters/contracts";
import { PROTAGONIST_CHARACTER_ID } from "../characters/initialCharacterCatalog";
import { resolveEffectiveRenderMode } from "../characters/semiStylizedRigMath";
import { ModularPaperDollCanvas } from "../presentation/characters/ModularPaperDollCanvas";
import type { TimeOfDayPhase } from "../presentation/vn/VnSceneArt";
import {
  StudioBodyTypesEditor,
  StudioJsonAndValidationEditor,
  StudioPhysicsLabEditor,
  StudioWardrobePartEditor,
  StudioWorldAndDialogueEditor,
} from "./StudioCatalogEditors";
import { StudioCharactersEditor } from "./StudioCharactersEditor";
import {
  clearStudioBundleStorage,
  createBlankLivingCharacter,
  createBlankWardrobePart,
  createDefaultStudioBundle,
  duplicateLivingCharacter,
  sanitizeStableId,
  validateStudioBundle,
  type GameStudioBundle,
} from "./studioStore";
import "./gameStudio.css";

type StudioWorkspace =
  | "characters"
  | "body_types"
  | "wardrobe"
  | "physics"
  | "world"
  | "json";

export interface GameStudioOverlayProps {
  readonly bundle: GameStudioBundle;
  readonly onApplyBundle: (bundle: GameStudioBundle) => void;
  readonly onClose: () => void;
}

export function GameStudioOverlay({
  bundle: initialBundle,
  onApplyBundle,
  onClose,
}: GameStudioOverlayProps) {
  const [draft, setDraft] = useState<GameStudioBundle>(initialBundle);
  const [workspace, setWorkspace] = useState<StudioWorkspace>("characters");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCharId, setSelectedCharId] = useState<string>(
    initialBundle.characters[1]?.characterId ??
      initialBundle.characters[0]?.characterId ??
      PROTAGONIST_CHARACTER_ID,
  );
  const [selectedBodyTypeId, setSelectedBodyTypeId] = useState<string>(
    initialBundle.bodyTypes[0]?.bodyTypeId ?? "body_fem_avg",
  );
  const [selectedPartId, setSelectedPartId] = useState<string>(
    initialBundle.wardrobeParts[0]?.partId ?? "hair_back_wavy_long",
  );

  // Live preview stage controls
  const [previewPose, setPreviewPose] = useState<CharacterPose>("relaxed");
  const [previewExpression, setPreviewExpression] =
    useState<CharacterExpression>("smile");
  const [previewPhase, setPreviewPhase] = useState<TimeOfDayPhase>("afternoon");
  const [previewSpeaking, setPreviewSpeaking] = useState(false);
  const [showDebugRig, setShowDebugRig] = useState(false);
  const [impulseNonce, setImpulseNonce] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const validation = useMemo(() => validateStudioBundle(draft), [draft]);

  const activeCharacter = useMemo(
    () =>
      draft.characters.find((c) => c.characterId === selectedCharId) ??
      draft.characters[0],
    [draft.characters, selectedCharId],
  );

  const activeBodyType = useMemo(
    () =>
      draft.bodyTypes.find((b) => b.bodyTypeId === selectedBodyTypeId) ??
      draft.bodyTypes[0],
    [draft.bodyTypes, selectedBodyTypeId],
  );

  const activePart = useMemo(
    () =>
      draft.wardrobeParts.find((p) => p.partId === selectedPartId) ??
      draft.wardrobeParts[0],
    [draft.wardrobeParts, selectedPartId],
  );

  const previewVisualState = useMemo(() => {
    const baseChar = activeCharacter ?? draft.characters[0];
    const overrideBodyType =
      workspace === "body_types" && activeBodyType
        ? {
            ...baseChar.visualDna,
            bodyTypeId: activeBodyType.bodyTypeId,
            heightCm: activeBodyType.defaultHeightCm,
          }
        : undefined;

    return resolveCharacterVisualState({
      character: baseChar,
      bodyTypes: draft.bodyTypes,
      wardrobeParts: draft.wardrobeParts,
      poseOverride: previewPose,
      expressionOverride: previewExpression,
      visualDnaOverride: overrideBodyType,
    });
  }, [
    activeCharacter,
    activeBodyType,
    draft.bodyTypes,
    draft.characters,
    draft.wardrobeParts,
    previewExpression,
    previewPose,
    workspace,
  ]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const handleUpdateCharacter = (next: LivingCharacterDefinition) => {
    setDraft((prev) => ({
      ...prev,
      updatedAtIso: new Date().toISOString(),
      characters: prev.characters.map((c) =>
        c.characterId === next.characterId ? enforceIdentityLock(c, next) : c,
      ),
    }));
  };

  const handleCreateCharacter = () => {
    const idx = draft.characters.length + 1;
    const newId = sanitizeStableId(`custom_${idx}`, "npc");
    const created = createBlankLivingCharacter(
      newId,
      `New Character ${idx}`,
      selectedBodyTypeId,
    );
    setDraft((prev) => ({
      ...prev,
      updatedAtIso: new Date().toISOString(),
      characters: [...prev.characters, created],
    }));
    setSelectedCharId(newId);
    setWorkspace("characters");
    notify(`Created ${created.displayName}.`);
  };

  const handleDuplicateCharacter = () => {
    if (!activeCharacter) return;
    const suffix = (draft.characters.length + 1).toString();
    const newId = sanitizeStableId(`${activeCharacter.shortName}_${suffix}`, "npc");
    const clone = duplicateLivingCharacter(
      activeCharacter,
      newId,
      `${activeCharacter.displayName} Copy`,
    );
    setDraft((prev) => ({
      ...prev,
      updatedAtIso: new Date().toISOString(),
      characters: [...prev.characters, clone],
    }));
    setSelectedCharId(newId);
    notify(`Duplicated ${activeCharacter.displayName}.`);
  };

  const handleDeleteCharacter = (characterId: string) => {
    if (characterId === PROTAGONIST_CHARACTER_ID) {
      notify("Protagonist cannot be deleted.");
      return;
    }
    setDraft((prev) => ({
      ...prev,
      updatedAtIso: new Date().toISOString(),
      characters: prev.characters.filter((c) => c.characterId !== characterId),
    }));
    setSelectedCharId(PROTAGONIST_CHARACTER_ID);
    notify("Removed character from roster.");
  };

  const handleCreatePart = () => {
    const idx = draft.wardrobeParts.length + 1;
    const newId = sanitizeStableId(`custom_${idx}`, "part");
    const created = createBlankWardrobePart(
      newId,
      activePart?.slot ?? "outerwear",
      `Custom Part ${idx}`,
    );
    setDraft((prev) => ({
      ...prev,
      updatedAtIso: new Date().toISOString(),
      wardrobeParts: [...prev.wardrobeParts, created],
    }));
    setSelectedPartId(newId);
    notify(`Created ${created.displayName}.`);
  };

  const handleEquipPartOnPreview = (part: WardrobePartDefinition) => {
    if (!activeCharacter) return;
    handleUpdateCharacter({
      ...activeCharacter,
      activeWardrobe: {
        ...activeCharacter.activeWardrobe,
        [part.slot]: part.partId,
      },
    });
    setImpulseNonce((n) => n + 1);
    notify(`Equipped ${part.displayName} on ${activeCharacter.shortName}.`);
  };

  const handleApplyToGame = () => {
    if (!validation.ok) {
      setWorkspace("json");
      notify(`Fix ${validation.errorCount} validation error(s) before applying.`);
      return;
    }
    onApplyBundle(draft);
    notify("Applied all changes to the live game and saved locally.");
  };

  const lowerQuery = searchQuery.trim().toLowerCase();
  const filteredCharacters = draft.characters.filter(
    (c) =>
      !lowerQuery ||
      c.displayName.toLowerCase().includes(lowerQuery) ||
      c.characterId.toLowerCase().includes(lowerQuery),
  );
  const filteredParts = draft.wardrobeParts.filter(
    (p) =>
      !lowerQuery ||
      p.displayName.toLowerCase().includes(lowerQuery) ||
      p.slot.toLowerCase().includes(lowerQuery),
  );

  return (
    <div
      className="game-studio"
      role="dialog"
      aria-modal="true"
      aria-label="Away Message Game Studio"
    >
      {/* Top Bar Contract: Brand — Context/Status — Primary Action */}
      <header className="studio-topbar">
        <div className="studio-topbar__brand">
          <span className="studio-wordmark">Away Message Studio</span>
        </div>

        <nav className="studio-topbar__nav" aria-label="Studio sections">
          {(
            [
              ["characters", "Characters", Users],
              ["body_types", "Body Types", Box],
              ["wardrobe", "Wardrobe & Hair", Shirt],
              ["physics", "Physics Lab", Activity],
              ["world", "World & Dialogue", Globe],
              ["json", "JSON & Checks", Code2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={
                workspace === id
                  ? "studio-nav-link studio-nav-link--active"
                  : "studio-nav-link"
              }
              onClick={() => setWorkspace(id)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="studio-topbar__actions">
          <button
            type="button"
            className="studio-btn studio-btn--primary"
            onClick={handleApplyToGame}
          >
            <Check size={14} aria-hidden="true" />
            <span>Apply to Live Game</span>
          </button>
          <button
            type="button"
            className="studio-btn"
            onClick={onClose}
            aria-label="Return to Game"
          >
            <X size={14} aria-hidden="true" />
            <span>Return</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Studio Workbench */}
      <div className="studio-body">
        {/* Left Entity Roster Rail */}
        <aside className="studio-rail" aria-label="Entity roster">
          {workspace === "characters" && (
            <>
              <div className="studio-rail__head">
                <span className="studio-rail__title">
                  {`Cast (${draft.characters.length})`}
                </span>
                <div className="studio-rail__tools">
                  <button
                    type="button"
                    className="studio-icon-btn"
                    title="New character"
                    aria-label="Add new character"
                    onClick={handleCreateCharacter}
                  >
                    <Plus size={14} />
                  </button>
                  <button
                    type="button"
                    className="studio-icon-btn"
                    title="Duplicate character"
                    aria-label="Duplicate selected character"
                    onClick={handleDuplicateCharacter}
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
              <input
                type="search"
                className="studio-search"
                placeholder="Filter characters..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="studio-list">
                {filteredCharacters.map((c) => {
                  const selected = c.characterId === activeCharacter?.characterId;
                  return (
                    <div
                      key={c.characterId}
                      className={
                        selected
                          ? "studio-list-item studio-list-item--active"
                          : "studio-list-item"
                      }
                    >
                      <button
                        type="button"
                        className="studio-list-item__btn"
                        onClick={() => {
                          setSelectedCharId(c.characterId);
                          setPreviewPose(c.defaultPose);
                          setPreviewExpression(c.defaultExpression);
                        }}
                      >
                        <strong className="studio-cast-name">
                          <span>{c.displayName}</span>
                          {c.identityLocked && (
                            <Lock
                              size={11}
                              className="studio-cast-lock"
                              aria-label="Identity locked"
                            />
                          )}
                        </strong>
                        <span>
                          {(() => {
                            const b = resolveCharacterBible(c);
                            return b
                              ? `${c.role === "protagonist" ? "player" : b.townPillar} · ${c.visualDna.heightCm} cm`
                              : `${c.role} · ${c.visualDna.heightCm} cm`;
                          })()}
                        </span>
                      </button>
                      {c.characterId !== PROTAGONIST_CHARACTER_ID && !c.identityLocked && (
                        <button
                          type="button"
                          className="studio-icon-btn studio-icon-btn--muted"
                          aria-label={`Delete ${c.displayName}`}
                          onClick={() => handleDeleteCharacter(c.characterId)}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {workspace === "body_types" && (
            <>
              <div className="studio-rail__head">
                <span className="studio-rail__title">
                  {`Shared Rigs (${draft.bodyTypes.length})`}
                </span>
              </div>
              <div className="studio-list">
                {draft.bodyTypes.map((bt) => (
                  <div
                    key={bt.bodyTypeId}
                    className={
                      bt.bodyTypeId === activeBodyType?.bodyTypeId
                        ? "studio-list-item studio-list-item--active"
                        : "studio-list-item"
                    }
                  >
                    <button
                      type="button"
                      className="studio-list-item__btn"
                      onClick={() => setSelectedBodyTypeId(bt.bodyTypeId)}
                    >
                      <strong>{bt.displayName}</strong>
                      <span>{`${bt.archetype} · ${bt.defaultHeightCm} cm`}</span>
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {workspace === "wardrobe" && (
            <>
              <div className="studio-rail__head">
                <span className="studio-rail__title">
                  {`Parts (${draft.wardrobeParts.length})`}
                </span>
                <button
                  type="button"
                  className="studio-icon-btn"
                  title="New wardrobe part"
                  aria-label="Add wardrobe part"
                  onClick={handleCreatePart}
                >
                  <Plus size={14} />
                </button>
              </div>
              <input
                type="search"
                className="studio-search"
                placeholder="Filter hair, tops, jackets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="studio-list">
                {filteredParts.map((part) => (
                  <div
                    key={part.partId}
                    className={
                      part.partId === activePart?.partId
                        ? "studio-list-item studio-list-item--active"
                        : "studio-list-item"
                    }
                  >
                    <button
                      type="button"
                      className="studio-list-item__btn"
                      onClick={() => setSelectedPartId(part.partId)}
                    >
                      <strong>{part.displayName}</strong>
                      <span>
                        {`${part.slot.replace("_", " ")} · ${part.physicsChains.length} chains`}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {(workspace === "physics" ||
            workspace === "world" ||
            workspace === "json") && (
            <div className="studio-rail__summary">
              <span className="studio-rail__title">Bundle Summary</span>
              <p className="studio-inline-meta">
                {`${draft.characters.length} Characters · ${draft.bodyTypes.length} Body Types · ${draft.wardrobeParts.length} Modular Parts`}
              </p>
              <p className="studio-inline-meta">
                {validation.ok
                  ? "Schema valid · Ready to apply"
                  : `${validation.errorCount} error(s) · ${validation.warningCount} warning(s)`}
              </p>
              <div className="studio-divider" />
              <span className="studio-rail__title">Preview Cast Member</span>
              <div className="studio-list">
                {draft.characters.map((c) => (
                  <div
                    key={c.characterId}
                    className={
                      c.characterId === activeCharacter?.characterId
                        ? "studio-list-item studio-list-item--active"
                        : "studio-list-item"
                    }
                  >
                    <button
                      type="button"
                      className="studio-list-item__btn"
                      onClick={() => setSelectedCharId(c.characterId)}
                    >
                      <strong>{c.displayName}</strong>
                      <span>{`${c.visualDna.heightCm} cm`}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Center Inspector */}
        <main className="studio-inspector">
          {workspace === "characters" && activeCharacter && (
            <StudioCharactersEditor
              bundle={draft}
              character={activeCharacter}
              previewExpression={previewExpression}
              onUpdateCharacter={handleUpdateCharacter}
              onPreviewPose={setPreviewPose}
              onPreviewExpression={setPreviewExpression}
            />
          )}

          {workspace === "body_types" && activeBodyType && (
            <StudioBodyTypesEditor
              bodyType={activeBodyType}
              onUpdateBodyType={(nextBt) =>
                setDraft((prev) => ({
                  ...prev,
                  updatedAtIso: new Date().toISOString(),
                  bodyTypes: prev.bodyTypes.map((b) =>
                    b.bodyTypeId === nextBt.bodyTypeId ? nextBt : b,
                  ),
                }))
              }
            />
          )}

          {workspace === "wardrobe" && activePart && (
            <StudioWardrobePartEditor
              bundle={draft}
              part={activePart}
              onUpdatePart={(nextPart) =>
                setDraft((prev) => ({
                  ...prev,
                  updatedAtIso: new Date().toISOString(),
                  wardrobeParts: prev.wardrobeParts.map((p) =>
                    p.partId === nextPart.partId ? nextPart : p,
                  ),
                }))
              }
              onEquipOnPreview={handleEquipPartOnPreview}
            />
          )}

          {workspace === "physics" && activeCharacter && (
            <StudioPhysicsLabEditor
              bundle={draft}
              activeCharacter={activeCharacter}
              showDebugRig={showDebugRig}
              onToggleDebugRig={() => setShowDebugRig((v) => !v)}
              onTriggerImpulse={() => setImpulseNonce((n) => n + 1)}
              onUpdateBundle={(next) => setDraft(next)}
            />
          )}

          {workspace === "world" && (
            <StudioWorldAndDialogueEditor
              bundle={draft}
              onUpdateBundle={(next) => setDraft(next)}
            />
          )}

          {workspace === "json" && (
            <StudioJsonAndValidationEditor
              bundle={draft}
              validation={validation}
              activeCharacter={activeCharacter}
              previewVisualState={previewVisualState}
              onImportBundle={(imported) => {
                setDraft(imported);
                notify("Imported JSON bundle into Studio draft.");
              }}
              onResetDefaults={() => {
                clearStudioBundleStorage();
                const fresh = createDefaultStudioBundle();
                setDraft(fresh);
                onApplyBundle(fresh);
                notify("Reset Game Studio bundle back to defaults.");
              }}
            />
          )}
        </main>

        {/* Right Sticky Interactive Puppet Preview Stage */}
        <section className="studio-stage" aria-label="Live interactive character stage">
          <div className="studio-stage__header">
            <div>
              <h2>{previewVisualState.displayName}</h2>
              <p className="studio-inline-meta">
                {resolveEffectiveRenderMode(previewVisualState.visualDna.renderMode) ===
                "bespoke_spritesheet"
                  ? `Bespoke Spritesheet · ±${previewVisualState.physicsBounds.maxChainAngleDeg.toFixed(0)}° / ${previewVisualState.physicsBounds.maxChainDisplacementPx.toFixed(0)}px bounds · ${previewVisualState.visualDna.heightCm} cm`
                  : `${previewVisualState.bodyType.displayName} · ${previewVisualState.visualDna.heightCm} cm · ${previewVisualState.activePhysicsChains.length} physics chains`}
              </p>
            </div>
            <div className="studio-inline-form">
              <button
                type="button"
                className={
                  showDebugRig ? "studio-btn studio-btn--active" : "studio-btn"
                }
                onClick={() => setShowDebugRig((v) => !v)}
              >
                Rig &amp; Bounds
              </button>
              <button
                type="button"
                className="studio-btn"
                onClick={() => setImpulseNonce((n) => n + 1)}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>Poke</span>
              </button>
            </div>
          </div>

          <div
            className={`studio-stage__viewport studio-stage__viewport--${previewPhase}`}
          >
            <ModularPaperDollCanvas
              visualState={previewVisualState}
              physicsConfig={draft.physicsConfig}
              speaking={previewSpeaking}
              scenePhase={previewPhase}
              showDebugRig={showDebugRig}
              impulseNonce={impulseNonce}
              width={480}
              height={620}
              className="studio-stage__canvas"
            />
          </div>

          <div className="studio-stage__controls">
            <div className="studio-control-row">
              <span>Pose</span>
              <div className="studio-mini-strip">
                {CHARACTER_POSES.map((pose) => (
                  <button
                    key={pose}
                    type="button"
                    className={
                      previewPose === pose
                        ? "studio-mini-btn studio-mini-btn--active"
                        : "studio-mini-btn"
                    }
                    onClick={() => setPreviewPose(pose)}
                  >
                    {pose.replace(/_/g, " ")}
                  </button>
                ))}
              </div>
            </div>

            <div className="studio-control-row">
              <span>Expression</span>
              <div className="studio-mini-strip">
                {CHARACTER_EXPRESSIONS.map((expr) => (
                  <button
                    key={expr}
                    type="button"
                    className={
                      previewExpression === expr
                        ? "studio-mini-btn studio-mini-btn--active"
                        : "studio-mini-btn"
                    }
                    onClick={() => setPreviewExpression(expr)}
                  >
                    {expr}
                  </button>
                ))}
              </div>
            </div>

            <div className="studio-control-row">
              <span>Lighting &amp; Talk</span>
              <div className="studio-mini-strip">
                {(["morning", "afternoon", "sunset", "night"] as const).map(
                  (phase) => (
                    <button
                      key={phase}
                      type="button"
                      className={
                        previewPhase === phase
                          ? "studio-mini-btn studio-mini-btn--active"
                          : "studio-mini-btn"
                      }
                      onClick={() => setPreviewPhase(phase)}
                    >
                      {phase}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  className={
                    previewSpeaking
                      ? "studio-mini-btn studio-mini-btn--active"
                      : "studio-mini-btn"
                  }
                  onClick={() => setPreviewSpeaking((v) => !v)}
                >
                  {previewSpeaking ? "Speaking: On" : "Test Talk"}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {toast && (
        <div className="studio-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
