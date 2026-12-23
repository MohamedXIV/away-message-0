export type MutablePropKind =
  | "desk_pc"
  | "desk_lamp"
  | "window_blinds"
  | "parcel_stack"
  | "shop_shelf";

export interface MutablePropState {
  readonly propId: string;
  readonly spaceId: string;
  readonly kind: MutablePropKind;
  readonly label: string;
  readonly stateTag: string;
  readonly numericValue?: number;
}

export interface MutablePropsRegistryState {
  readonly propsById: Readonly<Record<string, MutablePropState>>;
}

export function createInitialMutableProps(): MutablePropsRegistryState {
  const initial: readonly MutablePropState[] = [
    {
      propId: "prop_home_desk_pc",
      spaceId: "space_home_bedroom",
      kind: "desk_pc",
      label: "Bedroom CRT Computer",
      stateTag: "powered_on",
    },
    {
      propId: "prop_home_desk_lamp",
      spaceId: "space_home_bedroom",
      kind: "desk_lamp",
      label: "Desk Lamp",
      stateTag: "off",
    },
    {
      propId: "prop_home_blinds",
      spaceId: "space_home_bedroom",
      kind: "window_blinds",
      label: "Venetian Blinds",
      stateTag: "open",
    },
    {
      propId: "prop_home_parcels",
      spaceId: "space_home_hallway",
      kind: "parcel_stack",
      label: "Delivered Parcels",
      stateTag: "empty",
      numericValue: 0,
    },
    {
      propId: "prop_mart_snack_shelf",
      spaceId: "space_neighborhood_corner_mart",
      kind: "shop_shelf",
      label: "Corner Mart Snack Aisle",
      stateTag: "stocked",
      numericValue: 6,
    },
  ];

  const propsById: Record<string, MutablePropState> = {};
  for (const prop of initial) {
    propsById[prop.propId] = prop;
  }

  return { propsById };
}

export function updateMutablePropState(
  registry: MutablePropsRegistryState,
  propId: string,
  stateTag: string,
  numericValue?: number,
): MutablePropsRegistryState {
  const existing = registry.propsById[propId];
  if (!existing) {
    return registry;
  }

  return {
    propsById: {
      ...registry.propsById,
      [propId]: {
        ...existing,
        stateTag,
        ...(numericValue === undefined ? {} : { numericValue }),
      },
    },
  };
}

export function listPropsInSpace(
  registry: MutablePropsRegistryState,
  spaceId: string,
): readonly MutablePropState[] {
  return Object.values(registry.propsById).filter(
    (prop) => prop.spaceId === spaceId,
  );
}
