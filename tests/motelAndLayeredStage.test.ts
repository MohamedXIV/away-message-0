import {
  DEFAULT_WEEKLY_MOTEL_RENT_CENTS,
  MOTEL_BILLING_CYCLE_DAYS,
  createInitialMotelLease,
  evaluateMotelLeaseStatus,
  payWeeklyMotelRent,
} from "../src/simulation/motelLease";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import {
  createSpringBoneChain,
  stepSpringBoneChain,
} from "../src/presentation/physics/springAndRapier";
import { synthesizePbrBuffersFromImageData } from "../src/presentation/phaser/surfaceMapSynthesizer";
import { assertEqual, assertTrue } from "./assert";

export const tests = [
  {
    name: "motel lease tracks weekly due dates, due soon warnings, overdue status, and payment rollover",
    run() {
      const lease = createInitialMotelLease();
      assertEqual(
        lease.weeklyRentCents,
        DEFAULT_WEEKLY_MOTEL_RENT_CENTS,
        "Weekly rent should be $140",
      );
      assertEqual(
        lease.nextDueDay,
        MOTEL_BILLING_CYCLE_DAYS,
        "First due date should be Day 7",
      );

      assertEqual(evaluateMotelLeaseStatus(lease, 2), "paid", "Day 2 should be paid");
      assertEqual(evaluateMotelLeaseStatus(lease, 6), "due_soon", "Day 6 should be due_soon");
      assertEqual(evaluateMotelLeaseStatus(lease, 9), "overdue", "Day 9 should be overdue");

      const paid = payWeeklyMotelRent({
        lease,
        cashCents: 20_000,
        currentDayNumber: 7,
      });
      assertEqual(paid.ok, true, "Payment succeeds when funds cover rent");
      if (paid.ok) {
        assertEqual(
          paid.cashCents,
          20_000 - DEFAULT_WEEKLY_MOTEL_RENT_CENTS,
          "Cash decreases by weekly rent",
        );
        assertEqual(paid.lease.weeksPaidCount, 1, "Weeks paid increments");
        assertEqual(
          paid.lease.nextDueDay,
          7 + MOTEL_BILLING_CYCLE_DAYS,
          "Next due day rolls forward 7 days",
        );
      }

      const broke = payWeeklyMotelRent({
        lease,
        cashCents: 5_000,
        currentDayNumber: 7,
      });
      assertEqual(broke.ok, false, "Payment rejected with insufficient funds");
    },
  },
  {
    name: "SimulationEngine enforces physical proximity at Cedarway Motel for weekly rent and persists lease",
    run() {
      const engine = new SimulationEngine(19 * 60 + 30);

      // Travel to Lantern & Steam Café — paying motel rent remotely must be rejected
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_starlight_cafe",
        viewId: "view_starlight_cafe",
        travelMinutes: 8,
      });
      engine.handleCommand({ type: "pay_motel_rent" });
      assertTrue(
        (engine.getHudProjection().lastNotice ?? "").toLowerCase().includes("cedarway"),
        "Remote motel rent payment blocked with Cedarway Motel proximity notice",
      );

      // Return to Cedarway Motel Room 206 — starting $20 cannot cover $140 rent
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_home",
        viewId: "view_home_bedroom",
        travelMinutes: 8,
      });
      engine.handleCommand({ type: "pay_motel_rent" });
      assertEqual(
        engine.getHudProjection().motelLease.weeksPaidCount,
        0,
        "Starting $20 cannot pay $140 weekly rent",
      );

      const saved = engine.exportSave("slot_motel_test");
      assertTrue(
        saved.simulation.motelLease !== undefined,
        "Exported save includes motelLease",
      );
      assertEqual(
        saved.simulation.motelLease?.roomLabel,
        "Room 206",
        "Saved lease preserves Room 206",
      );

      const loaded = new SimulationEngine();
      loaded.loadSave(saved);
      assertEqual(
        loaded.getHudProjection().motelLease.weeklyRentCents,
        DEFAULT_WEEKLY_MOTEL_RENT_CENTS,
        "Imported save restores weekly rent",
      );
    },
  },
  {
    name: "Alderbrook Lantern & Steam Café hosts Nora with expression-reactive dialogue",
    run() {
      const engine = new SimulationEngine(19 * 60 + 45);
      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_starlight_cafe",
        viewId: "view_starlight_cafe",
        travelMinutes: 5,
      });

      const presentNpcs = engine.getHudProjection().narrative.presentNpcs;
      const nora = presentNpcs.find((npc) => npc.npcId === "npc_lena");
      assertTrue(nora !== undefined, "Nora should be present in Lantern & Steam Café at 7:50 PM");
      assertEqual(nora?.displayName, "Nora", "Café regular display name is Nora");
      assertEqual(nora?.viewId, "view_starlight_cafe", "Nora occupies the canal window table");

      engine.handleCommand({
        type: "talk_to_npc",
        npcId: "npc_lena",
        topicId: "cafe_tonight",
      });
      assertEqual(
        engine.getHudProjection().narrative.activeDialogue?.expression,
        "smile",
        "Asking about Nora's sketchbook triggers smile expression",
      );

      engine.handleCommand({
        type: "talk_to_npc",
        npcId: "npc_lena",
        topicId: "cafe_different",
      });
      assertEqual(
        engine.getHudProjection().narrative.activeDialogue?.expression,
        "shy",
        "Noticing Nora's favorite window seat triggers shy expression",
      );

      engine.handleCommand({
        type: "talk_to_npc",
        npcId: "npc_lena",
        topicId: "cafe_rain",
      });
      assertEqual(
        engine.getHudProjection().narrative.activeDialogue?.expression,
        "neutral",
        "Asking about the barley tea keeps calm neutral expression",
      );
    },
  },
  {
    name: "deterministic spring bone chain sways smoothly and respects displacement clamp",
    run() {
      const chain = createSpringBoneChain({
        chainId: "lena_hair_left",
        anchorX: -48,
        anchorY: -85,
        segmentCount: 3,
        segmentLengthX: -6,
        segmentLengthY: 28,
        stiffness: 52,
        damping: 8,
        maxDisplacement: 14,
      });

      let pose = { tipOffsetX: 0, tipOffsetY: 0, angleRad: 0 };
      for (let i = 0; i < 40; i += 1) {
        pose = stepSpringBoneChain(chain, {
          dtSec: 1 / 60,
          anchorX: -48,
          anchorY: -85,
          windX: 8,
          impulseX: i === 5 ? 36 : 0,
        });
      }

      assertTrue(Number.isFinite(pose.tipOffsetX), "Spring tip offset remains finite");
      assertTrue(
        Math.hypot(pose.tipOffsetX, pose.tipOffsetY) <= 14.05,
        "Spring displacement stays within configured maxDisplacement clamp",
      );
    },
  },
  {
    name: "surfaceMapSynthesizer generates normal, height, AO, specular, and emissive channels for new scenes",
    run() {
      const width = 16;
      const height = 12;
      const data = new Uint8ClampedArray(width * height * 4);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const i = (y * width + x) * 4;
          data[i] = 120 + ((x * 9) % 80);
          data[i + 1] = 100 + ((y * 11) % 70);
          data[i + 2] = 90 + (((x + y) * 7) % 90);
          data[i + 3] = 255;
        }
      }

      const cases = [
        { geometryProfile: "motel_room_104", emissiveProfile: "motel_room_104" },
        { geometryProfile: "maple_bus_stop", emissiveProfile: "maple_bus_stop" },
        { geometryProfile: "starlight_cafe", emissiveProfile: "starlight_cafe" },
      ] as const;

      for (const spec of cases) {
        const buffers = synthesizePbrBuffersFromImageData(
          { width, height, data },
          {
            cutoutBackground: false,
            geometryProfile: spec.geometryProfile,
            emissiveProfile: spec.emissiveProfile,
            normalStrength: 1.0,
            heightScale: 0.85,
            aoStrength: 0.6,
          },
        );
        assertEqual(
          buffers.normalHeight.length,
          width * height * 4,
          `${spec.geometryProfile} normalHeight buffer matches RGBA size`,
        );
        assertEqual(
          buffers.heightMap.length,
          width * height * 4,
          `${spec.geometryProfile} heightMap buffer matches RGBA size`,
        );
        assertEqual(
          buffers.ao.length,
          width * height * 4,
          `${spec.geometryProfile} ao buffer matches RGBA size`,
        );
        assertTrue(
          buffers.emissive !== null,
          `${spec.geometryProfile} emits glowing practical light mask`,
        );
      }
    },
  },
];
