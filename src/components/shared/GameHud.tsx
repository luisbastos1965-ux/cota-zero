"use client";

import { Pause, Play, RotateCcw } from "lucide-react";

export interface HudMetric {
  label: string;
  value: string;
  status?: "ok" | "warn" | "danger";
}

interface GameHudProps {
  metrics: [HudMetric, HudMetric, HudMetric];
  isRunning: boolean;
  onToggleRun: () => void;
  onReset: () => void;
}

const statusClasses = {
  ok: "text-emerald-400",
  warn: "text-amber-400",
  danger: "text-rose-400",
};

export function GameHud({
  metrics,
  isRunning,
  onToggleRun,
  onReset,
}: GameHudProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-800 bg-stone-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5">
        <div className="grid flex-1 grid-cols-3 gap-2">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-stone-800 bg-stone-900/90 px-2.5 py-1.5"
            >
              <div className="truncate text-[10px] uppercase tracking-wider text-stone-400">
                {m.label}
              </div>
              <div
                className={`text-sm font-bold tabular-nums ${
                  m.status ? statusClasses[m.status] : "text-stone-100"
                }`}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleRun}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-700 bg-stone-900 text-amber-300 hover:bg-stone-800 active:scale-95 transition"
            aria-label={isRunning ? "Pausar simulação" : "Retomar simulação"}
          >
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-800 bg-stone-900 text-stone-400 hover:text-stone-100 hover:bg-stone-800 active:scale-95 transition"
            aria-label="Reiniciar cenário"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
