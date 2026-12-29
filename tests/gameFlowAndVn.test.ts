import {
  INITIAL_DAILY_OBJECTIVES,
  countCompletedObjectives,
  deserializeLocalSave,
  filterNpcsForView,
  generateBuddyReply,
  getActiveObjective,
  markObjectiveDone,
  serializeLocalSave,
  sliceTypewriterText,
} from "../src/app/gameFlow";
import { createInitialNeedsState } from "../src/simulation/needsAndMood";
import type { ProjectedNpcPresence } from "../src/simulation/projections";
import { assertEqual } from "./assert";

export const tests = [
  {
    name: "gameFlow marks objectives done idempotently and tracks progress",
    run() {
      const initialActive = getActiveObjective(INITIAL_DAILY_OBJECTIVES);
      assertEqual(initialActive?.id, "obj_check_pc", "First goal should be checking PC");

      const afterPc = markObjectiveDone(INITIAL_DAILY_OBJECTIVES, "obj_check_pc");
      const counts = countCompletedObjectives(afterPc);
      assertEqual(counts.completed, 1, "Completed count should advance to 1");
      assertEqual(counts.total, INITIAL_DAILY_OBJECTIVES.length, "Total objectives unchanged");

      const nextActive = getActiveObjective(afterPc);
      assertEqual(nextActive?.id, "obj_visit_school", "Next active goal should advance");

      const repeated = markObjectiveDone(afterPc, "obj_check_pc");
      assertEqual(repeated, afterPc, "Marking already done objective should preserve reference");
    },
  },
  {
    name: "filterNpcsForView shows only NPCs in the active room and hides during focus",
    run() {
      const npcs: readonly ProjectedNpcPresence[] = [
        {
          npcId: "npc_clerk_a",
          displayName: "Corner Mart Clerk",
          roleLabel: "Store Clerk",
          viewId: "view_neighborhood_corner_mart",
          activityLabel: "Working Register",
          expression: "calm",
          affinity: 10,
          trust: 10,
        },
        {
          npcId: "npc_classmate_a",
          displayName: "Classmate",
          roleLabel: "Study Partner",
          viewId: "view_school_classroom",
          activityLabel: "Reviewing Notes",
          expression: "focused",
          affinity: 15,
          trust: 12,
        },
      ];

      const onStreet = filterNpcsForView(npcs, "view_neighborhood_street", null);
      assertEqual(onStreet.length, 0, "Clerk must not render on residential street");

      const inMart = filterNpcsForView(npcs, "view_neighborhood_corner_mart", null);
      assertEqual(inMart.length, 1, "Clerk should render inside Corner Mart");
      assertEqual(inMart[0]?.npcId, "npc_clerk_a", "Correct NPC rendered inside mart");

      const focused = filterNpcsForView(npcs, "view_school_classroom", "focus_school_desk");
      assertEqual(focused.length, 0, "NPC portraits should hide during close-up focus");
    },
  },
  {
    name: "sliceTypewriterText clamps cleanly across bounds",
    run() {
      assertEqual(sliceTypewriterText("Hello", -3), "", "Negative count returns empty string");
      assertEqual(sliceTypewriterText("Hello", 2.9), "He", "Floats floor cleanly");
      assertEqual(sliceTypewriterText("Hello", 40), "Hello", "Oversized count clamps to length");
    },
  },
  {
    name: "generateBuddyReply adapts to buddy role, topic, and rank",
    run() {
      const studyReply = generateBuddyReply({
        buddyLabel: "Classmate (Study Partner)",
        playerMessage: "Ready for the midterm exam?",
        awayMessage: "brb",
        weatherLabel: "Crisp Autumn",
        hour: 9,
        studentRank: 3,
      });
      assertEqual(studyReply.includes("#3"), true, "Classmate reply references student rank");

      const clerkReply = generateBuddyReply({
        buddyLabel: "Corner Mart Clerk",
        playerMessage: "Any afternoon shift open?",
        awayMessage: "",
        weatherLabel: "Light Rain",
        hour: 12,
        studentRank: null,
      });
      assertEqual(clerkReply.includes("3:00 PM"), true, "Clerk reply gives shift hours");
    },
  },
  {
    name: "local save serialization round-trips and rejects malformed data",
    run() {
      const serialized = serializeLocalSave({
        schemaVersion: 1,
        savedAtIso: "2005-10-03T08:00:00.000Z",
        activePlaceId: "place_school",
        activeViewId: "view_school_classroom",
        totalGameMinutes: 540,
        objectives: markObjectiveDone(INITIAL_DAILY_OBJECTIVES, "obj_check_pc"),
        playerNeeds: createInitialNeedsState(),
        completedStorylets: ["story_1_d1"],
        prologueSeen: true,
      });

      const restored = deserializeLocalSave(serialized);
      assertEqual(restored?.activePlaceId, "place_school", "Place ID round-trips");
      assertEqual(restored?.activeViewId, "view_school_classroom", "View ID round-trips");
      assertEqual(restored?.totalGameMinutes, 540, "Clock minutes round-trip");
      assertEqual(restored?.prologueSeen, true, "Prologue flag round-trips");
      assertEqual(
        countCompletedObjectives(restored?.objectives ?? []).completed,
        1,
        "Objective completion round-trips",
      );

      assertEqual(deserializeLocalSave("not-json"), null, "Malformed JSON returns null");
      assertEqual(deserializeLocalSave('{"schemaVersion":99}'), null, "Wrong schema rejected");
    },
  },
];
