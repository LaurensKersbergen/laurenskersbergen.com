import type { CSSProperties } from "react";

/* Draft principles, from the work on the about page (a company of his own, KPN, Miro): Laurens to
   rewrite in his own words. No dashes in the copy. */
const principles = [
  { title: "The number I answer for", text: "I moved my team's target from signups to customers who come back." },
  { title: "The first session", text: "I showed where new users gave up, and several teams changed plans." },
  { title: "How I check", text: "I pull the data myself, then watch a customer use what we built." },
  { title: "For people and agents", text: "I define an agent's tools and write the cases its edits must pass." },
  { title: "I build it myself", text: "Ideas reach my team as prototypes from Claude Code and Cursor." },
  { title: "Quality on Wednesdays", text: "Each week my teams fix the rough edges no roadmap would list." },
];

/**
 * How Laurens works: six short principles side by side, each a title and a quieter sentence, in
 * the timeline's name and role styles. Three across on wide screens, two on tablets, one on phones.
 */
export function Approach() {
  return (
    <section aria-labelledby="approach-title" className="shell">
      <div className="section-head" data-reveal>
        <h2 id="approach-title" className="section-title">
          How I work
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
