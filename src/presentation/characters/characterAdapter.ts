import type {
  AppearanceSlot,
  CharacterAppearance,
  CharacterExpression,
  CharacterPose,
  CharacterProfile,
} from "../../characters/contracts";

export type CharacterPresentationBackend =
  | "placeholder_2d"
  | "layered_2_5d_puppet"
  | "modular_paper_doll"
  | "inochi2d";

export interface CharacterPuppetMotionState {
  readonly gazeX: number;
  readonly gazeY: number;
  readonly talking: boolean;
  readonly springBonesEnabled: boolean;
  readonly rapier2dEnabled?: boolean;
}

export interface CharacterRenderHandle {
  readonly characterId: string;
  readonly backend: CharacterPresentationBackend;
  readonly expression: CharacterExpression;
  readonly pose?: CharacterPose;
  readonly appearance: CharacterAppearance;
  readonly motion?: CharacterPuppetMotionState;
  readonly disposed: boolean;
}

export interface CharacterPresentationAdapter {
  readonly backendKind: CharacterPresentationBackend;
  mountCharacter(profile: CharacterProfile): CharacterRenderHandle;
  setExpression(characterId: string, expression: CharacterExpression): void;
  setPose?(characterId: string, pose: CharacterPose): void;
  updateAppearance(
    characterId: string,
    appearance: CharacterAppearance,
  ): void;
  setMotionState?(
    characterId: string,
    motion: Partial<CharacterPuppetMotionState>,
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

const DEFAULT_MOTION_STATE: CharacterPuppetMotionState = {
  gazeX: 0,
  gazeY: 0,
  talking: false,
  springBonesEnabled: true,
};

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
      motion: { ...DEFAULT_MOTION_STATE },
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

  public setMotionState(
    characterId: string,
    motion: Partial<CharacterPuppetMotionState>,
  ): void {
    const existing = this.handles.get(characterId);
    if (!existing) {
      return;
    }
    this.handles.set(characterId, {
      ...existing,
      motion: {
        ...(existing.motion ?? DEFAULT_MOTION_STATE),
        ...motion,
      },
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

export class LayeredPuppetPresentationAdapter
  implements CharacterPresentationAdapter
{
  public readonly backendKind: CharacterPresentationBackend =
    "layered_2_5d_puppet";
  private readonly handles = new Map<string, CharacterRenderHandle>();

  public mountCharacter(profile: CharacterProfile): CharacterRenderHandle {
    const handle: CharacterRenderHandle = {
      characterId: profile.characterId,
      backend: "layered_2_5d_puppet",
      expression: profile.expression,
      appearance: { ...profile.appearance },
      motion: { ...DEFAULT_MOTION_STATE },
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
    this.handles.set(characterId, { ...existing, expression });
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

  public setMotionState(
    characterId: string,
    motion: Partial<CharacterPuppetMotionState>,
  ): void {
    const existing = this.handles.get(characterId);
    if (!existing) {
      return;
    }
    this.handles.set(characterId, {
      ...existing,
      motion: {
        ...(existing.motion ?? DEFAULT_MOTION_STATE),
        ...motion,
      },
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
      motion: { ...DEFAULT_MOTION_STATE },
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
