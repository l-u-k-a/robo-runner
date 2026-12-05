import { describe, expect, it } from "vitest";
import { degreeToSemitone } from "../src/audio/music";
import { TRACKS } from "../src/audio/tracks";
import { LEVEL_DEFS } from "../src/levels/all";

describe("music tracks", () => {
  for (const [name, t] of Object.entries(TRACKS)) {
    it(`${name} has bars of 16 valid steps`, () => {
      expect(t.lead.length).toBeGreaterThanOrEqual(4);
      for (const bar of t.lead) {
        expect(bar).toHaveLength(16);
        expect(bar).toMatch(/^[.0-9a-f]+$/);
      }
      expect(t.bass).toHaveLength(t.lead.length);
      expect(t.bpm).toBeGreaterThan(40);
    });
  }

  it("every level theme has a track", () => {
    for (const d of LEVEL_DEFS) expect(TRACKS[d.theme], d.theme).toBeDefined();
    expect(TRACKS.title).toBeDefined();
  });

  it("both title tunes are 16 bars and differ from every level track", () => {
    for (const name of ["title", "title2"]) {
      expect(TRACKS[name].lead, name).toHaveLength(16);
      expect(TRACKS[name].lead).not.toEqual(TRACKS.temple.lead);
    }
    expect(TRACKS.title2.lead).not.toEqual(TRACKS.title.lead);
  });
  it("a second voice has the same bar count and valid steps", () => {
    const withVoice = Object.entries(TRACKS).filter(([, t]) => t.lead2);
    expect(withVoice.map(([n]) => n)).toEqual(
      expect.arrayContaining(["title", "title2", "tbilisoba"]),
    );
    for (const [name, t] of withVoice) {
      expect(t.lead2, name).toHaveLength(t.lead.length);
      for (const bar of t.lead2!) {
        expect(bar, name).toHaveLength(16);
        expect(bar, name).toMatch(/^[.0-9a-f]+$/);
      }
    }
  });
  it("the new themes have their own tracks", () => {
    for (const n of ["space", "crystal", "dojo", "candy", "tbilisoba"])
      expect(TRACKS[n], n).toBeDefined();
  });

  it("degreeToSemitone wraps into higher octaves", () => {
    const minor = [0, 2, 3, 5, 7, 8, 10];
    expect(degreeToSemitone(minor, 0)).toBe(0);
    expect(degreeToSemitone(minor, 6)).toBe(10);
    expect(degreeToSemitone(minor, 7)).toBe(12);
    expect(degreeToSemitone(minor, 10)).toBe(12 + 5);
  });
});
