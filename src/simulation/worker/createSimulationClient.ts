import { buildActivitiesProjection } from "../../activities/activitySystem";
import {
  DEFAULT_STARTING_ENERGY,
  INITIAL_ACTIVITY_CATALOG,
  createInitialShopStock,
} from "../../activities/initialActivityCatalog";
import { createDefaultProtagonistProfile } from "../../characters/characterCreation";
import type { CharacterDraft } from "../../characters/contracts";
import type {
  ItemLocation,
  TerminalDisposition,
} from "../../items/contracts";
import {
  INITIAL_ITEM_CATALOG,
  createInitialItemInstances,
} from "../../items/initialItemCatalog";
import { buildInventoryProjection } from "../../items/inventory";
import type { DialogueTopicId } from "../../narrative/dialogueSeam";
import { getUpcomingExamInfo } from "../../narrative/examCycle";
import {
  INITIAL_NPC_CATALOG,
  listNpcsAtPlace,
  type NpcDefinition,
} from "../../narrative/npcSchedules";
import { INITIAL_WORLD_CATALOG } from "../../world/catalog/initialWorldCatalog";
import { WorldRegistry } from "../../world/registry";
import {
  createInitialClockState,
  getClockParts,
  type ClockSpeedMultiplier,
  type Weekday,
} from "../clock/worldClock";
import {
  buildMotelLeaseProjection,
  createInitialMotelLease,
} from "../motelLease";
import { DEFAULT_STARTING_CASH_CENTS } from "../persistence/saveContracts";
import type { HudProjection } from "../projections";
import type {
  SimulationCommand,
  SimulationEvent,
  WorkerRequestMessage,
  WorkerResponseMessage,
} from "../protocol";

export type HudProjectionListener = (projection: HudProjection) => void;
export type SimulationEventListener = (event: SimulationEvent) => void;

export interface SimulationClient {
  getHudProjection: () => HudProjection;
  subscribeHud: (listener: HudProjectionListener) => () => void;
  subscribeEvents: (listener: SimulationEventListener) => () => void;
  start: () => void;
  setClockPaused: (paused: boolean) => void;
  setClockSpeed: (speedMultiplier: ClockSpeedMultiplier) => void;
  advanceClockMinutes: (minutes: number) => void;
  travelToPlace: (
    placeId: string,
    viewId?: string,
    travelMinutes?: number,
  ) => void;
  takeBus: (lineId: string, toStopId: string) => void;
  switchView: (viewId: string) => void;
  enterFocus: (focusId: string) => void;
  exitFocus: () => void;
  moveItem: (itemInstanceId: string, destination: ItemLocation) => void;
  disposeItem: (
    itemInstanceId: string,
    disposition: TerminalDisposition,
  ) => void;
  buyShopItem: (shopId: string, definitionId: string) => void;
  orderParcel: (definitionId: string) => void;
  workShift: (jobId: string) => void;
  applyForJob: (jobId: string, scheduledDays: readonly Weekday[]) => void;
  requestExamShiftPass: (jobId: string) => void;
  completeInteractiveShift: (params: {
    readonly jobId: string;
    readonly accuracyPercent: number;
    readonly rawTipsCents: number;
    readonly extraStudyScore: number;
    readonly mainCastVisitorId?: string | null;
    readonly mainCastAffinityDelta?: number;
    readonly silhouetteIdsMet?: readonly string[];
    readonly quickShift?: boolean;
  }) => void;
  interactSilhouetteNpc: (silhouetteId: string, choiceIndex: 0 | 1) => void;
  performActivity: (activityId: string) => void;
  applyCharacterDraft: (draft: CharacterDraft) => void;
  talkToNpc: (npcId: string, topicId: DialogueTopicId) => void;
  closeDialogue: () => void;
  payMotelRent: () => void;
  adjustCash: (deltaCents: number, notice?: string) => void;
  applyStudioNpcCatalog: (
    npcs: readonly NpcDefinition[],
    silent?: boolean,
  ) => void;
  dispose: () => void;
}

function createInitialHudProjection(): HudProjection {
  const initialClock = createInitialClockState();
  const parts = getClockParts(initialClock.totalGameMinutes);
  const registry = new WorldRegistry(INITIAL_WORLD_CATALOG);
  const defaultPlace = registry.getPlace(registry.getTown().defaultPlaceId);
  const activePlaceId = defaultPlace?.placeId ?? null;
  const protagonist = createDefaultProtagonistProfile();
  const examInfo = getUpcomingExamInfo(parts.dayNumber);

  return {
    revision: 0,
    simulationStatus: "starting",
    clock: {
      dayNumber: parts.dayNumber,
      weekday: parts.weekday,
      hour: parts.hour,
      minute: parts.minute,
      minuteOfDay: parts.minuteOfDay,
      totalGameMinutes: initialClock.totalGameMinutes,
      formattedTime: parts.formattedTime,
      formattedDay: parts.formattedDay,
      paused: initialClock.paused,
      speedMultiplier: initialClock.speedMultiplier,
    },
    cashCents: DEFAULT_STARTING_CASH_CENTS,
    motelLease: buildMotelLeaseProjection(
      createInitialMotelLease(),
      parts.dayNumber,
    ),
    activePlaceId,
    activeViewId: defaultPlace?.defaultViewId ?? null,
    activeFocusId: null,
    lastNotice: null,
    inventory: buildInventoryProjection(
      createInitialItemInstances(),
      INITIAL_ITEM_CATALOG,
      activePlaceId,
    ),
    activities: buildActivitiesProjection({
      activePlaceId,
      totalGameMinutes: initialClock.totalGameMinutes,
      energy: DEFAULT_STARTING_ENERGY,
      studyScore: 0,
      shopStock: createInitialShopStock(),
      parcels: [],
      workedJobKeys: [],
      activityCatalog: INITIAL_ACTIVITY_CATALOG,
      itemCatalog: INITIAL_ITEM_CATALOG,
    }),
    protagonist: {
      displayName: protagonist.displayName,
      baseAttributes: protagonist.baseAttributes,
      effectiveAttributes: protagonist.effectiveAttributes,
      traitIds: protagonist.traitIds,
      perkIds: protagonist.perkIds,
      appearance: protagonist.appearance,
      expression: protagonist.expression,
    },
    narrative: {
      presentNpcs: listNpcsAtPlace(
        INITIAL_NPC_CATALOG,
        activePlaceId,
        initialClock.totalGameMinutes,
      ).map((npc) => ({
        npcId: npc.npcId,
        displayName: npc.displayName,
        roleLabel: npc.roleLabel,
        viewId: npc.viewId,
        activityLabel: npc.activityLabel,
        expression: npc.expression,
        affinity: 10,
        trust: 10,
      })),
      ambientSilhouettes: [],
      activeDialogue: null,
      exam: {
        studentRank: null,
        nextExamKind: examInfo.nextExamKind,
        nextExamDayNumber: examInfo.examDayNumber,
        daysUntilExam: examInfo.daysUntilExam,
      },
    },
  };
}

export function createSimulationClient(): SimulationClient {
  const hudListeners = new Set<HudProjectionListener>();
  const eventListeners = new Set<SimulationEventListener>();

  let latestHud = createInitialHudProjection();
  let requestCounter = 0;
  let disposed = false;
  let worker: Worker | null = null;

  const notifyHud = (projection: HudProjection): void => {
    latestHud = projection;

    for (const listener of hudListeners) {
      listener(latestHud);
    }
  };

  const notifyEvent = (event: SimulationEvent): void => {
    if (event.type === "hud_projection_updated") {
      notifyHud(event.projection);
    }

    for (const listener of eventListeners) {
      listener(event);
    }
  };

  const handleWorkerMessage = (
    event: MessageEvent<WorkerResponseMessage>,
  ): void => {
    if (disposed) {
      return;
    }

    const message = event.data;

    if (message.kind === "event") {
      notifyEvent(message.event);
      return;
    }

    if (
      message.kind === "query_result" &&
      message.queryType === "get_hud_projection"
    ) {
      notifyHud(message.payload as HudProjection);
    }
  };

  const handleWorkerError = (): void => {
    if (disposed) {
      return;
    }

    notifyHud({
      ...latestHud,
      simulationStatus: "error",
    });
  };

  const sendCommand = (command: SimulationCommand): void => {
    if (disposed || !worker) {
      return;
    }

    requestCounter += 1;
    const message: WorkerRequestMessage = {
      kind: "command",
      requestId: `cmd_${requestCounter}`,
      command,
    };
    worker.postMessage(message);
  };

  try {
    worker = new Worker(new URL("./simulationWorker.ts", import.meta.url), {
      type: "module",
    });
    worker.addEventListener("message", handleWorkerMessage);
    worker.addEventListener("error", handleWorkerError);
  } catch {
    latestHud = {
      ...latestHud,
      simulationStatus: "error",
    };
  }

  return {
    getHudProjection: () => latestHud,
    subscribeHud: (listener) => {
      if (disposed) {
        return () => {};
      }

      hudListeners.add(listener);
      listener(latestHud);

      return () => {
        hudListeners.delete(listener);
      };
    },
    subscribeEvents: (listener) => {
      if (disposed) {
        return () => {};
      }

      eventListeners.add(listener);

      return () => {
        eventListeners.delete(listener);
      };
    },
    start: () => {
      sendCommand({ type: "start_simulation" });
    },
    setClockPaused: (paused) => {
      sendCommand({ type: "set_clock_paused", paused });
    },
    setClockSpeed: (speedMultiplier) => {
      sendCommand({ type: "set_clock_speed", speedMultiplier });
    },
    advanceClockMinutes: (minutes) => {
      sendCommand({ type: "advance_clock_minutes", minutes });
    },
    travelToPlace: (placeId, viewId, travelMinutes) => {
      sendCommand({
        type: "travel_to_place",
        placeId,
        viewId,
        travelMinutes,
      });
    },
    takeBus: (lineId, toStopId) => {
      sendCommand({
        type: "take_bus",
        lineId,
        toStopId,
      });
    },
    switchView: (viewId) => {
      sendCommand({ type: "switch_view", viewId });
    },
    enterFocus: (focusId) => {
      sendCommand({ type: "enter_focus", focusId });
    },
    exitFocus: () => {
      sendCommand({ type: "exit_focus" });
    },
    moveItem: (itemInstanceId, destination) => {
      sendCommand({
        type: "move_item",
        itemInstanceId,
        destination,
      });
    },
    disposeItem: (itemInstanceId, disposition) => {
      sendCommand({
        type: "dispose_item",
        itemInstanceId,
        disposition,
      });
    },
    buyShopItem: (shopId, definitionId) => {
      sendCommand({
        type: "buy_shop_item",
        shopId,
        definitionId,
      });
    },
    orderParcel: (definitionId) => {
      sendCommand({
        type: "order_parcel",
        definitionId,
      });
    },
    workShift: (jobId) => {
      sendCommand({
        type: "work_shift",
        jobId,
      });
    },
    applyForJob: (jobId, scheduledDays) => {
      sendCommand({
        type: "apply_for_job",
        jobId,
        scheduledDays,
      });
    },
    requestExamShiftPass: (jobId) => {
      sendCommand({
        type: "request_exam_shift_pass",
        jobId,
      });
    },
    completeInteractiveShift: (params) => {
      sendCommand({
        type: "complete_interactive_shift",
        ...params,
      });
    },
    interactSilhouetteNpc: (silhouetteId, choiceIndex) => {
      sendCommand({
        type: "interact_silhouette_npc",
        silhouetteId,
        choiceIndex,
      });
    },
    performActivity: (activityId) => {
      sendCommand({
        type: "perform_activity",
        activityId,
      });
    },
    applyCharacterDraft: (draft) => {
      sendCommand({
        type: "apply_character_draft",
        draft,
      });
    },
    talkToNpc: (npcId, topicId) => {
      sendCommand({
        type: "talk_to_npc",
        npcId,
        topicId,
      });
    },
    closeDialogue: () => {
      sendCommand({ type: "close_dialogue" });
    },
    payMotelRent: () => {
      sendCommand({ type: "pay_motel_rent" });
    },
    adjustCash: (deltaCents, notice) => {
      sendCommand({ type: "adjust_cash", deltaCents, notice });
    },
    applyStudioNpcCatalog: (npcs, silent = false) => {
      sendCommand({ type: "apply_studio_npc_catalog", npcs, silent });
    },
    dispose: () => {
      if (disposed) {
        return;
      }

      if (worker) {
        sendCommand({ type: "stop_simulation" });
        worker.removeEventListener("message", handleWorkerMessage);
        worker.removeEventListener("error", handleWorkerError);
        worker.terminate();
        worker = null;
      }

      disposed = true;
      hudListeners.clear();
      eventListeners.clear();
    },
  };
}
