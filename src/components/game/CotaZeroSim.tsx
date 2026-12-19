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
  Trophy,
  Target,
  SlidersHorizontal,
  CheckCircle2,
  Circle,
  ArrowRight,
  Layers,
} from "lucide-react";
import { GameHud, HudMetric } from "@/components/shared/GameHud";
import { CurricularTooltip } from "@/components/shared/CurricularTooltip";
import { ReportScreen, ScenarioSummary } from "@/components/shared/ReportScreen";
import { TitleScreen } from "@/components/shared/TitleScreen";

type RockType = "granito" | "calcario" | "basalto";
type WeatherMode = "moderada" | "temporal" | "seca";
type LandCover = "floresta" | "solo_nu" | "urbanizado";
type ChallengeId = "minho" | "calcario" | "encosta" | "sandbox";

const ROCK_DATA: Record<
  RockType,
  {
    label: string;
    region: string;
    permeability: number;
    stroke: string;
    patternId: string;
  }
> = {
  granito: {
    label: "Granito",
    region: "Norte / Minho e Beira Alta",
    permeability: 18,
    stroke: "#78716c",
    patternId: "pat-granito",
  },
  calcario: {
    label: "Calcário",
    region: "Estremadura / Maciço Calcário",
    permeability: 82,
    stroke: "#a8a29e",
    patternId: "pat-calcario",
  },
  basalto: {
    label: "Basalto",
    region: "Lisboa / Açores e Madeira",
    permeability: 58,
    stroke: "#57534e",
    patternId: "pat-basalto",
  },
};

interface ChallengeConfig {
  id: ChallengeId;
  step?: string;
  label: string;
  context: string;
  lockedRock?: RockType;
  lockedWeather?: WeatherMode;
  defaultSlope: number;
  defaultCover: LandCover;
  nextId?: ChallengeId;
}

const CHALLENGES: ChallengeConfig[] = [
  {
    id: "minho",
    step: "1/3",
    label: "Cheia no Minho",
    context:
      "Esta encosta de granito foi urbanizada e sofre cheias no inverno. Protege o vale sem mudar a rocha nem parar o temporal.",
    lockedRock: "granito",
    lockedWeather: "temporal",
    defaultSlope: 75,
    defaultCover: "urbanizado",
    nextId: "calcario",
  },
  {
    id: "calcario",
    step: "2/3",
    label: "Seca Cársica",
    context:
      "Durante uma seca prolongada no Maciço Calcário, o lençol freático está a descer. Recupera o solo e usa terraços para manter a reserva hídrica.",
    lockedRock: "calcario",
    lockedWeather: "seca",
    defaultSlope: 60,
    defaultCover: "solo_nu",
    nextId: "encosta",
  },
  {
    id: "encosta",
    step: "3/3",
    label: "Encosta Urbana",
    context:
      "Em basalto fraturado sob temporal, equilibra o uso do solo e a retenção na encosta para evitar cheias e recarregar o aquífero.",
    lockedRock: "basalto",
    lockedWeather: "temporal",
    defaultSlope: 70,
    defaultCover: "urbanizado",
    nextId: "sandbox",
  },
  {
    id: "sandbox",
    label: "Modo Livre",
    context:
      "Explora livremente qualquer combinação de rocha, clima, uso do solo, declive e terraços de retenção.",
    defaultSlope: 45,
    defaultCover: "floresta",
  },
];

interface GoalCheck {
  label: string;
  done: boolean;
}

function calcHydraulics(
  rock: RockType,
  weather: WeatherMode,
  landCover: LandCover,
  slope: number,
  terraces: boolean
) {
  const basePerm = ROCK_DATA[rock].permeability;
  const coverMod =
    landCover === "floresta" ? 18 : landCover === "solo_nu" ? -10 : -34;
  const terraceBonus = terraces ? 14 : 0;
  const slopePenalty = Math.round(slope * (terraces ? 0.14 : 0.25));

  const rainIntensity =
    weather === "seca" ? 0.2 : weather === "moderada" ? 1 : 1.75;

  const rawInfiltration = basePerm + coverMod + terraceBonus - slopePenalty;
  const infiltrationPct = Math.round(Math.min(95, Math.max(5, rawInfiltration)));
  const runoffPct = Math.round(
    Math.min(98, Math.max(2, (100 - infiltrationPct) * rainIntensity * 0.7))
  );

  const aquiferLevel = Math.round(
    Math.min(
      100,
      Math.max(
        5,
        infiltrationPct *
          (weather === "seca" ? 0.55 : weather === "temporal" ? 1.15 : 0.95)
      )
    )
  );

  return { infiltrationPct, runoffPct, aquiferLevel };
}

export function CotaZeroSim() {
  const [started, setStarted] = useState(false);
  const [challenge, setChallenge] = useState<ChallengeId>("minho");
  const [rock, setRock] = useState<RockType>("granito");
  const [weather, setWeather] = useState<WeatherMode>("temporal");
  const [landCover, setLandCover] = useState<LandCover>("urbanizado");
  const [slope, setSlope] = useState(75);
  const [terraces, setTerraces] = useState(false);
  const [completed, setCompleted] = useState<Record<string, boolean>>({});

  // Valores suavizados para simular a inércia real da água e do aquífero
  const [displayRunoff, setDisplayRunoff] = useState(72);
  const [displayAquifer, setDisplayAquifer] = useState(12);

  const [isRunning, setIsRunning] = useState(true);
  const [tick, setTick] = useState(0);
  const [showReport, setShowReport] = useState(false);

  const activeChallenge =
    CHALLENGES.find((c) => c.id === challenge) ?? CHALLENGES[0];

  const selectChallenge = (id: ChallengeId) => {
    const cfg = CHALLENGES.find((c) => c.id === id) ?? CHALLENGES[0];
    setChallenge(id);
    if (cfg.lockedRock) setRock(cfg.lockedRock);
    if (cfg.lockedWeather) setWeather(cfg.lockedWeather);
    setSlope(cfg.defaultSlope);
    setLandCover(cfg.defaultCover);
    setTerraces(false);
  };

  const sim = useMemo(() => {
    const { infiltrationPct, runoffPct, aquiferLevel } = calcHydraulics(
      rock,
      weather,
      landCover,
      slope,
      terraces
    );

    let checks: GoalCheck[] = [];
    if (challenge === "minho") {
      checks = [
        {
          label: `Escoamento < 55% (atual: ${runoffPct}%)`,
          done: runoffPct < 55,
        },
      ];
    } else if (challenge === "calcario") {
      checks = [
        {
          label: `Aquífero ≥ 45% (atual: ${aquiferLevel}%)`,
          done: aquiferLevel >= 45,
        },
      ];
    } else if (challenge === "encosta") {
      checks = [
        {
          label: `Escoamento < 60% (atual: ${runoffPct}%)`,
          done: runoffPct < 60,
        },
        {
          label: `Aquífero ≥ 45% (atual: ${aquiferLevel}%)`,
          done: aquiferLevel >= 45,
        },
      ];
    }

    const challengeMet =
      challenge !== "sandbox" && checks.length > 0 && checks.every((c) => c.done);

    const runoffStatus: "ok" | "warn" | "danger" =
      runoffPct < 40 ? "ok" : runoffPct < 65 ? "warn" : "danger";
    const infStatus: "ok" | "warn" | "danger" =
      aquiferLevel >= 50 ? "ok" : aquiferLevel >= 30 ? "warn" : "danger";

    let riskLabel = "Bacia equilibrada";
    let riskStatus: "ok" | "warn" | "danger" = "ok";

    if (weather === "seca") {
      if (aquiferLevel < 30) {
        riskLabel = "Seca severa";
        riskStatus = "danger";
      } else if (aquiferLevel < 50) {
        riskLabel = "Reserva baixa";
        riskStatus = "warn";
      } else {
        riskLabel = "Reserva estável";
        riskStatus = "ok";
      }
    } else {
      if (runoffPct >= 65) {
        riskLabel = "Risco de cheia";
        riskStatus = "danger";
      } else if (runoffPct >= 40) {
        riskLabel = "Escoamento moderado";
        riskStatus = "warn";
      } else if (aquiferLevel < 30) {
        riskLabel = "Recarga fraca";
        riskStatus = "warn";
      }
    }

    return {
      infiltrationPct,
      runoffPct,
      aquiferLevel,
      riskLabel,
      riskStatus,
      runoffStatus,
      infStatus,
      checks,
      challengeMet,
    };
  }, [rock, weather, landCover, slope, terraces, challenge]);

  // Loop de animação + inércia física (lerp) da água
  useEffect(() => {
    if (!started || !isRunning || showReport) return;
    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 100);
      setDisplayRunoff((prev) => prev + (sim.runoffPct - prev) * 0.14);
      setDisplayAquifer((prev) => prev + (sim.aquiferLevel - prev) * 0.09);
    }, 110);
    return () => window.clearInterval(id);
  }, [started, isRunning, showReport, sim.runoffPct, sim.aquiferLevel]);

  useEffect(() => {
    if (sim.challengeMet && !completed[challenge]) {
      setCompleted((prev) => ({ ...prev, [challenge]: true }));
    }
  }, [sim.challengeMet, challenge, completed]);

  const completedCount = ["minho", "calcario", "encosta"].filter(
    (id) => completed[id]
  ).length;

  if (!started) {
  return (
    <TitleScreen
      badge="Módulo B1 · Tema 1"
      title="COTA ZERO"
      subtitle="Relevo · Litologia · Bacias Hidrográficas"
      description="Manipula um corte vertical de uma bacia hidrográfica em Portugal e observa, em tempo real, como a rocha, o clima, o uso do solo e os terraços de retenção influenciam as cheias, a erosão e o lençol freático."
      features={[
        {
          title: "1. Manipula o terreno",
          description:
            "Altera o uso do solo, o declive e os terraços de retenção para equilibrar a bacia.",
        },
        {
          title: "2. Supera 3 missões",
          description:
            "Resolve casos reais (Minho, Maciço Calcário e Encosta Urbana) com checklist ao vivo.",
        },
        {
          title: "3. Regista a evidência",
          description:
            "Gera o relatório Antes vs. Depois em PDF ou copia o código de validação Base64.",
        },
      ]}
      coverSrc="/cover.png"
      onStart={() => setStarted(true)}
    />
  );
}


  if (showReport) {
    const initial = calcHydraulics(
      activeChallenge.lockedRock ?? rock,
      activeChallenge.lockedWeather ?? weather,
      activeChallenge.defaultCover,
      activeChallenge.defaultSlope,
      false
    );

    const summary: ScenarioSummary[] = [
      {
        id: `${challenge}-antes`,
        title: `Estado Inicial · ${activeChallenge.label}`,
        rockType: `${(activeChallenge.lockedRock ?? rock).toUpperCase()} · ${activeChallenge.defaultCover}`,
        finalRunoffPct: initial.runoffPct,
        finalInfiltrationPct: initial.infiltrationPct,
        riskLabel: `Antes · Aquífero ${initial.aquiferLevel}%`,
      },
      {
        id: `${challenge}-depois`,
        title: `Estado Final · ${ROCK_DATA[rock].label} (${landCover}${terraces ? " + terraços" : ""})`,
        rockType: `${weather.toUpperCase()} · Declive ${slope}%`,
        finalRunoffPct: sim.runoffPct,
        finalInfiltrationPct: sim.infiltrationPct,
        riskLabel: sim.challengeMet ? "Missão Superada" : sim.riskLabel,
      },
    ];
    return (
      <ReportScreen
        gameTitle="COTA ZERO"
        results={summary}
        completedMissions={completedCount}
        totalMissions={3}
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

  // Geometria orgânica usando valores com inércia
  const peakY = Math.round(128 - slope * 0.62);
  const valleyBedY = 192;
  const riverDepth =
    weather === "seca" ? 7 : Math.max(10, Math.round(displayRunoff * 0.44));
  const riverSurfaceY = valleyBedY - riverDepth;
  const floodLineY = valleyBedY - 30;
  const isFlooding = riverSurfaceY < floodLineY;
  const waveOffset = Math.sin(tick * 0.25) * 1.8;

  const waterTableY = Math.round(233 - displayAquifer * 0.34);
  const rainDrops = weather === "seca" ? 2 : weather === "moderada" ? 10 : 20;
  const infiltrationDrops =
    weather === "seca" ? 1 : Math.max(2, Math.round(sim.infiltrationPct / 16));

  const slopePoint = (t: number) => {
    const x = 165 + t * 185;
    const smoothT = t * t * (3 - 2 * t);
    const y = peakY + 6 + smoothT * (valleyBedY - 6 - (peakY + 6));
    return { x, y };
  };

  const isEroding = landCover === "solo_nu" && weather !== "seca";

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col">
      <GameHud
        metrics={metrics}
        isRunning={isRunning}
        onToggleRun={() => setIsRunning((r) => !r)}
        onReset={() => selectChallenge(challenge)}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-4 pb-24 space-y-4">
        {/* Seletor de Missões */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {CHALLENGES.map((c) => {
              const active = c.id === challenge;
              const isDone = Boolean(completed[c.id]);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectChallenge(c.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                    active
                      ? "bg-amber-500 text-stone-950 font-semibold"
                      : isDone
                      ? "bg-emerald-950/60 text-emerald-300 border border-emerald-500/40"
                      : "bg-stone-900 text-stone-400 border border-stone-800 hover:text-stone-200"
                  }`}
                >
                  {c.id === "sandbox" ? (
                    <SlidersHorizontal className="h-3 w-3" />
                  ) : isDone ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Target className="h-3 w-3" />
                  )}
                  <span>
                    {c.step ? `${c.step} · ` : ""}
                    {c.label}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-stone-500 tabular-nums">
            Missões: {completedCount}/3
          </span>
        </div>

        {/* Card de Missão com Checklist */}
        <div
          className={`rounded-2xl border p-3.5 transition ${
            sim.challengeMet
              ? "border-emerald-500/40 bg-emerald-950/25"
              : "border-stone-800 bg-stone-900/70"
          }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold">
                {sim.challengeMet ? (
                  <Trophy className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Target className="h-4 w-4 text-amber-400" />
                )}
                <span className="text-stone-100">{activeChallenge.label}</span>
              </div>
              <p className="text-xs text-stone-400 leading-relaxed">
                {activeChallenge.context}
              </p>

              {sim.checks.length > 0 && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
                  {sim.checks.map((chk, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                        chk.done ? "text-emerald-300" : "text-amber-200"
                      }`}
                    >
                      {chk.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-amber-400/70" />
                      )}
                      {chk.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {sim.challengeMet && activeChallenge.nextId && (
              <button
                type="button"
                onClick={() => selectChallenge(activeChallenge.nextId!)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-400 transition"
              >
                {activeChallenge.nextId === "sandbox"
                  ? "Ir para Modo Livre"
                  : "Próxima Missão"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Simulador Visual Orgânico */}
        <div className="overflow-hidden rounded-2xl border border-stone-800/80 bg-stone-900 shadow-xl">
          <div className="flex items-center justify-between border-b border-stone-800/70 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-stone-100">
                {ROCK_DATA[rock].label}
              </span>
              <span className="text-stone-500">·</span>
              <span className="text-stone-400 text-[11px]">
                {ROCK_DATA[rock].region}
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                sim.riskStatus === "danger"
                  ? "bg-rose-500/15 text-rose-300"
                  : sim.riskStatus === "warn"
                  ? "bg-amber-500/15 text-amber-300"
                  : "bg-emerald-500/15 text-emerald-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sim.riskStatus === "danger"
                    ? "bg-rose-400"
                    : sim.riskStatus === "warn"
                    ? "bg-amber-400"
                    : "bg-emerald-400"
                }`}
              />
              {sim.riskLabel}
            </span>
          </div>

          <svg viewBox="0 0 600 235" className="w-full h-auto block select-none">
            <defs>
              <linearGradient id="sky-grad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={
                    weather === "temporal"
                      ? "#0b0d12"
                      : weather === "seca"
                      ? "#1e1b18"
                      : "#0c1118"
                  }
                />
                <stop
                  offset="100%"
                  stopColor={
                    weather === "temporal"
                      ? "#1c1917"
                      : weather === "seca"
                      ? "#292524"
                      : "#18181b"
                  }
                />
              </linearGradient>

              <linearGradient id="river-grad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={isFlooding ? "#fb7185" : isEroding ? "#d97706" : "#38bdf8"}
                  stopOpacity="0.88"
                />
                <stop
                  offset="100%"
                  stopColor={isFlooding ? "#9f1239" : isEroding ? "#78350f" : "#0369a1"}
                  stopOpacity="0.92"
                />
              </linearGradient>

              <linearGradient id="aquifer-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.32" />
                <stop offset="45%" stopColor="#0284c7" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.68" />
              </linearGradient>

              <clipPath id="terrain-clip">
                <path
                  d={`M 0 ${peakY} Q 95 ${peakY} 165 ${peakY + 6} C 245 ${
                    peakY + 12
                  }, 280 ${valleyBedY}, 355 ${valleyBedY} L 475 ${valleyBedY} C 515 ${valleyBedY}, 545 162, 600 156 L 600 235 L 0 235 Z`}
                />
              </clipPath>

              <pattern
                id="pat-granito"
                width="26"
                height="26"
                patternUnits="userSpaceOnUse"
              >
                <rect width="26" height="26" fill="#2d2926" />
                <path
                  d="M0 13 H26 M13 0 V13"
                  stroke="#44403c"
                  strokeWidth="0.7"
                  strokeOpacity="0.55"
                />
                <circle cx="6" cy="7" r="0.8" fill="#78716c" fillOpacity="0.5" />
                <circle cx="19" cy="19" r="0.8" fill="#78716c" fillOpacity="0.5" />
              </pattern>

              <pattern
                id="pat-calcario"
                width="30"
                height="22"
                patternUnits="userSpaceOnUse"
              >
                <rect width="30" height="22" fill="#3a3633" />
                <ellipse
                  cx="9"
                  cy="7"
                  rx="4.2"
                  ry="2"
                  fill="#1c1917"
                  fillOpacity="0.45"
                />
                <ellipse
                  cx="22"
                  cy="15"
                  rx="3.2"
                  ry="1.6"
                  fill="#1c1917"
                  fillOpacity="0.45"
                />
              </pattern>

              <pattern
                id="pat-basalto"
                width="18"
                height="30"
                patternUnits="userSpaceOnUse"
              >
                <rect width="18" height="30" fill="#1f1d1c" />
                <path
                  d="M6 0 V30 M15 0 V30"
                  stroke="#44403c"
                  strokeWidth="0.7"
                  strokeOpacity="0.45"
                />
              </pattern>
            </defs>

            <rect width="600" height="235" fill="url(#sky-grad)" />

            {/* Chuva */}
            {Array.from({ length: rainDrops }).map((_, i) => {
              const rx = ((i * 31 + tick * 3.5) % 580) + 10;
              const ry = (tick * 10 + i * 23) % 165;
              return (
                <line
                  key={`rain-${i}`}
                  x1={rx}
                  y1={ry}
                  x2={rx - 2.5}
                  y2={ry + (weather === "temporal" ? 13 : 8)}
                  stroke="#7dd3fc"
                  strokeWidth={weather === "temporal" ? "1.3" : "0.9"}
                  strokeOpacity={weather === "seca" ? 0.2 : 0.45}
                />
              );
            })}

            {/* Rio livre de x=0 a x=600 (o terreno recorta naturalmente as margens) */}
            <path
              d={`M 0 ${riverSurfaceY + waveOffset} Q 150 ${
                riverSurfaceY - waveOffset
              } 300 ${riverSurfaceY + waveOffset} T 600 ${
                riverSurfaceY - waveOffset
              } L 600 235 L 0 235 Z`}
              fill="url(#river-grad)"
            />
            <path
              d={`M 0 ${riverSurfaceY + waveOffset} Q 150 ${
                riverSurfaceY - waveOffset
              } 300 ${riverSurfaceY + waveOffset} T 600 ${
                riverSurfaceY - waveOffset
              }`}
              fill="none"
              stroke="#e0f2fe"
              strokeWidth="1.2"
              strokeOpacity="0.75"
            />

            {/* Cobertura do solo */}
            {landCover === "floresta" &&
              [0.1, 0.26, 0.42, 0.58, 0.74].map((t, i) => {
                const p = slopePoint(t);
                return (
                  <g key={`tree-${i}`}>
                    <rect
                      x={p.x - 1.2}
                      y={p.y - 9}
                      width="2.4"
                      height="10"
                      fill="#573b26"
                    />
                    <polygon
                      points={`${p.x},${p.y - 25} ${p.x - 8},${p.y - 8} ${p.x + 8},${p.y - 8}`}
                      fill="#059669"
                    />
                    <polygon
                      points={`${p.x},${p.y - 25} ${p.x},${p.y - 8} ${p.x + 8},${p.y - 8}`}
                      fill="#10b981"
                      fillOpacity="0.75"
                    />
                  </g>
                );
              })}

            {landCover === "urbanizado" &&
              [0.16, 0.36, 0.56, 0.76].map((t, i) => {
                const p = slopePoint(t);
                const h = i % 2 === 0 ? 18 : 24;
                const buildingFlooded = isFlooding && i === 3;
                const blinkAlert = buildingFlooded && tick % 8 < 4;
                return (
                  <g key={`bld-${i}`}>
                    <rect
                      x={p.x - 7}
                      y={p.y - h}
                      width="14"
                      height={h + 2}
                      fill={buildingFlooded ? "#573238" : "#44403c"}
                      stroke={buildingFlooded ? "#fb7185" : "#78716c"}
                      strokeWidth="0.8"
                    />
                    <rect
                      x={p.x - 4}
                      y={p.y - h + 4}
                      width="2.5"
                      height="2.5"
                      fill={blinkAlert ? "#fb7185" : "#fde68a"}
                      fillOpacity="0.9"
                    />
                    <rect
                      x={p.x + 1.5}
                      y={p.y - h + 4}
                      width="2.5"
                      height="2.5"
                      fill={blinkAlert ? "#fb7185" : "#fde68a"}
                      fillOpacity="0.9"
                    />
                    {buildingFlooded && (
                      <text
                        x={p.x}
                        y={p.y - h - 5}
                        fill="#fda4af"
                        fontSize="7.5"
                        fontWeight="700"
                        textAnchor="middle"
                      >
                        Inundação!
                      </text>
                    )}
                  </g>
                );
              })}

            {/* Terraços / Muretes de retenção na encosta */}
            {terraces &&
              [0.24, 0.44, 0.64, 0.8].map((t, i) => {
                const p = slopePoint(t);
                return (
                  <g key={`terrace-${i}`}>
                    <path
                      d={`M ${p.x - 10} ${p.y - 3} L ${p.x + 8} ${p.y - 3} L ${p.x + 8} ${p.y + 4}`}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

            {/* Perfil Topográfico */}
            <path
              d={`M 0 ${peakY} Q 95 ${peakY} 165 ${peakY + 6} C 245 ${
                peakY + 12
              }, 280 ${valleyBedY}, 355 ${valleyBedY} L 475 ${valleyBedY} C 515 ${valleyBedY}, 545 162, 600 156 L 600 235 L 0 235 Z`}
              fill={`url(#${ROCK_DATA[rock].patternId})`}
              stroke={ROCK_DATA[rock].stroke}
              strokeWidth="1.6"
            />

            {/* Lençol freático orgânico */}
            <g clipPath="url(#terrain-clip)">
              <path
                d={`M 0 ${waterTableY + waveOffset * 0.8} Q 150 ${
                  waterTableY - 4 - waveOffset * 0.6
                } 300 ${waterTableY + 2} T 600 ${
                  waterTableY - waveOffset * 0.8
                } L 600 235 L 0 235 Z`}
                fill="url(#aquifer-grad)"
              />
              <path
                d={`M 0 ${waterTableY + waveOffset * 0.8} Q 150 ${
                  waterTableY - 4 - waveOffset * 0.6
                } 300 ${waterTableY + 2} T 600 ${
                  waterTableY - waveOffset * 0.8
                }`}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.2"
                strokeDasharray="4 4"
                strokeOpacity="0.75"
              />

              {Array.from({ length: infiltrationDrops }).map((_, i) => {
                const ix = 35 + i * 38;
                const iy =
                  peakY +
                  14 +
                  ((tick * 1.8 + i * 19) %
                    Math.max(12, waterTableY - peakY - 12));
                return (
                  <line
                    key={`inf-${i}`}
                    x1={ix}
                    y1={iy}
                    x2={ix}
                    y2={iy + 6}
                    stroke="#38bdf8"
                    strokeWidth="1.4"
                    strokeOpacity="0.65"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            {/* Camada superficial */}
            {landCover === "floresta" && (
              <path
                d={`M 0 ${peakY} Q 95 ${peakY} 165 ${peakY + 6} C 245 ${
                  peakY + 12
                }, 280 ${valleyBedY}, 345 ${valleyBedY}`}
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
                strokeOpacity="0.65"
              />
            )}
            {landCover === "solo_nu" && (
              <path
                d={`M 0 ${peakY} Q 95 ${peakY} 165 ${peakY + 6} C 245 ${
                  peakY + 12
                }, 280 ${valleyBedY}, 345 ${valleyBedY}`}
                fill="none"
                stroke="#92400e"
                strokeWidth="3"
                strokeOpacity="0.8"
              />
            )}
            {landCover === "urbanizado" && (
              <path
                d={`M 0 ${peakY} Q 95 ${peakY} 165 ${peakY + 6} C 245 ${
                  peakY + 12
                }, 280 ${valleyBedY}, 345 ${valleyBedY}`}
                fill="none"
                stroke="#78716c"
                strokeWidth="3.5"
              />
            )}

            {/* Cota de Cheia */}
            <line
              x1="265"
              y1={floodLineY}
              x2="595"
              y2={floodLineY}
              stroke="#fb7185"
              strokeWidth="1"
              strokeDasharray="4 4"
              strokeOpacity="0.8"
            />
            <text
              x="592"
              y={floodLineY - 5}
              fill="#fda4af"
              fontSize="8.5"
              fontWeight="500"
              textAnchor="end"
            >
              Cota cheia
            </text>

            {/* Partículas de escoamento (castanhas em erosão / azuis normais / vermelhas em cheia) */}
            {Array.from({
              length: Math.max(1, Math.round(sim.runoffPct / 16)),
            }).map((_, i) => {
              const progress = ((tick * 2 + i * 22) % 100) / 100;
              const p = slopePoint(progress);
              return (
                <circle
                  key={`runoff-${i}`}
                  cx={p.x}
                  cy={p.y - 2}
                  r="2.6"
                  fill={isEroding ? "#d97706" : isFlooding ? "#fb7185" : "#38bdf8"}
                  fillOpacity="0.9"
                />
              );
            })}

            <text
              x="16"
              y={Math.max(waterTableY - 6, 178)}
              fill="#bae6fd"
              fontSize="9"
              fontWeight="500"
            >
              Nível freático · {Math.round(displayAquifer)}%
            </text>
            <text
              x="415"
              y={Math.min(valleyBedY - 4, riverSurfaceY + 14)}
              fill="#e0f2fe"
              fontSize="9.5"
              fontWeight="600"
              textAnchor="middle"
            >
              {isEroding ? "Vale (sedimentos)" : "Vale / Rio"}
            </text>
          </svg>
        </div>

        {/* Painel Único de Controlos */}
        <div className="rounded-2xl border border-stone-800/80 bg-stone-900/60 p-4 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-stone-400">
                Litologia {activeChallenge.lockedRock ? "(bloqueada na missão)" : ""}
              </span>
              <CurricularTooltip conceptKey="litologia" label="Conceito" />
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-950 p-1">
              {(Object.keys(ROCK_DATA) as RockType[]).map((key) => {
                const locked =
                  Boolean(activeChallenge.lockedRock) &&
                  activeChallenge.lockedRock !== key;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={locked}
                    onClick={() => setRock(key)}
                    className={`rounded-lg py-2 px-2 text-xs transition disabled:opacity-30 ${
                      rock === key
                        ? "bg-stone-800 text-amber-300 font-semibold shadow-sm"
                        : "text-stone-400 hover:text-stone-200"
                    }`}
                  >
                    <span>{ROCK_DATA[key].label}</span>
                    <span className="block text-[10px] font-normal opacity-65">
                      Perm. {ROCK_DATA[key].permeability}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-stone-400">
                  Clima {activeChallenge.lockedWeather ? "(fixo na missão)" : ""}
                </span>
                <CurricularTooltip conceptKey="escoamento" label="Escoamento" />
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-950 p-1">
                {(
                  [
                    { id: "moderada", label: "Chuva", icon: CloudRain, cls: "text-sky-300" },
                    { id: "temporal", label: "Temp.", icon: CloudLightning, cls: "text-rose-300" },
                    { id: "seca", label: "Seca", icon: Sun, cls: "text-amber-300" },
                  ] as const
                ).map(({ id, label, icon: Icon, cls }) => {
                  const locked =
                    Boolean(activeChallenge.lockedWeather) &&
                    activeChallenge.lockedWeather !== id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={locked}
                      onClick={() => setWeather(id)}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs transition disabled:opacity-30 ${
                        weather === id
                          ? `bg-stone-800 ${cls} font-semibold shadow-sm`
                          : "text-stone-400 hover:text-stone-200"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-stone-400">Uso do Solo</span>
                <CurricularTooltip
                  conceptKey="impermeabilizacao"
                  label="Impacto"
                />
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-950 p-1">
                <button
                  type="button"
                  onClick={() => setLandCover("floresta")}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs transition ${
                    landCover === "floresta"
                      ? "bg-stone-800 text-emerald-300 font-semibold shadow-sm"
                      : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  <Trees className="h-3.5 w-3.5" />
                  Mata
                </button>
                <button
                  type="button"
                  onClick={() => setLandCover("solo_nu")}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs transition ${
                    landCover === "solo_nu"
                      ? "bg-stone-800 text-amber-300 font-semibold shadow-sm"
                      : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  <Mountain className="h-3.5 w-3.5" />
                  Nu
                </button>
                <button
                  type="button"
                  onClick={() => setLandCover("urbanizado")}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs transition ${
                    landCover === "urbanizado"
                      ? "bg-stone-800 text-rose-300 font-semibold shadow-sm"
                      : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  Urbano
                </button>
              </div>
            </div>
          </div>

          {/* Intervenção: Terraços de Retenção + Declive */}
          <div className="grid grid-cols-1 gap-3 pt-2 border-t border-stone-800/70 sm:grid-cols-2 sm:items-center">
            <button
              type="button"
              onClick={() => setTerraces((t) => !t)}
              className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs transition ${
                terraces
                  ? "border-amber-500/70 bg-amber-500/15 text-amber-200"
                  : "border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200"
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                <Layers className="h-4 w-4" />
                Terraços / Bacias de Retenção
              </span>
              <span className="font-bold text-[10px] uppercase">
                {terraces ? "ATIVOS" : "OFF"}
              </span>
            </button>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-stone-300">
                  Declive (
                  <CurricularTooltip
                    conceptKey="perfil_topografico"
                    label="relevo"
                  />
                  )
                </span>
                <span className="font-semibold text-amber-300 tabular-nums">
                  {slope}%
                </span>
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
            </div>
          </div>
        </div>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-800/80 bg-stone-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <span className="text-[11px] text-stone-400">
            {completedCount === 3
              ? "Todas as missões concluídas!"
              : `${completedCount}/3 missões superadas`}
          </span>
          <button
            type="button"
            onClick={() => setShowReport(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 transition"
          >
            <FileText className="h-4 w-4" />
            Concluir & Relatório
          </button>
        </div>
      </footer>
    </div>
  );
}
