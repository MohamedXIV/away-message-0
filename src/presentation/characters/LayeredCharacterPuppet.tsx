import { useMemo } from "react";

import maraPortraitSrc from "../../assets/images/mara_cinema_portrait_rgba.png";
import noraNeutralSrc from "../../assets/images/nora_cinema_neutral_rgba.png";
import noraShySrc from "../../assets/images/nora_cinema_shy_rgba.png";
import noraSmileSrc from "../../assets/images/nora_cinema_smile_rgba.png";
import samPortraitSrc from "../../assets/images/sam_cinema_portrait_rgba.png";
import { resolveCharacterVisualState } from "../../characters/bodyTypesAndWardrobe";
import type {
  CharacterExpression,
  CharacterPose,
} from "../../characters/contracts";
import {
  createDefaultStudioBundle,
  type GameStudioBundle,
} from "../../studio/studioStore";
import type { TimeOfDayPhase } from "../vn/VnSceneArt";
import { ModularPaperDollCanvas } from "./ModularPaperDollCanvas";

export interface LayeredCharacterPuppetProps {
  readonly npcId: string;
  readonly displayName: string;
  readonly expression: CharacterExpression;
  readonly pose?: CharacterPose;
  readonly speaking?: boolean;
  readonly active?: boolean;
  readonly scenePhase?: TimeOfDayPhase;
  readonly seatedBehindCafeTable?: boolean;
  readonly reducedMotion?: boolean;
  readonly springBonesEnabled?: boolean;
  readonly showDebugRig?: boolean;
  readonly studioBundle?: GameStudioBundle;
  readonly onClick?: () => void;
}

const CUTOUT_CANVAS_CACHE = new Map<string, HTMLCanvasElement>();
const CUTOUT_PROMISE_CACHE = new Map<string, Promise<HTMLCanvasElement>>();
const FALLBACK_STUDIO_BUNDLE = createDefaultStudioBundle();

export function resolvePortraitExpressionUrl(
  npcId: string,
  expression: CharacterExpression,
): string {
  if (npcId === "npc_lena" || npcId.includes("nora")) {
    if (expression === "smile" || expression === "happy") {
      return noraSmileSrc;
    }
    if (expression === "shy") {
      return noraShySrc;
    }
    return noraNeutralSrc;
  }
  if (
    npcId.includes("clerk") ||
    npcId.includes("mart") ||
    npcId.includes("sam")
  ) {
    return samPortraitSrc;
  }
  return maraPortraitSrc;
}

export function loadPortraitCanvas(src: string): Promise<HTMLCanvasElement> {
  const cached = CUTOUT_CANVAS_CACHE.get(src);
  if (cached) {
    return Promise.resolve(cached);
  }
  const pending = CUTOUT_PROMISE_CACHE.get(src);
  if (pending) {
    return pending;
  }

  const promise = new Promise<HTMLCanvasElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const maxDim = 820;
        const scale = Math.min(
          1,
          maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1),
        );
        const w = Math.max(2, Math.round((img.naturalWidth || 2) * scale));
        const h = Math.max(2, Math.round((img.naturalHeight || 2) * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("2D context unavailable"));
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        CUTOUT_CANVAS_CACHE.set(src, canvas);
        resolve(canvas);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error(`Failed loading portrait ${src}`));
    img.src = src;
  });

  CUTOUT_PROMISE_CACHE.set(src, promise);
  return promise;
}

export function preloadCharacterPortraits(
  npcIds: readonly string[],
): Promise<void> {
  const urls = new Set<string>();
  for (const npcId of npcIds) {
    urls.add(resolvePortraitExpressionUrl(npcId, "neutral"));
    if (npcId === "npc_lena" || npcId.includes("nora")) {
      urls.add(resolvePortraitExpressionUrl(npcId, "smile"));
      urls.add(resolvePortraitExpressionUrl(npcId, "shy"));
    }
  }
  return Promise.all(
    [...urls].map((url) => loadPortraitCanvas(url).catch(() => undefined)),
  ).then(() => undefined);
}

/**
 * Character Presentation Bridge backed by ModularPaperDollCanvas:
 * - Resolves LivingCharacterDefinition from the active GameStudioBundle (hot-reloaded from Studio)
 * - Supports 5 shared body types, mix-and-match hair/wardrobe/accessories, 6 poses × 10 expressions
 * - Hybrid Spring-Bone + Rapier2D secondary physics for hair locks, scarves, ribbons, & lanyards
 * - Supports both modular cel-shaded rigs and illustrated plate hybrid overrides
 */
export function LayeredCharacterPuppet({
  npcId,
  displayName,
  expression,
  pose,
  speaking = false,
  active = false,
  scenePhase = "night",
  seatedBehindCafeTable = false,
  reducedMotion = false,
  springBonesEnabled = true,
  showDebugRig = false,
  studioBundle,
  onClick,
}: LayeredCharacterPuppetProps) {
  const activeBundle = studioBundle ?? FALLBACK_STUDIO_BUNDLE;

  const visualState = useMemo(() => {
    const matched =
      activeBundle.characters.find((c) => c.characterId === npcId) ??
      activeBundle.characters.find((c) =>
        c.displayName.toLowerCase().includes(displayName.toLowerCase()),
      ) ??
      activeBundle.characters[1] ??
      activeBundle.characters[0];

    const resolvedPose: CharacterPose =
      pose ??
      (seatedBehindCafeTable && matched.characterId === "npc_lena"
        ? "reading_book"
        : matched.defaultPose);

    return resolveCharacterVisualState({
      character:
        matched.displayName === displayName
          ? matched
          : { ...matched, displayName: matched.displayName || displayName },
      bodyTypes: activeBundle.bodyTypes,
      wardrobeParts: activeBundle.wardrobeParts,
      poseOverride: resolvedPose,
      expressionOverride: expression,
    });
  }, [
    activeBundle,
    npcId,
    displayName,
    pose,
    expression,
    seatedBehindCafeTable,
  ]);

  const effectivePhysicsConfig = useMemo(
    () => ({
      ...activeBundle.physicsConfig,
      enableSpringBones:
        springBonesEnabled && activeBundle.physicsConfig.enableSpringBones,
      enableRapier2d:
        springBonesEnabled && activeBundle.physicsConfig.enableRapier2d,
    }),
    [activeBundle.physicsConfig, springBonesEnabled],
  );

  return (
    <div
      className={
        seatedBehindCafeTable
          ? "layered-puppet layered-puppet--cafe-booth"
          : active
            ? "layered-puppet layered-puppet--active"
            : "layered-puppet"
      }
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={`${visualState.displayName} (${expression})`}
    >
      <ModularPaperDollCanvas
        visualState={visualState}
        physicsConfig={effectivePhysicsConfig}
        speaking={speaking}
        scenePhase={scenePhase}
        seatedBehindCafeTable={seatedBehindCafeTable}
        reducedMotion={reducedMotion}
        showDebugRig={showDebugRig}
        width={560}
        height={740}
        className="layered-puppet__canvas"
      />
    </div>
  );
}
