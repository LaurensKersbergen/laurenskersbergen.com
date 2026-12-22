import type { CSSProperties } from "react";
import { principles } from "@/lib/approach";

/**
 * Approach: how Laurens works, four short principles side by side, each a title and a quieter
 * paragraph, in the timeline's name and role styles. Two across, one on phones.
 */
export function Approach() {
  return (
    <section aria-labelledby="approach-title" className="shell">
      <div className="section-head" data-reveal>
        <h2 id="approach-title" className="section-title">
          Approach
        </h2>
      </div>
      <ul className="approach">
        {principles.map((principle, i) => (
          <li key={principle.title} className="approach__item" data-reveal style={{ "--reveal-delay": `${i * 80}ms` } as CSSProperties}>
            <h3 className="approach__title">{principle.title}</h3>
            <p className="approach__text">{principle.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
