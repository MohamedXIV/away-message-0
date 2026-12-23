export type ItemCategory =
  | "key"
  | "document"
  | "school_supply"
  | "consumable"
  | "electronics"
  | "personal";

export type TerminalDisposition =
  | "consumed"
  | "discarded"
  | "lost"
  | "delivered";

export interface ItemDefinition {
  readonly definitionId: string;
  readonly displayName: string;
  readonly category: ItemCategory;
  readonly consumable: boolean;
  readonly description: string;
}

export type ContainerOwnerKind = "player_carried" | "place";

export interface ContainerDefinition {
  readonly containerId: string;
  readonly displayName: string;
  readonly ownerKind: ContainerOwnerKind;
  readonly placeId?: string;
  readonly maxItems: number;
}

export type ItemLocation =
  | { readonly kind: "carried"; readonly actorId: string }
  | { readonly kind: "container"; readonly containerId: string }
  | {
      readonly kind: "place";
      readonly placeId: string;
      readonly viewId?: string;
    }
  | {
      readonly kind: "disposed";
      readonly disposition: TerminalDisposition;
      readonly disposedAtGameMinute: number;
    };

export interface ItemInstance {
  readonly instanceId: string;
  readonly definitionId: string;
  readonly location: ItemLocation;
}

export interface ItemCatalog {
  readonly definitions: readonly ItemDefinition[];
  readonly containers: readonly ContainerDefinition[];
  readonly initialInstances: readonly ItemInstance[];
}
