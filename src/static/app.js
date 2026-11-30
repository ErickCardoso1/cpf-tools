// Gerador de CPF · interface. Os cálculos ficam no servidor (tools.py).
const UFS = {
  AC: "Acre", AL: "Alagoas", AM: "Amazonas", AP: "Amapá", BA: "Bahia", CE: "Ceará",
  DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MG: "Minas Gerais",
  MS: "Mato Grosso do Sul", MT: "Mato Grosso", PA: "Pará", PB: "Paraíba", PE: "Pernambuco",
  PI: "Piauí", PR: "Paraná", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RO: "Rondônia",
  RR: "Roraima", RS: "Rio Grande do Sul", SC: "Santa Catarina", SE: "Sergipe", SP: "São Paulo",
  TO: "Tocantins",
};

const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const ICON_COPY = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const ICON_CHECK = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_X = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

let estado = { cpfs: [], calculo: [] };

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
const formatar = (numero) => numero.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
const exibir = (cpf) => ($("#pontuacao").checked ? cpf.formatado : cpf.numero);

async function api(caminho) {
  const resp = await fetch(caminho, { headers: { Accept: "application/json" } });
  const dados = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(dados.erro || "Não foi possível falar com o servidor.");
  return dados;
}

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-visible"), 1800);
}

async function copiar(texto, botao) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const area = el("textarea", { value: texto });
    area.style.cssText = "position:fixed;opacity:0";
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  toast("Copiado para a área de transferência");
  if (!botao) return;
  const original = botao.innerHTML;
  botao.classList.add("is-done");
  botao.innerHTML = botao.classList.contains("icon-btn") ? ICON_CHECK : `${ICON_CHECK} Copiado`;
  setTimeout(() => { botao.classList.remove("is-done"); botao.innerHTML = original; }, 1500);
}

function baixar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = el("a", { href: url, download: nome });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const carimbo = () => new Date().toISOString().slice(0, 19).replace(/[-:T]/g, "");

// ---------------------------------------------------------------------------
// Abas
// ---------------------------------------------------------------------------
const abas = [...document.querySelectorAll(".tab")];
function ativarAba(aba) {
  abas.forEach((a) => {
    const ativa = a === aba;
    a.setAttribute("aria-selected", ativa);
    a.tabIndex = ativa ? 0 : -1;
    document.getElementById(a.getAttribute("aria-controls")).hidden = !ativa;
  });
}
abas.forEach((aba, i) => {
  aba.addEventListener("click", () => ativarAba(aba));
  aba.addEventListener("keydown", (e) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!passo) return;
    const proxima = abas[(i + passo + abas.length) % abas.length];
    ativarAba(proxima);
    proxima.focus();
  });
});

// ---------------------------------------------------------------------------
// Gerar
// ---------------------------------------------------------------------------
const selectUf = $("#uf");
Object.entries(UFS).forEach(([sigla, nome]) => selectUf.append(el("option", { value: sigla }, `${sigla} — ${nome}`)));

const qtd = $("#qtd");
const limitarQtd = () => { qtd.value = Math.min(100, Math.max(1, parseInt(qtd.value, 10) || 1)); };
document.querySelectorAll("[data-step]").forEach((b) =>
  b.addEventListener("click", () => { qtd.value = (parseInt(qtd.value, 10) || 1) + Number(b.dataset.step); limitarQtd(); }));
qtd.addEventListener("change", limitarQtd);

function renderGerados() {
  const [principal] = estado.cpfs;
  if (!principal) return;

  const saida = $("#cpf-principal");
  saida.textContent = exibir(principal);
  saida.classList.remove("is-new");
  void saida.offsetWidth;
  saida.classList.add("is-new");

  const { numero, ufs } = principal.regiao;
  $("#chips").replaceChildren(
    el("span", { className: "chip chip--accent" }, `UF · ${ufs.join("/")}`),
    el("span", { className: "chip" }, `${numero}ª Região Fiscal`),
    el("span", { className: "chip" }, `DV · ${principal.numero.slice(9)}`),
  );

  const lote = $("#lote");
  lote.hidden = estado.cpfs.length < 2;
  $("#lote-titulo").textContent = `Lote · ${estado.cpfs.length} CPFs`;
  $("#lote-lista").replaceChildren(...estado.cpfs.map((cpf) => {
    const texto = exibir(cpf);
    const botao = el("button", { type: "button", className: "icon-btn", innerHTML: ICON_COPY });
    botao.setAttribute("aria-label", `Copiar CPF ${texto}`);
    botao.addEventListener("click", () => copiar(texto, botao));
    return el("li", { className: "batch__item" }, el("span", { className: "batch__cpf" }, texto), botao);
  }));

  renderCalculo();
}

async function gerar() {
  const botao = $("#btn-gerar");
  botao.setAttribute("aria-busy", "true");
  try {
    limitarQtd();
    const params = new URLSearchParams({ qtd: qtd.value, uf: selectUf.value });
    estado = await api(`/api/gerar?${params}`);
    renderGerados();
  } catch (erro) {
    toast(erro.message);
  } finally {
    botao.removeAttribute("aria-busy");
  }
}

$("#form-gerar").addEventListener("submit", (e) => { e.preventDefault(); gerar(); });
$("#pontuacao").addEventListener("change", renderGerados);
document.querySelector("[data-copy-main]").addEventListener("click", (e) => {
  if (estado.cpfs[0]) copiar(exibir(estado.cpfs[0]), e.currentTarget);
});
$("#copiar-todos").addEventListener("click", (e) => copiar(estado.cpfs.map(exibir).join("\n"), e.currentTarget));
$("#baixar-txt").addEventListener("click", () =>
  baixar(`cpfs-${carimbo()}.txt`, estado.cpfs.map(exibir).join("\n") + "\n", "text/plain"));
$("#baixar-csv").addEventListener("click", () => {
  const linhas = estado.cpfs.map((c) => `${exibir(c)},${c.regiao.ufs.join("/")},${c.regiao.numero}`);
  baixar(`cpfs-${carimbo()}.csv`, ["cpf,uf_emissao,regiao_fiscal", ...linhas].join("\n") + "\n", "text/csv");
});

// ---------------------------------------------------------------------------
// Como funciona
// ---------------------------------------------------------------------------
function renderCalculo() {
  const [principal] = estado.cpfs;
  if (!principal) return;
  const span = (cls, txt) => el("span", { className: cls }, String(txt));
  const linhas = [
    [span("c", "# CPF gerado: "), span("s", principal.formatado)],
    [],
  ];
  estado.calculo.forEach((passo, i) => {
    const termos = passo.termos.map(([v, p]) => `${v}×${p}`);
    linhas.push(
      [span("c", `# ${i + 1}º dígito verificador · pesos ${passo.termos[0][1]} → 2`)],
      [span("k", "soma"), " = ", termos.slice(0, 5).join(" + ")],
      ["     + ", termos.slice(5).join(" + "), " = ", span("n", passo.soma)],
      [span("n", passo.soma), " % 11 = ", String(passo.resto), "  →  ",
        passo.resto < 2 ? "resto < 2 → 0" : `11 − ${passo.resto}`, " = ", span("s", passo.digito)],
      [],
    );
  });
  linhas.pop();
  const pre = $("#calculo");
  pre.replaceChildren();
  linhas.forEach((partes, i) => pre.append(...partes, i < linhas.length - 1 ? "\n" : ""));
}

// ---------------------------------------------------------------------------
// Validar
// ---------------------------------------------------------------------------
const entrada = $("#cpf-entrada");
entrada.addEventListener("input", () => {
  const digitos = entrada.value.replace(/\D/g, "");
  if (digitos.length === 11 && !/[^\d.\-\s/]/.test(entrada.value)) entrada.value = formatar(digitos);
});

function renderVeredito(r) {
  const caixa = $("#veredito");
  const badge = el("div", { className: "verdict__badge", innerHTML: r.valido ? ICON_CHECK : ICON_X });
  const top = el("div", { className: "verdict__top" },
    badge,
    el("div", {}, el("p", { className: "verdict__title" }, r.titulo), el("p", { className: "verdict__text" }, r.motivo)),
  );
  if (r.formatado) top.append(el("span", { className: "verdict__cpf" }, r.formatado));
  caixa.className = `verdict verdict--${r.valido ? "ok" : "err"}`;
  caixa.replaceChildren(top);

  if (r.dv_esperado) {
    const item = (rotulo, valor, erro = false) =>
      el("div", {}, el("dt", {}, rotulo), el("dd", { className: erro ? "is-err" : "" }, valor));
    caixa.append(el("dl", { className: "verdict__grid" },
      item("DV informado", r.dv_informado, !r.valido),
      item("DV esperado", r.dv_esperado),
      item("Origem", r.regiao.ufs.join("/")),
    ));
  }
  caixa.hidden = false;
  $("#validacao-dica").hidden = true;
}

$("#form-validar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const valor = entrada.value.trim();
  if (!valor) { entrada.focus(); toast("Digite um CPF para validar"); return; }
  const botao = $("#btn-validar");
  botao.setAttribute("aria-busy", "true");
  try {
    renderVeredito(await api(`/api/validar?${new URLSearchParams({ cpf: valor })}`));
  } catch (erro) {
    toast(erro.message);
  } finally {
    botao.removeAttribute("aria-busy");
  }
});

gerar();
