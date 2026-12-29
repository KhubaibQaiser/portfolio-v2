"use client";
import Image from "next/image";
import { icons } from "./icons";
import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";
import { AssistantMarkdown } from "@/components/chat/assistant-markdown";
import { chatTransport, ChatRateLimitError } from "@/components/chat/chat-transport";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";
import { agents } from "./data";

export default function StudioChat({
  active,
  name,
  guide,
}: {
  active: boolean;
  name: string;
  guide?: number;
}) {
  const pinned = useRef(true);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [input, setInput] = useState(""),
    [cooldown, setCooldown] = useState(0);
  const { messages, sendMessage, status, error, stop } = useChat({
    transport: chatTransport,
    onError(e) {
      if (e instanceof ChatRateLimitError) setCooldown(e.retryAfterSeconds);
      capturePortfolioEvent(PortfolioEvents.chatClientError, {
        rate_limit: e instanceof ChatRateLimitError,
      });
    },
  });
  const busy = status === "streaming" || status === "submitted",
    log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    capturePortfolioEvent(PortfolioEvents.chatOpened);
    return () => {
      window.speechSynthesis?.cancel();
      setSpeaking(null);
      capturePortfolioEvent(PortfolioEvents.chatClosed);
    };
  }, [active]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  useEffect(() => {
    if (log.current && messages.length && pinned.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [messages, active]);
  function ask(text: string) {
    if (busy || cooldown || !text.trim()) return;
    pinned.current = true;
    void sendMessage({ text: text.trim() });
    setInput("");
    capturePortfolioEvent(PortfolioEvents.chatMessageSent, {
      length_bucket: text.length <= 60 ? "short" : text.length <= 180 ? "medium" : "long",
    });
  }
  return (
    <>
      <div
        className="chatlog"
        ref={log}
        onScroll={(event) => {
          const el = event.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
        }}
      >
        {messages.length === 0 && (
          <p>Ask {name}’s AI assistant about projects, experience or working together.</p>
        )}
        <div role="log" aria-label="Conversation">
          {messages.map((msg) => {
            const text = msg.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
            return (
              <div key={msg.id} className={"message " + msg.role}>
                {msg.role === "user" ? text : <AssistantMarkdown content={text} />}
                {msg.role === "assistant" &&
                  text &&
                  !busy &&
                  typeof window !== "undefined" &&
                  "speechSynthesis" in window && (
                    <button
                      onClick={(event) => {
                        speechSynthesis.cancel();
                        if (speaking === msg.id) {
                          setSpeaking(null);
                          return;
                        }
                        setSpeaking(msg.id);
                        const reply =
                          event.currentTarget.parentElement?.querySelector<HTMLElement>(
                            ".chat-md",
                          );
                        const voice = new SpeechSynthesisUtterance(
                          reply?.innerText ?? text,
                        );
                        voice.onend = voice.onerror = () =>
                          setSpeaking((id) => (id === msg.id ? null : id));
                        voice.lang = "en-US";
                        speechSynthesis.speak(voice);
                      }}
                    >
                      {speaking === msg.id ? "Stop reading" : "Read aloud"}
                    </button>
                  )}
              </div>
            );
          })}
          {busy && <small>Responding…</small>}
        </div>
        {error && (
          <p role="alert">
            {cooldown
              ? "Please wait " + cooldown + " seconds before retrying."
              : "The assistant could not respond. Try again or use Get in touch."}
          </p>
        )}
        {!busy && (messages.length === 0 || guide !== undefined) && (
          <div className="starters">
            {agents.map(
              ([agent, icon, q], i) =>
                (guide === undefined || guide === i) && (
                  <button disabled={!!cooldown} onClick={() => ask(q)} key={agent}>
                    <Image width={22} height={22} unoptimized src={icons[icon]!} alt="" />
                    {q}
                  </button>
                ),
            )}
          </div>
        )}
      </div>
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <input
          aria-label="Question"
          placeholder="Ask about my work…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
        />
        {busy ? (
          <button type="button" onClick={() => void stop()}>
            Stop
          </button>
        ) : (
          <button className="primary" disabled={!input.trim() || !!cooldown}>
            Ask
          </button>
        )}
      </form>
    </>
  );
}
