import { SimulationEngine } from "../engine/SimulationEngine";
import type {
  SimulationEvent,
  WorkerRequestMessage,
  WorkerResponseMessage,
} from "../protocol";

interface SimulationWorkerScope {
  postMessage: (message: WorkerResponseMessage) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<WorkerRequestMessage>) => void,
  ) => void;
  setInterval: (handler: () => void, timeoutMs: number) => number;
  clearInterval: (id: number) => void;
}

const WORKER_TICK_INTERVAL_MS = 250;
const MAX_TICK_DELTA_MS = 5000;

const workerScope = globalThis as unknown as SimulationWorkerScope;
const engine = new SimulationEngine();

let tickTimerId: number | null = null;
let lastTickTimestampMs: number | null = null;

function emitEvents(events: readonly SimulationEvent[]): void {
  for (const event of events) {
    workerScope.postMessage({
      kind: "event",
      event,
    });
  }
}

function stopTickLoop(): void {
  if (tickTimerId !== null) {
    workerScope.clearInterval(tickTimerId);
    tickTimerId = null;
  }

  lastTickTimestampMs = null;
}

function startTickLoop(): void {
  if (tickTimerId !== null) {
    return;
  }

  lastTickTimestampMs = performance.now();
  tickTimerId = workerScope.setInterval(() => {
    const nowMs = performance.now();
    const rawDeltaMs =
      lastTickTimestampMs === null ? WORKER_TICK_INTERVAL_MS : nowMs - lastTickTimestampMs;
    lastTickTimestampMs = nowMs;

    const clampedDeltaMs = Math.min(MAX_TICK_DELTA_MS, Math.max(0, rawDeltaMs));
    const events = engine.tick(clampedDeltaMs);
    emitEvents(events);
  }, WORKER_TICK_INTERVAL_MS);
}

workerScope.addEventListener("message", (messageEvent) => {
  const request = messageEvent.data;

  if (request.kind === "command") {
    try {
      const events = engine.handleCommand(request.command);

      if (request.command.type === "start_simulation") {
        startTickLoop();
      } else if (request.command.type === "stop_simulation") {
        stopTickLoop();
      }

      workerScope.postMessage({
        kind: "ack",
        requestId: request.requestId,
        ok: true,
      });
      emitEvents(events);
    } catch (error) {
      workerScope.postMessage({
        kind: "ack",
        requestId: request.requestId,
        ok: false,
        errorMessage:
          error instanceof Error ? error.message : "Simulation command failed.",
      });
    }
    return;
  }

  if (request.kind === "query") {
    const payload =
      request.query.type === "get_hud_projection"
        ? engine.getHudProjection()
        : engine.getPlaceFocusProjection();

    workerScope.postMessage({
      kind: "query_result",
      requestId: request.requestId,
      queryType: request.query.type,
      payload,
    });
  }
});
