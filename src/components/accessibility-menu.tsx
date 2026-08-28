"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon, WheelchairIcon } from "./icons";

type TextSize =
  | "default"
  | "plus10"
  | "plus20"
  | "plus30"
  | "plus40"
  | "plus50";
type Preferences = {
  text: TextSize;
  contrast: boolean;
  font: boolean;
  links: boolean;
  motion: boolean;
  spacing: boolean;
  focus: boolean;
};

const storageKey = "radio-pacis-accessibility";
const defaults: Preferences = {
  text: "default",
  contrast: false,
  font: false,
  links: false,
  motion: false,
  spacing: false,
  focus: false,
};

const dataAttributes: Record<Exclude<keyof Preferences, "text">, string> = {
  contrast: "data-a11y-contrast",
  font: "data-a11y-font",
  links: "data-a11y-links",
  motion: "data-a11y-motion",
  spacing: "data-a11y-spacing",
  focus: "data-a11y-focus",
};

function applyPreferences(preferences: Preferences) {
  const root = document.documentElement;
  root.setAttribute("data-a11y-text", preferences.text);
  Object.entries(dataAttributes).forEach(([key, attribute]) => {
    if (preferences[key as keyof typeof dataAttributes])
      root.setAttribute(attribute, "true");
    else root.removeAttribute(attribute);
  });
}

const options: Array<{
  key: Exclude<keyof Preferences, "text">;
  label: string;
  description: string;
}> = [
  {
    key: "contrast",
    label: "High contrast",
    description: "Sharper colours and clearer boundaries",
  },
  {
    key: "font",
    label: "Dyslexia-friendly type",
    description: "Use a simple, highly legible sans-serif font",
  },
  {
    key: "links",
    label: "Emphasise links",
    description: "Underline links in page content",
  },
  {
    key: "spacing",
    label: "Text spacing",
    description: "Add room between letters, words and lines",
  },
  {
    key: "focus",
    label: "Strong focus",
    description: "Make keyboard focus easier to follow",
  },
  {
    key: "motion",
    label: "Reduce motion",
    description: "Limit animation and moving backgrounds",
  },
];

export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = JSON.parse(
          localStorage.getItem(storageKey) || "{}",
        ) as Partial<Preferences>;
        const next = { ...defaults, ...stored };
        setPreferences(next);
        applyPreferences(next);
      } catch {
        applyPreferences(defaults);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node))
        setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        menuRef.current?.querySelector(".accessibility-panel.is-open")
      ) {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  function save(next: Preferences) {
    setPreferences(next);
    applyPreferences(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  }

  function closeAndRestoreFocus() {
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  const adjusted =
    preferences.text !== "default" ||
    Object.entries(preferences).some(([key, value]) => key !== "text" && value);

  return (
    <div className="accessibility-menu" ref={menuRef}>
      <button
        className={`icon-button accessibility-trigger ${adjusted ? "is-adjusted" : ""}`}
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Open accessibility and inclusivity options"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="accessibility-panel"
      >
        <WheelchairIcon />
        <b className="accessibility-trigger-label">Inclusion</b>
        {adjusted && (
          <span className="accessibility-adjusted-dot" aria-hidden="true" />
        )}
      </button>

      <section
        id="accessibility-panel"
        className={`accessibility-panel ${open ? "is-open" : ""}`}
        aria-labelledby="accessibility-title"
        aria-hidden={!open}
        role="dialog"
      >
        <header>
          <div className="accessibility-title-icon" aria-hidden="true">
            <WheelchairIcon />
          </div>
          <div>
            <span>Inclusive listening</span>
            <h2 id="accessibility-title">Make Pacis yours</h2>
          </div>
          <button
            type="button"
            onClick={closeAndRestoreFocus}
            aria-label="Close accessibility options"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="accessibility-panel-body">
          <fieldset className="accessibility-text-size">
            <legend>Text size</legend>
            <div>
              {(
                [
                  "default",
                  "plus10",
                  "plus20",
                  "plus30",
                  "plus40",
                  "plus50",
                ] as TextSize[]
              ).map((size, index) => (
                <button
                  type="button"
                  className={preferences.text === size ? "active" : ""}
                  onClick={() => save({ ...preferences, text: size })}
                  aria-pressed={preferences.text === size}
                  key={size}
                >
                  <b style={{ fontSize: `${1 + index * 0.18}em` }}>A</b>
                  <span>{size === "default" ? "100%" : `+${index * 10}%`}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="accessibility-options">
            {options.map((option) => (
              <label key={option.key}>
                <span>
                  <strong>{option.label}</strong>
                  <small>{option.description}</small>
                </span>
                <input
                  type="checkbox"
                  checked={preferences[option.key]}
                  onChange={() =>
                    save({
                      ...preferences,
                      [option.key]: !preferences[option.key],
                    })
                  }
                />
                <i aria-hidden="true" />
              </label>
            ))}
          </div>
        </div>

        <footer>
          <button
            type="button"
            onClick={() => save(defaults)}
            disabled={!adjusted}
          >
            Reset settings
          </button>
          <span>Saved on this device</span>
        </footer>
      </section>
    </div>
  );
}
