import type { Metadata } from "next";
import { PortfolioMockupApp } from "@/components/mockup/PortfolioMockupApp";

export const metadata: Metadata = {
  title: "api.roselle.dev — AI-First Software Engineering Portfolio (Interactive Mockup)",
  description:
    "Phase 1 interactive frontend mockup of an AI-first conversational software engineering portfolio with persona adaptation and schema-driven UI rendering.",
};

export default function PortfolioMockupPage() {
  return <PortfolioMockupApp />;
}
