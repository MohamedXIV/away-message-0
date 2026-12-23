export type PresentationMode =
  | "2d_vn"
  | "2_5d"
  | "isometric_3d"
  | "full_3d";

export const DEFAULT_PRESENTATION_MODE: PresentationMode = "2d_vn";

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
  "2_5d": "2.5D",
  isometric_3d: "Isometric 3D",
  full_3d: "Full 3D",
};

export type WorldHostStatus = "initializing" | "ready" | "disposed" | "error";

export interface ViewportDimensions {
  readonly width: number;
  readonly height: number;
}

export interface WorldHostSnapshot {
  readonly status: WorldHostStatus;
  readonly activeMode: PresentationMode;
  readonly viewport: ViewportDimensions;
  readonly errorMessage: string | null;
}

export interface WorldHostConfig {
  readonly initialMode?: PresentationMode;
  readonly antialias?: boolean;
  readonly adaptToDeviceRatio?: boolean;
}

export type WorldHostListener = (snapshot: WorldHostSnapshot) => void;

export interface WorldHostHandle {
  getSnapshot: () => WorldHostSnapshot;
  subscribe: (listener: WorldHostListener) => () => void;
  setPresentationMode: (mode: PresentationMode) => void;
  resize: () => void;
  dispose: () => void;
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
  readonly clientX: number;
  readonly clientY: number;
}
