import Phaser from "phaser";

export const AWAY_FOLIAGE_SWAY_FILTER_KEY = "FilterAwayFoliageSway";

/**
 * Independent per-tree / per-plane Phaser 4.3 WebGL GLSL shader:
 *  - Root-anchored organic quadratic wind bend (trunk base at uv.y=0 stays locked,
 *    upper canopy crown flexes smoothly with primary gust + branch flutter)
 *  - Per-plane Optical Depth-of-Field (8-tap disc bokeh gather, premultiplied-alpha safe)
 *  - Aerial Perspective atmospheric haze (distance-graded mist blend + contrast softening)
 *  - Subtle Hemisphere Sky IBL color bounce & alpha-edge sunset/moonlight rim lighting
 */
const AWAY_FOLIAGE_SWAY_FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;

uniform sampler2D uMainSampler;

uniform float uTime;
uniform float uAmplitude;
uniform float uFrequency;
uniform float uPhase;
uniform float uStiffness;
uniform float uFlutter;
uniform float uRimStrength;
uniform vec3 uRimColor;
uniform vec2 uRimDir;
uniform float uDofBlur;
uniform float uHazeAmount;
uniform vec3 uHazeColor;
uniform float uIblStrength;
uniform vec3 uSkyBounceColor;
uniform vec2 uTexelSize;

varying vec2 outTexCoord;

#pragma phaserTemplate(fragmentHeader)

vec4 sampleWithDof(vec2 uv, float blurPx) {
  vec4 center = boundedSampler(uMainSampler, uv);
  if (blurPx <= 0.08) {
    return center;
  }
  vec2 rad = uTexelSize * blurPx;
  vec4 acc = center * 0.24;
  // 8-tap circular optical bokeh kernel (premultiplied-alpha safe)
  acc += boundedSampler(uMainSampler, clamp(uv + vec2(rad.x, 0.0), 0.001, 0.999)) * 0.11;
  acc += boundedSampler(uMainSampler, clamp(uv + vec2(-rad.x, 0.0), 0.001, 0.999)) * 0.11;
  acc += boundedSampler(uMainSampler, clamp(uv + vec2(0.0, rad.y), 0.001, 0.999)) * 0.11;
  acc += boundedSampler(uMainSampler, clamp(uv + vec2(0.0, -rad.y), 0.001, 0.999)) * 0.11;
  acc += boundedSampler(uMainSampler, clamp(uv + vec2(rad.x * 0.707, rad.y * 0.707), 0.001, 0.999)) * 0.08;
  acc += boundedSampler(uMainSampler, clamp(uv + vec2(-rad.x * 0.707, rad.y * 0.707), 0.001, 0.999)) * 0.08;
  acc += boundedSampler(uMainSampler, clamp(uv + vec2(rad.x * 0.707, -rad.y * 0.707), 0.001, 0.999)) * 0.08;
  acc += boundedSampler(uMainSampler, clamp(uv + vec2(-rad.x * 0.707, -rad.y * 0.707), 0.001, 0.999)) * 0.08;
  return acc;
}

void main () {
  vec2 uv = outTexCoord;
  // In Phaser 4.3 WebGL, flipY=true -> uv.y = 1.0 is top of sprite, uv.y = 0.0 is bottom root
  float heightFactor = clamp(uv.y, 0.0, 1.0);
  float bendProfile = pow(heightFactor, max(0.5, uStiffness));

  vec2 sampleUv = uv;
  if (uAmplitude > 0.0001) {
    float primaryGust = sin(uTime * uFrequency * 6.28318 + uPhase);
    float secondaryWave = sin(uTime * uFrequency * 11.4 + uPhase * 1.7 + uv.y * 5.2) * 0.34;
    float leafFlutter =
      sin(uv.x * 26.0 + uv.y * 19.0 + uTime * 3.8 + uPhase * 2.3) *
      0.16 *
      uFlutter;

    float dx = (primaryGust + secondaryWave + leafFlutter) * uAmplitude * bendProfile;
    float dy = cos(uTime * uFrequency * 6.28318 + uPhase) * uAmplitude * 0.22 * bendProfile;
    sampleUv = vec2(uv.x - dx, uv.y - dy);
  }

  if (sampleUv.x < 0.0 || sampleUv.x > 1.0 || sampleUv.y < 0.0 || sampleUv.y > 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec4 col = sampleWithDof(sampleUv, uDofBlur * 4.2);
  if (col.a <= 0.004) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // Unpremultiply for physically clean aerial perspective & IBL sky bounce
  vec3 straightRgb = col.rgb / max(0.004, col.a);

  // Subtle upper-canopy Sky Dome Hemisphere IBL bounce
  if (uIblStrength > 0.01) {
    float skyFacing = smoothstep(0.18, 0.92, heightFactor);
    straightRgb = mix(straightRgb, straightRgb * 0.85 + uSkyBounceColor * 0.32, skyFacing * uIblStrength * 0.34);
  }

  // Aerial Perspective: distant planes soften in contrast and blend gently toward horizon mist
  if (uHazeAmount > 0.005) {
    float lum = dot(straightRgb, vec3(0.299, 0.587, 0.114));
    vec3 desat = mix(straightRgb, vec3(lum), clamp(uHazeAmount * 0.42, 0.0, 0.45));
    // Slightly stronger ground-valley mist near lower base + uniform atmospheric veil
    float valleyBias = 1.0 + (1.0 - heightFactor) * 0.18;
    float hazeMix = clamp(uHazeAmount * valleyBias, 0.0, 0.72);
    straightRgb = mix(desat, uHazeColor, hazeMix);
  }

  // Re-premultiply cleanly
  col.rgb = straightRgb * col.a;

  // Optional directional silhouette rim light (sunset amber / moonlit blue rim along outer foliage)
  if (uRimStrength > 0.01) {
    vec2 rimStep = uRimDir * uTexelSize * 2.8;
    float aAhead = boundedSampler(uMainSampler, clamp(sampleUv + rimStep, 0.0, 1.0)).a;
    float aUp = boundedSampler(uMainSampler, clamp(sampleUv + vec2(0.0, uTexelSize.y * 2.4), 0.0, 1.0)).a;
    float edgeMask = clamp(col.a - min(aAhead, aUp), 0.0, 1.0);
    float crownBias = smoothstep(0.22, 0.85, heightFactor);
    float rimAmount = edgeMask * crownBias * uRimStrength * 0.58;
    col.rgb += uRimColor * rimAmount * col.a;
  }

  gl_FragColor = col;
}
`;

export class AwayFoliageSwayController extends Phaser.Filters.Controller {
  public timeSec = 0;
  public amplitude = 0.018;
  public frequencyHz = 0.4;
  public phase = 0;
  public stiffness = 1.6;
  public flutter = 0.7;
  public rimStrength = 0.25;
  public rimColor: readonly [number, number, number] = [1.0, 0.84, 0.58];
  public rimDir: readonly [number, number] = [-0.65, 0.75];
  public dofBlur = 0;
  public hazeAmount = 0;
  public hazeColor: readonly [number, number, number] = [0.68, 0.74, 0.79];
  public iblStrength = 0.4;
  public skyBounceColor: readonly [number, number, number] = [0.62, 0.72, 0.82];

  public constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, AWAY_FOLIAGE_SWAY_FILTER_KEY);
  }
}

class FilterAwayFoliageSwayNode extends Phaser.Renderer.WebGL.RenderNodes
  .BaseFilterShader {
  public constructor(
    manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager,
  ) {
    super(
      AWAY_FOLIAGE_SWAY_FILTER_KEY,
      manager,
      undefined,
      AWAY_FOLIAGE_SWAY_FRAG,
    );
  }

  public override setupUniforms(
    controller: Phaser.Filters.Controller,
    drawingContext: Phaser.Renderer.WebGL.DrawingContext,
  ): void {
    const c = controller as AwayFoliageSwayController;
    const pm = this.programManager;

    pm.setUniform("uTime", c.timeSec);
    pm.setUniform("uAmplitude", c.amplitude);
    pm.setUniform("uFrequency", c.frequencyHz);
    pm.setUniform("uPhase", c.phase);
    pm.setUniform("uStiffness", c.stiffness);
    pm.setUniform("uFlutter", c.flutter);
    pm.setUniform("uRimStrength", c.rimStrength);
    pm.setUniform("uRimColor", [c.rimColor[0], c.rimColor[1], c.rimColor[2]]);
    pm.setUniform("uRimDir", [c.rimDir[0], c.rimDir[1]]);
    pm.setUniform("uDofBlur", c.dofBlur);
    pm.setUniform("uHazeAmount", c.hazeAmount);
    pm.setUniform("uHazeColor", [
      c.hazeColor[0],
      c.hazeColor[1],
      c.hazeColor[2],
    ]);
    pm.setUniform("uIblStrength", c.iblStrength);
    pm.setUniform("uSkyBounceColor", [
      c.skyBounceColor[0],
      c.skyBounceColor[1],
      c.skyBounceColor[2],
    ]);
    pm.setUniform("uTexelSize", [
      1 / Math.max(32, drawingContext.width),
      1 / Math.max(32, drawingContext.height),
    ]);
  }
}

const REGISTERED_SWAY_RENDERERS = new WeakSet<object>();

export function registerAwayFoliageSwayFilter(scene: Phaser.Scene): boolean {
  const renderer = scene.sys.game.renderer;
  if (
    !renderer ||
    renderer.type !== Phaser.WEBGL ||
    !(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)
  ) {
    return false;
  }

  if (!REGISTERED_SWAY_RENDERERS.has(renderer)) {
    const manager = renderer.renderNodes;
    if (!manager.hasNode(AWAY_FOLIAGE_SWAY_FILTER_KEY)) {
      manager.addNodeConstructor(
        AWAY_FOLIAGE_SWAY_FILTER_KEY,
        FilterAwayFoliageSwayNode,
      );
    }
    REGISTERED_SWAY_RENDERERS.add(renderer);
  }
  return true;
}
