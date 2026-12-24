import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseCareerBlock } from "../../src/features/portfolio-chat/adaptive-blocks";
import { copyToClipboard } from "../../src/features/portfolio-chat/clipboard";
import { ProfileResumeView } from "../../src/features/portfolio-chat/components/profile-resume-view";
import {
  PORTFOLIO_PROFILE,
  type PortfolioProfile,
} from "../../src/features/portfolio-chat/portfolio-data";
import { fixtureProfile } from "../fixtures/portfolio-profile";

const render = (profile: PortfolioProfile) =>
  renderToStaticMarkup(createElement(ProfileResumeView, { profile, onAskAi: () => {} }));

const emptyProfile: PortfolioProfile = {
  ...fixtureProfile,
  roles: [],
  skillGroups: [],
  certifications: [],
};

function stringValues(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }
  return value && typeof value === "object" ? Object.values(value).flatMap(stringValues) : [];
}

describe("ProfileResumeView (GL-66)", () => {
  it("renders the profile, contact links and every section with content", () => {
    const html = render(fixtureProfile);

    for (const expected of [
      "Test Person",
      "Builds things for tests.",
      "person@example.com",
      "Senior Software Engineer",
      "TypeScript",
      "SAA-C03",
      ">Experience</h2>",
      ">Skills</h2>",
      ">AWS certifications</h2>",
    ]) {
      assert.ok(html.includes(expected), `missing ${expected}`);
    }
    assert.match(
      html,
      /<a href="https:\/\/github\.com\/example" target="_blank" rel="noopener noreferrer"/
    );
    assert.deepEqual(html.match(/aria-expanded="(true|false)"/g), [
      'aria-expanded="true"',
      'aria-expanded="false"',
    ]);
  });

  it("omits sections that have no verified content", () => {
    const html = render(emptyProfile);

    assert.ok(html.includes("Test Person"));
    assert.ok(!html.includes("<h2"));
    assert.ok(!html.includes("Certifications"));
  });

  it("shows skills without an empty certifications heading", () => {
    const html = render({ ...emptyProfile, skillGroups: fixtureProfile.skillGroups });

    assert.ok(html.includes(">Skills</h2>"));
    assert.ok(!html.includes("certifications"));
    assert.ok(!html.includes("Certifications"));
  });

  it("shows certifications without an empty skills heading", () => {
    const html = render({ ...emptyProfile, certifications: fixtureProfile.certifications });

    assert.ok(html.includes("SAA-C03"));
    assert.ok(!html.includes(">Skills</h2>"));
  });
});

describe("PORTFOLIO_PROFILE dataset (GL-66)", () => {
  it("gives the confirmed contact address and GitHub profile", () => {
    assert.equal(PORTFOLIO_PROFILE.email, "hello@roselle.dev");
    assert.equal(PORTFOLIO_PROFILE.githubUrl, "https://github.com/roselletabuena");
  });

  it("has no placeholder wording", () => {
    const marked = stringValues(PORTFOLIO_PROFILE).filter((value) =>
      /placeholder|mock|lorem|\btbd\b|\btodo\b|xxx|\*/i.test(value)
    );
    assert.deepEqual(marked, []);
  });

  it("only holds complete career entries", () => {
    const { roles, skillGroups, certifications } = PORTFOLIO_PROFILE;
    // The career schema rejects empty lists, so fixtures fill whichever list is not under test.
    if (roles.length > 0) {
      assert.ok(parseCareerBlock({ type: "experience_timeline", id: "p", roles }));
    }
    assert.ok(
      parseCareerBlock({
        type: "skills_certs",
        id: "p",
        groups: skillGroups.length > 0 ? skillGroups : fixtureProfile.skillGroups,
        certifications: certifications.length > 0 ? certifications : fixtureProfile.certifications,
      })
    );
  });
});

describe("copyToClipboard (GL-66)", () => {
  it("writes the address to the clipboard (TC-1.5a-02)", async () => {
    const written: string[] = [];
    const clipboard = { writeText: async (text: string) => void written.push(text) };

    assert.equal(await copyToClipboard("hello@roselle.dev", clipboard), true);
    assert.deepEqual(written, ["hello@roselle.dev"]);
  });

  it("reports failure when the browser refuses or has no clipboard", async () => {
    const refusing = { writeText: async () => Promise.reject(new Error("denied")) };

    assert.equal(await copyToClipboard("hello@roselle.dev", refusing), false);
    assert.equal(await copyToClipboard("hello@roselle.dev", undefined), false);
  });
});
