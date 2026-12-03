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
