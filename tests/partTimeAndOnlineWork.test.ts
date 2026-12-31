import assert from "node:assert/strict";

import {
  applyForPartTimeJob,
  createInitialEmploymentState,
  evaluateMissedShiftsOnRollover,
  requestExamShiftPass,
  settleCompletedShift,
} from "../src/activities/employmentSystem";
import { INITIAL_ACTIVITY_CATALOG } from "../src/activities/initialActivityCatalog";
import { generateShiftEncounterPlan } from "../src/activities/shiftEncounterEngine";
import {
  INITIAL_SILHOUETTE_TOWNFOLK,
  listAmbientSilhouettesAtPlace,
  resolveSilhouetteInteraction,
} from "../src/activities/silhouetteTownfolk";
import {
  CARD_MAIL_DELIVERY_MINUTES,
  PAYOUT_CLEARING_MINUTES,
  activateAlderBankCard,
  advanceAlderBankClock,
  applyForAlderBankCard,
  chargeAlderBankCard,
  collectAlderBankCardFromMailbox,
  createInitialAlderBankState,
  depositCashAtAtm,
  enqueueOnlineWorkPayout,
  getTotalPendingCents,
  withdrawCashAtAtm,
} from "../src/computer/alderBank2005";
import {
  BIDBAY_SHIPPING_MINUTES,
  HELPDESK_TICKETS,
  MEDIA_REVIEW_PROMPTS,
  NIGHTBOARD_MOD_TICKETS,
  WEB_COMMISSIONS,
  advanceBidBayDeliveryClock,
  collectBidBayParcelFromMailbox,
  completePhysicalDeskRestoration,
  createInitialOnlineWorkState,
  evaluateBidBayResaleValue,
  evaluateWebCommission,
  getDailyBidBayListings,
  publishNightBoardReview,
  recordWonBidBayAuction,
  resolveBidBayAuctionRound,
  resolveHelpDeskDataAudit,
  resolveHelpDeskProcessRepair,
  resolveNightBoardModTicket,
  sellBidBayFlipItem,
} from "../src/computer/onlineWork2005";
import { SimulationEngine } from "../src/simulation/engine/SimulationEngine";
import {
  deserializeAndMigrateSave,
  serializeSaveDocument,
} from "../src/simulation/persistence/saveContracts";

export const tests = [
  {
    name: "applyForPartTimeJob enforces physical proximity, weekly day limits, and cross-job schedule conflicts",
    run: () => {
      const initial = createInitialEmploymentState();

      // Physical Proximity Law: cannot apply for Lantern & Steam Cafe from Home
      const remoteAttempt = applyForPartTimeJob({
        jobId: "job_starlight_cafe_evening",
        scheduledDays: ["Tuesday", "Thursday"],
        activePlaceId: "place_home",
        dayNumber: 1,
        employment: initial,
      });
      assert.equal(remoteAttempt.ok, false);
      assert.match(remoteAttempt.reason ?? "", /in person/i);

      // Too few days rejected
      const tooFew = applyForPartTimeJob({
        jobId: "job_starlight_cafe_evening",
        scheduledDays: ["Tuesday"],
        activePlaceId: "place_starlight_cafe",
        dayNumber: 1,
        employment: initial,
      });
      assert.equal(tooFew.ok, false);

      // Valid in-person hire at Cafe (16:00-22:00 on Tue/Thu/Sat)
      const hiredCafe = applyForPartTimeJob({
        jobId: "job_starlight_cafe_evening",
        scheduledDays: ["Tuesday", "Thursday", "Saturday"],
        activePlaceId: "place_starlight_cafe",
        dayNumber: 1,
        employment: initial,
      });
      assert.equal(hiredCafe.ok, true);
      assert.equal(
        hiredCafe.employment.records.job_starlight_cafe_evening?.hired,
        true,
      );

      // Market (15:00-19:00) overlaps Cafe (16:00-22:00) on Tuesday -> must reject conflict
      const conflictMarket = applyForPartTimeJob({
        jobId: "job_corner_mart_clerk",
        scheduledDays: ["Monday", "Tuesday"],
        activePlaceId: "place_neighborhood",
        dayNumber: 1,
        employment: hiredCafe.employment,
      });
      assert.equal(conflictMarket.ok, false);
      assert.match(conflictMarket.reason ?? "", /Tuesday overlaps/i);

      // Non-overlapping days at Market (Mon/Wed) succeed
      const hiredMarket = applyForPartTimeJob({
        jobId: "job_corner_mart_clerk",
        scheduledDays: ["Monday", "Wednesday"],
        activePlaceId: "place_neighborhood",
        dayNumber: 1,
        employment: hiredCafe.employment,
      });
      assert.equal(hiredMarket.ok, true);
    },
  },
  {
    name: "settleCompletedShift promotes Career Tiers, scales pay/tips, unlocks Quick Shift, and awards Library study bonus",
    run: () => {
      const libraryJob = INITIAL_ACTIVITY_CATALOG.jobs.find(
        (j) => j.jobId === "job_school_library_aide",
      )!;
      let employment = applyForPartTimeJob({
        jobId: libraryJob.jobId,
        scheduledDays: ["Monday", "Wednesday"],
        activePlaceId: "place_school",
        dayNumber: 1,
        employment: createInitialEmploymentState(),
      }).employment;

      let lastSettlement = settleCompletedShift({
        job: libraryJob,
        employment,
        dayNumber: 1,
        accuracyPercent: 100,
        rawTipsCents: 400,
        extraStudyScore: 4,
        quickShift: false,
      });
      employment = lastSettlement.employment;
      assert.equal(lastSettlement.studyScoreDelta, 14);
      assert.equal(employment.records[libraryJob.jobId]?.tier, 1);

      for (const day of [3, 8]) {
        lastSettlement = settleCompletedShift({
          job: libraryJob,
          employment,
          dayNumber: day,
          accuracyPercent: 95,
          rawTipsCents: 500,
          extraStudyScore: 2,
          quickShift: false,
        });
        employment = lastSettlement.employment;
      }

      assert.equal(lastSettlement.promotedToTier, 2);
      assert.equal(employment.records[libraryJob.jobId]?.tier, 2);
      assert.ok(lastSettlement.streakBonusCents >= 350);
    },
  },
  {
    name: "Exam Study Pass protects Boss Reputation during missed-shift rollover while unexcused misses penalize rep",
    run: () => {
      const hired = applyForPartTimeJob({
        jobId: "job_corner_mart_clerk",
        scheduledDays: ["Monday", "Wednesday"],
        activePlaceId: "place_neighborhood",
        dayNumber: 1,
        employment: createInitialEmploymentState(),
      }).employment;

      const tooEarly = requestExamShiftPass({
        jobId: "job_corner_mart_clerk",
        dayNumber: 1,
        weekday: "Monday",
        daysUntilExam: 5,
        employment: hired,
      });
      assert.equal(tooEarly.ok, false);

      const excused = requestExamShiftPass({
        jobId: "job_corner_mart_clerk",
        dayNumber: 1,
        weekday: "Monday",
        daysUntilExam: 2,
        employment: hired,
      });
      assert.equal(excused.ok, true);

      const rolloverDay2 = evaluateMissedShiftsOnRollover({
        employment: excused.employment,
        currentDayNumber: 2,
        workedJobKeys: [],
      });
      assert.equal(
        rolloverDay2.employment.records.job_corner_mart_clerk?.bossReputation,
        55,
      );
      assert.equal(rolloverDay2.notices.length, 0);

      const rolloverDay4 = evaluateMissedShiftsOnRollover({
        employment: rolloverDay2.employment,
        currentDayNumber: 4,
        workedJobKeys: [],
      });
      assert.equal(
        rolloverDay4.employment.records.job_corner_mart_clerk?.bossReputation,
        43,
      );
      assert.equal(rolloverDay4.notices.length, 1);
    },
  },
  {
    name: "generateShiftEncounterPlan produces deterministic 3-customer decks with venue-matched challenges and cast drop-ins",
    run: () => {
      const cafePlanA = generateShiftEncounterPlan({
        jobId: "job_starlight_cafe_evening",
        miniGameKind: "cafe_barista",
        dayNumber: 2,
        shiftNumber: 1,
      });
      const cafePlanB = generateShiftEncounterPlan({
        jobId: "job_starlight_cafe_evening",
        miniGameKind: "cafe_barista",
        dayNumber: 2,
        shiftNumber: 1,
      });
      assert.deepEqual(cafePlanA, cafePlanB);
      assert.equal(cafePlanA.encounters.length, 3);
      for (const enc of cafePlanA.encounters) {
        assert.equal(enc.challenge.kind, "cafe_barista");
      }

      const marketPlan = generateShiftEncounterPlan({
        jobId: "job_corner_mart_clerk",
        miniGameKind: "market_register",
        dayNumber: 3,
        shiftNumber: 1,
      });
      assert.equal(marketPlan.encounters.length, 3);
      for (const enc of marketPlan.encounters) {
        assert.equal(enc.challenge.kind, "market_register");
        assert.ok(
          enc.challenge.changeOptionsCents.includes(enc.challenge.expectedChangeCents),
        );
      }

      const libraryPlan = generateShiftEncounterPlan({
        jobId: "job_school_library_aide",
        miniGameKind: "library_dewey",
        dayNumber: 4,
        shiftNumber: 1,
      });
      assert.equal(libraryPlan.encounters.length, 3);
      for (const enc of libraryPlan.encounters) {
        assert.equal(enc.challenge.kind, "library_dewey");
        assert.equal(enc.challenge.books.length, 3);
      }

      let castVisits = 0;
      for (let d = 1; d <= 10; d += 1) {
        const plan = generateShiftEncounterPlan({
          jobId: "job_starlight_cafe_evening",
          miniGameKind: "cafe_barista",
          dayNumber: d,
          shiftNumber: d,
        });
        if (plan.mainCastVisitorId) {
          castVisits += 1;
        }
      }
      assert.ok(castVisits >= 5);
    },
  },
  {
    name: "Silhouette Townfolk NPCs populate town venues and advance through 3-stage micro-stories",
    run: () => {
      assert.equal(INITIAL_SILHOUETTE_TOWNFOLK.length, 10);

      const afternoonCafe = listAmbientSilhouettesAtPlace({
        placeId: "place_starlight_cafe",
        totalGameMinutes: 17 * 60,
        progress: [],
      });
      assert.ok(afternoonCafe.length >= 1 && afternoonCafe.length <= 2);

      const target = afternoonCafe[0]!;
      const step1 = resolveSilhouetteInteraction({
        silhouetteId: target.silhouetteId,
        choiceIndex: 0,
        dayNumber: 1,
        progress: [],
      });
      assert.equal(step1.ok, true);
      assert.equal(step1.newStage, 1);

      const sameDayRepeat = resolveSilhouetteInteraction({
        silhouetteId: target.silhouetteId,
        choiceIndex: 1,
        dayNumber: 1,
        progress: step1.progress,
      });
      assert.equal(sameDayRepeat.newStage, 1);

      const step2 = resolveSilhouetteInteraction({
        silhouetteId: target.silhouetteId,
        choiceIndex: 0,
        dayNumber: 2,
        progress: sameDayRepeat.progress,
      });
      assert.equal(step2.newStage, 2);

      const step3 = resolveSilhouetteInteraction({
        silhouetteId: target.silhouetteId,
        choiceIndex: 0,
        dayNumber: 3,
        progress: step2.progress,
      });
      assert.equal(step3.newStage, 3);
    },
  },
  {
    name: "AlderBank 2005 enforces full card issuance, mailbox delivery, PIN activation, pending clearing, card spend, and ATM withdraw/deposit",
    run: () => {
      let bank = createInitialAlderBankState();
      const startMinute = 9 * 60; // Day 1 09:00

      // Online payout earned BEFORE card exists stays pending & held
      const preCardPayout = enqueueOnlineWorkPayout({
        state: bank,
        sourceTrack: "webcraft",
        label: "WebCraft Commission",
        amountCents: 4500,
        currentGameMinute: startMinute,
      });
      assert.equal(preCardPayout.requiresCardActivation, true);
      bank = preCardPayout.nextState;
      assert.equal(getTotalPendingCents(bank), 4500);
      assert.equal(bank.availableBalanceCents, 0);

      // Pending payout must NOT clear while card is not active
      const blockedClear = advanceAlderBankClock(
        bank,
        startMinute + PAYOUT_CLEARING_MINUTES + 60,
      );
      assert.equal(blockedClear.clearedTransfers.length, 0);
      assert.equal(blockedClear.nextState.availableBalanceCents, 0);

      // Invalid PIN rejected
      const badPin = applyForAlderBankCard({
        state: bank,
        pinCode: "12a",
        currentGameMinute: startMinute,
      });
      assert.equal(badPin.ok, false);

      // Valid application puts card in mail_in_transit
      const applied = applyForAlderBankCard({
        state: bank,
        pinCode: "2005",
        currentGameMinute: startMinute,
      });
      assert.equal(applied.ok, true);
      bank = applied.nextState;
      assert.equal(bank.cardStatus, "mail_in_transit");

      // Advance clock past mail delivery -> arrives in Upper Landing Mailbox
      const arrivalMinute = startMinute + CARD_MAIL_DELIVERY_MINUTES;
      const delivered = advanceAlderBankClock(bank, arrivalMinute);
      assert.equal(delivered.cardArrivedInMailbox, true);
      bank = delivered.nextState;
      assert.equal(bank.cardStatus, "in_mailbox");

      // Collect card physically from hallway mailbox -> delivered_unactivated
      const collected = collectAlderBankCardFromMailbox(bank);
      assert.equal(collected.ok, true);
      bank = collected.nextState;
      assert.equal(bank.cardStatus, "delivered_unactivated");

      // Wrong PIN cannot activate
      const wrongActivate = activateAlderBankCard({
        state: bank,
        pinInput: "9999",
        currentGameMinute: arrivalMinute + 5,
      });
      assert.equal(wrongActivate.ok, false);

      // Correct PIN activates card
      const activated = activateAlderBankCard({
        state: bank,
        pinInput: "2005",
        currentGameMinute: arrivalMinute + 5,
      });
      assert.equal(activated.ok, true);
      bank = activated.nextState;
      assert.equal(bank.cardStatus, "active");

      // Advance clock past clearing window -> pending transfer clears into available balance
      const cleared = advanceAlderBankClock(
        bank,
        startMinute + PAYOUT_CLEARING_MINUTES + 10,
      );
      assert.equal(cleared.clearedTransfers.length, 1);
      bank = cleared.nextState;
      assert.equal(bank.availableBalanceCents, 4500);
      assert.equal(getTotalPendingCents(bank), 0);

      // Spend on BidBay with active card
      const charged = chargeAlderBankCard({
        state: bank,
        label: "BidBay Auction Win",
        amountCents: 1500,
        currentGameMinute: startMinute + PAYOUT_CLEARING_MINUTES + 20,
      });
      assert.equal(charged.ok, true);
      bank = charged.nextState;
      assert.equal(bank.availableBalanceCents, 3000);

      // Withdraw cash at Alder Ave. ATM
      const badAtmPin = withdrawCashAtAtm({
        state: bank,
        pinInput: "0000",
        amountCents: 2000,
        currentGameMinute: startMinute + PAYOUT_CLEARING_MINUTES + 30,
      });
      assert.equal(badAtmPin.ok, false);

      const withdrawn = withdrawCashAtAtm({
        state: bank,
        pinInput: "2005",
        amountCents: 2000,
        currentGameMinute: startMinute + PAYOUT_CLEARING_MINUTES + 30,
      });
      assert.equal(withdrawn.ok, true);
      assert.equal(withdrawn.withdrawnCents, 2000);
      bank = withdrawn.nextState;
      assert.equal(bank.availableBalanceCents, 1000);

      // Deposit pocket cash back at ATM
      const deposited = depositCashAtAtm({
        state: bank,
        pinInput: "2005",
        amountCents: 1500,
        pocketCashCents: 2500,
        currentGameMinute: startMinute + PAYOUT_CLEARING_MINUTES + 35,
      });
      assert.equal(deposited.ok, true);
      assert.equal(deposited.nextState.availableBalanceCents, 2500);
    },
  },
  {
    name: "All 4 real Online Work mini-games verify HTML bug-hunt, spyware/receipt audit, BidBay physical delivery & restoration, and NightBoard triage",
    run: () => {
      let state = createInitialOnlineWorkState();

      // 1. WebCraft Studio 4-criteria HTML bug-hunt + widget builder (100% -> 1.25x bonus)
      const brief = WEB_COMMISSIONS[0]!;
      const correctFix = brief.fixOptions.find((o) => o.isCorrect)!;
      const webRes = evaluateWebCommission({
        commissionId: brief.commissionId,
        paletteId: brief.requiredPaletteId,
        layoutId: brief.requiredLayoutId,
        selectedWidgets: brief.requiredWidgets,
        selectedBugLineIndex: brief.bugLineIndex,
        fixOptionId: correctFix.id,
        state,
      });
      assert.equal(webRes.ok, true);
      assert.equal(webRes.scorePercent, 100);
      assert.equal(webRes.payoutCents, Math.round(brief.basePayCents * 1.25));
      state = webRes.nextState;

      // 2a. HelpDesk Remote Process Scanner rejects killing safe OS processes and rewards exact threat quarantine
      const procTicket = HELPDESK_TICKETS.find((t) => t.kind === "pc_repair")!;
      const safePid = procTicket.processes!.find((p) => !p.isThreat)!.pid;
      const threatPids = procTicket.processes!
        .filter((p) => p.isThreat)
        .map((p) => p.pid);

      const badProc = resolveHelpDeskProcessRepair({
        ticketId: procTicket.ticketId,
        quarantinedPids: [safePid, ...threatPids],
        installedSoftwareIds: [],
        state,
      });
      assert.equal(badProc.ok, false);

      const goodProc = resolveHelpDeskProcessRepair({
        ticketId: procTicket.ticketId,
        quarantinedPids: threatPids,
        installedSoftwareIds: procTicket.bonusSoftwareId
          ? [procTicket.bonusSoftwareId]
          : [],
        state,
      });
      assert.equal(goodProc.ok, true);
      assert.equal(
        goodProc.payoutCents,
        procTicket.basePayCents + procTicket.softwareBonusCents,
      );
      state = goodProc.nextState;

      // 2b. HelpDesk Scanned Receipt vs. Spreadsheet Audit
      const dataTicket = HELPDESK_TICKETS.find((t) => t.kind === "data_entry")!;
      const fixes: Record<string, string> = {};
      for (const row of dataTicket.receiptRows!) {
        if (row.hasError) {
          fixes[row.rowId] = row.fixOptions.find((f) => f.isCorrect)!.id;
        }
      }
      const goodData = resolveHelpDeskDataAudit({
        ticketId: dataTicket.ticketId,
        rowFixByRowId: fixes,
        installedSoftwareIds: [],
        state,
      });
      assert.equal(goodData.ok, true);
      assert.equal(goodData.payoutCents, dataTicket.basePayCents);
      state = goodData.nextState;

      // 3. BidBay Live 3-round auction -> Shipping -> Mailbox -> Physical Desk Restoration -> Resale
      const listings = getDailyBidBayListings(2);
      assert.equal(listings.length, 4);
      const listing = listings[0]!;
      const winStep = resolveBidBayAuctionRound({
        listing,
        currentRound: 1,
        proposedBidCents: listing.rivalMaxBidCents,
      });
      assert.equal(winStep.ended, true);
      assert.equal(winStep.playerWon, true);

      const won = recordWonBidBayAuction({
        listing,
        winningBidCents: winStep.currentBidCents,
        dayNumber: 2,
        currentGameMinute: 600,
        state,
      });
      assert.equal(won.ok, true);
      state = won.nextState;
      const flipId = won.item!.flipId;

      // Cannot sell while still in transit (Physical Proximity Law)
      const blockedSell = sellBidBayFlipItem({
        flipId,
        dayNumber: 2,
        state,
      });
      assert.equal(blockedSell.ok, false);

      // Advance clock past shipping -> parcel arrives in Upper Landing Mailbox
      const shipped = advanceBidBayDeliveryClock(
        state,
        600 + BIDBAY_SHIPPING_MINUTES,
      );
      assert.equal(shipped.newlyDelivered.length, 1);
      state = shipped.nextState;

      // Collect parcel from mailbox -> moves to Room 206 Desk (on_desk_raw)
      const picked = collectBidBayParcelFromMailbox(state, flipId);
      assert.equal(picked.ok, true);
      assert.equal(picked.item?.status, "on_desk_raw");
      state = picked.nextState;
      const rawValue = evaluateBidBayResaleValue(picked.item!, 3);

      // Complete physical restoration on Desk Mat (+28% value)
      const restored = completePhysicalDeskRestoration({
        state,
        flipId,
        qualityBonusPct: 28,
      });
      assert.equal(restored.ok, true);
      assert.equal(restored.item?.status, "restored_ready");
      state = restored.nextState;
      const restoredValue = evaluateBidBayResaleValue(restored.item!, 3);
      assert.ok(restoredValue > rawValue);

      // Now resale succeeds at restored value
      const sold = sellBidBayFlipItem({
        flipId,
        dayNumber: 3,
        state,
      });
      assert.equal(sold.ok, true);
      assert.equal(sold.proceedsCents, restoredValue);
      state = sold.nextState;
      assert.equal(state.flipInventory.length, 0);

      // 4. NightBoard Moderation + 3-Axis Zine Review
      const modTicket = NIGHTBOARD_MOD_TICKETS[0]!;
      const modRes = resolveNightBoardModTicket({
        modTicketId: modTicket.modTicketId,
        action: modTicket.correctAction,
        state,
      });
      assert.equal(modRes.ok, true);
      assert.equal(modRes.correct, true);
      assert.equal(modRes.payoutCents, modTicket.rewardCents);
      state = modRes.nextState;

      const reviewPrompt = MEDIA_REVIEW_PROMPTS[0]!;
      const reviewRes = publishNightBoardReview({
        reviewId: reviewPrompt.reviewId,
        headline: reviewPrompt.headlineHooks[0]!,
        craftScore: 5,
        vibeScore: 5,
        replayScore: 4,
        toneLabel: "Rave",
        highlightLabel: "Soundtrack",
        dayNumber: 3,
        state,
      });
      assert.equal(reviewRes.ok, true);
      assert.equal(reviewRes.payoutCents, reviewPrompt.payCents);
      assert.equal(reviewRes.nextState.publishedReviews.length, 1);
    },
  },
  {
    name: "SimulationEngine executes part-time commands, silhouette chats, and round-trips employment/silhouette state through saves",
    run: () => {
      const engine = new SimulationEngine(16 * 60 + 30);

      engine.handleCommand({
        type: "travel_to_place",
        placeId: "place_starlight_cafe",
        travelMinutes: 5,
      });

      engine.handleCommand({
        type: "apply_for_job",
        jobId: "job_starlight_cafe_evening",
        scheduledDays: ["Monday", "Wednesday", "Friday"],
      });

      let hud = engine.getHudProjection();
      const cafeEmployment = hud.activities.employment.find(
        (j) => j.jobId === "job_starlight_cafe_evening",
      );
      assert.equal(cafeEmployment?.hired, true);
      assert.equal(cafeEmployment?.canClockInNow, true);

      const cashBefore = hud.cashCents;
      const noraBefore =
        engine
          .exportSave("slot_work_test", "2026-12-23T16:30:00.000Z")
          .simulation.relationships.find((n) => n.npcId === "npc_lena")
          ?.affinity ?? 0;

      engine.handleCommand({
        type: "complete_interactive_shift",
        jobId: "job_starlight_cafe_evening",
        accuracyPercent: 100,
        rawTipsCents: 650,
        extraStudyScore: 2,
        quickShift: false,
        mainCastVisitorId: "npc_lena",
        mainCastAffinityDelta: 6,
        silhouetteIdsMet: ["sil_postal_arthur"],
      });

      hud = engine.getHudProjection();
      assert.ok(hud.cashCents > cashBefore + 2400);
      const noraAfter =
        engine
          .exportSave("slot_work_test", "2026-12-23T18:30:00.000Z")
          .simulation.relationships.find((n) => n.npcId === "npc_lena")
          ?.affinity ?? 0;
      assert.ok(noraAfter > noraBefore);

      const ambient = hud.narrative.ambientSilhouettes[0];
      if (ambient) {
        engine.handleCommand({
          type: "interact_silhouette_npc",
          silhouetteId: ambient.silhouetteId,
          choiceIndex: 0,
        });
      }

      const saveDoc = engine.exportSave("slot_work_test", "2026-12-23T18:35:00.000Z");
      const raw = serializeSaveDocument(saveDoc);
      const loaded = deserializeAndMigrateSave(raw);
      assert.equal(loaded.ok, true);
      if (loaded.ok) {
        assert.equal(
          loaded.save.simulation.employment?.records.job_starlight_cafe_evening
            ?.shiftsCompleted,
          1,
        );
        assert.ok(
          (loaded.save.simulation.silhouetteProgress?.length ?? 0) >= 1,
        );

        const restored = new SimulationEngine();
        restored.loadSave(loaded.save);
        const restoredCafe = restored
          .getHudProjection()
          .activities.employment.find(
            (j) => j.jobId === "job_starlight_cafe_evening",
          );
        assert.equal(restoredCafe?.hired, true);
        assert.equal(restoredCafe?.shiftsCompleted, 1);
      }
    },
  },
];
