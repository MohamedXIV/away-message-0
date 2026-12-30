/**
 * Configurable Painterly Style Unifier Shader (WebGL + Deterministic CPU Fallback).
 *
 * Unifies realistic-painterly 2K character masters and live PBR-lit sprites under a
 * single non-destructive painterly finish without sacrificing Normal/AO/Height fidelity:
 *   1. Alpha-aware 4-quadrant Kuwahara brush smoothing (zero transparent edge bleed)
 *   2. Sobel edge-preservation weighting (keeps eyes, lashes, glasses, and fine hair sharp)
 *   3. Subtle warm-highlight / cool-shadow painterly color harmony
 *   4. Optional procedural linen/canvas grain strictly inside opaque alpha
 */

export type PainterlyUnifierPresetId =
  | "off"
  | "subtle_studio"
  | "soft_painterly"
  | "storybook_gouache";

export interface PainterlyUnifierConfig {
  readonly enabled: boolean;
  /** Blend intensity between raw PBR albedo (0.0) and full painterly pass (1.0) */
  readonly strength: number;
  /** Integer Kuwahara quadrant radius in texels (1..4) */
  readonly brushRadius: number;
  /** Preserves high-contrast facial edges like eyes/glasses (0.0..1.0) */
  readonly edgePreservation: number;
  /** Subtle procedural canvas/paper grain opacity (0.0..0.2) */
  readonly canvasGrain: number;
  /** Warm-highlight / cool-shadow tonal unification (0.0..1.0) */
  readonly colorHarmony: number;
}

export const PAINTERLY_UNIFIER_PRESETS: Readonly<
  Record<PainterlyUnifierPresetId, PainterlyUnifierConfig>
> = {
  off: {
    enabled: false,
    strength: 0,
    brushRadius: 1,
    edgePreservation: 0.8,
    canvasGrain: 0,
    colorHarmony: 0,
  },
  subtle_studio: {
    enabled: true,
    strength: 0.26,
    brushRadius: 2,
    edgePreservation: 0.78,
    canvasGrain: 0.045,
    colorHarmony: 0.22,
  },
  soft_painterly: {
    enabled: true,
    strength: 0.52,
    brushRadius: 3,
    edgePreservation: 0.68,
    canvasGrain: 0.075,
    colorHarmony: 0.36,
  },
  storybook_gouache: {
    enabled: true,
    strength: 0.78,
    brushRadius: 4,
    edgePreservation: 0.56,
    canvasGrain: 0.11,
    colorHarmony: 0.48,
  },
};

export const DEFAULT_PAINTERLY_UNIFIER_CONFIG: PainterlyUnifierConfig =
  PAINTERLY_UNIFIER_PRESETS.subtle_studio;

let activePainterlyUnifierConfig: PainterlyUnifierConfig =
  DEFAULT_PAINTERLY_UNIFIER_CONFIG;

export function getActivePainterlyUnifierConfig(): PainterlyUnifierConfig {
  return activePainterlyUnifierConfig;
}

export function setActivePainterlyUnifierConfig(
  partial: Partial<PainterlyUnifierConfig>,
): PainterlyUnifierConfig {
  activePainterlyUnifierConfig = normalizePainterlyConfig({
    ...activePainterlyUnifierConfig,
    ...partial,
  });
  return activePainterlyUnifierConfig;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return value < min ? min : value > max ? max : value;
}

export function normalizePainterlyConfig(
  partial?: Partial<PainterlyUnifierConfig>,
): PainterlyUnifierConfig {
  const base = DEFAULT_PAINTERLY_UNIFIER_CONFIG;
  return {
    enabled: partial?.enabled ?? base.enabled,
    strength: clamp(partial?.strength ?? base.strength, 0, 1),
    brushRadius: Math.round(clamp(partial?.brushRadius ?? base.brushRadius, 1, 4)),
    edgePreservation: clamp(
      partial?.edgePreservation ?? base.edgePreservation,
      0,
      1,
    ),
    canvasGrain: clamp(partial?.canvasGrain ?? base.canvasGrain, 0, 0.2),
    colorHarmony: clamp(partial?.colorHarmony ?? base.colorHarmony, 0, 1),
  };
}

export function resolvePainterlyPreset(
  presetId: PainterlyUnifierPresetId,
): PainterlyUnifierConfig {
  return { ...PAINTERLY_UNIFIER_PRESETS[presetId] };
}

export const PAINTERLY_UNIFIER_VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const PAINTERLY_UNIFIER_FRAGMENT_SHADER = `
precision mediump float;

uniform sampler2D uTexture;
uniform vec2 uTexelSize;
uniform float uStrength;
uniform int uBrushRadius;
uniform float uEdgePreservation;
uniform float uCanvasGrain;
uniform float uColorHarmony;

varying vec2 vUv;

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

float hashGrain(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z) - 0.5;
}

void main() {
  vec4 center = texture2D(uTexture, vUv);
  if (center.a <= 0.004 || uStrength <= 0.001) {
    gl_FragColor = center;
    return;
  }

  vec3 mean0 = vec3(0.0); vec3 sq0 = vec3(0.0); float w0 = 0.0;
  vec3 mean1 = vec3(0.0); vec3 sq1 = vec3(0.0); float w1 = 0.0;
  vec3 mean2 = vec3(0.0); vec3 sq2 = vec3(0.0); float w2 = 0.0;
  vec3 mean3 = vec3(0.0); vec3 sq3 = vec3(0.0); float w3 = 0.0;

  for (int dy = -4; dy <= 4; dy++) {
    if (dy < -uBrushRadius || dy > uBrushRadius) continue;
    for (int dx = -4; dx <= 4; dx++) {
      if (dx < -uBrushRadius || dx > uBrushRadius) continue;
      vec2 sampleUv = clamp(vUv + vec2(float(dx), float(dy)) * uTexelSize, vec2(0.0), vec2(1.0));
      vec4 s = texture2D(uTexture, sampleUv);
      float w = step(0.05, s.a);
      vec3 c = s.rgb * w;
      vec3 c2 = c * c;

      if (dx <= 0 && dy <= 0) { mean0 += c; sq0 += c2; w0 += w; }
      if (dx >= 0 && dy <= 0) { mean1 += c; sq1 += c2; w1 += w; }
      if (dx <= 0 && dy >= 0) { mean2 += c; sq2 += c2; w2 += w; }
      if (dx >= 0 && dy >= 0) { mean3 += c; sq3 += c2; w3 += w; }
    }
  }

  vec3 bestMean = center.rgb;
  float minVar = 1e6;

  if (w0 > 0.5) {
    vec3 m = mean0 / w0;
    vec3 v = max(vec3(0.0), (sq0 / w0) - m * m);
    float s = v.r + v.g + v.b;
    if (s < minVar) { minVar = s; bestMean = m; }
  }
  if (w1 > 0.5) {
    vec3 m = mean1 / w1;
    vec3 v = max(vec3(0.0), (sq1 / w1) - m * m);
    float s = v.r + v.g + v.b;
    if (s < minVar) { minVar = s; bestMean = m; }
  }
  if (w2 > 0.5) {
    vec3 m = mean2 / w2;
    vec3 v = max(vec3(0.0), (sq2 / w2) - m * m);
    float s = v.r + v.g + v.b;
    if (s < minVar) { minVar = s; bestMean = m; }
  }
  if (w3 > 0.5) {
    vec3 m = mean3 / w3;
    vec3 v = max(vec3(0.0), (sq3 / w3) - m * m);
    float s = v.r + v.g + v.b;
    if (s < minVar) { minVar = s; bestMean = m; }
  }

  // Sobel edge magnitude preserves eyes, lashes, glasses, and fine hair strands
  float tl = luma(texture2D(uTexture, vUv + vec2(-1.0, -1.0) * uTexelSize).rgb);
  float t  = luma(texture2D(uTexture, vUv + vec2( 0.0, -1.0) * uTexelSize).rgb);
  float tr = luma(texture2D(uTexture, vUv + vec2( 1.0, -1.0) * uTexelSize).rgb);
  float l  = luma(texture2D(uTexture, vUv + vec2(-1.0,  0.0) * uTexelSize).rgb);
  float r  = luma(texture2D(uTexture, vUv + vec2( 1.0,  0.0) * uTexelSize).rgb);
  float bl = luma(texture2D(uTexture, vUv + vec2(-1.0,  1.0) * uTexelSize).rgb);
  float b  = luma(texture2D(uTexture, vUv + vec2( 0.0,  1.0) * uTexelSize).rgb);
  float br = luma(texture2D(uTexture, vUv + vec2( 1.0,  1.0) * uTexelSize).rgb);

  float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
  float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
  float edgeMag = clamp(sqrt(gx * gx + gy * gy) * 1.4, 0.0, 1.0);
  float edgeWeight = 1.0 - edgeMag * uEdgePreservation;
  float effectiveMix = clamp(uStrength * edgeWeight, 0.0, 1.0);

  vec3 unified = mix(center.rgb, bestMean, effectiveMix);

  // Subtle warm-highlight / cool-shadow painterly color harmony
  float y = luma(unified);
  vec3 shadowTint = vec3(-0.022, -0.008, 0.028) * (1.0 - y);
  vec3 highlightTint = vec3(0.026, 0.014, -0.012) * y;
  unified += (shadowTint + highlightTint) * uColorHarmony * uStrength;

  // Fine procedural canvas grain strictly inside opaque silhouette
  float grain = hashGrain(floor(vUv / max(uTexelSize, vec2(0.0001))));
  unified += vec3(grain * uCanvasGrain * uStrength);

  gl_FragColor = vec4(clamp(unified, 0.0, 1.0), center.a);
}
`;

function pixelLuma(data: Uint8ClampedArray, idx: number): number {
  return (
    (data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114) / 255
  );
}

function deterministicGrain(x: number, y: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return (n - Math.floor(n)) - 0.5;
}

/**
 * Deterministic CPU implementation of the Painterly Unifier pass.
 * Used both as a fallback when WebGL is unavailable and for headless unit tests.
 * Strictly preserves the alpha channel with zero transparent edge bleed.
 */
export function applyPainterlyPassCpu(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  rawConfig: Partial<PainterlyUnifierConfig> = DEFAULT_PAINTERLY_UNIFIER_CONFIG,
): Uint8ClampedArray {
  const config = normalizePainterlyConfig(rawConfig);
  const out = new Uint8ClampedArray(source.length);
  out.set(source);

  if (!config.enabled || config.strength <= 0.0001 || width <= 0 || height <= 0) {
    return out;
  }

  const radius = config.brushRadius;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const centerIdx = (y * width + x) * 4;
      const alpha = source[centerIdx + 3];
      if (alpha === 0) {
        continue;
      }

      const sumR = [0, 0, 0, 0];
      const sumG = [0, 0, 0, 0];
      const sumB = [0, 0, 0, 0];
      const sqR = [0, 0, 0, 0];
      const sqG = [0, 0, 0, 0];
      const sqB = [0, 0, 0, 0];
      const count = [0, 0, 0, 0];

      for (let dy = -radius; dy <= radius; dy += 1) {
        const sy = y + dy < 0 ? 0 : y + dy >= height ? height - 1 : y + dy;
        for (let dx = -radius; dx <= radius; dx += 1) {
          const sx = x + dx < 0 ? 0 : x + dx >= width ? width - 1 : x + dx;
          const idx = (sy * width + sx) * 4;
          if (source[idx + 3] < 13) continue;

          const r = source[idx] / 255;
          const g = source[idx + 1] / 255;
          const b = source[idx + 2] / 255;

          const accumulate = (q: number): void => {
            sumR[q] += r;
            sumG[q] += g;
            sumB[q] += b;
            sqR[q] += r * r;
            sqG[q] += g * g;
            sqB[q] += b * b;
            count[q] += 1;
          };

          if (dx <= 0 && dy <= 0) accumulate(0);
          if (dx >= 0 && dy <= 0) accumulate(1);
          if (dx <= 0 && dy >= 0) accumulate(2);
          if (dx >= 0 && dy >= 0) accumulate(3);
        }
      }

      let bestR = source[centerIdx] / 255;
      let bestG = source[centerIdx + 1] / 255;
      let bestB = source[centerIdx + 2] / 255;
      let minVar = Number.POSITIVE_INFINITY;

      for (let q = 0; q < 4; q += 1) {
        const n = count[q];
        if (n <= 0) continue;
        const mR = sumR[q] / n;
        const mG = sumG[q] / n;
        const mB = sumB[q] / n;
        const vR = Math.max(0, sqR[q] / n - mR * mR);
        const vG = Math.max(0, sqG[q] / n - mG * mG);
        const vB = Math.max(0, sqB[q] / n - mB * mB);
        const totalVar = vR + vG + vB;
        if (totalVar < minVar) {
          minVar = totalVar;
          bestR = mR;
          bestG = mG;
          bestB = mB;
        }
      }

      // Sobel edge preservation
      const sampleLuma = (sx: number, sy: number): number => {
        const cx = sx < 0 ? 0 : sx >= width ? width - 1 : sx;
        const cy = sy < 0 ? 0 : sy >= height ? height - 1 : sy;
        return pixelLuma(source, (cy * width + cx) * 4);
      };

      const tl = sampleLuma(x - 1, y - 1);
      const t = sampleLuma(x, y - 1);
      const tr = sampleLuma(x + 1, y - 1);
      const l = sampleLuma(x - 1, y);
      const r = sampleLuma(x + 1, y);
      const bl = sampleLuma(x - 1, y + 1);
      const b = sampleLuma(x, y + 1);
      const br = sampleLuma(x + 1, y + 1);

      const gx = -tl - 2 * l - bl + tr + 2 * r + br;
      const gy = -tl - 2 * t - tr + bl + 2 * b + br;
      const edgeMag = clamp(Math.sqrt(gx * gx + gy * gy) * 1.4, 0, 1);
      const effectiveMix = clamp(
        config.strength * (1 - edgeMag * config.edgePreservation),
        0,
        1,
      );

      const origR = source[centerIdx] / 255;
      const origG = source[centerIdx + 1] / 255;
      const origB = source[centerIdx + 2] / 255;

      let outR = origR + (bestR - origR) * effectiveMix;
      let outG = origG + (bestG - origG) * effectiveMix;
      let outB = origB + (bestB - origB) * effectiveMix;

      const lumaVal = outR * 0.299 + outG * 0.587 + outB * 0.114;
      const harmonyScale = config.colorHarmony * config.strength;
      outR += (-0.022 * (1 - lumaVal) + 0.026 * lumaVal) * harmonyScale;
      outG += (-0.008 * (1 - lumaVal) + 0.014 * lumaVal) * harmonyScale;
      outB += (0.028 * (1 - lumaVal) - 0.012 * lumaVal) * harmonyScale;

      if (config.canvasGrain > 0) {
        const grain = deterministicGrain(x, y) * config.canvasGrain * config.strength;
        outR += grain;
        outG += grain;
        outB += grain;
      }

      out[centerIdx] = Math.round(clamp(outR, 0, 1) * 255);
      out[centerIdx + 1] = Math.round(clamp(outG, 0, 1) * 255);
      out[centerIdx + 2] = Math.round(clamp(outB, 0, 1) * 255);
      out[centerIdx + 3] = alpha;
    }
  }

  return out;
}

interface WebGlPainterlyRunner {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGLRenderingContext;
  readonly program: WebGLProgram;
  readonly texture: WebGLTexture;
  readonly uTexelSize: WebGLUniformLocation | null;
  readonly uStrength: WebGLUniformLocation | null;
  readonly uBrushRadius: WebGLUniformLocation | null;
  readonly uEdgePreservation: WebGLUniformLocation | null;
  readonly uCanvasGrain: WebGLUniformLocation | null;
  readonly uColorHarmony: WebGLUniformLocation | null;
}

let cachedWebGlRunner: WebGlPainterlyRunner | null | undefined;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function getWebGlPainterlyRunner(): WebGlPainterlyRunner | null {
  if (cachedWebGlRunner !== undefined) {
    return cachedWebGlRunner;
  }
  if (typeof document === "undefined") {
    cachedWebGlRunner = null;
    return null;
  }
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) {
    cachedWebGlRunner = null;
    return null;
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, PAINTERLY_UNIFIER_VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, PAINTERLY_UNIFIER_FRAGMENT_SHADER);
  if (!vs || !fs) {
    cachedWebGlRunner = null;
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    cachedWebGlRunner = null;
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    cachedWebGlRunner = null;
    return null;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const posLoc = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  if (!texture) {
    cachedWebGlRunner = null;
    return null;
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  cachedWebGlRunner = {
    canvas,
    gl,
    program,
    texture,
    uTexelSize: gl.getUniformLocation(program, "uTexelSize"),
    uStrength: gl.getUniformLocation(program, "uStrength"),
    uBrushRadius: gl.getUniformLocation(program, "uBrushRadius"),
    uEdgePreservation: gl.getUniformLocation(program, "uEdgePreservation"),
    uCanvasGrain: gl.getUniformLocation(program, "uCanvasGrain"),
    uColorHarmony: gl.getUniformLocation(program, "uColorHarmony"),
  };
  return cachedWebGlRunner;
}

/**
 * Applies the Configurable Painterly Unifier pass to any HTMLCanvasElement
 * (live character portrait buffer or Game Studio bake-time Albedo export).
 * Uses WebGL GPU shader when available, falling back seamlessly to CPU ImageData.
 */
export function applyPainterlyPassToCanvas(
  sourceCanvas: HTMLCanvasElement,
  rawConfig: Partial<PainterlyUnifierConfig> = DEFAULT_PAINTERLY_UNIFIER_CONFIG,
  targetCanvas?: HTMLCanvasElement,
): HTMLCanvasElement {
  const config = normalizePainterlyConfig(rawConfig);
  const outCanvas = targetCanvas ?? sourceCanvas;

  if (!config.enabled || config.strength <= 0.001) {
    if (outCanvas !== sourceCanvas) {
      outCanvas.width = sourceCanvas.width;
      outCanvas.height = sourceCanvas.height;
      const ctx = outCanvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, outCanvas.width, outCanvas.height);
        ctx.drawImage(sourceCanvas, 0, 0);
      }
    }
    return outCanvas;
  }

  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  if (width <= 0 || height <= 0) {
    return outCanvas;
  }

  const runner = getWebGlPainterlyRunner();
  if (runner) {
    const { gl, canvas } = runner;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.useProgram(runner.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, runner.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      sourceCanvas,
    );

    gl.uniform2f(runner.uTexelSize, 1 / width, 1 / height);
    gl.uniform1f(runner.uStrength, config.strength);
    gl.uniform1i(runner.uBrushRadius, config.brushRadius);
    gl.uniform1f(runner.uEdgePreservation, config.edgePreservation);
    gl.uniform1f(runner.uCanvasGrain, config.canvasGrain);
    gl.uniform1f(runner.uColorHarmony, config.colorHarmony);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (outCanvas.width !== width || outCanvas.height !== height) {
      outCanvas.width = width;
      outCanvas.height = height;
    }
    const outCtx = outCanvas.getContext("2d");
    if (outCtx) {
      outCtx.clearRect(0, 0, width, height);
      outCtx.drawImage(canvas, 0, 0);
    }
    return outCanvas;
  }

  // Deterministic Canvas2D CPU fallback
  const srcCtx = sourceCanvas.getContext("2d");
  if (!srcCtx) return outCanvas;
  const imgData = srcCtx.getImageData(0, 0, width, height);
  const processed = applyPainterlyPassCpu(imgData.data, width, height, config);
  imgData.data.set(processed);

  if (outCanvas.width !== width || outCanvas.height !== height) {
    outCanvas.width = width;
    outCanvas.height = height;
  }
  const dstCtx = outCanvas.getContext("2d");
  if (dstCtx) {
    dstCtx.putImageData(imgData, 0, 0);
  }
  return outCanvas;
}
