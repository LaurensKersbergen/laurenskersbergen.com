"use client";

import Image from "next/image";
import { useId, useState, type FormEvent } from "react";

/*
 * TODO(Laurens): not connected to a newsletter yet. Until it is, the form keeps the address to
 * itself and says so, rather than pretending someone was subscribed.
 */
function SubscribeField({ className, note }: { className?: string; note?: string }) {
  const id = useId();
  const [sent, setSent] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <form onSubmit={submit} className={className}>
      <div className="subscribe-field">
        <label htmlFor={id} className="sr-only">
          Your email address
        </label>
        <input id={id} type="email" name="email" required autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send" placeholder="you@example.com" className="subscribe-field__input" />
        <button type="submit" className="subscribe-field__button">
          Subscribe
        </button>
      </div>
      {/* One line under the field: the small print, which the answer replaces once sent, so
          the line is always there and nothing below it moves. */}
      <p className="subscribe-note" role="status">
        {sent ? "The newsletter isn't open yet. Nothing was sent." : note}
      </p>
    </form>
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
