import type { PortfolioProfile } from "../../src/features/portfolio-chat/portfolio-data";
import { skillsBlock, timelineBlock } from "./career-blocks";

export const fixtureProfile: PortfolioProfile = {
  name: "Test Person",
  bio: "Builds things for tests.",
  email: "person@example.com",
  githubUrl: "https://github.com/example",
  roles: timelineBlock.roles,
  skillGroups: skillsBlock.groups as PortfolioProfile["skillGroups"],
  certifications: skillsBlock.certifications,
};
