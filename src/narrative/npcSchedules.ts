import type { CharacterExpression } from "../characters/contracts";
import { getClockParts, type Weekday } from "../simulation/clock/worldClock";

export interface NpcScheduleBlock {
  readonly days: readonly Weekday[];
  readonly startMinuteOfDay: number;
  readonly endMinuteOfDay: number;
  readonly placeId: string;
  readonly viewId: string;
  readonly activityLabel: string;
  readonly expression: CharacterExpression;
}

export interface NpcDefinition {
  readonly npcId: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly defaultExpression: CharacterExpression;
  readonly schedule: readonly NpcScheduleBlock[];
}

export interface RelationshipState {
  readonly npcId: string;
  readonly affinity: number;
  readonly trust: number;
  readonly lastSpokenDay: number | null;
}

export interface ResolvedNpcLocation {
  readonly npcId: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly placeId: string | null;
  readonly viewId: string | null;
  readonly activityLabel: string;
  readonly expression: CharacterExpression;
}

const WEEKDAYS: readonly Weekday[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

const ALL_DAYS: readonly Weekday[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const INITIAL_NPC_CATALOG: readonly NpcDefinition[] = [
  {
    npcId: "npc_classmate_a",
    displayName: "Classmate (Study Partner)",
    roleLabel: "Senior Classmate",
    defaultExpression: "focused",
    schedule: [
      {
        days: WEEKDAYS,
        startMinuteOfDay: 465,
        endMinuteOfDay: 930,
        placeId: "place_school",
        viewId: "view_school_classroom",
        activityLabel: "Reviewing senior class notes",
        expression: "focused",
      },
      {
        days: WEEKDAYS,
        startMinuteOfDay: 930,
        endMinuteOfDay: 1110,
        placeId: "place_neighborhood",
        viewId: "view_neighborhood_street",
        activityLabel: "Walking home from school",
        expression: "happy",
      },
    ],
  },
  {
    npcId: "npc_clerk_a",
    displayName: "Corner Mart Clerk",
    roleLabel: "Neighborhood Clerk",
    defaultExpression: "neutral",
    schedule: [
      {
        days: ALL_DAYS,
        startMinuteOfDay: 480,
        endMinuteOfDay: 1200,
        placeId: "place_neighborhood",
        viewId: "view_neighborhood_street",
        activityLabel: "Stocking shelves at Corner Mart",
        expression: "neutral",
      },
    ],
  },
];

export function createInitialRelationships(
  catalog: readonly NpcDefinition[] = INITIAL_NPC_CATALOG,
): readonly RelationshipState[] {
  return catalog.map((npc) => ({
    npcId: npc.npcId,
    affinity: 10,
    trust: 10,
    lastSpokenDay: null,
  }));
}

export function resolveNpcLocation(
  npc: NpcDefinition,
  totalGameMinutes: number,
): ResolvedNpcLocation {
  const parts = getClockParts(totalGameMinutes);
  const block = npc.schedule.find(
    (entry) =>
      entry.days.includes(parts.weekday) &&
      parts.minuteOfDay >= entry.startMinuteOfDay &&
      parts.minuteOfDay < entry.endMinuteOfDay,
  );

  if (!block) {
    return {
      npcId: npc.npcId,
      displayName: npc.displayName,
      roleLabel: npc.roleLabel,
      placeId: null,
      viewId: null,
      activityLabel: "Off-screen routine",
      expression: npc.defaultExpression,
    };
  }

  return {
    npcId: npc.npcId,
    displayName: npc.displayName,
    roleLabel: npc.roleLabel,
    placeId: block.placeId,
    viewId: block.viewId,
    activityLabel: block.activityLabel,
    expression: block.expression,
  };
}

export function listNpcsAtPlace(
  catalog: readonly NpcDefinition[],
  placeId: string | null,
  totalGameMinutes: number,
): readonly ResolvedNpcLocation[] {
  if (!placeId) {
    return [];
  }

  return catalog
    .map((npc) => resolveNpcLocation(npc, totalGameMinutes))
    .filter((resolved) => resolved.placeId === placeId);
}
