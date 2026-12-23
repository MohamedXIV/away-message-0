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
}

export class SimulationEngine {
  private state: CanonicalSimulationState;

  public constructor(startMinuteOfDay?: number) {
    this.state = {
      status: "starting",
      revision: 0,
      clock: createInitialClockState(startMinuteOfDay),
      activePlaceId: null,
      activeViewId: null,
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
    };
  }

  public getPlaceFocusProjection(): PlaceFocusProjection {
    return {
      revision: this.state.revision,
      activePlaceId: this.state.activePlaceId,
      activeViewId: this.state.activeViewId,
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
