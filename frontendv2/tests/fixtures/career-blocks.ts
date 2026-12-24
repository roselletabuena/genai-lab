export const metricsBlock = {
  type: "impact_metrics",
  id: "impact_metrics-1",
  title: "Career Impact",
  metrics: [{ label: "Latency", value: "-42%", detail: "p95 on search APIs" }],
};

export const timelineBlock = {
  type: "experience_timeline",
  id: "experience_timeline-1",
  title: "Career Timeline",
  roles: [
    {
      id: "r1",
      role: "Senior Software Engineer",
      company: "Acme",
      period: "2023 - Now",
      location: "Remote",
      summary: "Leads serverless work.",
      highlights: ["Shipped enterprise search"],
      technologies: ["Lambda"],
    },
    {
      id: "r2",
      role: "Full-Stack Developer",
      company: "Globex",
      period: "2020 - 2023",
      location: "Manila",
      summary: "Built product APIs.",
      highlights: ["Introduced typed contracts"],
      technologies: ["TypeScript"],
    },
  ],
};

export const skillsBlock = {
  type: "skills_certs",
  id: "skills_certs-1",
  title: "Skills & AWS Certifications",
  groups: [{ category: "Cloud", items: [{ name: "AWS Lambda", level: "Core" }] }],
  certifications: [
    { name: "Solutions Architect", issuer: "AWS", year: "2024", badgeCode: "SAA-C03" },
  ],
};
