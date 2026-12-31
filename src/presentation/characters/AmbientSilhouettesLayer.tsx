import { useState } from "react";
import { MessageCircle, Sparkles, X } from "lucide-react";

import type { ProjectedAmbientSilhouette } from "../../activities/silhouetteTownfolk";
import { playOrionSfx } from "../../desktop/ui/orionAudio";
import type { TimeOfDayPhase } from "../vn/VnSceneArt";
import { SilhouetteCharacterArt } from "./SilhouetteCharacterArt";

export interface AmbientSilhouettesLayerProps {
  readonly silhouettes: readonly ProjectedAmbientSilhouette[];
  readonly scenePhase: TimeOfDayPhase;
  readonly hidden?: boolean;
  readonly onTalkToSilhouette: (
    silhouetteId: string,
    choiceIndex: 0 | 1,
  ) => void;
}

export function AmbientSilhouettesLayer({
  silhouettes,
  scenePhase,
  hidden = false,
  onTalkToSilhouette,
}: AmbientSilhouettesLayerProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string | null>(null);
  const [replyTip, setReplyTip] = useState<string | null>(null);

  if (hidden || silhouettes.length === 0) {
    return null;
  }

  const active = silhouettes.find((s) => s.silhouetteId === activeId) ?? null;

  return (
    <>
      <div className="sil-stage-layer" aria-label="Alderbrook townfolk regulars">
        {silhouettes.map((sil) => {
          const isSelected = active?.silhouetteId === sil.silhouetteId;
          return (
            <button
              key={sil.silhouetteId}
              type="button"
              onClick={() => {
                playOrionSfx("click");
                setActiveId(sil.silhouetteId);
                setReplyText(null);
                setReplyTip(null);
              }}
              style={{
                left: `${sil.leftPct}%`,
                transform: `translateX(-50%) scale(${sil.scale})`,
              }}
              className={`sil-actor-btn ${isSelected ? "sil-actor-btn--active" : ""}`}
              aria-label={`Talk to ${sil.displayName}, ${sil.roleLabel}`}
            >
              <span className="sil-nameplate">
                <MessageCircle size={12} />
                <strong>{sil.displayName}</strong>
                <span>· {sil.roleLabel}</span>
              </span>
              <SilhouetteCharacterArt
                preset={sil.visualPreset}
                rimAccentHex={sil.rimAccentHex}
                scenePhase={scenePhase}
                size="ambient"
                className="sil-actor-svg"
              />
            </button>
          );
        })}
      </div>

      {active && (
        <div
          className="sil-dialogue-dock"
          role="dialog"
          aria-label={`Conversation with ${active.displayName}`}
        >
          <div className="sil-dialogue-card">
            <div className="sil-dialogue-card__head">
              <div>
                <strong>{active.displayName}</strong>
                <span>
                  {" "}
                  · {active.roleLabel} · Regular Story {Math.min(3, active.stage)}/3
                </span>
              </div>
              <button
                type="button"
                className="sil-close-btn"
                onClick={() => {
                  playOrionSfx("click");
                  setActiveId(null);
                  setReplyText(null);
                  setReplyTip(null);
                }}
                aria-label="Close conversation"
              >
                <X size={15} />
              </button>
            </div>

            {replyText ? (
              <div className="sil-dialogue-card__body">
                <p className="sil-dialogue-quote">&ldquo;{replyText}&rdquo;</p>
                {replyTip && (
                  <div className="sil-tip-line">
                    <Sparkles size={13} />
                    <span>{replyTip}</span>
                  </div>
                )}
                <div className="sil-dialogue-foot">
                  <button
                    type="button"
                    className="sil-continue-btn"
                    onClick={() => {
                      playOrionSfx("click");
                      setActiveId(null);
                      setReplyText(null);
                      setReplyTip(null);
                    }}
                  >
                    Continue
                  </button>
                </div>
              </div>
            ) : active.stage >= 3 ? (
              <div className="sil-dialogue-card__body">
                <p className="sil-dialogue-quote">
                  &ldquo;{active.completedEpilogueLine}&rdquo;
                </p>
                <div className="sil-dialogue-foot">
                  <button
                    type="button"
                    className="sil-continue-btn"
                    onClick={() => {
                      playOrionSfx("confirm");
                      onTalkToSilhouette(active.silhouetteId, 0);
                      setReplyText(active.completedEpilogueLine);
                    }}
                  >
                    Wave &amp; Say Hi
                  </button>
                </div>
              </div>
            ) : (
              <div className="sil-dialogue-card__body">
                <p className="sil-dialogue-quote">
                  &ldquo;{active.activeBeat.greeting}&rdquo;
                </p>
                <div className="sil-choices-grid">
                  {active.activeBeat.choices.map((choice, idx) => (
                    <button
                      key={choice.label}
                      type="button"
                      className="sil-choice-btn"
                      onClick={() => {
                        playOrionSfx("confirm");
                        onTalkToSilhouette(active.silhouetteId, idx as 0 | 1);
                        setReplyText(choice.reply);
                        setReplyTip(choice.perkNotice ?? choice.tipHint ?? null);
                      }}
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
