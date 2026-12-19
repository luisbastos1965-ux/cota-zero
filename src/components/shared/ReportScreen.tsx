"use client";

import { useState } from "react";
import { Download, CheckCircle2, ArrowLeft } from "lucide-react";
import jsPDF from "jspdf";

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
  onBack: () => void;
}

export function ReportScreen({ gameTitle, results, onBack }: ReportScreenProps) {
  const [studentName, setStudentName] = useState("");
  const [justification, setJustification] = useState("");
  const [exportedHash, setExportedHash] = useState<string | null>(null);

  const buildHash = () => {
    const payload = JSON.stringify({
      game: gameTitle,
      student: studentName || "Anonimo",
      timestamp: new Date().toISOString(),
      results,
      justification,
    });
    return btoa(unescape(encodeURIComponent(payload))).slice(0, 40);
  };

  const handleExportPdf = () => {
    const hash = buildHash();
    setExportedHash(hash);

    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`${gameTitle} — Relatorio de Simulacao`, 14, 20);

    doc.setFontSize(11);
    doc.text(`Aluno(a): ${studentName || "Nao identificado"}`, 14, 30);
    doc.text(`Data: ${new Date().toLocaleString("pt-PT")}`, 14, 37);
    doc.text(`Codigo de verificacao (Base64): ${hash}`, 14, 44);

    let y = 58;
    doc.setFontSize(12);
    doc.text("Resultados por Cenario:", 14, y);
    y += 8;

    doc.setFontSize(10);
    results.forEach((r) => {
      doc.text(
        `• ${r.title} (${r.rockType}) | Ind. 1: ${r.finalRunoffPct}% | Ind. 2: ${r.finalInfiltrationPct}% | Estado: ${r.riskLabel}`,
        14,
        y
      );
      y += 7;
    });

    y += 8;
    doc.setFontSize(12);
    doc.text("Justificacao do(a) Aluno(a):", 14, y);
    y += 8;
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(
      justification || "Sem justificacao registada.",
      180
    );
    doc.text(lines, 14, y);

    doc.save(`relatorio-${gameTitle.toLowerCase().replace(/\s+/g, "-")}.pdf`);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-stone-400 hover:text-stone-100"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar ao simulador
      </button>

      <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5 space-y-5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-7 w-7 text-emerald-400 shrink-0" />
          <div>
            <h2 className="text-xl font-bold text-stone-100">
              Relatório Final — {gameTitle}
            </h2>
            <p className="text-xs text-stone-400">
              Sintetiza as decisões tomadas e justifica com base nos conceitos do módulo.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {results.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-stone-800 bg-stone-950 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <p className="font-semibold text-stone-200">{r.title}</p>
                <p className="text-stone-500">{r.rockType}</p>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="text-sky-300">{r.finalRunoffPct}%</span>
                <span className="text-amber-300">{r.finalInfiltrationPct}%</span>
                <span className="rounded-md bg-stone-800 px-2 py-0.5 text-stone-200">
                  {r.riskLabel}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-stone-400 mb-1">
              Nome do(a) aluno(a)
            </label>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Ex.: Ana Silva — 10.º Turismo"
              className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-100 placeholder:text-stone-600 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-400 mb-1">
              Justificação geográfica (explica o que alteraste e porquê)
            </label>
            <textarea
              rows={4}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Ex.: Ativei a indústria transformadora e a geotermia nos Açores para..."
              className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-100 placeholder:text-stone-600 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportPdf}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-stone-950 hover:bg-amber-400 active:scale-[0.99] transition"
        >
          <Download className="h-4 w-4" />
          Exportar PDF + Hash Base64
        </button>

        {exportedHash && (
          <p className="rounded-lg bg-stone-950 border border-stone-800 p-2 text-[11px] font-mono text-stone-400 break-all">
            HASH: {exportedHash}
          </p>
        )}
      </div>
    </div>
  );
}
