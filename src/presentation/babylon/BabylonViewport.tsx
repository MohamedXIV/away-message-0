import { useEffect, useRef } from "react";

import {
  DEFAULT_PRESENTATION_MODE,
  createWorldRuntime,
  type AssetManifestEntry,
  type PlacePresentationDescriptor,
  type PresentationMode,
  type WorldHostHandle,
  type WorldHostSnapshot,
  type WorldInteractionEvent,
} from "./createWorldRuntime";

export interface BabylonViewportProps {
  readonly mode?: PresentationMode;
  readonly place?: PlacePresentationDescriptor | null;
  readonly viewId?: string;
  readonly assets?: readonly AssetManifestEntry[];
  readonly inputBlocked?: boolean;
  readonly onSnapshotChange?: (snapshot: WorldHostSnapshot) => void;
  readonly onInteraction?: (event: WorldInteractionEvent) => void;
}

export function BabylonViewport({
  mode = DEFAULT_PRESENTATION_MODE,
  place = null,
  viewId,
  assets,
  inputBlocked = false,
  onSnapshotChange,
  onInteraction,
}: BabylonViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<WorldHostHandle | null>(null);
  const initialModeRef = useRef<PresentationMode>(mode);
  const onSnapshotChangeRef = useRef(onSnapshotChange);
  const onInteractionRef = useRef(onInteraction);

  useEffect(() => {
    onSnapshotChangeRef.current = onSnapshotChange;
  }, [onSnapshotChange]);

  useEffect(() => {
    onInteractionRef.current = onInteraction;
  }, [onInteraction]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const host = createWorldRuntime(canvas, {
      initialMode: initialModeRef.current,
    });
    hostRef.current = host;

    const unsubscribeSnapshot = host.subscribe((snapshot) => {
      onSnapshotChangeRef.current?.(snapshot);
    });

    const unsubscribeInteractions = host.subscribeInteractions((event) => {
      onInteractionRef.current?.(event);
    });

    return () => {
      unsubscribeInteractions();
      unsubscribeSnapshot();
      host.dispose();
      hostRef.current = null;
    };
  }, []);

  useEffect(() => {
    hostRef.current?.setPresentationMode(mode);
  }, [mode]);

  useEffect(() => {
    if (assets && assets.length > 0) {
      hostRef.current?.registerAssets(assets);
    }
  }, [assets]);

  useEffect(() => {
    const host = hostRef.current;

    if (!host) {
      return;
    }

    if (place) {
      host.loadPlace(place, viewId);
    } else {
      host.clearPlace();
    }
  }, [place, viewId]);

  useEffect(() => {
    hostRef.current?.setInputBlocked(inputBlocked);
  }, [inputBlocked]);

  return (
    <div className="world-viewport">
      <canvas
        ref={canvasRef}
        className="world-canvas"
        aria-label="Away Message world rendering surface"
      />
    </div>
  );
}
