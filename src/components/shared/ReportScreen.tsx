"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Printer,
  Sparkles,
} from "lucide-react";

export interface ScenarioSummary {
  id: string;
  title: string;
  rockType: string;
  finalRunoffPct: number;
  finalInfiltrationPct: number;
  riskLabel: string;
}

export interface MissionLogItem {
  id: string;
  label: string;
  done: boolean;
  season?: string;
}

interface ReportScreenProps {
  gameTitle: string;
  results: ScenarioSummary[];
  completedMissions?: number;
  totalMissions?: number;
  missionLog?: MissionLogItem[];
  synthesisNote?: string;
  onBack: () => void;
}

export function ReportScreen({
  gameTitle,
  results,
  completedMissions = 0,
  totalMissions,
  missionLog,
  synthesisNote,
  onBack,
}: ReportScreenProps) {
  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [copied, setCopied] = useState(false);

  const deltaRunoff =
    results.length >= 2
      ? results[1].finalRunoffPct - results[0].finalRunoffPct
      : null;
  const deltaInfiltration =
    results.length >= 2
      ? results[1].finalInfiltrationPct - results[0].finalInfiltrationPct
      : null;

  // Conversão para a escala de 0 a 20 valores
  const grade20 =
    totalMissions && totalMissions > 0
      ? Number(((completedMissions / totalMissions) * 20).toFixed(1))
      : null;

  const gradeBadgeCls =
    grade20 === null
      ? ""
      : grade20 >= 14
      ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-300"
      : grade20 >= 10
      ? "border-amber-500/40 bg-amber-950/40 text-amber-300"
      : "border-rose-500/40 bg-rose-950/40 text-rose-300";

  const validationCode = useMemo(() => {
    const payload = JSON.stringify({
      game: gameTitle,
      student: studentName.trim() || "N/A",
      turma: studentClass.trim() || "N/A",
      missions:
        totalMissions !== undefined
          ? `${completedMissions}/${totalMissions}`
          : undefined,
      grade20,
      missionLog: missionLog
        ?.filter((m) => m.done)
        .map((m) => ({
          id: m.id,
          season: m.season,
        })),
      results,
      ts: new Date().toISOString(),
    });
    try {
      return btoa(unescape(encodeURIComponent(payload)));
    } catch {
      return "";
    }
  }, [
    gameTitle,
    studentName,
    studentClass,
    completedMissions,
    totalMissions,
    grade20,
    missionLog,
    results,
  ]);

  const handleCopy = async () => {
    if (!validationCode) return;
    await navigator.clipboard.writeText(validationCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 px-4 py-6">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center justify-between print:hidden">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-800 bg-stone-900 px-3 py-2 text-xs text-stone-300 transition hover:bg-stone-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao simulador
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
          >
            <Printer className="h-4 w-4" />
            Imprimir / Guardar PDF
          </button>
        </div>

        {/* Cabeçalho com Nota (0–20) */}
        <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                Relatório de Simulação
              </p>
              <h1 className="text-2xl font-black tracking-wide text-stone-100">
                {gameTitle}
              </h1>
            </div>

            {totalMissions !== undefined && (
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-stone-700 bg-stone-950 px-3 py-1 text-xs font-medium text-stone-300 tabular-nums">
                  {completedMissions}/{totalMissions} missões
                </span>
                {grade20 !== null && (
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold tabular-nums ${gradeBadgeCls}`}
                  >
                    {grade20.toFixed(1).replace(".", ",")} / 20
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-stone-400">
                Nome do aluno (opcional)
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Ex.: Ana Silva"
                className="w-full rounded-xl border border-stone-800 bg-stone-950 px-3 py-2 text-xs text-stone-100 placeholder:text-stone-600 focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-stone-400">
                Turma (opcional)
              </label>
              <input
                type="text"
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                placeholder="Ex.: 10.º A"
                className="w-full rounded-xl border border-stone-800 bg-stone-950 px-3 py-2 text-xs text-stone-100 placeholder:text-stone-600 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Estado das Missões (com a Estação registada) */}
        {missionLog && missionLog.length > 0 && (
          <div className="rounded-2xl border border-stone-800 bg-stone-900/70 p-4 space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Progresso das Missões
            </h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {missionLog.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] ${
                    m.done
                      ? "border-emerald-500/35 bg-emerald-950/35 text-emerald-200"
                      : "border-stone-800 bg-stone-950/70 text-stone-500"
                  }`}
                >
                  {m.done ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-600" />
                  )}
                  <div className="leading-tight">
                    <span className="block font-medium">{m.label}</span>
                    {m.done && m.season && (
                      <span className="text-[10px] text-emerald-400/80">
                        {m.season}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Resumo Antes vs. Depois + Variação */}
        <div className="space-y-3">
          {results.map((r, i) => (
            <div
              key={r.id}
              className="rounded-2xl border border-stone-800 bg-stone-900/70 p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-stone-100">
                    {r.title}
                  </h2>
                  <p className="text-[11px] text-stone-400">{r.rockType}</p>
                </div>
                <span className="rounded-full bg-stone-800 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                  {r.riskLabel}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-stone-950 px-3 py-2">
                  <span className="text-stone-500">Escoamento:</span>
                  <span className="font-semibold text-stone-200 tabular-nums">
                    {r.finalRunoffPct}%
                    {i === 1 && deltaRunoff !== null && (
                      <span
                        className={`ml-1.5 text-[10px] ${
                          deltaRunoff <= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        ({deltaRunoff > 0 ? `+${deltaRunoff}` : deltaRunoff} p.p.)
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-stone-950 px-3 py-2">
                  <span className="text-stone-500">Infiltração:</span>
                  <span className="font-semibold text-stone-200 tabular-nums">
                    {r.finalInfiltrationPct}%
                    {i === 1 && deltaInfiltration !== null && (
                      <span
                        className={`ml-1.5 text-[10px] ${
                          deltaInfiltration >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        (
                        {deltaInfiltration > 0
                          ? `+${deltaInfiltration}`
                          : deltaInfiltration}{" "}
                        p.p.)
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Síntese Causa-Efeito */}
        {synthesisNote && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Síntese Geográfica (Causa → Efeito)</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-stone-300">
              {synthesisNote}
            </p>
          </div>
        )}

        {/* Botão discreto para copiar o código (sem mostrar o texto Base64) */}
        <div className="flex items-center justify-end print:hidden">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-800 bg-stone-900 px-3 py-2 text-[11px] font-medium text-stone-400 transition hover:bg-stone-800 hover:text-stone-200"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Código copiado!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copiar código de validação
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
