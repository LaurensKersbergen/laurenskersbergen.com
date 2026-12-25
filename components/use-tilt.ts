"use client";

import { useEffect, useRef, type PointerEvent } from "react";

/* A critically damped spring (no overshoot), about 0.4s to settle: Apple's default for a move. */
const STIFFNESS = 247;
const DAMPING = 31.4;
/* How far the card leans toward the pointer, in degrees, and how much it lifts. */
const TILT = 3.5;

type Springs = { x: number; y: number; lift: number; vx: number; vy: number; vl: number; tx: number; ty: number; tl: number };

/**
 * A card you can feel: under a mouse it lifts and leans toward the pointer. Three springs drive
 * that (lean across, lean down, lift), each starting from where it is now, so leaving and
 * re-entering mid-motion never jumps. They write the card's transform, and the lift as the
 * opacity of a deeper shadow on a layer of its own. Touch screens and reduced motion get none of
 * it. Used by the homepage's cards and the projects page's.
 */
export function useTilt() {
  const card = useRef<HTMLAnchorElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const state = useRef<Springs>({ x: 0, y: 0, lift: 0, vx: 0, vy: 0, vl: 0, tx: 0, ty: 0, tl: 0 });
  const frame = useRef(0);
  const last = useRef(0);

  const run = () => {
    if (frame.current) return;
    last.current = performance.now();
    const tick = (now: number) => {
      const el = card.current;
      if (!el) return;
      const s = state.current;
      const dt = Math.min(0.032, (now - last.current) / 1000);
      last.current = now;
      /* Each spring on its own: across, down and lift never wait for one another. */
      s.vx += (STIFFNESS * (s.tx - s.x) - DAMPING * s.vx) * dt;
      s.vy += (STIFFNESS * (s.ty - s.y) - DAMPING * s.vy) * dt;
      s.vl += (STIFFNESS * (s.tl - s.lift) - DAMPING * s.vl) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.lift += s.vl * dt;
      /* Written straight onto the three things that change, never as a variable on the card: a
         variable there would have the browser restyle the whole scene inside it every frame. */
      const lift = Math.max(0, Math.min(1, s.lift));
      el.style.transform = `perspective(64rem) rotateX(${(-s.y * TILT).toFixed(3)}deg) rotateY(${(s.x * TILT).toFixed(3)}deg) scale(${(1 + s.lift * 0.012).toFixed(4)})`;
      if (shadow.current) shadow.current.style.opacity = lift.toFixed(3);
      const still = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) + Math.abs(s.tl - s.lift) < 0.001 && Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vl) < 0.001;
      if (still && s.tl === 0) el.style.transform = "";
      frame.current = still ? 0 : requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const follows = (event: PointerEvent) => event.pointerType === "mouse" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function onPointerMove(event: PointerEvent<HTMLAnchorElement>) {
    if (!follows(event)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - box.left) / box.width;
    const py = (event.clientY - box.top) / box.height;
    /* -1 to 1 from the card's middle. */
    Object.assign(state.current, { tx: px * 2 - 1, ty: py * 2 - 1, tl: 1 });
    run();
  }

  function onPointerLeave() {
    Object.assign(state.current, { tx: 0, ty: 0, tl: 0 });
    run();
  }

  return { card, shadow, onPointerMove, onPointerLeave };
}
