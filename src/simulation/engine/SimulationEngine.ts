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
import type { SimulationCommand, SimulationEvent } from "../protocol";

export interface CanonicalSimulationState {
  readonly status: SimulationStatus;
  readonly revision: number;
  readonly clock: WorldClockState;
  readonly cashCents: number;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly activeFocusId: string | null;
  readonly lastNotice: string | null;
  readonly itemInstances: readonly ItemInstance[];
}

export class SimulationEngine {
  private readonly worldRegistry: WorldRegistry;
  private readonly transitCatalog: TransitCatalog;
  private readonly itemCatalog: ItemCatalog;
  private state: CanonicalSimulationState;

  public constructor(
    startMinuteOfDay?: number,
    worldCatalog: WorldCatalog = INITIAL_WORLD_CATALOG,
    transitCatalog: TransitCatalog = INITIAL_TRANSIT_CATALOG,
    startingCashCents = DEFAULT_STARTING_CASH_CENTS,
    itemCatalog: ItemCatalog = INITIAL_ITEM_CATALOG,
  ) {
    this.worldRegistry = new WorldRegistry(worldCatalog);
    this.transitCatalog = transitCatalog;
    this.itemCatalog = itemCatalog;

    const defaultPlace = this.worldRegistry.getPlace(
      this.worldRegistry.getTown().defaultPlaceId,
    );

    this.state = {
      status: "starting",
      revision: 0,
      clock: createInitialClockState(startMinuteOfDay),
      cashCents: Math.max(0, Math.floor(startingCashCents)),
      activePlaceId: defaultPlace?.placeId ?? null,
      activeViewId: defaultPlace?.defaultViewId ?? null,
      activeFocusId: null,
      lastNotice: null,
      itemInstances: createInitialItemInstances(itemCatalog),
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
      activePlaceId: save.simulation.activePlaceId,
      activeViewId: save.simulation.activeViewId,
      activeFocusId: null,
      lastNotice: null,
      itemInstances:
        save.simulation.itemInstances ??
        createInitialItemInstances(this.itemCatalog),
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
      activePlaceId: this.state.activePlaceId,
      activeViewId: this.state.activeViewId,
      activeFocusId: this.state.activeFocusId,
      lastNotice: this.state.lastNotice,
      inventory: buildInventoryProjection(
        this.state.itemInstances,
        this.itemCatalog,
        this.state.activePlaceId,
      ),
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

        this.commit({ clock: result.state });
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

        this.commit({
          clock: clockResult.state,
          activePlaceId: targetPlace.placeId,
          activeViewId: targetView.viewId,
          activeFocusId: null,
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

        this.commit({
          clock: clockResult.state,
          cashCents: this.state.cashCents - quote.fareCents,
          activePlaceId: quote.toPlaceId,
          activeViewId: quote.toViewId,
          activeFocusId: null,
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

    this.commit({ clock: result.state });
    return this.buildClockEvents(result.dayRolledOver);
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
