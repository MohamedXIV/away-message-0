import RAPIER from "@dimforge/rapier2d-compat";

/**
 * Presentation-only 2D secondary motion & Rapier2D physics runtime.
 * Never imported by canonical simulation modules (strictly honoring D-005).
 */

export interface SpringBoneNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly restOffsetX: number;
  readonly restOffsetY: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly gravityScale: number;
  readonly maxDisplacement: number;
}

export interface SpringBoneChainState {
  readonly chainId: string;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly nodes: SpringBoneNode[];
}

export interface SpringBoneConfig {
  readonly chainId: string;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly segmentCount: number;
  readonly segmentLengthX: number;
  readonly segmentLengthY: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly gravityScale?: number;
  readonly maxDisplacement?: number;
}

export function createSpringBoneChain(
  config: SpringBoneConfig,
): SpringBoneChainState {
  const nodes: SpringBoneNode[] = [];
  for (let i = 0; i < config.segmentCount; i += 1) {
    const restX = config.segmentLengthX * (i + 1);
    const restY = config.segmentLengthY * (i + 1);
    nodes.push({
      x: config.anchorX + restX,
      y: config.anchorY + restY,
      vx: 0,
      vy: 0,
      restOffsetX: restX,
      restOffsetY: restY,
      stiffness: config.stiffness * (1 - i * 0.12),
      damping: config.damping,
      gravityScale: config.gravityScale ?? 1,
      maxDisplacement: config.maxDisplacement ?? 18,
    });
  }

  return {
    chainId: config.chainId,
    anchorX: config.anchorX,
    anchorY: config.anchorY,
    nodes,
  };
}

export function stepSpringBoneChain(
  chain: SpringBoneChainState,
  params: {
    readonly dtSec: number;
    readonly anchorX: number;
    readonly anchorY: number;
    readonly windX: number;
    readonly windY?: number;
    readonly impulseX?: number;
    readonly impulseY?: number;
  },
): { readonly tipOffsetX: number; readonly tipOffsetY: number; readonly angleRad: number } {
  const dt = Math.min(0.033, Math.max(0.001, params.dtSec));
  const windY = params.windY ?? 0;
  const impulseX = params.impulseX ?? 0;
  const impulseY = params.impulseY ?? 0;

  let prevY = params.anchorY;

  for (let i = 0; i < chain.nodes.length; i += 1) {
    const node = chain.nodes[i];
    if (!node) continue;

    const targetX = params.anchorX + node.restOffsetX;
    const targetY = params.anchorY + node.restOffsetY;

    const forceX =
      (targetX - node.x) * node.stiffness +
      params.windX * (1 + i * 0.45) +
      impulseX * (1 + i * 0.35);
    const forceY =
      (targetY - node.y) * node.stiffness +
      windY * node.gravityScale +
      impulseY * (1 + i * 0.25);

    node.vx = (node.vx + forceX * dt) * Math.exp(-node.damping * dt);
    node.vy = (node.vy + forceY * dt) * Math.exp(-node.damping * dt);

    node.x += node.vx * dt;
    node.y += node.vy * dt;

    // Clamp displacement around rest target for clean painterly silhouette integrity
    const dx = node.x - targetX;
    const dy = node.y - targetY;
    const dist = Math.hypot(dx, dy);
    if (dist > node.maxDisplacement && dist > 0.0001) {
      const scale = node.maxDisplacement / dist;
      node.x = targetX + dx * scale;
      node.y = targetY + dy * scale;
    }

    prevY = node.y;
  }

  const tip = chain.nodes[chain.nodes.length - 1];
  if (!tip) {
    return { tipOffsetX: 0, tipOffsetY: 0, angleRad: 0 };
  }
  const restTipX = params.anchorX + tip.restOffsetX;
  const restTipY = params.anchorY + tip.restOffsetY;
  const tipOffsetX = tip.x - restTipX;
  const tipOffsetY = tip.y - restTipY;
  const angleRad = Math.atan2(
    tipOffsetX,
    Math.max(18, Math.abs(prevY - params.anchorY) + 28),
  );
  return { tipOffsetX, tipOffsetY, angleRad };
}

export interface RapierHangingPropDef {
  readonly propId: string;
  readonly kind: "ivy_vine" | "curtain_hem" | "bag_charm" | "cafe_pendant";
  readonly anchorXNorm: number;
  readonly anchorYNorm: number;
  readonly lengthMeters: number;
  readonly segments: number;
  readonly damping: number;
  readonly colorHex: string;
}

export interface RapierPropPose {
  readonly propId: string;
  readonly kind: RapierHangingPropDef["kind"];
  readonly anchorXNorm: number;
  readonly anchorYNorm: number;
  readonly colorHex: string;
  readonly points: readonly { readonly xNorm: number; readonly yNorm: number; readonly angle: number }[];
}

interface ActiveRapierProp {
  readonly def: RapierHangingPropDef;
  readonly bodies: RAPIER.RigidBody[];
}

let rapierInitPromise: Promise<boolean> | null = null;
let rapierReady = false;

export function ensureRapierInitialized(): Promise<boolean> {
  if (rapierReady) {
    return Promise.resolve(true);
  }
  if (!rapierInitPromise) {
    rapierInitPromise = RAPIER.init()
      .then(() => {
        rapierReady = true;
        return true;
      })
      .catch(() => false);
  }
  return rapierInitPromise;
}

/**
 * Real Rapier2D physics world driving soft hanging props inside Phaser 4.3 scenes
 * (trailing ivy vines, motel curtains, bus-stop backpack charm, café hanging plants).
 * Falls back gracefully to deterministic sinusoidal spring sway until WASM initializes.
 */
export class SceneRapierPhysics {
  private world: RAPIER.World | null = null;
  private activeProps: ActiveRapierProp[] = [];
  private fallbackDefs: readonly RapierHangingPropDef[] = [];
  private disposed = false;
  private elapsedSec = 0;
  private lastPointerNx = 0;

  public async configureProps(
    defs: readonly RapierHangingPropDef[],
  ): Promise<void> {
    this.fallbackDefs = defs;
    this.clearWorld();

    if (defs.length === 0 || this.disposed) {
      return;
    }

    const ok = await ensureRapierInitialized();
    if (!ok || this.disposed) {
      return;
    }

    const world = new RAPIER.World(new RAPIER.Vector2(0, 9.81));
    this.world = world;

    for (const def of defs) {
      const bodies: RAPIER.RigidBody[] = [];
      const segLen = def.lengthMeters / Math.max(1, def.segments);

      // Fixed anchor body in normalized meter space (10m = full stage width)
      const ax = def.anchorXNorm * 10;
      const ay = def.anchorYNorm * 5.625;
      const anchor = world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed().setTranslation(ax, ay),
      );
      let parentBody = anchor;

      for (let i = 0; i < def.segments; i += 1) {
        const segBody = world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(ax, ay + segLen * (i + 0.5))
            .setLinearDamping(def.damping)
            .setAngularDamping(def.damping * 1.15),
        );
        world.createCollider(
          RAPIER.ColliderDesc.ball(Math.max(0.05, segLen * 0.28)).setDensity(
            1.2,
          ),
          segBody,
        );

        const joint = RAPIER.JointData.revolute(
          new RAPIER.Vector2(0, i === 0 ? 0 : segLen * 0.5),
          new RAPIER.Vector2(0, -segLen * 0.5),
        );
        world.createImpulseJoint(joint, parentBody, segBody, true);
        bodies.push(segBody);
        parentBody = segBody;
      }

      this.activeProps.push({ def, bodies });
    }
  }

  public step(params: {
    readonly dtSec: number;
    readonly pointerNx: number;
    readonly windStrength: number;
    readonly reducedMotion: boolean;
  }): readonly RapierPropPose[] {
    this.elapsedSec += params.dtSec;
    const pointerVelX = (params.pointerNx - this.lastPointerNx) / Math.max(0.01, params.dtSec);
    this.lastPointerNx = params.pointerNx;

    if (params.reducedMotion || !this.world || this.activeProps.length === 0) {
      return this.buildFallbackPoses(params.windStrength, params.reducedMotion);
    }

    // Apply gentle ambient breeze & interactive pointer brush impulse to dynamic segments
    for (let p = 0; p < this.activeProps.length; p += 1) {
      const entry = this.activeProps[p];
      if (!entry) continue;
      const breeze =
        Math.sin(this.elapsedSec * 1.45 + p * 1.7) * params.windStrength * 0.14 +
        Math.sin(this.elapsedSec * 3.1 + p) * params.windStrength * 0.05;
      const pointerDist = Math.abs(
        (params.pointerNx * 0.5 + 0.5) - entry.def.anchorXNorm,
      );
      const brush =
        pointerDist < 0.22
          ? Math.max(-0.5, Math.min(0.5, pointerVelX * 0.08))
          : 0;

      for (let i = 0; i < entry.bodies.length; i += 1) {
        const body = entry.bodies[i];
        if (!body) continue;
        body.applyImpulse(
          new RAPIER.Vector2((breeze + brush) * (i + 1) * 0.018, 0),
          true,
        );
      }
    }

    this.world.step();

    return this.activeProps.map(({ def, bodies }) => ({
      propId: def.propId,
      kind: def.kind,
      anchorXNorm: def.anchorXNorm,
      anchorYNorm: def.anchorYNorm,
      colorHex: def.colorHex,
      points: bodies.map((body) => {
        const t = body.translation();
        return {
          xNorm: t.x / 10,
          yNorm: t.y / 5.625,
          angle: body.rotation(),
        };
      }),
    }));
  }

  private buildFallbackPoses(
    windStrength: number,
    reducedMotion: boolean,
  ): readonly RapierPropPose[] {
    return this.fallbackDefs.map((def, p) => {
      const points: { xNorm: number; yNorm: number; angle: number }[] = [];
      const segNormY = (def.lengthMeters / 5.625) / Math.max(1, def.segments);
      for (let i = 0; i < def.segments; i += 1) {
        const sway = reducedMotion
          ? 0
          : Math.sin(this.elapsedSec * 1.5 + p * 1.3 + i * 0.55) *
            0.0045 *
            windStrength *
            (i + 1);
        points.push({
          xNorm: def.anchorXNorm + sway,
          yNorm: def.anchorYNorm + segNormY * (i + 1),
          angle: sway * 18,
        });
      }
      return {
        propId: def.propId,
        kind: def.kind,
        anchorXNorm: def.anchorXNorm,
        anchorYNorm: def.anchorYNorm,
        colorHex: def.colorHex,
        points,
      };
    });
  }

  private clearWorld(): void {
    this.activeProps = [];
    if (this.world) {
      this.world.free();
      this.world = null;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.clearWorld();
  }
}
