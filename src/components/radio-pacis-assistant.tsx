"use client";

import Image from "next/image";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { ArrowRight, CloseIcon } from "./icons";
import { useI18n } from "@/components/i18n-provider";

type Source = { title: string; url: string };
type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

const welcomeMessages: Message[] = [
  {
    id: "welcome-lugbara",
    role: "assistant",
    content: "Maru Anguzu i, ma Radio Pacis AI-Assistant ni",
  },
  {
    id: "welcome-help",
    role: "assistant",
    content:
      "How can I help you today? Ask me about Radio Pacis, our programmes, frequencies, news, Arua, or the world around us.",
  },
];

const suggestions = [
  "How do I listen live?",
  "What is on Radio Pacis?",
  "Tell me about Arua",
];

export function RadioPacisAssistant() {
  const { dictionary: t } = useI18n();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(welcomeMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onEscape(event: globalThis.KeyboardEvent) {
      if (
        event.key === "Escape" &&
        document.querySelector(".pacis-assistant-panel.is-open")
      )
        closeChat();
    }
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, []);

  useEffect(() => {
    if (open) window.requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  function closeChat() {
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  async function ask(question: string) {
    const content = question.trim();
    if (!content || sending) return;
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft("");
    setSending(true);

    try {
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content: message }) => ({
            role,
            content: message,
          })),
          locale: document.documentElement.lang || "en",
        }),
      });
      const data = (await response.json()) as {
        answer?: string;
        error?: string;
        sources?: Source[];
      };
      if (!response.ok || !data.answer)
        throw new Error(data.error || "The assistant did not respond.");
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.answer!,
          sources: data.sources,
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "I could not answer just now. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(draft);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void ask(draft);
    }
  }

  return (
    <div className="pacis-assistant">
      <button
        className={`pacis-assistant-trigger ${open ? "is-open" : ""}`}
        type="button"
        ref={triggerRef}
        onClick={() => setOpen((current) => !current)}
        aria-label={
          open ? "Close Radio Pacis Assistant" : "Open Radio Pacis Assistant"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="radio-pacis-assistant-panel"
      >
        {open ? (
          <CloseIcon />
        ) : (
          <Image
            src="/brand/radio-pacis-favicon.png"
            alt=""
            width={58}
            height={58}
          />
        )}
        {!open && <span aria-hidden="true">AI</span>}
      </button>

      <section
        id="radio-pacis-assistant-panel"
        className={`pacis-assistant-panel ${open ? "is-open" : ""}`}
        role="dialog"
        aria-modal="false"
        aria-labelledby="pacis-assistant-title"
        aria-hidden={!open}
      >
        <header>
          <div className="pacis-assistant-avatar">
            <Image
              src="/brand/radio-pacis-favicon.png"
              alt=""
              width={52}
              height={52}
            />
          </div>
          <div>
            <span>
              <i /> {t.assistant.online}
            </span>
            <h2 id="pacis-assistant-title">{t.assistant.name}</h2>
            <small>Peace of Christ for all</small>
          </div>
          <button
            type="button"
            onClick={closeChat}
            aria-label="Close assistant"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="pacis-assistant-context">
          <span>AI guide</span>
          <p>Radio Pacis, Arua, West Nile and current world context</p>
        </div>

        <div
          className="pacis-assistant-messages"
          ref={transcriptRef}
          aria-live="polite"
          aria-busy={sending}
        >
          {messages.map((message) => (
            <article className={message.role} key={message.id}>
              {message.role === "assistant" && (
                <Image
                  src="/brand/radio-pacis-favicon.png"
                  alt=""
                  width={28}
                  height={28}
                />
              )}
              <div>
                <p>{message.content}</p>
                {!!message.sources?.length && (
                  <footer>
                    <span>Sources</span>
                    {message.sources.map((source) => (
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                        key={source.url}
                      >
                        {source.title}
                      </a>
                    ))}
                  </footer>
                )}
              </div>
            </article>
          ))}
          {sending && (
            <article className="assistant">
              <Image
                src="/brand/radio-pacis-favicon.png"
                alt=""
                width={28}
                height={28}
              />
              <div
                className="assistant-typing"
                aria-label={t.assistant.thinking}
              >
                <i />
                <i />
                <i />
              </div>
            </article>
          )}
        </div>

        {messages.length === welcomeMessages.length && (
          <div className="pacis-assistant-suggestions">
            {suggestions.map((suggestion) => (
              <button
                type="button"
                onClick={() => void ask(suggestion)}
                key={suggestion}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submit}>
          <label className="sr-only" htmlFor="pacis-assistant-message">
            Ask Radio Pacis Assistant
          </label>
          <textarea
            id="pacis-assistant-message"
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value.slice(0, 1500))}
            onKeyDown={handleKeyDown}
            placeholder={t.assistant.placeholder}
            rows={1}
            disabled={sending}
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label={t.assistant.send}
          >
            <ArrowRight />
          </button>
        </form>
        <div className="pacis-assistant-note">
          <button
            type="button"
            onClick={() => setMessages(welcomeMessages)}
            disabled={messages.length === welcomeMessages.length}
          >
            New chat
          </button>
          <span>AI can make mistakes. Check important information.</span>
        </div>
      </section>
    </div>
  );
}
