import type { ItemCatalog, ItemInstance } from "./contracts";

export const PLAYER_ACTOR_ID = "actor_player" as const;
export const PLAYER_BACKPACK_CONTAINER_ID = "container_backpack" as const;

export const INITIAL_ITEM_CATALOG: ItemCatalog = {
  definitions: [
    {
      definitionId: "item_def_house_keys",
      displayName: "Motel Room 206 Key",
      category: "key",
      consumable: false,
      description: "Brass motel key on a worn cedarwood Room 206 fob.",
    },
    {
      definitionId: "item_def_student_id",
      displayName: "Student ID Card",
      category: "document",
      consumable: false,
      description: "Laminated 2005 Alderbrook High senior-year ID card.",
    },
    {
      definitionId: "item_def_spiral_notebook",
      displayName: "Spiral Notebook",
      category: "school_supply",
      consumable: false,
      description: "College-ruled notebook filled with senior class notes.",
    },
    {
      definitionId: "item_def_granola_bar",
      displayName: "Granola Bar",
      category: "consumable",
      consumable: true,
      description: "Oats-and-honey snack bar wrapped in foil.",
    },
    {
      definitionId: "item_def_cd_player",
      displayName: "Portable CD Player",
      category: "electronics",
      consumable: false,
      description: "Silver anti-skip CD player with foam headphones.",
    },
    {
      definitionId: "item_def_pour_over_coffee",
      displayName: "House Pour-Over Coffee",
      category: "consumable",
      consumable: true,
      description: "Warm house roast poured fresh at Lantern & Steam Café.",
    },
    {
      definitionId: "item_def_cafe_cookie",
      displayName: "Cardamom Butter Biscuit",
      category: "consumable",
      consumable: true,
      description: "Crisp spiced café biscuit baked fresh at Lantern & Steam.",
    },
    {
      definitionId: "item_def_herbal_tea",
      displayName: "Spiced Cedar & Bergamot Tea",
      category: "consumable",
      consumable: true,
      description: "Steaming ceramic mug for chilly Alderbrook evenings.",
    },
  ],
  containers: [
    {
      containerId: PLAYER_BACKPACK_CONTAINER_ID,
      displayName: "Backpack",
      ownerKind: "player_carried",
      maxItems: 8,
    },
    {
      containerId: "container_bedroom_desk",
      displayName: "Motel Desk Drawer",
      ownerKind: "place",
      placeId: "place_home",
      maxItems: 6,
    },
    {
      containerId: "container_school_locker",
      displayName: "School Locker",
      ownerKind: "place",
      placeId: "place_school",
      maxItems: 6,
    },
  ],
  initialInstances: [
    {
      instanceId: "inst_house_keys_1",
      definitionId: "item_def_house_keys",
      location: {
        kind: "container",
        containerId: PLAYER_BACKPACK_CONTAINER_ID,
      },
    },
    {
      instanceId: "inst_student_id_1",
      definitionId: "item_def_student_id",
      location: {
        kind: "container",
        containerId: PLAYER_BACKPACK_CONTAINER_ID,
      },
    },
    {
      instanceId: "inst_notebook_1",
      definitionId: "item_def_spiral_notebook",
      location: {
        kind: "container",
        containerId: "container_bedroom_desk",
      },
    },
    {
      instanceId: "inst_granola_bar_1",
      definitionId: "item_def_granola_bar",
      location: {
        kind: "place",
        placeId: "place_home",
        viewId: "view_home_bedroom",
      },
    },
    {
      instanceId: "inst_cd_player_1",
      definitionId: "item_def_cd_player",
      location: {
        kind: "container",
        containerId: "container_school_locker",
      },
    },
  ],
};

export function createInitialItemInstances(
  catalog: ItemCatalog = INITIAL_ITEM_CATALOG,
): readonly ItemInstance[] {
  return catalog.initialInstances.map((instance) => ({
    instanceId: instance.instanceId,
    definitionId: instance.definitionId,
    location: { ...instance.location },
  }));
}
