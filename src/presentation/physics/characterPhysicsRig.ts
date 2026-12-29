import RAPIER from "@dimforge/rapier2d-compat";

import type {
  CharacterPhysicsBounds,
  CharacterPhysicsChainDef,
  PhysicsChainEngine,
  PhysicsChainRenderStyle,
  PhysicsMeshStripBinding,
  SocketId,
} from "../../characters/contracts";
import type { StudioGlobalPhysicsConfig } from "../../studio/studioStore";
import {
  createSpringBoneChain,
  ensureRapierInitialized,
  stepSpringBoneChain,
  type SpringBoneChainState,
} from "./springAndRapier";

/**
 * Presentation-only hybrid Rapier2D + damped Spring-Bone character physics rig.
 * Strictly isolated from canonical simulation modules (honoring D-005).
 */

export interface PhysicsPoint2D {
  readonly x: number;
  readonly y: number;
}

export interface PhysicsChainPose {
  readonly chainId: string;
  readonly label: string;
  readonly engineRequested: PhysicsChainEngine;
  readonly engineActive: PhysicsChainEngine;
  readonly socketId: SocketId;
  readonly anchor: PhysicsPoint2D;
  readonly points: readonly PhysicsPoint2D[];
  readonly widthPx: number;
  readonly taper: number;
  readonly colorChannel: CharacterPhysicsChainDef["colorChannel"];
  readonly renderStyle: PhysicsChainRenderStyle;
  readonly meshStrip?: PhysicsMeshStripBinding;
}

interface RapierChainInstance {
  readonly def: CharacterPhysicsChainDef;
  readonly anchorBody: RAPIER.RigidBody;
  readonly segmentBodies: RAPIER.RigidBody[];
}

interface SpringChainInstance {
  readonly def: CharacterPhysicsChainDef;
  readonly state: SpringBoneChainState;
}

const PX_PER_METER = 100;

export class CharacterPhysicsRig {
  private world: RAPIER.World | null = null;
  private rapierChains: RapierChainInstance[] = [];
  private springChains: SpringChainInstance[] = [];
  private defs: readonly CharacterPhysicsChainDef[] = [];
  private config: StudioGlobalPhysicsConfig;
  private disposed = false;
  private elapsedSec = 0;
  private pendingImpulseX = 0;
  private pendingImpulseY = 0;
  private lastAnchorPx = new Map<string, PhysicsPoint2D>();
  private configureToken = 0;

  public constructor(config: StudioGlobalPhysicsConfig) {
    this.config = config;
  }

  public updateConfig(config: StudioGlobalPhysicsConfig): void {
    const gravityChanged = Math.abs(config.gravityY - this.config.gravityY) > 0.05;
    const modeChanged = config.enableRapier2d !== this.config.enableRapier2d;
    this.config = config;
    if (this.world && gravityChanged) {
      this.world.gravity = new RAPIER.Vector2(0, config.gravityY);
    }
    if (modeChanged) {
      void this.configureChains(this.defs);
    }
  }

  public triggerImpulse(impulseX: number, impulseY = -12): void {
    this.pendingImpulseX += impulseX;
    this.pendingImpulseY += impulseY;
  }

  public async configureChains(
    defs: readonly CharacterPhysicsChainDef[],
  ): Promise<void> {
    const token = ++this.configureToken;
    this.defs = defs;
    this.clearRapierWorld();
    this.springChains = [];
    this.lastAnchorPx.clear();

    // Always build deterministic spring-bone instances first for zero-stall rendering
    for (const def of defs) {
      this.springChains.push({
        def,
        state: createSpringBoneChain({
          chainId: def.chainId,
          anchorX: 0,
          anchorY: 0,
          segmentCount: Math.max(1, def.segments),
          segmentLengthX: 0,
          segmentLengthY: def.segmentLengthPx,
          stiffness: def.stiffness,
          damping: def.damping,
          gravityScale: def.gravityScale,
          maxDisplacement: Math.max(18, def.segmentLengthPx * def.segments * 0.65),
        }),
      });
    }

    const wantsRapier =
      this.config.enableRapier2d &&
      defs.some((def) => def.engine === "rapier2d");

    if (!wantsRapier || this.disposed) {
      return;
    }

    const ok = await ensureRapierInitialized();
    if (!ok || this.disposed || token !== this.configureToken) {
      return;
    }

    const world = new RAPIER.World(new RAPIER.Vector2(0, this.config.gravityY));
    this.world = world;

    for (const def of defs) {
      if (def.engine !== "rapier2d") continue;
      const segLenMeters = Math.max(0.08, def.segmentLengthPx / PX_PER_METER);
      const anchorBody = world.createRigidBody(
        RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0),
      );
      const segmentBodies: RAPIER.RigidBody[] = [];
      let parentBody = anchorBody;

      for (let i = 0; i < Math.max(1, def.segments); i += 1) {
        const segBody = world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(0, segLenMeters * (i + 0.5))
            .setLinearDamping(Math.max(0.5, def.damping * 0.85))
            .setAngularDamping(Math.max(0.8, def.damping * 1.15))
            .setGravityScale(def.gravityScale),
        );
        world.createCollider(
          RAPIER.ColliderDesc.ball(Math.max(0.03, segLenMeters * 0.25))
            .setDensity(1.0)
            .setCollisionGroups(0x00010000),
          segBody,
        );

        const joint = RAPIER.JointData.revolute(
          new RAPIER.Vector2(0, i === 0 ? 0 : segLenMeters * 0.5),
          new RAPIER.Vector2(0, -segLenMeters * 0.5),
        );
        world.createImpulseJoint(joint, parentBody, segBody, true);
        segmentBodies.push(segBody);
        parentBody = segBody;
      }

      this.rapierChains.push({ def, anchorBody, segmentBodies });
    }
  }

  public step(params: {
    readonly dtSec: number;
    readonly anchors: Readonly<Record<SocketId, PhysicsPoint2D>>;
    readonly pointerPx: PhysicsPoint2D | null;
    readonly pointerVelPx: PhysicsPoint2D;
    readonly reducedMotion: boolean;
    readonly characterBounds?: CharacterPhysicsBounds;
  }): readonly PhysicsChainPose[] {
    const dt = Math.min(0.033, Math.max(0.001, params.dtSec));
    this.elapsedSec += dt;

    const bounds = params.characterBounds;
    const effectiveReducedMotion =
      params.reducedMotion ||
      (bounds !== undefined && (!bounds.enabled || bounds.mode === "static_plate"));
    const windMult = bounds ? bounds.windMultiplier : 0.35;
    const maxAngleRadBound = bounds
      ? (bounds.maxChainAngleDeg * Math.PI) / 180
      : (16 * Math.PI) / 180;
    const maxDispPxBound = bounds ? bounds.maxChainDisplacementPx : 12;

    const clampChainPointsToBounds = (
      anchor: PhysicsPoint2D,
      rawPoints: readonly PhysicsPoint2D[],
      def: CharacterPhysicsChainDef,
    ): readonly PhysicsPoint2D[] => {
      const clamped: PhysicsPoint2D[] = [];
      let prevX = anchor.x;
      let prevY = anchor.y;
      const segAngleLimit = Math.min(def.maxAngleRad, maxAngleRadBound);
      const maxSin = Math.sin(Math.min(Math.PI * 0.42, segAngleLimit));
      const minCos = Math.cos(Math.min(Math.PI * 0.42, segAngleLimit));

      for (let i = 0; i < rawPoints.length; i += 1) {
        const pt = rawPoints[i]!;
        const segLen = Math.max(6, def.segmentLengthPx);
        let dx = pt.x - prevX;
        // Strict monotonic downward gravity floor: chains NEVER curl upward!
        const dy = Math.max(segLen * Math.max(0.78, minCos), pt.y - prevY);
        const maxSegDx = Math.min(segLen * maxSin, maxDispPxBound * 0.65);
        dx = Math.max(-maxSegDx, Math.min(maxSegDx, dx));

        // Normalize segment length gently while keeping total anchor offset strictly inside maxDispPxBound
        const len = Math.max(0.001, Math.hypot(dx, dy));
        let nextX = prevX + (dx / len) * segLen;
        let nextY = prevY + Math.max(segLen * 0.78, (dy / len) * segLen);

        const totalDx = nextX - anchor.x;
        if (Math.abs(totalDx) > maxDispPxBound) {
          nextX = anchor.x + Math.sign(totalDx) * maxDispPxBound;
        }
        nextY = Math.max(prevY + segLen * 0.78, nextY);

        clamped.push({ x: nextX, y: nextY });
        prevX = nextX;
        prevY = nextY;
      }
      return clamped;
    };

    const impulseX = effectiveReducedMotion ? 0 : this.pendingImpulseX;
    const impulseY = effectiveReducedMotion ? 0 : this.pendingImpulseY;
    this.pendingImpulseX *= 0.25;
    this.pendingImpulseY *= 0.25;

    const posesById = new Map<string, PhysicsChainPose>();
    const windBase =
      this.config.windStrength *
      windMult *
      (Math.sin(this.elapsedSec * 1.55) * 1.0 +
        Math.sin(this.elapsedSec * 3.45) * this.config.turbulence * 0.45);

    // 1. Step Rapier2D kinematic anchors & dynamic chains
    if (
      !effectiveReducedMotion &&
      this.config.enableRapier2d &&
      this.world &&
      this.rapierChains.length > 0
    ) {
      for (let c = 0; c < this.rapierChains.length; c += 1) {
        const entry = this.rapierChains[c];
        if (!entry) continue;
        const baseSocket = params.anchors[entry.def.socketId];
        const ax = baseSocket.x + entry.def.localOffsetX;
        const ay = baseSocket.y + entry.def.localOffsetY;
        const prev = this.lastAnchorPx.get(entry.def.chainId);

        // Snap bodies on very first frame so chains start directly under their socket
        if (!prev) {
          const amx = ax / PX_PER_METER;
          const amy = ay / PX_PER_METER;
          entry.anchorBody.setTranslation(new RAPIER.Vector2(amx, amy), true);
          const segM = Math.max(0.08, entry.def.segmentLengthPx / PX_PER_METER);
          for (let i = 0; i < entry.segmentBodies.length; i += 1) {
            const body = entry.segmentBodies[i];
            if (!body) continue;
            body.setTranslation(
              new RAPIER.Vector2(amx, amy + segM * (i + 0.5)),
              true,
            );
            body.setLinvel(new RAPIER.Vector2(0, 0), true);
          }
        } else {
          entry.anchorBody.setNextKinematicTranslation(
            new RAPIER.Vector2(ax / PX_PER_METER, ay / PX_PER_METER),
          );
        }
        this.lastAnchorPx.set(entry.def.chainId, { x: ax, y: ay });

        const chainWind =
          (windBase +
            Math.sin(this.elapsedSec * 2.1 + c * 1.4) *
              this.config.turbulence *
              windMult *
              0.25) *
          entry.def.windSensitivity;

        const stiffnessEff = bounds ? bounds.stiffness : entry.def.stiffness;

        for (let i = 0; i < entry.segmentBodies.length; i += 1) {
          const body = entry.segmentBodies[i];
          if (!body) continue;
          const pos = body.translation();
          const px = pos.x * PX_PER_METER;
          const py = pos.y * PX_PER_METER;

          let brushFx = 0;
          let brushFy = 0;
          if (params.pointerPx && this.config.pointerBrushStrength > 0) {
            const dist = Math.hypot(
              params.pointerPx.x - px,
              params.pointerPx.y - py,
            );
            if (dist < 72) {
              const falloff = 1 - dist / 72;
              brushFx =
                Math.max(-1.2, Math.min(1.2, params.pointerVelPx.x * 0.0022)) *
                falloff *
                this.config.pointerBrushStrength;
              brushFy =
                Math.max(-0.5, Math.min(0.5, params.pointerVelPx.y * 0.0012)) *
                falloff *
                this.config.pointerBrushStrength;
            }
          }

          // Strong restoring spring toward vertical rest hang angle to preserve crisp VN silhouettes
          const restX = ax / PX_PER_METER;
          const restoreX = (restX - pos.x) * (stiffnessEff * 0.0045);

          body.applyImpulse(
            new RAPIER.Vector2(
              (chainWind * 0.007 + restoreX + brushFx * 0.024 + impulseX * 0.0009) *
                (i + 1) *
                0.45,
              (brushFy * 0.015 + Math.abs(impulseY) * 0.0005) * 0.35,
            ),
            true,
          );
        }
      }

      this.world.timestep = dt;
      this.world.step();

      for (const entry of this.rapierChains) {
        const baseSocket = params.anchors[entry.def.socketId];
        const anchor = {
          x: baseSocket.x + entry.def.localOffsetX,
          y: baseSocket.y + entry.def.localOffsetY,
        };

        const rawPoints: PhysicsPoint2D[] = entry.segmentBodies.map((body) => {
          const t = body.translation();
          return {
            x: t.x * PX_PER_METER,
            y: t.y * PX_PER_METER,
          };
        });
        const points = clampChainPointsToBounds(anchor, rawPoints, entry.def);

        posesById.set(entry.def.chainId, {
          chainId: entry.def.chainId,
          label: entry.def.label,
          engineRequested: entry.def.engine,
          engineActive: "rapier2d",
          socketId: entry.def.socketId,
          anchor,
          points,
          widthPx: entry.def.widthPx,
          taper: entry.def.taper,
          colorChannel: entry.def.colorChannel,
          renderStyle: entry.def.renderStyle,
          meshStrip: entry.def.meshStrip,
        });
      }
    }

    // 2. Step Spring-Bone chains (and fallback for Rapier chains while WASM initializes or reducedMotion)
    for (let s = 0; s < this.springChains.length; s += 1) {
      const entry = this.springChains[s];
      if (!entry || posesById.has(entry.def.chainId)) continue;

      const baseSocket = params.anchors[entry.def.socketId];
      const anchor = {
        x: baseSocket.x + entry.def.localOffsetX,
        y: baseSocket.y + entry.def.localOffsetY,
      };

      if (effectiveReducedMotion || !this.config.enableSpringBones) {
        const restPoints: PhysicsPoint2D[] = entry.state.nodes.map((n) => ({
          x: anchor.x + n.restOffsetX,
          y: anchor.y + n.restOffsetY,
        }));
        posesById.set(entry.def.chainId, {
          chainId: entry.def.chainId,
          label: entry.def.label,
          engineRequested: entry.def.engine,
          engineActive: "spring_bone",
          socketId: entry.def.socketId,
          anchor,
          points: restPoints,
          widthPx: entry.def.widthPx,
          taper: entry.def.taper,
          colorChannel: entry.def.colorChannel,
          renderStyle: entry.def.renderStyle,
          meshStrip: entry.def.meshStrip,
        });
        continue;
      }

      let brushX = 0;
      if (params.pointerPx && this.config.pointerBrushStrength > 0) {
        const dist = Math.hypot(
          params.pointerPx.x - anchor.x,
          params.pointerPx.y - (anchor.y + entry.def.segmentLengthPx),
        );
        if (dist < 78) {
          brushX =
            Math.max(-20, Math.min(20, params.pointerVelPx.x * 0.045)) *
            (1 - dist / 78) *
            this.config.pointerBrushStrength;
        }
      }

      stepSpringBoneChain(entry.state, {
        dtSec: dt,
        anchorX: anchor.x,
        anchorY: anchor.y,
        windX: windBase * 8 * entry.def.windSensitivity + brushX,
        impulseX: impulseX * 0.45,
        impulseY: Math.abs(impulseY) * 0.15,
      });

      const boundedPoints = clampChainPointsToBounds(
        anchor,
        entry.state.nodes.map((node) => ({ x: node.x, y: node.y })),
        entry.def,
      );

      posesById.set(entry.def.chainId, {
        chainId: entry.def.chainId,
        label: entry.def.label,
        engineRequested: entry.def.engine,
        engineActive: "spring_bone",
        socketId: entry.def.socketId,
        anchor,
        points: boundedPoints,
        widthPx: entry.def.widthPx,
        taper: entry.def.taper,
        colorChannel: entry.def.colorChannel,
        renderStyle: entry.def.renderStyle,
        meshStrip: entry.def.meshStrip,
      });
    }

    return this.defs
      .map((d) => posesById.get(d.chainId))
      .filter((pose): pose is PhysicsChainPose => pose !== undefined);
  }

  private clearRapierWorld(): void {
    this.rapierChains = [];
    if (this.world) {
      this.world.free();
      this.world = null;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.clearRapierWorld();
    this.springChains = [];
  }
}
