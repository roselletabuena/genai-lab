"use client";

import { Award } from "lucide-react";
import type { SkillsCertsBlockData } from "@/lib/mockup/types";

export function SkillsCertsBlock({ data }: { data: SkillsCertsBlockData }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden">
      {data.title && (
        <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
          <h4 className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{data.title}</h4>
          <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            skills_certs
          </span>
        </div>
      )}
      <div className="p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.groups.map((group) => (
            <div key={group.category} className="space-y-2">
              <div className="text-[12px] font-medium text-zinc-800 dark:text-zinc-200">
                {group.category}
              </div>
              <div className="space-y-1.5">
                {group.items.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 text-[12px] rounded-md px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800"
                  >
                    <span className="text-zinc-800 dark:text-zinc-200">{item.name}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        item.level === "Core"
                          ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950"
                          : "bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                      }`}
                    >
                      {item.level}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {data.certifications.length > 0 && (
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
            <div className="text-[12px] font-medium text-zinc-700 dark:text-zinc-300">
              Certifications
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {data.certifications.map((cert) => (
                <div
                  key={cert.badgeCode}
                  className="flex items-start gap-2.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-2.5"
                >
                  <Award className="h-4 w-4 mt-0.5 shrink-0 text-zinc-800 dark:text-zinc-200" />
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
                      {cert.name}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {cert.badgeCode} • {cert.year}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
