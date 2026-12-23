export type AssetKind =
  | "2d_background"
  | "2d_portrait"
  | "inochi2d_puppet"
  | "3d_prop"
  | "audio_bgm"
  | "audio_sfx";

export type PerformanceBudgetProfile = "low_end_mobile" | "standard_browser";

export interface PerformanceBudgetSpec {
  readonly profile: PerformanceBudgetProfile;
  readonly maxActiveTextures: number;
  readonly maxSceneMemoryBytes: number;
  readonly maxTextureDimensionPx: number;
  readonly targetFrameMs: number;
  readonly maxAudioChannels: number;
}

export interface AssetPipelineEntry {
  readonly assetId: string;
  readonly kind: AssetKind;
  readonly estimatedBytes: number;
  readonly widthPx?: number;
  readonly heightPx?: number;
  readonly fallbackReady: boolean;
  readonly url?: string;
  readonly sourceLabel: string;
}

export interface BudgetAuditReport {
  readonly ok: boolean;
  readonly profile: PerformanceBudgetProfile;
  readonly totalEstimatedBytes: number;
  readonly textureCount: number;
  readonly violations: readonly string[];
}

export const PERFORMANCE_BUDGETS: Readonly<
  Record<PerformanceBudgetProfile, PerformanceBudgetSpec>
> = {
  low_end_mobile: {
    profile: "low_end_mobile",
    maxActiveTextures: 16,
    maxSceneMemoryBytes: 32 * 1024 * 1024,
    maxTextureDimensionPx: 1024,
    targetFrameMs: 33.3,
    maxAudioChannels: 6,
  },
  standard_browser: {
    profile: "standard_browser",
    maxActiveTextures: 48,
    maxSceneMemoryBytes: 128 * 1024 * 1024,
    maxTextureDimensionPx: 2048,
    targetFrameMs: 16.7,
    maxAudioChannels: 16,
  },
};

function isVisualAsset(kind: AssetKind): boolean {
  return (
    kind === "2d_background" ||
    kind === "2d_portrait" ||
    kind === "inochi2d_puppet" ||
    kind === "3d_prop"
  );
}

export function evaluateAssetManifestBudget(
  entries: readonly AssetPipelineEntry[],
  profile: PerformanceBudgetProfile = "low_end_mobile",
): BudgetAuditReport {
  const budget = PERFORMANCE_BUDGETS[profile];
  const violations: string[] = [];
  const seenIds = new Set<string>();
  let totalEstimatedBytes = 0;
  let textureCount = 0;

  for (const entry of entries) {
    if (entry.assetId.trim().length === 0 || entry.assetId.includes(":")) {
      violations.push(
        `Invalid assetId "${entry.assetId}": IDs must be non-empty and colon-free (D-001).`,
      );
    }
    if (seenIds.has(entry.assetId)) {
      violations.push(`Duplicate assetId "${entry.assetId}" in asset pipeline manifest.`);
    }
    seenIds.add(entry.assetId);

    if (!entry.fallbackReady) {
      violations.push(
        `Asset "${entry.assetId}" must declare fallbackReady=true so placeholder rendering never breaks.`,
      );
    }

    if (entry.estimatedBytes < 0 || !Number.isFinite(entry.estimatedBytes)) {
      violations.push(`Asset "${entry.assetId}" has invalid estimatedBytes.`);
    } else {
      totalEstimatedBytes += entry.estimatedBytes;
    }

    if (isVisualAsset(entry.kind)) {
      textureCount += 1;
      if (
        entry.widthPx !== undefined &&
        entry.widthPx > budget.maxTextureDimensionPx
      ) {
        violations.push(
          `Asset "${entry.assetId}" width ${entry.widthPx}px exceeds ${profile} limit (${budget.maxTextureDimensionPx}px).`,
        );
      }
      if (
        entry.heightPx !== undefined &&
        entry.heightPx > budget.maxTextureDimensionPx
      ) {
        violations.push(
          `Asset "${entry.assetId}" height ${entry.heightPx}px exceeds ${profile} limit (${budget.maxTextureDimensionPx}px).`,
        );
      }
    }
  }

  if (textureCount > budget.maxActiveTextures) {
    violations.push(
      `Texture count ${textureCount} exceeds ${profile} cap (${budget.maxActiveTextures}).`,
    );
  }

  if (totalEstimatedBytes > budget.maxSceneMemoryBytes) {
    violations.push(
      `Estimated scene memory ${totalEstimatedBytes} bytes exceeds ${profile} cap (${budget.maxSceneMemoryBytes} bytes).`,
    );
  }

  return {
    ok: violations.length === 0,
    profile,
    totalEstimatedBytes,
    textureCount,
    violations,
  };
}
