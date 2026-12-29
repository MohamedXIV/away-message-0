import Phaser from "phaser";

export const AWAY_WINDOW_RAIN_GLASS_FILTER_KEY = "FilterAwayWindowRainGlass";

/**
 * True Screen-Space Refractive Rain-on-Glass & Condensation WebGL2 Filter for Phaser 4.3.
 * Runs on the main camera's external filter stack after the living exterior sky, mountains,
 * mist, swaying trees, falling rain/leaves, and alpha-cutout room shell have composited:
 *  - Maps screen UV -> stage UV via `uStageUvRect` for 1:1 pixel lock at ANY zoom (1.0x..1.72x)
 *    and during smooth pointer parallax.
 *  - Masks strictly to `uGlassMaskSampler` (G = glass aperture, R = edge condensation bias)
 *    so droplets, refraction, and mist NEVER bleed onto mullions, brick piers, or curtains.
 *  - Refracts the live exterior scene behind sliding gravity droplets + micro-beads,
 *    applies rain-cooled condensation fog cleared along drop wakes, and adds subtle dry-glass
 *    Fresnel sky sheen even on clear/overcast days.
 */
const AWAY_WINDOW_RAIN_GLASS_FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;

uniform sampler2D uMainSampler;
uniform sampler2D uGlassMaskSampler;

uniform vec4 uStageUvRect;
uniform float uTime;
uniform float uRain;
uniform float uCondensation;
uniform float uNight;
uniform float uBlinds;
uniform float uQuality;
uniform float uDropScale;
uniform float uEnabled;
uniform vec3 uSkyHorizonColor;
uniform vec3 uSunGlowColor;
uniform vec2 uResolution;

varying vec2 outTexCoord;

#pragma phaserTemplate(fragmentHeader)

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float saw(float b, float t) {
  return smoothstep(0.0, b, t) * smoothstep(1.0, b, t);
}

// Gravity-sliding raindrop + trailing wake micro-beads in stage-locked glass UV space
vec3 rainDropLayer(vec2 uv, float t, float scale) {
  vec2 aspect = vec2(2.1, 1.0);
  vec2 st = uv * scale * aspect;
  st.y -= t * 0.26;

  vec2 gv = fract(st) - 0.5;
  vec2 id = floor(st);
  float n = hash12(id);
  t += n * 6.28318;

  // Natural organic horizontal meander down the pane
  float w = uv.y * 11.5;
  float x = (n - 0.5) * 0.72;
  x += (0.36 - abs(x)) * sin(3.0 * w) * pow(sin(w), 6.0) * 0.44;

  // Cling-and-accelerate gravity cycle
  float y = -sin(t + sin(t + sin(t) * 0.52)) * 0.43;
  y -= (gv.x - x) * (gv.x - x);

  vec2 dropPos = (gv - vec2(x, y)) / aspect;
  float drop = smoothstep(0.058, 0.02, length(dropPos));

  vec2 trailPos = (gv - vec2(x, t * 0.26)) / aspect;
  trailPos.y = (fract(trailPos.y * 8.5) - 0.5) / 8.5;
  float trail = smoothstep(0.032, 0.008, length(trailPos));
  float fogTrail = smoothstep(-0.05, 0.05, dropPos.y);
  fogTrail *= smoothstep(0.49, y, gv.y);
  trail *= fogTrail;
  fogTrail *= smoothstep(0.06, 0.03, abs(dropPos.x));

  vec2 normal = dropPos * drop * 2.75 + trailPos * trail * 1.55;
  return vec3(normal, clamp(drop + trail * 0.7 + fogTrail * 0.42, 0.0, 1.0));
}

// Fine static clinging condensation beads on rain-cooled glass
vec3 staticDropsLayer(vec2 uv, float t, float scale) {
  vec2 st = uv * scale;
  vec2 id = floor(st);
  vec2 gv = fract(st) - 0.5;
  vec2 rnd = hash22(id);
  vec2 p = (rnd - 0.5) * 0.64;
  float d = length(gv - p);
  float fade = saw(0.05, fract(t * 0.08 + rnd.x));
  float c = smoothstep(0.24, 0.04, d) * fract(rnd.y * 11.7) * fade;
  return vec3((gv - p) * c * 1.75, c);
}

vec4 sampleGlassMaskAtScreenUv(vec2 fboUv) {
  vec2 screenTopDown = vec2(fboUv.x, 1.0 - fboUv.y);
  vec2 stageTopDown = uStageUvRect.xy + screenTopDown * uStageUvRect.zw;
  if (
    stageTopDown.x < 0.0 ||
    stageTopDown.x > 1.0 ||
    stageTopDown.y < 0.0 ||
    stageTopDown.y > 1.0
  ) {
    return vec4(0.0);
  }
  return texture2D(uGlassMaskSampler, vec2(stageTopDown.x, 1.0 - stageTopDown.y));
}

void main () {
  vec2 uv = outTexCoord;
  vec4 base = boundedSampler(uMainSampler, uv);

  if (uEnabled < 0.5 || uBlinds > 0.99) {
    gl_FragColor = base;
    return;
  }

  vec2 screenTopDown = vec2(uv.x, 1.0 - uv.y);
  vec2 stageTopDown = uStageUvRect.xy + screenTopDown * uStageUvRect.zw;
  if (
    stageTopDown.x < 0.0 ||
    stageTopDown.x > 1.0 ||
    stageTopDown.y < 0.0 ||
    stageTopDown.y > 1.0
  ) {
    gl_FragColor = base;
    return;
  }

  vec4 mask = texture2D(uGlassMaskSampler, vec2(stageTopDown.x, 1.0 - stageTopDown.y));
  float glassMask = mask.g * (1.0 - uBlinds);
  if (glassMask < 0.01) {
    gl_FragColor = base;
    return;
  }

  float edgeCondBias = mask.r;
  vec3 color = base.rgb;

  // 1. Subtle physical architectural glass Fresnel sheen (always softly present even on dry days)
  float diagHighlight = smoothstep(0.18, 0.85, sin((stageTopDown.x * 5.2 + stageTopDown.y * 2.8) * 3.14159) * 0.5 + 0.5);
  float topFresnel = (1.0 - stageTopDown.y * 0.55) * (0.045 + 0.055 * diagHighlight);
  vec3 glassSheenCol = mix(uSkyHorizonColor, uSunGlowColor, 0.25);
  color = mix(color, glassSheenCol, clamp(topFresnel * glassMask * (1.0 - uNight * 0.45), 0.0, 0.14));

  // 2. Rain-on-Glass true screen-space refraction + condensation mist cleared by droplet wakes
  float wetAmount = clamp(uRain, 0.0, 1.0);
  float condBase = clamp(uCondensation, 0.0, 1.5);
  float activeGlassWet = glassMask * wetAmount;

  if (activeGlassWet > 0.01) {
    // Anchor droplet coordinates to stage space (16:9 aspect) so drops stay locked to the glass when zooming!
    vec2 glassUv = vec2(stageTopDown.x * 1.7778, stageTopDown.y);

    vec3 drops1 = rainDropLayer(glassUv, uTime * 0.94, 7.2 * uDropScale);
    vec3 drops2 = vec3(0.0);
    vec3 micro = vec3(0.0);
    if (uQuality > 0.5) {
      drops2 = rainDropLayer(glassUv * 1.42 + vec2(3.1, 1.7), uTime * 0.78, 9.6 * uDropScale);
      micro = staticDropsLayer(glassUv, uTime, 28.0 * uDropScale);
    }

    vec2 dropNormal = drops1.xy + drops2.xy * 0.72 + micro.xy * 0.46;
    float dropWake = clamp(drops1.z + drops2.z * 0.68 + micro.z * 0.52, 0.0, 1.0);

    // Safe screen-space refraction: verify destination UV is still inside glassMask so mullions never bleed!
    vec2 refractOffset = dropNormal * (0.036 * activeGlassWet);
    vec2 candidateUv = clamp(uv - refractOffset, 0.002, 0.998);
    float destMask = sampleGlassMaskAtScreenUv(candidateUv).g;
    vec2 safeRefractUv = mix(uv, candidateUv, destMask);
    vec3 refractedCol = boundedSampler(uMainSampler, safeRefractUv).rgb;

    // Condensation mist gathers most strongly around cool perimeter & sill edges, cleared by sliding drop wakes
    float fogAmount =
      (1.0 - clamp(dropWake * 1.25, 0.0, 1.0)) *
      0.34 *
      activeGlassWet *
      condBase *
      (0.45 + 0.55 * edgeCondBias);
    if (uQuality > 0.5 && fogAmount > 0.015) {
      vec2 blurStep = vec2(2.6, 2.6) / max(vec2(320.0), uResolution);
      vec3 blurAccum = vec3(0.0);
      float wSum = 0.0;

      vec2 b0 = clamp(uv + vec2(blurStep.x, blurStep.y), 0.002, 0.998);
      float m0 = sampleGlassMaskAtScreenUv(b0).g;
      blurAccum += boundedSampler(uMainSampler, b0).rgb * m0;
      wSum += m0;

      vec2 b1 = clamp(uv + vec2(-blurStep.x, blurStep.y), 0.002, 0.998);
      float m1 = sampleGlassMaskAtScreenUv(b1).g;
      blurAccum += boundedSampler(uMainSampler, b1).rgb * m1;
      wSum += m1;

      vec2 b2 = clamp(uv + vec2(blurStep.x, -blurStep.y), 0.002, 0.998);
      float m2 = sampleGlassMaskAtScreenUv(b2).g;
      blurAccum += boundedSampler(uMainSampler, b2).rgb * m2;
      wSum += m2;

      vec2 b3 = clamp(uv + vec2(-blurStep.x, -blurStep.y), 0.002, 0.998);
      float m3 = sampleGlassMaskAtScreenUv(b3).g;
      blurAccum += boundedSampler(uMainSampler, b3).rgb * m3;
      wSum += m3;

      vec3 blurred = wSum > 0.05 ? (blurAccum / wSum) : color;
      vec3 mistTint = mix(uSkyHorizonColor, vec3(0.68, 0.77, 0.88), 0.35);
      vec3 frosted = mix(blurred, mistTint, 0.14 * (1.0 - uNight * 0.55));
      color = mix(color, frosted, clamp(fogAmount, 0.0, 0.58));
    }

    // Blend crisp refracted exterior scene inside drops & trails
    color = mix(color, refractedCol, clamp(dropWake * 1.25 * activeGlassWet, 0.0, 1.0));

    // Specular rim glints along drop edges catching sky & dusk/night light
    float spec = clamp(
      dot(normalize(vec3(dropNormal, 0.26)), normalize(vec3(-0.34, -0.76, 0.55))),
      0.0,
      1.0
    );
    float rimGlint = pow(spec, 6.0) * dropWake * activeGlassWet;
    vec3 glintColor = mix(vec3(0.86, 0.94, 1.0), uSunGlowColor, 0.38 + uNight * 0.2);
    color += glintColor * rimGlint * 0.54;
  } else if (condBase > 0.05 && uNight > 0.35) {
    // Subtle cool night-air perimeter condensation even when it is not raining
    float nightEdgeMist =
      edgeCondBias *
      glassMask *
      (uNight - 0.35) *
      0.16 *
      clamp(condBase, 0.0, 1.2);
    color = mix(color, mix(color, uSkyHorizonColor, 0.25), clamp(nightEdgeMist, 0.0, 0.16));
  }

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), base.a);
}
`;

export class AwayWindowRainGlassController extends Phaser.Filters.Controller {
  public glTexture: Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper | null =
    null;
  public stageUvRect: readonly [number, number, number, number] = [0, 0, 1, 1];
  public timeSec = 0;
  public rainIntensity = 0;
  public condensationStrength = 0.75;
  public nightFactor = 0;
  public blindsClosed = 0;
  public qualityHigh = 1;
  public dropScale = 1.05;
  public enabled = false;
  public skyHorizonColor: readonly [number, number, number] = [0.78, 0.82, 0.86];
  public sunGlowColor: readonly [number, number, number] = [1.0, 0.88, 0.68];

  public constructor(camera: Phaser.Cameras.Scene2D.Camera, maskKey = "__WHITE") {
    super(camera, AWAY_WINDOW_RAIN_GLASS_FILTER_KEY);
    this.setMaskTexture(maskKey);
  }

  public setMaskTexture(textureKey: string): this {
    const frame = this.camera.scene.sys.textures.getFrame(textureKey);
    if (frame?.glTexture) {
      this.glTexture = frame.glTexture;
    }
    return this;
  }
}

class FilterAwayWindowRainGlassNode extends Phaser.Renderer.WebGL.RenderNodes
  .BaseFilterShader {
  public constructor(
    manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager,
  ) {
    super(
      AWAY_WINDOW_RAIN_GLASS_FILTER_KEY,
      manager,
      undefined,
      AWAY_WINDOW_RAIN_GLASS_FRAG,
    );
  }

  public override setupTextures(
    controller: Phaser.Filters.Controller,
    textures: Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper[],
  ): void {
    const glassController = controller as AwayWindowRainGlassController;
    if (glassController.glTexture) {
      textures[1] = glassController.glTexture;
    }
  }

  public override setupUniforms(
    controller: Phaser.Filters.Controller,
    drawingContext: Phaser.Renderer.WebGL.DrawingContext,
  ): void {
    const c = controller as AwayWindowRainGlassController;
    const pm = this.programManager;

    pm.setUniform("uGlassMaskSampler", 1);
    pm.setUniform("uStageUvRect", [
      c.stageUvRect[0],
      c.stageUvRect[1],
      c.stageUvRect[2],
      c.stageUvRect[3],
    ]);
    pm.setUniform("uTime", c.timeSec);
    pm.setUniform("uRain", c.rainIntensity);
    pm.setUniform("uCondensation", c.condensationStrength);
    pm.setUniform("uNight", c.nightFactor);
    pm.setUniform("uBlinds", c.blindsClosed);
    pm.setUniform("uQuality", c.qualityHigh);
    pm.setUniform("uDropScale", c.dropScale);
    pm.setUniform("uEnabled", c.enabled && c.glTexture ? 1 : 0);
    pm.setUniform("uSkyHorizonColor", [
      c.skyHorizonColor[0],
      c.skyHorizonColor[1],
      c.skyHorizonColor[2],
    ]);
    pm.setUniform("uSunGlowColor", [
      c.sunGlowColor[0],
      c.sunGlowColor[1],
      c.sunGlowColor[2],
    ]);
    pm.setUniform("uResolution", [
      Math.max(1, drawingContext.width),
      Math.max(1, drawingContext.height),
    ]);
  }
}

const REGISTERED_WINDOW_RAIN_RENDERERS = new WeakSet<object>();

export function registerAwayWindowRainGlassFilter(scene: Phaser.Scene): boolean {
  const renderer = scene.sys.game.renderer;
  if (
    !renderer ||
    renderer.type !== Phaser.WEBGL ||
    !(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)
  ) {
    return false;
  }

  if (!REGISTERED_WINDOW_RAIN_RENDERERS.has(renderer)) {
    const manager = renderer.renderNodes;
    if (!manager.hasNode(AWAY_WINDOW_RAIN_GLASS_FILTER_KEY)) {
      manager.addNodeConstructor(
        AWAY_WINDOW_RAIN_GLASS_FILTER_KEY,
        FilterAwayWindowRainGlassNode,
      );
    }
    REGISTERED_WINDOW_RAIN_RENDERERS.add(renderer);
  }
  return true;
}
