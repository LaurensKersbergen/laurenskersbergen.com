import { describe, expect, it } from "vitest";
import { linkEvent } from "@/lib/analytics";
import { bookingUrl, siteUrl } from "@/lib/site";

describe("linkEvent", () => {
  it("counts the booking page apart from other links out", () => {
    expect(linkEvent(bookingUrl)).toEqual(["call_booking_opened", {}]);
    expect(linkEvent("https://github.com/LaurensKersbergen?tab=repositories")).toEqual([
      "outbound_link_clicked",
      { url: "https://github.com/LaurensKersbergen" },
    ]);
  });

  it("names the project a link opens", () => {
    expect(linkEvent("/projects/miro")).toEqual(["project_opened", { project: "miro" }]);
    expect(linkEvent(`${siteUrl}/projects/miro`)).toEqual(["project_opened", { project: "miro" }]);
  });

  it("counts email links without passing on the address", () => {
    expect(linkEvent("mailto:someone@example.com")).toEqual(["email_clicked", {}]);
  });

  it("leaves ordinary moves around the site to the page views", () => {
    for (const href of ["/", "/projects", "/about", "#main"]) expect(linkEvent(href)).toBeNull();
  });
});
