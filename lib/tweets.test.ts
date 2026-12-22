import { describe, expect, it } from "vitest";
import { parsePosts } from "./tweets";

const post = (over: object) => ({ id: "1", created_at: "2026-12-20T09:30:00.000Z", text: "Hi", public_metrics: { like_count: 3 }, ...over });

describe("parsePosts", () => {
  it("keeps the words, the day, the likes and the post's own address", () => {
    expect(parsePosts([post({})])).toEqual([{ id: "1", date: "2026-12-20", text: "Hi", likes: 3, url: "https://x.com/lvkersbergen/status/1" }]);
  });

  it("shows links by their address and drops the one for an attached picture", () => {
    const urls = [
      { url: "https://t.co/aaa", display_url: "laurenskersbergen.com/about" },
      { url: "https://t.co/bbb", display_url: "pic.x.com/xyz" },
    ];
    expect(parsePosts([post({ text: "Read https://t.co/aaa https://t.co/bbb", entities: { urls } })])[0].text).toBe("Read laurenskersbergen.com/about");
  });

  it("uses the whole text of a long post, with its own links", () => {
    const note_post = { text: "All of it &amp; more: https://t.co/ccc", entities: { urls: [{ url: "https://t.co/ccc", display_url: "miro.com" }] } };
    expect(parsePosts([post({ text: "All of…", note_post })])[0].text).toBe("All of it & more: miro.com");
  });

  it("decodes once, so a written-out entity stays written out", () => {
    expect(parsePosts([post({ text: "&amp;lt; is &lt;" })])[0].text).toBe("&lt; is <");
  });

  it("puts the newest first and leaves out posts without words", () => {
    const urls = [{ url: "https://t.co/bbb", display_url: "pic.x.com/xyz" }];
    const list = parsePosts([post({ id: "1" }), post({ id: "2", created_at: "2026-12-21T09:00:00.000Z" }), post({ id: "3", text: "https://t.co/bbb", entities: { urls } })]);
    expect(list.map((tweet) => tweet.id)).toEqual(["2", "1"]);
  });
});
