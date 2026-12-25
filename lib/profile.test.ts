import { describe, expect, it } from "vitest";
import { getProject } from "./projects";
import { aboutLead, aboutProse, background, healthIntro, homeAside, homeLead, knowsAbout, occupation, summary, work } from "./profile";

const all = () => [summary, ...background, ...knowsAbout, occupation.name, occupation.description, aboutLead.who, aboutLead.now, ...aboutProse, homeLead, homeAside, healthIntro].join("\n");

describe("the profile", () => {
  it("leads with both ways he wants to be found", () => {
    expect(summary).toMatch(/^Laurens Kersbergen is an AI product manager/);
    expect(summary).toContain("core product and AI at Miro");
    expect(summary).toContain("internet entrepreneur");
  });

  it("calls him an AI product manager with the job title Product Manager, never a lead, senior or head, and doesn't say he's looking", () => {
    expect(occupation.name).toBe("Product Manager");
    expect(all()).not.toMatch(/lead product manager|senior|head of|open to work|available for hire|looking for a/i);
  });

  it("uses no dashes, as the rest of the site's copy", () => {
    expect(all()).not.toMatch(/[\u2013\u2014]| - /);
  });

  it("follows the timeline for the work, newest first, in years", () => {
    expect(work.map((job) => [job.organization, job.startYear, job.endYear])).toEqual([
      ["Miro", 2022, null],
      ["Growth Tribe", 2021, 2022],
      ["KPN", 2018, 2021],
      ["Vinla", 2011, 2018],
    ]);
  });

  it("gives each company the same site its project page links to", () => {
    for (const job of work.filter((job) => job.href)) {
      const project = getProject(job.href!.split("/").pop()!, "production");
      expect(job.url, job.organization).toBe(project?.meta.url);
    }
  });
});
