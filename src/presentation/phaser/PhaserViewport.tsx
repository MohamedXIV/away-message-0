import { useEffect, useRef } from "react";

import {
  DEFAULT_PRESENTATION_MODE,
  createWorldRuntime,
  type AssetManifestEntry,
  type PlacePresentationDescriptor,
  type PresentationMode,
  type SceneEnvironmentInput,
  type WorldHostHandle,
  type WorldHostSnapshot,
  type WorldInteractionEvent,
} from "./createWorldRuntime";

export interface PhaserViewportProps {
  readonly mode?: PresentationMode;
  readonly place?: PlacePresentationDescriptor | null;
  readonly viewId?: string;
  readonly assets?: readonly AssetManifestEntry[];
  readonly environment?: SceneEnvironmentInput;
  readonly inputBlocked?: boolean;
  readonly paused?: boolean;
  readonly onSnapshotChange?: (snapshot: WorldHostSnapshot) => void;
  readonly onInteraction?: (event: WorldInteractionEvent) => void;
}

export function PhaserViewport({
  mode = DEFAULT_PRESENTATION_MODE,
  place = null,
  viewId,
  assets,
  environment,
  inputBlocked = false,
  paused = false,
  onSnapshotChange,
  onInteraction,
}: PhaserViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<WorldHostHandle | null>(null);
  const initialModeRef = useRef<PresentationMode>(mode);
  const initialAssetsRef = useRef(assets);
  const initialEnvironmentRef = useRef(environment);
  const onSnapshotChangeRef = useRef(onSnapshotChange);
  const onInteractionRef = useRef(onInteraction);

  useEffect(() => {
    onSnapshotChangeRef.current = onSnapshotChange;
  }, [onSnapshotChange]);

  useEffect(() => {
    onInteractionRef.current = onInteraction;
  }, [onInteraction]);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const host = createWorldRuntime(container, {
      initialMode: initialModeRef.current,
    });
    hostRef.current = host;

    if (initialAssetsRef.current && initialAssetsRef.current.length > 0) {
      host.registerAssets(initialAssetsRef.current);
    }
    if (initialEnvironmentRef.current) {
      host.setEnvironmentState(initialEnvironmentRef.current);
    }

    const unsubscribeSnapshot = host.subscribe((snapshot) => {
      onSnapshotChangeRef.current?.(snapshot);
    });

    const unsubscribeInteractions = host.subscribeInteractions((event) => {
      onInteractionRef.current?.(event);
    });

    const handlePointerMove = (event: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = (event.clientX / w) * 2 - 1;
      const ny = (event.clientY / h) * 2 - 1;
      host.setPointerNormalized(nx, ny);
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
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
    if (environment) {
      hostRef.current?.setEnvironmentState(environment);
    }
  }, [environment]);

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

  useEffect(() => {
    hostRef.current?.setRenderPaused?.(paused);
  }, [paused]);

  return (
    <div
      ref={containerRef}
      className="world-viewport"
      data-testid="phaser-world-viewport"
      aria-label="Away Message Phaser 4.3 2D lit world stage"
    />
  );
}
