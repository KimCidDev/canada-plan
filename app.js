"use strict";
/* Acesso aos dados: só estas funções tocam na fonte. O resto da página
   recebe o resultado de lerDados() e desenha.
   v1: a fonte é o arquivo dados.js. v2: trocar por um backend com login. */
function lerDados() {
  return new Promise((ok, erro) => {
    const s = document.createElement("script");
    s.src = "dados.js?" + Date.now(); // evita mostrar uma versão antiga guardada no navegador
    s.onload = () => { try { ok(DADOS); } catch (e) { erro(e); } };
    s.onerror = erro;
    document.head.append(s);
  });
}
async function salvarStatus(etapaId, status) {
  throw new Error("v1 somente leitura: altere o status em dados.js.");
}
async function registrarCandidatura(candidatura) {
  throw new Error("v1 somente leitura: inclua a candidatura em dados.js.");
}

(async () => {
  const STATUS_ETAPA = { "nao-iniciado": "Não iniciado", "em-andamento": "Em andamento", "travado": "Travado", "concluido": "Concluído" };
  const STATUS_CAND = { "a-enviar": "A enviar", "enviada": "Enviada", "em-conversa": "Em conversa", "proposta": "Proposta", "encerrada": "Encerrada" };
  const STATUS_BLOCO = { "a-definir": "A definir", "janela-escolhida": "Janela escolhida", "comprada": "Comprada", "realizada": "Realizada" };
  const PESSOAS = ["Isabel", "Kim"];

  const ABAS = ["resumo", "etapas", "numeros", "candidaturas", "viagens"];
  const CALMO = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const AVIAO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22.500 12c0-1-1.600-1.700-4-1.700h-3.800L9.600 3H7.300l2.500 7.300H6.200L4.400 8H2.700l1 4-1 4h1.700l1.800-2.300h3.600L7.300 21h2.300l5.100-7.300h3.800c2.400 0 4-.7 4-1.700z"/></svg>`;

  const $ = id => document.getElementById(id);
  const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ou = t => esc(t || "a definir");
  const num = v => Number(v).toLocaleString("pt-BR", { minimumFractionDigits: Number.isInteger(Number(v)) ? 0 : 2, maximumFractionDigits: 2 });
  const cad = v => "CAD\u00a0" + num(v);
  const dataBR = iso => /^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? iso.split("-").reverse().join("/") : "a definir";
  const linkValido = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
  // Status escrito errado nos dados aparece como tal, em vez de sumir ou contar no progresso.
  const nomeStatus = (mapa, s) => Object.hasOwn(mapa, s) ? mapa[s] : s ? `Status não reconhecido: ${s}` : "A definir";
  const classe = s => Object.hasOwn(STATUS_ETAPA, s) ? s : "nao-iniciado";

  function lerNumero(texto) {
    let t = String(texto).replace(/[^\d.,-]/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    return t === "" || !isFinite(t) ? null : Number(t);
  }

  let d;
  try { d = await lerDados(); }
  catch {
    $("titulo").textContent = "Os dados não carregaram";
    $("subtitulo").textContent = "Recarregue a página. Se continuar, há um erro de digitação no dados.js: confira vírgulas, aspas e chaves da última alteração.";
    document.querySelectorAll("nav, main, footer, #abertura, #globo").forEach(e => { e.hidden = true; });
    return;
  }

  const etapas = d.colunas.flatMap(c => c.etapas.map(e => ({ ...e, dependeDaRenda: !!c.dependeDaRenda })));
  const rendaOk = d.rendaConfirmada === "sim";
  const n = d.numeros;
  const sobraRef = n.rendaLiquida - n.custoCasas;
  const metaRef = n.viagens * n.custoPorViagem + n.reservaDocumentos;

  function desenharCabecalho() {
    $("titulo").textContent = d.titulo.replace("–", "\u2060–\u2060"); // não quebra "Brasil–Canadá"
    $("subtitulo").textContent = d.meta + " " + d.regraCriancas;
    $("atualizado").textContent = "Dados atualizados em " + dataBR(d.atualizadoEm);
    const feitas = etapas.filter(e => e.status === "concluido").length;
    $("progresso").innerHTML = `
      <div class="progresso-linha"><strong>${Math.round(feitas / etapas.length * 100)}% do plano</strong><span>${feitas} de ${etapas.length} etapas concluídas</span></div>
      <div class="trilho">${d.colunas.map(c => `<div class="trilho-grupo"><div class="trilho-segs">${c.etapas.map(e => {
        const t = esc(`${e.titulo}: ${nomeStatus(STATUS_ETAPA, e.status).toLowerCase()}`);
        return `<button type="button" class="seg f-${classe(e.status)}" data-etapa="${esc(e.id)}" aria-label="${t}" title="${t}"></button>`;
      }).join("")}</div><span class="trilho-nome">${esc(c.titulo)}</span></div>`).join("")}</div>
      <div class="legenda">${Object.entries(STATUS_ETAPA).map(([s, t]) => `<span><i class="marca f-${s}"></i>${t}</span>`).join("")}</div>`;
  }

  // Próximo passo: primeiro o que está em andamento, depois o não iniciado, na ordem do quadro.
  // "Depois de liberar" só entra quando a renda está confirmada.
  function desenharSituacao() {
    const travadas = etapas.filter(e => e.status === "travado");
    $("situacao").innerHTML = PESSOAS.map(p => {
      const minhas = etapas.filter(e => e.responsaveis.includes(p) && (!e.dependeDaRenda || rendaOk));
      const [a, b] = ["em-andamento", "nao-iniciado"].flatMap(s => minhas.filter(e => e.status === s));
      return a
        ? `<button type="button" class="passo-card" data-etapa="${esc(a.id)}"><h2>Próximo passo de ${p}</h2><strong>${esc(a.titulo)}</strong><span class="secundario">Prazo: ${ou(a.prazo)}${b ? `. Em seguida: ${esc(b.titulo)}` : ""}.</span></button>`
        : `<div class="passo-card"><h2>Próximo passo de ${p}</h2><span class="secundario">Nenhuma etapa disponível agora.</span></div>`;
    }).join("") + `<div class="passo-card"><h2>Travado</h2>${travadas.length
      ? `<div class="travadas">${travadas.map(e => `<button type="button" data-etapa="${esc(e.id)}">${esc(e.titulo)}</button>`).join("")}</div>`
      : `<span class="secundario">Nenhuma etapa travada.</span>`}</div>`;
    $("texto-liberacao").textContent = d.textoLiberacao;
    $("renda-confirmada").textContent = rendaOk ? "Sim" : "Ainda não";
  }

  function desenharQuadro() {
    $("quadro").innerHTML = d.colunas.map(c => `<div class="coluna"><h3>${esc(c.titulo)}</h3>
      ${c.dependeDaRenda ? `<p class="coluna-nota">${rendaOk ? "Renda líquida confirmada." : "Aguarda a confirmação da renda líquida."}</p>` : ""}
      ${c.etapas.map(e => `<article class="cartao" id="etapa-${esc(e.id)}">
          <h4>${esc(e.titulo)}</h4>
          <p class="selo s-${classe(e.status)}">${e.status === "concluido" ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.500l5 5L20 6.500"/></svg>` : `<i class="marca f-${classe(e.status)}"></i>`}${esc(nomeStatus(STATUS_ETAPA, e.status))}</p>
          <dl><dt>Responsável</dt><dd>${ou(e.responsaveis.join(" + "))}</dd><dt>Prazo</dt><dd>${ou(e.prazo)}</dd>
          ${e.previsao ? `<dt>Previsão</dt><dd>${esc(e.previsao)}</dd>` : ""}</dl>
          <p>${esc(e.descricao)}</p>
          ${(e.links || []).map(l => `<p><a href="${esc(linkValido(l.url))}" target="_blank" rel="noopener noreferrer">${esc(l.texto)}</a></p>`).join("")}
        </article>`).join("")}</div>`).join("");
  }

  function desenharNumeros() {
    $("valores").innerHTML = [
      [n.rendaLiquida, "Renda líquida conjunta de referência, por mês"],
      [sobraRef, "Para guardar por mês, quando a renda estiver garantida"],
      [metaRef, "Meta estimada: viagens e documentação"]
    ].map(([v, t]) => `<div><dt>${t}</dt><dd data-valor="${v}">${cad(v)}</dd></div>`).join("");
    $("composicao").innerHTML = Array.from({ length: n.viagens }, (_, i) => `<span style="--peso:${n.custoPorViagem};--i:${i}">${AVIAO}</span>`).join("") +
      `<span class="reserva" style="--peso:${n.reservaDocumentos};--i:${n.viagens}"></span>`;
    $("composicao-nota").innerHTML = `<span>${n.viagens} viagens: ${cad(n.viagens * n.custoPorViagem)}</span><span>Reserva: ${cad(n.reservaDocumentos)}</span>`;
    $("base").textContent = `Manter as duas casas custa ${cad(n.custoCasas)} por mês. ${cad(n.rendaLiquida)} − ${cad(n.custoCasas)} = ${cad(sobraRef)}. ` +
      `A meta soma ${n.viagens} viagens × ${cad(n.custoPorViagem)} + ${cad(n.reservaDocumentos)} de reserva provisória para documentação e imigração. ` +
      (sobraRef > 0 ? `O cálculo usa ${Math.ceil(metaRef / sobraRef)} meses de aporte, sem data de início fixa. ` : "") +
      `O casamento civil no Brasil é custo à parte, em reais.`;
  }

  function desenharCenarios() {
    $("lista-cenarios").innerHTML = d.cenarios.map(c => `<article class="cenario"><h3>${esc(c.titulo)}</h3><p>${esc(c.descricao)}</p>
      <p class="secundario">Renda líquida: ${c.rendaLiquida == null ? "a definir" : cad(c.rendaLiquida) + " por mês"}</p></article>`).join("");
  }

  function desenharCandidaturas() {
    $("lista-passos").innerHTML = d.passosCandidatura.map((p, i) => `<li style="--i:${i}"><span class="n">${i + 1}</span><div><h3>${esc(p.titulo)}</h3><p>${esc(p.descricao)}</p></div></li>`).join("");
    const lista = [...d.candidaturas].sort((a, b) => (b.data || "").localeCompare(a.data || ""));
    $("cand-linhas").innerHTML = !lista.length
      ? `<tr><td class="vazia" colspan="6">Nenhuma candidatura registrada ainda</td></tr>`
      : lista.map(c => {
          const u = linkValido(c.link);
          return `<tr><td data-rotulo="Pessoa">${ou(c.pessoa)}</td><td data-rotulo="Vaga"><strong>${ou(c.vaga)}</strong></td>
            <td data-rotulo="Empresa">${ou(c.empresa)}</td>
            <td data-rotulo="Link">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir vaga: ${esc(c.vaga)}">Abrir vaga</a>` : "a definir"}</td>
            <td data-rotulo="Data">${dataBR(c.data)}</td>
            <td data-rotulo="Status">${esc(nomeStatus(STATUS_CAND, c.status))}</td></tr>`;
        }).join("");
  }

  function desenharBlocos() {
    $("regra-compra").textContent = d.regraCompra;
    $("condicoes-compra").textContent = d.condicoesCompra;
    $("lista-blocos").innerHTML = d.blocos.map((b, i) => `<article class="bilhete${i === 0 ? " primeiro" : ""}" style="--i:${i}"><div class="bilhete-papel">
      <div class="voo"><h3>Bloco ${esc(b.id)}${i === 0 ? " <span>primeiro</span>" : ""}</h3>
        <div class="voo-linha" role="img" aria-label="De Vitória da Conquista a Calgary"><b>VDC</b><span class="pista">${AVIAO}</span><b>YYC</b></div>
        <div class="cidades" aria-hidden="true"><span>Vitória da Conquista</span><span>Calgary</span></div></div>
      <dl><div><dt>Janela principal</dt><dd>${ou(b.janelaPrincipal)}</dd></div>
        <div><dt>Janela de reserva</dt><dd>${ou(b.janelaReserva)}</dd></div>
        <div><dt>Status</dt><dd>${esc(nomeStatus(STATUS_BLOCO, b.status)).replace(/^A definir$/, "a definir")}</dd></div>
        <div><dt>Custo real</dt><dd>${b.custoReal == null ? "a definir após a viagem" : cad(b.custoReal)}</dd></div></dl></div></article>`).join("");
  }

  /* Simulador: só calcula na tela, não altera nem salva dados do plano. */
  function ligarSimulador() {
    const campos = { "sim-renda": n.rendaLiquida, "sim-casas": n.custoCasas, "sim-meta": metaRef };
    function simular() {
      const [renda, casas, meta] = Object.keys(campos).map(id => lerNumero($(id).value));
      const r = $("sim-resultado"), pinos = $("sim-meses");
      pinos.innerHTML = "";
      if ([renda, casas, meta].some(v => v === null || v < 0)) { r.textContent = "Preencha os três campos com valores a partir de zero."; return; }
      const sobra = Math.round((renda - casas) * 100) / 100;
      if (sobra < 0) { r.innerHTML = `<strong>Faltam ${cad(-sobra)} por mês</strong>A renda informada não cobre o custo das duas casas.`; return; }
      if (meta === 0) { r.innerHTML = `<strong>Sobram ${cad(sobra)} por mês</strong>Informe a meta total para calcular o prazo.`; return; }
      if (sobra === 0) { r.innerHTML = `<strong>Sobram ${cad(0)} por mês</strong>Com esses valores, a meta fica sem prazo.`; return; }
      const meses = Math.ceil(meta / sobra);
      r.innerHTML = `<strong>Sobram ${cad(sobra)} por mês. Meta atingida em ${num(meses)} ${meses === 1 ? "mês" : "meses"}.</strong>${num(meses)} × ${cad(sobra)} = ${cad(meses * sobra)}, contados a partir do primeiro aporte.`;
      if (meses <= 60) pinos.innerHTML = Array.from({ length: meses }, (_, i) => `<i style="--i:${i}"></i>`).join("");
    }
    const restaurar = () => { for (const [id, v] of Object.entries(campos)) $(id).value = num(v); simular(); };
    for (const id of Object.keys(campos)) {
      $(id).addEventListener("input", simular);
      $(id).addEventListener("change", e => { const v = lerNumero(e.target.value); if (v !== null) e.target.value = num(v); });
    }
    $("sim-restaurar").addEventListener("click", restaurar);
    restaurar();
  }

  desenharCabecalho();
  desenharSituacao();
  desenharQuadro();
  desenharNumeros();
  desenharCenarios();
  desenharCandidaturas();
  desenharBlocos();
  ligarSimulador();

  /* ---------- Abas ---------- */
  let atual = "resumo";
  const jaAbertas = new Set();
  function moverMarcador() {
    const b = $("aba-" + atual), m = document.querySelector(".marcador");
    m.style.width = b.offsetWidth + "px"; m.style.transform = `translateX(${b.offsetLeft}px)`;
  }
  function abrir(id, { etapa, historico = true } = {}) {
    const sentido = ABAS.indexOf(id) - ABAS.indexOf(atual), mudou = id !== atual;
    atual = id;
    document.body.dataset.aba = id;
    for (const a of ABAS) {
      const sel = a === id, p = $(a), b = $("aba-" + a);
      p.hidden = !sel; p.classList.remove("entra-dir", "entra-esq", "anima");
      b.setAttribute("aria-selected", sel); b.tabIndex = sel ? 0 : -1;
    }
    if (mudou) {
      $(id).classList.add(sentido > 0 ? "entra-dir" : "entra-esq");
      scrollTo(0, 0);
      // O botão voltar do celular retorna à aba anterior, em vez de sair da página.
      if (historico) try { history.pushState({ aba: id }, ""); } catch {}
    }
    if (!jaAbertas.has(id)) { jaAbertas.add(id); $(id).classList.add("anima"); if (id === "numeros") contar(); }
    moverMarcador();
    if (id === "resumo") voar(mudou); else pararGlobo();
    if (etapa) {
      const c = $("etapa-" + etapa);
      c.scrollIntoView({ block: "center" }); c.classList.remove("chegou"); void c.offsetWidth; c.classList.add("chegou");
      c.tabIndex = -1; c.focus({ preventScroll: true });
    }
  }
  function contar() {
    if (CALMO) return;
    const alvos = [...document.querySelectorAll("[data-valor]")], t0 = performance.now();
    (function quadro(t) {
      const f = Math.min(1, Math.max(0, (t - t0) / 800)), k = 1 - (1 - f) ** 3;
      for (const e of alvos) e.textContent = cad(f < 1 ? Math.round(e.dataset.valor * k) : e.dataset.valor);
      if (f < 1) requestAnimationFrame(quadro);
    })(t0);
  }
  document.querySelector(".abas-lista").addEventListener("click", e => { const b = e.target.closest(".aba"); if (b) abrir(b.getAttribute("aria-controls")); });
  document.querySelector(".abas-lista").addEventListener("keydown", e => {
    const i = ABAS.indexOf(atual), n = ABAS.length;
    const j = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault(); abrir(ABAS[j]); $("aba-" + ABAS[j]).focus();
  });
  document.addEventListener("click", e => { const b = e.target.closest("[data-etapa]"); if (b) abrir("etapas", { etapa: b.dataset.etapa }); });
  addEventListener("popstate", e => { const a = e.state && e.state.aba; abrir(ABAS.includes(a) ? a : "resumo", { historico: false }); });

  /* ---------- Globo do topo: o avião fica na mesma porcentagem do plano ---------- */
  const globo = criarGlobo($("globo"));
  const VDC = globo.vet(-14.86, -40.86), YYC = globo.vet(51.05, -114.07), rota = globo.rota(VDC, YYC);
  const CENTRO = { lon: -78, lat: 16 };
  const avanco = etapas.filter(e => e.status === "concluido").length / etapas.length;
  let feito = avanco, giro = 0, inclina = 0, anim = 0;
  $("globo").setAttribute("aria-label", `Globo com a rota de Vitória da Conquista a Calgary. Avião em ${Math.round(avanco * 100)}% do caminho.`);
  const pintar = () => globo.desenhar({ lon: CENTRO.lon - giro, lat: CENTRO.lat + inclina, rota, de: 0, ate: rota.angulo * feito, futuro: rota.angulo, altura: t => 1 + .16 * Math.sin(Math.PI * Math.min(1, t / rota.angulo)), marcas: [VDC, YYC] });
  const pararGlobo = () => cancelAnimationFrame(anim);
  function animar(ms, passo) {
    pararGlobo(); const t0 = performance.now();
    (function quadro(t) { const f = Math.min(1, Math.max(0, (t - t0) / ms)); passo(1 - (1 - f) ** 3); pintar(); if (f < 1) anim = requestAnimationFrame(quadro); })(t0);
  }
  function voar(animado) {
    if (CALMO || !animado) { feito = avanco; giro = inclina = 0; pintar(); return; }
    animar(1300, k => { feito = avanco * k; giro = -50 * (1 - k); inclina = 0; });
  }
  let dedo = null;
  $("globo").addEventListener("pointerdown", e => { dedo = [e.clientX, e.clientY, giro, inclina]; pararGlobo(); feito = avanco; $("globo").setPointerCapture(e.pointerId); });
  $("globo").addEventListener("pointermove", e => { if (!dedo) return; giro = dedo[2] + (e.clientX - dedo[0]) * .5; inclina = Math.max(-60, Math.min(60, dedo[3] + (e.clientY - dedo[1]) * .4)); pintar(); });
  const soltar = () => { if (!dedo) return; dedo = null; const g = giro % 360, g0 = g > 180 ? g - 360 : g < -180 ? g + 360 : g, i0 = inclina; if (CALMO) { giro = inclina = 0; pintar(); } else animar(900, k => { giro = g0 * (1 - k); inclina = i0 * (1 - k); }); };
  $("globo").addEventListener("pointerup", soltar); $("globo").addEventListener("pointercancel", soltar);
  addEventListener("resize", () => { moverMarcador(); if (atual === "resumo") pintar(); });

  /* ---------- Abertura: uma volta ao mundo e pouso em Calgary ---------- */
  function abertura() {
    const a = $("abertura");
    if (CALMO) { a.remove(); return; }
    const g = criarGlobo(a.querySelector("canvas")), fim = 2 * Math.PI + rota.angulo, ms = 3200;
    let t0 = 0, acabou = false;
    const encerrar = () => { if (acabou) return; acabou = true; a.classList.add("fim"); setTimeout(() => a.remove(), 650); voar(true); };
    a.addEventListener("click", encerrar);
    requestAnimationFrame(function quadro(t) {
      if (acabou) return;
      t0 = t0 || t; const f = Math.min(1, (t - t0) / ms), k = f < .5 ? 2 * f * f : 1 - (2 - 2 * f) ** 2 / 2, ate = fim * k;
      g.desenhar({ lon: CENTRO.lon - 150 * (1 - k), lat: CENTRO.lat, rota, de: Math.max(0, ate - 2.6), ate, some: true, marcas: [VDC, YYC], altura: x => 1 + .17 * Math.min(1, x / .7, Math.max(0, fim - x) / .7) });
      if (f < 1) requestAnimationFrame(quadro); else setTimeout(encerrar, 350);
    });
  }

  try { history.replaceState({ aba: "resumo" }, ""); } catch {}
  abrir("resumo");
  if (document.fonts) document.fonts.ready.then(moverMarcador);
  abertura();
})();
