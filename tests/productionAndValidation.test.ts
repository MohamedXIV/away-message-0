import assert from "node:assert/strict";

import {
  evaluateAssetManifestBudget,
  type AssetPipelineEntry,
} from "../src/production/assetPipeline";
import {
  SilentOfflineAudioAdapter,
  normalizeAccessibilityPreferences,
  selectPerformanceProfileForPreferences,
} from "../src/production/audioAndAccessibility";
import { validateAllAuthoringContent } from "../src/production/contentValidator";
import {
  SAVE_NAMESPACE,
  deserializeAndMigrateSave,
} from "../src/simulation/persistence/saveContracts";
import { INITIAL_WORLD_CATALOG } from "../src/world/catalog/initialWorldCatalog";

export const tests = [
  {
    name: "cross-catalog authoring validator passes with zero errors on live initial catalogs",
    run: () => {
      const report = validateAllAuthoringContent();
      assert.equal(report.ok, true, report.errors.join("; "));
      assert.ok(report.checkedCounts.places >= 3);
      assert.ok(report.checkedCounts.stops >= 2);
      assert.ok(report.checkedCounts.npcs >= 2);
      assert.ok(report.checkedCounts.webPages >= 4);
    },
  },
  {
    name: "authoring validator detects broken place references and colon IDs",
    run: () => {
      const report = validateAllAuthoringContent({
        worldCatalog: {
          ...INITIAL_WORLD_CATALOG,
          places: [
            ...INITIAL_WORLD_CATALOG.places,
            {
              placeId: "bad:place",
              districtId: "district_residential",
              displayName: "Broken Place",
              summary: "Test",
              defaultViewId: "missing_view",
              views: [],
              focusTargets: [],
              anchors: [],
              stations: [],
            },
          ],
        },
      });

      assert.equal(report.ok, false);
      assert.ok(report.errors.some((e) => e.includes("bad:place")));
      assert.ok(report.errors.some((e) => e.includes("missing_view")));
    },
  },
  {
    name: "asset pipeline budget audit enforces low-end mobile texture and memory caps",
    run: () => {
      const healthyManifest: readonly AssetPipelineEntry[] = [
        {
          assetId: "bg_home_bedroom_day",
          kind: "2d_background",
          estimatedBytes: 1024 * 512,
          widthPx: 1024,
          heightPx: 576,
          fallbackReady: true,
          sourceLabel: "Placeholder 2D VN backdrop",
        },
        {
          assetId: "puppet_protagonist_v1",
          kind: "inochi2d_puppet",
          estimatedBytes: 1024 * 1024,
          widthPx: 1024,
          heightPx: 1024,
          fallbackReady: true,
          sourceLabel: "Inochi2D adapter slot",
        },
      ];

      const passReport = evaluateAssetManifestBudget(
        healthyManifest,
        "low_end_mobile",
      );
      assert.equal(passReport.ok, true);

      const oversizedManifest: readonly AssetPipelineEntry[] = [
        {
          assetId: "bg:bad_4k",
          kind: "2d_background",
          estimatedBytes: 40 * 1024 * 1024,
          widthPx: 4096,
          heightPx: 2160,
          fallbackReady: false,
          sourceLabel: "Oversized test asset",
        },
      ];

      const failReport = evaluateAssetManifestBudget(
        oversizedManifest,
        "low_end_mobile",
      );
      assert.equal(failReport.ok, false);
      assert.ok(failReport.violations.length >= 4);
    },
  },
  {
    name: "SilentOfflineAudioAdapter clamps volumes, tracks cues, and disposes cleanly",
    run: () => {
      const audio = new SilentOfflineAudioAdapter();
      audio.setVolume("music", 1.8);
      audio.setVolume("sfx", -0.5);
      audio.playBgm("bgm_senior_morning");
      audio.playSfx("sfx_desktop_click");
      audio.setMuted(true);

      const snap = audio.getSnapshot();
      assert.equal(snap.volumes.music, 1);
      assert.equal(snap.volumes.sfx, 0);
      assert.equal(snap.activeBgmId, "bgm_senior_morning");
      assert.equal(snap.lastSfxId, "sfx_desktop_click");
      assert.equal(snap.muted, true);

      audio.dispose();
      audio.playBgm("bgm_after_dispose");
      const disposedSnap = audio.getSnapshot();
      assert.equal(disposedSnap.disposed, true);
      assert.equal(disposedSnap.activeBgmId, null);
    },
  },
  {
    name: "accessibility preferences map lowEndMode to low_end_mobile budget profile",
    run: () => {
      const lowEndPrefs = normalizeAccessibilityPreferences({
        reducedMotion: true,
        highContrastUi: true,
        textScale: 1.3,
        lowEndMode: true,
      });

      assert.equal(lowEndPrefs.textScale, 1.3);
      assert.equal(lowEndPrefs.reducedMotion, true);
      assert.equal(
        selectPerformanceProfileForPreferences(lowEndPrefs),
        "low_end_mobile",
      );

      const standardPrefs = normalizeAccessibilityPreferences({
        lowEndMode: false,
      });
      assert.equal(
        selectPerformanceProfileForPreferences(standardPrefs),
        "standard_browser",
      );
    },
  },
  {
    name: "legacy v0 save migrates cleanly to SaveDocumentV1 with M4/M5 defaults hydrated",
    run: () => {
      const legacyV0 = JSON.stringify({
        namespace: SAVE_NAMESPACE,
        schemaVersion: 0,
        slotId: "slot_legacy",
        savedAtIso: "2026-12-23T00:00:00.000Z",
        clockMinutes: 540,
      });

      const result = deserializeAndMigrateSave(legacyV0, {
        0: (raw) => ({
          namespace: raw.namespace,
          schemaVersion: 1,
          slotId: raw.slotId,
          savedAtIso: raw.savedAtIso,
          simulation: {
            clock: {
              totalGameMinutes: raw.clockMinutes,
              fractionalRealMs: 0,
              paused: false,
              speedMultiplier: 1,
            },
            cashCents: 2000,
            activePlaceId: "place_home",
            activeViewId: "view_home_bedroom",
          },
        }),
      });

      assert.equal(result.ok, true);
      if (result.ok) {
        assert.equal(result.migratedFromVersion, 0);
        assert.ok((result.save.simulation.itemInstances?.length ?? 0) > 0);
        assert.ok((result.save.simulation.relationships?.length ?? 0) > 0);
        assert.ok(result.save.simulation.protagonist !== undefined);
      }
    },
  },
];
