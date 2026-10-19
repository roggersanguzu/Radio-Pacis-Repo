"use client";

import { useEffect, useRef, useState } from "react";
import { WhatsAppIcon } from "./icons";

const stationNumbers = [
  { station: "Arua", number: "+256 755-348-283", whatsapp: "256755348283" },
  { station: "Nebbi", number: "+256 788-956-494", whatsapp: "256788956494" },
  { station: "Moyo", number: "+256 787-879-385", whatsapp: "256787879385" },
  { station: "Gulu", number: "+256 776-342-998", whatsapp: "256776342998" },
] as const;

export function WhatsAppButton({ number }: { number: string }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const message = encodeURIComponent(
    "Hello Radio Pacis studio, I am listening to the broadcast and would like to join the conversation.",
  );

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (
        event instanceof MouseEvent &&
        !wrapperRef.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div
      className={`whatsapp-picker ${open ? "is-open" : ""}`}
      ref={wrapperRef}
      data-default-studio={number.replace(/\D/g, "")}
    >
      <div
        className="whatsapp-station-card"
        id="whatsapp-station-card"
        role="dialog"
        aria-label="Choose a Radio Pacis station"
        aria-hidden={!open}
      >
        <header>
          <span>
            <WhatsAppIcon />
          </span>
          <div>
            <small>Radio Pacis WhatsApp</small>
            <strong>Select your station</strong>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close station selector"
          >
            ×
          </button>
        </header>
        <p>
          WhatsApp will open only after you select the Radio Pacis branch you
          want to message.
        </p>
        <div className="whatsapp-station-list">
          {stationNumbers.map((item) => (
            <a
              href={`https://wa.me/${item.whatsapp}?text=${message}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              key={item.station}
            >
              <i aria-hidden="true">{item.station.slice(0, 1)}</i>
              <span>
                <strong>{item.station}</strong>
                <small>{item.number}</small>
              </span>
              <b aria-hidden="true">→</b>
            </a>
          ))}
        </div>
      </div>
      <button
        className="whatsapp-float whatsapp-glass"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="whatsapp-station-card"
        aria-label={
          open
            ? "Close Radio Pacis WhatsApp station selector"
            : "Choose a Radio Pacis station on WhatsApp"
        }
      >
        <i className="whatsapp-status" aria-hidden="true" />
        <WhatsAppIcon />
        <span>
          Message the studio<small>Choose a station</small>
        </span>
      </button>
    </div>
  );
}
