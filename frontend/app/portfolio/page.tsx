import type { Metadata } from "next";
import { PortfolioMvpApp } from "@/components/portfolio/PortfolioMvpApp";

export const metadata: Metadata = {
  title: "api.roselle.dev — Conversational Software Engineering Portfolio",
  description:
    "Interactive AI-first software engineering portfolio for Roselle Tabuena covering AWS serverless architectures, enterprise search, and applied Generative AI.",
};

export default function PortfolioMvpPage() {
  return <PortfolioMvpApp />;
}
