import type {
  CharacterExpression,
  CharacterProfile,
} from "../characters/contracts";
import type { NpcDefinition, RelationshipState } from "./npcSchedules";

export type DialogueTopicId =
  | "greeting"
  | "study_notes"
  | "town_talk"
  | "exam_prep";

export type RelationshipTier =
  | "stranger"
  | "acquaintance"
  | "friend"
  | "close";

export interface SemanticUtterancePlan {
  readonly planId: string;
  readonly speakerNpcId: string;
  readonly speakerName: string;
  readonly topicId: DialogueTopicId;
  readonly intentId: string;
  readonly expression: CharacterExpression;
  readonly relationshipTier: RelationshipTier;
  readonly facts: readonly string[];
}

export interface DialogueRealizer {
  readonly mode: "offline_template" | "ai_assisted";
  realize(plan: SemanticUtterancePlan): string;
}

export interface ActiveDialogueTurn {
  readonly npcId: string;
  readonly speakerName: string;
  readonly topicId: DialogueTopicId;
  readonly expression: CharacterExpression;
  readonly text: string;
  readonly realizerMode: "offline_template" | "ai_assisted";
  readonly affinity: number;
  readonly trust: number;
}

export function getRelationshipTier(affinity: number): RelationshipTier {
  if (affinity >= 65) {
    return "close";
  }
  if (affinity >= 35) {
    return "friend";
  }
  if (affinity >= 10) {
    return "acquaintance";
  }
  return "stranger";
}

export class OfflineTemplateDialogueRealizer implements DialogueRealizer {
  public readonly mode = "offline_template" as const;

  public realize(plan: SemanticUtterancePlan): string {
    const rankFact = plan.facts.find((fact) => fact.startsWith("rank_"));

    switch (plan.intentId) {
      case "intent_greet_warm":
        return `Hey! Good seeing you around today—how's senior year treating you?`;
      case "intent_greet_neutral":
        return `Hey there. Busy day around town?`;
      case "intent_study_notes":
        return rankFact
          ? `Nice work keeping your study habits up—everyone noticed your latest exam ranking.`
          : `Want to compare notes before the next midterm? Staying ahead makes the ranking way less stressful.`;
      case "intent_town_talk":
        return `Quiet afternoon in town. Route 1 has been running right on schedule today.`;
      case "intent_exam_prep":
        return `Midterms come around every couple of weeks—putting in desk time at home really pays off.`;
      default:
        return `Good catching up with you.`;
    }
  }
}

export const DEFAULT_OFFLINE_DIALOGUE_REALIZER: DialogueRealizer =
  new OfflineTemplateDialogueRealizer();

function clampAffinity(value: number): number {
  return Math.max(-100, Math.min(100, Math.round(value)));
}

function clampTrust(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function resolveDialogueTurn(params: {
  readonly npc: NpcDefinition;
  readonly relationship: RelationshipState;
  readonly topicId: DialogueTopicId;
  readonly protagonist: CharacterProfile;
  readonly dayNumber: number;
  readonly studentRank: number | null;
  readonly realizer: DialogueRealizer;
}): {
  readonly updatedRelationship: RelationshipState;
  readonly turn: ActiveDialogueTurn;
  readonly plan: SemanticUtterancePlan;
} {
  const charmBonus = Math.max(
    0,
    params.protagonist.effectiveAttributes.charm - 3,
  );
  const rankBonus =
    params.studentRank !== null && params.studentRank <= 5 ? 2 : 0;

  const baseAffinityGain =
    params.topicId === "greeting"
      ? 3
      : params.topicId === "study_notes"
        ? 4
        : params.topicId === "exam_prep"
          ? 4
          : 3;

  const isFirstTalkToday = params.relationship.lastSpokenDay !== params.dayNumber;
  const effectiveGain = isFirstTalkToday
    ? baseAffinityGain + Math.min(3, charmBonus) + rankBonus
    : 1;

  const nextAffinity = clampAffinity(
    params.relationship.affinity + effectiveGain,
  );
  const nextTrust = clampTrust(
    params.relationship.trust + (isFirstTalkToday ? 2 : 0),
  );

  const tier = getRelationshipTier(nextAffinity);

  let intentId: string;
  let expression: CharacterExpression;

  switch (params.topicId) {
    case "greeting":
      intentId =
        tier === "friend" || tier === "close"
          ? "intent_greet_warm"
          : "intent_greet_neutral";
      expression = tier === "friend" || tier === "close" ? "happy" : "neutral";
      break;
    case "study_notes":
      intentId = "intent_study_notes";
      expression = "focused";
      break;
    case "town_talk":
      intentId = "intent_town_talk";
      expression = "happy";
      break;
    case "exam_prep":
      intentId = "intent_exam_prep";
      expression = "focused";
      break;
  }

  const facts: string[] = [];
  if (params.studentRank !== null) {
    facts.push(`rank_${params.studentRank}`);
  }

  const plan: SemanticUtterancePlan = {
    planId: `plan_${params.npc.npcId}_${params.topicId}_d${params.dayNumber}`,
    speakerNpcId: params.npc.npcId,
    speakerName: params.npc.displayName,
    topicId: params.topicId,
    intentId,
    expression,
    relationshipTier: tier,
    facts,
  };

  const text = params.realizer.realize(plan);

  return {
    updatedRelationship: {
      npcId: params.npc.npcId,
      affinity: nextAffinity,
      trust: nextTrust,
      lastSpokenDay: params.dayNumber,
    },
    turn: {
      npcId: params.npc.npcId,
      speakerName: params.npc.displayName,
      topicId: params.topicId,
      expression,
      text,
      realizerMode: params.realizer.mode,
      affinity: nextAffinity,
      trust: nextTrust,
    },
    plan,
  };
}
