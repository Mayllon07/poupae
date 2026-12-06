/* ============================================================
   POUPAÊ — núcleo de cálculo

   Só lógica pura: nada aqui toca no DOM, no localStorage ou em
   qualquer API do navegador. Fica separado para que a suíte de
   testes possa carregar apenas este arquivo, sem precisar montar
   a interface inteira — e para que a regra de negócio dê para ler
   sem atravessar o código de render.

   Carregado antes do app.js; ambos compartilham o escopo global.
   ============================================================ */

/* ── formatação ──────────────────────────────────────────── */
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const dateLong = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
const dateShort = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });
const dateTime = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

/* ── catálogos ───────────────────────────────────────────── */
const AWARDS = [
  { key: "start", icon: "01", label: "Primeiro passo", target: 1, type: "deposits", text: "Conclua seu primeiro depósito." },
  { key: "ten", icon: "10", label: "Ritmo criado", target: 10, type: "deposits", text: "Complete 10 depósitos." },
  { key: "p25", icon: "25", label: "Um quarto", target: 25, type: "percent", text: "Chegue a 25% da meta." },
  { key: "p50", icon: "50", label: "Metade feita", target: 50, type: "percent", text: "Alcance 50% da sua meta." },
  { key: "p75", icon: "75", label: "Reta final", target: 75, type: "percent", text: "Passe de 75% concluído." },
  { key: "p100", icon: "100", label: "Meta conquistada", target: 100, type: "percent", text: "Complete toda a jornada." },
  { key: "s5", icon: "5×", label: "Cinco em dia", target: 5, type: "streak", text: "Pague 5 depósitos seguidos no prazo." },
  { key: "s12", icon: "12×", label: "Disciplina firme", target: 12, type: "streak", text: "Chegue a 12 seguidos sem atrasar." },
];

const REASONS = {
  reserva: "segurança financeira",
  viagem: "sua próxima viagem",
  compra: "uma compra importante",
  divida: "quitar uma dívida",
  investimento: "investir melhor",
  sonho: "tirar um sonho do papel",
};

/* ── utilidades ──────────────────────────────────────────── */
const money = (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100;

/* Três formatos chegam aqui e o ponto significa coisas diferentes:
   - "1.234,56" (máscara pt-BR): vírgula presente, ponto é milhar
   - "18.000" (máscara sem centavos): grupos exatos de 3, ponto é milhar
   - "1500.50" (legado do input number): ponto é decimal
   Tratar todo ponto como milhar fazia 1500.50 virar 150050 — cem vezes
   o valor pedido. A regra dos grupos de 3 separa os dois casos: "999.90"
   não casa (grupo de 2) e segue decimal. */
const parseMoney = (v) => {
  if (v === null || v === undefined || v === "") return 0;
  const s = String(v).trim();
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", ".")) || 0;
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, "")) || 0;
  return Number(s) || 0;
};

/* Texto cru -> texto do campo: só dígitos e uma vírgula, no máximo duas
   casas, milhar com ponto. Pura: não sabe de DOM nem de evento, e por
   isso nunca reinterpreta um ponto de milhar como decimal. */
const maskMoneyText = (raw) => {
  let s = String(raw ?? "").replace(/[^\d,]/g, "");
  const firstComma = s.indexOf(",");
  if (firstComma !== -1) {
    s = s.slice(0, firstComma + 1) + s.slice(firstComma + 1).replace(/,/g, "").slice(0, 2);
  }
  let [int, dec] = s.split(",");
  int = int.replace(/^0+(?=\d)/, "").slice(0, 12);
  if (dec !== undefined && int === "") int = "0";
  const intFmt = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return dec === undefined ? intFmt : `${intFmt},${dec}`;
};

/* Valor -> texto do campo com máscara: "18.000" ou "1.628,50".
   Sem casas quando é inteiro, para não poluir a digitação. */
const fmtMoneyBR = (n) => {
  if (!Number.isFinite(n) || n === 0) return "";
  const hasCents = Math.round(money(n) * 100) % 100 !== 0;
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(n);
};

const toISO = (d) => d.toISOString().slice(0, 10);
const todayISO = () => toISO(new Date());
const createId = () => (crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fmtDate = (v) => (v ? dateLong.format(new Date(`${String(v).slice(0, 10)}T12:00:00`)) : "—");

const freqLabel = (f) => ({ daily: "diária", weekly: "semanal", monthly: "mensal" }[f] || "semanal");
const freqPlural = (f) => ({ daily: "diários", weekly: "semanais", monthly: "mensais" }[f] || "semanais");
const ESTRATEGIAS = ["fixed", "progressive", "flexible", "envelopes"];
const stratLabel = (s) => ({ fixed: "valor fixo", progressive: "progressiva", flexible: "flexível", envelopes: "envelopes sorteados" }[s] || "valor fixo");
const stratText = (s) =>
  s === "progressive" ? "Os depósitos começam menores e crescem aos poucos."
  : s === "flexible" ? "Os valores variam de leve para dar respiro ao orçamento."
  : s === "envelopes" ? "Cada depósito é um envelope sorteado: uns leves, outros pesados."
  : "Todos os depósitos seguem o mesmo valor.";

/* ── calendário do plano ─────────────────────────────────── */
function addPeriod(start, freq, i) {
  const d = new Date(start);
  if (freq === "daily") d.setDate(d.getDate() + i);
  if (freq === "weekly") d.setDate(d.getDate() + i * 7);
  if (freq === "monthly") d.setMonth(d.getMonth() + i);
  return d;
}

/* Inclusivo nas duas pontas: o primeiro depósito cai no próprio dia de
   início. É por isso que um plano semanal de um ano dá 53 depósitos. */
function countPeriods(startISO, deadlineISO, freq) {
  const start = new Date(`${startISO}T12:00:00`);
  const end = new Date(`${deadlineISO}T12:00:00`);
  if (!deadlineISO || end < start) return 1;
  let n = 0;
  while (addPeriod(start, freq, n) <= end && n < 730) n += 1;
  return Math.max(1, n);
}

/* Distribui o total entre os períodos. O resto do arredondamento vai
   para o último, senão a soma não fecha com o valor pedido. */
function buildAmounts(total, periods, strategy, sorteio = Math.random) {
  if (periods <= 1) return [money(total)];
  let w = Array.from({ length: periods }, () => 1);
  if (strategy === "progressive") w = w.map((_, i) => i + 1);
  /* envelopes: os mesmos pesos da progressiva (1, 2, 3…), embaralhados.
     Com 100 depósitos e R$ 5.050 dá exatamente R$ 1 a R$ 100. */
  if (strategy === "envelopes") {
    w = w.map((_, i) => i + 1);
    for (let i = w.length - 1; i > 0; i -= 1) {
      const j = Math.floor(sorteio() * (i + 1));
      [w[i], w[j]] = [w[j], w[i]];
    }
  }
  if (strategy === "flexible") w = w.map((_, i) => 0.72 + (i / (periods - 1)) * 0.56);
  const sum = w.reduce((a, b) => a + b, 0);
  const out = w.map((x) => money((total * x) / sum));
  const diff = money(total - out.reduce((a, b) => a + b, 0));
  out[out.length - 1] = money(out.at(-1) + diff);
  return out;
}

function createPlan(data) {
  const startISO = todayISO();
  const need = Math.max(0, data.targetAmount - data.currentAmount);
  const periods = countPeriods(startISO, data.deadline, data.frequency);
  const amounts = buildAmounts(need, periods, data.strategy);
  const start = new Date(`${startISO}T12:00:00`);
  return {
    id: createId(),
    createdAt: new Date().toISOString(),
    ...data,
    history: [{
      at: new Date().toISOString(),
      type: "created",
      text: `Meta criada: ${currency.format(data.targetAmount)} até ${fmtDate(data.deadline)}, em ${periods} depósitos ${freqPlural(data.frequency)}.`,
    }],
    deposits: amounts.map((amount, i) => ({
      id: `${i + 1}-${createId()}`,
      number: i + 1,
      date: toISO(addPeriod(start, data.frequency, i)),
      amount,
      paid: false,
      paidAt: "",
      paidAmount: 0,
    })),
  };
}

/* ── progresso ───────────────────────────────────────────── */
function statsOf(goal) {
  if (!goal) return { saved: 0, remaining: 0, percent: 0, paid: [], next: null, days: 0 };
  const paid = goal.deposits.filter((d) => d.paid);
  const paidTotal = paid.reduce((s, d) => s + (d.paidAmount || d.amount), 0);
  const saved = money(goal.currentAmount + paidTotal);
  const remaining = Math.max(0, money(goal.targetAmount - saved));
  const percent = Math.min(100, (saved / goal.targetAmount) * 100 || 0);
  const next = goal.deposits.find((d) => !d.paid) || null;
  const days = Math.max(0, Math.ceil((new Date(`${goal.deadline}T12:00:00`) - new Date()) / 86400000));
  return { saved, remaining, percent, paid, next, days };
}

/* Reparte os depósitos em quatro situações, no espírito da
   "discriminação" de um app de contas: o que já entrou, o que vence
   agora, o que passou do prazo e o que ainda está longe.
   `hoje` entra por parâmetro para os testes não dependerem do relógio. */
function depositBuckets(goal, hoje = new Date()) {
  const vazio = { count: 0, total: 0, percent: 0 };
  if (!goal || !goal.deposits.length) {
    return { concluidos: { ...vazio }, vencidos: { ...vazio }, proximos: { ...vazio }, futuros: { ...vazio }, total: 0 };
  }

  const limite = new Date(hoje.getTime() + 7 * 86400000);
  const b = {
    concluidos: { count: 0, total: 0, percent: 0 },
    vencidos: { count: 0, total: 0, percent: 0 },
    proximos: { count: 0, total: 0, percent: 0 },
    futuros: { count: 0, total: 0, percent: 0 },
  };

  for (const d of goal.deposits) {
    const venc = endOfDay(d.date);
    const alvo = d.paid ? b.concluidos : venc < hoje ? b.vencidos : venc <= limite ? b.proximos : b.futuros;
    alvo.count += 1;
    alvo.total = money(alvo.total + (d.paid ? d.paidAmount || d.amount : d.amount));
  }

  const total = money(Object.values(b).reduce((s, x) => s + x.total, 0));

  /* Arredondar cada fatia por conta própria faz a soma dar 99 ou 101 —
     visível num painel que mostra as quatro lado a lado. Método do maior
     resíduo: distribui o que sobrou para quem tem a maior fração. */
  const chaves = Object.keys(b);
  if (!total) {
    chaves.forEach((k) => { b[k].percent = 0; });
  } else {
    const exatos = chaves.map((k) => (b[k].total / total) * 100);
    const base = exatos.map(Math.floor);
    let resto = 100 - base.reduce((s, n) => s + n, 0);
    const ordem = chaves
      .map((k, i) => ({ i, frac: exatos[i] - base[i] }))
      .sort((x, y) => y.frac - x.frac);
    for (let n = 0; n < ordem.length && resto > 0; n += 1, resto -= 1) base[ordem[n].i] += 1;
    chaves.forEach((k, i) => { b[k].percent = base[i]; });
  }

  return { ...b, total };
}

function monthlyRequired(goal) {
  if (!goal || !goal.deposits.length) return 0;
  const avg = goal.deposits.reduce((s, d) => s + d.amount, 0) / goal.deposits.length;
  if (goal.frequency === "daily") return money(avg * 30);
  if (goal.frequency === "weekly") return money(avg * 4.33);
  return money(avg);
}

function healthOf(goal) {
  if (!goal) return { label: "Sem meta", tone: "neutral", title: "Crie sua primeira meta", text: "O Poupaê monta o plano assim que você informar o destino." };
  const need = monthlyRequired(goal);
  const cap = goal.monthlyCapacity;
  if (!cap) return { label: "Plano criado", tone: "neutral", title: "Você já tem uma rota clara", text: `A média é de ${currency.format(need)} por mês. Ajuste a frequência se quiser mais folga.` };
  if (need <= cap) return { label: "Confortável", tone: "good", title: "Seu plano cabe no perfil informado", text: `Você informou ${currency.format(cap)} por mês e o plano pede cerca de ${currency.format(need)}.` };
  return { label: "Apertado", tone: "warn", title: "Seu prazo exige atenção", text: `O plano pede cerca de ${currency.format(need)} por mês, acima dos ${currency.format(cap)} informados. Ampliar o prazo ajuda.` };
}

/* ── simulador "E se...?" ────────────────────────────────── */
/* Os dois cenários só leem a meta: nada aqui altera o plano.
   Mesma conversão de período para mês usada em monthlyRequired. */
const DEPOSITOS_POR_MES = { daily: 30, weekly: 4.33, monthly: 1 };

function pendentesDe(goal) {
  if (!goal) return null;
  const pendentes = goal.deposits.filter((d) => !d.paid);
  const falta = statsOf(goal).remaining;
  if (!pendentes.length || falta <= 0) return null;
  return { pendentes, falta };
}

/* "Se eu depositar R$ X a mais por mês, termino quando?"
   Soma os depósitos pendentes, já com o extra, até cobrir o que falta.
   O depósito em que a soma passa do que falta é o último — e ele só
   precisa completar a diferença, não o valor cheio. */
function simularExtra(goal, extraMensal) {
  const base = pendentesDe(goal);
  if (!base) return null;
  const { pendentes, falta } = base;
  const porDeposito = money(Math.max(0, Number(extraMensal) || 0) / (DEPOSITOS_POR_MES[goal.frequency] || 4.33));

  const terminar = (extra) => {
    let soma = 0;
    for (let i = 0; i < pendentes.length; i += 1) {
      const valor = money(pendentes[i].amount + extra);
      if (money(soma + valor) >= falta) {
        return { data: pendentes[i].date, depositos: i + 1, ultimo: money(falta - soma), sobra: 0 };
      }
      soma = money(soma + valor);
    }
    /* os pendentes não cobrem o que falta (houve depósitos pagos a
       menos e o plano não foi recalculado): termina no último e sobra */
    const ultimo = pendentes.at(-1);
    return { data: ultimo.date, depositos: pendentes.length, ultimo: money(ultimo.amount + extra), sobra: money(falta - soma) };
  };

  const atual = terminar(0);
  const novo = terminar(porDeposito);
  const dias = Math.round((new Date(`${atual.data}T12:00:00`) - new Date(`${novo.data}T12:00:00`)) / 86400000);
  return {
    falta,
    porDeposito,
    atual,
    novo,
    diasAntes: Math.max(0, dias),
    depositosAMenos: atual.depositos - novo.depositos,
  };
}

/* "Se eu ficar N meses sem depositar, quanto sobe cada depósito?"
   Pula os pendentes que vencem até N meses a partir de hoje (inclusive
   os já atrasados) e redistribui o que falta entre os que sobram,
   mantendo a estratégia e o prazo da meta. */
function simularPausa(goal, meses, hoje = new Date()) {
  const base = pendentesDe(goal);
  if (!base) return null;
  const { pendentes, falta } = base;
  const fim = addPeriod(hoje, "monthly", Math.max(0, Number(meses) || 0));
  const pulados = pendentes.filter((d) => new Date(`${d.date}T12:00:00`) < fim).length;
  const restantes = pendentes.length - pulados;
  const mediaAtual = money(falta / pendentes.length);
  const porMes = DEPOSITOS_POR_MES[goal.frequency] || 4.33;

  if (!restantes) return { falta, pulados, restantes, mediaAtual, mensalAtual: money(mediaAtual * porMes) };

  const valores = buildAmounts(falta, restantes, goal.strategy);
  const mediaNova = money(falta / restantes);
  return {
    falta,
    pulados,
    restantes,
    mediaAtual,
    mediaNova,
    primeiro: valores[0],
    retomaEm: pendentes[pulados].date,
    aumento: Math.round((mediaNova / mediaAtual - 1) * 100),
    mensalAtual: money(mediaAtual * porMes),
    mensalNovo: money(mediaNova * porMes),
  };
}

/* 12 dias, 3 semanas, 5 meses, 1 ano e 2 meses */
function fmtDuracao(dias) {
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  if (dias < 14) return plural(dias, "dia", "dias");
  if (dias < 60) return plural(Math.round(dias / 7), "semana", "semanas");
  const meses = Math.round(dias / 30.44);
  if (meses < 12) return plural(meses, "mês", "meses");
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  return resto ? `${plural(anos, "ano", "anos")} e ${plural(resto, "mês", "meses")}` : plural(anos, "ano", "anos");
}

/* ── consistência e leitura de comportamento ─────────────── */
/* "no prazo" é até o fim do dia previsto, não o instante da data */
const endOfDay = (iso) => new Date(`${String(iso).slice(0, 10)}T23:59:59`);
const paidOnTime = (d) => Boolean(d.paid && d.paidAt && new Date(d.paidAt) <= endOfDay(d.date));

function streakOf(goal) {
  if (!goal) return { current: 0, best: 0, onTime: 0, late: 0 };
  let run = 0, best = 0, onTime = 0, late = 0;
  for (const d of goal.deposits) {
    if (!d.paid) break; // a sequência para no primeiro pendente
    if (paidOnTime(d)) {
      run += 1;
      onTime += 1;
      if (run > best) best = run;
    } else {
      run = 0;
      late += 1;
    }
  }
  return { current: run, best, onTime, late };
}

function analyticsOf(goal) {
  const paid = goal ? goal.deposits.filter((d) => d.paid && d.paidAt) : [];
  if (!paid.length) return null;
  const dias = paid.map((d) => (endOfDay(d.date) - new Date(d.paidAt)) / 86400000);
  const media = dias.reduce((a, b) => a + b, 0) / dias.length;
  const planejado = paid.reduce((s, d) => s + d.amount, 0) / paid.length;
  const realizado = paid.reduce((s, d) => s + (d.paidAmount || d.amount), 0) / paid.length;
  return {
    total: paid.length,
    antecedencia: media, // positivo = adiantado
    planejado: money(planejado),
    realizado: money(realizado),
    ...streakOf(goal),
  };
}

/* ── histórico ───────────────────────────────────────────── */
function logHistory(goal, type, text) {
  if (!goal) return;
  if (!Array.isArray(goal.history)) goal.history = [];
  goal.history.unshift({ at: new Date().toISOString(), type, text });
  goal.history = goal.history.slice(0, 40);
}

/* ── defesa na importação ────────────────────────────────── */
/* Arquivo de backup é entrada não confiável: pode estar corrompido,
   editado à mão ou vir de uma versão antiga. Tudo é normalizado e o
   que não dá para salvar é descartado, em vez de quebrar o app. */
function sanitizeDeposit(d, i) {
  return {
    id: String(d?.id || `${i + 1}-${createId()}`),
    number: Number(d?.number) || i + 1,
    date: String(d?.date || todayISO()).slice(0, 10),
    amount: money(d?.amount) || 0,
    paid: Boolean(d?.paid),
    paidAt: d?.paid ? String(d?.paidAt || "") : "",
    paidAmount: d?.paid ? money(d?.paidAmount) || 0 : 0,
  };
}

function sanitizeGoal(g) {
  if (!g || typeof g !== "object" || !Array.isArray(g.deposits)) return null;
  const target = money(g.targetAmount);
  if (!target || target <= 0) return null;
  const deposits = g.deposits.map(sanitizeDeposit);
  /* O valor inicial pode ser negativo: o "Ajustar saldo" faz isso quando
     a pessoa tinha menos do que o plano supunha. O que não pode é o
     guardado (inicial + concluídos) ficar abaixo de zero. Zerar todo
     negativo, como antes, mudava o saldo de quem restaurava um backup. */
  const pago = deposits.filter((d) => d.paid).reduce((s, d) => s + (d.paidAmount || d.amount), 0);
  const inicial = money(g.currentAmount) || 0;
  return {
    id: String(g.id || createId()),
    createdAt: String(g.createdAt || new Date().toISOString()),
    name: String(g.name || "Meta importada"),
    targetAmount: target,
    currentAmount: Math.max(money(-pago), inicial),
    deadline: String(g.deadline || todayISO()).slice(0, 10),
    frequency: ["daily", "weekly", "monthly"].includes(g.frequency) ? g.frequency : "weekly",
    strategy: ESTRATEGIAS.includes(g.strategy) ? g.strategy : "fixed",
    monthlyCapacity: Math.max(0, money(g.monthlyCapacity) || 0),
    reason: REASONS[g.reason] ? g.reason : "reserva",
    capa: sanitizeCapa(g.capa),
    guardadoEm: limparLocal(g.guardadoEm),
    desafio: DESAFIOS[g.desafio] ? g.desafio : "",
    inflacao: sanitizeInflacao(g.inflacao),
    history: Array.isArray(g.history) ? g.history : [],
    deposits,
  };
}

/* ── personalização da meta ──────────────────────────────── */
/* Capa: emoji, cor e (opcional) foto reduzida. Tudo viaja dentro da
   meta, então a foto precisa ser pequena — o documento inteiro da
   meta na nuvem tem limite de 1 MB. */
const CAPA_CORES = ["#34d399", "#60a5fa", "#a78bfa", "#f472b6", "#fb923c", "#facc15", "#2dd4bf", "#f87171"];
const CAPA_EMOJIS = ["🎯", "🛟", "✈️", "🏖️", "🏠", "🚗", "🏍️", "📱", "💻", "🎮", "🎓", "💍", "👶", "🐶", "🩺", "💳", "📈", "🎁", "🎸", "✨"];
const EMOJI_DO_MOTIVO = { reserva: "🛟", viagem: "✈️", compra: "🎁", divida: "💳", investimento: "📈", sonho: "✨" };
const FOTO_CAPA_MAX = 160000; // caracteres do data URI, ~120 KB

function sanitizeCapa(c) {
  const emoji = typeof c?.emoji === "string" ? Array.from(c.emoji.trim()).slice(0, 4).join("") : "";
  const cor = typeof c?.cor === "string" && /^#[0-9a-f]{6}$/i.test(c.cor) ? c.cor.toLowerCase() : "";
  const foto = typeof c?.foto === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(c.foto) && c.foto.length <= FOTO_CAPA_MAX ? c.foto : "";
  return { emoji, cor, foto };
}

const capaPadrao = (reason) => ({ emoji: EMOJI_DO_MOTIVO[reason] || "🎯", cor: "", foto: "" });

/* "Onde o dinheiro está": texto livre e curto, sem quebras de linha */
const LOCAIS_SUGERIDOS = [
  "Caixinha Nubank", "Cofrinho Inter", "Porquinho PicPay", "Poupança",
  "CDB com liquidez diária", "Tesouro Selic", "Conta corrente", "Dinheiro em casa",
];
const limparLocal = (v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 40) : "");

/* Soma o guardado de cada meta pelo lugar onde ele está. Metas sem
   lugar ficam num grupo próprio, para a conta sempre fechar. */
function ondeEsta(goals) {
  const mapa = new Map();
  let total = 0;
  for (const g of goals || []) {
    const valor = Math.max(0, statsOf(g).saved);
    const lugar = limparLocal(g.guardadoEm) || "";
    const chave = lugar.toLocaleLowerCase("pt-BR");
    const item = mapa.get(chave) || { lugar: lugar || "Sem lugar definido", definido: Boolean(lugar), total: 0, metas: 0 };
    item.total = money(item.total + valor);
    item.metas += 1;
    mapa.set(chave, item);
    total = money(total + valor);
  }
  return [...mapa.values()]
    .map((i) => ({ ...i, percent: total ? (i.total / total) * 100 : 0 }))
    .sort((a, b) => (a.definido === b.definido ? b.total - a.total : a.definido ? -1 : 1));
}

/* ── desafios prontos ────────────────────────────────────── */
const DESAFIOS = {
  semanas52: {
    nome: "Desafio 52 semanas", curto: "52 semanas", emoji: "📅",
    texto: "R$ 1 na 1ª semana, R$ 2 na 2ª… até R$ 52 na última.",
  },
  envelopes: {
    nome: "Desafio dos 100 envelopes", curto: "Envelopes", emoji: "✉️",
    texto: "100 envelopes de R$ 1 a R$ 100, um sorteado por dia.",
  },
  semgastar: {
    nome: "30 dias sem gastar", curto: "Dia sem gastar", emoji: "🧘",
    texto: "Cada dia sem gasto à toa vira R$ 20 guardados.",
  },
};

/* Dados do formulário para um desafio. As datas partem do mesmo
   "hoje" do createPlan, para o número de depósitos bater exato. */
function dadosDesafio(chave, inicioISO = todayISO()) {
  const inicio = new Date(`${inicioISO}T12:00:00`);
  const fim = (freq, n) => toISO(addPeriod(inicio, freq, n - 1));
  const base = { currentAmount: 0, monthlyCapacity: 0, desafio: chave };
  if (chave === "semanas52") {
    return { ...base, name: "Desafio 52 semanas", targetAmount: 1378, deadline: fim("weekly", 52), frequency: "weekly", strategy: "progressive", reason: "reserva", capa: { emoji: "📅", cor: "#60a5fa", foto: "" } };
  }
  if (chave === "envelopes") {
    return { ...base, name: "Desafio dos 100 envelopes", targetAmount: 5050, deadline: fim("daily", 100), frequency: "daily", strategy: "envelopes", reason: "sonho", capa: { emoji: "✉️", cor: "#f472b6", foto: "" } };
  }
  if (chave === "semgastar") {
    return { ...base, name: "30 dias sem gastar", targetAmount: 600, deadline: fim("daily", 30), frequency: "daily", strategy: "fixed", reason: "reserva", capa: { emoji: "🧘", cor: "#2dd4bf", foto: "" } };
  }
  return null;
}

/* ── inflação ────────────────────────────────────────────── */
/* Suposição, não previsão: perto do IPCA dos últimos anos. A pessoa
   pode trocar a taxa no card do plano. */
const INFLACAO_PADRAO = 4.5;

function sanitizeInflacao(i) {
  const base = money(i?.base);
  const taxa = Number(i?.taxa);
  if (!base || base <= 0 || !(taxa > 0 && taxa <= 50)) return null;
  return { base, taxa, em: String(i?.em || todayISO()).slice(0, 10) };
}

function projetarInflacao(valor, deadlineISO, taxaAnual = INFLACAO_PADRAO, hoje = new Date()) {
  const dias = Math.max(0, (new Date(`${String(deadlineISO).slice(0, 10)}T12:00:00`) - hoje) / 86400000);
  const anos = dias / 365.25;
  const futuro = money(valor * Math.pow(1 + Math.max(0, taxaAnual) / 100, anos));
  return { dias: Math.round(dias), anos, futuro, diferenca: money(futuro - valor) };
}

/* "dez/2027" */
const fmtMesAno = (iso) => {
  const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(d).replace(".", "");
  return `${mes}/${d.getFullYear()}`;
};

/* "R$ 19,2 mil" — o jeito que se fala, não o que se digita */
const fmtCurto = (v) => (Math.abs(v) >= 1000 ? `R$ ${compact.format(v)}` : currency.format(v));

/* Muda a meta e ajusta os depósitos pendentes na mesma proporção; os
   concluídos são história e ficam como estão. Proporção, e não um plano
   novo, para manter o formato: no 52 semanas o próximo continua sendo o
   maior que o anterior, os envelopes continuam sorteados, e desfazer
   devolve os valores de antes. Devolve quantos mudaram. */
function redistribuirPendentes(goal, novaMeta) {
  goal.targetAmount = money(novaMeta);
  const restante = statsOf(goal).remaining;
  const pendentes = goal.deposits.filter((d) => !d.paid);
  if (!pendentes.length) return 0;
  const soma = pendentes.reduce((t, d) => t + d.amount, 0);
  if (soma > 0) {
    const fator = restante / soma;
    pendentes.forEach((d) => { d.amount = money(d.amount * fator); });
    const sobra = money(restante - pendentes.reduce((t, d) => t + d.amount, 0));
    pendentes.at(-1).amount = money(pendentes.at(-1).amount + sobra);
  } else {
    const valores = buildAmounts(restante, pendentes.length, goal.strategy);
    pendentes.forEach((d, i) => { d.amount = valores[i]; });
  }
  return pendentes.length;
}

/* ── mensagens com personalidade ─────────────────────────── */
const FALAS = {
  pago: [
    "Mais um! Seu eu do futuro mandou um abraço.",
    "Depósito feito. O cofrinho até sorriu.",
    "Plim! {valor} que não vão sumir no delivery.",
    "Você está ficando perigosamente bom nisso.",
    "Anotado. Se disciplina rendesse juros, você já estava rico.",
    "Feito! A preguiça tentou, mas perdeu de novo.",
    "{valor} guardados. Pode se gabar um pouquinho.",
  ],
  pagoAtrasado: [
    "Atrasou, mas veio. Na próxima chega no horário, combinado?",
    "Pago! Chegou meio esbaforido, mas chegou.",
    "Antes tarde do que nunca — e antes cedo do que tarde, hein.",
  ],
  pagoSemGastar: [
    "Mais um dia sem gastar à toa. O shopping sentiu sua falta.",
    "Dia vencido! A vitrine chorou, o cofrinho comemorou.",
    "Zero gasto à toa hoje. Isso merece um troféu (de graça).",
  ],
  concluida: [
    "META BATIDA! Comemora — com moderação, a gente acabou de juntar isso.",
    "Conseguiu! Isso não é sorte, é teimosia bem usada.",
    "Missão cumprida. Pode contar pra todo mundo.",
  ],
  criada: [
    "Plano pronto. Agora é com você (e um pouquinho comigo).",
    "Rota traçada. Primeira parada: o próximo depósito.",
    "Meta criada! A parte difícil é começar — e você já começou.",
  ],
  desfeito: [
    "Voltou para pendente. Sem julgamentos. Quase nenhum.",
    "Desfeito. Vou fingir que não vi.",
  ],
  inicio: [
    "O primeiro depósito é o mais difícil. Depois vicia — no bom sentido.",
    "Toda boa reserva começou com um primeiro depósito sem graça.",
    "Rota pronta, tanque cheio. Só falta dar a partida.",
  ],
  atrasado: [
    "Tem depósito te esperando faz uns dias. Ele não morde.",
    "O plano sentiu sua falta. Bora tirar o atraso?",
    "Uns depósitos ficaram pra trás. Nada que um bom dia não resolva.",
  ],
  emDia: [
    "Tudo em dia. Seu eu do futuro está de olho — e aprovando.",
    "Ritmo bonito. Continua assim que a meta chega.",
    "No prazo e sem drama. É assim que se faz.",
    "Constância > motivação. E você está tendo as duas.",
  ],
  reta: [
    "Reta final! Daqui já dá pra ver a meta chegando.",
    "Falta pouco. Não vai amarelar agora, né?",
    "Mais de três quartos do caminho. Respira e termina.",
  ],
  fim: [
    "Missão cumprida. Que tal a próxima meta?",
    "Meta concluída. Você é oficialmente uma pessoa que termina o que começa.",
  ],
};

/* Texto neutro equivalente, para quem desligar a personalidade */
const FALAS_NEUTRAS = {
  pago: "Depósito concluído.", pagoAtrasado: "Depósito concluído.", pagoSemGastar: "Depósito concluído.",
  concluida: "Meta conquistada!", criada: "Plano criado.", desfeito: "Depósito voltou para pendente.",
};

/* Sorteio estável: mesma semente, mesma frase. Serve para a frase do
   início não trocar a cada render — só muda de um dia para o outro. */
function hashTexto(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function falaDe(tipo, vars = {}, semente = null) {
  const lista = FALAS[tipo] || [""];
  const i = semente === null ? Math.floor(Math.random() * lista.length) : hashTexto(semente) % lista.length;
  return lista[i].replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
}

/* Em que momento a meta está, para escolher o tom da frase */
function momentoDe(goal, hoje = new Date()) {
  const st = statsOf(goal);
  if (st.percent >= 100 || !st.next) return "fim";
  const hojeISO = toISO(new Date(hoje.getTime() - hoje.getTimezoneOffset() * 60000));
  if (goal.deposits.some((d) => !d.paid && String(d.date) < hojeISO)) return "atrasado";
  if (!st.paid.length) return "inicio";
  if (st.percent >= 75) return "reta";
  return "emDia";
}

/* ── conquistas, experiência e níveis ────────────────────── */
function conquistasDe(goal) {
  const st = statsOf(goal);
  const streak = streakOf(goal);
  return AWARDS.map((a) => ({
    ...a,
    ok: Boolean(goal) && (a.type === "percent" ? st.percent >= a.target
      : a.type === "streak" ? streak.best >= a.target
      : st.paid.length >= a.target),
  }));
}

const XP = { deposito: 10, noPrazo: 5, conquista: 20, concluida: 80 };

const NIVEIS = [
  { nome: "Semente", xp: 0 },
  { nome: "Broto", xp: 50 },
  { nome: "Cofrinho", xp: 150 },
  { nome: "Poupador", xp: 300 },
  { nome: "Estrategista", xp: 500 },
  { nome: "Guardião da grana", xp: 800 },
  { nome: "Mestre do cofre", xp: 1200 },
  { nome: "Lenda do Poupaê", xp: 1800 },
];
const XP_DEPOIS_DO_TOPO = 800; // depois da Lenda, um nível a cada 800 XP

/* XP é derivado das metas, nunca guardado: assim não dessincroniza
   entre aparelhos nem dá para "ganhar" XP desfazendo e refazendo. */
function xpDe(goals) {
  let depositos = 0, noPrazo = 0, conquistas = 0, concluidas = 0;
  for (const g of goals || []) {
    const pagos = g.deposits.filter((d) => d.paid);
    depositos += pagos.length;
    noPrazo += pagos.filter(paidOnTime).length;
    conquistas += conquistasDe(g).filter((c) => c.ok).length;
    if (statsOf(g).percent >= 100) concluidas += 1;
  }
  const xp = depositos * XP.deposito + noPrazo * XP.noPrazo + conquistas * XP.conquista + concluidas * XP.concluida;
  return { xp, depositos, noPrazo, conquistas, concluidas, ...nivelDe(xp) };
}

function nivelDe(xp) {
  const topo = NIVEIS.at(-1);
  let i = NIVEIS.length - 1;
  while (i > 0 && xp < NIVEIS[i].xp) i -= 1;
  let nivel = i + 1;
  let piso = NIVEIS[i].xp;
  let teto = NIVEIS[i + 1]?.xp;
  let nome = NIVEIS[i].nome;
  if (teto === undefined) {
    const extra = Math.floor((xp - topo.xp) / XP_DEPOIS_DO_TOPO);
    nivel += extra;
    piso = topo.xp + extra * XP_DEPOIS_DO_TOPO;
    teto = piso + XP_DEPOIS_DO_TOPO;
  }
  const proximo = NIVEIS[nivel] ? NIVEIS[nivel].nome : nome;
  return { nivel, nome, piso, teto, proximo, falta: teto - xp, pct: ((xp - piso) / (teto - piso)) * 100 };
}

/* ── Pix (apoio ao Poupaê) ───────────────────────────────────
   Monta o "Pix Copia e Cola" (BR Code estático do Banco Central):
   uma sequência de campos ID + tamanho (2 dígitos) + valor, com um
   CRC16 no fim. Funciona em qualquer app de banco, sem intermediário
   e sem taxa — o dinheiro cai direto na chave configurada. */
function campoPix(id, valor) {
  const v = String(valor);
  return id + String(v.length).padStart(2, "0") + v;
}

/* Nome e cidade vão sem acento e em maiúsculas: alguns bancos
   recusam o código com caracteres fora do ASCII. */
function textoPix(texto, max) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 .\-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, max)
    .trim();
}

/* CRC16-CCITT (polinômio 0x1021, início 0xFFFF), como pede o manual do BR Code */
function crc16Pix(texto) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i += 1) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b += 1) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/* Retorna null quando falta a chave — é o sinal para o app esconder o apoio */
function pixCopiaECola({ chave, nome, cidade, valor, txid, mensagem } = {}) {
  const k = String(chave || "").trim();
  if (!k) return null;
  const msg = textoPix(mensagem, 40);
  const base = campoPix("00", "br.gov.bcb.pix") + campoPix("01", k);
  // o campo 26 inteiro cabe em 99 caracteres: com chave longa, a mensagem sai
  const comMsg = msg ? base + campoPix("02", msg) : base;
  const conta = comMsg.length <= 99 ? comMsg : base;
  const v = Number(valor);
  const corpo =
    campoPix("00", "01") +
    campoPix("26", conta) +
    campoPix("52", "0000") +
    campoPix("53", "986") +
    (Number.isFinite(v) && v > 0 ? campoPix("54", v.toFixed(2)) : "") +
    campoPix("58", "BR") +
    campoPix("59", textoPix(nome, 25) || "POUPAE") +
    campoPix("60", textoPix(cidade, 15) || "BRASIL") +
    campoPix("62", campoPix("05", String(txid || "***").replace(/[^A-Za-z0-9*]/g, "").slice(0, 25) || "***")) +
    "6304";
  return corpo + crc16Pix(corpo);
}
