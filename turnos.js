// turnos.js - regra unica de turnos do TMAC Online (Quixere e Pecem)
//
// Ate 16/12/2026 06:59 (horario de Fortaleza): turnos A, B e C (historico, nao muda)
//   A = 23h-07h (conta no dia em que termina)
//   B = 07h-15h
//   C = 15h-23h
// A partir de 16/12/2026 07:00: turnos D e N
//   D = Dia   07h-19h
//   N = Noite 19h-07h (conta no dia em que comeca)
//
// O turno e calculado pelo horario de cada registro. Nada e regravado no banco.

// 16/12/2026 07:00 em Fortaleza (UTC-3) = 10:00 UTC
export const CORTE_TURNOS = new Date(Date.UTC(2026, 11, 16, 10, 0, 0));
export const CORTE_TURNOS_TXT = "16/12";

export const TURNOS_NOVOS = ["D", "N"];
export const TURNOS_LEGADOS = ["A", "B", "C"];
export const TURNOS_TODOS = ["D", "N", "A", "B", "C"];

export const TURNOS_INFO = {
  D: { id: "D", nome: "Dia",   faixa: "07h–19h", label: "D · 07h–19h", rotulo: "Turno D (07h–19h)", cor: "#ffb800", legado: false },
  N: { id: "N", nome: "Noite", faixa: "19h–07h", label: "N · 19h–07h", rotulo: "Turno N (19h–07h)", cor: "#8fa8ff", legado: false },
  A: { id: "A", nome: "A", faixa: "23h–07h", label: "A · até 16/12", rotulo: "Turno A (23h–07h, até 16/12)", cor: "#00d4ff", legado: true },
  B: { id: "B", nome: "B", faixa: "07h–15h", label: "B · até 16/12", rotulo: "Turno B (07h–15h, até 16/12)", cor: "#ffd000", legado: true },
  C: { id: "C", nome: "C", faixa: "15h–23h", label: "C · até 16/12", rotulo: "Turno C (15h–23h, até 16/12)", cor: "#a78bfa", legado: true }
};

function _data(d) {
  if (!d) return null;
  if (d instanceof Date) return isNaN(d.getTime()) ? null : d;
  if (typeof d.toDate === "function") return d.toDate();
  if (typeof d === "number" || typeof d === "string") {
    const x = new Date(d);
    return isNaN(x.getTime()) ? null : x;
  }
  return null;
}

export function ehRegimeNovo(d) {
  const x = _data(d);
  return !!x && x.getTime() >= CORTE_TURNOS.getTime();
}

// Turno de um instante: "A" | "B" | "C" (antes do corte) ou "D" | "N" (depois)
export function turnoDe(d) {
  const x = _data(d);
  if (!x) return null;
  const h = x.getHours();
  if (x.getTime() >= CORTE_TURNOS.getTime()) return h >= 7 && h < 19 ? "D" : "N";
  if (h >= 23 || h < 7) return "A";
  if (h < 15) return "B";
  return "C";
}

// Dia a que o turno pertence (meia-noite local)
// A de 23h-23h59 conta no dia seguinte; N de 00h-06h59 conta no dia anterior
export function diaDoTurno(d) {
  const x = _data(d);
  if (!x) return null;
  const t = turnoDe(x);
  const h = x.getHours();
  const dia = new Date(x.getFullYear(), x.getMonth(), x.getDate());
  if (t === "A" && h >= 23) dia.setDate(dia.getDate() + 1);
  if (t === "N" && h < 7) dia.setDate(dia.getDate() - 1);
  return dia;
}

// Mesmo dia em "YYYY-MM-DD" (horario local)
export function isoDiaDoTurno(d) {
  const x = diaDoTurno(d);
  if (!x) return null;
  const p = n => String(n).padStart(2, "0");
  return x.getFullYear() + "-" + p(x.getMonth() + 1) + "-" + p(x.getDate());
}

// Inicio de periodo antes do corte: o periodo ainda tem turnos A, B, C
// aceita Date, Timestamp ou "YYYY-MM-DD"
export function periodoTemLegado(inicio) {
  if (inicio == null || inicio === "") return false;
  let x;
  if (typeof inicio === "string" && /^\d{4}-\d{2}-\d{2}$/.test(inicio)) {
    const [a, m, dd] = inicio.split("-").map(Number);
    x = new Date(a, m - 1, dd, 0, 0, 0);
  } else {
    x = _data(inicio);
  }
  return !!x && x.getTime() < CORTE_TURNOS.getTime();
}

export function turnosDoPeriodo(inicio) {
  return periodoTemLegado(inicio) ? TURNOS_TODOS.slice() : TURNOS_NOVOS.slice();
}

export function rotuloTurno(t) {
  return (TURNOS_INFO[t] && TURNOS_INFO[t].rotulo) || t || "";
}

// Mostra/esconde botoes e opcoes de A, B e C (atributo data-turno-legado)
// Um botao selecionado nunca e escondido
export function mostrarTurnosLegados(mostrar, raiz) {
  const r = raiz || document;
  r.querySelectorAll("[data-turno-legado]").forEach(el => {
    const ativo = el.classList.contains("on") || el.selected === true;
    el.style.display = mostrar || ativo ? "" : "none";
    if (el.tagName === "OPTION") el.hidden = !(mostrar || ativo);
  });
}

// Cores das pilulas e botoes de D e N, iguais em todas as telas
export function injetarCssTurnos() {
  if (typeof document === "undefined" || document.getElementById("css-turnos-dn")) return;
  const s = document.createElement("style");
  s.id = "css-turnos-dn";
  s.textContent =
    ".t-d{background:rgba(255,184,0,.15);color:#ffb800;border:1px solid rgba(255,184,0,.35)}" +
    ".t-n{background:rgba(70,110,255,.16);color:#8fa8ff;border:1px solid rgba(110,140,255,.4)}" +
    "[data-turno='D'].on{border-color:#ffb800!important;color:#ffb800!important;background:rgba(255,184,0,.1)!important}" +
    "[data-turno='N'].on{border-color:#8fa8ff!important;color:#8fa8ff!important;background:rgba(70,110,255,.12)!important}" +
    "[data-turno-legado]{border-style:dashed!important;opacity:.75}" +
    "[data-turno-legado].on{opacity:1}";
  document.head.appendChild(s);
}

// Liga a visibilidade de A, B e C a um campo de data inicial (input type=date)
// Campo vazio = hoje. Confere a cada 1s porque algumas telas preenchem a data via codigo
export function vincularTurnosLegados(idDataIni, seletorRaiz) {
  if (typeof document === "undefined") return;
  const tick = () => {
    const raiz = document.querySelector(seletorRaiz);
    if (!raiz) return;
    const el = document.getElementById(idDataIni);
    const v = el && el.value ? el.value : null;
    const hoje0 = new Date(); hoje0.setHours(0, 0, 0, 0);
    mostrarTurnosLegados(periodoTemLegado(v || hoje0), raiz);
  };
  tick();
  setInterval(tick, 1000);
}
