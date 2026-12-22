import {
  CERTIFICATIONS,
  ENGINEER_PROFILE,
  EXPERIENCE_ROLES,
  PERSONA_CONFIGS,
  PORTFOLIO_PROJECTS,
  SKILL_GROUPS,
} from "@/lib/mockup/mockPortfolioData";
import type { MvpThread } from "./schema";

export {
  CERTIFICATIONS,
  ENGINEER_PROFILE,
  EXPERIENCE_ROLES,
  PERSONA_CONFIGS,
  PORTFOLIO_PROJECTS,
  SKILL_GROUPS,
};

export const STARTER_MVP_THREADS: MvpThread[] = [
  {
    id: "mvp-enterprise-search",
    title: "Enterprise Search Architecture",
    updatedAt: "Pinned",
    messages: [],
  },
  {
    id: "mvp-genai-projects",
    title: "AI & Cloud Projects",
    updatedAt: "Pinned",
    messages: [],
  },
];
