export interface TownCoordinates {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * WHERE: Canonical physical location & authored containment.
 * Strictly separate from WHY/WHAT (activity/intent) and HOW (presentation).
 */
export interface ActorSpatialPosition {
  readonly actorId: string;
  readonly placeId: string;
  readonly spaceId: string;
  readonly coordinates: TownCoordinates;
}

/**
 * WHY/WHAT: Semantic anchor occupancy at a venue station or character slot.
 */
export interface SemanticAnchorSlot {
  readonly anchorId: string;
  readonly spaceId: string;
  readonly stationId: string | null;
  readonly capacity: number;
  readonly allowedRoles: readonly string[];
}

export interface AnchorOccupancyState {
  readonly occupantsByAnchorId: Readonly<Record<string, readonly string[]>>;
}

/**
 * HOW: Transient presentation tier derived purely from active camera/view.
 * Never persisted as canonical simulation identity.
 */
export type ActorPresentationTier =
  | "full_puppet"
  | "silhouette"
  | "background"
  | "hidden";

export function createEmptyAnchorOccupancy(): AnchorOccupancyState {
  return { occupantsByAnchorId: {} };
}

export function tryOccupyAnchor(
  state: AnchorOccupancyState,
  slot: SemanticAnchorSlot,
  actorId: string,
  actorRole: string,
): { readonly ok: true; readonly state: AnchorOccupancyState } | {
  readonly ok: false;
  readonly reason: "role_mismatch" | "at_capacity" | "already_occupying";
} {
  if (
    slot.allowedRoles.length > 0 &&
    !slot.allowedRoles.includes(actorRole)
  ) {
    return { ok: false, reason: "role_mismatch" };
  }

  const current = state.occupantsByAnchorId[slot.anchorId] ?? [];
  if (current.includes(actorId)) {
    return { ok: false, reason: "already_occupying" };
  }
  if (current.length >= slot.capacity) {
    return { ok: false, reason: "at_capacity" };
  }

  return {
    ok: true,
    state: {
      occupantsByAnchorId: {
        ...state.occupantsByAnchorId,
        [slot.anchorId]: [...current, actorId],
      },
    },
  };
}

export function releaseActorFromAllAnchors(
  state: AnchorOccupancyState,
  actorId: string,
): AnchorOccupancyState {
  const next: Record<string, readonly string[]> = {};
  for (const [anchorId, occupants] of Object.entries(state.occupantsByAnchorId)) {
    const filtered = occupants.filter((id) => id !== actorId);
    if (filtered.length > 0) {
      next[anchorId] = filtered;
    }
  }
  return { occupantsByAnchorId: next };
}

/**
 * Physical Proximity Law:
 * A player may only interact with an interior shop, terminal, or station
 * when physically present in the matching authored space (and station when focused).
 */
export function canAccessFacilityInSpace(params: {
  readonly playerPlaceId: string | null;
  readonly playerSpaceId: string | null;
  readonly requiredPlaceId: string;
  readonly requiredSpaceId: string;
}): boolean {
  return (
    params.playerPlaceId === params.requiredPlaceId &&
    params.playerSpaceId === params.requiredSpaceId
  );
}

/**
 * Derive transient presentation tier from active view & relative depth.
 */
export function deriveActorPresentationTier(params: {
  readonly actorSpaceId: string;
  readonly activeViewSpaceId: string | null;
  readonly viewDepth: "foreground" | "midground" | "distant";
  readonly inActiveFocus: boolean;
}): ActorPresentationTier {
  if (
    !params.activeViewSpaceId ||
    params.actorSpaceId !== params.activeViewSpaceId
  ) {
    return "hidden";
  }
  if (params.inActiveFocus) {
    return params.viewDepth === "foreground" ? "full_puppet" : "hidden";
  }
  if (params.viewDepth === "foreground") {
    return "full_puppet";
  }
  if (params.viewDepth === "midground") {
    return "background";
  }
  return "silhouette";
}
