import {
  ArcRotateCamera,
  Color4,
  Engine,
  HemisphericLight,
  Scene,
  Vector3,
} from "@babylonjs/core";

export interface WorldRuntime {
  readonly engine: Engine;
  readonly scene: Scene;
  dispose: () => void;
}

export function createWorldRuntime(canvas: HTMLCanvasElement): WorldRuntime {
  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: false,
    stencil: true,
    adaptToDeviceRatio: true,
  });

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.035, 0.04, 0.055, 1);

  const camera = new ArcRotateCamera(
    "away-world-camera",
    -Math.PI / 2,
    Math.PI / 2.5,
    10,
    Vector3.Zero(),
    scene,
  );

  camera.minZ = 0.1;
  scene.activeCamera = camera;

  new HemisphericLight(
    "away-world-ambient-light",
    new Vector3(0, 1, 0),
    scene,
  );

  const renderFrame = () => {
    scene.render();
  };

  const resize = () => {
    engine.resize();
  };

  engine.runRenderLoop(renderFrame);
  window.addEventListener("resize", resize);

  let disposed = false;

  return {
    engine,
    scene,
    dispose: () => {
      if (disposed) {
        return;
      }

      disposed = true;
      window.removeEventListener("resize", resize);
      engine.stopRenderLoop(renderFrame);
      scene.dispose();
      engine.dispose();
    },
  };
}
