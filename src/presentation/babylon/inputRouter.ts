import type { Scene } from "@babylonjs/core";

import type {
  HotspotCursorHint,
  HotspotDescriptor,
  WorldInteractionEvent,
  WorldInteractionKind,
  WorldInteractionListener,
} from "./contracts";
import type { PlaceStage } from "./placeStage";

function mapCursorHintToCss(hint: HotspotCursorHint | undefined): string {
  switch (hint) {
    case "inspect":
      return "zoom-in";
    case "pointer":
    case "travel":
      return "pointer";
    case "default":
    case undefined:
      return "default";
  }
}

export class WorldInputRouter {
  private readonly canvas: HTMLCanvasElement;
  private readonly scene: Scene;
  private readonly stage: PlaceStage;
  private readonly listeners = new Set<WorldInteractionListener>();
  private inputBlocked = false;
  private disposed = false;

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (this.disposed || this.inputBlocked) {
      return;
    }

    if (event.button !== 0) {
      return;
    }

    this.dispatchInteraction(event, "hotspot_primary");
  };

  private readonly handleContextMenu = (event: MouseEvent): void => {
    if (this.disposed) {
      return;
    }

    event.preventDefault();

    if (this.inputBlocked) {
      return;
    }

    this.dispatchInteraction(event, "hotspot_context");
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (this.disposed || this.inputBlocked) {
      this.canvas.style.cursor = "default";
      return;
    }

    const hotspot = this.pickHotspot(event.clientX, event.clientY);
    this.canvas.style.cursor = hotspot
      ? mapCursorHintToCss(hotspot.cursorHint ?? "pointer")
      : "default";
  };

  public constructor(
    canvas: HTMLCanvasElement,
    scene: Scene,
    stage: PlaceStage,
  ) {
    this.canvas = canvas;
    this.scene = scene;
    this.stage = stage;

    canvas.addEventListener("pointerdown", this.handlePointerDown);
    canvas.addEventListener("contextmenu", this.handleContextMenu);
    canvas.addEventListener("pointermove", this.handlePointerMove);
  }

  public isInputBlocked(): boolean {
    return this.inputBlocked;
  }

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;

    if (blocked) {
      this.canvas.style.cursor = "default";
    }
  }

  public subscribe(listener: WorldInteractionListener): () => void {
    if (this.disposed) {
      return () => {};
    }

    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("contextmenu", this.handleContextMenu);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.style.cursor = "default";
    this.listeners.clear();
  }

  private pickHotspot(
    clientX: number,
    clientY: number,
  ): HotspotDescriptor | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const pickResult = this.scene.pick(x, y);

    if (!pickResult?.hit || !pickResult.pickedMesh) {
      return null;
    }

    return this.stage.resolveHotspotFromMetadata(pickResult.pickedMesh.metadata);
  }

  private dispatchInteraction(
    event: MouseEvent,
    hotspotKind: Extract<
      WorldInteractionKind,
      "hotspot_primary" | "hotspot_context"
    >,
  ): void {
    const hotspot = this.pickHotspot(event.clientX, event.clientY);
    const stageState = this.stage.getState();

    const payload: WorldInteractionEvent = {
      kind: hotspot ? hotspotKind : "background_click",
      placeId: stageState.placeId,
      viewId: stageState.viewId,
      hotspotId: hotspot?.hotspotId ?? null,
      targetId: hotspot?.targetId ?? null,
      clientX: event.clientX,
      clientY: event.clientY,
    };

    for (const listener of this.listeners) {
      listener(payload);
    }
  }
}
