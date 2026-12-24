import assert from "node:assert/strict";

import {
  advancePcFleetClock,
  beginPageLoadInFleet,
  connectTerminalNetwork,
  createInitialPcFleetState,
  installSoftwareInFleet,
  launchSoftwareInFleet,
  loginTerminalAccount,
  logoutTerminalAccount,
  queueDownloadInFleet,
  resolveTerminalIdForFocus,
  stopProcessInFleet,
} from "../src/computer/pcFleetController";
import { computeTerminalResourceSnapshot } from "../src/computer/pcSimulator";

export const tests = [
  {
    name: "PcFleetController maps physical focus targets to isolated terminals with era-accurate OS and network defaults",
    run() {
      assert.equal(
        resolveTerminalIdForFocus("focus_home_desk"),
        "terminal_home_desk",
      );
      assert.equal(
        resolveTerminalIdForFocus("focus_school_library_pc"),
        "terminal_school_library",
      );
      assert.equal(resolveTerminalIdForFocus("focus_school_desk"), null);

      const fleet = createInitialPcFleetState(450);
      // Home PC is 56k Dial-Up (starts offline until player dials up)
      assert.equal(fleet.connectedByTerminalId.terminal_home_desk, false);
      assert.equal(fleet.terminals.terminal_home_desk.hardware.osId, "orion50");

      // Campus Library PC is always-on Campus T1 LAN running OrionOS 4.8
      assert.equal(fleet.connectedByTerminalId.terminal_school_library, true);
      assert.equal(
        fleet.terminals.terminal_school_library.hardware.osId,
        "orion48",
      );
      assert.equal(
        fleet.terminals.terminal_school_library.accountSession
          .activeAccountHandle,
        null,
      );
    },
  },
  {
    name: "Background 56k dial-up downloads progress over game clock and write files to VFS even while away",
    run() {
      let fleet = createInitialPcFleetState(450);
      fleet = connectTerminalNetwork(fleet, "terminal_home_desk");
      fleet = queueDownloadInFleet(
        fleet,
        "terminal_home_desk",
        "soft_study_flash",
        450,
      );

      // 4.2 MB over 56k (420 KB/min) takes 10 game minutes
      fleet = advancePcFleetClock(fleet, 455);
      const midJob = Object.values(
        fleet.terminals.terminal_home_desk.downloads,
      )[0];
      assert.equal(midJob.status, "downloading");
      assert.ok(midJob.downloadedBytes > 0 && midJob.downloadedBytes < midJob.totalBytes);

      fleet = advancePcFleetClock(fleet, 462);
      const doneJob = Object.values(
        fleet.terminals.terminal_home_desk.downloads,
      )[0];
      assert.equal(doneJob.status, "completed");
      assert.ok(
        fleet.terminals.terminal_home_desk.vfs.entries[doneJob.targetVfsPath],
      );
    },
  },
  {
    name: "Public Library terminal login/logout never remembers credentials on device",
    run() {
      let fleet = createInitialPcFleetState(450);
      fleet = loginTerminalAccount(
        fleet,
        "terminal_school_library",
        "senior_2005",
      );
      assert.equal(
        fleet.terminals.terminal_school_library.accountSession
          .activeAccountHandle,
        "senior_2005",
      );
      assert.equal(
        fleet.terminals.terminal_school_library.accountSession
          .rememberedOnDevice,
        false,
      );

      fleet = logoutTerminalAccount(fleet, "terminal_school_library");
      assert.equal(
        fleet.terminals.terminal_school_library.accountSession
          .activeAccountHandle,
        null,
      );
    },
  },
  {
    name: "Progressive browser requires network connection, loads over game minutes, and caches per terminal",
    run() {
      let fleet = createInitialPcFleetState(450);
      // Offline attempt on Home PC
      fleet = beginPageLoadInFleet(
        fleet,
        "terminal_home_desk",
        "http://hometown.local/campus",
      );
      assert.equal(fleet.activePageLoadByTerminalId.terminal_home_desk, null);

      // Connect and load on Home PC
      fleet = connectTerminalNetwork(fleet, "terminal_home_desk");
      fleet = beginPageLoadInFleet(
        fleet,
        "terminal_home_desk",
        "http://hometown.local/campus",
      );
      assert.equal(
        fleet.activePageLoadByTerminalId.terminal_home_desk?.status,
        "loading_text",
      );

      fleet = advancePcFleetClock(fleet, 452);
      assert.equal(
        fleet.activePageLoadByTerminalId.terminal_home_desk?.status,
        "complete",
      );
      assert.ok(
        fleet.cachedUrlsByTerminalId.terminal_home_desk.includes(
          "http://hometown.local/campus",
        ),
      );

      // Second visit is an instant cache hit
      fleet = beginPageLoadInFleet(
        fleet,
        "terminal_home_desk",
        "http://hometown.local/campus",
      );
      assert.equal(
        fleet.activePageLoadByTerminalId.terminal_home_desk?.fromCache,
        true,
      );
    },
  },
  {
    name: "Installing and running software updates real RAM and CPU usage and End Task frees resources",
    run() {
      let fleet = createInitialPcFleetState(450);
      fleet = installSoftwareInFleet(
        fleet,
        "terminal_home_desk",
        "soft_pixel_studio",
        450,
      );
      assert.ok(
        fleet.terminals.terminal_home_desk.installedSoftware.soft_pixel_studio,
      );

      const before = computeTerminalResourceSnapshot(
        fleet.terminals.terminal_home_desk,
      );
      fleet = launchSoftwareInFleet(
        fleet,
        "terminal_home_desk",
        "soft_pixel_studio",
        451,
      );
      const after = computeTerminalResourceSnapshot(
        fleet.terminals.terminal_home_desk,
      );
      assert.ok(after.processRamMb > before.processRamMb);
      assert.ok(after.cpuUtilizationRatio > before.cpuUtilizationRatio);

      const procId = Object.keys(
        fleet.terminals.terminal_home_desk.processes,
      )[0];
      fleet = stopProcessInFleet(fleet, "terminal_home_desk", procId);
      const freed = computeTerminalResourceSnapshot(
        fleet.terminals.terminal_home_desk,
      );
      assert.equal(freed.processRamMb, before.processRamMb);
    },
  },
];
