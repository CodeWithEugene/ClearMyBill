"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

type ChatLink = { label: string; href: string };
type Msg = { role: "user" | "assistant"; content: string; links?: ChatLink[] };

const STORE = "cmb-chat";
const SUGGESTIONS = ["Where does my money go?", "How do I start a fundraiser?", "Is this real money?"];

/** Only same-site paths and https URLs: a link from the API must never run script (javascript:, data:). */
function safeHref(href: unknown): string | null {
  if (typeof href !== "string") return null;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  try { return new URL(href).protocol === "https:" ? href : null; } catch { return null; }
}

class ApiError extends Error {}
function errorText(status: number) {
  if (status === 429) return "Too many questions, try again later.";
  if (status === 404) return "The assistant is starting up, please try again shortly.";
  return "The assistant couldn't answer just now. Please try again.";
}

export function ChatAssistant() {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [msgs, setMsgs] = useState<Msg[] | null>(null); // null until loaded from sessionStorage on first open
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [failed, setFailed] = useState(""); // question that got no answer, offered for retry

  useEffect(() => {
    if (msgs === null) return;
    try { sessionStorage.setItem(STORE, JSON.stringify(msgs)); } catch {}
  }, [msgs]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy, error]);

  const open = () => {
    if (msgs === null) {
      let saved: Msg[] = [];
      try { saved = JSON.parse(sessionStorage.getItem(STORE) || "[]"); } catch {}
      setMsgs(Array.isArray(saved) ? saved : []);
    }
    ref.current?.showModal();
    input.current?.focus();
  };

  // Other parts of the site (e.g. "Ask about this bill") open the chat with a suggested question.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const q = (e as CustomEvent<{ question?: string }>).detail?.question;
      open();
      if (q) setDraft(q);
    };
    window.addEventListener("cmb-chat-open", onOpen);
    return () => window.removeEventListener("cmb-chat-open", onOpen);
  });

  async function send(text: string) {
    const history = msgs ?? [];
    const content = text.trim();
    if (!content || busy) return;
    const next: Msg[] = [...history, { role: "user", content }];
    setMsgs(next);
    setDraft("");
    setError("");
    setFailed("");
    setBusy(true);
    const path = location.pathname;
    const billId = path.match(/^\/b\/([^/]+)/)?.[1];
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-12).map(({ role, content }) => ({ role, content })), page: path, ...(billId && { billId }) }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new ApiError(errorText(res.status));
      const data = await res.json();
      if (typeof data?.answer !== "string") throw new ApiError(errorText(502));
      const links = (Array.isArray(data.links) ? data.links : [])
        .map((l: ChatLink) => ({ label: String(l?.label ?? ""), href: safeHref(l?.href) }))
        .filter((l: { label: string; href: string | null }): l is ChatLink => !!l.label && !!l.href);
      setMsgs([...next, { role: "assistant", content: data.answer, links }]);
    } catch (e) {
      setMsgs(history); // drop the unanswered question so retries don't stack duplicates
      setFailed(content);
      setError(e instanceof ApiError ? e.message : "We couldn't reach the assistant. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }


  const onSubmit = (e: FormEvent) => { e.preventDefault(); send(draft); };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault();
    if (e.nativeEvent.isComposing || e.keyCode === 229) return; // IME confirming a character, not sending
    e.currentTarget.form?.requestSubmit();
  };
  const close = () => ref.current?.close();
  const clear = () => { setMsgs([]); setError(""); setFailed(""); input.current?.focus(); };

  const list = msgs ?? [];
  return (
    <>
      <button type="button" className="ft-btn ft-btn-chat" aria-label="Ask the ClearMyBill assistant" aria-haspopup="dialog" onClick={open}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12Z" />
          <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth="3" />
        </svg>
      </button>
      <dialog ref={ref} className="ft-panel ft-chat" aria-labelledby="chat-title" {...{ closedby: "any" }}>
        <div className="ft-head">
          <h2 id="chat-title" className="ft-title">Ask ClearMyBill</h2>
          {list.length > 0 && <button type="button" className="ft-text-btn" onClick={clear}>Clear chat</button>}
          <form method="dialog"><button className="ft-close" aria-label="Close the assistant">✕</button></form>
        </div>
        <div className="ft-log-wrap">
          <div role="log" aria-label="Conversation" className="ft-log">
            {list.length === 0 && (
              <div className="ft-greet">
                <p>Hi! I can explain how ClearMyBill works, where donations go, and how to start a fundraiser.</p>
                <ul className="ft-suggest">
                  {SUGGESTIONS.map((q) => (
                    <li key={q}><button type="button" className="ft-chip" onClick={() => send(q)}>{q}</button></li>
                  ))}
                </ul>
              </div>
            )}
            {list.map((m, i) => (
              <div key={i} className={`ft-msg ft-msg-${m.role}`}>
                <span className="visually-hidden">{m.role === "user" ? "You said:" : "Assistant:"}</span>
                <p>{m.content}</p>
                {m.links && m.links.length > 0 && (
                  <ul className="ft-links">
                    {m.links.map((l) => (
                      <li key={l.href + l.label}>
                        {l.href.startsWith("/")
                          ? <Link href={l.href} className="ft-chip" onClick={close}>{l.label}</Link>
                          : <a href={l.href} className="ft-chip" target="_blank" rel="noopener noreferrer">{l.label}</a>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {busy && <div className="ft-msg ft-msg-assistant ft-typing"><span className="visually-hidden">Assistant is typing</span><i /><i /><i /></div>}
            {error && (
              <div className="ft-error" role="alert">
                <p>{error}</p>
                {failed && <button type="button" className="ft-text-btn" onClick={() => send(failed)}>Try again</button>}
              </div>
            )}
            <div ref={end} />
          </div>
        </div>
        <form className="ft-compose" onSubmit={onSubmit}>
          <label htmlFor="chat-input" className="visually-hidden">Your question</label>
          <textarea
            id="chat-input" ref={input} className="ft-input" rows={1} maxLength={2000}
            placeholder="Ask a question…" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown}
            aria-describedby="chat-note"
          />
          <button type="submit" className="ft-send" disabled={busy || !draft.trim()} aria-label="Send">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
          <p id="chat-note" className="ft-note">Answers come from AI and may be wrong. We will never ask for your keys or seed phrase.</p>
        </form>
      </dialog>
    </>
  );
}
