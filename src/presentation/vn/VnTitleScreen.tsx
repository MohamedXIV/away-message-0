import { useEffect } from "react";

export interface VnTitleScreenProps {
  readonly hasSave: boolean;
  readonly saveSummary?: string | null;
  readonly errorMessage?: string | null;
  readonly onNewGame: () => void;
  readonly onContinue: () => void;
  readonly onOpenSettings: () => void;
  readonly onOpenStudio?: () => void;
}

export function VnTitleScreen({
  hasSave,
  saveSummary,
  errorMessage,
  onNewGame,
  onContinue,
  onOpenSettings,
  onOpenStudio,
}: VnTitleScreenProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (hasSave) {
          onContinue();
        } else {
          onNewGame();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasSave, onContinue, onNewGame]);

  return (
    <section className="vn-title-screen" aria-label="Game Title Screen">
      <div className="vn-title-scrim" aria-hidden="true" />
      <div className="vn-title-content">
        <div className="vn-title-lockup">
          <p className="vn-title-kicker">Alderbrook · October 2005</p>
          <h1 className="vn-title-wordmark">
            <span>Away</span>
            <em>Message</em>
          </h1>
          <p className="vn-title-subtitle">
            Quiet evenings, dial-up static, and senior year on your own.
          </p>
          <p className="vn-title-meta">
            <span>Cedarway Motel · Room 206</span>
            <span aria-hidden="true">·</span>
            <span>Senior Year</span>
          </p>
        </div>

        <nav className="vn-title-actions" aria-label="Title menu">
          {hasSave ? (
            <>
              <button
                type="button"
                data-start="true"
                className="vn-title-cta vn-title-cta--primary"
                onClick={onContinue}
              >
                Continue
              </button>
              <button
                type="button"
                className="vn-title-cta"
                onClick={onNewGame}
              >
                New Game
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                data-start="true"
                className="vn-title-cta vn-title-cta--primary"
                onClick={onNewGame}
              >
                Start Game
              </button>
              <button
                type="button"
                className="vn-title-cta"
                onClick={onContinue}
              >
                Skip Intro
              </button>
            </>
          )}
          {onOpenStudio && (
            <button
              type="button"
              className="vn-title-cta"
              onClick={onOpenStudio}
            >
              Game Studio
            </button>
          )}
          <button
            type="button"
            className="vn-title-cta"
            onClick={onOpenSettings}
          >
            Settings
          </button>
        </nav>

        {saveSummary && (
          <p className="vn-title-save-note">{saveSummary}</p>
        )}
        {errorMessage && (
          <p className="vn-title-error">{errorMessage}</p>
        )}
      </div>

      <p className="vn-title-hint">
        Enter to begin · M Town Map · Tab Journal · Esc Menu
      </p>
    </section>
  );
}
