// unidade.js - Configuracao multiunidade do TMAC Online (Quixere + Pecem)
// Modulo unico: nenhuma tela deve ter logica propria de unidade.
// Regra de ouro: registro sem o campo "unidade" pertence a Quixere (historico).
// Este arquivo nao acessa o Firestore e nao altera nenhuma tela ao ser publicado.

export const UNIDADE_PADRAO = "quixere";

const MIN = 60 * 1000;

export const UNIDADES = {
  quixere: {
    id: "quixere",
    nome: "Quixeré",
    sigla: "QXR",
    cor: "#00d4ff",
    etapas: ["posto1", "portaria", "triagem", "carregamento", "enlonamento", "faturamento"],
    temPortaria: true,
    granelSemEnlonamento: true,
    empresas: {
      posto1: "Apodi",
      portaria: "Seguro Segurança",
      triagem: "Reforme Paletes",
      carregamento: "Ambipar",
      enlonamento: "Renaux", // desde 16/11/2026 (antes: Sousa Clean, ver empresaEnlonamentoEm)
      faturamento: "Apodi"
    },
    cargas: [
      { id: "ensacado", label: "Ensacado" },
      { id: "granel", label: "Granel" },
      { id: "bigbag", label: "Big Bag" }
    ],
    subtiposPorCarga: {
      ensacado: ["Paletizado", "Caricamat", "Container"],
      granel: ["Granel"],
      bigbag: ["Paletizado", "Container"]
    },
    cimentos: ["CP II F", "CP III", "CP V"],
    metas: {
      tmac: 130 * MIN,
      tmti: 5 * MIN,
      tmci: 20 * MIN,
      tmei: 15 * MIN,
      tmf: 8 * MIN,
      tma: 40 * MIN
    },
    pastaBackup: "Faturamento_Quixere",
    nomeBackup: "Quixere"
  },
  pecem: {
    id: "pecem",
    nome: "Pecém",
    sigla: "PCM",
    cor: "#a78bfa",
    etapas: ["posto1", "triagem", "carregamento", "enlonamento", "faturamento"],
    temPortaria: false,
    granelSemEnlonamento: true,
    empresas: {
      posto1: "Apodi",
      portaria: null,
      triagem: "Reforme Paletes",
      carregamento: "Ambipar",
      enlonamento: "Renaux",
      faturamento: "Apodi"
    },
    cargas: [
      { id: "ensacado", label: "Ensacado" },
      { id: "granel", label: "Granel" }
    ],
    subtiposPorCarga: {
      ensacado: ["Paletizado", "Despaletizado", "Container"],
      granel: ["Granel"]
    },
    cimentos: ["CP II F", "CP III", "CP IV"],
    metas: {
      tmac: 90 * MIN,
      tmti: 5 * MIN,
      tmci: 20 * MIN,
      tmei: 15 * MIN,
      tmf: 8 * MIN,
      tma: 40 * MIN
    },
    pastaBackup: "Faturamento_Pecem",
    nomeBackup: "Pecem"
  }
};

export const LISTA_UNIDADES = Object.keys(UNIDADES);

// Turnos sao iguais nas duas unidades
// Regra completa (corte 16/12/2026 07:00, A/B/C antes e D/N depois) em turnos.js
export const TURNOS = {
  D: { label: "D · 07h–19h", ini: 7, fim: 19 },
  N: { label: "N · 19h–07h", ini: 19, fim: 7 },
  A: { label: "A · 23h–07h (até 16/12)", ini: 23, fim: 7, legado: true },
  B: { label: "B · 07h–15h (até 16/12)", ini: 7, fim: 15, legado: true },
  C: { label: "C · 15h–23h (até 16/12)", ini: 15, fim: 23, legado: true }
};

// ---------- Identificacao da unidade de um registro ----------

export function ehUnidadeValida(u) {
  return Object.prototype.hasOwnProperty.call(UNIDADES, u);
}

// Unica forma permitida de ler a unidade de um documento
export function unidadeDe(c) {
  const u = c && c.unidade;
  return ehUnidadeValida(u) ? u : UNIDADE_PADRAO;
}

export function getConfig(u) {
  return UNIDADES[ehUnidadeValida(u) ? u : UNIDADE_PADRAO];
}

// filtro: "quixere" | "pecem" | "todas"
export function filtrarPorUnidade(lista, filtro) {
  if (!Array.isArray(lista)) return [];
  if (filtro === "todas") return lista;
  const alvo = ehUnidadeValida(filtro) ? filtro : UNIDADE_PADRAO;
  return lista.filter(c => unidadeDe(c) === alvo);
}

// ---------- Operadores ----------

// Operador sem o campo "unidades" pertence a Quixere
export function unidadesDoOperador(op) {
  const lista = op && Array.isArray(op.unidades) ? op.unidades.filter(ehUnidadeValida) : [];
  return lista.length ? lista : [UNIDADE_PADRAO];
}

// ---------- Unidade ativa nas telas de gestao (seletor) ----------

const CHAVE_GESTAO = "tmac_unidade_gestao";

// Link direto: ?unidade=pecem (ou quixere / todas) abre a tela de gestao nessa unidade e guarda a escolha
function unidadeGestaoDaURL() {
  try {
    const v = (new URLSearchParams(location.search).get("unidade") || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
    if (v === "todas" || ehUnidadeValida(v)) return v;
  } catch (ignore) {}
  return null;
}
let URL_GESTAO_LIDA = false;

export function getUnidadeGestao() {
  if (!URL_GESTAO_LIDA) {
    URL_GESTAO_LIDA = true;
    const daURL = unidadeGestaoDaURL();
    if (daURL) {
      try { localStorage.setItem(CHAVE_GESTAO, daURL); } catch (ignore) {}
      return daURL;
    }
  }
  try {
    const v = localStorage.getItem(CHAVE_GESTAO);
    if (v === "todas" || ehUnidadeValida(v)) return v;
  } catch (ignore) {}
  return UNIDADE_PADRAO;
}

export function setUnidadeGestao(v) {
  const valor = v === "todas" || ehUnidadeValida(v) ? v : UNIDADE_PADRAO;
  try { localStorage.setItem(CHAVE_GESTAO, valor); } catch (ignore) {}
  return valor;
}

// ---------- TV de chamada (senha.html?unidade=pecem) ----------

export function unidadeDaURL() {
  try {
    const v = new URLSearchParams(location.search).get("unidade");
    if (ehUnidadeValida(v)) return v;
  } catch (ignore) {}
  return UNIDADE_PADRAO;
}

// Quixere mantem os nomes atuais; demais unidades recebem sufixo
export function canalTV(u) {
  const id = getConfig(u).id;
  return id === UNIDADE_PADRAO ? "tmac_chamada" : "tmac_chamada_" + id;
}

export function docContadorChamadas(u, dia) {
  const id = getConfig(u).id;
  return id === UNIDADE_PADRAO ? "chamadas_contador_" + dia : "chamadas_contador_" + id + "_" + dia;
}

// ---------- Atalhos de configuracao ----------

export function metaMs(u, chave) {
  const m = getConfig(u).metas[chave];
  return typeof m === "number" ? m : null;
}

export function empresaDaEtapa(u, etapa) {
  return getConfig(u).empresas[etapa] || null;
}

export function temEtapa(u, etapa) {
  return getConfig(u).etapas.includes(etapa);
}

export function cargasDe(u) {
  return getConfig(u).cargas.slice();
}

export function subtiposDe(u, carga) {
  return (getConfig(u).subtiposPorCarga[carga] || []).slice();
}

export function cimentosDe(u) {
  return getConfig(u).cimentos.slice();
}

// Visao "todas": uniao das opcoes, sem repetir, na ordem de cadastro
export function cargasTodas() {
  const vistos = new Set();
  const out = [];
  LISTA_UNIDADES.forEach(u => getConfig(u).cargas.forEach(c => {
    if (!vistos.has(c.id)) { vistos.add(c.id); out.push(c); }
  }));
  return out;
}

export function cimentosTodos() {
  return [...new Set(LISTA_UNIDADES.flatMap(u => getConfig(u).cimentos))];
}

export function subtiposTodos() {
  return [...new Set(LISTA_UNIDADES.flatMap(u => Object.values(getConfig(u).subtiposPorCarga).flat()))];
}

// -- Empresa do Enlonamento ao longo do tempo ------------------------------
// Desde 16/11/2026 o Enlonamento das duas unidades e da Renaux.
// Antes disso, em Quixere, era da Sousa Clean (Pecem nao operava).
export const TROCA_ENLONAMENTO_ISO = "2026-11-16";
export const EMPRESA_ENL_ANTERIOR = "Sousa Clean";
function _isoFortaleza(d) {
  return d.toLocaleDateString("sv-SE", { timeZone: "America/Fortaleza" });
}
function _dataRef(c) {
  const p = [c && c.enlonamento && c.enlonamento.inicio, c && c.enlonamento && c.enlonamento.fim, c && c.entrada && c.entrada.ts];
  for (const v of p) {
    if (!v) continue;
    const d = typeof v.toDate === "function" ? v.toDate() : new Date(v);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}
// Empresa responsavel pelo Enlonamento de um caminhao (pela data do enlonamento)
export function empresaEnlonamentoEm(c) {
  const u = unidadeDe(c);
  const d = _dataRef(c);
  const iso = d ? _isoFortaleza(d) : (c && c.data) || null;
  if (u === "quixere" && iso && iso < TROCA_ENLONAMENTO_ISO) return EMPRESA_ENL_ANTERIOR;
  return UNIDADES[u].empresas.enlonamento;
}
// Nome para titulos e filtros de um periodo ("YYYY-MM-DD"): Renaux, Sousa Clean ou as duas
export function nomeEnlonamentoPeriodo(ini, fim) {
  const antes = !ini || ini < TROCA_ENLONAMENTO_ISO;
  const depois = !fim || fim >= TROCA_ENLONAMENTO_ISO;
  if (antes && depois) return EMPRESA_ENL_ANTERIOR + " / Renaux";
  return antes ? EMPRESA_ENL_ANTERIOR : "Renaux";
}
