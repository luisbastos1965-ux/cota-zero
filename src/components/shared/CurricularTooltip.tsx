"use client";

import { useState } from "react";
import { Info, X } from "lucide-react";
import { MB1_T1_GLOSSARY } from "@/lib/glossary";

interface Props {
  conceptKey: keyof typeof MB1_T1_GLOSSARY;
  label?: string;
}

export function CurricularTooltip({ conceptKey, label }: Props) {
  const [open, setOpen] = useState(false);
  const entry = MB1_T1_GLOSSARY[conceptKey];

  if (!entry) return null;

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 border-b border-dashed border-amber-500/70 text-amber-300 hover:text-amber-200 transition-colors text-left"
      >
        <span>{label ?? entry.term}</span>
        <Info className="h-3.5 w-3.5 shrink-0 opacity-80" />
      </button>

      {open && (
        <div
          role="dialog"
          className="fixed inset-x-4 bottom-6 z-50 mx-auto max-w-sm rounded-2xl border border-stone-700 bg-stone-900 p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-full sm:left-0 sm:mb-2 sm:w-72"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-amber-300">
                {entry.term}
              </h4>
              {entry.pageRef && (
                <p className="text-[11px] text-stone-500">{entry.pageRef}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
              aria-label="Fechar conceito"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-stone-300">
            {entry.definition}
          </p>
        </div>
      )}
    </span>
  );
}
