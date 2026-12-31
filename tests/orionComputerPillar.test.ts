import {
  advanceCourierAndMailboxClock,
  collectParcelFromMailbox,
  computeBusinessDayCourierEta,
  countUnreadMailboxItems,
  createInitialHallwayMailboxState,
  getByteAndCircuitShopStatus,
  markMailboxLetterRead,
  placeOnlineHardwareOrder,
} from "../src/computer/courierAndMailbox";
import {
  computeTotalRamMb,
  createHomeStarterHardware,
  createLibraryTerminalHardware,
  ejectInsertedDiscFromPc,
  installHardwarePartIntoPc,
} from "../src/computer/hardwareSystem";
import {
  buyGoldNetGrams,
  createInitialInternetWorldState,
  searchFindIt,
  sellGoldNetGrams,
} from "../src/computer/internet2005";
import {
  advanceOrionDownloads,
  checkOrionSoftwareCompatibility,
  computeOrionPerformanceProfile,
  computeOrionRamStats,
  createInitialOrionOsState,
  enqueueOrionDownload,
  executeOrionTerminalCommand,
  extractZipArchiveInVfs,
  performOrionOsUpgradeFromDisc,
  recordCachedUrl,
  runOrionSoftwareInstaller,
  runSafeSweepCleanup,
  saveTextFileToVfs,
  uninstallOrionSoftware,
} from "../src/computer/orionSoftwareSuite";
import {
  addPulseBuddyByHandle,
  advancePulseWorldClock,
  createInitialPulseRuntimeState,
  getChoicesForPulseBuddy,
  isBuddyCurrentlyTyping,
  postPulseRoomChoice,
  registerAndSignInPulseAccount,
  sendAuthoredPulseChoice,
  signOutPulseTerminal,
} from "../src/computer/pulseRuntime";
import { getClockParts } from "../src/simulation/clock/worldClock";
import { assertEqual, assertTrue, type TestCase } from "./assert";

function findGameMinuteForWeekday(
  targetWeekday: string,
  minuteOfDay: number,
): number {
  for (let dayOffset = 0; dayOffset < 14; dayOffset += 1) {
    const candidate = dayOffset * 1440 + minuteOfDay;
    if (getClockParts(candidate).weekday === targetWeekday) {
      return candidate;
    }
  }
  throw new Error(`Could not find weekday ${targetWeekday}`);
}

export const tests: readonly TestCase[] = [
  {
    name: "modular PC hardware enforces power-off safety, RAM slot limits, and hot disc insertion",
    run: () => {
      const starter = createHomeStarterHardware();
      assertEqual(computeTotalRamMb(starter), 256, "starter RAM should be 256 MB");
      assertEqual(starter.motherboard.ramSlots, 2, "starter board has 2 RAM slots");

      // Power-on safety lock blocks internal RAM installation
      const blocked = installHardwarePartIntoPc(starter, "hw_ram_512", "on");
      assertEqual(blocked.ok, false, "RAM install while PC is ON must fail");
      if (!blocked.ok) {
        assertEqual(blocked.error, "pc_must_be_powered_off", "expected power-off error");
      }

      // Discs CAN be inserted while powered on
      const discIn = installHardwarePartIntoPc(starter, "hw_disc_orion60", "on");
      assertEqual(discIn.ok, true, "OS CD insertion should work while powered on");
      if (!discIn.ok) throw new Error("unexpected");
      assertEqual(discIn.hardware.insertedDisc?.partId, "hw_disc_orion60");

      const ejected = ejectInsertedDiscFromPc(discIn.hardware);
      assertEqual(ejected.ejectedPartId, "hw_disc_orion60");
      assertEqual(ejected.hardware.insertedDisc, null);

      // Powering off allows seating 512 MB stick into empty Slot #2 -> 768 MB total
      const ramAdded = installHardwarePartIntoPc(ejected.hardware, "hw_ram_512", "off");
      assertEqual(ramAdded.ok, true, "512 MB stick should install when powered off");
      if (!ramAdded.ok) throw new Error("unexpected");
      assertEqual(computeTotalRamMb(ramAdded.hardware), 768, "256 + 512 should equal 768 MB");
      assertEqual(ramAdded.returnedPartId, null, "empty slot returns no replaced part");

      // Installing a third stick without choosing a slot fails because 2 slots are full
      const slotsFull = installHardwarePartIntoPc(ramAdded.hardware, "hw_ram_512", "off");
      assertEqual(slotsFull.ok, false, "3rd stick without slot replacement should fail");
      if (!slotsFull.ok) {
        assertEqual(slotsFull.error, "ram_slots_full");
      }

      // Replacing Slot #0 (256 MB) with 512 MB returns old 256 MB stick and reaches 1024 MB
      const replaced = installHardwarePartIntoPc(ramAdded.hardware, "hw_ram_512", "off", 0);
      assertEqual(replaced.ok, true, "replacing slot 0 should succeed");
      if (!replaced.ok) throw new Error("unexpected");
      assertEqual(replaced.returnedPartId, "hw_ram_256", "replaced 256 MB stick returned");
      assertEqual(computeTotalRamMb(replaced.hardware), 1024, "512 + 512 = 1024 MB");
    },
  },
  {
    name: "business-day courier schedule, hallway mailbox parcels, letters, and Byte & Circuit hours",
    run: () => {
      const mondayMorning = findGameMinuteForWeekday("Monday", 600); // Mon 10:00
      const mondayLate = findGameMinuteForWeekday("Monday", 1050); // Mon 17:30 (past 16:00 cutoff)
      const sundayNoon = findGameMinuteForWeekday("Sunday", 720); // Sun 12:00

      // Walk-in Byte & Circuit hours: Mon-Sat 10:00-20:00, closed Sunday & night
      assertEqual(getByteAndCircuitShopStatus(mondayMorning).isOpen, true);
      assertEqual(getByteAndCircuitShopStatus(sundayNoon).isOpen, false);
      assertEqual(
        getByteAndCircuitShopStatus(findGameMinuteForWeekday("Tuesday", 1260)).isOpen,
        false,
      );

      // TechMart Mon 10:00 -> same-day courier 3-5 hours later (never instant!)
      const tmSameDay = computeBusinessDayCourierEta(mondayMorning, "techmart", 1);
      assertTrue(tmSameDay.etaGameMinute >= mondayMorning + 180, "same-day courier must take >= 3h");
      assertEqual(
        getClockParts(tmSameDay.etaGameMinute).dayNumber,
        getClockParts(mondayMorning).dayNumber,
        "Mon 10:00 TechMart order arrives same day",
      );

      // TechMart ordered after 16:00 or Sunday rolls to next business day (never Sunday!)
      const tmEvening = computeBusinessDayCourierEta(mondayLate, "techmart", 2);
      assertTrue(
        getClockParts(tmEvening.etaGameMinute).dayNumber > getClockParts(mondayLate).dayNumber,
        "post-cutoff order rolls to next business day",
      );
      const tmSunday = computeBusinessDayCourierEta(sundayNoon, "techmart", 3);
      assertEqual(
        getClockParts(tmSunday.etaGameMinute).weekday,
        "Monday",
        "Sunday order delivers on Monday",
      );

      // BidBay takes +1 extra business day vs same-day TechMart
      const bbMorning = computeBusinessDayCourierEta(mondayMorning, "bidbay", 4);
      assertTrue(
        getClockParts(bbMorning.etaGameMinute).dayNumber >=
          getClockParts(mondayMorning).dayNumber + 1,
        "BidBay always takes at least +1 business day",
      );

      // End-to-end mailbox parcel delivery & collection + scheduled crush letters
      let mailbox = createInitialHallwayMailboxState();
      const placed = placeOnlineHardwareOrder(mailbox, {
        seller: "techmart",
        partId: "hw_ram_512",
        priceCents: 5600,
        placedGameMinute: mondayMorning,
      });
      mailbox = placed.state;
      assertEqual(mailbox.orders.length, 1);
      assertEqual(mailbox.parcels.length, 0, "no instant parcel on purchase");

      // Advance past ETA -> parcel lands in hallway mailbox
      const afterEta = advanceCourierAndMailboxClock(mailbox, placed.order.etaGameMinute + 5);
      mailbox = afterEta.state;
      assertEqual(afterEta.newlyDeliveredParcels.length, 1, "parcel delivered at ETA");
      assertEqual(mailbox.parcels[0].collected, false);

      const collected = collectParcelFromMailbox(mailbox, mailbox.parcels[0].parcelId);
      assertTrue(collected.collectedParcel !== null, "parcel collection succeeds");
      mailbox = collected.state;
      assertEqual(mailbox.orders[0].status, "collected");

      // Advance to Day 5 noon -> Day 2 friend note, Day 3 anonymous crush letter, Day 5 signed crush letter arrive
      const day5Noon = 4 * 1440 + 780;
      const letterTick = advanceCourierAndMailboxClock(mailbox, day5Noon);
      mailbox = letterTick.state;
      assertTrue(
        mailbox.letters.some((l) => l.kind === "anonymous_crush" && l.anonymous),
        "anonymous crush letter should arrive in hallway mailbox",
      );
      assertTrue(
        mailbox.letters.some((l) => l.kind === "signed_crush" && !l.anonymous),
        "signed crush letter should arrive in hallway mailbox",
      );

      const firstUnread = mailbox.letters.find((l) => !l.read)!;
      const beforeUnread = countUnreadMailboxItems(mailbox).unreadLetters;
      mailbox = markMailboxLetterRead(mailbox, firstUnread.letterId);
      assertEqual(countUnreadMailboxItems(mailbox).unreadLetters, beforeUnread - 1);
    },
  },
  {
    name: "Orion OS Pulse install gate, WeatherBuddy toolbar trap + SafeSweep, PhotoBox hardware gate, and Terminal",
    run: () => {
      let homeOs = createInitialOrionOsState(
        "terminal_home_desk",
        "Room 206 Orion PC",
        "personal",
        "orion50",
        createHomeStarterHardware(),
      );
      const libOs = createInitialOrionOsState(
        "terminal_school_library",
        "Ridge Library PC",
        "public",
        "orion48",
        createLibraryTerminalHardware(),
      );

      // Home PC starts WITHOUT Pulse Messenger; Library PC has Pulse 5.2 pre-installed
      assertEqual(homeOs.installed.soft_pulse_5, undefined, "Home PC starts without Pulse");
      assertTrue(Boolean(libOs.installed.soft_pulse_5), "Library PC starts with Pulse 5.2");

      // Connect dial-up, download pulse_5_2_setup.exe, install via Installer Wizard
      homeOs = { ...homeOs, networkConnected: true };
      const enq = enqueueOrionDownload(homeOs, {
        fileName: "pulse_5_2_setup.exe",
        fileKind: "installer",
        totalBytes: 2_520_000,
        softwareId: "soft_pulse_5",
        currentGameMinute: 600,
      });
      homeOs = enq.os;
      const dlDone = advanceOrionDownloads(homeOs, 10, 610, 1);
      homeOs = dlDone.os;
      assertEqual(dlDone.completedFiles.includes("pulse_5_2_setup.exe"), true);
      assertTrue(
        homeOs.vfs.some((n) => n.path === "C:/Downloads/pulse_5_2_setup.exe"),
        "Pulse installer written to C:/Downloads",
      );

      const pulseInstall = runOrionSoftwareInstaller(
        homeOs,
        "soft_pulse_5",
        {
          desktopShortcut: true,
          launchAtStartup: false,
          includeBundledToolbar: false,
          setHijackedHomepage: false,
        },
        611,
        1,
      );
      assertEqual(pulseInstall.ok, true);
      homeOs = pulseInstall.os;
      assertTrue(Boolean(homeOs.installed.soft_pulse_5), "Pulse 5.2 is now installed");

      // WeatherBuddy Recommended trap installs SearchMate Toolbar (+28 MB RAM) & hijacks homepage
      const ramBefore = computeOrionRamStats(homeOs, ["app_voyager"]).appsUsedMb;
      const wbTrap = runOrionSoftwareInstaller(
        homeOs,
        "soft_weatherbuddy",
        {
          desktopShortcut: true,
          launchAtStartup: true,
          includeBundledToolbar: true,
          setHijackedHomepage: true,
        },
        612,
        1,
      );
      assertEqual(wbTrap.ok, true);
      homeOs = wbTrap.os;
      assertEqual(homeOs.searchMateToolbarInstalled, true);
      assertEqual(homeOs.browserHomepage, "findit.local/searchmate-promo");
      assertEqual(
        computeOrionRamStats(homeOs, ["app_voyager"]).appsUsedMb,
        ramBefore + 28,
        "SearchMate toolbar consumes 28 MB RAM",
      );

      // SafeSweep removes SearchMate & restores homepage
      const cleaned = runSafeSweepCleanup(homeOs);
      homeOs = cleaned.os;
      assertEqual(homeOs.searchMateToolbarInstalled, false);
      assertEqual(homeOs.browserHomepage, "findit.local");
      assertTrue(cleaned.removedCount >= 2);

      // PhotoBox 3.0 fails compatibility on Orion 5.0 + 256 MB RAM
      const pbBefore = checkOrionSoftwareCompatibility(homeOs, "soft_photobox");
      assertTrue(pbBefore.length >= 2, "PhotoBox should fail OS and RAM checks on starter PC");

      // Upgrade hardware to 768 MB RAM + insert Orion 6.0 CD -> upgrade OS -> PhotoBox passes!
      const ramUp = installHardwarePartIntoPc(homeOs.hardware, "hw_ram_512", "off");
      if (!ramUp.ok) throw new Error("expected RAM upgrade");
      const discUp = installHardwarePartIntoPc(ramUp.hardware, "hw_disc_orion60", "on");
      if (!discUp.ok) throw new Error("expected Orion 6.0 CD insert");
      homeOs = { ...homeOs, hardware: discUp.hardware };

      const osUp = performOrionOsUpgradeFromDisc(homeOs);
      assertEqual(osUp.ok, true, "Orion 6.0 CD upgrade succeeds with 768 MB RAM");
      homeOs = osUp.os;
      assertEqual(homeOs.osId, "orion60");
      assertEqual(
        checkOrionSoftwareCompatibility(homeOs, "soft_photobox").length,
        0,
        "PhotoBox 3.0 passes all checks on Orion 6.0 + 768 MB RAM",
      );

      // Portable ZipMate .zip extraction marks portable = true and Terminal commands work
      homeOs = {
        ...homeOs,
        vfs: [
          ...homeOs.vfs,
          {
            path: "C:/Downloads/zipmate_4_0_portable.zip",
            parentPath: "C:/Downloads",
            name: "zipmate_4_0_portable.zip",
            kind: "archive",
            sizeBytes: 1_100_000,
            trashed: false,
            createdDay: 1,
            archivePayload: [
              {
                name: "zipmate_portable.exe",
                kind: "portable_exe",
                sizeBytes: 980_000,
                softwareId: "soft_zipmate",
              },
            ],
          },
        ],
      };
      const unzipRes = extractZipArchiveInVfs(
        homeOs,
        "C:/Downloads/zipmate_4_0_portable.zip",
        1,
        620,
      );
      assertEqual(unzipRes.ok, true);
      homeOs = unzipRes.os;
      assertEqual(homeOs.installed.soft_zipmate?.portable, true, "portable ZIP sets portable flag");

      // Uninstall Pulse works cleanly
      const uninst = uninstallOrionSoftware(homeOs, "soft_pulse_5");
      assertEqual(uninst.ok, true);
      homeOs = uninst.os;
      assertEqual(homeOs.installed.soft_pulse_5, undefined);

      // Terminal commands: cd, dir, sysinfo, ipconfig, ping
      const cdRes = executeOrionTerminalCommand(homeOs, "C:", "cd Documents", 1, 625);
      assertEqual(cdRes.nextCwd, "C:/Documents");
      const dirRes = executeOrionTerminalCommand(homeOs, cdRes.nextCwd, "dir", 1, 625);
      assertTrue(dirRes.lines.some((l) => l.includes("rent_and_budget.txt")));
      const sysRes = executeOrionTerminalCommand(homeOs, "C:", "sysinfo", 1, 625);
      assertTrue(sysRes.lines.some((l) => l.includes("768 MB RAM")));
      const pingRes = executeOrionTerminalCommand(homeOs, "C:", "ping nightboard.local", 1, 625);
      assertTrue(pingRes.lines.some((l) => l.includes("Reply from")));
    },
  },
  {
    name: "2005 Internet search + GoldNet ledger + world-time Pulse Messenger replies & typing window",
    run: () => {
      // FindIt search engine
      const pulseHits = searchFindIt("pulse messenger", 1);
      assertTrue(pulseHits.length > 0 && pulseHits[0].url === "pulsechat.local");
      const stormHits = searchFindIt("2003 storm bbs", 1);
      assertTrue(stormHits.some((h) => h.entryId === "idx_old_2003_bbs"));

      // GoldNet buy & sell ledger
      const world = createInitialInternetWorldState();
      const buy = buyGoldNetGrams(world.goldNet, 100, 1);
      assertEqual(buy.next.gramsOwned, 100);
      assertTrue(buy.costCents > 0);
      const sell = sellGoldNetGrams(buy.next, 50, 2);
      assertEqual(sell.next.gramsOwned, 50);
      assertTrue(sell.proceedsCents > 0);
      assertEqual(sell.next.ledger.length, 2);

      // Pulse Messenger account registration, authored choice -> world-time typing -> reply delivery
      let pulse = createInitialPulseRuntimeState();
      pulse = registerAndSignInPulseAccount(pulse, "terminal_home_desk", "Cedar206", "Alex");
      assertEqual(pulse.account.registered, true);
      assertEqual(pulse.account.handle, "cedar206");
      assertEqual(pulse.signedInByTerminalId.terminal_home_desk, true);

      // Choose Roxy's first authored option (unlocks @nightowl_t!) at Mon 20:00 (evening online)
      const eveningMinute = findGameMinuteForWeekday("Monday", 1200);
      const roxyChoices = getChoicesForPulseBuddy("rx_radio05", 0);
      assertTrue(roxyChoices.length >= 1);
      const chosen = roxyChoices[0];

      const sent = sendAuthoredPulseChoice(
        pulse,
        "rx_radio05",
        chosen,
        eveningMinute,
        "place_home",
      );
      assertEqual(sent.ok, true);
      pulse = sent.state;
      const pending = pulse.threads.rx_radio05.pendingReply;
      assertTrue(pending !== null, "reply must be queued in world time, not instant");
      if (!pending) throw new Error("unexpected");

      // Typing indicator activates in final minute before dueAtGameMinute
      assertEqual(
        isBuddyCurrentlyTyping(pulse.threads.rx_radio05, pending.typingStartsAtGameMinute),
        true,
        "typing indicator should be active during typing lead window",
      );

      // Advance world clock while Pulse is CLOSED -> reply still delivers & increments unread + unlocks buddy!
      const ticked = advancePulseWorldClock(pulse, pending.dueAtGameMinute, false);
      assertEqual(ticked.deliveredCount, 1);
      pulse = ticked.state;
      assertEqual(pulse.threads.rx_radio05.pendingReply, null);
      assertTrue(pulse.threads.rx_radio05.unreadCount >= 1);
      if (chosen.unlocksBuddyHandle) {
        assertTrue(
          pulse.addedBuddyHandles.includes(chosen.unlocksBuddyHandle),
          "reply should unlock referenced buddy handle",
        );
      }

      // Add buddy manually by handle and post in chat room
      const addRes = addPulseBuddyByHandle(pulse, "@film35_211");
      assertEqual(addRes.ok, true);
      pulse = addRes.state;
      assertTrue(pulse.addedBuddyHandles.includes("film35_211"));

      const roomBefore = pulse.rooms[0].messages.length;
      pulse = postPulseRoomChoice(
        pulse,
        pulse.rooms[0].roomId,
        pulse.rooms[0].choices[0].choiceId,
        eveningMinute + 5,
      );
      assertEqual(pulse.rooms[0].messages.length, roomBefore + 2);

      // Public terminal sign-out clears session cleanly
      pulse = registerAndSignInPulseAccount(pulse, "terminal_school_library", "cedar206", "Alex");
      assertEqual(pulse.signedInByTerminalId.terminal_school_library, true);
      pulse = signOutPulseTerminal(pulse, "terminal_school_library");
      assertEqual(pulse.signedInByTerminalId.terminal_school_library, false);
    },
  },
  {
    name: "hardware performance simulation differentiates starter 56k PC, Library T1 PC, upgraded rig, and cache/save",
    run: () => {
      const starterOs = createInitialOrionOsState(
        "terminal_home_desk",
        "Room 206 Orion PC",
        "personal",
        "orion50",
        createHomeStarterHardware(),
      );
      const libraryOs = createInitialOrionOsState(
        "terminal_school_library",
        "Ridge Library PC",
        "public",
        "orion48",
        createLibraryTerminalHardware(),
      );

      // Build an upgraded rig (Pentium 4 + 768 MB RAM + 7200 RPM HDD + Cable 1M)
      let upHw = starterOs.hardware;
      const r1 = installHardwarePartIntoPc(upHw, "hw_ram_512", "off");
      if (!r1.ok) throw new Error("expected ram upgrade");
      upHw = r1.hardware;
      const r2 = installHardwarePartIntoPc(upHw, "hw_cpu_p4_28", "off");
      if (!r2.ok) throw new Error("expected cpu upgrade");
      upHw = r2.hardware;
      const r3 = installHardwarePartIntoPc(upHw, "hw_hdd_80gb", "off");
      if (!r3.ok) throw new Error("expected hdd upgrade");
      upHw = r3.hardware;
      const r4 = installHardwarePartIntoPc(upHw, "hw_net_dsl_1m", "off");
      if (!r4.ok) throw new Error("expected network upgrade");
      upHw = r4.hardware;

      const upgradedOs = {
        ...starterOs,
        osId: "orion60" as const,
        hardware: upHw,
      };

      const starterPerf = computeOrionPerformanceProfile(starterOs, ["app_voyager"]);
      const libraryPerf = computeOrionPerformanceProfile(libraryOs, ["app_voyager"]);
      const upgradedPerf = computeOrionPerformanceProfile(upgradedOs, ["app_voyager"]);

      assertTrue(
        starterPerf.bootDurationMs > upgradedPerf.bootDurationMs + 700,
        "Starter Celeron/5400RPM PC must boot noticeably slower than upgraded P4/7200RPM rig",
      );
      assertTrue(
        starterPerf.appLaunchDelayMs > upgradedPerf.appLaunchDelayMs + 150,
        "Starter PC must launch apps slower than upgraded rig",
      );
      assertTrue(
        starterPerf.pageLoadTotalMs > libraryPerf.pageLoadTotalMs * 5,
        "56k dial-up page loads must be dramatically slower than Campus T1 LAN",
      );
      assertTrue(
        upgradedPerf.pageLoadTotalMs < starterPerf.pageLoadTotalMs / 4,
        "Cable 1 Mbps must be dramatically faster than 56k dial-up",
      );
      assertTrue(
        starterPerf.pageLoadCachedMs < starterPerf.pageLoadTotalMs / 4,
        "Cached page revisit must be much faster than uncached 56k page load",
      );
      assertEqual(upgradedPerf.speedTierLabel, "Upgraded Power Rig");
      assertEqual(libraryPerf.speedTierLabel, "Campus Workstation");

      // Heavy multitasking + adware increases launch latency and triggers RAM swapping pressure
      const loadedStarter = computeOrionPerformanceProfile(
        { ...starterOs, searchMateToolbarInstalled: true },
        ["app_voyager", "app_explorer", "app_mailbox", "app_terminal", "app_photobox", "app_zipmate"],
      );
      assertTrue(
        loadedStarter.appLaunchDelayMs > starterPerf.appLaunchDelayMs + 300,
        "RAM pressure + adware must visibly slow down app launches",
      );

      // URL cache and Save Page to C:/Documents work cleanly
      const cached = recordCachedUrl(starterOs, "NightBoard.local/");
      assertEqual(cached.cachedUrls.includes("nightboard.local"), true);
      const saved = saveTextFileToVfs(
        cached,
        "C:/Documents",
        "nightboard_day1.txt",
        "Saved thread archive",
        1,
      );
      assertTrue(
        saved.vfs.some((n) => n.path === "C:/Documents/nightboard_day1.txt" && !n.trashed),
        "Saved page snapshot should exist in C:/Documents",
      );
    },
  },
];
