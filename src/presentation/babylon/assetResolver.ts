import { DynamicTexture, Texture, type Scene } from "@babylonjs/core";

import type { AssetManifestEntry } from "./contracts";

export interface ResolvedTexture {
  readonly assetId: string;
  readonly texture: Texture;
  readonly isPlaceholder: boolean;
  release: () => void;
}

interface CachedTextureRecord {
  readonly texture: Texture;
  readonly isPlaceholder: boolean;
  refCount: number;
}

const PLACEHOLDER_WIDTH = 1024;
const PLACEHOLDER_HEIGHT = 576;

const FALLBACK_PALETTE = [
  "#2f4858",
  "#3b4d61",
  "#4c4966",
  "#5a4a5e",
  "#3d5a52",
  "#595140",
] as const;

function hashAssetId(assetId: string): number {
  let hash = 0;

  for (let index = 0; index < assetId.length; index += 1) {
    hash = (hash * 31 + assetId.charCodeAt(index)) >>> 0;
  }

  return hash;
}

function createPlaceholderTexture(
  assetId: string,
  scene: Scene,
  label: string,
  accentHex?: string,
): DynamicTexture {
  const texture = new DynamicTexture(
    `away-placeholder-${assetId}`,
    { width: PLACEHOLDER_WIDTH, height: PLACEHOLDER_HEIGHT },
    scene,
    false,
  );
  const context = texture.getContext();
  const baseColor =
    accentHex ??
    FALLBACK_PALETTE[hashAssetId(assetId) % FALLBACK_PALETTE.length];

  context.fillStyle = "#151924";
  context.fillRect(0, 0, PLACEHOLDER_WIDTH, PLACEHOLDER_HEIGHT);

  context.fillStyle = baseColor;
  context.fillRect(36, 36, PLACEHOLDER_WIDTH - 72, PLACEHOLDER_HEIGHT - 72);

  context.strokeStyle = "#d8d4cc";
  context.lineWidth = 3;
  context.strokeRect(52, 52, PLACEHOLDER_WIDTH - 104, PLACEHOLDER_HEIGHT - 104);

  context.fillStyle = "#f2eee8";
  context.font = "600 34px Inter, sans-serif";
  context.textAlign = "center";
  context.fillText(label, PLACEHOLDER_WIDTH / 2, PLACEHOLDER_HEIGHT / 2 - 8);

  context.fillStyle = "#c8c4bc";
  context.font = "500 20px monospace";
  context.fillText(
    `placeholder ${assetId}`,
    PLACEHOLDER_WIDTH / 2,
    PLACEHOLDER_HEIGHT / 2 + 32,
  );

  texture.update();
  return texture;
}

export class AssetResolver {
  private readonly manifest = new Map<string, AssetManifestEntry>();
  private readonly cache = new Map<string, CachedTextureRecord>();

  public register(entries: readonly AssetManifestEntry[]): void {
    for (const entry of entries) {
      this.manifest.set(entry.assetId, entry);
    }
  }

  public resolveTexture(
    assetId: string,
    scene: Scene,
    fallbackLabel?: string,
  ): ResolvedTexture {
    const existing = this.cache.get(assetId);

    if (existing) {
      existing.refCount += 1;
      return this.createHandle(assetId, existing);
    }

    const entry = this.manifest.get(assetId);
    const hasUrl = Boolean(entry?.url);
    const texture =
      entry?.url !== undefined
        ? new Texture(entry.url, scene, false, true)
        : createPlaceholderTexture(
            assetId,
            scene,
            entry?.label ?? fallbackLabel ?? assetId,
            entry?.accentHex,
          );

    const record: CachedTextureRecord = {
      texture,
      isPlaceholder: !hasUrl,
      refCount: 1,
    };

    this.cache.set(assetId, record);
    return this.createHandle(assetId, record);
  }

  public disposeAll(): void {
    for (const record of this.cache.values()) {
      record.texture.dispose();
    }

    this.cache.clear();
  }

  private createHandle(
    assetId: string,
    record: CachedTextureRecord,
  ): ResolvedTexture {
    let released = false;

    return {
      assetId,
      texture: record.texture,
      isPlaceholder: record.isPlaceholder,
      release: () => {
        if (released) {
          return;
        }

        released = true;
        record.refCount -= 1;

        if (record.refCount <= 0) {
          record.texture.dispose();
          this.cache.delete(assetId);
        }
      },
    };
  }
}
