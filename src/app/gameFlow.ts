import type { PlayerNeedsState } from "../simulation/needsAndMood";
import type { ProjectedNpcPresence } from "../simulation/projections";

export type GameScreenState = "title" | "playing" | "paused";

export type ObjectiveId =
  | "obj_check_pc"
  | "obj_visit_school"
  | "obj_talk_classmate"
  | "obj_study_or_class"
  | "obj_visit_mart"
  | "obj_buy_or_shift";

export interface DailyObjective {
  readonly id: ObjectiveId;
  readonly label: string;
  readonly hint: string;
  readonly done: boolean;
}

export interface PrologueBeat {
  readonly beatId: string;
  readonly speaker: string;
  readonly mood: string;
  readonly text: string;
}

export const PROLOGUE_BEATS: readonly PrologueBeat[] = [
  {
    beatId: "prologue_1",
    speaker: "Monday · October 2005",
    mood: "Cedarway Motel · Room 206",
    text: "Autumn mist drifts past the aluminum window of Room 206, catching the damp pines outside. On your budget motel desk, a warm metal lamp glows beside your beige Orion CRT and a stack of senior-year notebooks.",
  },
  {
    beatId: "prologue_2",
    speaker: "You",
    mood: "Independent Senior",
    text: "Living on your own in Alderbrook means keeping $140 ready every seven days for Cedarway Motel, staying ahead of Alderbrook High midterms, and picking up counter shifts at Cedar Corner Market or Lantern & Steam Café.",
  },
  {
    beatId: "prologue_3",
    speaker: "Alderbrook",
    mood: "Senior Autumn",
    text: "Boil the kettle atop the mini-fridge, boot your desk PC to check messages, walk down to Alder Ave. Transit Stop, or head across the river bridge to see if Nora is sketching at Lantern & Steam Café.",
  },
];

export const INITIAL_DAILY_OBJECTIVES: readonly DailyObjective[] = [
  {
    id: "obj_check_pc",
    label: "Check Motel Desk PC",
    hint: "Select the Desk in Room 206 to boot Orion OS and check your messages.",
    done: false,
  },
  {
    id: "obj_visit_school",
    label: "Head to Alderbrook High",
    hint: "Step out to Alder Ave. Transit Stop or open the Town Map (M).",
    done: false,
  },
  {
    id: "obj_talk_classmate",
    label: "Catch Up with Friends",
    hint: "Talk with Mara at school or visit Nora at Lantern & Steam Café downtown.",
    done: false,
  },
  {
    id: "obj_study_or_class",
    label: "Study or Attend Class",
    hint: "Build study readiness before the upcoming Alderbrook High exams.",
    done: false,
  },
  {
    id: "obj_visit_mart",
    label: "Stop by Cedar Corner Market",
    hint: "Walk along Alder Ave. to pick up groceries or afternoon shifts.",
    done: false,
  },
  {
    id: "obj_buy_or_shift",
    label: "Earn Rent Money or Grab Supplies",
    hint: "Work a part-time shift at Lantern & Steam Café or Cedar Corner Market for your $140 weekly lease.",
    done: false,
  },
];

export function markObjectiveDone(
  objectives: readonly DailyObjective[],
  id: ObjectiveId,
): readonly DailyObjective[] {
  let changed = false;
  const next = objectives.map((obj) => {
    if (obj.id === id && !obj.done) {
      changed = true;
      return { ...obj, done: true };
    }
    return obj;
  });
  return changed ? next : objectives;
}

export function getActiveObjective(
  objectives: readonly DailyObjective[],
): DailyObjective | null {
  return objectives.find((obj) => !obj.done) ?? null;
}

export function countCompletedObjectives(
  objectives: readonly DailyObjective[],
): { readonly completed: number; readonly total: number } {
  return {
    completed: objectives.filter((obj) => obj.done).length,
    total: objectives.length,
  };
}

/**
 * Filter place NPCs so characters only appear on screen in the exact room
 * (viewId) they currently occupy—never floating in unrelated hallways or streets.
 */
export function filterNpcsForView(
  npcs: readonly ProjectedNpcPresence[],
  activeViewId: string | null,
  activeFocusId: string | null,
): readonly ProjectedNpcPresence[] {
  if (!activeViewId || activeFocusId) {
    return [];
  }
  return npcs.filter((npc) => npc.viewId === activeViewId);
}

/**
 * Compute progressive typewriter text slice for VN dialogue boxes.
 */
export function sliceTypewriterText(
  fullText: string,
  visibleChars: number,
): string {
  const clamped = Math.max(0, Math.min(fullText.length, Math.floor(visibleChars)));
  return fullText.slice(0, clamped);
}

/**
 * Generate a grounded, context-aware instant messenger reply so Away Messenger
 * feels alive with a real friend on the other side of the 2005 dial-up line.
 */
export function generateBuddyReply(params: {
  readonly buddyLabel: string;
  readonly playerMessage: string;
  readonly awayMessage: string;
  readonly weatherLabel: string;
  readonly hour: number;
  readonly studentRank: number | null;
}): string {
  const lower = params.playerMessage.toLowerCase();
  const isClerk = params.buddyLabel.toLowerCase().includes("clerk");

  if (isClerk) {
    if (lower.includes("shift") || lower.includes("work") || lower.includes("job")) {
      return "Yeah, afternoon shifts open at 3:00 PM at the counter. Stop by if you want the extra $16.";
    }
    if (lower.includes("snack") || lower.includes("buy") || lower.includes("drink")) {
      return "Fresh granola bars and cold drinks are stocked in the aisle. Catch you when you swing by.";
    }
    return `Holding down the register here. It's ${params.weatherLabel.toLowerCase()} outside today—slow foot traffic so far.`;
  }

  if (lower.includes("exam") || lower.includes("midterm") || lower.includes("study") || lower.includes("note")) {
    return params.studentRank !== null
      ? `Nice job holding Rank #${params.studentRank}. Want to compare outlines in the library after class?`
      : "I'm reviewing chapter 4 notes right now. Meet me in the Senior Classroom or Library when you can!";
  }
  if (lower.includes("bus") || lower.includes("school") || lower.includes("where")) {
    if (params.hour < 14) {
      return "I'm in the Senior Classroom right now saving a seat near the windows.";
    }
    if (params.hour < 16) {
      return "Just moved to the Campus Library—grabbing a quiet table by the bookshelves.";
    }
    return "Heading over to the Route 1 bus stop soon. Don't forget your jacket!";
  }
  if (lower.includes("hey") || lower.includes("hi") || lower.includes("sup")) {
    const awayNote = params.awayMessage.trim()
      ? ` Saw your away message ("${params.awayMessage.trim()}") lol.`
      : "";
    return `Hey!! Glad you finally dialed on.${awayNote} Heading to school soon?`;
  }
  return `Gotcha—it's ${params.weatherLabel.toLowerCase()} out today. Let's catch up in person before the bell.`;
}

export interface LocalSavePayload {
  readonly schemaVersion: 1;
  readonly savedAtIso: string;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly totalGameMinutes: number;
  readonly objectives: readonly DailyObjective[];
  readonly playerNeeds: PlayerNeedsState;
  readonly completedStorylets: readonly string[];
  readonly prologueSeen: boolean;
}

export const LOCAL_SAVE_KEY = "away_message_0_local_state_v1";

export function serializeLocalSave(payload: LocalSavePayload): string {
  return JSON.stringify(payload);
}

export function deserializeLocalSave(raw: string | null): LocalSavePayload | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<LocalSavePayload>;
    if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.objectives)) {
      return null;
    }
    return {
      schemaVersion: 1,
      savedAtIso: typeof parsed.savedAtIso === "string" ? parsed.savedAtIso : "",
      activePlaceId:
        typeof parsed.activePlaceId === "string" ? parsed.activePlaceId : null,
      activeViewId:
        typeof parsed.activeViewId === "string" ? parsed.activeViewId : null,
      totalGameMinutes:
        typeof parsed.totalGameMinutes === "number" ? parsed.totalGameMinutes : 450,
      objectives: parsed.objectives as readonly DailyObjective[],
      playerNeeds: parsed.playerNeeds ?? {
        energy: 82,
        hunger: 78,
        stress: 18,
        focus: 74,
        social: 68,
      },
      completedStorylets: Array.isArray(parsed.completedStorylets)
        ? (parsed.completedStorylets as readonly string[])
        : [],
      prologueSeen: Boolean(parsed.prologueSeen),
    };
  } catch {
    return null;
  }
}

export function loadLocalSaveFromStorage(): LocalSavePayload | null {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }
  try {
    return deserializeLocalSave(window.localStorage.getItem(LOCAL_SAVE_KEY));
  } catch {
    return null;
  }
}

export function persistLocalSaveToStorage(payload: LocalSavePayload): void {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(LOCAL_SAVE_KEY, serializeLocalSave(payload));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}
