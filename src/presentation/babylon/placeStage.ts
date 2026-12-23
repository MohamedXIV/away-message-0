import {
  Color3,
  MeshBuilder,
  StandardMaterial,
  TransformNode,
  type Mesh,
  type Scene,
} from "@babylonjs/core";

import type { AssetResolver, ResolvedTexture } from "./assetResolver";
import type {
  HotspotDescriptor,
  PlacePresentationDescriptor,
  ViewDescriptor,
} from "./contracts";

export interface LoadedStageState {
  readonly placeId: string | null;
  readonly viewId: string | null;
}

interface HotspotMeshMetadata {
  readonly kind: "away_hotspot";
  readonly hotspot: HotspotDescriptor;
}

const STAGE_HEIGHT = 10;
const HOTSPOT_Z_OFFSET = -0.05;

function isHotspotMetadata(value: unknown): value is HotspotMeshMetadata {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<HotspotMeshMetadata>;
  return candidate.kind === "away_hotspot" && candidate.hotspot !== undefined;
}

export class PlaceStage {
  private readonly scene: Scene;
  private readonly assetResolver: AssetResolver;
  private rootNode: TransformNode | null = null;
  private backdropMesh: Mesh | null = null;
  private backdropMaterial: StandardMaterial | null = null;
  private backdropTexture: ResolvedTexture | null = null;
  private hotspotMeshes: Mesh[] = [];
  private hotspotMaterials: StandardMaterial[] = [];
  private activePlace: PlacePresentationDescriptor | null = null;
  private activeView: ViewDescriptor | null = null;
  private aspectRatio = 16 / 9;

  public constructor(scene: Scene, assetResolver: AssetResolver) {
    this.scene = scene;
    this.assetResolver = assetResolver;
  }

  public getState(): LoadedStageState {
    return {
      placeId: this.activePlace?.placeId ?? null,
      viewId: this.activeView?.viewId ?? null,
    };
  }

  public loadPlace(
    place: PlacePresentationDescriptor,
    requestedViewId?: string,
  ): LoadedStageState {
    const targetViewId = requestedViewId ?? place.defaultViewId;
    const view =
      place.views.find((candidate) => candidate.viewId === targetViewId) ??
      place.views[0] ??
      null;

    this.clear();

    if (!view) {
      return this.getState();
    }

    this.activePlace = place;
    this.activeView = view;
    this.mountView(place, view);

    return this.getState();
  }

  public setView(viewId: string): LoadedStageState {
    if (!this.activePlace) {
      return this.getState();
    }

    if (this.activeView?.viewId === viewId) {
      return this.getState();
    }

    return this.loadPlace(this.activePlace, viewId);
  }

  public resize(aspectRatio: number): void {
    if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
      return;
    }

    this.aspectRatio = aspectRatio;

    if (this.activePlace && this.activeView) {
      this.layoutStageMeshes(this.activeView);
    }
  }

  public resolveHotspotFromMetadata(
    metadata: unknown,
  ): HotspotDescriptor | null {
    return isHotspotMetadata(metadata) ? metadata.hotspot : null;
  }

  public clear(): void {
    for (const mesh of this.hotspotMeshes) {
      mesh.dispose();
    }
    this.hotspotMeshes = [];

    for (const material of this.hotspotMaterials) {
      material.dispose();
    }
    this.hotspotMaterials = [];

    this.backdropMesh?.dispose();
    this.backdropMesh = null;

    this.backdropMaterial?.dispose();
    this.backdropMaterial = null;

    this.backdropTexture?.release();
    this.backdropTexture = null;

    this.rootNode?.dispose();
    this.rootNode = null;

    this.activePlace = null;
    this.activeView = null;
  }

  public dispose(): void {
    this.clear();
  }

  private mountView(
    place: PlacePresentationDescriptor,
    view: ViewDescriptor,
  ): void {
    const rootNode = new TransformNode(
      `away-stage-${place.placeId}-${view.viewId}`,
      this.scene,
    );
    this.rootNode = rootNode;

    const resolvedTexture = this.assetResolver.resolveTexture(
      view.backdropAssetId,
      this.scene,
      `${place.displayName} - ${view.label}`,
    );
    this.backdropTexture = resolvedTexture;

    const backdropMaterial = new StandardMaterial(
      `away-backdrop-mat-${view.viewId}`,
      this.scene,
    );
    backdropMaterial.disableLighting = true;
    backdropMaterial.emissiveTexture = resolvedTexture.texture;
    backdropMaterial.backFaceCulling = false;
    this.backdropMaterial = backdropMaterial;

    const backdropMesh = MeshBuilder.CreatePlane(
      `away-backdrop-${view.viewId}`,
      { width: 1, height: 1 },
      this.scene,
    );
    backdropMesh.parent = rootNode;
    backdropMesh.material = backdropMaterial;
    backdropMesh.isPickable = true;
    this.backdropMesh = backdropMesh;

    for (const hotspot of view.hotspots) {
      const material = new StandardMaterial(
        `away-hotspot-mat-${hotspot.hotspotId}`,
        this.scene,
      );
      material.disableLighting = true;
      material.emissiveColor = new Color3(0.78, 0.62, 0.48);
      material.alpha = 0.14;
      material.backFaceCulling = false;
      this.hotspotMaterials.push(material);

      const mesh = MeshBuilder.CreatePlane(
        `away-hotspot-${hotspot.hotspotId}`,
        { width: 1, height: 1 },
        this.scene,
      );
      mesh.parent = rootNode;
      mesh.material = material;
      mesh.isPickable = true;
      mesh.metadata = {
        kind: "away_hotspot",
        hotspot,
      } satisfies HotspotMeshMetadata;
      this.hotspotMeshes.push(mesh);
    }

    this.layoutStageMeshes(view);
  }

  private layoutStageMeshes(view: ViewDescriptor): void {
    const stageWidth = STAGE_HEIGHT * this.aspectRatio;

    if (this.backdropMesh) {
      this.backdropMesh.scaling.set(stageWidth, STAGE_HEIGHT, 1);
      this.backdropMesh.position.set(0, 0, 0);
    }

    for (let index = 0; index < view.hotspots.length; index += 1) {
      const hotspot = view.hotspots[index];
      const mesh = this.hotspotMeshes[index];

      if (!hotspot || !mesh) {
        continue;
      }

      const width = Math.max(0.01, hotspot.bounds.width * stageWidth);
      const height = Math.max(0.01, hotspot.bounds.height * STAGE_HEIGHT);
      const centerX =
        (hotspot.bounds.x + hotspot.bounds.width / 2 - 0.5) * stageWidth;
      const centerY =
        (0.5 - (hotspot.bounds.y + hotspot.bounds.height / 2)) * STAGE_HEIGHT;

      mesh.scaling.set(width, height, 1);
      mesh.position.set(centerX, centerY, HOTSPOT_Z_OFFSET);
    }
  }
}
