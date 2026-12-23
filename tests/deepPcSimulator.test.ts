import assert from "node:assert/strict";

import {
  OS_GENERATION_ORDER,
  getOsProfile,
  listAvailableOsReleasesForYear,
} from "../src/computer/osGenerations";
import {
  INITIAL_SOFTWARE_CATALOG,
  applyDownloadBytesToTerminal,
  canPlayerAccessTerminal,
  checkSoftwareCompatibility,
  computeTerminalResourceSnapshot,
  createInitialWorldTerminals,
  installSoftwareOnTerminal,
  launchSoftwareProcess,
  loginOnlineAccountOnTerminal,
  logoutOnlineAccountOnTerminal,
  queueDownloadJob,
  upgradeTerminalOs,
} from "../src/computer/pcSimulator";
import {
  advanceProgressivePageLoad,
  allocateSharedBandwidth,
  beginProgressivePageLoad,
  type InWorldWebPageSpec,
} from "../src/computer/progressiveInternet";

export const tests = [
  {
    name: "Multi-OS generations unlock by world year and enforce RAM upgrades",
    run() {
      assert.equal(OS_GENERATION_ORDER.length, 4);
      const releases2005 = listAvailableOsReleasesForYear(2005);
      assert.deepEqual(
        releases2005.map((r) => r.osId),
        ["orion48", "orion50"],
      );

      const terminals = createInitialWorldTerminals();
      const homePc = terminals.terminal_home_desk;
      assert.equal(homePc.hardware.osId, "orion50");

      // Upgrading to Orion 6.0 fails on 256 MB RAM
      const failedUpgrade = upgradeTerminalOs(homePc, "orion60");
      assert.equal(failedUpgrade.ok, false);
      if (!failedUpgrade.ok) {
        assert.ok(failedUpgrade.error.includes("ram"));
      }

      // After upgrading RAM to 512 MB, Orion 6.0 upgrade succeeds
      const upgradedRamPc = {
        ...homePc,
        hardware: { ...homePc.hardware, ramMb: 512 },
      };
      const okUpgrade = upgradeTerminalOs(upgradedRamPc, "orion60");
      assert.equal(okUpgrade.ok, true);
      if (okUpgrade.ok) {
        assert.equal(okUpgrade.value.hardware.osId, "orion60");
        assert.equal(
          getOsProfile(okUpgrade.value.hardware.osId).soundSchemeId,
          "orion60",
        );
      }
    },
  },
  {
    name: "Physical Proximity Law gates terminal access and isolates local vs public machines",
    run() {
      const terminals = createInitialWorldTerminals();
      const homePc = terminals.terminal_home_desk;
      const libraryPc = terminals.terminal_school_library;

      // Cannot magically open Home PC from School or Bedroom without desk focus
      assert.equal(
        canPlayerAccessTerminal(homePc, "place_school", "station_school_library_pc"),
        false,
      );
      assert.equal(canPlayerAccessTerminal(homePc, "place_home", null), false);
      assert.equal(
        canPlayerAccessTerminal(homePc, "place_home", "station_home_desk"),
        true,
      );

      // Library PC starts logged out; player can log into online accounts and log out
      assert.equal(libraryPc.accountSession.activeAccountHandle, null);
      const loggedIn = loginOnlineAccountOnTerminal(
        libraryPc,
        "senior_2005",
        ["service_away_messenger", "service_hometown_mail"],
        true,
      );
      assert.equal(loggedIn.accountSession.activeAccountHandle, "senior_2005");
      // Public machines never remember credentials
      assert.equal(loggedIn.accountSession.rememberedOnDevice, false);

      const loggedOut = logoutOnlineAccountOnTerminal(loggedIn);
      assert.equal(loggedOut.accountSession.activeAccountHandle, null);
    },
  },
  {
    name: "Software registry enforces OS/RAM/dependency chains and process memory/pagefile simulation",
    run() {
      const terminals = createInitialWorldTerminals();
      const homePc = terminals.terminal_home_desk;

      const nav3 = INITIAL_SOFTWARE_CATALOG.find(
        (s) => s.softwareId === "soft_net_navigator_3",
      );
      const pixelStudio = INITIAL_SOFTWARE_CATALOG.find(
        (s) => s.softwareId === "soft_pixel_studio",
      );
      assert.ok(nav3 && pixelStudio);

      // NetNavigator 3 requires Orion 6.0 + 512 MB RAM
      const nav3Failures = checkSoftwareCompatibility(nav3, homePc);
      assert.ok(nav3Failures.includes("os"));
      assert.ok(nav3Failures.includes("ram"));

      // PixelForge Studio installs on 256 MB Orion 5.0 and pushes RAM into pagefile when running alongside browser
      const installed = installSoftwareOnTerminal(homePc, pixelStudio, 10);
      assert.equal(installed.ok, true);
      if (!installed.ok) return;

      const p1 = launchSoftwareProcess(
        installed.value,
        "soft_net_navigator_2",
        11,
      );
      assert.equal(p1.ok, true);
      if (!p1.ok) return;

      const p2 = launchSoftwareProcess(p1.value, "soft_pixel_studio", 12);
      assert.equal(p2.ok, true);
      if (!p2.ok) return;

      const snapshot = computeTerminalResourceSnapshot(p2.value);
      assert.ok(snapshot.pagefileUsedMb > 0);
      assert.equal(snapshot.activeBottleneck, "memory");
    },
  },
  {
    name: "Shared bandwidth allocator prioritizes interactive web pages over background downloads and writes completed VFS files",
    run() {
      const terminals = createInitialWorldTerminals();
      let homePc = terminals.terminal_home_desk;

      homePc = queueDownloadJob(homePc, {
        softwareId: "soft_study_flash",
        fileName: "SeniorPrepSetup.exe",
        totalBytes: 600_000,
        currentGameMinute: 100,
      });

      const page: InWorldWebPageSpec = {
        url: "http://hometown.local/forum",
        title: "Hometown Forum",
        minBrowserMajor: 2,
        textBytes: 120_000,
        assetBytes: 200_000,
      };

      const cache = new Set<string>();
      let load = beginProgressivePageLoad(homePc, page, cache);
      assert.equal(load.status, "loading_text");

      // Tick 1 game minute on 56k dial-up (420,000 bytes/min):
      // Interactive text (120k) + assets (200k) get priority, remaining 100k goes to background download
      const alloc = allocateSharedBandwidth(
        [
          {
            demandId: "page_text",
            channel: "interactive_page_text",
            remainingBytes: page.textBytes,
          },
          {
            demandId: "page_assets",
            channel: "page_asset",
            remainingBytes: page.assetBytes,
          },
          {
            demandId: "dl_1",
            channel: "download_job",
            remainingBytes: 600_000,
          },
        ],
        homePc.hardware.connectionTierId,
        1,
      );

      assert.equal(alloc.allocatedByDemandId.page_text, 120_000);
      assert.equal(alloc.allocatedByDemandId.page_assets, 200_000);
      assert.equal(alloc.allocatedByDemandId.dl_1, 100_000);

      load = advanceProgressivePageLoad(
        load,
        page,
        alloc.allocatedByDemandId.page_text ?? 0,
        alloc.allocatedByDemandId.page_assets ?? 0,
      );
      assert.equal(load.status, "complete");

      homePc = applyDownloadBytesToTerminal(
        homePc,
        { dl_1: alloc.allocatedByDemandId.dl_1 ?? 0 },
        101,
      );
      assert.equal(homePc.downloads.dl_1.status, "downloading");

      // Tick 2 more minutes -> download completes and writes file to drive_c/downloads
      homePc = applyDownloadBytesToTerminal(homePc, { dl_1: 500_000 }, 103);
      assert.equal(homePc.downloads.dl_1.status, "completed");
      assert.ok(homePc.vfs.entries["drive_c/downloads/seniorprepsetup_exe"]);

      // Modern v3 page is blocked on NetNavigator 2.x
      const modernPage: InWorldWebPageSpec = {
        url: "http://streamwave.local/portal",
        title: "StreamWave 2006",
        minBrowserMajor: 3,
        textBytes: 100_000,
        assetBytes: 500_000,
      };
      const blocked = beginProgressivePageLoad(homePc, modernPage, cache);
      assert.equal(blocked.status, "incompatible_browser");
    },
  },
];
