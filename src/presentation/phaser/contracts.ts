import type { MutablePropsRegistryState } from "../../world/mutableProps";
import type { WeatherCondition } from "../../world/weatherEngine";
import type { SurfaceMaterialConfig } from "./layeredMaterialPipeline";

export type PresentationMode =
  | "2d_vn"
  | "2_5d"
  | "isometric_3d"
  | "full_3d";

export const DEFAULT_PRESENTATION_MODE: PresentationMode = "2_5d";

export const PRESENTATION_MODES: readonly PresentationMode[] = [
  "2d_vn",
  "2_5d",
  "isometric_3d",
  "full_3d",
] as const;

export const PRESENTATION_MODE_LABELS: Readonly<
  Record<PresentationMode, string>
> = {
  "2d_vn": "2D VN",
  "2_5d": "2D Lit Stage",
  isometric_3d: "Isometric 2.5D",
  full_3d: "Cinematic 2D",
};

export type WorldHostStatus = "initializing" | "ready" | "disposed" | "error";

export interface ViewportDimensions {
  readonly width: number;
  readonly height: number;
}

export interface WorldHostSnapshot {
  readonly status: WorldHostStatus;
  readonly activeMode: PresentationMode;
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly renderedViewId: string | null;
  readonly isViewLoading: boolean;
  readonly inputBlocked: boolean;
  readonly viewport: ViewportDimensions;
  readonly errorMessage: string | null;
}

export interface WorldHostConfig {
  readonly initialMode?: PresentationMode;
  readonly antialias?: boolean;
  readonly adaptToDeviceRatio?: boolean;
}

export type AssetKind = "backdrop" | "prop" | "portrait";

export interface AssetManifestEntry {
  readonly assetId: string;
  readonly kind: AssetKind;
  readonly url?: string;
  readonly normalUrl?: string;
  readonly aoUrl?: string;
  readonly emissiveUrl?: string;
  readonly heightUrl?: string;
  readonly label?: string;
  readonly accentHex?: string;
}

export interface SceneEnvironmentInput {
  readonly minuteOfDay: number;
  readonly weather: WeatherCondition;
  readonly mutableProps: MutablePropsRegistryState;
  readonly reducedMotion?: boolean;
  readonly lowEndMode?: boolean;
  readonly materialConfig?: SurfaceMaterialConfig;
  readonly windowGazeActive?: boolean;
}

export interface NormalizedRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type HotspotCursorHint = "default" | "pointer" | "inspect" | "travel";

export interface HotspotDescriptor {
  readonly hotspotId: string;
  readonly label: string;
  readonly targetId: string;
  readonly bounds: NormalizedRect;
  readonly cursorHint?: HotspotCursorHint;
}

export interface ViewDescriptor {
  readonly viewId: string;
  readonly label: string;
  readonly backdropAssetId: string;
  readonly supportedModes: readonly PresentationMode[];
  readonly hotspots: readonly HotspotDescriptor[];
}

export interface PlacePresentationDescriptor {
  readonly placeId: string;
  readonly displayName: string;
  readonly defaultMode: PresentationMode;
  readonly defaultViewId: string;
  readonly views: readonly ViewDescriptor[];
}

export type WorldInteractionKind =
  | "hotspot_primary"
  | "hotspot_context"
  | "background_click";

export interface WorldInteractionEvent {
  readonly kind: WorldInteractionKind;
  readonly placeId: string | null;
  readonly viewId: string | null;
  readonly hotspotId: string | null;
  readonly targetId: string | null;
  readonly clientX: number;
  readonly clientY: number;
}

export type WorldHostListener = (snapshot: WorldHostSnapshot) => void;
export type WorldInteractionListener = (event: WorldInteractionEvent) => void;

export interface WorldHostHandle {
  getSnapshot: () => WorldHostSnapshot;
  subscribe: (listener: WorldHostListener) => () => void;
  subscribeInteractions: (listener: WorldInteractionListener) => () => void;
  registerAssets: (entries: readonly AssetManifestEntry[]) => void;
  setPresentationMode: (mode: PresentationMode) => void;
  setEnvironmentState: (environment: SceneEnvironmentInput) => void;
  setPointerNormalized: (nx: number, ny: number) => void;
  loadPlace: (place: PlacePresentationDescriptor, viewId?: string) => void;
  setView: (viewId: string) => void;
  clearPlace: () => void;
  setInputBlocked: (blocked: boolean) => void;
  setRenderPaused?: (paused: boolean) => void;
  resize: () => void;
  dispose: () => void;
}
