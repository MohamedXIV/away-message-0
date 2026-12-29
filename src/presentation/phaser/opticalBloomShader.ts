import Phaser from "phaser";

export const AWAY_OPTICAL_BLOOM_FILTER_KEY = "FilterAwayOpticalBloom";

/**
 * Thresholded Soft-Knee Optical Bloom & Cinematic Halation filter for Phaser 4.3 WebGL2.
 * Extracts only the brightest glowing highlights (warm windows, frosted lantern glass,
 * volumetric sun shafts, sunset horizon) and scatters a gentle dual-ring optical halo
 * without softening midtone brickwork or HUD legibility.
 */
const AWAY_OPTICAL_BLOOM_FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;

uniform sampler2D uMainSampler;

uniform float uThreshold;
uniform float uIntensity;
uniform float uRadius;
uniform vec3 uTint;
uniform vec2 uTexelSize;

varying vec2 outTexCoord;

#pragma phaserTemplate(fragmentHeader)

vec3 extractBright(vec3 rgb, float threshold) {
  float lum = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  float knee = 0.22;
  float soft = clamp((lum - threshold + knee) / (2.0 * knee), 0.0, 1.0);
  soft = soft * soft;
  float contrib = max(0.0, lum - threshold) + soft * knee * 0.55;
  return rgb * clamp(contrib / max(0.001, lum), 0.0, 1.5);
}

void main () {
  vec4 base = boundedSampler(uMainSampler, outTexCoord);
  if (uIntensity <= 0.005) {
    gl_FragColor = base;
    return;
  }

  vec2 step1 = uTexelSize * (2.6 * uRadius);
  vec2 step2 = uTexelSize * (6.2 * uRadius);

  // Dual-ring 12-tap optical bloom gather (inner warm core + wider atmospheric halation)
  vec3 innerBloom = vec3(0.0);
  innerBloom += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(step1.x, 0.0), 0.001, 0.999)).rgb, uThreshold);
  innerBloom += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(-step1.x, 0.0), 0.001, 0.999)).rgb, uThreshold);
  innerBloom += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(0.0, step1.y), 0.001, 0.999)).rgb, uThreshold);
  innerBloom += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(0.0, -step1.y), 0.001, 0.999)).rgb, uThreshold);
  innerBloom += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(step1.x * 0.72, step1.y * 0.72), 0.001, 0.999)).rgb, uThreshold);
  innerBloom += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(-step1.x * 0.72, step1.y * 0.72), 0.001, 0.999)).rgb, uThreshold);
  innerBloom += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(step1.x * 0.72, -step1.y * 0.72), 0.001, 0.999)).rgb, uThreshold);
  innerBloom += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(-step1.x * 0.72, -step1.y * 0.72), 0.001, 0.999)).rgb, uThreshold);
  innerBloom *= 0.125;

  vec3 outerHalo = vec3(0.0);
  outerHalo += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(step2.x, step2.y * 0.45), 0.001, 0.999)).rgb, uThreshold);
  outerHalo += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(-step2.x, step2.y * 0.45), 0.001, 0.999)).rgb, uThreshold);
  outerHalo += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(step2.x * 0.45, -step2.y), 0.001, 0.999)).rgb, uThreshold);
  outerHalo += extractBright(boundedSampler(uMainSampler, clamp(outTexCoord + vec2(-step2.x * 0.45, -step2.y), 0.001, 0.999)).rgb, uThreshold);
  outerHalo *= 0.25;

  vec3 bloom = (innerBloom * 0.62 + outerHalo * 0.38) * uTint * uIntensity;
  // Soft screen-like rolloff so highlights never clip harsh white
  vec3 result = base.rgb + bloom * (1.0 - base.rgb * 0.38);

  gl_FragColor = vec4(clamp(result, 0.0, 1.0), base.a);
}
`;

export class AwayOpticalBloomController extends Phaser.Filters.Controller {
  public threshold = 0.66;
  public intensity = 0.42;
  public radius = 1.15;
  public tint: readonly [number, number, number] = [1.0, 0.93, 0.82];

  public constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, AWAY_OPTICAL_BLOOM_FILTER_KEY);
  }
}

class FilterAwayOpticalBloomNode extends Phaser.Renderer.WebGL.RenderNodes
  .BaseFilterShader {
  public constructor(
    manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager,
  ) {
    super(
      AWAY_OPTICAL_BLOOM_FILTER_KEY,
      manager,
      undefined,
      AWAY_OPTICAL_BLOOM_FRAG,
    );
  }

  public override setupUniforms(
    controller: Phaser.Filters.Controller,
    drawingContext: Phaser.Renderer.WebGL.DrawingContext,
  ): void {
    const c = controller as AwayOpticalBloomController;
    const pm = this.programManager;

    pm.setUniform("uThreshold", c.threshold);
    pm.setUniform("uIntensity", c.intensity);
    pm.setUniform("uRadius", c.radius);
    pm.setUniform("uTint", [c.tint[0], c.tint[1], c.tint[2]]);
    pm.setUniform("uTexelSize", [
      1 / Math.max(64, drawingContext.width),
      1 / Math.max(64, drawingContext.height),
    ]);
  }
}

const REGISTERED_BLOOM_RENDERERS = new WeakSet<object>();

export function registerAwayOpticalBloomFilter(scene: Phaser.Scene): boolean {
  const renderer = scene.sys.game.renderer;
  if (
    !renderer ||
    renderer.type !== Phaser.WEBGL ||
    !(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)
  ) {
    return false;
  }

  if (!REGISTERED_BLOOM_RENDERERS.has(renderer)) {
    const manager = renderer.renderNodes;
    if (!manager.hasNode(AWAY_OPTICAL_BLOOM_FILTER_KEY)) {
      manager.addNodeConstructor(
        AWAY_OPTICAL_BLOOM_FILTER_KEY,
        FilterAwayOpticalBloomNode,
      );
    }
    REGISTERED_BLOOM_RENDERERS.add(renderer);
  }
  return true;
}
