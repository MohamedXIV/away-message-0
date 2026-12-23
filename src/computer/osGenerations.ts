export type OsVersionId = "orion48" | "orion50" | "orion60" | "orion70";

export type OsWindowChromeId =
  | "beveled"
  | "flat_classic"
  | "soft_classic"
  | "gloss";

export type OsDesktopWallpaperId =
  | "harbor_classic"
  | "aperture_sand"
  | "canal_bliss"
  | "lumen_gloss";

export type OsIconStyleId = "classic" | "soft" | "gloss";

export type OsWindowTransitionId =
  | "snap"
  | "classic_scale"
  | "soft_scale"
  | "gloss_zoom"
  | "fade_collapse";

export type OsSoundSchemeId = "orion48" | "orion50" | "orion60" | "orion70";

export interface OsPresentationProfile {
  readonly osId: OsVersionId;
  readonly displayName: string;
  readonly osMajor: number;
  readonly releaseYear: number;
  readonly minRamMb: number;
  readonly minDiskBytes: number;
  readonly osReservedRamMb: number;
  readonly uiFontStack: string;
  readonly baseFontSizePx: number;
  readonly wallpaperId: OsDesktopWallpaperId;
  readonly iconStyle: OsIconStyleId;
  readonly chromeId: OsWindowChromeId;
  readonly borderRadiusPx: number;
  readonly taskbarId: "classic" | "aperture" | "canal" | "gloss";
  readonly soundSchemeId: OsSoundSchemeId;
  readonly openTransition: OsWindowTransitionId;
  readonly closeTransition: OsWindowTransitionId;
  readonly glossyChrome: boolean;
  readonly animatedWindowTransitions: boolean;
}

export const OS_GENERATION_ORDER: readonly OsVersionId[] = [
  "orion48",
  "orion50",
  "orion60",
  "orion70",
] as const;

export const OS_PROFILES: Readonly<Record<OsVersionId, OsPresentationProfile>> =
  {
    orion48: {
      osId: "orion48",
      displayName: "Orion OS 4.8",
      osMajor: 4,
      releaseYear: 1999,
      minRamMb: 64,
      minDiskBytes: 600_000_000,
      osReservedRamMb: 32,
      uiFontStack: '"MS Sans Serif", Tahoma, Arial, sans-serif',
      baseFontSizePx: 12,
      wallpaperId: "harbor_classic",
      iconStyle: "classic",
      chromeId: "beveled",
      borderRadiusPx: 0,
      taskbarId: "classic",
      soundSchemeId: "orion48",
      openTransition: "snap",
      closeTransition: "fade_collapse",
      glossyChrome: false,
      animatedWindowTransitions: false,
    },
    orion50: {
      osId: "orion50",
      displayName: "Orion OS 5.0",
      osMajor: 5,
      releaseYear: 2003,
      minRamMb: 128,
      minDiskBytes: 1_500_000_000,
      osReservedRamMb: 64,
      uiFontStack: "Tahoma, Arial, sans-serif",
      baseFontSizePx: 12,
      wallpaperId: "aperture_sand",
      iconStyle: "soft",
      chromeId: "flat_classic",
      borderRadiusPx: 3,
      taskbarId: "aperture",
      soundSchemeId: "orion50",
      openTransition: "classic_scale",
      closeTransition: "fade_collapse",
      glossyChrome: false,
      animatedWindowTransitions: false,
    },
    orion60: {
      osId: "orion60",
      displayName: "Orion OS 6.0",
      osMajor: 6,
      releaseYear: 2006,
      minRamMb: 512,
      minDiskBytes: 4_000_000_000,
      osReservedRamMb: 128,
      uiFontStack: '"Segoe UI", Tahoma, sans-serif',
      baseFontSizePx: 13,
      wallpaperId: "canal_bliss",
      iconStyle: "soft",
      chromeId: "soft_classic",
      borderRadiusPx: 6,
      taskbarId: "canal",
      soundSchemeId: "orion60",
      openTransition: "soft_scale",
      closeTransition: "fade_collapse",
      glossyChrome: false,
      animatedWindowTransitions: true,
    },
    orion70: {
      osId: "orion70",
      displayName: "Orion OS 7.0",
      osMajor: 7,
      releaseYear: 2009,
      minRamMb: 1024,
      minDiskBytes: 8_000_000_000,
      osReservedRamMb: 256,
      uiFontStack: '"Segoe UI", system-ui, sans-serif',
      baseFontSizePx: 13,
      wallpaperId: "lumen_gloss",
      iconStyle: "gloss",
      chromeId: "gloss",
      borderRadiusPx: 8,
      taskbarId: "gloss",
      soundSchemeId: "orion70",
      openTransition: "gloss_zoom",
      closeTransition: "fade_collapse",
      glossyChrome: true,
      animatedWindowTransitions: true,
    },
  };

export function getOsProfile(osId: OsVersionId): OsPresentationProfile {
  return OS_PROFILES[osId];
}

export function listAvailableOsReleasesForYear(
  worldYear: number,
): readonly OsPresentationProfile[] {
  return OS_GENERATION_ORDER.map((id) => OS_PROFILES[id]).filter(
    (profile) => profile.releaseYear <= worldYear,
  );
}
