import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProjectsView } from "../../src/features/portfolio-chat/components/projects-view";
import {
  PORTFOLIO_PROJECTS,
  PROJECT_CATEGORIES,
  filterProjects,
  type PortfolioProject,
} from "../../src/features/portfolio-chat/portfolio-data";

const render = (projects: PortfolioProject[]) =>
  renderToStaticMarkup(createElement(ProjectsView, { projects, onWalkThrough: () => {} }));

describe("Projects (GL-72)", () => {
  it("TC-1.5b-01: filters by category and All restores the full set", () => {
    assert.equal(PORTFOLIO_PROJECTS.length, 4);
    assert.deepEqual(
      filterProjects(PORTFOLIO_PROJECTS, "Search").map((p) => p.id),
      ["proj-enterprise-search"]
    );
    assert.equal(filterProjects(PORTFOLIO_PROJECTS, "All").length, 4);
    for (const category of PROJECT_CATEGORIES) {
      assert.equal(filterProjects(PORTFOLIO_PROJECTS, category).length, 1);
    }
  });

  it("sample projects have no repository link", () => {
    assert.ok(PORTFOLIO_PROJECTS.every((p) => p.githubUrl === undefined));
    assert.ok(!render(PORTFOLIO_PROJECTS).includes("<a "));
  });

  it("TC-1.5b-03: an https repository opens in a new tab safely; others make no link", () => {
    const base = PORTFOLIO_PROJECTS[0];
    const html = render([{ ...base, githubUrl: "https://github.com/example/repo" }]);
    assert.match(
      html,
      /<a href="https:\/\/github\.com\/example\/repo" target="_blank" rel="noopener noreferrer"/
    );
    assert.ok(!render([{ ...base, githubUrl: "javascript:alert(1)" }]).includes("<a "));
  });

  it("renders all pills and a walkthrough button per card", () => {
    const html = render(PORTFOLIO_PROJECTS);
    for (const label of ["All", ...PROJECT_CATEGORIES]) {
      assert.ok(html.includes(`>${label.replace("&", "&amp;")}</button>`), label);
    }
    assert.equal(html.match(/Walk through in Chat/g)?.length, 4);
  });
});
