"use client";

import { ArrowRight, Compass, Target, FileCheck2 } from "lucide-react";

interface FeatureItem {
  title: string;
  description: string;
}

interface TitleScreenProps {
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  features?: [FeatureItem, FeatureItem, FeatureItem];
  coverSrc?: string;
  onStart: () => void;
}

export function TitleScreen({
  badge,
  title,
  subtitle,
  description,
  features,
  coverSrc = "/cover.png",
  onStart,
}: TitleScreenProps) {
  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-stone-950 text-stone-100">
      {/* Capa de fundo (se public/cover.png existir) */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
        style={{ backgroundImage: `url(${coverSrc})` }}
      />

      {/* Fundo atmosférico + silhueta geológica em SVG (garante visual rico mesmo sem cover.png) */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(245,158,11,0.10),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(14,165,233,0.12),_transparent_50%)]" />
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full opacity-40 sm:h-72"
      >
        <defs>
          <linearGradient id="ts-river" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0369a1" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="ts-rock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#292524" />
            <stop offset="100%" stopColor="#0c0a09" />
          </linearGradient>
        </defs>
        {/* Serra distante */}
        <path
          d="M0 210 Q 240 120 480 185 T 960 155 T 1440 205 L 1440 420 L 0 420 Z"
          fill="#1c1917"
          fillOpacity="0.7"
        />
        {/* Rio no vale */}
        <rect x="640" y="295" width="520" height="80" fill="url(#ts-river)" />
        {/* Perfil frontal */}
        <path
          d="M0 180 Q 260 180 420 210 C 560 235, 620 335, 760 335 L 1060 335 C 1180 335, 1280 250, 1440 240 L 1440 420 L 0 420 Z"
          fill="url(#ts-rock)"
          stroke="#44403c"
          strokeWidth="1.5"
        />
        {/* Linha subtil do lençol freático */}
        <path
          d="M0 375 Q 360 362 720 375 T 1440 368"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.5"
          strokeDasharray="8 8"
          strokeOpacity="0.4"
        />
      </svg>

      {/* Gradiente para leitura impecável */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-stone-950/60 via-stone-950/30 to-stone-950/85" />

      {/* Topo */}
      <header className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between px-6 pt-6">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-stone-500">
          Geografia · Simulador Sistémico
        </span>
        <span className="rounded-full border border-stone-700/80 bg-stone-900/80 px-3 py-1 text-[11px] font-medium tracking-wide text-stone-300 backdrop-blur-sm">
          {badge}
        </span>
      </header>

      {/* Conteúdo principal */}
      <main className="relative z-10 mx-auto w-full max-w-4xl px-6 py-12">
        <h1 className="text-5xl font-black uppercase tracking-widest text-stone-100 sm:text-6xl">
          {title}
        </h1>
        <div className="mt-3 h-1 w-16 rounded-full bg-amber-500" />
        <p className="mt-3 text-sm font-medium tracking-wide text-amber-400/90">
          {subtitle}
        </p>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone-300 sm:text-base">
          {description}
        </p>

        {/* Cartões "Como funciona" */}
        {features && (
          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {features.map((feat, i) => {
              const Icon = [Compass, Target, FileCheck2][i];
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-stone-800/80 bg-stone-900/70 p-4 backdrop-blur-sm"
                >
                  <Icon className="h-4 w-4 text-amber-400" />
                  <h2 className="mt-2.5 text-xs font-semibold text-stone-100">
                    {feat.title}
                  </h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-stone-400">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-stone-950 shadow-lg transition hover:bg-amber-400"
          >
            Começar
            <ArrowRight className="h-4 w-4" />
          </button>
          <span className="text-xs text-stone-500">
            3 missões guiadas · Modo Livre · Sem quizzes
          </span>
        </div>
      </main>

      <div className="h-10 sm:h-16" />
    </div>
  );
}
