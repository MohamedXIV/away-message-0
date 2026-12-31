import {
  buildActivitiesProjection,
  buildJobDayKey,
  buyShopItem,
  clampEnergy,
  orderParcel,
  processParcelDeliveries,
} from "../../activities/activitySystem";
import type {
  ActivityCatalog,
  ParcelOrder,
  ShopStockState,
} from "../../activities/contracts";
import {
  DEFAULT_STARTING_ENERGY,
  INITIAL_ACTIVITY_CATALOG,
  createInitialShopStock,
} from "../../activities/initialActivityCatalog";
import {
  applyForPartTimeJob,
  createInitialEmploymentState,
  evaluateMissedShiftsOnRollover,
  requestExamShiftPass,
  settleCompletedShift,
  type EmploymentState,
} from "../../activities/employmentSystem";
import {
  advanceSilhouetteFromShiftEncounter,
  createInitialSilhouetteProgress,
  listAmbientSilhouettesAtPlace,
  resolveSilhouetteInteraction,
  type SilhouetteArcState,
} from "../../activities/silhouetteTownfolk";
import {
  CharacterContentRegistry,
  createDefaultProtagonistProfile,
  validateCharacterDraft,
} from "../../characters/characterCreation";
import type { CharacterProfile } from "../../characters/contracts";
import type { ItemCatalog, ItemInstance } from "../../items/contracts";
import {
  INITIAL_ITEM_CATALOG,
  createInitialItemInstances,
} from "../../items/initialItemCatalog";
import {
  buildInventoryProjection,
  disposeItemInstance,
  moveItemInstance,
} from "../../items/inventory";
import {
  DEFAULT_OFFLINE_DIALOGUE_REALIZER,
  resolveDialogueTurn,
  type ActiveDialogueTurn,
  type DialogueRealizer,
} from "../../narrative/dialogueSeam";
import {
  evaluateSeniorExam,
  findDueExamDay,
  getUpcomingExamInfo,
} from "../../narrative/examCycle";
import {
  INITIAL_NPC_CATALOG,
  createInitialRelationships,
  listNpcsAtPlace,
  resolveNpcLocation,
  type NpcDefinition,
  type RelationshipState,
} from "../../narrative/npcSchedules";
import { INITIAL_WORLD_CATALOG } from "../../world/catalog/initialWorldCatalog";
import type { WorldCatalog } from "../../world/contracts";
import { WorldRegistry } from "../../world/registry";
import { evaluatePlaceOpeningHours } from "../../world/schedule";
import {
  INITIAL_TRANSIT_CATALOG,
  formatCurrencyCents,
  getNextBusDepartures,
  type TransitCatalog,
} from "../../world/transit";
import {
  advanceClockByGameMinutes,
  advanceClockByRealMs,
  createInitialClockState,
  getClockParts,
  type WorldClockState,
} from "../clock/worldClock";
import {
  DEFAULT_STARTING_CASH_CENTS,
  createSaveDocument,
  type SaveDocument,
} from "../persistence/saveContracts";
import type {
  HudProjection,
  PlaceFocusProjection,
  SimulationStatus,
} from "../projections";
import {
  buildMotelLeaseProjection,
  createInitialMotelLease,
  payWeeklyMotelRent,
  type MotelLeaseState,
} from "../motelLease";
import type { SimulationCommand, SimulationEvent } from "../protocol";

export interface CanonicalSimulationState {
  readonly status: SimulationStatus;
  readonly revision: number;
  readonly clock: WorldClockState;
  readonly cashCents: number;
  readonly energy: number;
  readonly studyScore: number;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly activeFocusId: string | null;
  readonly lastNotice: string | null;
  readonly itemInstances: readonly ItemInstance[];
  readonly shopStock: ShopStockState;
  readonly parcels: readonly ParcelOrder[];
  readonly workedJobKeys: readonly string[];
  readonly nextItemSeq: number;
  readonly protagonist: CharacterProfile;
  readonly relationships: readonly RelationshipState[];
  readonly activeDialogue: ActiveDialogueTurn | null;
  readonly studentRank: number | null;
  readonly completedExamDays: readonly number[];
  readonly motelLease: MotelLeaseState;
  readonly employment: EmploymentState;
  readonly silhouetteProgress: readonly SilhouetteArcState[];
}

export class SimulationEngine {
  private readonly worldRegistry: WorldRegistry;
  private readonly transitCatalog: TransitCatalog;
  private readonly itemCatalog: ItemCatalog;
  private readonly activityCatalog: ActivityCatalog;
  private readonly characterRegistry: CharacterContentRegistry;
  private npcCatalog: readonly NpcDefinition[];
  private readonly dialogueRealizer: DialogueRealizer;
  private state: CanonicalSimulationState;

  public constructor(
    startMinuteOfDay?: number,
    worldCatalog: WorldCatalog = INITIAL_WORLD_CATALOG,
    transitCatalog: TransitCatalog = INITIAL_TRANSIT_CATALOG,
    startingCashCents = DEFAULT_STARTING_CASH_CENTS,
    itemCatalog: ItemCatalog = INITIAL_ITEM_CATALOG,
    activityCatalog: ActivityCatalog = INITIAL_ACTIVITY_CATALOG,
    characterRegistry: CharacterContentRegistry = new CharacterContentRegistry(),
    npcCatalog: readonly NpcDefinition[] = INITIAL_NPC_CATALOG,
    dialogueRealizer: DialogueRealizer = DEFAULT_OFFLINE_DIALOGUE_REALIZER,
  ) {
    this.worldRegistry = new WorldRegistry(worldCatalog);
    this.transitCatalog = transitCatalog;
    this.itemCatalog = itemCatalog;
    this.activityCatalog = activityCatalog;
    this.characterRegistry = characterRegistry;
    this.npcCatalog = npcCatalog;
    this.dialogueRealizer = dialogueRealizer;

    const defaultPlace = this.worldRegistry.getPlace(
      this.worldRegistry.getTown().defaultPlaceId,
    );

    this.state = {
      status: "starting",
      revision: 0,
      clock: createInitialClockState(startMinuteOfDay),
      cashCents: Math.max(0, Math.floor(startingCashCents)),
      energy: DEFAULT_STARTING_ENERGY,
      studyScore: 0,
      activePlaceId: defaultPlace?.placeId ?? null,
      activeViewId: defaultPlace?.defaultViewId ?? null,
      activeFocusId: null,
      lastNotice: null,
      itemInstances: createInitialItemInstances(itemCatalog),
      shopStock: createInitialShopStock(activityCatalog),
      parcels: [],
      workedJobKeys: [],
      nextItemSeq: 0,
      protagonist: createDefaultProtagonistProfile(characterRegistry),
      relationships: createInitialRelationships(npcCatalog),
      activeDialogue: null,
      studentRank: null,
      completedExamDays: [],
      motelLease: createInitialMotelLease(),
      employment: createInitialEmploymentState(activityCatalog),
      silhouetteProgress: createInitialSilhouetteProgress(),
    };
  }

  public getState(): CanonicalSimulationState {
    return this.state;
  }

  public exportSave(slotId?: string, savedAtIso?: string): SaveDocument {
    return createSaveDocument(this.state, slotId, savedAtIso);
  }

  public loadSave(save: SaveDocument): readonly SimulationEvent[] {
    this.commit({
      clock: {
        totalGameMinutes: save.simulation.clock.totalGameMinutes,
        fractionalRealMs: save.simulation.clock.fractionalRealMs,
        paused: save.simulation.clock.paused,
        speedMultiplier: save.simulation.clock.speedMultiplier,
      },
      cashCents: save.simulation.cashCents,
      energy: save.simulation.energy ?? DEFAULT_STARTING_ENERGY,
      studyScore: save.simulation.studyScore ?? 0,
      activePlaceId: save.simulation.activePlaceId,
      activeViewId: save.simulation.activeViewId,
      activeFocusId: null,
      lastNotice: null,
      itemInstances:
        save.simulation.itemInstances ??
        createInitialItemInstances(this.itemCatalog),
      shopStock:
        save.simulation.shopStock ??
        createInitialShopStock(this.activityCatalog),
      parcels: save.simulation.parcels ?? [],
      workedJobKeys: save.simulation.workedJobKeys ?? [],
      nextItemSeq: save.simulation.nextItemSeq ?? 0,
      protagonist:
        save.simulation.protagonist ??
        createDefaultProtagonistProfile(this.characterRegistry),
      relationships:
        save.simulation.relationships ??
        createInitialRelationships(this.npcCatalog),
      activeDialogue: null,
      studentRank: save.simulation.studentRank ?? null,
      completedExamDays: save.simulation.completedExamDays ?? [],
      motelLease: save.simulation.motelLease ?? createInitialMotelLease(),
      employment:
        save.simulation.employment ??
        createInitialEmploymentState(this.activityCatalog),
      silhouetteProgress:
        save.simulation.silhouetteProgress ?? createInitialSilhouetteProgress(),
    });

    return [
      {
        type: "hud_projection_updated",
        projection: this.getHudProjection(),
      },
    ];
  }

  public getHudProjection(): HudProjection {
    const parts = getClockParts(this.state.clock.totalGameMinutes);
    const presentNpcs = listNpcsAtPlace(
      this.npcCatalog,
      this.state.activePlaceId,
      this.state.clock.totalGameMinutes,
    ).map((npc) => {
      const rel = this.state.relationships.find((r) => r.npcId === npc.npcId);
      return {
        npcId: npc.npcId,
        displayName: npc.displayName,
        roleLabel: npc.roleLabel,
        viewId: npc.viewId,
        activityLabel: npc.activityLabel,
        expression: npc.expression,
        affinity: rel?.affinity ?? 10,
        trust: rel?.trust ?? 10,
      };
    });

    const examInfo = getUpcomingExamInfo(parts.dayNumber);

    return {
      revision: this.state.revision,
      simulationStatus: this.state.status,
      clock: {
        dayNumber: parts.dayNumber,
        weekday: parts.weekday,
        hour: parts.hour,
        minute: parts.minute,
        minuteOfDay: parts.minuteOfDay,
        totalGameMinutes: this.state.clock.totalGameMinutes,
        formattedTime: parts.formattedTime,
        formattedDay: parts.formattedDay,
        paused: this.state.clock.paused,
        speedMultiplier: this.state.clock.speedMultiplier,
      },
      cashCents: this.state.cashCents,
      motelLease: buildMotelLeaseProjection(
        this.state.motelLease,
        parts.dayNumber,
      ),
      activePlaceId: this.state.activePlaceId,
      activeViewId: this.state.activeViewId,
      activeFocusId: this.state.activeFocusId,
      lastNotice: this.state.lastNotice,
      inventory: buildInventoryProjection(
        this.state.itemInstances,
        this.itemCatalog,
        this.state.activePlaceId,
      ),
      activities: buildActivitiesProjection({
        activePlaceId: this.state.activePlaceId,
        totalGameMinutes: this.state.clock.totalGameMinutes,
        energy: this.state.energy,
        studyScore: this.state.studyScore,
        shopStock: this.state.shopStock,
        parcels: this.state.parcels,
        workedJobKeys: this.state.workedJobKeys,
        activityCatalog: this.activityCatalog,
        itemCatalog: this.itemCatalog,
        employment: this.state.employment,
        daysUntilExam: examInfo.daysUntilExam,
      }),
      protagonist: {
        displayName: this.state.protagonist.displayName,
        protagonistPresetId: this.state.protagonist.protagonistPresetId,
        baseAttributes: this.state.protagonist.baseAttributes,
        effectiveAttributes: this.state.protagonist.effectiveAttributes,
        traitIds: this.state.protagonist.traitIds,
        perkIds: this.state.protagonist.perkIds,
        appearance: this.state.protagonist.appearance,
        expression: this.state.protagonist.expression,
      },
      narrative: {
        presentNpcs,
        ambientSilhouettes: listAmbientSilhouettesAtPlace({
          placeId: this.state.activePlaceId,
          totalGameMinutes: this.state.clock.totalGameMinutes,
          progress: this.state.silhouetteProgress,
        }),
        activeDialogue: this.state.activeDialogue,
        exam: {
          studentRank: this.state.studentRank,
          nextExamKind: examInfo.nextExamKind,
          nextExamDayNumber: examInfo.examDayNumber,
          daysUntilExam: examInfo.daysUntilExam,
        },
      },
    };
  }

  public getPlaceFocusProjection(): PlaceFocusProjection {
    return {
      revision: this.state.revision,
      activePlaceId: this.state.activePlaceId,
      activeViewId: this.state.activeViewId,
      activeFocusId: this.state.activeFocusId,
    };
  }

  public handleCommand(command: SimulationCommand): readonly SimulationEvent[] {
    switch (command.type) {
      case "start_simulation": {
        if (this.state.status === "running") {
          return [];
        }

        this.commit({ status: "running" });
        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "stop_simulation": {
        if (this.state.status === "stopped") {
          return [];
        }

        this.commit({ status: "stopped" });
        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "set_clock_paused": {
        if (this.state.clock.paused === command.paused) {
          return [];
        }

        this.commit({
          clock: {
            ...this.state.clock,
            paused: command.paused,
          },
        });
        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "set_clock_speed": {
        if (this.state.clock.speedMultiplier === command.speedMultiplier) {
          return [];
        }

        this.commit({
          clock: {
            ...this.state.clock,
            speedMultiplier: command.speedMultiplier,
          },
        });
        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "advance_clock_minutes": {
        const result = advanceClockByGameMinutes(
          this.state.clock,
          command.minutes,
        );

        if (result.advancedGameMinutes <= 0) {
          return [];
        }

        this.commitWithTimeEffects({ clock: result.state });
        return this.buildClockEvents(result.dayRolledOver);
      }

      case "travel_to_place": {
        const targetPlace = this.worldRegistry.getPlace(command.placeId);
        if (!targetPlace) {
          return [];
        }

        const requestedViewId = command.viewId ?? targetPlace.defaultViewId;
        const targetView =
          this.worldRegistry.getView(targetPlace.placeId, requestedViewId) ??
          this.worldRegistry.getView(
            targetPlace.placeId,
            targetPlace.defaultViewId,
          );

        if (!targetView) {
          return [];
        }

        const travelMinutes = Math.max(0, Math.floor(command.travelMinutes ?? 0));
        const arrivalMinutes =
          this.state.clock.totalGameMinutes + travelMinutes;
        const access = evaluatePlaceOpeningHours(targetPlace, arrivalMinutes);

        if (!access.isOpen) {
          this.commit({ lastNotice: access.reason });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const clockResult =
          travelMinutes > 0
            ? advanceClockByGameMinutes(this.state.clock, travelMinutes)
            : {
                state: this.state.clock,
                advancedGameMinutes: 0,
                dayRolledOver: false,
              };

        this.commitWithTimeEffects({
          clock: clockResult.state,
          activePlaceId: targetPlace.placeId,
          activeViewId: targetView.viewId,
          activeFocusId: null,
          activeDialogue: null,
          lastNotice: null,
        });

        return this.buildClockEvents(clockResult.dayRolledOver);
      }

      case "take_bus": {
        if (!this.state.activePlaceId) {
          return [];
        }

        const departures = getNextBusDepartures(
          this.transitCatalog,
          this.state.activePlaceId,
          this.state.clock.totalGameMinutes,
        );
        const quote = departures.find(
          (candidate) =>
            candidate.lineId === command.lineId &&
            candidate.toStopId === command.toStopId,
        );

        if (!quote) {
          this.commit({
            lastNotice: "No scheduled bus departure is available right now.",
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        if (this.state.cashCents < quote.fareCents) {
          this.commit({
            lastNotice: `Insufficient funds for bus fare (${formatCurrencyCents(quote.fareCents)}).`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const destPlace = this.worldRegistry.getPlace(quote.toPlaceId);
        if (!destPlace) {
          return [];
        }

        const arrivalMinutes =
          this.state.clock.totalGameMinutes + quote.totalMinutes;
        const access = evaluatePlaceOpeningHours(destPlace, arrivalMinutes);

        if (!access.isOpen) {
          this.commit({ lastNotice: access.reason });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const clockResult = advanceClockByGameMinutes(
          this.state.clock,
          quote.totalMinutes,
        );

        this.commitWithTimeEffects({
          clock: clockResult.state,
          cashCents: this.state.cashCents - quote.fareCents,
          activePlaceId: quote.toPlaceId,
          activeViewId: quote.toViewId,
          activeFocusId: null,
          activeDialogue: null,
          lastNotice: `Rode ${quote.lineLabel} to ${quote.toStopLabel} (${formatCurrencyCents(quote.fareCents)}).`,
        });

        return this.buildClockEvents(clockResult.dayRolledOver);
      }

      case "switch_view": {
        if (!this.state.activePlaceId) {
          return [];
        }

        const targetView = this.worldRegistry.getView(
          this.state.activePlaceId,
          command.viewId,
        );
        if (!targetView) {
          return [];
        }

        if (
          this.state.activeViewId === targetView.viewId &&
          this.state.activeFocusId === null
        ) {
          return [];
        }

        this.commit({
          activeViewId: targetView.viewId,
          activeFocusId: null,
          lastNotice: null,
        });

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "enter_focus": {
        if (!this.state.activePlaceId) {
          return [];
        }

        const focusTarget = this.worldRegistry.getFocusTarget(
          this.state.activePlaceId,
          command.focusId,
        );
        if (!focusTarget) {
          return [];
        }

        if (this.state.activeFocusId === focusTarget.focusId) {
          return [];
        }

        this.commit({
          activeViewId: focusTarget.parentViewId,
          activeFocusId: focusTarget.focusId,
          lastNotice: null,
        });

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "exit_focus": {
        if (this.state.activeFocusId === null) {
          return [];
        }

        this.commit({ activeFocusId: null, lastNotice: null });
        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "move_item": {
        const result = moveItemInstance(
          this.state.itemInstances,
          command.itemInstanceId,
          command.destination,
          this.state.activePlaceId,
          this.itemCatalog,
          this.worldRegistry,
        );

        if (!result.ok) {
          this.commit({ lastNotice: result.reason });
        } else {
          this.commit({
            itemInstances: result.instances,
            lastNotice: result.notice,
          });
        }

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "dispose_item": {
        const result = disposeItemInstance(
          this.state.itemInstances,
          command.itemInstanceId,
          command.disposition,
          this.state.clock.totalGameMinutes,
          this.state.activePlaceId,
          this.itemCatalog,
        );

        if (!result.ok) {
          this.commit({ lastNotice: result.reason });
        } else {
          const energyBoost = command.disposition === "consumed" ? 15 : 0;
          this.commit({
            itemInstances: result.instances,
            energy: clampEnergy(this.state.energy + energyBoost),
            lastNotice: result.notice,
          });
        }

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "buy_shop_item": {
        const result = buyShopItem({
          shopId: command.shopId,
          definitionId: command.definitionId,
          activePlaceId: this.state.activePlaceId,
          totalGameMinutes: this.state.clock.totalGameMinutes,
          cashCents: this.state.cashCents,
          shopStock: this.state.shopStock,
          itemInstances: this.state.itemInstances,
          nextItemSeq: this.state.nextItemSeq,
          activityCatalog: this.activityCatalog,
          itemCatalog: this.itemCatalog,
        });

        if (!result.ok) {
          this.commit({ lastNotice: result.reason ?? "Purchase failed." });
        } else {
          this.commit({
            cashCents: result.cashCents,
            shopStock: result.shopStock,
            itemInstances: result.itemInstances,
            nextItemSeq: result.nextItemSeq,
            lastNotice: result.notice ?? null,
          });
        }

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "order_parcel": {
        const result = orderParcel({
          definitionId: command.definitionId,
          totalGameMinutes: this.state.clock.totalGameMinutes,
          cashCents: this.state.cashCents,
          parcels: this.state.parcels,
          nextItemSeq: this.state.nextItemSeq,
          itemCatalog: this.itemCatalog,
        });

        if (!result.ok) {
          this.commit({ lastNotice: result.reason ?? "Order failed." });
        } else {
          this.commit({
            cashCents: result.cashCents,
            parcels: result.parcels,
            nextItemSeq: result.nextItemSeq,
            lastNotice: result.notice ?? null,
          });
        }

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "work_shift": {
        const job = this.activityCatalog.jobs.find(
          (candidate) => candidate.jobId === command.jobId,
        );
        if (!job) {
          return [];
        }

        if (this.state.activePlaceId !== job.placeId) {
          this.commit({
            lastNotice: `You need to be at the workplace for ${job.displayName}.`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const parts = getClockParts(this.state.clock.totalGameMinutes);
        const dayKey = buildJobDayKey(parts.dayNumber, job.jobId);

        if (this.state.workedJobKeys.includes(dayKey)) {
          this.commit({
            lastNotice: `You already completed ${job.displayName} today.`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        if (
          !job.days.includes(parts.weekday) ||
          parts.minuteOfDay < job.earliestStartMinute ||
          parts.minuteOfDay > job.latestStartMinute
        ) {
          this.commit({
            lastNotice: `${job.displayName} is outside shift hours right now.`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        if (this.state.energy < job.energyCost) {
          this.commit({
            lastNotice: `Too tired for ${job.displayName} (needs ${job.energyCost} energy).`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const clockResult = advanceClockByGameMinutes(
          this.state.clock,
          job.durationMinutes,
        );

        const settlement = settleCompletedShift({
          job,
          employment: this.state.employment,
          dayNumber: parts.dayNumber,
          accuracyPercent: 80,
          rawTipsCents: 0,
          extraStudyScore: 0,
          quickShift: true,
        });

        this.commitWithTimeEffects({
          clock: clockResult.state,
          cashCents: this.state.cashCents + job.payCents,
          energy: clampEnergy(this.state.energy - job.energyCost),
          studyScore: Math.max(0, this.state.studyScore + settlement.studyScoreDelta),
          employment: settlement.employment,
          workedJobKeys: [...this.state.workedJobKeys, dayKey],
          lastNotice: `Completed ${job.displayName} and earned ${formatCurrencyCents(job.payCents)}.`,
        });

        return this.buildClockEvents(clockResult.dayRolledOver);
      }

      case "apply_for_job": {
        const parts = getClockParts(this.state.clock.totalGameMinutes);
        const result = applyForPartTimeJob({
          jobId: command.jobId,
          scheduledDays: command.scheduledDays,
          activePlaceId: this.state.activePlaceId,
          dayNumber: parts.dayNumber,
          employment: this.state.employment,
          catalog: this.activityCatalog,
        });

        if (!result.ok) {
          this.commit({ lastNotice: result.reason ?? "Could not apply for job." });
        } else {
          this.commit({
            employment: result.employment,
            lastNotice: result.notice ?? "Employment updated.",
          });
        }

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "request_exam_shift_pass": {
        const parts = getClockParts(this.state.clock.totalGameMinutes);
        const examInfo = getUpcomingExamInfo(parts.dayNumber);
        const result = requestExamShiftPass({
          jobId: command.jobId,
          dayNumber: parts.dayNumber,
          weekday: parts.weekday,
          daysUntilExam: examInfo.daysUntilExam,
          employment: this.state.employment,
        });

        if (!result.ok) {
          this.commit({ lastNotice: result.reason ?? "Cannot request exam pass right now." });
        } else {
          this.commit({
            employment: result.employment,
            lastNotice: result.notice ?? "Exam Study Pass approved.",
          });
        }

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "complete_interactive_shift": {
        const job = this.activityCatalog.jobs.find(
          (candidate) => candidate.jobId === command.jobId,
        );
        if (!job) {
          return [];
        }

        if (this.state.activePlaceId !== job.placeId) {
          this.commit({
            lastNotice: `You must be physically at ${job.displayName} to complete a shift.`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const parts = getClockParts(this.state.clock.totalGameMinutes);
        const dayKey = buildJobDayKey(parts.dayNumber, job.jobId);
        if (this.state.workedJobKeys.includes(dayKey)) {
          this.commit({
            lastNotice: `You already completed ${job.displayName} today.`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        if (this.state.energy < job.energyCost) {
          this.commit({
            lastNotice: `Too tired for ${job.displayName} (needs ${job.energyCost} energy).`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const settlement = settleCompletedShift({
          job,
          employment: this.state.employment,
          dayNumber: parts.dayNumber,
          accuracyPercent: command.accuracyPercent,
          rawTipsCents: command.rawTipsCents,
          extraStudyScore: command.extraStudyScore,
          quickShift: Boolean(command.quickShift),
        });

        let nextRelationships = this.state.relationships;
        if (command.mainCastVisitorId && (command.mainCastAffinityDelta ?? 0) > 0) {
          const visitorId = command.mainCastVisitorId;
          const delta = Math.max(1, Math.min(12, Math.round(command.mainCastAffinityDelta ?? 4)));
          const exists = nextRelationships.some((r) => r.npcId === visitorId);
          nextRelationships = exists
            ? nextRelationships.map((r) =>
                r.npcId === visitorId
                  ? {
                      ...r,
                      affinity: Math.min(100, r.affinity + delta),
                      trust: Math.min(100, r.trust + Math.max(1, Math.floor(delta / 2))),
                      lastSpokenDay: parts.dayNumber,
                    }
                  : r,
              )
            : [
                ...nextRelationships,
                {
                  npcId: visitorId,
                  affinity: 10 + delta,
                  trust: 10 + Math.max(1, Math.floor(delta / 2)),
                  lastSpokenDay: parts.dayNumber,
                },
              ];
        }

        const nextSilhouettes =
          command.silhouetteIdsMet && command.silhouetteIdsMet.length > 0
            ? advanceSilhouetteFromShiftEncounter({
                silhouetteIds: command.silhouetteIdsMet,
                dayNumber: parts.dayNumber,
                progress: this.state.silhouetteProgress,
              })
            : this.state.silhouetteProgress;

        const clockResult = advanceClockByGameMinutes(
          this.state.clock,
          job.durationMinutes,
        );

        this.commitWithTimeEffects({
          clock: clockResult.state,
          cashCents: this.state.cashCents + settlement.totalPayCents,
          energy: clampEnergy(this.state.energy - job.energyCost),
          studyScore: Math.max(0, this.state.studyScore + settlement.studyScoreDelta),
          employment: settlement.employment,
          relationships: nextRelationships,
          silhouetteProgress: nextSilhouettes,
          workedJobKeys: [...this.state.workedJobKeys, dayKey],
          lastNotice: settlement.notice,
        });

        return this.buildClockEvents(clockResult.dayRolledOver);
      }

      case "interact_silhouette_npc": {
        const parts = getClockParts(this.state.clock.totalGameMinutes);
        const outcome = resolveSilhouetteInteraction({
          silhouetteId: command.silhouetteId,
          choiceIndex: command.choiceIndex,
          dayNumber: parts.dayNumber,
          progress: this.state.silhouetteProgress,
        });

        if (!outcome.ok) {
          return [];
        }

        this.commit({
          silhouetteProgress: outcome.progress,
          studyScore: Math.max(0, this.state.studyScore + outcome.studyDelta),
          lastNotice: outcome.notice,
        });

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "perform_activity": {
        const activity = this.activityCatalog.activities.find(
          (candidate) => candidate.activityId === command.activityId,
        );
        if (!activity) {
          return [];
        }

        if (this.state.activePlaceId !== activity.placeId) {
          this.commit({
            lastNotice: `You cannot do ${activity.displayName} from here.`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        if (
          activity.energyDelta < 0 &&
          this.state.energy < Math.abs(activity.energyDelta)
        ) {
          this.commit({
            lastNotice: `Too tired to ${activity.displayName.toLowerCase()}.`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const clockResult = advanceClockByGameMinutes(
          this.state.clock,
          activity.durationMinutes,
        );

        this.commitWithTimeEffects({
          clock: clockResult.state,
          energy: clampEnergy(this.state.energy + activity.energyDelta),
          studyScore: Math.max(
            0,
            this.state.studyScore + activity.studyProgressDelta,
          ),
          lastNotice: `${activity.displayName} (${activity.durationMinutes}m).`,
        });

        return this.buildClockEvents(clockResult.dayRolledOver);
      }

      case "apply_character_draft": {
        const validation = validateCharacterDraft(
          command.draft,
          this.characterRegistry,
        );

        if (!validation.ok) {
          this.commit({
            lastNotice: validation.errors[0] ?? "Character draft is invalid.",
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const cashBonusDelta =
          validation.resolvedProfile.startingCashBonusCents -
          this.state.protagonist.startingCashBonusCents;

        this.commit({
          protagonist: validation.resolvedProfile,
          cashCents: Math.max(0, this.state.cashCents + cashBonusDelta),
          lastNotice: `Updated protagonist profile: ${validation.resolvedProfile.displayName}.`,
        });

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "talk_to_npc": {
        const npc = this.npcCatalog.find(
          (candidate) => candidate.npcId === command.npcId,
        );
        if (!npc) {
          return [];
        }

        const resolvedLoc = resolveNpcLocation(
          npc,
          this.state.clock.totalGameMinutes,
        );
        if (
          !this.state.activePlaceId ||
          resolvedLoc.placeId !== this.state.activePlaceId
        ) {
          this.commit({
            lastNotice: `${npc.displayName} is not here right now.`,
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const parts = getClockParts(this.state.clock.totalGameMinutes);
        const existingRel = this.state.relationships.find(
          (rel) => rel.npcId === npc.npcId,
        ) ?? {
          npcId: npc.npcId,
          affinity: 10,
          trust: 10,
          lastSpokenDay: null,
        };

        const outcome = resolveDialogueTurn({
          npc,
          relationship: existingRel,
          topicId: command.topicId,
          protagonist: this.state.protagonist,
          dayNumber: parts.dayNumber,
          studentRank: this.state.studentRank,
          realizer: this.dialogueRealizer,
        });

        const nextRelationships = this.state.relationships.some(
          (rel) => rel.npcId === npc.npcId,
        )
          ? this.state.relationships.map((rel) =>
              rel.npcId === npc.npcId ? outcome.updatedRelationship : rel,
            )
          : [...this.state.relationships, outcome.updatedRelationship];

        this.commit({
          relationships: nextRelationships,
          activeDialogue: outcome.turn,
          lastNotice: `Talked with ${npc.displayName} (Affinity ${outcome.turn.affinity}).`,
        });

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "close_dialogue": {
        if (this.state.activeDialogue === null) {
          return [];
        }

        this.commit({ activeDialogue: null });
        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "apply_studio_npc_catalog": {
        if (command.npcs.length === 0) {
          return [];
        }
        this.npcCatalog = command.npcs;
        const existingById = new Map(
          this.state.relationships.map((rel) => [rel.npcId, rel]),
        );
        const mergedRelationships = command.npcs.map(
          (npc) =>
            existingById.get(npc.npcId) ?? {
              npcId: npc.npcId,
              affinity: 10,
              trust: 10,
              lastSpokenDay: null,
            },
        );
        this.commit({
          relationships: mergedRelationships,
          ...(command.silent
            ? {}
            : {
                lastNotice: `Applied Studio roster (${command.npcs.length} NPCs synced).`,
              }),
        });
        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "pay_motel_rent": {
        if (this.state.activePlaceId !== "place_home") {
          this.commit({
            lastNotice: "Return to Cedarway Motel to pay your weekly rent.",
          });
          return [
            {
              type: "hud_projection_updated",
              projection: this.getHudProjection(),
            },
          ];
        }

        const parts = getClockParts(this.state.clock.totalGameMinutes);
        const result = payWeeklyMotelRent({
          lease: this.state.motelLease,
          cashCents: this.state.cashCents,
          currentDayNumber: parts.dayNumber,
        });

        if (!result.ok) {
          this.commit({ lastNotice: result.reason });
        } else {
          this.commit({
            cashCents: result.cashCents,
            motelLease: result.lease,
            lastNotice: result.notice,
          });
        }

        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }

      case "adjust_cash": {
        const nextCash = Math.max(
          0,
          Math.round(this.state.cashCents + command.deltaCents),
        );
        this.commit({
          cashCents: nextCash,
          ...(command.notice !== undefined
            ? { lastNotice: command.notice }
            : {}),
        });
        return [
          {
            type: "hud_projection_updated",
            projection: this.getHudProjection(),
          },
        ];
      }
    }
  }

  public tick(deltaRealMs: number): readonly SimulationEvent[] {
    if (this.state.status !== "running") {
      return [];
    }

    const result = advanceClockByRealMs(this.state.clock, deltaRealMs);

    if (result.advancedGameMinutes <= 0) {
      this.state = {
        ...this.state,
        clock: result.state,
      };
      return [];
    }

    this.commitWithTimeEffects({ clock: result.state });
    return this.buildClockEvents(result.dayRolledOver);
  }

  private commitWithTimeEffects(
    partial: Partial<CanonicalSimulationState>,
  ): void {
    const nextClock = partial.clock ?? this.state.clock;
    const baseItems = partial.itemInstances ?? this.state.itemInstances;
    const baseParcels = partial.parcels ?? this.state.parcels;
    const baseSeq = partial.nextItemSeq ?? this.state.nextItemSeq;
    const baseStudy = partial.studyScore ?? this.state.studyScore;
    const baseCompletedExams =
      partial.completedExamDays ?? this.state.completedExamDays;

    const delivery = processParcelDeliveries(
      baseParcels,
      baseItems,
      nextClock.totalGameMinutes,
      baseSeq,
    );

    const parts = getClockParts(nextClock.totalGameMinutes);
    const dueExamDay = findDueExamDay(parts.dayNumber, baseCompletedExams);

    let nextStudentRank = partial.studentRank ?? this.state.studentRank;
    let nextCompletedExams = baseCompletedExams;
    let examNotice: string | null = null;

    if (dueExamDay !== null) {
      const evaluation = evaluateSeniorExam({
        dayNumber: dueExamDay,
        studyScore: baseStudy,
        intellect: this.state.protagonist.effectiveAttributes.intellect,
        composure: this.state.protagonist.effectiveAttributes.composure,
      });
      nextStudentRank = evaluation.studentRank;
      nextCompletedExams = [...baseCompletedExams, dueExamDay];
      examNotice = evaluation.notice;
    }

    const baseEmployment = partial.employment ?? this.state.employment;
    const baseWorkedJobKeys = partial.workedJobKeys ?? this.state.workedJobKeys;
    const rollover = evaluateMissedShiftsOnRollover({
      employment: baseEmployment,
      currentDayNumber: parts.dayNumber,
      workedJobKeys: baseWorkedJobKeys,
    });

    const notices: string[] = [];
    if (partial.lastNotice) {
      notices.push(partial.lastNotice);
    }
    if (delivery.deliveredLabels.length > 0) {
      notices.push(
        `Parcel delivered to Home Hallway: ${delivery.deliveredLabels.join(", ")}.`,
      );
    }
    if (examNotice) {
      notices.push(examNotice);
    }
    for (const missedNotice of rollover.notices) {
      notices.push(missedNotice);
    }

    this.commit({
      ...partial,
      parcels: delivery.parcels,
      itemInstances: delivery.itemInstances,
      nextItemSeq: delivery.nextItemSeq,
      studentRank: nextStudentRank,
      completedExamDays: nextCompletedExams,
      employment: rollover.employment,
      ...(notices.length > 0
        ? { lastNotice: notices.join(" ") }
        : partial.lastNotice === null
          ? { lastNotice: null }
          : {}),
    });
  }

  private commit(partial: Partial<CanonicalSimulationState>): void {
    this.state = {
      ...this.state,
      ...partial,
      revision: this.state.revision + 1,
    };
  }

  private buildClockEvents(dayRolledOver: boolean): readonly SimulationEvent[] {
    const hudProjection = this.getHudProjection();
    const events: SimulationEvent[] = [
      {
        type: "hud_projection_updated",
        projection: hudProjection,
      },
    ];

    if (dayRolledOver) {
      events.push({
        type: "day_rolled_over",
        dayNumber: hudProjection.clock.dayNumber,
        weekday: hudProjection.clock.weekday,
      });
    }

    return events;
  }
}
