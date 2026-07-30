"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "./icons";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallAppButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches);
  const [message, setMessage] = useState(() => typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches
    ? "Radio Pacis is installed on this device."
    : "Install for faster access to live radio.");

  useEffect(() => {
    const capture = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
      setMessage("Radio Pacis is ready to install.");
    };
    const confirmInstall = () => {
      setInstalled(true);
      setPrompt(null);
      setMessage("Radio Pacis was installed successfully.");
    };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", confirmInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", confirmInstall);
    };
  }, []);

  async function install() {
    if (!prompt) {
      setMessage("Use your browser menu and choose “Install app” or “Add to Home Screen”.");
      return;
    }
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === "accepted") setMessage("Finishing installation…");
    else setMessage("Installation was cancelled. You can try again anytime.");
    setPrompt(null);
  }

  return <div className="install-app-control">
    <button className="button button-primary" type="button" onClick={install} disabled={installed}>
      {installed ? "App installed" : "Install Radio Pacis"}
      {!installed && <ArrowRight />}
    </button>
    <p aria-live="polite">{message}</p>
  </div>;
}
