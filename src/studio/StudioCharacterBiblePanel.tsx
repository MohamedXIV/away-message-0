import {
  Check,
  Copy,
  Film,
  Heart,
  Image as ImageIcon,
  Lock,
  Sparkles,
  Unlock,
} from "lucide-react";
import { useMemo, useState } from "react";

import {
  applyProtagonistPreset,
  buildGeminiChromaVideoPrompt,
  buildGeminiTransparentSheetPrompt,
  PROTAGONIST_BASE_PRESETS,
  resolveCharacterBible,
} from "../characters/characterBible";
import {
  CHARACTER_EXPRESSIONS,
  type CharacterExpression,
  type LivingCharacterDefinition,
  type ProtagonistBasePresetId,
} from "../characters/contracts";
import { PROTAGONIST_CHARACTER_ID } from "../characters/initialCharacterCatalog";

export interface StudioCharacterBiblePanelProps {
  readonly character: LivingCharacterDefinition;
  readonly previewExpression?: CharacterExpression;
  readonly onUpdateCharacter: (next: LivingCharacterDefinition) => void;
  readonly onPreviewExpression: (expression: CharacterExpression) => void;
}

const PILLAR_LABELS: Readonly<Record<string, string>> = {
  school: "Alderbrook High & Ridge Library",
  cafe: "Lantern & Steam Café",
  neighborhood: "Cedarway & Alder Ave. Neighborhood",
  online: "Orion BBS & Away Messenger",
};

export function StudioCharacterBiblePanel({
  character,
  previewExpression,
  onUpdateCharacter,
  onPreviewExpression,
}: StudioCharacterBiblePanelProps) {
  const bible = useMemo(() => resolveCharacterBible(character), [character]);
  const [promptExpr, setPromptExpr] = useState<CharacterExpression>(
    previewExpression ?? character.defaultExpression,
  );
  const [outfitLabel, setOutfitLabel] = useState<string>("Signature Default");
  const [sheetMode, setSheetMode] = useState<"single_portrait" | "expression_grid">(
    "single_portrait",
  );
  const [copiedKind, setCopiedKind] = useState<"png" | "video" | null>(null);

  const isProtagonist = character.characterId === PROTAGONIST_CHARACTER_ID;
  const activePresetId: ProtagonistBasePresetId =
    character.protagonistPresetId ?? "protagonist_masc";

  const pngPrompt = useMemo(
    () =>
      buildGeminiTransparentSheetPrompt(character, {
        expression: promptExpr,
        outfitLabel,
        sheetMode,
      }),
    [character, outfitLabel, promptExpr, sheetMode],
  );

  const videoPrompt = useMemo(
    () =>
      buildGeminiChromaVideoPrompt(character, {
        expression: promptExpr,
        outfitLabel,
      }),
    [character, outfitLabel, promptExpr],
  );

  const handleCopy = async (kind: "png" | "video", text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard permissions inside iframes
      const el = document.createElement("textarea");
      el.value = text;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedKind(kind);
    window.setTimeout(() => {
      setCopiedKind((curr) => (curr === kind ? null : curr));
    }, 2200);
  };

  return (
    <div className="studio-form-stack">
      {/* Identity Lock Status Banner */}
      <div
        className={
          character.identityLocked
            ? "studio-lock-banner studio-lock-banner--locked"
            : "studio-lock-banner"
        }
      >
        <div className="studio-lock-banner__title">
          {character.identityLocked ? (
            <Lock size={15} aria-hidden="true" />
          ) : (
            <Unlock size={15} aria-hidden="true" />
          )}
          <strong>
            {character.identityLocked
              ? "Identity Locked · Personality-First Canonical Cast"
              : "Custom Character · Unlocked Identity"}
          </strong>
        </div>
        <p className="studio-inline-meta">
          {character.identityLocked
            ? "Core build, height, heritage, and skin/eye/hair DNA are locked to preserve narrative cohesion. Display name, outfits, expressions, chroma-key loops, physics bounds, and routines remain editable."
            : "This custom character is unlocked — all physical DNA sliders and wardrobe slots can be reshaped freely."}
        </p>
      </div>

      {/* Dual Locked Base Presets for Room 206 Protagonist */}
      {isProtagonist && (
        <div className="studio-block">
          <div className="studio-section-head">
            <h3>Locked Base Preset (Room 206)</h3>
            <span className="studio-inline-meta">
              Choose Male or Female base · Keeps your name, stats &amp; outfits
            </span>
          </div>
          <div className="studio-grid-2">
            {(
              Object.values(PROTAGONIST_BASE_PRESETS) as readonly (typeof PROTAGONIST_BASE_PRESETS)[ProtagonistBasePresetId][]
            ).map((preset) => {
              const selected = activePresetId === preset.presetId;
              return (
                <button
                  key={preset.presetId}
                  type="button"
                  className={
                    selected
                      ? "studio-preset-card studio-preset-card--active"
                      : "studio-preset-card"
                  }
                  onClick={() => {
                    const next = applyProtagonistPreset(character, preset.presetId);
                    onUpdateCharacter(next);
                    onPreviewExpression(preset.defaultExpression);
                  }}
                >
                  <div className="studio-preset-card__head">
                    <strong>{preset.label}</strong>
                    <span className="studio-mono">
                      {`${preset.visualDna.heightCm} cm`}
                    </span>
                  </div>
                  <span className="studio-inline-meta">{preset.subtitle}</span>
                  <span className="studio-preset-card__detail">
                    {preset.bible.signatureStyle2005}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Structured Personality-First Character Bible */}
      {bible ? (
        <div className="studio-block">
          <div className="studio-section-head">
            <div>
              <h3>{`${character.displayName} — ${bible.archetype}`}</h3>
              <span className="studio-inline-meta">
                {`${bible.heritage} · ${PILLAR_LABELS[bible.townPillar] ?? bible.townPillar} · @${bible.imHandle}`}
              </span>
            </div>
            {bible.romanceable && (
              <span className="studio-romance-note">
                <Heart size={13} aria-hidden="true" />
                <span>Romanceable</span>
              </span>
            )}
          </div>

          <div className="studio-bible-grid">
            <div className="studio-bible-item">
              <span className="studio-bible-label">Personality Core</span>
              <p>{bible.personalityCore}</p>
            </div>
            <div className="studio-bible-item">
              <span className="studio-bible-label">Posture &amp; Body Language</span>
              <p>{bible.postureAndBodyLanguage}</p>
            </div>
            <div className="studio-bible-item">
              <span className="studio-bible-label">Signature 2005 Style</span>
              <p>{bible.signatureStyle2005}</p>
            </div>
            <div className="studio-bible-item">
              <span className="studio-bible-label">
                {bible.romanceable ? "Romance Arc Vibe" : "Narrative Role"}
              </span>
              <p>{bible.romanceVibe}</p>
            </div>
            <div className="studio-bible-item">
              <span className="studio-bible-label">Speech Cadence</span>
              <p>{bible.speechCadence}</p>
            </div>
            <div className="studio-bible-item">
              <span className="studio-bible-label">Recommended Video Chroma Key</span>
              <div className="studio-chroma-rec">
                <span
                  className="studio-chroma-swatch"
                  style={{ backgroundColor: bible.recommendedChromaKeyHex }}
                  aria-hidden="true"
                />
                <strong className="studio-mono">
                  {bible.recommendedChromaKeyHex}
                </strong>
                <span className="studio-inline-meta">{bible.chromaKeyReason}</span>
              </div>
            </div>
          </div>

          <div className="studio-bible-exprs">
            <span className="studio-bible-label">Signature Expressions (click to preview)</span>
            <div className="studio-btn-wrap">
              {bible.keyExpressions.map((expr) => (
                <button
                  key={expr}
                  type="button"
                  className={
                    promptExpr === expr
                      ? "studio-btn studio-btn--active"
                      : "studio-btn"
                  }
                  onClick={() => {
                    setPromptExpr(expr);
                    onPreviewExpression(expr);
                  }}
                >
                  {expr}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="studio-block">
          <p className="studio-empty">
            Custom character without a locked starter bible. Prompt export below uses display name, bio, and active visual traits.
          </p>
        </div>
      )}

      {/* Gemini Web Prompt Exporter (True-Alpha PNG & 4s Chroma-Key Video) */}
      <div className="studio-block">
        <div className="studio-section-head">
          <div>
            <h3>Gemini Web Asset Prompt Exporter</h3>
            <span className="studio-inline-meta">
              Anchored to locked identity · Paste into Gemini Web, then upload result in Spritesheet or Video &amp; Chroma-Key
            </span>
          </div>
          <Sparkles size={15} className="studio-accent-icon" aria-hidden="true" />
        </div>

        <div className="studio-grid-3">
          <label className="studio-field">
            <span>Target Expression</span>
            <select
              value={promptExpr}
              onChange={(e) => {
                const nextExpr = e.target.value as CharacterExpression;
                setPromptExpr(nextExpr);
                onPreviewExpression(nextExpr);
              }}
            >
              {CHARACTER_EXPRESSIONS.map((expr) => (
                <option key={expr} value={expr}>
                  {expr}
                </option>
              ))}
            </select>
          </label>
          <label className="studio-field">
            <span>Outfit Context</span>
            <select
              value={outfitLabel}
              onChange={(e) => setOutfitLabel(e.target.value)}
            >
              <option value="Signature Default">Signature Default</option>
              {character.outfitPresets.map((preset) => (
                <option key={preset.presetId} value={preset.label}>
                  {preset.label}
                </option>
              ))}
            </select>
          </label>
          <label className="studio-field">
            <span>PNG Output Format</span>
            <select
              value={sheetMode}
              onChange={(e) =>
                setSheetMode(
                  e.target.value as "single_portrait" | "expression_grid",
                )
              }
            >
              <option value="single_portrait">Single Waist-Up Portrait</option>
              <option value="expression_grid">2x3 Expression Sheet (6 Poses)</option>
            </select>
          </label>
        </div>

        <div className="studio-prompt-card">
          <div className="studio-section-head">
            <span className="studio-prompt-card__title">
              <ImageIcon size={14} aria-hidden="true" />
              <strong>True-Alpha Transparent PNG Prompt</strong>
            </span>
            <button
              type="button"
              className="studio-btn studio-btn--primary"
              onClick={() => void handleCopy("png", pngPrompt)}
            >
              {copiedKind === "png" ? (
                <>
                  <Check size={13} aria-hidden="true" />
                  <span>Copied PNG Prompt</span>
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  <span>Copy PNG Prompt</span>
                </>
              )}
            </button>
          </div>
          <textarea
            className="studio-prompt-box"
            rows={5}
            readOnly
            aria-label="Gemini Web transparent PNG prompt"
            value={pngPrompt}
          />
        </div>

        <div className="studio-prompt-card">
          <div className="studio-section-head">
            <span className="studio-prompt-card__title">
              <Film size={14} aria-hidden="true" />
              <strong>
                {`4s Chroma-Key Video Loop Prompt (${bible?.recommendedChromaKeyHex ?? "#00FF00"})`}
              </strong>
            </span>
            <button
              type="button"
              className="studio-btn studio-btn--accent"
              onClick={() => void handleCopy("video", videoPrompt)}
            >
              {copiedKind === "video" ? (
                <>
                  <Check size={13} aria-hidden="true" />
                  <span>Copied Video Prompt</span>
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  <span>Copy Video Prompt</span>
                </>
              )}
            </button>
          </div>
          <textarea
            className="studio-prompt-box"
            rows={5}
            readOnly
            aria-label="Gemini Web 4-second chroma-key video prompt"
            value={videoPrompt}
          />
        </div>
      </div>
    </div>
  );
}
