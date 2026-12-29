import { useEffect, useState } from "react";

import { sliceTypewriterText } from "../../app/gameFlow";

export interface VnChoiceItem {
  readonly id: string;
  readonly label: string;
  readonly active?: boolean;
  readonly subtle?: boolean;
  readonly onSelect: () => void;
}

export interface VnDialogueBoxProps {
  readonly speakerName: string;
  readonly metaRight?: string;
  readonly text: string;
  readonly choices: readonly VnChoiceItem[];
  readonly portraitSrc?: string;
  readonly reducedMotion?: boolean;
  readonly onAdvanceWhenNoChoices?: () => void;
}

export function VnDialogueBox({
  speakerName,
  metaRight,
  text,
  choices,
  portraitSrc,
  reducedMotion = false,
  onAdvanceWhenNoChoices,
}: VnDialogueBoxProps) {
  const [visibleCount, setVisibleCount] = useState(
    reducedMotion ? text.length : 0,
  );

  useEffect(() => {
    if (reducedMotion) {
      setVisibleCount(text.length);
      return;
    }
    setVisibleCount(0);
    const interval = window.setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= text.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 2;
      });
    }, 18);
    return () => window.clearInterval(interval);
  }, [text, reducedMotion]);

  const isTyping = visibleCount < text.length;
  const displayedText = sliceTypewriterText(text, visibleCount);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
        return;
      }

      if (event.key === " " || event.key === "Enter") {
        if (isTyping) {
          event.preventDefault();
          setVisibleCount(text.length);
          return;
        }
        if (choices.length === 1) {
          event.preventDefault();
          choices[0]?.onSelect();
        } else if (choices.length === 0 && onAdvanceWhenNoChoices) {
          event.preventDefault();
          onAdvanceWhenNoChoices();
        }
      }

      const numericIndex = Number.parseInt(event.key, 10);
      if (numericIndex >= 1 && numericIndex <= choices.length) {
        event.preventDefault();
        choices[numericIndex - 1]?.onSelect();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isTyping, text.length, choices, onAdvanceWhenNoChoices]);

  const handleBoxClick = () => {
    if (isTyping) {
      setVisibleCount(text.length);
    } else if (choices.length === 0 && onAdvanceWhenNoChoices) {
      onAdvanceWhenNoChoices();
    }
  };

  return (
    <section
      className="vn-dialogue-theatre"
      aria-label="Visual novel dialogue"
    >
      <div
        className="vn-dialogue-panel"
        onClick={handleBoxClick}
        role="region"
        aria-live="polite"
      >
        {portraitSrc && (
          <div className="vn-dialogue-avatar" aria-hidden="true">
            <img
              src={portraitSrc}
              alt=""
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        <div className="vn-dialogue-main">
          <div className="vn-dialogue-topline">
            <span className="vn-speaker-name">{speakerName}</span>
            {metaRight && (
              <span className="vn-speaker-meta">{metaRight}</span>
            )}
          </div>

          <p className="vn-dialogue-copy">
            {displayedText}
            {isTyping && <span className="vn-caret" aria-hidden="true" />}
          </p>

          <div
            className="vn-choice-row"
            onClick={(event) => event.stopPropagation()}
          >
            {choices.map((choice, index) => (
              <button
                key={choice.id}
                type="button"
                className={[
                  "vn-dialogue-choice",
                  choice.active ? "vn-dialogue-choice--active" : "",
                  choice.subtle ? "vn-dialogue-choice--subtle" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={choice.onSelect}
              >
                <span className="vn-choice-key">{index + 1}</span>
                <span>{choice.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
