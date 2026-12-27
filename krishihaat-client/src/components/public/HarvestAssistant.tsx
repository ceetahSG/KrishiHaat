"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bot, LoaderCircle, MapPin, Send, Sprout } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { apiFetch, isApiError, publicFetch } from "@/lib/api-client";
import { buildLoginHref, formatDate, formatKg, formatTaka } from "@/lib/format";
import { isRole } from "@/lib/constants";
import type { AiChatResponse, PublicBatchListResponse } from "@/types";

type Message = {
  id: number;
  role: "buyer" | "assistant";
  text: string;
};

const PROMPTS = [
  "Find mangoes from Rajshahi",
  "What can I pre-order this week?",
  "Which harvest has the lowest minimum?",
];

export function HarvestAssistant() {
  const { data: session, isPending: sessionPending } = useSession();
  const user = session?.user ?? null;
  const role = isRole(user?.role) ? user.role : null;
  const isBuyer = role === "user";
  const [message, setMessage] = React.useState("");
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [liveBatches, setLiveBatches] = React.useState<PublicBatchListResponse["batches"]>([]);
  const [catalogueError, setCatalogueError] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const [retryMessage, setRetryMessage] = React.useState("");
  const logRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    publicFetch<PublicBatchListResponse>("/api/batches?inStock=true&sort=harvestDate-asc&limit=3", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => setLiveBatches(response.batches))
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setCatalogueError(
          isApiError(cause) ? cause.message : "Live harvests could not be loaded.",
        );
      });
    return () => controller.abort();
  }, []);

  React.useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  async function sendMessage(text = message, retry = false) {
    const value = text.trim();
    if (!value || value.length > 500 || pending || !isBuyer) return;
    if (!retry) {
      setMessages((items) => [...items, { id: Date.now(), role: "buyer", text: value }]);
      setMessage("");
      setRetryMessage(value);
    }
    setPending(true);
    setError("");
    try {
      const response = await apiFetch<AiChatResponse>("/api/ai/chat", {
        method: "POST",
        body: { message: value },
      });
      setMessages((items) => [
        ...items,
        { id: Date.now() + 1, role: "assistant", text: response.reply },
      ]);
      setRetryMessage("");
    } catch (cause) {
      const textError = isApiError(cause)
        ? cause.message
        : "The assistant couldn't reply. Check your connection and try again.";
      setError(textError);
      toast.error("The assistant couldn't reply", { description: textError });
    } finally {
      setPending(false);
      inputRef.current?.focus();
    }
  }

  if (sessionPending) {
    return (
      <section className="section">
        <div className="container assistant-loading" aria-label="Checking your account">
          <div className="skeleton-block assistant-loading__intro" />
          <div className="skeleton-block assistant-loading__chat" />
        </div>
      </section>
    );
  }

  return (
    <section className="section assistant-page">
      <div className="container">
        <div className="assistant-layout">
          <aside className="assistant-intro">
            <p className="eyebrow eyebrow--light">Harvest Assistant</p>
            <h1>Ask what&apos;s growing and what&apos;s open.</h1>
            <p>
              Ask about crops, districts, dates or kilograms. Replies use
              currently open KrishiHaat batches.
            </p>
            <div className="assistant-prompts">
              <p>Try asking</p>
              {PROMPTS.map((prompt) => (
                <button
                  type="button"
                  key={prompt}
                  onClick={() => {
                    setMessage(prompt);
                    inputRef.current?.focus();
                  }}
                  disabled={!isBuyer}
                >
                  {prompt} <ArrowRight className="icon" aria-hidden="true" />
                </button>
              ))}
            </div>
            {!isBuyer ? (
              <div className="assistant-access" role="note">
                <strong>The assistant is for buyer accounts.</strong>
                <span>Sign in as a buyer to ask about live harvests.</span>
                {role === null ? (
                  <Link className="btn btn--primary" href={buildLoginHref("/assistant")}>Login</Link>
                ) : (
                  <Link className="btn btn--outline-light" href="/batches">Browse harvests</Link>
                )}
              </div>
            ) : null}
          </aside>

          <div className="assistant-workspace">
            <section className="assistant-chat" aria-label="Harvest Assistant conversation">
              <header className="assistant-chat__head">
                <span className="assistant-chat__mark"><Bot className="icon" aria-hidden="true" /></span>
                <div>
                  <h2>Harvest Assistant</h2>
                  <p>{isBuyer ? "Answers based on live open batches" : "Buyer sign-in required"}</p>
                </div>
                <span className="assistant-live"><span aria-hidden="true" />Live catalogue</span>
              </header>
              <div className="assistant-chat__log" ref={logRef} role="log" aria-label="Conversation messages" aria-live="polite" aria-relevant="additions">
                {messages.length === 0 ? (
                  <div className="assistant-welcome">
                    <span className="assistant-welcome__icon" aria-hidden="true"><Sprout className="icon" /></span>
                    <h3>Start with a crop or a place.</h3>
                    <p>For example, ask which harvests are listed in your district.</p>
                  </div>
                ) : messages.map((item) => (
                  <article className={`assistant-message assistant-message--${item.role}`} key={item.id}>
                    <span className="assistant-message__who">{item.role === "buyer" ? "You" : "Harvest Assistant"}</span>
                    <p>{item.text}</p>
                  </article>
                ))}
                {pending ? (
                  <div className="assistant-typing" role="status">
                    <LoaderCircle className="icon animate-spin" aria-hidden="true" />
                    Checking the live harvest list…
                  </div>
                ) : null}
                {error ? (
                  <div className="alert alert--warn assistant-error" role="alert">
                    <div className="alert__body">
                      <strong className="alert__title">The reply did not come through.</strong>
                      <p>{error}</p>
                      {retryMessage ? <button className="text-link" type="button" onClick={() => void sendMessage(retryMessage, true)}>Try again</button> : null}
                    </div>
                  </div>
                ) : null}
              </div>
              <form className="assistant-composer" onSubmit={(event) => {
                event.preventDefault();
                void sendMessage();
              }}>
                <label className="sr-only" htmlFor="assistant-message">Your question</label>
                <textarea
                  id="assistant-message"
                  ref={inputRef}
                  className="textarea"
                  rows={2}
                  maxLength={500}
                  placeholder={isBuyer ? "Ask about open harvests…" : "Sign in as a buyer to ask a question"}
                  value={message}
                  disabled={!isBuyer || pending}
                  onChange={(event) => setMessage(event.currentTarget.value)}
                  aria-describedby="assistant-message-hint"
                />
                <div className="assistant-composer__foot">
                  <span id="assistant-message-hint">{message.length}/500 · Answers are based on current listings.</span>
                  <Button type="submit" variant="primary" disabled={!isBuyer || !message.trim() || pending} aria-label="Send question">
                    Send <Send className="icon" aria-hidden="true" />
                  </Button>
                </div>
              </form>
            </section>

            <aside className="assistant-catalogue" aria-labelledby="assistant-catalogue-title">
              <div className="assistant-catalogue__head">
                <div>
                  <p className="eyebrow">From the catalogue</p>
                  <h2 id="assistant-catalogue-title">Live open harvests</h2>
                </div>
                <Link href="/batches" aria-label="Browse all open harvests"><ArrowRight className="icon" aria-hidden="true" /></Link>
              </div>
              {catalogueError ? (
                <p className="assistant-catalogue__error" role="status">{catalogueError}</p>
              ) : liveBatches.length ? (
                <ul className="assistant-batch-list">
                  {liveBatches.map((batch) => (
                    <li key={batch._id}>
                      <Link className="assistant-batch" href={`/batches/${batch._id}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={batch.image} alt="" loading="lazy" />
                        <span className="assistant-batch__body">
                          <strong>{batch.title}</strong>
                          <span><MapPin className="icon" aria-hidden="true" />{batch.district} · {batch.farmName}</span>
                          <span>{formatDate(batch.harvestDate)} · {formatKg(batch.availableKg)} left</span>
                        </span>
                        <span className="assistant-batch__price">{formatTaka(batch.pricePerKg)} / kg</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="assistant-catalogue__empty">No in-stock harvests are listed right now.</p>
              )}
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
