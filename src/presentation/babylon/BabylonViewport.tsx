import { useEffect, useRef } from "react";

import { createWorldRuntime } from "./createWorldRuntime";

export function BabylonViewport() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const runtime = createWorldRuntime(canvas);

    return () => {
      runtime.dispose();
    };
  }, []);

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
