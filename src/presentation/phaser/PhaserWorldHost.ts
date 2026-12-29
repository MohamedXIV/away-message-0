import Phaser from "phaser";

import { createInitialMutableProps } from "../../world/mutableProps";

import {
  DEFAULT_PRESENTATION_MODE,
  type AssetManifestEntry,
  type PlacePresentationDescriptor,
  type PresentationMode,
  type SceneEnvironmentInput,
  type WorldHostConfig,
  type WorldHostHandle,
  type WorldHostListener,
  type WorldHostSnapshot,
  type WorldInteractionEvent,
  type WorldInteractionListener,
} from "./contracts";
import { WorldStageScene } from "./WorldStageScene";

export class PhaserWorldHost implements WorldHostHandle {
  private readonly container: HTMLElement;
  private readonly listeners = new Set<WorldHostListener>();
  private readonly interactionListeners = new Set<WorldInteractionListener>();
  private readonly assets = new Map<string, AssetManifestEntry>();
  private readonly resizeObserver: ResizeObserver | null;

  private game: Phaser.Game | null = null;
  private scene: WorldStageScene | null = null;
  private activePlace: PlacePresentationDescriptor | null = null;
  private activeViewId: string | null = null;
  private activeMode: PresentationMode;
  private inputBlocked = false;
  private environment: SceneEnvironmentInput = {
    minuteOfDay: 8 * 60 + 30,
    weather: "clear",
    mutableProps: createInitialMutableProps(),
    reducedMotion: false,
  };
  private snapshot: WorldHostSnapshot;
  private renderPaused = false;
  private disposed = false;

  constructor(container: HTMLElement, config: WorldHostConfig = {}) {
    this.container = container;
    this.activeMode = config.initialMode ?? DEFAULT_PRESENTATION_MODE;

    const rect = container.getBoundingClientRect();
    const initialW = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
    const initialH = Math.max(240, Math.round(rect.height || window.innerHeight || 720));

    this.snapshot = {
      status: "initializing",
      activeMode: this.activeMode,
      activePlaceId: null,
      activeViewId: null,
      renderedViewId: null,
      isViewLoading: false,
      inputBlocked: false,
      viewport: { width: initialW, height: initialH },
      errorMessage: null,
    };

    try {
      const stageScene = new WorldStageScene(
        {
          onReady: () => {
            if (this.disposed) return;
            this.updateSnapshot({ status: "ready", errorMessage: null });
            this.pushStateToScene();
          },
          onInteraction: (event) => {
            if (this.disposed) return;
            this.emitInteraction(event);
          },
          onViewRendered: (viewId) => {
            if (this.disposed) return;
            this.updateSnapshot({
              renderedViewId: viewId,
              isViewLoading: this.activeViewId !== viewId,
            });
          },
        },
        {
          mode: this.activeMode,
          place: this.activePlace,
          viewId: this.activeViewId,
          assets: this.assets,
          environment: this.environment,
          inputBlocked: this.inputBlocked,
        },
      );
      this.scene = stageScene;

      this.game = new Phaser.Game({
        type: Phaser.WEBGL,
        parent: container,
        width: initialW,
        height: initialH,
        backgroundColor: "#0f0d14",
        banner: false,
        disableContextMenu: true,
        audio: { noAudio: true },
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.NO_CENTER,
          width: initialW,
          height: initialH,
        },
        render: {
          antialias: config.antialias ?? true,
          powerPreference: "high-performance",
          maxLights: 16,
          roundPixels: false,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        },
        scene: [stageScene],
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to initialize Phaser 4.3 WebGL stage";
      this.updateSnapshot({
        status: "error",
        errorMessage: message,
      });
    }

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.resize();
      });
      this.resizeObserver.observe(container);
    } else {
      this.resizeObserver = null;
    }
  }

  public getSnapshot(): WorldHostSnapshot {
    return this.snapshot;
  }

  public subscribe(listener: WorldHostListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeInteractions(listener: WorldInteractionListener): () => void {
    this.interactionListeners.add(listener);
    return () => {
      this.interactionListeners.delete(listener);
    };
  }

  public registerAssets(entries: readonly AssetManifestEntry[]): void {
    if (this.disposed) return;
    for (const entry of entries) {
      this.assets.set(entry.assetId, entry);
    }
    this.pushStateToScene();
  }

  public setPresentationMode(mode: PresentationMode): void {
    if (this.disposed || this.activeMode === mode) return;
    this.activeMode = mode;
    this.updateSnapshot({ activeMode: mode });
    this.pushStateToScene();
  }

  public setEnvironmentState(environment: SceneEnvironmentInput): void {
    if (this.disposed) return;
    this.environment = environment;
    this.pushStateToScene();
  }

  public setPointerNormalized(nx: number, ny: number): void {
    if (this.disposed) return;
    this.scene?.setPointerNormalized(nx, ny);
  }

  public loadPlace(
    place: PlacePresentationDescriptor,
    viewId?: string,
  ): void {
    if (this.disposed) return;
    const resolvedViewId = viewId ?? place.defaultViewId;
    const viewChanged =
      this.activePlace?.placeId !== place.placeId ||
      this.activeViewId !== resolvedViewId;
    this.activePlace = place;
    this.activeViewId = resolvedViewId;
    this.updateSnapshot({
      activePlaceId: place.placeId,
      activeViewId: resolvedViewId,
      isViewLoading:
        viewChanged || this.snapshot.renderedViewId !== resolvedViewId,
    });
    this.pushStateToScene();
  }

  public setView(viewId: string): void {
    if (this.disposed || this.activeViewId === viewId) return;
    this.activeViewId = viewId;
    this.updateSnapshot({
      activeViewId: viewId,
      isViewLoading: this.snapshot.renderedViewId !== viewId,
    });
    this.pushStateToScene();
  }

  public clearPlace(): void {
    if (this.disposed) return;
    this.activePlace = null;
    this.activeViewId = null;
    this.updateSnapshot({
      activePlaceId: null,
      activeViewId: null,
      renderedViewId: null,
      isViewLoading: false,
    });
    this.pushStateToScene();
  }

  public setInputBlocked(blocked: boolean): void {
    if (this.disposed || this.inputBlocked === blocked) return;
    this.inputBlocked = blocked;
    this.updateSnapshot({ inputBlocked: blocked });
    this.pushStateToScene();
  }

  public setRenderPaused(paused: boolean): void {
    if (this.disposed || !this.game || this.renderPaused === paused) return;
    this.renderPaused = paused;
    if (paused) {
      this.game.loop.sleep();
    } else {
      this.game.loop.wake();
    }
  }

  public resize(): void {
    if (this.disposed || !this.game) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
    const h = Math.max(240, Math.round(rect.height || window.innerHeight || 720));
    if (
      this.snapshot.viewport.width !== w ||
      this.snapshot.viewport.height !== h
    ) {
      this.game.scale.resize(w, h);
      this.updateSnapshot({ viewport: { width: w, height: h } });
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.resizeObserver?.disconnect();
    this.listeners.clear();
    this.interactionListeners.clear();
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
    this.scene = null;
    this.snapshot = {
      ...this.snapshot,
      status: "disposed",
    };
  }

  private pushStateToScene(): void {
    if (this.disposed || !this.scene) return;
    this.scene.applyState({
      mode: this.activeMode,
      place: this.activePlace,
      viewId: this.activeViewId,
      assets: this.assets,
      environment: this.environment,
      inputBlocked: this.inputBlocked,
    });
  }

  private updateSnapshot(patch: Partial<WorldHostSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }

  private emitInteraction(event: WorldInteractionEvent): void {
    for (const listener of this.interactionListeners) {
      listener(event);
    }
  }
}
