"use client";

import type { ComponentType } from "react";
import { StageLabelContext } from "@/components/stageshow/kit";
import "./scenes.css";
import { growthTribeScenes } from "./growth-tribe";
import { horiScenes } from "./hori";
import { kpnScenes } from "./kpn";
import { miroScenes } from "./miro";

/** What a scene can be asked for: `still` draws its poster and never plays (thumbnails). */
export type SceneProps = { still?: boolean };

export const scenes: Record<string, ComponentType<SceneProps>> = {
  ...miroScenes,
  ...growthTribeScenes,
  ...kpnScenes,
  ...horiScenes,
};

/**
 * What each scene on a project page shows, in words, for screen readers. The scenes are pictures of
 * interfaces, inert and hidden from assistive tech, so this is all a screen reader hears of them.
 * Covers are left out: on a card, the card's own title and line say what it is.
 */
const labels: Record<string, string> = {
  "miro-hero": "A Q3 planning board in Miro. Six stickies are selected and turned into a table with Miro AI: the Q3 plan table appears beside them with each task's type, status, owner and due date. From the table's layout menu the same six records are then shown as a Kanban by status and on a Timeline by week, and as a table again.",
  "miro-roadmap": "An H2 portfolio roadmap synced with Jira on a Miro board: the Payments H2 roadmap is a timeline from July to December 2026 with three Platform and three Checkout issues, each bar carrying its Jira key. PLT-71, Ledger service split, slips two weeks in Jira; its Jira card on the board shows the new date, December 4, the table syncs, and its bar on the timeline grows to match.",
  "miro-journey": "The Onboarding workshop board in Miro with its Merchant onboarding journey: a journey map with phases Discover, Sign up, Set up and Invite team, lanes for Actions, Touchpoints, Pain points and Opportunities, and a sentiment curve that dips at Set up. Signing up with a work email is causing double verification; the Long KYC form pain point is linked to Jira issue PAY-231 and leads to an opportunity to save the form and finish later. Beside the map: an interview synthesis doc, three quotes on stickies and a 62% drop-off figure.",
  "miro-agents": "The Q3 plan on a Miro board as a Kanban, with a teammate and an AI agent working in it at the same time. Priya's cursor carries the Invoice export card from Not started to In progress. A Sidekick cursor, Miro's AI agent, carries 3DS2 migration from At risk to In progress in the same way, then adds a new record, Dispute alerts, to Not started.",
  "hori-hero": "Hori, a vegetable garden planned in 3D. A task opens its bed, Blok 6, is marked done, and is undone again.",
  "hori-rotation": "Blok 6's panel in Hori: its crop rotation over the years, then its notes and photos.",
  "hori-calendar": "Hori's sowing calendar: when each crop is sown, planted out and harvested through the year.",
  "kpn-hero": "Choosing an internet speed on kpn.com. Picking a faster speed updates the order summary beside it.",
  "kpn-speed": "Close-up of the chosen internet speed on kpn.com.",
  "kpn-test": "An A/B test behind a change like this: two variants, one pulling ahead.",
  "growth-tribe-hero": "A Growth Tribe course. Marking a lesson complete ticks it off in the list and moves the course's progress on.",
  "growth-tribe-progress": "A Growth Tribe course's progress, with the cohort taking it together.",
  "growth-tribe-lesson": "Close-up of a Growth Tribe lesson: the video and its chapters.",
};

/**
 * A project's Stageshow scene by name: `<scene>-cover` for its card, `<scene>-hero` and the rest
 * for its page (content/projects/*.mdx). An unknown name draws nothing. `describe` gives it its
 * description above for screen readers; without it the scene is decorative.
 */
export function ProjectScene({ name, still, describe }: { name: string; describe?: boolean } & SceneProps) {
  const Scene = scenes[name];
  if (!Scene) return null;
  return (
    <StageLabelContext.Provider value={describe ? labels[name] : undefined}>
      <Scene still={still} />
    </StageLabelContext.Provider>
  );
}
