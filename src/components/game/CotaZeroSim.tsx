"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  Lightbulb,
  Snowflake,
  Flower2,
  Leaf,
  RefreshCw,
} from "lucide-react";
import { GameHud, HudMetric } from "@/components/shared/GameHud";
import { CurricularTooltip } from "@/components/shared/CurricularTooltip";
import { ReportScreen, ScenarioSummary } from "@/components/shared/ReportScreen";
import { TitleScreen } from "@/components/shared/TitleScreen";

type RockType = "granito" | "calcario" | "basalto";
type WeatherMode = "moderada" | "temporal" | "seca";
type Season = "inverno" | "primavera" | "verao" | "outono";
type LandCover = "floresta" | "solo_nu" | "urbanizado";
type TerrainType =
  | "vale_v"
  | "planalto_carsico"
  | "planicie"
  | "encosta_escarpada"
  | "foz_urbana";

type ChallengeId =
  | "minho"
  | "calcario"
  | "leziria"
  | "encosta"
  | "erosao"
  | "cidade"
  | "sandbox";

const MISSION_IDS: ChallengeId[] = [
  "minho",
  "calcario",
  "leziria",
  "encosta",
  "erosao",
  "cidade",
];

const SHORT_LABELS: Record<ChallengeId, string> = {
  minho: "1. Minho",
  calcario: "2. Calcário",
  leziria: "3. Lezíria",
  encosta: "4. Encosta",
  erosao: "5. Erosão",
  cidade: "6. Foz",
  sandbox: "Livre",
};

const MISSION_SYNTHESIS: Record<ChallengeId, string> = {
  minho:
    "No granito impermeável, a urbanização acelera o escoamento superficial e provoca cheias rápidas nos vales em V. A vegetação (mata) e os terraços abrandam a água e reduzem o pico de cheia.",
  calcario:
    "Nos maciços calcários permeáveis, a água infiltra-se com facilidade e alimenta grandes aquíferos. Mesmo em seca de verão, a cobertura vegetal ajuda a reter humidade e a manter a reserva subterrânea.",
  leziria:
    "Nas planícies aluviais de declive suave, o solo nu favorece o arraste de sedimentos e o galgamento do leito. A floresta ripícola estabiliza as margens e melhora a infiltração.",
  encosta:
    "Em vertentes de basalto fraturado, o equilíbrio entre ocupação humana, vegetação e retenção permite simultaneamente conter cheias à superfície e recarregar o lençol freático.",
  erosao:
    "Em vertentes íngremes, o solo nu sofre forte erosão hídrica quando chove. Cobrir o solo com mata e criar terraços quebra a velocidade da água e trava a perda de solo.",
  cidade:
    "Quando não é possível demolir áreas urbanas consolidadas, as soluções baseadas em retenção (bacias, terraços e drenagem) são essenciais para reduzir o escoamento extremo em temporais.",
  sandbox:
    "A resposta de uma bacia hidrográfica depende da interação entre a litologia (permeabilidade), o declive, o uso do solo e a sazonalidade climática.",
};

const SEASON_ORDER: Season[] = ["inverno", "primavera", "verao", "outono"];

const SEASON_DATA: Record<
  Season,
  {
    label: string;
    short: string;
    rainFactor: number;
    aquiferFactor: number;
    evaporation: boolean;
  }
> = {
  inverno: {
    label: "Inverno",
    short: "Inv",
    rainFactor: 1.2,
    aquiferFactor: 1.15,
    evaporation: false,
  },
  primavera: {
    label: "Primavera",
    short: "Pri",
    rainFactor: 0.9,
    aquiferFactor: 1.0,
    evaporation: false,
  },
  verao: {
    label: "Verão",
    short: "Ver",
    rainFactor: 0.55,
    aquiferFactor: 0.72,
    evaporation: true,
  },
  outono: {
    label: "Outono",
    short: "Out",
    rainFactor: 1.05,
    aquiferFactor: 0.92,
    evaporation: false,
  },
};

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
  terrain: TerrainType;
  context: string;
  hint: string;
  lockedRock?: RockType;
  lockedWeather?: WeatherMode;
  lockedCover?: LandCover;
  defaultSeason: Season;
  minSlope?: number;
  defaultSlope: number;
  defaultCover: LandCover;
  nextId?: ChallengeId;
}

const CHALLENGES: ChallengeConfig[] = [
  {
    id: "minho",
    step: "1/6",
    label: "Garganta do Minho",
    terrain: "vale_v",
    context:
      "Vale em V estreito em granito no inverno, urbanizado na encosta. O rio sobe rápido no temporal: protege a margem sem mudar a rocha.",
    hint: "No granito impermeável, a urbanização dispara o escoamento. Passa para Mata e ativa os Terraços para travar a água.",
    lockedRock: "granito",
    lockedWeather: "temporal",
    defaultSeason: "inverno",
    defaultSlope: 75,
    defaultCover: "urbanizado",
    nextId: "calcario",
  },
  {
    id: "calcario",
    step: "2/6",
    label: "Planalto Cársico",
    terrain: "planalto_carsico",
    context:
      "Seca de verão no Maciço Calcário com evaporação elevada. Recupera a cobertura do solo para alimentar o grande aquífero subterrâneo.",
    hint: "O calcário poroso infiltra muita água se tiver Mata e Terraços ativos, mesmo com a evaporação do verão.",
    lockedRock: "calcario",
    lockedWeather: "seca",
    defaultSeason: "verao",
    defaultSlope: 45,
    defaultCover: "solo_nu",
    nextId: "leziria",
  },
  {
    id: "leziria",
    step: "3/6",
    label: "Lezíria Aluvial",
    terrain: "planicie",
    context:
      "Planície larga de inundação na primavera sob chuva moderada e solo nu. Evita o galgamento da água para fora do leito.",
    hint: "Mesmo com declive suave, o solo nu em grande escala gera escoamento e sedimentos. Refloresta a margem e ativa a retenção.",
    lockedRock: "calcario",
    lockedWeather: "moderada",
    defaultSeason: "primavera",
    defaultSlope: 15,
    defaultCover: "solo_nu",
    nextId: "encosta",
  },
  {
    id: "encosta",
    step: "4/6",
    label: "Encosta Urbana",
    terrain: "encosta_escarpada",
    context:
      "Em basalto fraturado sob temporal de outono, equilibra o uso do solo e a retenção na vertente para evitar cheias e recarregar o aquífero.",
    hint: "Combina Mata com Terraços de Retenção para descer o escoamento abaixo de 60% e subir o aquífero acima de 45%.",
    lockedRock: "basalto",
    lockedWeather: "temporal",
    defaultSeason: "outono",
    defaultSlope: 70,
    defaultCover: "urbanizado",
    nextId: "erosao",
  },
  {
    id: "erosao",
    step: "5/6",
    label: "Erosão na Beira",
    terrain: "encosta_escarpada",
    context:
      "Vertente íngreme (declive mínimo 60%) sobre granito com solo nu. Elimina o transporte de sedimentos e reduz o escoamento.",
    hint: "Cobre o solo nu com Mata e ativa os Terraços para reter a água na encosta sem poder baixar o declive abaixo de 60%.",
    lockedRock: "granito",
    lockedWeather: "moderada",
    defaultSeason: "outono",
    minSlope: 60,
    defaultSlope: 70,
    defaultCover: "solo_nu",
    nextId: "cidade",
  },
  {
    id: "cidade",
    step: "6/6",
    label: "Foz / Cidade Antiga",
    terrain: "foz_urbana",
    context:
      "Desafio final: não podes demolir a cidade histórica (Uso do Solo bloqueado em Urbano). Salva o estuário com retenção e drenagem!",
    hint: "Com a urbanização bloqueada, ativa os Terraços / Bacias de Retenção e reduz o declive efetivo até o escoamento baixar de 65%.",
    lockedRock: "basalto",
    lockedWeather: "temporal",
    lockedCover: "urbanizado",
    defaultSeason: "inverno",
    defaultSlope: 80,
    defaultCover: "urbanizado",
    nextId: "sandbox",
  },
  {
    id: "sandbox",
    label: "Modo Livre",
    terrain: "vale_v",
    context:
      "Explora livremente qualquer combinação de rocha, clima, estação do ano, uso do solo, declive e terraços.",
    hint: "Ativa o Ciclo das Estações para ver como a mesma bacia oscila suavemente entre Inverno, Primavera, Verão e Outono.",
    defaultSeason: "primavera",
    defaultSlope: 45,
    defaultCover: "floresta",
  },
];

interface GoalCheck {
  label: string;
  done: boolean;
}

function playSuccessChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // Dó - Mi - Sol
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);
      gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + i * 0.08 + 0.35
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.08);
      osc.stop(ctx.currentTime + i * 0.08 + 0.36);
    });
  } catch {
    // Sem suporte ou áudio bloqueado pelo browser
  }
}

function calcHydraulics(
  rock: RockType,
  weather: WeatherMode,
  season: Season,
  landCover: LandCover,
  slope: number,
  terraces: boolean
) {
  const basePerm = ROCK_DATA[rock].permeability;
  const coverMod =
    landCover === "floresta" ? 18 : landCover === "solo_nu" ? -10 : -34;
  const terraceBonus = terraces ? 14 : 0;
  const slopePenalty = Math.round(slope * (terraces ? 0.14 : 0.25));

  const sData = SEASON_DATA[season];
  const rainIntensity =
    (weather === "seca" ? 0.2 : weather === "moderada" ? 1 : 1.75) *
    sData.rainFactor;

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
          (weather === "seca" ? 0.55 : weather === "temporal" ? 1.15 : 0.95) *
          sData.aquiferFactor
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
  const [season, setSeason] = useState<Season>("inverno");
  const [autoCycleSeason, setAutoCycleSeason] = useState(false);
  const [landCover, setLandCover] = useState<LandCover>("urbanizado");
  const [slope, setSlope] = useState(75);
  const [terraces, setTerraces] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [completedSeasons, setCompletedSeasons] = useState<
    Record<string, string>
  >({});
  const [holdProgress, setHoldProgress] = useState(0);

  const [displayRunoff, setDisplayRunoff] = useState(72);
  const [displayAquifer, setDisplayAquifer] = useState(12);

  const [isRunning, setIsRunning] = useState(true);
  const [tick, setTick] = useState(0);
  const [showReport, setShowReport] = useState(false);

  const seasonTicksRef = useRef(0);

  const activeChallenge =
    CHALLENGES.find((c) => c.id === challenge) ?? CHALLENGES[0];

  const selectChallenge = (id: ChallengeId) => {
    const cfg = CHALLENGES.find((c) => c.id === id) ?? CHALLENGES[0];
    setChallenge(id);
    if (cfg.lockedRock) setRock(cfg.lockedRock);
    if (cfg.lockedWeather) setWeather(cfg.lockedWeather);
    setSeason(cfg.defaultSeason);
    seasonTicksRef.current = 0;
    setSlope(cfg.defaultSlope);
    setLandCover(cfg.lockedCover ?? cfg.defaultCover);
    setTerraces(false);
    setShowHint(false);
    setHoldProgress(0);
  };

  const sim = useMemo(() => {
    const { infiltrationPct, runoffPct, aquiferLevel } = calcHydraulics(
      rock,
      weather,
      season,
      landCover,
      slope,
      terraces
    );

    const isErodingNow = landCover === "solo_nu" && weather !== "seca";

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
    } else if (challenge === "leziria") {
      checks = [
        {
          label: "Eliminar erosão na planície",
          done: !isErodingNow,
        },
        {
          label: `Escoamento < 35% (atual: ${runoffPct}%)`,
          done: runoffPct < 35,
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
    } else if (challenge === "erosao") {
      checks = [
        {
          label: "Eliminar erosão (cobrir solo nu)",
          done: !isErodingNow,
        },
        {
          label: `Escoamento < 40% (atual: ${runoffPct}%)`,
          done: runoffPct < 40,
        },
      ];
    } else if (challenge === "cidade") {
      checks = [
        {
          label: "Terraços / Bacias ativos",
          done: terraces,
        },
        {
          label: `Escoamento < 65% (atual: ${runoffPct}%)`,
          done: runoffPct < 65,
        },
      ];
    }

    const checksAllDone =
      challenge !== "sandbox" && checks.length > 0 && checks.every((c) => c.done);

    const runoffStatus: "ok" | "warn" | "danger" =
      runoffPct < 40 ? "ok" : runoffPct < 65 ? "warn" : "danger";
    const infStatus: "ok" | "warn" | "danger" =
      aquiferLevel >= 50 ? "ok" : aquiferLevel >= 30 ? "warn" : "danger";

    let riskLabel = "Bacia equilibrada";
    let riskStatus: "ok" | "warn" | "danger" = "ok";

    if (weather === "seca" || (season === "verao" && aquiferLevel < 35)) {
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
      } else if (isErodingNow) {
        riskLabel = "Erosão ativa";
        riskStatus = "warn";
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
      checksAllDone,
    };
  }, [rock, weather, season, landCover, slope, terraces, challenge]);

  useEffect(() => {
    if (!started || !isRunning || showReport) return;
    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 100);
      setDisplayRunoff((prev) => prev + (sim.runoffPct - prev) * 0.08);
      setDisplayAquifer((prev) => prev + (sim.aquiferLevel - prev) * 0.05);

      if (autoCycleSeason) {
        seasonTicksRef.current += 1;
        if (seasonTicksRef.current >= 90) {
          seasonTicksRef.current = 0;
          setSeason((prev) => {
            const idx = SEASON_ORDER.indexOf(prev);
            return SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
          });
        }
      }

      if (sim.checksAllDone) {
        setHoldProgress((p) => Math.min(100, p + 4));
      } else {
        setHoldProgress((p) => Math.max(0, p - 8));
      }
    }, 110);
    return () => window.clearInterval(id);
  }, [
    started,
    isRunning,
    showReport,
    autoCycleSeason,
    sim.runoffPct,
    sim.aquiferLevel,
    sim.checksAllDone,
  ]);

  const challengeMet =
    Boolean(completed[challenge]) || (sim.checksAllDone && holdProgress >= 100);

  useEffect(() => {
    if (sim.checksAllDone && holdProgress >= 100 && !completed[challenge]) {
      setCompleted((prev) => ({ ...prev, [challenge]: true }));
      setCompletedSeasons((prev) => ({
        ...prev,
        [challenge]: SEASON_DATA[season].label,
      }));
      playSuccessChime();
    }
  }, [sim.checksAllDone, holdProgress, challenge, completed, season]);

  const completedCount = MISSION_IDS.filter((id) => completed[id]).length;

  if (!started) {
    return (
      <TitleScreen
        title="COTA ZERO"
        subtitle="Relevo · Litologia · Bacias Hidrográficas"
        description="Manipula diferentes cenários de bacias hidrográficas em Portugal — de gargantas em V a planícies de inundação e planaltos cársicos — ao longo das estações do ano e observa como a rocha, o clima e o uso do solo controlam as cheias, a erosão e os aquíferos."
        features={[
          {
            title: "1. Manipula o terreno",
            description:
              "Altera o uso do solo, o declive, os terraços e as estações do ano para equilibrar cada bacia.",
          },
          {
            title: "2. Supera 6 missões",
            description:
              "Garganta do Minho, Planalto Cársico, Lezíria, Encosta, Erosão e Foz Urbana.",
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
      activeChallenge.defaultSeason,
      activeChallenge.defaultCover,
      activeChallenge.defaultSlope,
      false
    );

    const summary: ScenarioSummary[] = [
      {
        id: `${challenge}-antes`,
        title: `Estado Inicial · ${activeChallenge.label}`,
        rockType: `${(activeChallenge.lockedRock ?? rock).toUpperCase()} · ${SEASON_DATA[activeChallenge.defaultSeason].label} · ${activeChallenge.defaultCover}`,
        finalRunoffPct: initial.runoffPct,
        finalInfiltrationPct: initial.infiltrationPct,
        riskLabel: `Antes · Aquífero ${initial.aquiferLevel}%`,
      },
      {
        id: `${challenge}-depois`,
        title: `Estado Final · ${ROCK_DATA[rock].label} (${landCover}${terraces ? " + terraços" : ""})`,
        rockType: `${weather.toUpperCase()} · ${SEASON_DATA[season].label} · Declive ${slope}%`,
        finalRunoffPct: sim.runoffPct,
        finalInfiltrationPct: sim.infiltrationPct,
        riskLabel: challengeMet ? "Missão Superada" : sim.riskLabel,
      },
    ];
    return (
      <ReportScreen
        gameTitle="COTA ZERO"
        results={summary}
        completedMissions={completedCount}
        totalMissions={MISSION_IDS.length}
        missionLog={MISSION_IDS.map((id) => ({
          id,
          label: SHORT_LABELS[id],
          done: Boolean(completed[id]),
          season: completedSeasons[id],
        }))}
        synthesisNote={MISSION_SYNTHESIS[challenge]}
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

  // Geometria dinâmica por cenário (TerrainType)
  const viewH = 248;
  const terrain = activeChallenge.terrain;

  let peakY = Math.round(128 - slope * 0.6);
  let valleyBedY = 192;
  let terrainPath = "";
  let surfacePath = "";
  let soilLinePath = "";
  let riverLabelX = 415;
  let riverLabel = "Vale / Rio";
  let floodLineY = valleyBedY - 30;
  let slopeStartX = 165;
  let slopeSpanX = 185;

  if (terrain === "planicie") {
    peakY = 152;
    valleyBedY = 188;
    slopeStartX = 95;
    slopeSpanX = 135;
    riverLabelX = 365;
    riverLabel = "Lezíria / Planície";
    floodLineY = 165;
    terrainPath = `M 0 ${peakY} L 120 ${peakY} C 160 ${peakY}, 190 ${valleyBedY}, 240 ${valleyBedY} L 500 ${valleyBedY} C 535 ${valleyBedY}, 560 ${peakY + 10}, 600 ${peakY + 8} L 600 ${viewH} L 0 ${viewH} Z`;
    surfacePath = `M 0 ${peakY} L 120 ${peakY} C 160 ${peakY}, 190 ${valleyBedY}, 240 ${valleyBedY}`;
    soilLinePath = `M 0 ${peakY + 14} L 120 ${peakY + 14} C 160 ${peakY + 14}, 190 ${valleyBedY + 14}, 240 ${valleyBedY + 14} L 500 ${valleyBedY + 14} C 535 ${valleyBedY + 14}, 560 ${peakY + 24}, 600 ${peakY + 22}`;
  } else if (terrain === "planalto_carsico") {
    peakY = 112;
    valleyBedY = 176;
    slopeStartX = 140;
    slopeSpanX = 160;
    riverLabelX = 395;
    riverLabel = "Depressão Cársica";
    floodLineY = 148;
    terrainPath = `M 0 ${peakY} L 180 ${peakY} Q 220 ${peakY} 245 ${peakY + 18} Q 275 ${peakY + 2}, 315 ${valleyBedY - 8} Q 395 ${valleyBedY + 12}, 465 ${valleyBedY - 8} Q 520 ${peakY + 16}, 600 ${peakY + 14} L 600 ${viewH} L 0 ${viewH} Z`;
    surfacePath = `M 0 ${peakY} L 180 ${peakY} Q 220 ${peakY} 245 ${peakY + 18} Q 275 ${peakY + 2}, 315 ${valleyBedY - 8}`;
    soilLinePath = `M 0 ${peakY + 14} L 180 ${peakY + 14} Q 220 ${peakY + 14} 245 ${peakY + 32} Q 275 ${peakY + 16}, 315 ${valleyBedY + 6} Q 395 ${valleyBedY + 26}, 465 ${valleyBedY + 6} Q 520 ${peakY + 30}, 600 ${peakY + 28}`;
  } else if (terrain === "foz_urbana") {
    peakY = Math.round(118 - slope * 0.45);
    valleyBedY = 194;
    slopeStartX = 135;
    slopeSpanX = 200;
    riverLabelX = 465;
    riverLabel = "Foz / Estuário";
    floodLineY = 164;
    terrainPath = `M 0 ${peakY} L 125 ${peakY} C 215 ${peakY + 8}, 270 ${valleyBedY}, 360 ${valleyBedY} L 600 ${valleyBedY} L 600 ${viewH} L 0 ${viewH} Z`;
    surfacePath = `M 0 ${peakY} L 125 ${peakY} C 215 ${peakY + 8}, 270 ${valleyBedY}, 355 ${valleyBedY}`;
    soilLinePath = `M 0 ${peakY + 14} L 125 ${peakY + 14} C 215 ${peakY + 22}, 270 ${valleyBedY + 14}, 360 ${valleyBedY + 14} L 600 ${valleyBedY + 14}`;
  } else {
    terrainPath = `M 0 ${peakY} Q 95 ${peakY} 165 ${peakY + 6} C 245 ${peakY + 12}, 280 ${valleyBedY}, 355 ${valleyBedY} L 475 ${valleyBedY} C 515 ${valleyBedY}, 545 162, 600 156 L 600 ${viewH} L 0 ${viewH} Z`;
    surfacePath = `M 0 ${peakY} Q 95 ${peakY} 165 ${peakY + 6} C 245 ${peakY + 12}, 280 ${valleyBedY}, 345 ${valleyBedY}`;
    soilLinePath = `M 0 ${peakY + 14} Q 95 ${peakY + 14} 165 ${peakY + 20} C 245 ${peakY + 26}, 280 ${valleyBedY + 14}, 355 ${valleyBedY + 14} L 475 ${valleyBedY + 14} C 515 ${valleyBedY + 14}, 545 176, 600 170`;
  }

  const riverDepth =
    weather === "seca" ? 7 : Math.max(10, Math.round(displayRunoff * 0.44));
  const riverSurfaceY = valleyBedY - riverDepth;
  const isFlooding = riverSurfaceY < floodLineY;
  const waveOffset = Math.sin(tick * 0.25) * 1.8;

  const aquiferScale = terrain === "planalto_carsico" ? 0.56 : 0.36;
  const waterTableY = Math.round(viewH - 2 - displayAquifer * aquiferScale);

  const rainDropsBack =
    weather === "seca" || season === "verao" || season === "primavera"
      ? 0
      : season === "outono"
      ? weather === "temporal"
        ? 9
        : 4
      : weather === "temporal"
      ? 16
      : 8;

  const rainDropsFront =
    weather === "seca" || season === "verao"
      ? 0
      : season === "primavera"
      ? weather === "temporal"
        ? 3
        : 0
      : season === "outono"
      ? weather === "temporal"
        ? 13
        : 7
      : weather === "temporal"
      ? 22
      : 12;

  const showClouds = weather !== "seca" && season !== "verao";
  const cloudOpacity =
    season === "primavera"
      ? 0.22
      : season === "outono"
      ? weather === "temporal"
        ? 0.62
        : 0.38
      : weather === "temporal"
      ? 0.88
      : 0.5;

  const infiltrationDrops =
    weather === "seca" || season === "verao"
      ? 0
      : season === "primavera"
      ? Math.max(1, Math.round(sim.infiltrationPct / 28))
      : season === "outono"
      ? Math.max(1, Math.round(sim.infiltrationPct / 20))
      : Math.max(2, Math.round(sim.infiltrationPct / 16));

  const slopePoint = (t: number) => {
    const x = slopeStartX + t * slopeSpanX;
    const smoothT = t * t * (3 - 2 * t);
    const y = peakY + 6 + smoothT * (valleyBedY - 6 - (peakY + 6));
    return { x, y };
  };

  const slopeVector = (t: number) => {
    const p1 = slopePoint(Math.max(0, t - 0.02));
    const p2 = slopePoint(Math.min(1, t + 0.02));
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    return { ux: dx / len, uy: dy / len };
  };

  const isEroding = landCover === "solo_nu" && weather !== "seca";
  const showEvaporation = SEASON_DATA[season].evaporation || weather === "seca";
  const minSlopeVal = activeChallenge.minSlope ?? 10;

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col">
      <GameHud
        metrics={metrics}
        isRunning={isRunning}
        onToggleRun={() => setIsRunning((r) => !r)}
        onReset={() => selectChallenge(challenge)}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-4 pb-24 space-y-4">
        {/* Seletor de Missões (largura total equilibrada) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CHALLENGES.map((c) => {
            const active = c.id === challenge;
            const isDone = Boolean(completed[c.id]);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectChallenge(c.id)}
                className={`inline-flex shrink-0 sm:flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-medium transition ${
                  active
                    ? "bg-amber-500 text-stone-950 font-semibold shadow-[0_0_16px_rgba(245,158,11,0.22)]"
                    : isDone
                    ? "bg-emerald-950/50 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-950/80"
                    : "bg-stone-900/90 text-stone-400 border border-stone-800/90 hover:border-stone-700 hover:text-stone-200"
                }`}
              >
                {c.id === "sandbox" ? (
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                ) : isDone ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : null}
                <span>{SHORT_LABELS[c.id]}</span>
              </button>
            );
          })}
        </div>

        {/* Card de Missão Ativa Refinado */}
        <div
          className={`relative overflow-hidden rounded-2xl border p-4 transition ${
            challengeMet
              ? "border-emerald-500/40 bg-gradient-to-br from-emerald-950/40 via-stone-900/80 to-stone-950"
              : "border-stone-800/90 bg-gradient-to-br from-stone-900/95 via-stone-900/75 to-stone-950"
          }`}
        >
          <div
            className={`absolute inset-y-0 left-0 w-1 ${
              challengeMet ? "bg-emerald-400" : "bg-amber-500"
            }`}
          />

          <div className="flex flex-col gap-3 pl-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${
                      challengeMet
                        ? "bg-emerald-500/15 text-emerald-400 animate-pulse"
                        : "bg-amber-500/15 text-amber-400"
                    }`}
                  >
                    {challengeMet ? (
                      <Trophy className="h-4 w-4" />
                    ) : (
                      <Target className="h-4 w-4" />
                    )}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-sm font-bold text-stone-100">
                      {activeChallenge.label}
                    </h2>
                    {activeChallenge.step && (
                      <span className="text-[11px] font-medium text-stone-500 tabular-nums">
                        Missão {activeChallenge.step}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition ${
                    showHint
                      ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                      : "border-stone-700/80 bg-stone-950/80 text-amber-300 hover:bg-stone-800"
                  }`}
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {showHint ? "Fechar dica" : "Dica"}
                </button>
              </div>

              <p className="text-xs leading-relaxed text-stone-400">
                {activeChallenge.context}
              </p>

              {showHint && (
                <p className="rounded-xl border border-amber-500/25 bg-amber-950/30 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                  {activeChallenge.hint}
                </p>
              )}

              {challengeMet && (
                <p className="rounded-xl border border-emerald-500/25 bg-emerald-950/35 px-3 py-2 text-[11px] leading-relaxed text-emerald-200">
                  {MISSION_SYNTHESIS[challenge]}
                </p>
              )}

              {sim.checks.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {sim.checks.map((chk, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                        chk.done
                          ? "border-emerald-500/40 bg-emerald-950/45 text-emerald-300"
                          : "border-amber-500/30 bg-amber-950/20 text-amber-200"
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

              {/* Barra discreta de estabilização (3s) */}
              {sim.checksAllDone && !challengeMet && (
                <div className="pt-1 space-y-1">
                  <div className="flex justify-between text-[10px] font-medium text-emerald-300">
                    <span>A estabilizar a bacia…</span>
                    <span>{Math.round(holdProgress)}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-950">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-100"
                      style={{ width: `${holdProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {challengeMet && activeChallenge.nextId && (
              <button
                type="button"
                onClick={() => selectChallenge(activeChallenge.nextId!)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-stone-950 transition hover:bg-emerald-400"
              >
                {activeChallenge.nextId === "sandbox"
                  ? "Modo Livre"
                  : "Próxima Missão"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Simulador Visual por Cenário */}
        <div className="overflow-hidden rounded-2xl border border-stone-800/80 bg-stone-900 shadow-xl">
          <div className="flex items-center justify-between border-b border-stone-800/70 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-stone-100">
                {ROCK_DATA[rock].label}
              </span>
              <span className="text-stone-500">·</span>
              <span className="text-stone-400 text-[11px]">
                {SEASON_DATA[season].label}
              </span>
              <span className="text-stone-500 hidden sm:inline">·</span>
              <span className="text-stone-500 text-[11px] hidden sm:inline">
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

          <svg
            viewBox={`0 0 600 ${viewH}`}
            className="w-full h-auto block select-none"
          >
            <defs>
              <linearGradient id="sky-grad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={
                    season === "verao" || weather === "seca"
                      ? "#211912"
                      : weather === "temporal"
                      ? "#080a0f"
                      : "#0b111a"
                  }
                />
                <stop
                  offset="100%"
                  stopColor={
                    season === "verao" || weather === "seca"
                      ? "#2f2419"
                      : weather === "temporal"
                      ? "#1a1715"
                      : "#16181e"
                  }
                />
              </linearGradient>

              <radialGradient id="sun-glow" cx="86%" cy="22%" r="32%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.28" />
                <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>

              <linearGradient id="river-grad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={
                    isFlooding ? "#fb7185" : isEroding ? "#d97706" : "#38bdf8"
                  }
                  stopOpacity="0.9"
                />
                <stop
                  offset="100%"
                  stopColor={
                    isFlooding ? "#881337" : isEroding ? "#78350f" : "#0c4a6e"
                  }
                  stopOpacity="0.95"
                />
              </linearGradient>

              <linearGradient id="aquifer-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.34" />
                <stop offset="45%" stopColor="#0284c7" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.72" />
              </linearGradient>

              <clipPath id="terrain-clip">
                <path d={terrainPath} />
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
                <circle
                  cx="19"
                  cy="19"
                  r="0.8"
                  fill="#78716c"
                  fillOpacity="0.5"
                />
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

            <rect width="600" height={viewH} fill="url(#sky-grad)" />

            {showEvaporation && (
              <>
                <rect width="600" height={viewH} fill="url(#sun-glow)" />
                <circle
                  cx="516"
                  cy="52"
                  r="18"
                  fill="#fbbf24"
                  fillOpacity="0.22"
                />
                <circle
                  cx="516"
                  cy="52"
                  r="10"
                  fill="#fde68a"
                  fillOpacity="0.35"
                />
              </>
            )}

            {showClouds && (
              <g opacity={cloudOpacity}>
                <path
                  d={`M ${-20 + ((tick * 0.4) % 40)} 38 Q 35 16 95 28 Q 145 8 205 26 Q 255 18 295 36 L 295 52 L -20 52 Z`}
                  fill="#1c1917"
                />
                <path
                  d={`M ${260 + ((tick * 0.3) % 35)} 32 Q 320 10 385 24 Q 445 6 510 24 Q 565 14 620 32 L 620 50 L 260 50 Z`}
                  fill={weather === "temporal" ? "#141317" : "#24211f"}
                />
              </g>
            )}

            {/* Serra distante */}
            <path
              d={`M 0 ${peakY + 26} Q 130 ${peakY - 6} 260 ${peakY + 18} T 520 ${peakY + 4} T 600 ${peakY + 12} L 600 ${viewH} L 0 ${viewH} Z`}
              fill="#151416"
              fillOpacity="0.8"
            />

            {/* Chuva (fundo + frente) */}
            {Array.from({ length: rainDropsBack }).map((_, i) => {
              const rx = ((i * 39 + tick * 2.6) % 590) + 5;
              const ry = (tick * 7 + i * 27) % 175;
              return (
                <line
                  key={`rain-b-${i}`}
                  x1={rx}
                  y1={ry}
                  x2={rx - 2}
                  y2={ry + 7}
                  stroke="#7dd3fc"
                  strokeWidth="0.7"
                  strokeOpacity="0.22"
                />
              );
            })}
            {Array.from({ length: rainDropsFront }).map((_, i) => {
              const rx = ((i * 31 + tick * 3.8) % 580) + 10;
              const ry = (tick * 11 + i * 23) % 170;
              return (
                <line
                  key={`rain-f-${i}`}
                  x1={rx}
                  y1={ry}
                  x2={rx - 3}
                  y2={ry + (weather === "temporal" ? 13 : 8)}
                  stroke="#7dd3fc"
                  strokeWidth={weather === "temporal" ? "1.3" : "0.9"}
                  strokeOpacity={season === "verao" ? 0.25 : 0.48}
                />
              );
            })}

            {/* Evaporação subtil no verão/seca */}
            {showEvaporation &&
              [riverLabelX - 40, riverLabelX, riverLabelX + 40].map((ex, i) => {
                const ey = riverSurfaceY - 6 - ((tick * 1.1 + i * 10) % 24);
                return (
                  <path
                    key={`evap-${i}`}
                    d={`M ${ex} ${ey} Q ${ex - 3} ${ey - 4} ${ex} ${ey - 8}`}
                    fill="none"
                    stroke="#fde68a"
                    strokeWidth="1"
                    strokeOpacity="0.38"
                    strokeLinecap="round"
                  />
                );
              })}

            {/* Rio */}
            <path
              d={`M 0 ${riverSurfaceY + waveOffset + 2} Q 150 ${
                riverSurfaceY - waveOffset + 2
              } 300 ${riverSurfaceY + waveOffset + 2} T 600 ${
                riverSurfaceY - waveOffset + 2
              } L 600 ${viewH} L 0 ${viewH} Z`}
              fill={isFlooding ? "#881337" : isEroding ? "#451a03" : "#082f49"}
              fillOpacity="0.55"
            />
            <path
              d={`M 0 ${riverSurfaceY + waveOffset} Q 150 ${
                riverSurfaceY - waveOffset
              } 300 ${riverSurfaceY + waveOffset} T 600 ${
                riverSurfaceY - waveOffset
              } L 600 ${viewH} L 0 ${viewH} Z`}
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
              strokeOpacity="0.72"
            />

            {/* Salpicos apenas quando chove */}
            {rainDropsFront > 0 &&
              [riverLabelX - 55, riverLabelX, riverLabelX + 55].map((sx, i) => {
                const phase = (tick + i * 7) % 12;
                const r = 1.5 + phase * 0.7;
                return (
                  <ellipse
                    key={`splash-${i}`}
                    cx={sx}
                    cy={riverSurfaceY + 1}
                    rx={r}
                    ry={r * 0.25}
                    fill="none"
                    stroke="#e0f2fe"
                    strokeWidth="0.8"
                    strokeOpacity={Math.max(0, 0.55 - phase * 0.045)}
                  />
                );
              })}

            {/* Ponte minimalista no cenário Foz / Cidade Antiga */}
            {terrain === "foz_urbana" && (
              <g opacity="0.9">
                <line
                  x1="340"
                  y1={floodLineY - 12}
                  x2="595"
                  y2={floodLineY - 12}
                  stroke="#a8a29e"
                  strokeWidth="3"
                />
                <line
                  x1="415"
                  y1={floodLineY - 12}
                  x2="415"
                  y2={valleyBedY + 2}
                  stroke="#78716c"
                  strokeWidth="3"
                />
                <line
                  x1="515"
                  y1={floodLineY - 12}
                  x2="515"
                  y2={valleyBedY + 2}
                  stroke="#78716c"
                  strokeWidth="3"
                />
              </g>
            )}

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
                      height="14"
                      fill="#573b26"
                    />
                    <polygon
                      points={`${p.x},${p.y - 25} ${p.x - 8},${p.y - 8} ${p.x + 8},${p.y - 8}`}
                      fill={season === "outono" ? "#b45309" : "#059669"}
                    />
                    <polygon
                      points={`${p.x},${p.y - 25} ${p.x},${p.y - 8} ${p.x + 8},${p.y - 8}`}
                      fill={season === "outono" ? "#d97706" : "#10b981"}
                      fillOpacity="0.75"
                    />
                  </g>
                );
              })}

            {landCover === "urbanizado" &&
              [0.16, 0.36, 0.56, 0.76].map((t, i) => {
                const p = slopePoint(t);
                const h = i % 2 === 0 ? 19 : 25;
                const buildingFlooded = isFlooding && i === 3;
                const blinkAlert = buildingFlooded && tick % 8 < 4;
                return (
                  <g key={`bld-${i}`}>
                    <rect
                      x={p.x - 7.5}
                      y={p.y - h}
                      width="15"
                      height={h + 10}
                      fill={buildingFlooded ? "#573238" : "#3f3b38"}
                      stroke={buildingFlooded ? "#fb7185" : "#78716c"}
                      strokeWidth="0.8"
                    />
                    <line
                      x1={p.x - 8.5}
                      y1={p.y - h}
                      x2={p.x + 8.5}
                      y2={p.y - h}
                      stroke={buildingFlooded ? "#fda4af" : "#a8a29e"}
                      strokeWidth="1.2"
                    />
                    <rect
                      x={p.x - 4.5}
                      y={p.y - h + 4}
                      width="2.5"
                      height="2.5"
                      fill={blinkAlert ? "#fb7185" : "#fde68a"}
                      fillOpacity="0.9"
                    />
                    <rect
                      x={p.x + 2}
                      y={p.y - h + 4}
                      width="2.5"
                      height="2.5"
                      fill={blinkAlert ? "#fb7185" : "#fde68a"}
                      fillOpacity="0.9"
                    />
                    <rect
                      x={p.x - 4.5}
                      y={p.y - h + 10}
                      width="2.5"
                      height="2.5"
                      fill={blinkAlert ? "#fb7185" : "#fde68a"}
                      fillOpacity={buildingFlooded ? 0.35 : 0.75}
                    />
                    <rect
                      x={p.x + 2}
                      y={p.y - h + 10}
                      width="2.5"
                      height="2.5"
                      fill={blinkAlert ? "#fb7185" : "#fde68a"}
                      fillOpacity={buildingFlooded ? 0.35 : 0.75}
                    />
                    {buildingFlooded && (
                      <g>
                        <rect
                          x={p.x - 24}
                          y={p.y - h - 16}
                          width="48"
                          height="11"
                          rx="3"
                          fill="#1c1917"
                          fillOpacity="0.88"
                          stroke="#fb7185"
                          strokeWidth="0.6"
                        />
                        <text
                          x={p.x}
                          y={p.y - h - 8.2}
                          fill="#fda4af"
                          fontSize="7"
                          fontWeight="700"
                          textAnchor="middle"
                        >
                          Inundação!
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

            {/* Terraços */}
            {terraces &&
              [0.24, 0.44, 0.64, 0.8].map((t, i) => {
                const p = slopePoint(t);
                return (
                  <path
                    key={`terrace-${i}`}
                    d={`M ${p.x - 10} ${p.y - 3} L ${p.x + 8} ${p.y - 3} L ${p.x + 8} ${p.y + 4}`}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                );
              })}

            {/* Perfil Topográfico */}
            <path
              d={terrainPath}
              fill={`url(#${ROCK_DATA[rock].patternId})`}
              stroke={ROCK_DATA[rock].stroke}
              strokeWidth="1.6"
            />
            <path
              d={soilLinePath}
              fill="none"
              stroke="#0c0a09"
              strokeWidth="1"
              strokeOpacity="0.45"
              strokeDasharray="6 6"
            />

            {/* Lençol freático */}
            <g clipPath="url(#terrain-clip)">
              <path
                d={`M 0 ${waterTableY + waveOffset * 0.8} Q 150 ${
                  waterTableY - 4 - waveOffset * 0.6
                } 300 ${waterTableY + 2} T 600 ${
                  waterTableY - waveOffset * 0.8
                } L 600 ${viewH} L 0 ${viewH} Z`}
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
                  16 +
                  ((tick * 1.8 + i * 19) %
                    Math.max(12, waterTableY - peakY - 14));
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
                d={surfacePath}
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
                strokeOpacity="0.7"
              />
            )}
            {landCover === "solo_nu" && (
              <path
                d={surfacePath}
                fill="none"
                stroke="#92400e"
                strokeWidth="3"
                strokeOpacity="0.85"
              />
            )}
            {landCover === "urbanizado" && (
              <path
                d={surfacePath}
                fill="none"
                stroke="#78716c"
                strokeWidth="3.5"
              />
            )}

            {/* Cota de cheia */}
            <line
              x1="215"
              y1={floodLineY}
              x2="594"
              y2={floodLineY}
              stroke="#fb7185"
              strokeWidth="1"
              strokeDasharray="4 4"
              strokeOpacity="0.85"
            />
            <rect
              x="542"
              y={floodLineY - 14}
              width="50"
              height="11"
              rx="3"
              fill="#1c1917"
              fillOpacity="0.82"
            />
            <text
              x="567"
              y={floodLineY - 6.2}
              fill="#fda4af"
              fontSize="7.5"
              fontWeight="600"
              textAnchor="middle"
            >
              Cota cheia
            </text>

            {/* Escoamento */}
            {Array.from({
              length: Math.max(1, Math.round(sim.runoffPct / 15)),
            }).map((_, i) => {
              const progress = ((tick * 2 + i * 21) % 100) / 100;
              const p = slopePoint(progress);
              const v = slopeVector(progress);
              const len = 7.5;
              return (
                <line
                  key={`runoff-${i}`}
                  x1={p.x - v.ux * (len / 2)}
                  y1={p.y - 2 - v.uy * (len / 2)}
                  x2={p.x + v.ux * (len / 2)}
                  y2={p.y - 2 + v.uy * (len / 2)}
                  stroke={
                    isEroding ? "#d97706" : isFlooding ? "#fb7185" : "#38bdf8"
                  }
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeOpacity="0.92"
                />
              );
            })}

            <text
              x="16"
              y={Math.max(waterTableY - 7, 190)}
              fill="#bae6fd"
              fontSize="9"
              fontWeight="500"
            >
              Nível freático · {Math.round(displayAquifer)}%
            </text>
            <text
              x={riverLabelX}
              y={Math.min(valleyBedY - 4, riverSurfaceY + 14)}
              fill="#e0f2fe"
              fontSize="9.5"
              fontWeight="600"
              textAnchor="middle"
            >
              {isEroding ? `${riverLabel} (sedimentos)` : riverLabel}
            </text>
          </svg>

          {/* Legenda visual mínima */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-stone-800/70 bg-stone-950/60 px-4 py-1.5 text-[10px] text-stone-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-3 rounded-full bg-sky-400" />
              Escoamento / Infiltração
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-3 rounded-full bg-amber-500" />
              Erosão (solo nu)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t border-dashed border-rose-400" />
              Cota de cheia
            </span>
          </div>
        </div>

        {/* Painel Único de Controlos */}
        <div className="rounded-2xl border border-stone-800/80 bg-stone-900/60 p-4 space-y-4">
          {/* Estações do Ano */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-stone-400">Estação do Ano</span>
              <button
                type="button"
                onClick={() => {
                  seasonTicksRef.current = 0;
                  setAutoCycleSeason((c) => !c);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium transition ${
                  autoCycleSeason
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    : "bg-stone-950 text-stone-400 border border-stone-800 hover:text-stone-200"
                }`}
              >
                <RefreshCw
                  className={`h-3 w-3 ${autoCycleSeason ? "animate-spin" : ""}`}
                />
                {autoCycleSeason ? "Ciclo ativo" : "Ativar ciclo"}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-stone-950 p-1">
              {(
                [
                  {
                    id: "inverno",
                    label: "Inverno",
                    icon: Snowflake,
                    cls: "text-sky-300",
                  },
                  {
                    id: "primavera",
                    label: "Prim.",
                    icon: Flower2,
                    cls: "text-emerald-300",
                  },
                  {
                    id: "verao",
                    label: "Verão",
                    icon: Sun,
                    cls: "text-amber-300",
                  },
                  {
                    id: "outono",
                    label: "Outono",
                    icon: Leaf,
                    cls: "text-orange-300",
                  },
                ] as const
              ).map(({ id, label, icon: Icon, cls }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setAutoCycleSeason(false);
                    seasonTicksRef.current = 0;
                    setSeason(id);
                  }}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs transition ${
                    season === id
                      ? `bg-stone-800 ${cls} font-semibold shadow-sm`
                      : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-stone-400">
                Litologia{" "}
                {activeChallenge.lockedRock ? "(bloqueada na missão)" : ""}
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
                  Clima{" "}
                  {activeChallenge.lockedWeather ? "(fixo na missão)" : ""}
                </span>
                <CurricularTooltip conceptKey="escoamento" label="Escoamento" />
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-950 p-1">
                {(
                  [
                    {
                      id: "moderada",
                      label: "Chuva",
                      icon: CloudRain,
                      cls: "text-sky-300",
                    },
                    {
                      id: "temporal",
                      label: "Temp.",
                      icon: CloudLightning,
                      cls: "text-rose-300",
                    },
                    {
                      id: "seca",
                      label: "Seca",
                      icon: Sun,
                      cls: "text-amber-300",
                    },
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
                <span className="font-medium text-stone-400">
                  Uso do Solo{" "}
                  {activeChallenge.lockedCover ? "(fixo na missão)" : ""}
                </span>
                <CurricularTooltip
                  conceptKey="impermeabilizacao"
                  label="Impacto"
                />
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-950 p-1">
                {(
                  [
                    {
                      id: "floresta",
                      label: "Mata",
                      icon: Trees,
                      cls: "text-emerald-300",
                    },
                    {
                      id: "solo_nu",
                      label: "Nu",
                      icon: Mountain,
                      cls: "text-amber-300",
                    },
                    {
                      id: "urbanizado",
                      label: "Urbano",
                      icon: Building2,
                      cls: "text-rose-300",
                    },
                  ] as const
                ).map(({ id, label, icon: Icon, cls }) => {
                  const locked =
                    Boolean(activeChallenge.lockedCover) &&
                    activeChallenge.lockedCover !== id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={locked}
                      onClick={() => setLandCover(id)}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs transition disabled:opacity-30 ${
                        landCover === id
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
          </div>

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
                  {activeChallenge.minSlope
                    ? ` · mín. ${activeChallenge.minSlope}%`
                    : ""}
                </span>
                <span className="font-semibold text-amber-300 tabular-nums">
                  {slope}%
                </span>
              </div>
              <input
                type="range"
                min={minSlopeVal}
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
        <div className="mx-auto flex max-w-4xl items-center justify-end px-4 py-3">
          <button
            type="button"
            onClick={() => setShowReport(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
          >
            <FileText className="h-4 w-4" />
            Concluir & Relatório
          </button>
        </div>
      </footer>
    </div>
  );
}
