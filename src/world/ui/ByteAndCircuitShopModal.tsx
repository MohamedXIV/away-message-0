import { useState } from "react";
import { Clock, Cpu, ShoppingBag, X } from "lucide-react";

import { getByteAndCircuitShopStatus } from "../../computer/courierAndMailbox";
import {
  HARDWARE_CATALOG,
  type HardwareCatalogPart,
  type HardwareSlotKind,
} from "../../computer/hardwareSystem";

export interface ByteAndCircuitShopModalProps {
  readonly currentGameMinute: number;
  readonly cashCents: number;
  readonly onBuyPartInPerson: (part: HardwareCatalogPart) => void;
  readonly onClose: () => void;
}

type ShopTab = "all" | "ram" | "network" | "storage" | "cpu_board" | "monitors" | "discs";

function formatDollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function matchesTab(slotKind: HardwareSlotKind, tab: ShopTab): boolean {
  if (tab === "all") return true;
  if (tab === "ram") return slotKind === "ram";
  if (tab === "network") return slotKind === "network";
  if (tab === "storage") return slotKind === "storage" || slotKind === "optical";
  if (tab === "cpu_board") return slotKind === "cpu" || slotKind === "motherboard" || slotKind === "sound";
  if (tab === "monitors") return slotKind === "monitor";
  if (tab === "discs") return slotKind === "os_disc" || slotKind === "media_disc";
  return true;
}

export function ByteAndCircuitShopModal({
  currentGameMinute,
  cashCents,
  onBuyPartInPerson,
  onClose,
}: ByteAndCircuitShopModalProps) {
  const [purchaseNotice, setPurchaseNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ShopTab>("all");
  const status = getByteAndCircuitShopStatus(currentGameMinute);
  const allShopParts = HARDWARE_CATALOG.filter((p) => p.inPhysicalShop);
  const shopParts = allShopParts.filter((p) => matchesTab(p.slotKind, activeTab));

  return (
    <div
      className="world-station-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Alderbrook Byte and Circuit Physical Computer Shop"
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
              <ShoppingBag size={18} />
              <span>Alderbrook Byte &amp; Circuit — Walk-In PC Shop (Alder Ave.)</span>
            </h2>
            <small className="orion-num">
              Walk-in hardware counter · Wallet: <strong>{formatDollars(cashCents)}</strong> ·{" "}
              {status.hoursText}
            </small>
          </div>
          <button type="button" className="ws-btn" onClick={onClose}>
            <X size={14} />
            <span>Leave Shop</span>
          </button>
        </header>

        <div className="world-station-modal__body">
          <div className={status.isOpen ? "ws-banner ws-banner--ok" : "ws-banner ws-banner--warn"}>
            <span>
              <Clock size={14} className="ws-inline-ico" />
              <strong>{status.label}</strong>
              {status.isOpen
                ? " — Take parts straight back to your Room 206 PC Tower Workbench (no courier wait!)."
                : " — Come back Monday through Saturday between 10:00 and 20:00, or order online on TechMart/BidBay for next business-day delivery."}
            </span>
          </div>

          {purchaseNotice && (
            <div className="ws-banner ws-banner--ok">
              <span>{purchaseNotice}</span>
            </div>
          )}

          <div className="ws-tabs" role="tablist" aria-label="Shop Hardware Categories">
            {(
              [
                ["all", `All (${allShopParts.length})`],
                ["ram", "RAM"],
                ["network", "Network"],
                ["storage", "Storage & CD"],
                ["cpu_board", "CPU & Board"],
                ["monitors", "Monitors"],
                ["discs", "OS Discs"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={activeTab === id ? "ws-tab ws-tab--active" : "ws-tab"}
                onClick={() => setActiveTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="ws-shop-grid">
            {shopParts.map((part) => (
              <div key={part.partId} className="ws-shop-card">
                <div className="ws-shop-card__top">
                  <strong>
                    <Cpu size={13} className="ws-inline-ico" />
                    {part.displayName}
                  </strong>
                  <span className="ws-shop-price orion-num">
                    {formatDollars(part.retailPriceCents)}
                  </span>
                </div>
                <small className="ws-shop-spec">{part.shortSpec}</small>
                <p>{part.description}</p>
                <button
                  type="button"
                  className="ws-btn ws-btn--accent"
                  disabled={!status.isOpen || cashCents < part.retailPriceCents}
                  onClick={() => {
                    onBuyPartInPerson(part);
                    setPurchaseNotice(
                      `Purchased ${part.displayName} in person! Carry it back to Room 206 and open the PC Tower Workbench (with PC powered off) to install.`,
                    );
                  }}
                >
                  {!status.isOpen
                    ? "Shop Closed"
                    : cashCents < part.retailPriceCents
                      ? "Insufficient Cash"
                      : `Buy Over Counter (${formatDollars(part.retailPriceCents)})`}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
