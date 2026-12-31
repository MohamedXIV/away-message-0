import { useEffect, useRef, useState } from "react";
import {
  Check,
  Clock,
  ExternalLink,
  Hash,
  LogOut,
  MessageCircle,
  UserPlus,
  Users,
} from "lucide-react";

import type { OrionOsState } from "../../computer/orionSoftwareSuite";
import {
  PULSE_AWAY_PRESETS,
  getChoicesForPulseBuddy,
  getPulseBuddyProfile,
  isBuddyCurrentlyTyping,
  resolveBuddyLivePresence,
  type PulseChoiceOption,
  type PulsePresenceStatus,
  type PulseRuntimeState,
} from "../../computer/pulseRuntime";

export interface PulseMessengerViewProps {
  readonly os: OrionOsState;
  readonly pulse: PulseRuntimeState;
  readonly currentGameMinute: number;
  readonly playerPlaceId: string;
  readonly onOpenVoyagerUrl: (url: string) => void;
  readonly onRegisterAndSignIn: (handle: string, displayName: string) => void;
  readonly onSignOut: () => void;
  readonly onSetPresence: (presence: Exclude<PulsePresenceStatus, "offline">) => void;
  readonly onSetAwayMessage: (message: string) => void;
  readonly onSelectBuddy: (handle: string) => void;
  readonly onSendChoice: (handle: string, choice: PulseChoiceOption) => void;
  readonly onAddBuddy: (handle: string) => { readonly ok: boolean; readonly message: string };
  readonly onPostRoomChoice: (roomId: string, choiceId: string) => void;
}

const PRESENCE_MODES: readonly Exclude<PulsePresenceStatus, "offline">[] = [
  "online",
  "away",
  "busy",
  "invisible",
];

function formatEmoticonText(text: string): string {
  return text
    .replace(/:\)/g, "☺")
    .replace(/;\)/g, "😉")
    .replace(/:P/g, "😛")
    .replace(/<3/g, "♥");
}

export function PulseMessengerView({
  os,
  pulse,
  currentGameMinute,
  playerPlaceId,
  onOpenVoyagerUrl,
  onRegisterAndSignIn,
  onSignOut,
  onSetPresence,
  onSetAwayMessage,
  onSelectBuddy,
  onSendChoice,
  onAddBuddy,
  onPostRoomChoice,
}: PulseMessengerViewProps) {
  const [handleDraft, setHandleDraft] = useState(
    pulse.account.handle || "room206_senior",
  );
  const [nameDraft, setNameDraft] = useState(pulse.account.displayName || "Senior '05");
  const [awayDraft, setAwayDraft] = useState(pulse.account.awayMessage);
  const [awaySaved, setAwaySaved] = useState(false);
  const [activeTab, setActiveTab] = useState<"buddies" | "rooms">("buddies");
  const [activeRoomId, setActiveRoomId] = useState(
    pulse.rooms[0]?.roomId ?? "room_alderbrook_high",
  );
  const [showAddBuddy, setShowAddBuddy] = useState(false);
  const [addBuddyInput, setAddBuddyInput] = useState("");
  const [addBuddyFeedback, setAddBuddyFeedback] = useState<string | null>(null);
  const [showProfileCard, setShowProfileCard] = useState(false);

  const messagesRef = useRef<HTMLDivElement | null>(null);

  const pulseInstalled = Boolean(os.installed.soft_pulse_5 || os.installed.soft_pulse_6);
  const isPulse6 = Boolean(os.installed.soft_pulse_6);
  const isSignedInHere = Boolean(pulse.signedInByTerminalId[os.terminalId]);

  const activeBuddyHandle =
    pulse.activeThreadHandle ?? pulse.addedBuddyHandles[0] ?? "rx_radio05";
  const activeThread = pulse.threads[activeBuddyHandle];
  const activeRoom =
    pulse.rooms.find((r) => r.roomId === activeRoomId) ?? pulse.rooms[0];

  const activeMessageCount =
    activeTab === "buddies"
      ? (activeThread?.messages.length ?? 0) + (activeThread?.pendingReply ? 1 : 0)
      : (activeRoom?.messages.length ?? 0);

  // Auto-scroll chat log to bottom when messages arrive or active chat switches
  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [activeTab, activeBuddyHandle, activeRoomId, activeMessageCount]);

  // 1. INSTALL GATE
  if (!pulseInstalled) {
    return (
      <div className="pulse-gate">
        <div className="pulse-gate__badge">
          <MessageCircle size={30} />
        </div>
        <h3>Pulse Messenger Is Not Installed</h3>
        <p>
          Room 206&apos;s starter PC does not include Pulse Messenger yet. Open{" "}
          <strong>Voyager Browser</strong>, download <code>pulse_5_2_setup.exe</code> from{" "}
          <strong>DownloadHub</strong> or <strong>PulseWeb</strong>, and run the Orion Installer
          Wizard from <code>C:\Downloads</code>.
        </p>
        <div className="pulse-gate__actions">
          <button
            type="button"
            className="orion-btn orion-btn--primary"
            onClick={() => onOpenVoyagerUrl("pulsechat.local")}
          >
            Open pulsechat.local in Voyager
          </button>
          <button
            type="button"
            className="orion-btn"
            onClick={() => onOpenVoyagerUrl("downloadhub.local")}
          >
            Open DownloadHub
          </button>
        </div>
      </div>
    );
  }

  if (!os.networkConnected) {
    return (
      <div className="pulse-gate">
        <div className="pulse-gate__badge">
          <MessageCircle size={28} />
        </div>
        <h3>Pulse Cannot Connect — Offline</h3>
        <p>
          Connect your modem or network adapter from the taskbar first to sign into Pulse Messenger.
        </p>
      </div>
    );
  }

  // 2. ACCOUNT IDENTITY & PUBLIC TERMINAL SIGN-IN GATE
  if (!isSignedInHere) {
    return (
      <div className="pulse-login">
        <div className="pulse-login__brand">
          <div className="pulse-login__orb">
            <MessageCircle size={24} />
          </div>
          <div>
            <h3>{isPulse6 ? "Pulse Messenger 6.2" : "Pulse Messenger 5.2"}</h3>
            <span>
              {os.ownership === "public"
                ? "Public Terminal Sign-In (Credentials are never saved here)"
                : pulse.account.registered
                  ? "Sign in with your Alderbrook Pulse identity"
                  : "Create your Alderbrook Pulse handle"}
            </span>
          </div>
        </div>
        <form
          className="pulse-login__form"
          onSubmit={(e) => {
            e.preventDefault();
            onRegisterAndSignIn(handleDraft, nameDraft);
          }}
        >
          <label>
            <span>Pulse Handle</span>
            <input
              type="text"
              value={pulse.account.registered ? pulse.account.handle : handleDraft}
              readOnly={pulse.account.registered}
              onChange={(e) => setHandleDraft(e.target.value)}
              placeholder="e.g. room206_senior"
            />
          </label>
          {!pulse.account.registered && (
            <label>
              <span>Display Name</span>
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="How friends see you"
              />
            </label>
          )}
          <button type="submit" className="orion-btn orion-btn--primary">
            {pulse.account.registered ? "Sign In to Pulse" : "Create Account & Sign In"}
          </button>
        </form>
      </div>
    );
  }

  const activeProfile = getPulseBuddyProfile(activeBuddyHandle);
  const activeLive = resolveBuddyLivePresence(
    activeBuddyHandle,
    currentGameMinute,
    playerPlaceId,
  );
  const isTyping = isBuddyCurrentlyTyping(activeThread, currentGameMinute);
  const pendingRemaining = activeThread?.pendingReply
    ? Math.max(1, activeThread.pendingReply.dueAtGameMinute - currentGameMinute)
    : 0;
  const availableChoices = activeThread
    ? getChoicesForPulseBuddy(activeBuddyHandle, activeThread.stage)
    : [];

  // Group buddies by live status for authentic 2005 AIM/MSN Buddy List sections
  const buddyEntries = pulse.addedBuddyHandles
    .map((handle) => {
      const prof = getPulseBuddyProfile(handle);
      if (!prof) return null;
      const live = resolveBuddyLivePresence(handle, currentGameMinute, playerPlaceId);
      const th = pulse.threads[handle];
      const typingNow = isBuddyCurrentlyTyping(th, currentGameMinute);
      return { handle, prof, live, th, typingNow };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const onlineBuddies = buddyEntries.filter((b) => b.live.status === "online");
  const awayBuddies = buddyEntries.filter(
    (b) => b.live.status === "away" || b.live.status === "busy",
  );
  const offlineBuddies = buddyEntries.filter((b) => b.live.status === "offline");

  const saveAwayNow = (nextText: string): void => {
    onSetAwayMessage(nextText);
    setAwaySaved(true);
    window.setTimeout(() => setAwaySaved(false), 1600);
  };

  const renderBuddyGroup = (title: string, items: typeof buddyEntries) => {
    if (items.length === 0) return null;
    return (
      <div className="pulse-group">
        <div className="pulse-group__title">
          <span>{title}</span>
          <span className="orion-num">({items.length})</span>
        </div>
        {items.map(({ handle, prof, live, th, typingNow }) => (
          <button
            key={handle}
            type="button"
            className={
              handle === activeBuddyHandle
                ? "pulse-buddy pulse-buddy--active"
                : live.status === "offline"
                  ? "pulse-buddy pulse-buddy--offline"
                  : "pulse-buddy"
            }
            onClick={() => {
              setShowProfileCard(false);
              onSelectBuddy(handle);
            }}
          >
            <span className="pulse-avatar" style={{ background: prof.avatarAccent }}>
              {prof.avatarInitials}
            </span>
            <div className="pulse-buddy__info">
              <div className="pulse-buddy__row">
                <span className={`pulse-dot pulse-dot--${live.status}`} />
                <strong>{prof.displayName}</strong>
                {(th?.unreadCount ?? 0) > 0 && (
                  <span className="pulse-unread orion-num">{th?.unreadCount}</span>
                )}
              </div>
              <small>
                {typingNow ? "typing..." : live.awayText}
              </small>
            </div>
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className={isPulse6 ? "pulse-shell pulse-shell--v6" : "pulse-shell"}>
      {/* Top User Identity + Presence Controls */}
      <div className="pulse-topbar">
        <div className="pulse-topbar__me">
          <span className={`pulse-dot pulse-dot--${pulse.account.presence}`} />
          <strong>{pulse.account.displayName}</strong>
          <span className="pulse-handle">@{pulse.account.handle}</span>
          <span className="pulse-ver">{isPulse6 ? "Pulse 6.2" : "Pulse 5.2"}</span>
        </div>
        <div className="pulse-topbar__controls">
          <div className="pulse-presence-seg">
            {PRESENCE_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                className={
                  pulse.account.presence === mode
                    ? "pulse-pres-btn pulse-pres-btn--active"
                    : "pulse-pres-btn"
                }
                onClick={() => onSetPresence(mode)}
              >
                <span className={`pulse-dot pulse-dot--${mode}`} />
                <span>{mode}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="orion-btn orion-btn--compact"
            onClick={onSignOut}
            title="Sign out of Pulse on this terminal"
          >
            <LogOut size={12} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Away Message Editor */}
      <div className="pulse-awaybar">
        <span className="pulse-awaybar__label">Away Msg:</span>
        <input
          type="text"
          value={awayDraft}
          onChange={(e) => setAwayDraft(e.target.value)}
          aria-label="Custom Away Message"
        />
        <select
          aria-label="Away message presets"
          value=""
          onChange={(e) => {
            if (!e.target.value) return;
            setAwayDraft(e.target.value);
            saveAwayNow(e.target.value);
          }}
        >
          <option value="">Presets...</option>
          {PULSE_AWAY_PRESETS.map((preset) => (
            <option key={preset} value={preset}>
              {preset}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="orion-btn orion-btn--compact"
          onClick={() => saveAwayNow(awayDraft)}
        >
          {awaySaved ? (
            <>
              <Check size={11} />
              <span>Saved</span>
            </>
          ) : (
            <span>Save Away</span>
          )}
        </button>
      </div>

      <div className="pulse-main">
        {/* Left Sidebar: Grouped Buddy List & Chat Rooms */}
        <aside className="pulse-sidebar">
          <div className="pulse-sidebar__tabs">
            <button
              type="button"
              className={activeTab === "buddies" ? "pulse-tab pulse-tab--active" : "pulse-tab"}
              onClick={() => setActiveTab("buddies")}
            >
              <Users size={12} />
              <span>Buddies ({pulse.addedBuddyHandles.length})</span>
            </button>
            <button
              type="button"
              className={activeTab === "rooms" ? "pulse-tab pulse-tab--active" : "pulse-tab"}
              onClick={() => setActiveTab("rooms")}
            >
              <Hash size={12} />
              <span>Rooms ({pulse.rooms.length})</span>
            </button>
          </div>

          {activeTab === "buddies" ? (
            <>
              <div className="pulse-buddylist">
                {renderBuddyGroup("Online", onlineBuddies)}
                {renderBuddyGroup("Away / Busy", awayBuddies)}
                {renderBuddyGroup("Offline", offlineBuddies)}
              </div>

              <div className="pulse-sidebar__footer">
                <button
                  type="button"
                  className="orion-btn"
                  onClick={() => {
                    setShowAddBuddy((prev) => !prev);
                    setAddBuddyFeedback(null);
                  }}
                >
                  <UserPlus size={12} />
                  <span>Add Buddy by Handle</span>
                </button>
                {showAddBuddy && (
                  <form
                    className="pulse-add-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const res = onAddBuddy(addBuddyInput);
                      setAddBuddyFeedback(res.message);
                      if (res.ok) setAddBuddyInput("");
                    }}
                  >
                    <input
                      type="text"
                      value={addBuddyInput}
                      onChange={(e) => setAddBuddyInput(e.target.value)}
                      placeholder="e.g. nightowl_t or film35_211"
                    />
                    <button type="submit" className="orion-btn orion-btn--primary">
                      Add Buddy
                    </button>
                    {addBuddyFeedback && <p className="pulse-add-msg">{addBuddyFeedback}</p>}
                  </form>
                )}
              </div>
            </>
          ) : (
            <div className="pulse-buddylist">
              {pulse.rooms.map((room) => (
                <button
                  key={room.roomId}
                  type="button"
                  className={
                    room.roomId === activeRoom?.roomId
                      ? "pulse-buddy pulse-buddy--active"
                      : "pulse-buddy"
                  }
                  onClick={() => setActiveRoomId(room.roomId)}
                >
                  <span className="pulse-room-hash">
                    <Hash size={13} />
                  </span>
                  <div className="pulse-buddy__info">
                    <strong>{room.roomName}</strong>
                    <small>{room.topic}</small>
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* Right Pane: Active Buddy Chat OR Chat Room */}
        {activeTab === "buddies" && activeProfile && activeThread ? (
          <section className="pulse-chatpane">
            <header className="pulse-chatpane__header">
              <div className="pulse-chatpane__peer">
                <span
                  className="pulse-avatar"
                  style={{ background: activeProfile.avatarAccent }}
                >
                  {activeProfile.avatarInitials}
                </span>
                <div>
                  <div className="pulse-chatpane__peer-row">
                    <span className={`pulse-dot pulse-dot--${activeLive.status}`} />
                    <strong>
                      {activeProfile.displayName}{" "}
                      <span className="pulse-chatpane__handle">(@{activeProfile.handle})</span>
                    </strong>
                  </div>
                  <small>
                    {activeLive.status.toUpperCase()} · {activeLive.awayText}
                  </small>
                </div>
              </div>
              <div className="pulse-chatpane__header-actions">
                <button
                  type="button"
                  className="orion-btn orion-btn--compact"
                  onClick={() => setShowProfileCard((prev) => !prev)}
                >
                  {showProfileCard ? "Hide Info" : "Buddy Info"}
                </button>
                {activeProfile.myPlaceSlug && (
                  <button
                    type="button"
                    className="orion-btn orion-btn--compact"
                    onClick={() => onOpenVoyagerUrl(`myplace.local/${activeProfile.myPlaceSlug}`)}
                  >
                    MyPlace
                  </button>
                )}
              </div>
            </header>

            {showProfileCard && (
              <div className="pulse-profile-card">
                <strong>{activeProfile.roleLabel}</strong>
                <p>{activeProfile.bio}</p>
                <small className="orion-num">
                  Typical reply cadence: ~{activeProfile.replyDelayMinutes} in-game min (world clock)
                </small>
              </div>
            )}

            <div ref={messagesRef} className="pulse-messages">
              {activeThread.messages.length === 0 ? (
                <div className="pulse-empty-box">
                  <MessageCircle size={20} />
                  <p>
                    No messages with <strong>{activeProfile.displayName}</strong> yet. Pick a
                    conversation opener below to start chatting.
                  </p>
                </div>
              ) : (
                activeThread.messages.map((msg) => (
                  <div
                    key={msg.messageId}
                    className={
                      msg.senderKind === "player"
                        ? "pulse-msg pulse-msg--player"
                        : "pulse-msg pulse-msg--buddy"
                    }
                  >
                    <div className="pulse-msg__head">
                      <strong>{msg.senderName}</strong>
                      <span className="orion-num">
                        Day {msg.dayNumber} · {msg.timeLabel}
                      </span>
                    </div>
                    <p>{formatEmoticonText(msg.text)}</p>
                    {msg.linkUrl && (
                      <button
                        type="button"
                        className="vb-inline-link"
                        onClick={() => onOpenVoyagerUrl(msg.linkUrl!)}
                      >
                        <ExternalLink size={11} />
                        <span>{msg.linkLabel ?? msg.linkUrl}</span>
                      </button>
                    )}
                  </div>
                ))
              )}

              {activeThread.pendingReply && (
                <div className="pulse-typing-banner">
                  {isTyping ? (
                    <>
                      <span className="pulse-typing-dots" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span>
                        <strong>{activeProfile.displayName}</strong> is typing a reply...
                      </span>
                    </>
                  ) : (
                    <>
                      <Clock size={12} />
                      <span>
                        Delivered — <strong>{activeProfile.displayName}</strong> will reply in{" "}
                        <span className="orion-num">~{pendingRemaining}</span> in-game min (delivers
                        even if you close Pulse or step away).
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="pulse-choices">
              <div className="pulse-choices__label">
                {activeLive.unavailabilityNote
                  ? activeLive.unavailabilityNote
                  : "Choose a Message (Real World-Clock Reply):"}
              </div>
              <div className="pulse-choices__list">
                {availableChoices.map((choice) => (
                  <button
                    key={choice.choiceId}
                    type="button"
                    className="pulse-choice-btn"
                    disabled={Boolean(activeThread.pendingReply)}
                    onClick={() => onSendChoice(activeBuddyHandle, choice)}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : activeRoom ? (
          <section className="pulse-chatpane">
            <header className="pulse-chatpane__header">
              <div>
                <strong>{activeRoom.roomName}</strong>
                <small>{activeRoom.topic}</small>
              </div>
              <span className="pulse-room-count orion-num">
                {new Set(activeRoom.messages.map((m) => m.senderHandle)).size + 1} in room
              </span>
            </header>
            <div ref={messagesRef} className="pulse-messages">
              {activeRoom.messages.map((msg) => (
                <div
                  key={msg.messageId}
                  className={
                    msg.senderKind === "player"
                      ? "pulse-msg pulse-msg--player"
                      : "pulse-msg pulse-msg--buddy"
                  }
                >
                  <div className="pulse-msg__head">
                    <strong>
                      {msg.senderName} (@{msg.senderHandle})
                    </strong>
                    <span className="orion-num">{msg.timeLabel}</span>
                  </div>
                  <p>{formatEmoticonText(msg.text)}</p>
                  {msg.linkUrl && (
                    <button
                      type="button"
                      className="vb-inline-link"
                      onClick={() => onOpenVoyagerUrl(msg.linkUrl!)}
                    >
                      <ExternalLink size={11} />
                      <span>{msg.linkLabel ?? msg.linkUrl}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="pulse-choices">
              <div className="pulse-choices__label">Post to {activeRoom.roomName}:</div>
              <div className="pulse-choices__list">
                {activeRoom.choices.map((ch) => (
                  <button
                    key={ch.choiceId}
                    type="button"
                    className="pulse-choice-btn"
                    onClick={() => onPostRoomChoice(activeRoom.roomId, ch.choiceId)}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
