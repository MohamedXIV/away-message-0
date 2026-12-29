import Phaser from "phaser";

import {
  sampleSemanticMaskPixel,
  type SceneAtmosphereProfile,
} from "../../world/sceneAtmosphere";

export const AWAY_WORLD_WEATHER_FILTER_KEY = "FilterAwayWorldWeather";

/**
 * Unified Phaser 4.3 WebGL GLSL atmospheric & 2D Environment Reflection Probe shader:
 *  - Red mask channel   : edge-locked organic multi-octave foliage wind sway
 *  - Green mask channel : refractive rain-on-glass droplets, gravity trails & condensation wake
 *  - Blue/Alpha channel : live 2D Environment Reflection Probe (sky/sun/lamp Fresnel reflection
 *                         across damp & wet flagstones/asphalt) + concentric raindrop ripples
 */
const AWAY_WORLD_WEATHER_FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;

uniform sampler2D uMainSampler;
uniform sampler2D uMaskSampler;

uniform float uTime;
uniform float uWind;
uniform float uRain;
uniform float uNight;
uniform float uBlinds;
uniform float uQuality;
uniform float uDropScale;
uniform vec2 uResolution;

uniform vec4 uLamp0;
uniform vec4 uLamp1;
uniform vec4 uLamp2;
uniform vec4 uLamp3;
uniform vec4 uLamp4;
uniform vec3 uLampColor;

// 2D Environment Reflection Probe uniforms (live Sky Dome + Sun Azimuth)
uniform float uEnvReflect;
uniform vec3 uSkyTopColor;
uniform vec3 uSkyHorizonColor;
uniform vec3 uSunGlowColor;
uniform float uSunX;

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

// Smooth S-curve sawtooth for gravity-sliding raindrop acceleration
float saw(float b, float t) {
  return smoothstep(0.0, b, t) * smoothstep(1.0, b, t);
}

// Procedural falling raindrop + trailing micro-beads layer on window glass (screen-top-down UV)
vec3 rainDropLayer(vec2 uv, float t, float scale) {
  vec2 aspect = vec2(2.0, 1.0);
  vec2 st = uv * scale * aspect;
  st.y -= t * 0.24;

  vec2 gv = fract(st) - 0.5;
  vec2 id = floor(st);
  float n = hash12(id);
  t += n * 6.28318;

  // Gentle organic horizontal wiggle as drop slides down glass
  float w = uv.y * 10.0;
  float x = (n - 0.5) * 0.72;
  x += (0.36 - abs(x)) * sin(3.0 * w) * pow(sin(w), 6.0) * 0.42;

  // Gravity drop cycle: clings briefly then accelerates downward
  float y = -sin(t + sin(t + sin(t) * 0.5)) * 0.43;
  y -= (gv.x - x) * (gv.x - x);

  vec2 dropPos = (gv - vec2(x, y)) / aspect;
  float drop = smoothstep(0.056, 0.022, length(dropPos));

  vec2 trailPos = (gv - vec2(x, t * 0.24)) / aspect;
  trailPos.y = (fract(trailPos.y * 8.0) - 0.5) / 8.0;
  float trail = smoothstep(0.032, 0.008, length(trailPos));
  float fogTrail = smoothstep(-0.05, 0.05, dropPos.y);
  fogTrail *= smoothstep(0.48, y, gv.y);
  trail *= fogTrail;
  fogTrail *= smoothstep(0.055, 0.032, abs(dropPos.x));

  vec2 normal = dropPos * drop * 2.4 + trailPos * trail * 1.4;
  return vec3(normal, clamp(drop + trail * 0.65 + fogTrail * 0.35, 0.0, 1.0));
}

// Static micro-condensation droplets clinging to rain-cooled glass
vec3 staticDropsLayer(vec2 uv, float t, float scale) {
  vec2 st = uv * scale;
  vec2 id = floor(st);
  vec2 gv = fract(st) - 0.5;
  vec2 rnd = hash22(id);
  vec2 p = (rnd - 0.5) * 0.64;
  float d = length(gv - p);
  float fade = saw(0.04, fract(t * 0.09 + rnd.x));
  float c = smoothstep(0.24, 0.04, d) * fract(rnd.y * 11.7) * fade;
  return vec3((gv - p) * c * 1.6, c);
}

// Perspective wet-asphalt concentric raindrop ripple ring layer
vec3 puddleRippleLayer(vec2 p, float t) {
  vec2 id = floor(p);
  vec2 gv = fract(p) - 0.5;
  vec2 rnd = hash22(id);
  float phase = fract(t * (0.58 + rnd.x * 0.32) + rnd.y);
  vec2 center = (rnd - 0.5) * 0.52;
  vec2 diff = gv - center;
  float dist = length(diff);
  float radius = phase * 0.44;
  float ring = sin((dist - radius) * 44.0) * exp(-abs(dist - radius) * 18.0);
  float env = smoothstep(0.0, 0.14, phase) * smoothstep(1.0, 0.25, phase) * smoothstep(0.48, 0.12, dist);
  vec2 dir = dist > 0.001 ? diff / dist : vec2(0.0);
  return vec3(dir * ring * env, abs(ring) * env);
}

// Vertical shimmering streetlamp reflection across wet pavement
float lampRoadReflection(vec2 screenUv, vec4 lamp, float rippleX) {
  float intensity = lamp.w;
  if (intensity <= 0.01) return 0.0;
  float dy = screenUv.y - lamp.y;
  if (dy <= 0.02) return 0.0;

  float targetSpan = max(0.14, lamp.z - lamp.y);
  float dx = (screenUv.x - lamp.x) + rippleX * 0.032;
  float spreadX = 0.022 + dy * 0.095;
  float horiz = exp(-(dx * dx) / (spreadX * spreadX));

  float vDist = (screenUv.y - lamp.z) / max(0.16, targetSpan * 0.85);
  float vert = exp(-vDist * vDist * 1.65) * smoothstep(0.02, 0.16, dy);

  float shimmer = 0.68 + 0.32 * sin(screenUv.y * 140.0 + rippleX * 26.0 - uTime * 3.4);
  return horiz * vert * shimmer * intensity;
}

// Sample the live 2D Environment Reflection Probe for ground/glass reflections
vec3 sampleEnvProbe(vec2 screenUv, float rippleX) {
  float gradT = clamp((screenUv.y - 0.62) / 0.38, 0.0, 1.0);
  vec3 envCol = mix(uSkyHorizonColor, uSkyTopColor, gradT * 0.68);
  float sunAlign = exp(-abs((screenUv.x + rippleX * 0.08) - uSunX) * 3.8);
  envCol += uSunGlowColor * sunAlign * (0.48 - gradT * 0.22);
  return envCol;
}

void main () {
  vec2 uv = outTexCoord;
  vec2 screenUv = vec2(uv.x, 1.0 - uv.y);

  vec4 mask = texture2D(uMaskSampler, uv);
  float foliageMask = mask.r;
  float glassMask = mask.g * (1.0 - uBlinds);
  float wetMask = mask.b;
  float reflectHint = mask.a;

  // 1. Edge-locked organic multi-octave foliage wind sway
  vec2 sampleUv = uv;
  if (foliageMask > 0.01 && uWind > 0.005) {
    float gust = sin(screenUv.y * 13.0 + screenUv.x * 7.5 + uTime * 1.85);
    float flutter = sin(screenUv.x * 32.0 - screenUv.y * 21.0 + uTime * 3.7) * 0.34;
    float waveX = (gust + flutter) * 0.0036 * uWind * foliageMask;
    float waveY = cos(screenUv.x * 16.0 + uTime * 1.45) * 0.0014 * uWind * foliageMask;
    vec2 candidateUv = uv + vec2(waveX, waveY);
    float destFoliage = texture2D(uMaskSampler, clamp(candidateUv, 0.001, 0.999)).r;
    float safeWeight = min(foliageMask, destFoliage);
    sampleUv = uv + vec2(waveX, waveY) * safeWeight;
  }

  vec4 color = boundedSampler(uMainSampler, sampleUv);

  // 2. Refractive Rain-on-Glass shader + subtle dry glass sky reflection
  float glassRain = glassMask * uRain;
  if (glassRain > 0.01 && uDropScale > 0.01) {
    float aspectRatio = uResolution.x / max(1.0, uResolution.y);
    vec2 glassUv = vec2(screenUv.x * aspectRatio, screenUv.y);

    vec3 drops1 = rainDropLayer(glassUv, uTime * 0.92, 6.4 * uDropScale);
    vec3 drops2 = vec3(0.0);
    vec3 micro = vec3(0.0);
    if (uQuality > 0.5) {
      drops2 = rainDropLayer(glassUv * 1.38 + vec2(3.1, 1.7), uTime * 0.78, 8.2 * uDropScale);
      micro = staticDropsLayer(glassUv, uTime, 22.0 * uDropScale);
    }

    vec2 dropNormal = (drops1.xy + drops2.xy * 0.72 + micro.xy * 0.45);
    float dropMask = clamp(drops1.z + drops2.z * 0.65 + micro.z * 0.5, 0.0, 1.0);

    vec2 refractUv = clamp(sampleUv - dropNormal * (0.042 * glassRain), 0.002, 0.998);
    vec4 refractedCol = boundedSampler(uMainSampler, refractUv);

    float fogAmount = (1.0 - clamp(dropMask * 1.15, 0.0, 1.0)) * 0.34 * glassRain;
    if (uQuality > 0.5 && fogAmount > 0.02) {
      vec2 blurStep = vec2(2.2, 2.2) / max(vec2(320.0), uResolution);
      vec4 blurCol = (
        boundedSampler(uMainSampler, clamp(sampleUv + vec2(blurStep.x, blurStep.y), 0.002, 0.998)) +
        boundedSampler(uMainSampler, clamp(sampleUv + vec2(-blurStep.x, blurStep.y), 0.002, 0.998)) +
        boundedSampler(uMainSampler, clamp(sampleUv + vec2(blurStep.x, -blurStep.y), 0.002, 0.998)) +
        boundedSampler(uMainSampler, clamp(sampleUv + vec2(-blurStep.x, -blurStep.y), 0.002, 0.998))
      ) * 0.25;
      color.rgb = mix(color.rgb, mix(blurCol.rgb, vec3(0.62, 0.72, 0.84), 0.11 * (1.0 - uNight * 0.55)), fogAmount);
    }

    color.rgb = mix(color.rgb, refractedCol.rgb, clamp(dropMask * 1.25 * glassRain, 0.0, 1.0));
    float spec = clamp(dot(normalize(vec3(dropNormal, 0.28)), normalize(vec3(-0.35, -0.75, 0.55))), 0.0, 1.0);
    float rimGlint = pow(spec, 6.0) * dropMask * glassRain;
    vec3 glintColor = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.86, 0.64), uNight * 0.45);
    color.rgb += glintColor * rimGlint * 0.48;
  }

  // 3. 2D Environment Reflection Probe + Wet-Road Ripples & Streetlamp Reflections
  float wetRain = wetMask * uRain;
  float dampReflect = wetMask * uEnvReflect * (0.28 + 0.72 * reflectHint);

  if (wetRain > 0.01 || dampReflect > 0.01) {
    vec2 ripNormal = vec2(0.0);
    float ripEdge = 0.0;

    if (wetRain > 0.01) {
      float perspY = pow(max(0.08, screenUv.y), 1.55);
      vec2 rippleUv1 = vec2(screenUv.x * 18.0, perspY * 22.0);
      vec3 rip1 = puddleRippleLayer(rippleUv1, uTime * 1.15);
      vec3 rip2 = vec3(0.0);
      if (uQuality > 0.5) {
        rip2 = puddleRippleLayer(rippleUv1 * 1.55 + vec2(5.3, 2.9), uTime * 0.92);
      }
      ripNormal = rip1.xy + rip2.xy * 0.65;
      ripEdge = clamp(rip1.z + rip2.z * 0.65, 0.0, 1.0);

      // Darken wet porous stone/asphalt in rain
      color.rgb = mix(color.rgb, color.rgb * vec3(0.76, 0.80, 0.88), wetRain * 0.38);
    }

    // Grazing-angle Fresnel falloff on stone/asphalt flagstones
    float fresnel = pow(clamp(1.0 - (screenUv.y - 0.60) * 1.35, 0.15, 1.0), 1.45);
    vec3 envProbeColor = sampleEnvProbe(screenUv, ripNormal.x);

    // Subtle stone micro-variation so reflections follow real flagstone roughness
    float stoneRough = 0.62 + 0.38 * sin(screenUv.x * 95.0 + sin(screenUv.y * 55.0) * 2.2);

    // A) Dry/damp ambient sky & sunset Fresnel sheen (works even on clear/overcast/sunset days!)
    if (dampReflect > 0.01) {
      float drySheen = dampReflect * fresnel * stoneRough * (0.19 + wetRain * 0.34);
      color.rgb = mix(color.rgb, envProbeColor, clamp(drySheen * 0.42, 0.0, 0.36));
      color.rgb += envProbeColor * drySheen * 0.24;
    }

    // B) Rain ripple highlights driven by the live sky dome probe
    if (wetRain > 0.01) {
      float rippleSheen = (0.12 + ripEdge * 0.48) * wetRain * (0.4 + 0.6 * reflectHint);
      color.rgb += envProbeColor * rippleSheen * (0.34 + 0.22 * uEnvReflect);
    }

    // C) Shimmering vertical streetlamp/bollard reflections on damp & wet pavement
    float lampSurfaceFactor = max(wetRain, dampReflect * 0.46);
    if (lampSurfaceFactor > 0.01) {
      float lampRefl = 0.0;
      lampRefl += lampRoadReflection(screenUv, uLamp0, ripNormal.x);
      lampRefl += lampRoadReflection(screenUv, uLamp1, ripNormal.x);
      lampRefl += lampRoadReflection(screenUv, uLamp2, ripNormal.x);
      lampRefl += lampRoadReflection(screenUv, uLamp3, ripNormal.x);
      lampRefl += lampRoadReflection(screenUv, uLamp4, ripNormal.x);

      color.rgb +=
        uLampColor *
        clamp(lampRefl, 0.0, 1.55) *
        lampSurfaceFactor *
        (0.35 + 0.65 * reflectHint) *
        (0.56 + 0.22 * uEnvReflect);
    }
  }

  gl_FragColor = color;
}
`;

export interface PackedShaderLamp {
  readonly u: number;
  readonly v: number;
  readonly groundReflectV: number;
  readonly intensity: number;
}

export class AwayWorldWeatherController extends Phaser.Filters.Controller {
  public glTexture: Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper | null =
    null;
  public timeSec = 0;
  public windStrength = 0.6;
  public rainIntensity = 0;
  public nightFactor = 0;
  public blindsClosed = 0;
  public qualityHigh = 1;
  public dropScale = 1.0;
  public lamps: readonly PackedShaderLamp[] = [];
  public lampColor: readonly [number, number, number] = [1.0, 0.77, 0.44];
  public envReflectStrength = 0.65;
  public skyTopColor: readonly [number, number, number] = [0.34, 0.44, 0.56];
  public skyHorizonColor: readonly [number, number, number] = [0.78, 0.82, 0.85];
  public sunGlowColor: readonly [number, number, number] = [1.0, 0.88, 0.68];
  public sunX = 0.5;

  public constructor(camera: Phaser.Cameras.Scene2D.Camera, maskKey = "__WHITE") {
    super(camera, AWAY_WORLD_WEATHER_FILTER_KEY);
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

class FilterAwayWorldWeatherNode extends Phaser.Renderer.WebGL.RenderNodes
  .BaseFilterShader {
  public constructor(
    manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager,
  ) {
    super(
      AWAY_WORLD_WEATHER_FILTER_KEY,
      manager,
      undefined,
      AWAY_WORLD_WEATHER_FRAG,
    );
  }

  public override setupTextures(
    controller: Phaser.Filters.Controller,
    textures: Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper[],
  ): void {
    const weatherController = controller as AwayWorldWeatherController;
    if (weatherController.glTexture) {
      textures[1] = weatherController.glTexture;
    }
  }

  public override setupUniforms(
    controller: Phaser.Filters.Controller,
    drawingContext: Phaser.Renderer.WebGL.DrawingContext,
  ): void {
    const c = controller as AwayWorldWeatherController;
    const pm = this.programManager;

    pm.setUniform("uMaskSampler", 1);
    pm.setUniform("uTime", c.timeSec);
    pm.setUniform("uWind", c.windStrength);
    pm.setUniform("uRain", c.rainIntensity);
    pm.setUniform("uNight", c.nightFactor);
    pm.setUniform("uBlinds", c.blindsClosed);
    pm.setUniform("uQuality", c.qualityHigh);
    pm.setUniform("uDropScale", c.dropScale);
    pm.setUniform("uResolution", [
      Math.max(1, drawingContext.width),
      Math.max(1, drawingContext.height),
    ]);
    pm.setUniform("uLampColor", [
      c.lampColor[0],
      c.lampColor[1],
      c.lampColor[2],
    ]);
    pm.setUniform("uEnvReflect", c.envReflectStrength);
    pm.setUniform("uSkyTopColor", [
      c.skyTopColor[0],
      c.skyTopColor[1],
      c.skyTopColor[2],
    ]);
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
    pm.setUniform("uSunX", c.sunX);

    for (let i = 0; i < 5; i += 1) {
      const lamp = c.lamps[i];
      pm.setUniform(
        `uLamp${i}`,
        lamp
          ? [lamp.u, lamp.v, lamp.groundReflectV, lamp.intensity]
          : [0, 0, 1, 0],
      );
    }
  }
}

const REGISTERED_RENDERERS = new WeakSet<object>();

export function registerAwayWorldWeatherFilter(scene: Phaser.Scene): boolean {
  const renderer = scene.sys.game.renderer;
  if (
    !renderer ||
    renderer.type !== Phaser.WEBGL ||
    !(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)
  ) {
    return false;
  }

  if (!REGISTERED_RENDERERS.has(renderer)) {
    const manager = renderer.renderNodes;
    if (!manager.hasNode(AWAY_WORLD_WEATHER_FILTER_KEY)) {
      manager.addNodeConstructor(
        AWAY_WORLD_WEATHER_FILTER_KEY,
        FilterAwayWorldWeatherNode,
      );
    }
    REGISTERED_RENDERERS.add(renderer);
  }
  return true;
}

const MASK_CANVAS_CACHE = new Map<string, HTMLCanvasElement>();

/**
 * Synthesizes a pixel-locked 512x288 RGBA semantic mask texture for the active view:
 *  R = foliage wind weight
 *  G = window glass pane weight (excluding dark mullions)
 *  B = wet road / sidewalk / walkway weight
 *  A = specular reflection hint
 */
export function buildSemanticMaskCanvas(
  cacheKey: string,
  diffuseCanvas: HTMLCanvasElement,
  profile: SceneAtmosphereProfile,
): HTMLCanvasElement {
  const existing = MASK_CANVAS_CACHE.get(cacheKey);
  if (existing) {
    return existing;
  }

  const maskW = 512;
  const maskH = 288;

  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = maskW;
  sampleCanvas.height = maskH;
  const sampleCtx = sampleCanvas.getContext("2d");
  if (!sampleCtx) {
    return sampleCanvas;
  }
  sampleCtx.drawImage(diffuseCanvas, 0, 0, maskW, maskH);
  const src = sampleCtx.getImageData(0, 0, maskW, maskH).data;

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = maskW;
  maskCanvas.height = maskH;
  const maskCtx = maskCanvas.getContext("2d");
  if (!maskCtx) {
    return maskCanvas;
  }

  const outImg = maskCtx.createImageData(maskW, maskH);
  const dst = outImg.data;

  for (let y = 0; y < maskH; y += 1) {
    const v = (y + 0.5) / maskH;
    for (let x = 0; x < maskW; x += 1) {
      const u = (x + 0.5) / maskW;
      const idx = (y * maskW + x) * 4;
      const sample = sampleSemanticMaskPixel(
        profile,
        u,
        v,
        src[idx] ?? 0,
        src[idx + 1] ?? 0,
        src[idx + 2] ?? 0,
      );
      dst[idx] = Math.round(sample.foliage * 255);
      dst[idx + 1] = Math.round(sample.glass * 255);
      dst[idx + 2] = Math.round(sample.wetGround * 255);
      dst[idx + 3] = Math.round(sample.reflection * 255);
    }
  }

  maskCtx.putImageData(outImg, 0, 0);
  MASK_CANVAS_CACHE.set(cacheKey, maskCanvas);
  return maskCanvas;
}
