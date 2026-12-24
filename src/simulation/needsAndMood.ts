export interface PlayerNeedsState {
  readonly energy: number;
  readonly hunger: number;
  readonly stress: number;
  readonly focus: number;
  readonly social: number;
}

export type SemanticMoodId =
  | "calm"
  | "energized"
  | "focused"
  | "tired"
  | "stressed"
  | "hungry"
  | "lonely"
  | "uplifted";

export interface SemanticMoodState {
  readonly moodId: SemanticMoodId;
  readonly label: string;
  readonly studyEfficiencyMultiplier: number;
  readonly narrativeToneTag: string;
}

export interface NeedsDelta {
  readonly energy?: number;
  readonly hunger?: number;
  readonly stress?: number;
  readonly focus?: number;
  readonly social?: number;
}

function clampStat(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function createInitialNeedsState(): PlayerNeedsState {
  return {
    energy: 82,
    hunger: 78,
    stress: 18,
    focus: 74,
    social: 68,
  };
}

export function applyNeedsDelta(
  needs: PlayerNeedsState,
  delta: NeedsDelta,
): PlayerNeedsState {
  return {
    energy: clampStat(needs.energy + (delta.energy ?? 0)),
    hunger: clampStat(needs.hunger + (delta.hunger ?? 0)),
    stress: clampStat(needs.stress + (delta.stress ?? 0)),
    focus: clampStat(needs.focus + (delta.focus ?? 0)),
    social: clampStat(needs.social + (delta.social ?? 0)),
  };
}

export function advanceNeedsOverTime(
  needs: PlayerNeedsState,
  deltaMinutes: number,
  context: {
    readonly sleeping?: boolean;
    readonly studying?: boolean;
    readonly working?: boolean;
  } = {},
): PlayerNeedsState {
  if (deltaMinutes <= 0) {
    return needs;
  }

  const hours = deltaMinutes / 60;
  const energyDelta = context.sleeping
    ? hours * 14
    : context.working
      ? -hours * 9
      : context.studying
        ? -hours * 6
        : -hours * 3.5;

  const hungerDelta = context.sleeping ? -hours * 2.5 : -hours * 6.5;
  const stressDelta = context.sleeping
    ? -hours * 10
    : context.working
      ? hours * 7
      : context.studying
        ? hours * 4
        : -hours * 1.5;

  const focusDelta = context.sleeping
    ? hours * 8
    : context.studying
      ? -hours * 5
      : hours * 2;

  const socialDelta = -hours * 2;

  return applyNeedsDelta(needs, {
    energy: energyDelta,
    hunger: hungerDelta,
    stress: stressDelta,
    focus: focusDelta,
    social: socialDelta,
  });
}

export function deriveSemanticMood(needs: PlayerNeedsState): SemanticMoodState {
  if (needs.stress >= 75) {
    return {
      moodId: "stressed",
      label: "Stressed",
      studyEfficiencyMultiplier: 0.72,
      narrativeToneTag: "tense",
    };
  }
  if (needs.energy <= 22) {
    return {
      moodId: "tired",
      label: "Exhausted",
      studyEfficiencyMultiplier: 0.68,
      narrativeToneTag: "weary",
    };
  }
  if (needs.hunger <= 24) {
    return {
      moodId: "hungry",
      label: "Hungry",
      studyEfficiencyMultiplier: 0.8,
      narrativeToneTag: "distracted",
    };
  }
  if (needs.social <= 25) {
    return {
      moodId: "lonely",
      label: "Lonely",
      studyEfficiencyMultiplier: 0.88,
      narrativeToneTag: "quiet",
    };
  }
  if (needs.focus >= 75 && needs.energy >= 55 && needs.stress <= 45) {
    return {
      moodId: "focused",
      label: "Focused",
      studyEfficiencyMultiplier: 1.18,
      narrativeToneTag: "sharp",
    };
  }
  if (needs.energy >= 80 && needs.hunger >= 65 && needs.stress <= 30) {
    return {
      moodId: "energized",
      label: "Energized",
      studyEfficiencyMultiplier: 1.12,
      narrativeToneTag: "upbeat",
    };
  }
  if (needs.social >= 78 && needs.stress <= 35) {
    return {
      moodId: "uplifted",
      label: "Uplifted",
      studyEfficiencyMultiplier: 1.1,
      narrativeToneTag: "warm",
    };
  }
  return {
    moodId: "calm",
    label: "Calm",
    studyEfficiencyMultiplier: 1,
    narrativeToneTag: "steady",
  };
}
