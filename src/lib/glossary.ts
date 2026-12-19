export interface GlossaryEntry {
  term: string;
  definition: string;
  pageRef?: string;
}

export const MB1_T1_GLOSSARY: Record<string, GlossaryEntry> = {
  perfil_topografico: {
    term: "Perfil topográfico",
    definition:
      "Representação gráfica de um corte vertical do terreno que mostra a variação da altitude ao longo de uma linha, permitindo distinguir planícies, planaltos e serras.",
    pageRef: "MB1, Tema 1",
  },
  litologia: {
    term: "Litologia",
    definition:
      "Natureza e composição mineralógica das rochas de uma região (ex.: granito, calcário, basalto), determinante na permeabilidade e na resistência à erosão.",
    pageRef: "MB1, Tema 1",
  },
  escoamento: {
    term: "Escoamento superficial",
    definition:
      "Água da precipitação que circula à superfície sobre o terreno quando a rocha é impermeável ou o solo já está saturado, aumentando o risco de cheias e erosão.",
    pageRef: "MB1, Tema 1",
  },
  infiltracao: {
    term: "Infiltração",
    definition:
      "Penetração da água no subsolo através de poros ou fraturas nas rochas permeáveis (como o calcário e o basalto fraturado), recarregando os aquíferos.",
    pageRef: "MB1, Tema 1",
  },
  bacia_hidrografica: {
    term: "Bacia hidrográfica",
    definition:
      "Área drenada por um rio principal e todos os seus afluentes, delimitada pelas linhas de festo (divisórias de águas).",
    pageRef: "MB1, Tema 1",
  },
  impermeabilizacao: {
    term: "Impermeabilização do solo",
    definition:
      "Redução da capacidade de infiltração da água devido à urbanização, alcatroamento ou remoção da cobertura vegetal, acelerando o escoamento para os vales.",
    pageRef: "MB1, Tema 1",
  },
};
