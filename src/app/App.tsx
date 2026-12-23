import { useState } from "react";

import { BabylonViewport } from "../presentation/babylon/BabylonViewport";
import {
  DEFAULT_PRESENTATION_MODE,
  PRESENTATION_MODE_LABELS,
  type WorldHostSnapshot,
  type WorldHostStatus,
} from "../presentation/babylon/createWorldRuntime";

import "./app.css";

const INITIAL_SNAPSHOT: WorldHostSnapshot = {
  status: "initializing",
  activeMode: DEFAULT_PRESENTATION_MODE,
  activePlaceId: null,
  activeViewId: null,
  inputBlocked: false,
  viewport: { width: 0, height: 0 },
  errorMessage: null,
};

const STATUS_LABELS: Readonly<Record<WorldHostStatus, string>> = {
  initializing: "Initializing",
  ready: "Ready",
  disposed: "Disposed",
  error: "Error",
};

export function App() {
  const [snapshot, setSnapshot] = useState<WorldHostSnapshot>(INITIAL_SNAPSHOT);

  const statusClassName =
    snapshot.status === "error"
      ? "runtime-status runtime-status--error"
      : "runtime-status";

  return (
    <main className="app-shell">
      <header className="app-header">
        <p className="app-eyebrow">PROJECT FOUNDATION</p>
        <h1>Away Message</h1>
        <p className="app-subtitle">
          A character-driven small-town life simulation set in 2005.
        </p>
      </header>

      <section className="runtime-card" aria-labelledby="runtime-title">
        <div className="runtime-card__header">
          <div>
            <p className="runtime-card__eyebrow">PRESENTATION RUNTIME</p>
            <h2 id="runtime-title">Babylon.js</h2>
          </div>
          <div className="runtime-meta">
            <span className="runtime-mode">
              {PRESENTATION_MODE_LABELS[snapshot.activeMode]}
            </span>
            <span className={statusClassName}>
              {STATUS_LABELS[snapshot.status]}
            </span>
          </div>
        </div>

        <BabylonViewport
          mode={DEFAULT_PRESENTATION_MODE}
          onSnapshotChange={setSnapshot}
        />

        <p className="runtime-card__caption">
          {snapshot.errorMessage
            ? snapshot.errorMessage
            : "Empty scene by design. Authored places and game content will be added in implementation tasks."}
        </p>
      </section>

      <footer className="app-footer">
        <span>away-message-0</span>
        <span>React · TypeScript · Babylon.js</span>
      </footer>
    </main>
  );
}
