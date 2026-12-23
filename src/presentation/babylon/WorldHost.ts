import {
  ArcRotateCamera,
  Camera,
  Color4,
  Engine,
  FreeCamera,
  HemisphericLight,
  Scene,
  Vector3,
} from "@babylonjs/core";

import { AssetResolver } from "./assetResolver";
import {
  DEFAULT_PRESENTATION_MODE,
  type AssetManifestEntry,
  type PlacePresentationDescriptor,
  type PresentationMode,
  type ViewportDimensions,
  type WorldHostConfig,
  type WorldHostHandle,
  type WorldHostListener,
  type WorldHostSnapshot,
  type WorldInteractionListener,
} from "./contracts";
import { WorldInputRouter } from "./inputRouter";
import { PlaceStage } from "./placeStage";

const CLEAR_COLOR = new Color4(0.035, 0.04, 0.055, 1);
const DEFAULT_ORTHO_HALF_HEIGHT = 5;
const FALLBACK_ASPECT_RATIO = 16 / 9;

function readViewportDimensions(canvas: HTMLCanvasElement): ViewportDimensions {
  const width = Math.max(0, Math.round(canvas.clientWidth));
  const height = Math.max(0, Math.round(canvas.clientHeight));

  return { width, height };
}

function getAspectRatio(viewport: ViewportDimensions): number {
  return viewport.width > 0 && viewport.height > 0
    ? viewport.width / viewport.height
    : FALLBACK_ASPECT_RATIO;
}

function applyOrthographicBounds(
  camera: Camera,
  viewport: ViewportDimensions,
): void {
  const aspectRatio = getAspectRatio(viewport);
  const halfHeight = DEFAULT_ORTHO_HALF_HEIGHT;
  const halfWidth = halfHeight * aspectRatio;

  camera.orthoTop = halfHeight;
  camera.orthoBottom = -halfHeight;
  camera.orthoLeft = -halfWidth;
  camera.orthoRight = halfWidth;
}

function createCameraForMode(
  mode: PresentationMode,
  scene: Scene,
  viewport: ViewportDimensions,
): Camera {
  switch (mode) {
    case "2d_vn": {
      const camera = new FreeCamera(
        "away-world-camera-2d-vn",
        new Vector3(0, 0, -10),
        scene,
      );
      camera.setTarget(Vector3.Zero());
      camera.mode = Camera.ORTHOGRAPHIC_CAMERA;
      camera.minZ = 0.1;
      applyOrthographicBounds(camera, viewport);
      return camera;
    }

    case "2_5d": {
      const camera = new ArcRotateCamera(
        "away-world-camera-2-5d",
        -Math.PI / 2,
        Math.PI / 2.35,
        12,
        Vector3.Zero(),
        scene,
      );
      camera.minZ = 0.1;
      return camera;
    }

    case "isometric_3d": {
      const camera = new ArcRotateCamera(
        "away-world-camera-iso-3d",
        -Math.PI / 4,
        Math.PI / 3,
        18,
        Vector3.Zero(),
        scene,
      );
      camera.mode = Camera.ORTHOGRAPHIC_CAMERA;
      camera.minZ = 0.1;
      applyOrthographicBounds(camera, viewport);
      return camera;
    }

    case "full_3d": {
      const camera = new ArcRotateCamera(
        "away-world-camera-full-3d",
        -Math.PI / 2,
        Math.PI / 2.5,
        10,
        Vector3.Zero(),
        scene,
      );
      camera.minZ = 0.1;
      return camera;
    }
  }
}

export class WorldHost implements WorldHostHandle {
  private readonly canvas: HTMLCanvasElement;
  private readonly listeners = new Set<WorldHostListener>();
  private readonly assetResolver = new AssetResolver();
  private engine: Engine | null = null;
  private scene: Scene | null = null;
  private activeCamera: Camera | null = null;
  private placeStage: PlaceStage | null = null;
  private inputRouter: WorldInputRouter | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private disposed = false;
  private snapshot: WorldHostSnapshot;

  private readonly renderFrame = (): void => {
    if (this.disposed || !this.scene) {
      return;
    }

    this.scene.render();
  };

  private readonly handleResize = (): void => {
    this.resize();
  };

  public constructor(canvas: HTMLCanvasElement, config: WorldHostConfig = {}) {
    this.canvas = canvas;

    const initialMode = config.initialMode ?? DEFAULT_PRESENTATION_MODE;
    const initialViewport = readViewportDimensions(canvas);

    this.snapshot = {
      status: "initializing",
      activeMode: initialMode,
      activePlaceId: null,
      activeViewId: null,
      inputBlocked: false,
      viewport: initialViewport,
      errorMessage: null,
    };

    try {
      const engine = new Engine(canvas, config.antialias ?? true, {
        preserveDrawingBuffer: false,
        stencil: true,
        adaptToDeviceRatio: config.adaptToDeviceRatio ?? true,
      });

      const scene = new Scene(engine);
      scene.clearColor = CLEAR_COLOR.clone();

      new HemisphericLight(
        "away-world-ambient-light",
        new Vector3(0, 1, 0),
        scene,
      );

      const camera = createCameraForMode(initialMode, scene, initialViewport);
      scene.activeCamera = camera;

      const placeStage = new PlaceStage(scene, this.assetResolver);
      placeStage.resize(getAspectRatio(initialViewport));

      const inputRouter = new WorldInputRouter(canvas, scene, placeStage);

      this.engine = engine;
      this.scene = scene;
      this.activeCamera = camera;
      this.placeStage = placeStage;
      this.inputRouter = inputRouter;

      engine.runRenderLoop(this.renderFrame);
      window.addEventListener("resize", this.handleResize);

      if (typeof ResizeObserver !== "undefined") {
        const target = canvas.parentElement ?? canvas;
        this.resizeObserver = new ResizeObserver(() => {
          this.resize();
        });
        this.resizeObserver.observe(target);
      }

      this.updateSnapshot({
        status: "ready",
        viewport: readViewportDimensions(canvas),
        errorMessage: null,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to initialize Babylon.js presentation runtime.";

      this.updateSnapshot({
        status: "error",
        errorMessage: message,
      });
    }
  }

  public getSnapshot(): WorldHostSnapshot {
    return this.snapshot;
  }

  public subscribe(listener: WorldHostListener): () => void {
    if (this.disposed) {
      return () => {};
    }

    this.listeners.add(listener);
    listener(this.snapshot);

    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeInteractions(listener: WorldInteractionListener): () => void {
    if (this.disposed || !this.inputRouter) {
      return () => {};
    }

    return this.inputRouter.subscribe(listener);
  }

  public registerAssets(entries: readonly AssetManifestEntry[]): void {
    if (this.disposed) {
      return;
    }

    this.assetResolver.register(entries);
  }

  public setPresentationMode(mode: PresentationMode): void {
    if (this.disposed || mode === this.snapshot.activeMode) {
      return;
    }

    if (!this.scene) {
      this.updateSnapshot({ activeMode: mode });
      return;
    }

    const viewport = readViewportDimensions(this.canvas);
    const nextCamera = createCameraForMode(mode, this.scene, viewport);

    this.scene.activeCamera = nextCamera;
    this.activeCamera?.dispose();
    this.activeCamera = nextCamera;

    this.updateSnapshot({
      activeMode: mode,
      viewport,
    });
  }

  public loadPlace(
    place: PlacePresentationDescriptor,
    viewId?: string,
  ): void {
    if (this.disposed || !this.placeStage) {
      return;
    }

    const loaded = this.placeStage.loadPlace(place, viewId);
    this.updateSnapshot({
      activePlaceId: loaded.placeId,
      activeViewId: loaded.viewId,
    });
  }

  public setView(viewId: string): void {
    if (this.disposed || !this.placeStage) {
      return;
    }

    const loaded = this.placeStage.setView(viewId);
    this.updateSnapshot({
      activePlaceId: loaded.placeId,
      activeViewId: loaded.viewId,
    });
  }

  public clearPlace(): void {
    if (this.disposed || !this.placeStage) {
      return;
    }

    this.placeStage.clear();
    this.updateSnapshot({
      activePlaceId: null,
      activeViewId: null,
    });
  }

  public setInputBlocked(blocked: boolean): void {
    if (this.disposed || blocked === this.snapshot.inputBlocked) {
      return;
    }

    this.inputRouter?.setInputBlocked(blocked);
    this.updateSnapshot({ inputBlocked: blocked });
  }

  public resize(): void {
    if (this.disposed || !this.engine) {
      return;
    }

    this.engine.resize();

    const nextViewport = readViewportDimensions(this.canvas);
    const aspectRatio = getAspectRatio(nextViewport);

    if (
      this.activeCamera &&
      this.activeCamera.mode === Camera.ORTHOGRAPHIC_CAMERA
    ) {
      applyOrthographicBounds(this.activeCamera, nextViewport);
    }

    this.placeStage?.resize(aspectRatio);

    if (
      nextViewport.width !== this.snapshot.viewport.width ||
      nextViewport.height !== this.snapshot.viewport.height
    ) {
      this.updateSnapshot({ viewport: nextViewport });
    }
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    window.removeEventListener("resize", this.handleResize);

    this.inputRouter?.dispose();
    this.inputRouter = null;

    this.placeStage?.dispose();
    this.placeStage = null;

    this.assetResolver.disposeAll();

    if (this.engine) {
      this.engine.stopRenderLoop(this.renderFrame);
    }

    this.activeCamera?.dispose();
    this.activeCamera = null;

    this.scene?.dispose();
    this.scene = null;

    this.engine?.dispose();
    this.engine = null;

    this.updateSnapshot({
      status: "disposed",
      activePlaceId: null,
      activeViewId: null,
    });
    this.listeners.clear();
  }

  private updateSnapshot(partial: Partial<WorldHostSnapshot>): void {
    this.snapshot = {
      ...this.snapshot,
      ...partial,
    };

    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }
}
