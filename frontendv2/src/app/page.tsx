import { WorkspaceShell } from "@/features/workspace-shell";

export default function HomePage() {
  return (
    <WorkspaceShell>
      <section className="mx-auto flex max-w-2xl flex-col gap-3 py-12">
        <p className="text-sm font-medium text-[var(--fg-muted)]">Graphite Monochrome</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg-primary)] sm:text-3xl">
          roselle.dev
        </h1>
        <p className="text-sm leading-6 text-[var(--fg-muted)]">
          Responsive workspace shell ready for upcoming portfolio chat, persona lenses, and local
          conversation history.
        </p>
      </section>
    </WorkspaceShell>
  );
}
