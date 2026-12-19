"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CloudRain,
  CloudLightning,
  Sun,
  Trees,
  Building2,
  Mountain,
  FileText,
} from "lucide-react";
import { GameHud, HudMetric } from "@/components/shared/GameHud";
import { CurricularTooltip } from "@/components/shared/CurricularTooltip";
import { ReportScreen, ScenarioSummary } from "@/components/shared/ReportScreen";

type RockType = "granito" | "calcario" | "basalto";
type WeatherMode = "moderada" | "temporal" | "seca";
type LandCover = "floresta" | "solo_nu" | "urbanizado";

const ROCK_DATA: Record<
  RockType,
  { label: string; region: string; permeability: number; color: string; stroke: string }
> = {
  granito: {
    label: "Granito",
    region: "Norte / Minho e Beira Alta",
    permeability: 18,
    color: "#44403c",
    stroke: "#78716c",
  },
  calcario: {
    label: "Calcário",
    region: "Estremadura / Maciço Calcário",
    permeability: 82,
    color: "#57534e",
    stroke: "#a8a29e",
  },
  basalto: {
    label: "Basalto (fraturado)",
    region: "Região de Lisboa / Açores e Madeira",
    permeability: 58,
    color: "#292524",
    stroke: "#57534e",
  },
};

export function CotaZeroSim() {
  const [rock, setRock] = useState<RockType>("granito");
  const [weather, setWeather] = useState<WeatherMode>("moderada");
  const [landCover, setLandCover] = useState<LandCover>("floresta");
  const [slope, setSlope] = useState(45); // Declive da vertente (%)

  const [isRunning, setIsRunning] = useState(true);
  const [tick, setTick] = useState(0);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    if (!isRunning || showReport) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % 100), 110);
    return () => window.clearInterval(id);
  }, [isRunning, showReport]);

  const sim = useMemo(() => {
    const basePerm = ROCK_DATA[rock].permeability;
    const coverMod =
      landCover === "floresta" ? 18 : landCover === "solo_nu" ? -10 : -34;
    const slopePenalty = Math.round(slope * 0.25);

    const rainIntensity =
      weather === "seca" ? 0.2 : weather === "moderada" ? 1 : 1.75;

    const rawInfiltration = basePerm + coverMod - slopePenalty;
    const infiltrationPct = Math.round(Math.min(95, Math.max(5, rawInfiltration)));
    const runoffPct = Math.round(
      Math.min(98, Math.max(2, (100 - infiltrationPct) * rainIntensity * 0.7))
    );

    // Recarga do aquífero cai na seca, mas o calcário retém melhor
    const aquiferLevel = Math.round(
      Math.min(
        100,
        Math.max(
          5,
          infiltrationPct * (weather === "seca" ? 0.55 : weather === "temporal" ? 1.15 : 0.95)
        )
      )
    );

    const riskLabel =
      weather === "seca"
        ? aquiferLevel < 30
          ? "Seca severa no aquífero"
          : "Reserva estável"
        : runoffPct >= 65
        ? "Risco elevado de cheia"
        : runoffPct >= 40
        ? "Escoamento moderado"
        : "Bacia equilibrada";

    const runoffStatus: "ok" | "warn" | "danger" =
      runoffPct < 40 ? "ok" : runoffPct < 65 ? "warn" : "danger";
    const infStatus: "ok" | "warn" | "danger" =
      aquiferLevel >= 50 ? "ok" : aquiferLevel >= 30 ? "warn" : "danger";

    return {
      infiltrationPct,
      runoffPct,
      aquiferLevel,
      riskLabel,
      runoffStatus,
      infStatus,
    };
  }, [rock, weather, landCover, slope]);

  if (showReport) {
    const summary: ScenarioSummary[] = [
      {
        id: rock,
        title: `Perfil em ${ROCK_DATA[rock].label} (${landCover})`,
        rockType: `${weather.toUpperCase()} · Declive ${slope}%`,
        finalRunoffPct: sim.runoffPct,
        finalInfiltrationPct: sim.infiltrationPct,
        riskLabel: sim.riskLabel,
      },
    ];
    return (
      <ReportScreen
        gameTitle="COTA ZERO"
        results={summary}
        onBack={() => setShowReport(false)}
      />
    );
  }

  const metrics: [HudMetric, HudMetric, HudMetric] = [
    {
      label: "Escoamento",
      value: `${sim.runoffPct}%`,
      status: sim.runoffStatus,
    },
    {
      label: "Infiltração",
      value: `${sim.infiltrationPct}%`,
      status: sim.infStatus,
    },
    {
      label: "Aquífero",
      value: `${sim.aquiferLevel}%`,
      status: sim.infStatus,
    },
  ];

  // Altura da água no vale proporcional ao escoamento
  const valleyWaterHeight =
    weather === "seca" ? 4 : Math.max(6, Math.round(sim.runoffPct * 0.48));
  const peakY = Math.round(135 - slope * 0.85);
  const rainDrops = weather === "seca" ? 2 : weather === "moderada" ? 8 : 16;

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col">
      <GameHud
        metrics={metrics}
        isRunning={isRunning}
        onToggleRun={() => setIsRunning((r) => !r)}
        onReset={() => {
          setRock("granito");
          setWeather("moderada");
          setLandCover("floresta");
          setSlope(45);
          setTick(0);
        }}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-4 space-y-4">
        <div className="rounded-2xl border border-stone-800 bg-stone-900/70 p-3.5 text-xs text-stone-300">
          Ajusta a <CurricularTooltip conceptKey="litologia" />, o{" "}
          <CurricularTooltip conceptKey="perfil_topografico" /> e a cobertura do solo
          para equilibrar o <CurricularTooltip conceptKey="escoamento" /> e a{" "}
          <CurricularTooltip conceptKey="infiltracao" /> na{" "}
          <CurricularTooltip conceptKey="bacia_hidrografica" />.
        </div>

        {/* Simulador Visual do Perfil Topográfico */}
        <div className="overflow-hidden rounded-2xl border border-stone-800 bg-stone-900">
          <svg viewBox="0 0 600 220" className="w-full h-auto block select-none">
            {/* Céu */}
            <rect
              width="600"
              height="220"
              fill={
                weather === "temporal"
                  ? "#1c1917"
                  : weather === "seca"
                  ? "#292524"
                  : "#0c0a09"
              }
            />

            {/* Gotas de Chuva */}
            {Array.from({ length: rainDrops }).map((_, i) => {
              const rx = (i * 41 + tick * 3) % 580 + 10;
              const ry = (tick * 9 + i * 29) % 165;
              return (
                <line
                  key={`rain-${i}`}
                  x1={rx}
                  y1={ry}
                  x2={rx - 3}
                  y2={ry + (weather === "temporal" ? 16 : 10)}
                  stroke={weather === "temporal" ? "#38bdf8" : "#7dd3fc"}
                  strokeWidth={weather === "temporal" ? "2" : "1.2"}
                  strokeOpacity={weather === "seca" ? 0.4 : 0.75}
                />
              );
            })}

            {/* Perfil Topográfico (Vertente -> Vale -> Bacia) */}
            <path
              d={`M 0 ${peakY} L 180 ${peakY + 10} L 340 185 L 490 185 L 600 165 L 600 220 L 0 220 Z`}
              fill={ROCK_DATA[rock].color}
              stroke={ROCK_DATA[rock].stroke}
              strokeWidth="2"
            />

            {/* Aquífero subterrâneo */}
            <rect
              x="60"
              y={220 - Math.round(sim.aquiferLevel * 0.28)}
              width="480"
              height={Math.round(sim.aquiferLevel * 0.28)}
              fill="#0284c7"
              fillOpacity="0.4"
            />

            {/* Água acumulada no vale / rio */}
            <rect
              x="338"
              y={185 - valleyWaterHeight}
              width="154"
              height={valleyWaterHeight + 2}
              fill={sim.runoffPct >= 65 ? "#f43f5e" : "#38bdf8"}
              fillOpacity="0.8"
            />

            {/* Partículas de escoamento na vertente */}
            {Array.from({ length: Math.max(1, Math.round(sim.runoffPct / 18)) }).map(
              (_, i) => {
                const progress = ((tick * 2 + i * 25) % 100) / 100;
                const px = 180 + progress * 160;
                const py = peakY + 10 + progress * (185 - (peakY + 10));
                return (
                  <circle
                    key={`runoff-${i}`}
                    cx={px}
                    cy={py - 3}
                    r="3.5"
                    fill="#38bdf8"
                  />
                );
              }
            )}

            {/* Etiquetas no SVG */}
            <text x="16" y="24" fill="#e7e5e4" fontSize="11" fontWeight="600">
              {ROCK_DATA[rock].label} — {sim.riskLabel}
            </text>
            <text x="16" y="210" fill="#bae6fd" fontSize="9.5">
              Aquífero: {sim.aquiferLevel}%
            </text>
            <text x="355" y="176" fill="#fef3c7" fontSize="9.5" fontWeight="600">
              Vale / Rio
            </text>
          </svg>
        </div>

        {/* Seleção de Rocha (Litologia) */}
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(ROCK_DATA) as RockType[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRock(key)}
              className={`rounded-xl border p-2.5 text-center text-xs transition ${
                rock === key
                  ? "border-amber-500 bg-amber-500/20 text-amber-200 font-semibold"
                  : "border-stone-800 bg-stone-900 text-stone-400"
              }`}
            >
              <div>{ROCK_DATA[key].label}</div>
              <div className="text-[10px] opacity-70">
                Perm. {ROCK_DATA[key].permeability}%
              </div>
            </button>
          ))}
        </div>

        {/* Eventos Climáticos */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setWeather("moderada")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs transition ${
              weather === "moderada"
                ? "border-sky-500 bg-sky-500/20 text-sky-200 font-semibold"
                : "border-stone-800 bg-stone-900 text-stone-400"
            }`}
          >
            <CloudRain className="h-3.5 w-3.5" />
            Moderada
          </button>
          <button
            type="button"
            onClick={() => setWeather("temporal")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs transition ${
              weather === "temporal"
                ? "border-rose-500 bg-rose-500/20 text-rose-200 font-semibold"
                : "border-stone-800 bg-stone-900 text-stone-400"
            }`}
          >
            <CloudLightning className="h-3.5 w-3.5" />
            Temporal
          </button>
          <button
            type="button"
            onClick={() => setWeather("seca")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs transition ${
              weather === "seca"
                ? "border-amber-500 bg-amber-500/20 text-amber-200 font-semibold"
                : "border-stone-800 bg-stone-900 text-stone-400"
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            Seca
          </button>
        </div>

        {/* Cobertura do Solo */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setLandCover("floresta")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs transition ${
              landCover === "floresta"
                ? "border-emerald-500 bg-emerald-500/20 text-emerald-200 font-semibold"
                : "border-stone-800 bg-stone-900 text-stone-400"
            }`}
          >
            <Trees className="h-3.5 w-3.5" />
            Floresta
          </button>
          <button
            type="button"
            onClick={() => setLandCover("solo_nu")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs transition ${
              landCover === "solo_nu"
                ? "border-amber-500 bg-amber-500/20 text-amber-200 font-semibold"
                : "border-stone-800 bg-stone-900 text-stone-400"
            }`}
          >
            <Mountain className="h-3.5 w-3.5" />
            Solo Nu
          </button>
          <button
            type="button"
            onClick={() => setLandCover("urbanizado")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs transition ${
              landCover === "urbanizado"
                ? "border-rose-500 bg-rose-500/20 text-rose-200 font-semibold"
                : "border-stone-800 bg-stone-900 text-stone-400"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Urbano
          </button>
        </div>

        {/* Declive da Vertente */}
        <div className="rounded-2xl border border-stone-800 bg-stone-900 p-4">
          <div className="flex justify-between text-xs mb-2">
            <span className="text-stone-300 font-medium">
              Declive da vertente (relevo)
            </span>
            <span className="font-bold text-amber-300 tabular-nums">{slope}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={85}
            step={5}
            value={slope}
            onChange={(e) => setSlope(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
          <p className="mt-1 text-[11px] text-stone-500">
            Maior declive +{" "}
            <CurricularTooltip conceptKey="impermeabilizacao" label="solo impermeabilizado" />{" "}
            acelera a descida da água até ao vale.
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={() => setShowReport(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-stone-950 hover:bg-amber-400 transition"
          >
            <FileText className="h-4 w-4" />
            Concluir & Relatório
          </button>
        </div>
      </main>
    </div>
  );
}
