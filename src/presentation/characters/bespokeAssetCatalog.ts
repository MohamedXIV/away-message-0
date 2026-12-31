// Static Vite imports for all 45 sliced transparent bespoke per-character RGBA portraits
// plus high-res illustrated cinema plates for optional overrides in Studio.
import lucaAnnoyed from "../../assets/characters/bespoke/luca_annoyed.png";
import lucaFocused from "../../assets/characters/bespoke/luca_focused.png";
import lucaHappy from "../../assets/characters/bespoke/luca_happy.png";
import lucaNeutral from "../../assets/characters/bespoke/luca_neutral.png";
import lucaSmile from "../../assets/characters/bespoke/luca_smile.png";
import lucaSurprised from "../../assets/characters/bespoke/luca_surprised.png";
import lucaTalk from "../../assets/characters/bespoke/luca_talk.png";
import lucaThoughtful from "../../assets/characters/bespoke/luca_thoughtful.png";

import maraAnnoyed from "../../assets/characters/bespoke/mara_annoyed.png";
import maraFocused from "../../assets/characters/bespoke/mara_focused.png";
import maraNeutral from "../../assets/characters/bespoke/mara_neutral.png";
import maraSerious from "../../assets/characters/bespoke/mara_serious.png";
import maraShy from "../../assets/characters/bespoke/mara_shy.png";
import maraSmile from "../../assets/characters/bespoke/mara_smile.png";
import maraSurprised from "../../assets/characters/bespoke/mara_surprised.png";

import noraHappy from "../../assets/characters/bespoke/nora_happy.png";
import noraNeutral from "../../assets/characters/bespoke/nora_neutral.png";
import noraShy from "../../assets/characters/bespoke/nora_shy.png";
import noraSmile from "../../assets/characters/bespoke/nora_smile.png";
import noraSurprised from "../../assets/characters/bespoke/nora_surprised.png";
import noraTalk from "../../assets/characters/bespoke/nora_talk.png";
import noraThoughtful from "../../assets/characters/bespoke/nora_thoughtful.png";
import noraTired from "../../assets/characters/bespoke/nora_tired.png";

import protagonistFocused from "../../assets/characters/bespoke/protagonist_focused.png";
import protagonistNeutral from "../../assets/characters/bespoke/protagonist_neutral.png";
import protagonistSleepy from "../../assets/characters/bespoke/protagonist_sleepy.png";
import protagonistSmile from "../../assets/characters/bespoke/protagonist_smile.png";
import protagonistSurprised from "../../assets/characters/bespoke/protagonist_surprised.png";
import protagonistTalk from "../../assets/characters/bespoke/protagonist_talk.png";
import protagonistThoughtful from "../../assets/characters/bespoke/protagonist_thoughtful.png";
import protagonistTired from "../../assets/characters/bespoke/protagonist_tired.png";

import roxyHappy from "../../assets/characters/bespoke/roxy_happy.png";
import roxyNeutral from "../../assets/characters/bespoke/roxy_neutral.png";
import roxyShy from "../../assets/characters/bespoke/roxy_shy.png";
import roxySmile from "../../assets/characters/bespoke/roxy_smile.png";
import roxySmug from "../../assets/characters/bespoke/roxy_smug.png";
import roxySurprised from "../../assets/characters/bespoke/roxy_surprised.png";
import roxyTalk from "../../assets/characters/bespoke/roxy_talk.png";
import roxyTired from "../../assets/characters/bespoke/roxy_tired.png";

import samFocused from "../../assets/characters/bespoke/sam_focused.png";
import samHappy from "../../assets/characters/bespoke/sam_happy.png";
import samNeutral from "../../assets/characters/bespoke/sam_neutral.png";
import samSmile from "../../assets/characters/bespoke/sam_smile.png";
import samSurprised from "../../assets/characters/bespoke/sam_surprised.png";
import samTired from "../../assets/characters/bespoke/sam_tired.png";

import tariqNeutral from "../../assets/characters/bespoke/tariq_neutral.png";
import amaraNeutral from "../../assets/characters/bespoke/amara_neutral.png";
import kenjiNeutral from "../../assets/characters/bespoke/kenji_neutral.png";
import priyaNeutral from "../../assets/characters/bespoke/priya_neutral.png";
import protagonistFemNeutral from "../../assets/characters/bespoke/protagonist_fem_neutral.png";

import maraCinemaPlate from "../../assets/images/mara_cinema_portrait_rgba.png";
import noraCinemaNeutral from "../../assets/images/nora_cinema_neutral_rgba.png";
import noraCinemaShy from "../../assets/images/nora_cinema_shy_rgba.png";
import noraCinemaSmile from "../../assets/images/nora_cinema_smile_rgba.png";
import samCinemaPlate from "../../assets/images/sam_cinema_portrait_rgba.png";
import { PBR_ALBEDO_URLS } from "./pbrPortraitManifest";

export interface BespokeAssetOption {
  readonly key: string;
  readonly label: string;
  readonly group: string;
  readonly url: string;
}

export const LEGACY_BESPOKE_ASSET_URLS: Readonly<Record<string, string>> = {
  // Nora (8 expressions)
  nora_neutral: noraNeutral,
  nora_smile: noraSmile,
  nora_happy: noraHappy,
  nora_talk: noraTalk,
  nora_shy: noraShy,
  nora_thoughtful: noraThoughtful,
  nora_tired: noraTired,
  nora_surprised: noraSurprised,
  // Mara (7 expressions)
  mara_neutral: maraNeutral,
  mara_smile: maraSmile,
  mara_focused: maraFocused,
  mara_serious: maraSerious,
  mara_annoyed: maraAnnoyed,
  mara_shy: maraShy,
  mara_surprised: maraSurprised,
  // Sam (6 expressions)
  sam_neutral: samNeutral,
  sam_smile: samSmile,
  sam_happy: samHappy,
  sam_focused: samFocused,
  sam_tired: samTired,
  sam_surprised: samSurprised,
  // Luca (8 expressions)
  luca_neutral: lucaNeutral,
  luca_smile: lucaSmile,
  luca_happy: lucaHappy,
  luca_talk: lucaTalk,
  luca_thoughtful: lucaThoughtful,
  luca_focused: lucaFocused,
  luca_annoyed: lucaAnnoyed,
  luca_surprised: lucaSurprised,
  // Roxy (8 expressions)
  roxy_neutral: roxyNeutral,
  roxy_smug: roxySmug,
  roxy_happy: roxyHappy,
  roxy_talk: roxyTalk,
  roxy_smile: roxySmile,
  roxy_shy: roxyShy,
  roxy_tired: roxyTired,
  roxy_surprised: roxySurprised,
  // New diverse starter cast (clean decontaminated RGBA bases, ready for Gemini Web expansion)
  tariq_neutral: tariqNeutral,
  amara_neutral: amaraNeutral,
  kenji_neutral: kenjiNeutral,
  priya_neutral: priyaNeutral,
  // Senior Protagonist — Male (8 expressions) & Female Base
  protagonist_neutral: protagonistNeutral,
  protagonist_smile: protagonistSmile,
  protagonist_thoughtful: protagonistThoughtful,
  protagonist_talk: protagonistTalk,
  protagonist_focused: protagonistFocused,
  protagonist_tired: protagonistTired,
  protagonist_sleepy: protagonistSleepy,
  protagonist_surprised: protagonistSurprised,
  protagonist_fem_neutral: protagonistFemNeutral,
  // High-res cinema plates (optional alternate plates)
  plate_nora_neutral: noraCinemaNeutral,
  plate_nora_smile: noraCinemaSmile,
  plate_nora_shy: noraCinemaShy,
  plate_mara_default: maraCinemaPlate,
  plate_sam_default: samCinemaPlate,
};

export const BESPOKE_ASSET_URLS: Readonly<Record<string, string>> = {
  ...LEGACY_BESPOKE_ASSET_URLS,
  // Pre-baked 800x1200 WebP PBR albedo portraits for all 11 cast members (146 portraits)
  ...PBR_ALBEDO_URLS,
};

export const BESPOKE_ASSET_OPTIONS: readonly BespokeAssetOption[] = Object.entries(
  BESPOKE_ASSET_URLS,
).map(([key, url]) => {
  const parts = key.split("_");
  const group = parts[0] === "plate" ? (parts[1] ?? "plate") : (parts[0] ?? "cast");
  const label = key
    .replace(/^plate_/, "Cinema ")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());
  return { key, label, group, url };
});

const CHARACTER_PREFIX_BY_ID: Readonly<Record<string, string>> = {
  npc_lena: "nora",
  npc_classmate_a: "mara",
  npc_clerk_a: "sam",
  npc_luca: "luca",
  npc_roxy: "roxy",
  npc_tariq: "tariq",
  npc_amara: "amara",
  npc_kenji: "kenji",
  npc_priya: "priya",
  char_protagonist: "protagonist",
};

export function resolveLegacyBespokeAssetUrl(keyOrDataUrl: string | null): string | null {
  if (!keyOrDataUrl) return null;
  return LEGACY_BESPOKE_ASSET_URLS[keyOrDataUrl] ?? null;
}

export function resolveBespokeAssetUrl(keyOrDataUrl: string | null): string | null {
  if (!keyOrDataUrl) return null;
  if (keyOrDataUrl.startsWith("data:") || keyOrDataUrl.startsWith("blob:") || keyOrDataUrl.startsWith("http") || keyOrDataUrl.startsWith("/")) {
    return keyOrDataUrl;
  }
  return BESPOKE_ASSET_URLS[keyOrDataUrl] ?? null;
}

export function listBespokeAssetsForCharacter(
  characterId: string,
): readonly BespokeAssetOption[] {
  const prefix = CHARACTER_PREFIX_BY_ID[characterId];
  if (!prefix) {
    return BESPOKE_ASSET_OPTIONS;
  }
  const primary = BESPOKE_ASSET_OPTIONS.filter((opt) => opt.group === prefix);
  const others = BESPOKE_ASSET_OPTIONS.filter((opt) => opt.group !== prefix);
  return [...primary, ...others];
}
