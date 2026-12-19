"use client";

import { ArrowRight, Compass, Target, FileCheck2 } from "lucide-react";

interface FeatureItem {
  title: string;
  description: string;
}

interface TitleScreenProps {
  title: string;
  subtitle: string;
  description: string;
  features?: [FeatureItem, FeatureItem, FeatureItem];
  coverSrc?: string;
  onStart: () => void;
}

export function TitleScreen({
  title,
  subtitle,
  description,
  features,
  coverSrc = "/cover.png",
  onStart,
}: TitleScreenProps) {
  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-stone-950 text-stone-100">
      {/* Capa de fundo (se public/cover.png existir) */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
        style={{ backgroundImage: `url(${coverSrc})` }}
      />

      {/* Brilho atmosférico subtil */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(245,158,11,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(14,165,233,0.14),_transparent_50%)]" />

      {/* Silhueta geológica em SVG com maior contraste */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full opacity-75 sm:h-80"
      >
        <defs>
          <linearGradient id="ts-river" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#0369a1" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="ts-rock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#292524" />
            <stop offset="100%" stopColor="#0c0a09" />
          </linearGradient>
        </defs>
        {/* Serra distante */}
        <path
          d="M0 210 Q 240 115 480 185 T 960 150 T 1440 205 L 1440 420 L 0 420 Z"
          fill="#1c1917"
          fillOpacity="0.85"
        />
        {/* Rio no vale */}
        <rect x="640" y="290" width="520" height="85" fill="url(#ts-river)" />
        {/* Perfil frontal */}
        <path
          d="M0 180 Q 260 180 420 210 C 560 235, 620 335, 760 335 L 1060 335 C 1180 335, 1280 250, 1440 240 L 1440 420 L 0 420 Z"
          fill="url(#ts-rock)"
          stroke="#57534e"
          strokeWidth="1.5"
        />
        {/* Linha do lençol freático */}
        <path
          d="M0 375 Q 360 360 720 375 T 1440 366"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2"
          strokeDasharray="8 8"
          strokeOpacity="0.55"
        />
      </svg>

      {/* Gradiente leve apenas para proteger a leitura do texto */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-stone-950/70 via-stone-950/25 to-stone-950/45" />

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
                  className="rounded-2xl border border-stone-800/80 bg-stone-900/75 p-4 backdrop-blur-sm transition hover:border-amber-500/40 hover:bg-stone-900/90"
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

        <div className="mt-8">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-stone-950 shadow-[0_0_25px_rgba(245,158,11,0.28)] transition hover:bg-amber-400 hover:shadow-[0_0_32px_rgba(245,158,11,0.4)]"
          >
            Começar
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </main>
    </div>
  );
}
