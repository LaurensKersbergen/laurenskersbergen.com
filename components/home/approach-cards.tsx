"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { PlusIcon } from "@kit/ui";
import { principles } from "@/lib/approach";
import { swatchStyle, type Swatch } from "@/lib/palette";

/*
 * A colour a principle, in order, shown on the back: a vivid ground with a deep ink of its own
 * hue, the way the Selected work cards are coloured (showcase-card.tsx), in four colours none of
 * those cards use (yellow, peach, lavender and lime): sky, pink, mint and coral.
 */
const grounds: Swatch[] = ["sky", "pink", "mint", "coral"];

/*
 * The turn is a spring, not a timed animation: it has no fixed length, it starts from wherever the
 * card is and however fast it is moving, and a new target mid-turn just bends the motion. Response
 * 0.62s with a damping ratio of 0.82: unhurried for a card this large, and a degree or two past flat before it settles, the
 * way a real card lands.
 */
const RESPONSE = 0.62;
const DAMPING = 0.82;
const OMEGA = (2 * Math.PI) / RESPONSE;
/** How far the card comes towards you at the middle of its turn, as a share of its size. */
const LIFT = 0.02;

type Principle = (typeof principles)[number];

/**
 * One principle as a card that turns over. Under a mouse it turns as the pointer enters, away from
 * the side the pointer came in on, as if pushed, and turns back the same way when it leaves; a
 * pointer that leaves mid-turn catches the card where it is and sends it back without a jolt.
 * Keyboard focus turns it too. Where there is no pointer to hover with, a tap turns it and a
 * second tap turns it back, and only there the card carries a plus in its corner to say so.
 */
function Card({ principle, ground }: { principle: Principle; ground: Swatch }) {
  const turn = useRef<HTMLDivElement>(null);
  /* Whether the press now landing came from a finger or pen, not a mouse. */
  const byTouch = useRef(false);
  /* Whether the keyboard's focus opened it. */
  const byKey = useRef(false);
  const spring = useRef({ angle: 0, velocity: 0, target: 0, side: 1, frame: 0, last: 0 });
  const [flipped, setFlipped] = useState(false);

  const run = useCallback(() => {
    const s = spring.current;
    if (s.frame) return;
    s.last = performance.now();
    /* While it turns, the card's near edge swings out over its neighbours: keep it on top of them. */
    const card = turn.current?.parentElement;
    if (card) card.style.zIndex = "1";
    const step = (now: number) => {
      /* Small fixed steps, so a slow frame can't make the spring blow up. */
      let left = Math.min(0.064, (now - s.last) / 1000);
      s.last = now;
      while (left > 0) {
        const dt = Math.min(left, 0.004);
        s.velocity += (-(OMEGA * OMEGA) * (s.angle - s.target) - 2 * DAMPING * OMEGA * s.velocity) * dt;
        s.angle += s.velocity * dt;
        left -= dt;
      }
      const done = Math.abs(s.angle - s.target) < 0.05 && Math.abs(s.velocity) < 0.5;
      if (done) {
        s.angle = s.target;
        s.velocity = 0;
      }
      const lift = 1 + LIFT * Math.abs(Math.sin((s.angle * Math.PI) / 180));
      if (turn.current) turn.current.style.transform = `rotateY(${s.angle.toFixed(2)}deg) scale(${lift.toFixed(4)})`;
      if (done && card) card.style.zIndex = "";
      s.frame = done ? 0 : requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  }, []);

  useEffect(() => () => cancelAnimationFrame(spring.current.frame), []);

  const set = useCallback(
    (open: boolean, side?: number, instant = false) => {
      const s = spring.current;
      /* A new side only counts when the card is lying flat: mid-turn it keeps going the way it was. */
      if (open && side && Math.abs(s.angle) < 1) s.side = side;
      s.target = open ? 180 * s.side : 0;
      /* Tabbing through the cards shows each back at once: a turn per key press would only slow it. */
      if (instant) {
        s.angle = s.target;
        s.velocity = 0;
      }
      setFlipped(open);
      /* With reduced motion the stylesheet fades the text in instead; nothing turns. */
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) run();
    },
    [run],
  );

  const enter = (event: PointerEvent<HTMLLIElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    /* Pushed from the left, the left edge goes back; from the right, the right edge. */
    set(true, event.clientX < box.left + box.width / 2 ? -1 : 1);
  };

  return (
    <li
      className="approach__card"
      data-flipped={flipped || undefined}
      data-reveal
      tabIndex={0}
      onPointerEnter={enter}
      onPointerDown={(event) => {
        byTouch.current = event.pointerType !== "mouse";
      }}
      onPointerLeave={(event) => event.pointerType === "mouse" && set(false)}
      onFocus={(event) => {
        byKey.current = event.currentTarget.matches(":focus-visible");
        if (byKey.current) set(true, undefined, true);
      }}
      onBlur={() => {
        set(false, undefined, byKey.current);
        byKey.current = false;
      }}
      onClick={() => {
        /* A finger or a pen taps it over and back, on a phone or a laptop's touchscreen alike;
           under a mouse the card turns by itself, so a click does nothing. */
        if (byTouch.current) set(!flipped);
      }}
      style={swatchStyle(ground) as CSSProperties}
    >
      <div ref={turn} className="approach__turn">
        <div className="approach__face approach__front">
          <h3 className="approach__title">{principle.title}</h3>
          <span className="approach__more" aria-hidden="true">
            <PlusIcon size={16} />
          </span>
        </div>
        <div className="approach__face approach__back">
          {/* The title again, small, so the text never stands without it. For the eye only: the
              heading on the front already says it to search engines and screen readers. */}
          <span className="approach__label" aria-hidden="true">
            {principle.title}
          </span>
          <p className="approach__text">{principle.text}</p>
        </div>
      </div>
    </li>
  );
}

/**
 * The Approach as four cards. A card shows only its title, large; it turns over to the principle's
 * text. Both sides are always in the page as a heading and a paragraph, so search and answer
 * engines and screen readers get every word whichever side is showing.
 */
export function ApproachCards({ items = principles }: { items?: Principle[] }) {
  return (
    <ul className="approach">
      {items.map((principle, i) => (
        <Card key={principle.title} principle={principle} ground={grounds[i % grounds.length]} />
      ))}
    </ul>
  );
}
