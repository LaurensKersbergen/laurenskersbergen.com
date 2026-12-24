"use client";

import Image from "next/image";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { MailIcon, SpinnerIcon } from "@kit/ui";
import { email as contact } from "@/lib/site";
import { subscribeAction, type SubscribeState } from "./subscribe-action";

/** The line under the field when an address could not be sent. */
const problems = {
  invalid: "That address doesn't look right.",
  busy: "Too many tries. Try again in an hour.",
  closed: "The newsletter isn't open yet. Nothing was sent.",
  failed: `That didn't work. Try later, or write to ${contact}.`,
};

/**
 * The address field, and what takes its place once an address is sent: where to look next, and for
 * which address, so a typo shows. Both sit in one grid cell (tiles.css), so the message comes in
 * exactly where the field was. The envelope, not a tick: nobody is subscribed until they press the
 * link in the email.
 *
 * It is a form the server answers (subscribe-action.ts), so it also works before the page's
 * JavaScript has loaded.
 */
function SubscribeField({ className, note }: { className?: string; note?: string }) {
  const id = useId();
  const [state, action, pending] = useActionState(subscribeAction, { email: "" });
  /* The answer someone went back from, to send another address. The next answer is a new one. */
  const [undone, setUndone] = useState<SubscribeState>();
  const input = useRef<HTMLInputElement>(null);
  const message = useRef<HTMLDivElement>(null);

  const { result, email } = state;
  const sent = result === "sent" && state !== undone;
  const problem = !pending && result && result !== "sent" ? problems[result] : undefined;

  /* The pressed button is gone once it's sent, so the focus moves on with the reader: to the
     message, which a screen reader then reads out, or back to an address that needs fixing. */
  useEffect(() => {
    if (state.result === "sent") message.current?.focus({ preventScroll: true });
    if (state.result === "invalid") input.current?.focus();
  }, [state]);
  useEffect(() => {
    if (undone) input.current?.select();
  }, [undone]);

  return (
    <div className={`subscribe${className ? ` ${className}` : ""}`}>
      <form
        action={action}
        className="subscribe__form"
        data-sent={sent || undefined}
        inert={sent}
        /* A second press while the first is on its way would send the address twice. */
        onSubmit={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <div className="subscribe-field" data-invalid={(!pending && result === "invalid") || undefined}>
          <label htmlFor={id} className="sr-only">
            Your email address
          </label>
          <input
            ref={input}
            id={id}
            type="email"
            name="email"
            defaultValue={email}
            required
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            placeholder="you@example.com"
            className="subscribe-field__input"
            aria-invalid={(!pending && result === "invalid") || undefined}
            aria-describedby={`${id}-note`}
          />
          <input type="text" name="leave_empty" autoComplete="off" tabIndex={-1} hidden />
          <button type="submit" className="subscribe-field__button" aria-disabled={pending || undefined}>
            <span className="subscribe-field__label">Subscribe</span>
            {pending && <SpinnerIcon size={16} className="subscribe-field__spinner" />}
          </button>
        </div>
        {/* One line under the field: the small print, or what went wrong in its place, so the
            line is always there and nothing below it moves. */}
        <p id={`${id}-note`} className="subscribe-note" data-problem={problem ? "" : undefined}>
          {problem ?? note}
        </p>
        <span className="sr-only" role="status">
          {pending ? "Sending" : problem}
        </span>
      </form>

      {sent && (
        <div ref={message} tabIndex={-1} role="group" aria-labelledby={`${id}-sent`} aria-describedby={`${id}-next`} className="subscribe-sent">
          <div className="subscribe-sent__box">
            <span className="subscribe-sent__icon" aria-hidden="true">
              <MailIcon size={18} />
            </span>
            <div className="subscribe-sent__words" id={`${id}-next`}>
              <p id={`${id}-sent`} className="subscribe-sent__title">
                Confirm in your inbox
              </p>
              <p className="subscribe-sent__text">{email}</p>
            </div>
            <button type="button" className="subscribe-sent__change" aria-label="Change the email address" onClick={() => setUndone(state)}>
              Change
            </button>
          </div>
          {/* An address already on the list gets no second email. Everyone reads this line, so it
              gives away nothing about who is on it. */}
          <p className="subscribe-note">No email? Check spam, or you&apos;re already subscribed.</p>
        </div>
      )}
    </div>
  );
}

/**
 * The field alone, for a narrow column: the homepage sketch's left side, where the sentence
 * before it says what you subscribe to, in the same type as the rest of the words.
 */
export function SubscribeInline() {
  return <SubscribeField className="subscribe-inline" />;
}

/**
 * The newsletter as a card for the foot of a page: who writes it and what you get, then the field
 * with the small print under it. Stacked and centred on phones; one row on wide screens, the words
 * on the left and the field against the card's right edge. No reader count: there is none yet.
 */
export function SubscribeCard() {
  return (
    <section aria-labelledby="subscribe-title" className="shell">
      <div className="subscribe-card" data-reveal>
        <div className="subscribe-card__intro">
          <Image src="/images/laurens-portrait.webp" alt="" width={1254} height={1254} sizes="56px" className="subscribe-card__portrait" />
          <div className="subscribe-card__words">
            <h2 id="subscribe-title" className="subscribe-card__title">
              Notes on building with AI
            </h2>
            <p className="subscribe-card__text">What I learn shipping AI products, at Miro and on my own.</p>
          </div>
        </div>
        <SubscribeField className="subscribe-card__form" note="Free. Unsubscribe anytime." />
      </div>
    </section>
  );
}
