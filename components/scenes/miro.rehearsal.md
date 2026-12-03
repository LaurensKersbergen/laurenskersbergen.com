# Rehearsal: Miro

Last pass: 2026-12-03, the data table rebuilt (hero, roadmap, cover). The journey scene was not touched.

## What the table scenes are built from

- **One widget shell** (`Widget`): the format chip, the panel, the toolbar (Synced pill on the roadmap, the view button, the tool icons), a body of one fixed height per size (`wide`, `compact`, `cover`).
- **Table**: one `grid-template-columns` (`--cols`) for the header and every row; cells never wrap. Wide: #, Task, Type, Status, Owner, Due date. Compact and cover: #, Task, Status.
- **Timeline** (the plan and the roadmap): every row is one element holding its sidebar title and its lane, the bar inside the lane; the scale and the Today row use the same two columns. A scale label that would touch the widget's edge is left out.
- **Kanban**: a column per status; on a phone two columns whole, the third fading off the edge, the columns running off the bottom.

## What was matched to the product

- Table header and rows 44px, toolbar 44px; timeline record 40px with 8px between bars.
- The view button shows the layout icon, not the current view's; the menu lists Table, Timeline, Kanban, Matrix (Beta), Tree with a radio at the right; the hovered row is grey.
- Timeline: every other week is shaded (not the weekend), one day number per week, the month above; Today is a dark dot, a bold label and a dashed dark line. The roadmap uses the same component at months: the year above, every other month shaded.
- Synced is a lilac pill at the start of the toolbar. While it syncs, "Syncing data" lies over it and over the view button, so nothing in the toolbar moves.

## Checking by eye

`/stage/<name>` shows one scene as a still, below the site header. Development only (`notFound()` in production). Besides the registry's scenes it takes the stills in `miroStills` (`miro.tsx`), which are not in the scene registry: `miro-hero-kanban`, `miro-hero-timeline`, `miro-hero-menu`, `miro-hero-select`, `miro-roadmap-before`, `miro-roadmap-syncing`, `miro-cover-kanban`, `miro-cover-timeline`.

## Gate

One stage per run:

```sh
node .claude/skills/stageshow/scripts/film.mjs "http://localhost:3100/projects/miro" \
  --select 'figure:nth-of-type(N) .ss-stage' --width 1440 --every 220 --count 90 --gate   # N=1 hero, 2 roadmap
node .claude/skills/stageshow/scripts/film.mjs "http://localhost:3100/" \
  --select 'a[href="/projects/miro"] .ss-stage' --width 1440 --hover --hover-for 5000 --every 100 --gate
```

Add `--width 390` and `--dark` for the other runs. Results on 2026-12-03, hero, roadmap and cover, at 1440 and 390, light and dark (12 runs): every run ends `rehearsal failed: 6 never-intentional line(s)`, and the six are the same in each:

- `kit override:` on `.ss-phone__screen`, `.ss-phone__status`, `.ss-phone__island` and the three `.ss-phone[data-frame="android"]` parts. They come from `components/scenes/scenes.css` (site-wide), not from the Miro scenes, which have no phone.

Other lines that stand, none of them gate lines:

- `scale: 1.19, grown past the design size` at 1440 (hero, roadmap): the project column is about 1328px and the stage is designed at 1120. Site-wide, as on Hori.
- `shrunk, not laid out for the phone: drawn at 0.71` (cover at 390): the project card draws its 440px stage in a 313px card. Every card does.
- `lopsided: mr-aimenu__item "Turn into table"` (hero, 1440): a menu item, left-aligned as in Miro's menu.
- `near-empty frames` around the undo (hero, 1440): Cmd+Z takes the table away and the stickies stay; that is the beat.
- `uneven: mr-chip runs into the right padding of mr-ground` (hero, 390, seen in the dark run): the third kanban column fading off the widget's edge; the crop is deliberate (`data-crop` on that view).
- `manual: … mr-viewmenu: bottom content geometry is moving` (hero, 390, one run): sampled while the menu opened.
- `handoff shift: ss-roll__item … -0.6px down` (roadmap, 390, some runs): the kit's `Roll` on the Jira card's date, at the phone's 0.98 scale.
- Coverage reads `inconclusive` on every run: the sampler's largest gap is 150 to 250ms.

## The red "1 Issue" badge in development

Two different things show it:

- **While filming**: the film harness sets `data-ss-verification-stage` on the stage in the browser only, which React reports as a hydration mismatch. Not there in a plain browser.
- **In a plain browser, on the home page**: after a scene file is edited, the long-running Turbopack dev server keeps rendering `/` on the server from the module as it was, while the browser gets the new one, so the Miro card fails hydration (the server's markup is the old markup). `/projects/miro` picks the edit up. Restarting `pnpm dev` clears it; checked in headless Chrome with no harness on `/` and `/projects/miro` at 1440 and 390 after a restart: no console errors, no badge. Not checked against a production build.

## Agents on the board (`miro-agents`), 2026-12-03

On the Miro project page as its fourth scene; a draft for Laurens to look at.

**The story.** The Q3 plan as a Kanban on the hero's board. Two cursors that are not the viewer's: Priya's and a Sidekick's (Miro's AI agent). Priya carries Invoice export from Not started to In progress; while she does, the Sidekick goes to 3DS2 migration and carries it from At risk to In progress the same way; then it adds a record, Dispute alerts, where Priya's card was. Plays once in view; the poster is the end: three cards in In progress, the new record in Not started, both cursors beside it. On a phone the At risk column is off the edge, so the Sidekick only adds the record.

**Gold.** `presence` for the cursors (a name riding each tip, no own-cursor, hands that ease and are not in step) and `controls` for a held card (lifted, tilted, the others making room).

**How it is built.** The existing `Widget`, `Chip`, `.mr-kanban`, `.mr-kcol` and `.mr-card`. Cards are placed from the columns' lists (`akLayout`), so a move is a change of list and every card is one element all the way; a card stays its first column's DOM child. A cursor's tip is computed from the same layout and moves on the same 0.9s curve as the card it holds.

**The cursors, and where they come from.**

- Miro's public Sidekicks, Flows and MCP pages (miro.com/ai/...) show the AI cursor in their hero: an arrow filled with a blue to pink gradient (#322BFE, #6E3CFE, #A34CFF, #D05DFF, #F66EFF), and a white pill with the same gradient round it, the sparks and a name ("Miro AI" there).
- The geometry is the product's: a 12px arrow, a 20px pill with 10px corners and 12px type, 8px inside, placed 9, 14 from the tip; a person's arrow and pill in their colour with a 1px edge. An AI's pill is white with black type in light and dark.
- The name is "Sidekick", the product's default agent name.

**Approximated, not taken from the product.**

- An agent's cursor carrying a card across the board. What is documented publicly is that agents add and update a table's records and build tables, kanbans and timelines; how the cursor travels while they do is drawn here the way a teammate's would.
- Priya's colour (Miro's orange widget tone, close to her avatar).
- The cursor's name font is the scene's, not Noto Sans.

**Stills.** `/stage/miro-agents-start`, `-priya`, `-sidekick`, `-add`, and `/stage/miro-agents` for the poster.

**Gate.** `--select 'figure:nth-of-type(4) .ss-stage' --every 150 --count 80`, at 1440 and 390, light and dark (4 runs): each ends `rehearsal failed: 6 never-intentional line(s)`, the six `.ss-phone__*` kit overrides. Also standing: `scale: 1.19` at 1440, and at 390 dark `uneven: span.mr-chip runs into the right padding of div.mr-ground` (the faded third column's chip; the hero's Kanban on a phone prints the same). Coverage was `inconclusive` on every run (frame gaps of 100 to 300ms on this machine), and single `jump:` lines appeared at those gaps in some runs and not in the next.

**Not checked.** The scene in a production build; WebKit; reduced motion beyond the poster still.
