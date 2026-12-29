import Phaser from "phaser";

export const AWAY_SKY_DOME_FILTER_KEY = "FilterAwaySkyDome";

/**
 * Procedural 2.5D Panoramic HDRI Sky Dome shader for Phaser 4.3 WebGL2:
 *  - Smooth 3-stop Rayleigh atmospheric gradient (zenith -> mid -> horizon haze)
 *  - Real-time Mie solar/lunar scattering halo + soft celestial disk
 *  - Multi-octave FBM volumetric clouds drifting with wind and rim-lit by sun/moon
 *  - Procedural twinkling night starfield occluded naturally behind cloud cover
 *  - Subtle panoramic pointer parallax shift
 */
const AWAY_SKY_DOME_FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;

uniform sampler2D uMainSampler;

uniform float uTime;
uniform float uCloudSpeed;
uniform float uCloudCoverage;
uniform float uStarAlpha;
uniform float uIsMoon;
uniform float uSunStrength;
uniform vec2 uSunPos;
uniform vec2 uParallax;
uniform vec3 uTopColor;
uniform vec3 uMidColor;
uniform vec3 uHorizonColor;
uniform vec3 uSunColor;
uniform vec3 uCloudColor;
uniform vec2 uResolution;

varying vec2 outTexCoord;

#pragma phaserTemplate(fragmentHeader)

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbmClouds(vec2 p) {
  float sum = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.82, 0.57, -0.57, 0.82);
  for (int i = 0; i < 4; i++) {
    sum += amp * valueNoise(p);
    p = rot * p * 2.06 + vec2(13.7, 7.3);
    amp *= 0.5;
  }
  return sum;
}

void main () {
  // Sample bound quad so Phaser batching stays valid
  vec4 baseQuad = boundedSampler(uMainSampler, outTexCoord);
  if (baseQuad.a <= 0.001) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // Screen-space top-down UV (0 = zenith top, 1 = bottom edge)
  vec2 uv = vec2(outTexCoord.x, 1.0 - outTexCoord.y);
  vec2 panUv = uv + uParallax * vec2(0.028, 0.014);

  // Subtle curved dome zenith coordinate
  float arch = (panUv.x - 0.5) * (panUv.x - 0.5) * 0.14;
  float skyV = clamp((panUv.y + arch) / 0.72, 0.0, 1.0);

  // 1. 3-Stop Rayleigh Sky Gradient
  vec3 upperGrad = mix(uTopColor, uMidColor, smoothstep(0.0, 0.56, skyV));
  vec3 skyCol = mix(upperGrad, uHorizonColor, smoothstep(0.38, 1.0, skyV));

  // 2. Mie Atmospheric Solar/Lunar Scattering Halo & Disk
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 deltaSun = (panUv - uSunPos) * vec2(aspect, 1.0);
  float sunDist = length(deltaSun);

  if (uSunStrength > 0.01) {
    float wideScatter = exp(-sunDist * 2.1) * 0.42 * uSunStrength;
    float tightMie = exp(-sunDist * 7.8) * 0.65 * uSunStrength;
    float diskRadius = mix(0.036, 0.022, uIsMoon);
    float disk = smoothstep(diskRadius * 1.45, diskRadius * 0.52, sunDist) * uSunStrength;

    // Warm horizon Mie band concentrated along the sun's azimuth
    float horizBand = exp(-abs(skyV - 0.88) * 5.2) * exp(-abs(panUv.x - uSunPos.x) * 1.9);
    skyCol += uSunColor * (wideScatter + tightMie * 0.85 + horizBand * 0.34 * uSunStrength);
    skyCol = mix(skyCol, mix(uSunColor, vec3(1.0, 0.98, 0.92), 0.62), clamp(disk * 0.85, 0.0, 0.9));
  }

  // 3. Procedural Volumetric FBM Clouds (with perspective stretch toward horizon)
  float cloudMask = 0.0;
  if (uCloudCoverage > 0.02 && panUv.y < 0.78) {
    float perspScale = 1.0 + smoothstep(0.0, 0.76, panUv.y) * 1.9;
    vec2 cloudCoord = vec2(
      (panUv.x - 0.5) * aspect * 2.15 * perspScale + uTime * uCloudSpeed * 0.028,
      panUv.y * 4.4 * perspScale + uTime * uCloudSpeed * 0.004
    );

    float cBase = fbmClouds(cloudCoord);
    float cDetail = fbmClouds(cloudCoord * 2.1 - vec2(uTime * uCloudSpeed * 0.014, 0.0));
    float density = cBase * 0.72 + cDetail * 0.28;

    float threshold = mix(0.68, 0.34, clamp(uCloudCoverage, 0.0, 1.0));
    float rawCloud = smoothstep(threshold, threshold + 0.24, density);
    // Fade clouds gently toward the lower horizon haze
    float horizonFade = smoothstep(0.76, 0.38, panUv.y);
    cloudMask = rawCloud * horizonFade * clamp(uCloudCoverage * 1.15, 0.0, 0.92);

    // Sun-facing silver/amber cloud rim lighting
    float sunProximity = exp(-sunDist * 2.6) * uSunStrength;
    float edgeHighlight = smoothstep(0.18, 0.75, cDetail) * (0.35 + 0.65 * sunProximity);
    vec3 cloudShadowCol = mix(uMidColor * 0.78, uCloudColor * 0.72, 0.55);
    vec3 cloudLitCol = mix(uCloudColor, uSunColor, clamp(0.28 + sunProximity * 0.52, 0.0, 0.82));
    vec3 finalCloud = mix(cloudShadowCol, cloudLitCol, clamp(edgeHighlight + 0.24, 0.0, 1.0));

    skyCol = mix(skyCol, finalCloud, cloudMask);
  }

  // 4. Twinkling Night Stars (naturally occluded behind dense clouds)
  if (uStarAlpha > 0.01 && panUv.y < 0.62) {
    vec2 starGrid = floor(vec2(panUv.x * aspect, panUv.y) * 145.0);
    vec2 starCell = fract(vec2(panUv.x * aspect, panUv.y) * 145.0) - 0.5;
    float rnd = hash21(starGrid);
    if (rnd > 0.968) {
      float starCore = smoothstep(0.26, 0.02, length(starCell));
      float twinkle = 0.62 + 0.38 * sin(uTime * (2.2 + fract(rnd * 91.7) * 3.8) + rnd * 62.8);
      float elevFade = smoothstep(0.60, 0.08, panUv.y);
      float starVis = starCore * twinkle * elevFade * uStarAlpha * (1.0 - cloudMask * 0.88);
      vec3 starTint = mix(vec3(0.84, 0.90, 1.0), vec3(1.0, 0.92, 0.78), fract(rnd * 37.3));
      skyCol += starTint * starVis * 1.15;
    }
  }

  // 5. Soft Lower Horizon Atmospheric Veil
  float mistVeil = smoothstep(0.54, 0.96, panUv.y);
  skyCol = mix(skyCol, uHorizonColor, mistVeil * 0.32);

  gl_FragColor = vec4(clamp(skyCol, 0.0, 1.0), 1.0);
}
`;

export class AwaySkyDomeController extends Phaser.Filters.Controller {
  public timeSec = 0;
  public cloudSpeed = 0.75;
  public cloudCoverage = 0.42;
  public starAlpha = 0;
  public isMoon = 0;
  public sunStrength = 0.75;
  public sunPos: readonly [number, number] = [0.68, 0.26];
  public parallax: readonly [number, number] = [0, 0];
  public topColor: readonly [number, number, number] = [0.32, 0.43, 0.54];
  public midColor: readonly [number, number, number] = [0.55, 0.64, 0.71];
  public horizonColor: readonly [number, number, number] = [0.8, 0.83, 0.85];
  public sunColor: readonly [number, number, number] = [1.0, 0.92, 0.76];
  public cloudColor: readonly [number, number, number] = [0.92, 0.93, 0.95];

  public constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, AWAY_SKY_DOME_FILTER_KEY);
  }
}

class FilterAwaySkyDomeNode extends Phaser.Renderer.WebGL.RenderNodes
  .BaseFilterShader {
  public constructor(
    manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager,
  ) {
    super(
      AWAY_SKY_DOME_FILTER_KEY,
      manager,
      undefined,
      AWAY_SKY_DOME_FRAG,
    );
  }

  public override setupUniforms(
    controller: Phaser.Filters.Controller,
    drawingContext: Phaser.Renderer.WebGL.DrawingContext,
  ): void {
    const c = controller as AwaySkyDomeController;
    const pm = this.programManager;

    pm.setUniform("uTime", c.timeSec);
    pm.setUniform("uCloudSpeed", c.cloudSpeed);
    pm.setUniform("uCloudCoverage", c.cloudCoverage);
    pm.setUniform("uStarAlpha", c.starAlpha);
    pm.setUniform("uIsMoon", c.isMoon);
    pm.setUniform("uSunStrength", c.sunStrength);
    pm.setUniform("uSunPos", [c.sunPos[0], c.sunPos[1]]);
    pm.setUniform("uParallax", [c.parallax[0], c.parallax[1]]);
    pm.setUniform("uTopColor", [c.topColor[0], c.topColor[1], c.topColor[2]]);
    pm.setUniform("uMidColor", [c.midColor[0], c.midColor[1], c.midColor[2]]);
    pm.setUniform("uHorizonColor", [
      c.horizonColor[0],
      c.horizonColor[1],
      c.horizonColor[2],
    ]);
    pm.setUniform("uSunColor", [c.sunColor[0], c.sunColor[1], c.sunColor[2]]);
    pm.setUniform("uCloudColor", [
      c.cloudColor[0],
      c.cloudColor[1],
      c.cloudColor[2],
    ]);
    pm.setUniform("uResolution", [
      Math.max(1, drawingContext.width),
      Math.max(1, drawingContext.height),
    ]);
  }
}

const REGISTERED_SKY_RENDERERS = new WeakSet<object>();

export function registerAwaySkyDomeFilter(scene: Phaser.Scene): boolean {
  const renderer = scene.sys.game.renderer;
  if (
    !renderer ||
    renderer.type !== Phaser.WEBGL ||
    !(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)
  ) {
    return false;
  }

  if (!REGISTERED_SKY_RENDERERS.has(renderer)) {
    const manager = renderer.renderNodes;
    if (!manager.hasNode(AWAY_SKY_DOME_FILTER_KEY)) {
      manager.addNodeConstructor(
        AWAY_SKY_DOME_FILTER_KEY,
        FilterAwaySkyDomeNode,
      );
    }
    REGISTERED_SKY_RENDERERS.add(renderer);
  }
  return true;
}
