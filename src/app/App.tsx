import { BabylonViewport } from "../presentation/babylon/BabylonViewport";

import "./app.css";

export function App() {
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
          <span className="runtime-status">Initialized</span>
        </div>

        <BabylonViewport />

        <p className="runtime-card__caption">
          Empty scene by design. Authored places and game content will be added
          in implementation tasks.
        </p>
      </section>

      <footer className="app-footer">
        <span>away-message-0</span>
        <span>React · TypeScript · Babylon.js</span>
      </footer>
    </main>
  );
}
