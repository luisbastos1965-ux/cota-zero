"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Check, Copy, Printer } from "lucide-react";

export interface ScenarioSummary {
  id: string;
  title: string;
  rockType: string;
  finalRunoffPct: number;
  finalInfiltrationPct: number;
  riskLabel: string;
}

interface ReportScreenProps {
  gameTitle: string;
  results: ScenarioSummary[];
  completedMissions?: number;
  totalMissions?: number;
  onBack: () => void;
}

export function ReportScreen({
  gameTitle,
  results,
  completedMissions,
  totalMissions,
  onBack,
}: ReportScreenProps) {
  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [copied, setCopied] = useState(false);

  const validationCode = useMemo(() => {
    const payload = JSON.stringify({
      game: gameTitle,
      student: studentName.trim() || "N/A",
      turma: studentClass.trim() || "N/A",
      missions:
        totalMissions !== undefined
          ? `${completedMissions ?? 0}/${totalMissions}`
          : undefined,
      results,
      ts: new Date().toISOString(),
    });
    try {
      return btoa(unescape(encodeURIComponent(payload)));
    } catch {
      return "";
    }
  }, [gameTitle, studentName, studentClass, completedMissions, totalMissions, results]);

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
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-800 bg-stone-900 px-3 py-2 text-xs text-stone-300 hover:bg-stone-800 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao simulador
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 transition"
          >
            <Printer className="h-4 w-4" />
            Imprimir / Guardar PDF
          </button>
        </div>

        {/* Cabeçalho do Relatório */}
        <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                Relatório de Simulação
              </p>
              <h1 className="text-2xl font-black tracking-wide text-stone-100">
                {gameTitle}
              </h1>
            </div>
            {totalMissions !== undefined && (
              <span className="rounded-full border border-emerald-500/40 bg-emerald-950/50 px-3 py-1 text-xs font-semibold text-emerald-300">
                Missões: {completedMissions ?? 0}/{totalMissions}
              </span>
            )}
          </div>

          {/* Identificação opcional do aluno */}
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

        {/* Resumo Antes vs. Depois */}
        <div className="space-y-3">
          {results.map((r) => (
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
                <div className="rounded-xl bg-stone-950 px-3 py-2">
                  <span className="text-stone-500">Escoamento: </span>
                  <span className="font-semibold text-stone-200 tabular-nums">
                    {r.finalRunoffPct}%
                  </span>
                </div>
                <div className="rounded-xl bg-stone-950 px-3 py-2">
                  <span className="text-stone-500">Infiltração: </span>
                  <span className="font-semibold text-stone-200 tabular-nums">
                    {r.finalInfiltrationPct}%
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Código de Validação Base64 */}
        <div className="rounded-2xl border border-stone-800 bg-stone-900 p-4 space-y-2 print:hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-stone-300">
              Código de validação (Base64)
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1 text-[11px] font-medium text-stone-200 hover:bg-stone-700 transition"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar código
                </>
              )}
            </button>
          </div>
          <p className="break-all rounded-xl bg-stone-950 p-2.5 font-mono text-[10px] text-stone-500">
            {validationCode}
          </p>
        </div>
      </div>
    </div>
  );
}
