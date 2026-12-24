import type { ReactNode } from "react";

interface BlockCardProps {
  title?: string;
  kind: string;
  children: ReactNode;
}

export function BlockCard({ title, kind, children }: BlockCardProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#18181B]">
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-2.5 dark:border-zinc-800/80">
          <h4 className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{title}</h4>
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">{kind}</span>
        </div>
      )}
      {children}
    </div>
  );
}
