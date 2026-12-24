import type { ExperienceTimelineData, SkillsCertsData } from "./adaptive-blocks";

export interface PortfolioProfile {
  name: string;
  bio: string;
  email: string;
  githubUrl: string;
  roles: ExperienceTimelineData["roles"];
  skillGroups: SkillsCertsData["groups"];
  certifications: SkillsCertsData["certifications"];
}

/**
 * Verified facts only. Add real roles, skill groups and certifications to the empty lists; each
 * section appears on Profile & Resume once its list has an entry. Never add sample values.
 */
export const PORTFOLIO_PROFILE: PortfolioProfile = {
  name: "Roselle Tabuena",
  bio: "A full-stack software engineer who can't stop tinkering with Generative AI. I turn “wouldn't it be cool if an AI could…” into things that actually ship, and I write down what breaks along the way.",
  email: "hello@roselle.dev",
  githubUrl: "https://github.com/roselletabuena",
  roles: [],
  skillGroups: [],
  certifications: [],
};
