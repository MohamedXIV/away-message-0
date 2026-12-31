import { useState } from "react";
import { Mail, Package, Sparkles, Truck, X } from "lucide-react";

import type { HallwayMailboxState, PhysicalLetter } from "../../computer/courierAndMailbox";

export interface HallwayMailboxModalProps {
  readonly mailbox: HallwayMailboxState;
  readonly onCollectParcel: (parcelId: string) => void;
  readonly onReadLetter: (letterId: string) => void;
  readonly onClose: () => void;
}

export function HallwayMailboxModal({
  mailbox,
  onCollectParcel,
  onReadLetter,
  onClose,
}: HallwayMailboxModalProps) {
  const [selectedLetterId, setSelectedLetterId] = useState<string | null>(
    mailbox.letters[0]?.letterId ?? null,
  );
  const [collectNotice, setCollectNotice] = useState<string | null>(null);

  const uncollectedParcels = mailbox.parcels.filter((p) => !p.collected);
  const activeOrders = mailbox.orders.filter(
    (o) => o.status === "processing" || o.status === "out_for_delivery",
  );
  const unreadLetters = mailbox.letters.filter((l) => !l.read).length;
  const selectedLetter: PhysicalLetter | null =
    mailbox.letters.find((l) => l.letterId === selectedLetterId) ?? null;

  return (
    <div
      className="world-station-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Cedarway Motel Room 206 Mailbox and Parcel Rack"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="world-station-modal">
        <header className="world-station-modal__head">
          <div>
            <h2>
              <Mail size={18} />
              <span>Cedarway Motel — Room 206 Mailbox &amp; Parcel Rack</span>
              {unreadLetters > 0 && (
                <span className="ws-unread-pill orion-num">{unreadLetters} UNREAD</span>
              )}
            </h2>
            <small>
              Physical courier deliveries, motel notices, shop flyers, friend notes &amp;
              signed/anonymous letters
            </small>
          </div>
          <button type="button" className="ws-btn" onClick={onClose}>
            <X size={14} />
            <span>Close</span>
          </button>
        </header>

        <div className="world-station-modal__body">
          {collectNotice && (
            <div className="ws-banner ws-banner--ok">
              <span>{collectNotice}</span>
            </div>
          )}

          {/* Parcel Rack & In-Transit Business-Day Orders */}
          <section className="ws-panel">
            <h3>
              <Package size={15} />
              <span className="orion-num">
                Parcel Rack ({uncollectedParcels.length} Ready to Collect)
              </span>
            </h3>
            {uncollectedParcels.length === 0 ? (
              <p className="ws-empty-note">No packages waiting on the rack right now.</p>
            ) : (
              uncollectedParcels.map((parcel) => (
                <div key={parcel.parcelId} className="ws-card">
                  <div>
                    <strong>{parcel.partDisplayName}</strong>
                    <small>From: {parcel.senderLabel} · Delivered to Room 206 Rack</small>
                  </div>
                  <button
                    type="button"
                    className="ws-btn ws-btn--accent"
                    onClick={() => {
                      onCollectParcel(parcel.parcelId);
                      setCollectNotice(
                        `Collected ${parcel.partDisplayName}! Bring it to your Room 206 Desk PC Tower Workbench to install.`,
                      );
                    }}
                  >
                    Collect Parcel
                  </button>
                </div>
              ))
            )}

            {activeOrders.length > 0 && (
              <>
                <h3 className="ws-subhead">
                  <Truck size={15} />
                  <span className="orion-num">
                    In-Transit Online Orders ({activeOrders.length})
                  </span>
                </h3>
                {activeOrders.map((ord) => (
                  <div key={ord.orderId} className="ws-slot-row">
                    <div>
                      <strong>{ord.partDisplayName}</strong>
                      <div className="ws-order-meta">
                        <span>{ord.sellerDisplayName}</span>
                        <span className="ws-status-chip">
                          {ord.status === "out_for_delivery" ? "Out for Delivery" : "Processing"}
                        </span>
                      </div>
                    </div>
                    <span className="orion-num">ETA: {ord.etaSummary}</span>
                  </div>
                ))}
              </>
            )}
          </section>

          {/* Physical Letters Slot */}
          <div className="ws-grid">
            <section className="ws-panel">
              <h3>
                <Sparkles size={15} />
                <span className="orion-num">Box 206 Letters ({mailbox.letters.length})</span>
              </h3>
              {mailbox.letters.map((letter) => (
                <button
                  key={letter.letterId}
                  type="button"
                  className={
                    letter.letterId === selectedLetterId
                      ? "ws-card ws-letter-item ws-letter-item--active"
                      : "ws-card ws-letter-item"
                  }
                  onClick={() => {
                    setSelectedLetterId(letter.letterId);
                    onReadLetter(letter.letterId);
                  }}
                >
                  <div>
                    {letter.anonymous && (
                      <span className="ws-letter-badge ws-letter-badge--anon">
                        Anonymous Envelope
                      </span>
                    )}
                    {letter.kind === "signed_crush" && (
                      <span className="ws-letter-badge ws-letter-badge--crush">
                        Handwritten Note
                      </span>
                    )}
                    <div>
                      <strong>{letter.read ? letter.subject : `● ${letter.subject}`}</strong>
                    </div>
                    <small className="orion-num">
                      {letter.envelopeLabel} · Day {letter.deliveredDay}
                    </small>
                  </div>
                </button>
              ))}
            </section>

            <section className="ws-panel">
              <h3>Opened Envelope</h3>
              {selectedLetter ? (
                <div className="ws-letter-body">
                  <div className="ws-letter-body__stamp">
                    <span>
                      {selectedLetter.anonymous
                        ? "UNMARKED ENVELOPE"
                        : selectedLetter.kind === "signed_crush"
                          ? "PERSONAL · ROOM 206"
                          : "CEDARWAY MAIL · BOX 206"}
                    </span>
                    <span className="orion-num">DAY {selectedLetter.deliveredDay}</span>
                  </div>
                  <h4>{selectedLetter.subject}</h4>
                  <div className="ws-letter-body__from">
                    <strong>From:</strong> {selectedLetter.senderLabel}
                  </div>
                  <p className="ws-letter-body__text">{selectedLetter.body}</p>
                  {selectedLetter.hintUrl && (
                    <div className="ws-letter-body__hint">
                      <strong>Mentioned address:</strong> <code>{selectedLetter.hintUrl}</code>
                    </div>
                  )}
                </div>
              ) : (
                <p className="ws-empty-note">Select an envelope on the left to open and read it.</p>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
