import {
  Briefcase,
  Coffee,
  Eye,
  Leaf,
  LogOut,
  MessageSquare,
  Sparkles,
  Umbrella,
} from "lucide-react";

import type {
  CharacterExpression,
  CharacterPose,
} from "../../characters/contracts";
import type { DialogueTopicId } from "../../narrative/dialogueSeam";
import type { GameStudioBundle } from "../../studio/studioStore";
import { LayeredCharacterPuppet } from "../characters/LayeredCharacterPuppet";
import type { TimeOfDayPhase } from "../vn/VnSceneArt";

export interface StarlightCafeOverlayProps {
  readonly lenaPresent: boolean;
  readonly lenaDisplayName?: string;
  readonly lenaExpression: CharacterExpression;
  readonly lenaPose?: CharacterPose;
  readonly spokenLine: string;
  readonly activeTopicId: DialogueTopicId | null;
  readonly isTalking: boolean;
  readonly canWorkShift: boolean;
  readonly scenePhase: TimeOfDayPhase;
  readonly enableSpringBones: boolean;
  readonly reducedMotion: boolean;
  readonly studioBundle?: GameStudioBundle;
  readonly onSelectTopic: (topicId: DialogueTopicId) => void;
  readonly onOrderSomething: () => void;
  readonly onWorkShift: () => void;
  readonly onLookAround: () => void;
  readonly onLeaveCafe: () => void;
  readonly leaveRouteSummary?: string;
}

const NORA_CHOICES: readonly {
  readonly topicId: DialogueTopicId;
  readonly label: string;
  readonly icon: typeof MessageSquare;
}[] = [
  {
    topicId: "cafe_tonight",
    label: "Working on a new sketchbook page?",
    icon: MessageSquare,
  },
  {
    topicId: "cafe_different",
    label: "You always claim the tall window booth.",
    icon: Leaf,
  },
  {
    topicId: "cafe_rain",
    label: "That tea smells like cardamom and cedar smoke.",
    icon: Umbrella,
  },
  {
    topicId: "town_talk",
    label: "How did you end up in Alderbrook?",
    icon: Sparkles,
  },
];

/**
 * Intimate Lantern & Steam Café window table overlay.
 * Layers Nora's 2.5D spring-bone puppet directly behind the oak window table
 * foreground occluder, paired with editorial serif dialogue and grounded choices.
 */
export function StarlightCafeOverlay({
  lenaPresent,
  lenaDisplayName = "Nora",
  lenaExpression,
  lenaPose,
  spokenLine,
  activeTopicId,
  isTalking,
  canWorkShift,
  scenePhase,
  enableSpringBones,
  reducedMotion,
  studioBundle,
  onSelectTopic,
  onOrderSomething,
  onWorkShift,
  onLookAround,
  onLeaveCafe,
  leaveRouteSummary,
}: StarlightCafeOverlayProps) {
  return (
    <div className="cafe-booth-overlay" aria-label="Lantern and Steam Café table">
      {/* Expressive 2.5D Nora Puppet seated behind the foreground oak window table */}
      {lenaPresent && (
        <div className="cafe-lena-stage">
          <LayeredCharacterPuppet
            npcId="npc_lena"
            displayName={lenaDisplayName}
            expression={lenaExpression}
            pose={lenaPose}
            speaking={isTalking}
            active={true}
            scenePhase={scenePhase}
            springBonesEnabled={enableSpringBones}
            reducedMotion={reducedMotion}
            seatedBehindCafeTable={true}
            studioBundle={studioBundle}
          />
        </div>
      )}

      {/* Centered Intimate Dialogue & Choice Stack */}
      <div className="cafe-dialogue-stack">
        {lenaPresent ? (
          <>
            <div className="cafe-speaker-block">
              <span className="cafe-speaker-name">{lenaDisplayName}</span>
              <p className="cafe-speaker-line">{spokenLine}</p>
            </div>

            <div className="cafe-choice-list" role="group" aria-label="Conversation choices">
              {NORA_CHOICES.map((choice) => {
                const Icon = choice.icon;
                const isSelected = activeTopicId === choice.topicId;
                return (
                  <button
                    key={choice.topicId}
                    type="button"
                    className={
                      isSelected
                        ? "cafe-choice-btn cafe-choice-btn--active"
                        : "cafe-choice-btn"
                    }
                    onClick={() => onSelectTopic(choice.topicId)}
                  >
                    <Icon size={15} strokeWidth={1.7} aria-hidden="true" />
                    <span>{choice.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="cafe-speaker-block cafe-speaker-block--quiet">
            <span className="cafe-speaker-name">Lantern &amp; Steam Café</span>
            <p className="cafe-speaker-line">
              Steam curls from the espresso bar while mist drifts past the tall mullioned street windows. Nora usually sets up her sketchbook here in the late afternoon.
            </p>
          </div>
        )}
      </div>

      {/* Right-Edge Quiet Café Action Icons */}
      <aside className="cafe-side-actions" aria-label="Café actions">
        <button
          type="button"
          className="cafe-side-btn"
          onClick={onOrderSomething}
        >
          <Coffee size={19} strokeWidth={1.6} aria-hidden="true" />
          <span>Order Tea or Pastry</span>
        </button>

        {canWorkShift && (
          <button
            type="button"
            className="cafe-side-btn cafe-side-btn--warm"
            onClick={onWorkShift}
          >
            <Briefcase size={19} strokeWidth={1.6} aria-hidden="true" />
            <span>Evening Shift ($24)</span>
          </button>
        )}

        <button
          type="button"
          className="cafe-side-btn"
          onClick={onLookAround}
        >
          <Eye size={19} strokeWidth={1.6} aria-hidden="true" />
          <span>Look Around</span>
        </button>

        <button
          type="button"
          className="cafe-side-btn"
          onClick={onLeaveCafe}
        >
          <LogOut size={19} strokeWidth={1.6} aria-hidden="true" />
          <span>Step Outside</span>
          {leaveRouteSummary && (
            <small className="cafe-side-btn__meta">{leaveRouteSummary}</small>
          )}
        </button>
      </aside>
    </div>
  );
}
