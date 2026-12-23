import { useEffect, useRef } from "react";

import {
  DEFAULT_PRESENTATION_MODE,
  createWorldRuntime,
  type PresentationMode,
  type WorldHostHandle,
  type WorldHostSnapshot,
} from "./createWorldRuntime";

export interface BabylonViewportProps {
  readonly mode?: PresentationMode;
  readonly onSnapshotChange?: (snapshot: WorldHostSnapshot) => void;
}

export function BabylonViewport({
  mode = DEFAULT_PRESENTATION_MODE,
  onSnapshotChange,
}: BabylonViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<WorldHostHandle | null>(null);
  const initialModeRef = useRef<PresentationMode>(mode);
  const onSnapshotChangeRef = useRef(onSnapshotChange);

  useEffect(() => {
    onSnapshotChangeRef.current = onSnapshotChange;
  }, [onSnapshotChange]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const host = createWorldRuntime(canvas, {
      initialMode: initialModeRef.current,
    });
    hostRef.current = host;

    const unsubscribe = host.subscribe((snapshot) => {
      onSnapshotChangeRef.current?.(snapshot);
    });

    return () => {
      unsubscribe();
      host.dispose();
      hostRef.current = null;
    };
  }, []);

  useEffect(() => {
    hostRef.current?.setPresentationMode(mode);
  }, [mode]);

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
