import type { CSSProperties } from "react";

/* Draft copy in the voice of valdivia.works's Approach, in first person like the rest of the site:
   a plain title, then what Laurens does and what it gives the team. Written for the two people
   "work with me" is for: recruiters at AI companies, and teams that want an AI product lead full
   time or fractionally. No dashes in the copy. */
const principles = [
  {
    title: "AI that holds up",
    text: "I start every AI product from what the model can really do, measured by evals I write before anything ships. I read the traces when it fails, weigh quality against speed and cost, and build so each new model makes the product better.",
  },
  {
    title: "Working prototypes",
    text: "When an idea needs testing, I build the prototype myself with Claude Code and Codex. Teams get to react to something real within days, and the best ideas reach engineering already tested.",
  },
  {
    title: "Close to customers",
    text: "I talk to customers, dig into the data, and watch people try new features for the first time. Years in growth at my own agency, KPN and Miro taught me to judge a product by who comes back.",
  },
  {
    title: "Full time or fractional",
    text: "I join teams as their AI product lead, full time or a few days a week. Either way I work inside your team, in your Slack, standups and reviews, from the first spec to what ships.",
  },
];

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
