import classmatePortrait from "../../assets/images/mara_cinema_portrait_rgba.png";
import clerkPortrait from "../../assets/images/sam_cinema_portrait_rgba.png";
import type {
  CharacterExpression,
  CharacterPose,
} from "../../characters/contracts";
import type { GameStudioBundle } from "../../studio/studioStore";
import type { WeatherCondition } from "../../world/weatherEngine";
import {
  LayeredCharacterPuppet,
  resolvePortraitExpressionUrl,
} from "../characters/LayeredCharacterPuppet";

export type TimeOfDayPhase = "morning" | "afternoon" | "sunset" | "night";

export function getTimeOfDayPhase(hour: number): TimeOfDayPhase {
  if (hour >= 6 && hour < 12) {
    return "morning";
  }
  if (hour >= 12 && hour < 17) {
    return "afternoon";
  }
  if (hour >= 17 && hour < 20) {
    return "sunset";
  }
  return "night";
}

const LEAF_SEEDS = [
  { left: "8%", delay: "0s", duration: "11s", size: 9 },
  { left: "24%", delay: "2.5s", duration: "13s", size: 11 },
  { left: "44%", delay: "5s", duration: "10s", size: 8 },
  { left: "63%", delay: "1.2s", duration: "12s", size: 10 },
  { left: "78%", delay: "3.8s", duration: "14s", size: 9 },
  { left: "91%", delay: "6.4s", duration: "11.5s", size: 8 },
] as const;

export interface VnAtmosphereOverlayProps {
  readonly viewId: string;
  readonly hour: number;
  readonly weather?: WeatherCondition;
  readonly indoor?: boolean;
}

/**
 * Lightweight transparent overlay for outdoor autumn maple leaves composited
 * cleanly over the live Phaser 4.3 2D lit stage (vignette, rain, and indoor
 * sunbeam dust motes are rendered natively by Phaser 4.3 GPU filters & particles).
 */
export function VnAtmosphereOverlay({
  viewId,
  hour,
  weather = "clear",
  indoor = true,
}: VnAtmosphereOverlayProps) {
  const phase = getTimeOfDayPhase(hour);
  const isRaining = weather === "light_rain";

  if (indoor || isRaining) {
    return null;
  }

  return (
    <div
      className={`vn-atmosphere-overlay vn-atmosphere-overlay--${phase}`}
      aria-hidden="true"
      data-view={viewId}
    >
      <div className="vn-autumn-leaves">
        {LEAF_SEEDS.map((leaf, idx) => (
          <span
            key={idx}
            className="vn-leaf"
            style={{
              left: leaf.left,
              width: `${leaf.size}px`,
              height: `${leaf.size}px`,
              animationDelay: leaf.delay,
              animationDuration: leaf.duration,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function getCharacterPortraitSrc(npcId: string): string {
  if (npcId === "npc_lena" || npcId.includes("lena")) {
    return resolvePortraitExpressionUrl(npcId, "neutral");
  }
  if (
    npcId.includes("clerk") ||
    npcId.includes("mart") ||
    npcId.includes("sam")
  ) {
    return clerkPortrait;
  }
  return classmatePortrait;
}

export interface VnCharacterSpriteProps {
  readonly npcId: string;
  readonly displayName: string;
  readonly expression: CharacterExpression;
  readonly pose?: CharacterPose;
  readonly active?: boolean;
  readonly speaking?: boolean;
  readonly scenePhase?: TimeOfDayPhase;
  readonly seatedBehindCafeTable?: boolean;
  readonly reducedMotion?: boolean;
  readonly springBonesEnabled?: boolean;
  readonly studioBundle?: GameStudioBundle;
}

export function VnCharacterSprite({
  npcId,
  displayName,
  expression,
  pose,
  active = false,
  speaking = false,
  scenePhase = "night",
  seatedBehindCafeTable = false,
  reducedMotion = false,
  springBonesEnabled = true,
  studioBundle,
}: VnCharacterSpriteProps) {
  return (
    <LayeredCharacterPuppet
      npcId={npcId}
      displayName={displayName}
      expression={expression}
      pose={pose}
      active={active}
      speaking={speaking}
      scenePhase={scenePhase}
      seatedBehindCafeTable={seatedBehindCafeTable}
      reducedMotion={reducedMotion}
      springBonesEnabled={springBonesEnabled}
      studioBundle={studioBundle}
    />
  );
}
