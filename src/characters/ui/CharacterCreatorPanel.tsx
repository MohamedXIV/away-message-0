import { useMemo, useState } from "react";

import { validateCharacterDraft } from "../characterCreation";
import {
  CORE_ATTRIBUTE_IDS,
  type CharacterDraft,
  type CoreAttributeId,
} from "../contracts";
import { INITIAL_CHARACTER_CATALOG } from "../initialCharacterCatalog";

export interface CharacterCreatorPanelProps {
  readonly initialDraft: CharacterDraft;
  readonly onApplyDraft: (draft: CharacterDraft) => void;
  readonly onClose: () => void;
}

export function CharacterCreatorPanel({
  initialDraft,
  onApplyDraft,
  onClose,
}: CharacterCreatorPanelProps) {
  const [draft, setDraft] = useState<CharacterDraft>(initialDraft);

  const validation = useMemo(() => validateCharacterDraft(draft), [draft]);
  const rules = INITIAL_CHARACTER_CATALOG.rules;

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

  return (
    <section
      className="character-panel"
      aria-label="Protagonist character creation"
    >
      <div className="desktop-overlay__topbar">
        <span>{`Character Profile — Points Remaining: ${validation.remainingPoints} / ${rules.defaultPointBudget}`}</span>
        <div className="nav-bar__group">
          <button
            type="button"
            className="clock-button clock-button--active"
            disabled={!validation.ok}
            onClick={() => onApplyDraft(draft)}
          >
            Apply Profile
          </button>
          <button type="button" className="clock-button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="character-panel__body">
        <div className="character-panel__section">
          <span className="nav-bar__label">Display Name</span>
          <input
            type="text"
            className="desktop-input"
            value={draft.displayName}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, displayName: event.target.value }))
            }
          />
        </div>

        <div className="character-panel__section">
          <span className="nav-bar__label">Core Attributes</span>
          <div className="nav-bar__group">
            {CORE_ATTRIBUTE_IDS.map((attrId) => (
              <span key={attrId} className="inventory-chip">
                <span>{`${attrId}: ${draft.allocatedAttributes[attrId]}`}</span>
                <button
                  type="button"
                  className="inventory-action"
                  onClick={() => adjustAttribute(attrId, -1)}
                >
                  -
                </button>
                <button
                  type="button"
                  className="inventory-action"
                  onClick={() => adjustAttribute(attrId, 1)}
                >
                  +
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="character-panel__section">
          <span className="nav-bar__label">Traits</span>
          <div className="nav-bar__group">
            {INITIAL_CHARACTER_CATALOG.traits.map((trait) => {
              const selected = draft.traitIds.includes(trait.traitId);
              const costLabel =
                trait.pointCost >= 0
                  ? `+${trait.pointCost}pt`
                  : `${trait.pointCost}pt`;
              return (
                <button
                  key={trait.traitId}
                  type="button"
                  className={
                    selected
                      ? "clock-button clock-button--active"
                      : "clock-button"
                  }
                  onClick={() => toggleTrait(trait.traitId)}
                >
                  {`${trait.displayName} (${costLabel})`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="character-panel__section">
          <span className="nav-bar__label">Starting Perks</span>
          <div className="nav-bar__group">
            {INITIAL_CHARACTER_CATALOG.perks.map((perk) => {
              const selected = draft.perkIds.includes(perk.perkId);
              return (
                <button
                  key={perk.perkId}
                  type="button"
                  className={
                    selected
                      ? "clock-button clock-button--active"
                      : "clock-button"
                  }
                  onClick={() => togglePerk(perk.perkId)}
                >
                  {`${perk.displayName} (+${perk.pointCost}pt)`}
                </button>
              );
            })}
          </div>
        </div>

        {!validation.ok && validation.errors.length > 0 && (
          <p className="character-panel__error">{validation.errors[0]}</p>
        )}
      </div>
    </section>
  );
}
