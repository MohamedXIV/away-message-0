import assert from "node:assert/strict";

import type {
  DialogueRealizer,
  SemanticUtterancePlan,
} from "../src/narrative/dialogueSeam";
import { INITIAL_NPC_CATALOG } from "../src/narrative/npcSchedules";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import {
  deserializeAndMigrateSave,
  serializeSaveDocument,
} from "../src/simulation/persistence/saveContracts";

export const tests = [
  {
    name: "off-screen NPC schedules move NPCs cleanly between School and Neighborhood as time advances",
    run: () => {
      // Monday 09:00 -> Classmate is at School, Clerk is in Neighborhood
      const engine = new SimulationEngine(9 * 60);
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_school",
        travelMinutes: 5,
      });
      assert.ok(
        engine
          .getHudProjection()
          .narrative.presentNpcs.some((n) => n.npcId === "npc_classmate_a"),
      );

      // Advance to Monday 16:00 -> Classmate walks home to Neighborhood
      engine.handleCommand({
        type: "advance_clock_minutes",
        minutes: 7 * 60,
      });
      assert.equal(
        engine
          .getHudProjection()
          .narrative.presentNpcs.some((n) => n.npcId === "npc_classmate_a"),
        false,
      );

      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_neighborhood",
        travelMinutes: 5,
      });
      assert.ok(
        engine
          .getHudProjection()
          .narrative.presentNpcs.some((n) => n.npcId === "npc_classmate_a"),
      );
    },
  },
  {
    name: "talk_to_npc enforces place presence, updates affinity/trust, and uses offline template fallback",
    run: () => {
      const engine = new SimulationEngine(9 * 60);

      // Cannot talk to Classmate while still at Home
      engine.handleCommand({
        type: "talk_to_npc",
        npcId: "npc_classmate_a",
        topicId: "greeting",
      });
      assert.match(engine.getHudProjection().lastNotice ?? "", /not here/i);

      // Travel to School and talk about study notes
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_school",
        travelMinutes: 5,
      });
      engine.handleCommand({
        type: "talk_to_npc",
        npcId: "npc_classmate_a",
        topicId: "study_notes",
      });

      const dialogue = engine.getHudProjection().narrative.activeDialogue;
      assert.ok(dialogue !== null);
      assert.equal(dialogue.realizerMode, "offline_template");
      assert.equal(dialogue.expression, "focused");
      assert.ok(dialogue.affinity > 10);
      assert.ok(dialogue.text.length > 0);
    },
  },
  {
    name: "custom AI-assisted DialogueRealizer plugs into the seam without modifying simulation logic",
    run: () => {
      const customRealizer: DialogueRealizer = {
        mode: "ai_assisted",
        realize: (plan: SemanticUtterancePlan) =>
          `[AI:${plan.intentId}] Ready for senior exams?`,
      };

      const engine = new SimulationEngine(
        9 * 60,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        INITIAL_NPC_CATALOG,
        customRealizer,
      );

      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_school",
        travelMinutes: 5,
      });
      engine.handleCommand({
        type: "talk_to_npc",
        npcId: "npc_classmate_a",
        topicId: "exam_prep",
      });

      const dialogue = engine.getHudProjection().narrative.activeDialogue;
      assert.equal(dialogue?.realizerMode, "ai_assisted");
      assert.match(dialogue?.text ?? "", /Ready for senior exams/);
    },
  },
  {
    name: "recurring Senior Year Midterm exam triggers on Day 14 and computes student ranking without ending sandbox",
    run: () => {
      const engine = new SimulationEngine(8 * 60);

      // Study twice at Home before advancing to Day 14
      engine.handleCommand({
        type: "perform_activity",
        activityId: "activity_study_home",
      });
      engine.handleCommand({
        type: "perform_activity",
        activityId: "activity_study_home",
      });

      // Advance 13 full days -> Day 14
      engine.handleCommand({
        type: "advance_clock_minutes",
        minutes: 13 * 24 * 60,
      });

      const hud = engine.getHudProjection();
      assert.equal(hud.clock.dayNumber, 14);
      assert.ok(hud.narrative.exam.studentRank !== null);
      assert.ok(
        hud.narrative.exam.studentRank >= 1 &&
          hud.narrative.exam.studentRank <= 30,
      );
      assert.match(hud.lastNotice ?? "", /Midterm Exam results posted/i);
    },
  },
  {
    name: "save and load round-trip preserves NPC relationships and student exam ranking",
    run: () => {
      const engine = new SimulationEngine(9 * 60);
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_school",
        travelMinutes: 5,
      });
      engine.handleCommand({
        type: "talk_to_npc",
        npcId: "npc_classmate_a",
        topicId: "study_notes",
      });
      engine.handleCommand({
        type: "advance_clock_minutes",
        minutes: 13 * 24 * 60,
      });

      const originalRank = engine.getHudProjection().narrative.exam.studentRank;
      const raw = serializeSaveDocument(
        engine.exportSave("slot_m5_narr", "2026-12-23T08:40:00.000Z"),
      );
      const parsed = deserializeAndMigrateSave(raw);
      assert.equal(parsed.ok, true);
      if (!parsed.ok) {
        return;
      }

      const restored = new SimulationEngine(9 * 60);
      restored.loadSave(parsed.save);
      assert.equal(
        restored.getHudProjection().narrative.exam.studentRank,
        originalRank,
      );
      const rel = restored
        .getState()
        .relationships.find((r) => r.npcId === "npc_classmate_a");
      assert.ok((rel?.affinity ?? 0) > 10);
    },
  },
];
