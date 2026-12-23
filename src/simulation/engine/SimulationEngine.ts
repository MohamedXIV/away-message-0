import { INITIAL_WORLD_CATALOG } from "../../world/catalog/initialWorldCatalog";
import type { WorldCatalog } from "../../world/contracts";
import { WorldRegistry } from "../../world/registry";
import {
  advanceClockByGameMinutes,
  advanceClockByRealMs,
  createInitialClockState,
  getClockParts,
  type WorldClockState,
} from "../clock/worldClock";
import {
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
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly activeFocusId: string | null;
}

export class SimulationEngine {
  private readonly worldRegistry: WorldRegistry;
  private state: CanonicalSimulationState;

  public constructor(
    startMinuteOfDay?: number,
    worldCatalog: WorldCatalog = INITIAL_WORLD_CATALOG,
  ) {
    this.worldRegistry = new WorldRegistry(worldCatalog);

    const defaultPlace = this.worldRegistry.getPlace(
      this.worldRegistry.getTown().defaultPlaceId,
    );

    this.state = {
      status: "starting",
      revision: 0,
      clock: createInitialClockState(startMinuteOfDay),
      activePlaceId: defaultPlace?.placeId ?? null,
      activeViewId: defaultPlace?.defaultViewId ?? null,
      activeFocusId: null,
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
      activePlaceId: save.simulation.activePlaceId,
      activeViewId: save.simulation.activeViewId,
      activeFocusId: null,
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
        formattedTime: parts.formattedTime,
        formattedDay: parts.formattedDay,
        paused: this.state.clock.paused,
        speedMultiplier: this.state.clock.speedMultiplier,
      },
      activePlaceId: this.state.activePlaceId,
      activeViewId: this.state.activeViewId,
      activeFocusId: this.state.activeFocusId,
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

        const travelMinutes = command.travelMinutes ?? 0;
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

        this.commit({ activeFocusId: null });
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
