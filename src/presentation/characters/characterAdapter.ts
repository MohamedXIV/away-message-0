import type {
  AppearanceSlot,
  CharacterAppearance,
  CharacterExpression,
  CharacterProfile,
} from "../../characters/contracts";

export type CharacterPresentationBackend = "placeholder_2d" | "inochi2d";

export interface CharacterRenderHandle {
  readonly characterId: string;
  readonly backend: CharacterPresentationBackend;
  readonly expression: CharacterExpression;
  readonly appearance: CharacterAppearance;
  readonly disposed: boolean;
}

export interface CharacterPresentationAdapter {
  readonly backendKind: CharacterPresentationBackend;
  mountCharacter(profile: CharacterProfile): CharacterRenderHandle;
  setExpression(characterId: string, expression: CharacterExpression): void;
  updateAppearance(
    characterId: string,
    appearance: CharacterAppearance,
  ): void;
  getHandle(characterId: string): CharacterRenderHandle | null;
  unmountCharacter(characterId: string): void;
  dispose(): void;
}

export interface Inochi2DRuntimeBridge {
  loadPuppet(characterId: string, appearance: CharacterAppearance): void;
  applyExpression(characterId: string, expression: CharacterExpression): void;
  updatePartBindings(
    characterId: string,
    appearance: CharacterAppearance,
  ): void;
  unloadPuppet(characterId: string): void;
}

export class PlaceholderCharacterPresentationAdapter
  implements CharacterPresentationAdapter
{
  public readonly backendKind: CharacterPresentationBackend = "placeholder_2d";
  private readonly handles = new Map<string, CharacterRenderHandle>();

  public mountCharacter(profile: CharacterProfile): CharacterRenderHandle {
    const handle: CharacterRenderHandle = {
      characterId: profile.characterId,
      backend: "placeholder_2d",
      expression: profile.expression,
      appearance: { ...profile.appearance },
      disposed: false,
    };
    this.handles.set(profile.characterId, handle);
    return handle;
  }

  public setExpression(
    characterId: string,
    expression: CharacterExpression,
  ): void {
    const existing = this.handles.get(characterId);
    if (!existing) {
      return;
    }
    this.handles.set(characterId, {
      ...existing,
      expression,
    });
  }

  public updateAppearance(
    characterId: string,
    appearance: CharacterAppearance,
  ): void {
    const existing = this.handles.get(characterId);
    if (!existing) {
      return;
    }
    this.handles.set(characterId, {
      ...existing,
      appearance: { ...appearance },
    });
  }

  public getHandle(characterId: string): CharacterRenderHandle | null {
    return this.handles.get(characterId) ?? null;
  }

  public unmountCharacter(characterId: string): void {
    this.handles.delete(characterId);
  }

  public dispose(): void {
    this.handles.clear();
  }
}

export class Inochi2DCharacterPresentationAdapter
  implements CharacterPresentationAdapter
{
  public readonly backendKind: CharacterPresentationBackend;
  private readonly bridge: Inochi2DRuntimeBridge | null;
  private readonly fallback = new PlaceholderCharacterPresentationAdapter();
  private readonly activeHandles = new Map<string, CharacterRenderHandle>();

  public constructor(bridge: Inochi2DRuntimeBridge | null = null) {
    this.bridge = bridge;
    this.backendKind = bridge ? "inochi2d" : "placeholder_2d";
  }

  public mountCharacter(profile: CharacterProfile): CharacterRenderHandle {
    if (!this.bridge) {
      return this.fallback.mountCharacter(profile);
    }

    this.bridge.loadPuppet(profile.characterId, profile.appearance);
    this.bridge.applyExpression(profile.characterId, profile.expression);

    const handle: CharacterRenderHandle = {
      characterId: profile.characterId,
      backend: "inochi2d",
      expression: profile.expression,
      appearance: { ...profile.appearance },
      disposed: false,
    };
    this.activeHandles.set(profile.characterId, handle);
    return handle;
  }

  public setExpression(
    characterId: string,
    expression: CharacterExpression,
  ): void {
    if (!this.bridge) {
      this.fallback.setExpression(characterId, expression);
      return;
    }

    const existing = this.activeHandles.get(characterId);
    if (!existing) {
      return;
    }
    this.bridge.applyExpression(characterId, expression);
    this.activeHandles.set(characterId, { ...existing, expression });
  }

  public updateAppearance(
    characterId: string,
    appearance: CharacterAppearance,
  ): void {
    if (!this.bridge) {
      this.fallback.updateAppearance(characterId, appearance);
      return;
    }

    const existing = this.activeHandles.get(characterId);
    if (!existing) {
      return;
    }
    this.bridge.updatePartBindings(characterId, appearance);
    this.activeHandles.set(characterId, {
      ...existing,
      appearance: { ...appearance },
    });
  }

  public getHandle(characterId: string): CharacterRenderHandle | null {
    if (!this.bridge) {
      return this.fallback.getHandle(characterId);
    }
    return this.activeHandles.get(characterId) ?? null;
  }

  public unmountCharacter(characterId: string): void {
    if (!this.bridge) {
      this.fallback.unmountCharacter(characterId);
      return;
    }
    if (this.activeHandles.has(characterId)) {
      this.bridge.unloadPuppet(characterId);
      this.activeHandles.delete(characterId);
    }
  }

  public dispose(): void {
    if (this.bridge) {
      for (const characterId of this.activeHandles.keys()) {
        this.bridge.unloadPuppet(characterId);
      }
      this.activeHandles.clear();
    }
    this.fallback.dispose();
  }
}

export function formatAppearanceSlotLabel(slot: AppearanceSlot): string {
  switch (slot) {
    case "hairstyle":
      return "Hairstyle";
    case "outfit":
      return "Outfit";
    case "accessory":
      return "Accessory";
    case "portrait_frame":
      return "Portrait Frame";
  }
}
