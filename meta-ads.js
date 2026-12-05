"use strict";

const byId = id => document.getElementById(id);
const metricKeys = ["spend", "impressions", "clicks", "conversations", "purchases", "purchaseValue"];
const detailGroups = [
  ["campaigns", "Campanhas"],
  ["creatives", "Criativos por anúncio"],
  ["countries", "Países"],
  ["hours", "Horários no fuso da conta"],
];
const dateFormat = new Intl.DateTimeFormat("pt-BR", {dateStyle:"short", timeStyle:"short", timeZone:"America/Sao_Paulo"});
const numberFormat = new Intl.NumberFormat("pt-BR", {maximumFractionDigits:2});
let report;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}

function parseReport(raw) {
  if (!raw || raw.version !== 1 || raw.source !== "windsor-facebook" ||
      !validDate(raw.start) || !validDate(raw.end) || raw.start > raw.end ||
      typeof raw.fetchedAt !== "string" || !Number.isFinite(Date.parse(raw.fetchedAt)) ||
      !raw.groups || !Array.isArray(raw.groups.overview) ||
      !Array.isArray(raw.accounts) || raw.accounts.length !== 2 ||
      !raw.accounts.every(account => account && /^\d+$/.test(account.id) &&
        typeof account.id === "string" && typeof account.name === "string" && account.name.trim()) ||
      raw.accounts[0].id === raw.accounts[1].id) throw Error("Relatório incompatível.");
  const accountIds = new Set(raw.accounts.map(account => account.id));
  for (const [key] of [["overview"], ...detailGroups]) {
    const rows = raw.groups[key];
    if (rows == null && key !== "overview") continue;
    if (!Array.isArray(rows)) throw Error("Detalhamento inválido.");
    for (const row of rows) {
      if (!row || !accountIds.has(row.account) || !validDate(row.date) ||
          row.date < raw.start || row.date > raw.end || !/^[A-Z]{3}$/.test(row.currency) ||
          (key !== "overview" && (typeof row.id !== "string" || typeof row.label !== "string")) ||
          metricKeys.some(metric => row[metric] != null && !Number.isFinite(row[metric]))) {
        throw Error("O relatório contém registros inválidos.");
      }
    }
  }
  return raw;
}

function aggregate(rows) {
  return Object.fromEntries(metricKeys.map(key => [
    key, rows.every(row => Number.isFinite(row[key])) && rows.length
      ? rows.reduce((sum, row) => sum + row[key], 0)
      : null,
  ]));
}

function ratio(value, divisor) {
  return Number.isFinite(value) && Number.isFinite(divisor) && divisor > 0 ? value / divisor : null;
}

function metrics(rows, currency) {
  const data = aggregate(rows);
  const number = value => Number.isFinite(value) ? numberFormat.format(value) : "—";
  const money = value => Number.isFinite(value)
    ? new Intl.NumberFormat("pt-BR", {style:"currency", currency}).format(value) : "—";
  const ctr = ratio(data.clicks, data.impressions);
  return [
    ["Gasto", money(data.spend)],
    ["Impressões", number(data.impressions)],
    ["Cliques (todos)", number(data.clicks)],
    ["CTR (todos)", ctr === null ? "—" : number(ctr * 100) + "%"],
    ["CPC (todos)", money(ratio(data.spend, data.clicks))],
    ["Conversas atribuídas", number(data.conversations)],
    ["Custo por conversa", money(ratio(data.spend, data.conversations))],
    ["Compras atribuídas", number(data.purchases)],
    ["Receita atribuída", money(data.purchaseValue)],
    ["ROAS atribuído", number(ratio(data.purchaseValue, data.spend))],
  ];
}

function makeSection(title) {
  const section = element("section");
  section.append(element("h2", title));
  return section;
}

function overview(rows) {
  const section = makeSection("Visão geral");
  const currencies = [...new Set(rows.map(row => row.currency))];
  if (!currencies.length) section.append(element("p", "Sem registros para o período e a conta selecionados."));
  for (const currency of currencies) {
    const list = element("dl");
    list.className = "metrics";
    for (const [label, value] of metrics(rows.filter(row => row.currency === currency), currency)) {
      const item = element("div");
      item.append(element("dt", label + (label === "Gasto" ? " (" + currency + ")" : "")), element("dd", value));
      list.append(item);
    }
    section.append(list);
  }
  section.append(element("p", "Conversas correspondem ao indicador de conversas iniciadas em 7 dias do Windsor.ai."));
  return section;
}

function detailTable(key, title, rows) {
  const section = makeSection(title);
  if (!rows?.length) {
    section.append(element("p", rows ? "Sem registros para esta seleção." : "Detalhamento indisponível no relatório."));
    return section;
  }
  const groups = new Map();
  for (const row of rows) {
    const group = JSON.stringify([row.account, row.id, row.currency]);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(row);
  }
  const table = element("table");
  const head = table.createTHead().insertRow();
  const metricCount = key === "campaigns" || key === "creatives" ? 7 : 3;
  for (const title of ["Nome", "Conta", ...metrics([], "BRL").slice(0, metricCount).map(([label]) => label)]) {
    const heading = element("th", title);
    heading.scope = "col";
    head.append(heading);
  }
  const body = table.createTBody();
  const sorted = [...groups.values()].sort((a, b) => a[0].label.localeCompare(b[0].label, "pt-BR", {numeric:true}));
  for (const group of sorted) {
    const {label, account, currency} = group[0];
    const cells = [label, report.accounts.find(entry => entry.id === account).name,
      ...metrics(group, currency).slice(0, metricCount).map(([, value]) => value)];
    const row = body.insertRow();
    for (const value of cells) row.insertCell().textContent = value;
  }
  const scroll = element("div");
  scroll.className = "table";
  scroll.tabIndex = 0;
  scroll.setAttribute("aria-label", title);
  scroll.append(table);
  section.append(scroll);
  return section;
}

function render() {
  if (!report) return;
  const account = byId("account").value;
  const start = byId("start").value;
  const end = byId("end").value;
  const inRange = validDate(start) && validDate(end) && start >= report.start && end <= report.end && start <= end;
  byId("filter-error").hidden = inRange;
  byId("filter-error").textContent = inRange ? "" : "Escolha um período dentro das datas do relatório.";
  const result = byId("performance");
  result.hidden = !inRange;
  if (!inRange) return;
  const matches = row => (!account || row.account === account) && row.date >= start && row.date <= end;
  result.replaceChildren(overview(report.groups.overview.filter(matches)));
  for (const [key, title] of detailGroups) result.append(detailTable(key, title, report.groups[key]?.filter(matches)));
}

let importAttempt = 0;
byId("report").addEventListener("change", async event => {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  const attempt = ++importAttempt;
  input.value = "";
  const error = byId("report-error");
  error.hidden = true;
  try {
    if (file.size > 25 * 1024 * 1024) throw Error("Arquivo muito grande.");
    const next = parseReport(JSON.parse(await file.text()));
    if (attempt !== importAttempt) return;
    report = next;
    const accounts = byId("account");
    accounts.replaceChildren(new Option("Todas as contas", ""));
    for (const {id, name} of report.accounts) accounts.add(new Option(name, id));
    for (const [id, date] of [["start", report.start], ["end", report.end]]) {
      const field = byId(id);
      field.min = report.start;
      field.max = report.end;
      field.value = date;
    }
    byId("filters").hidden = false;
    byId("sync").textContent = "Relatório importado · gerado em " + dateFormat.format(new Date(report.fetchedAt)) +
      " (Brasília) · cobertura de " + report.start.split("-").reverse().join("/") + " a " + report.end.split("-").reverse().join("/") + ".";
    render();
  } catch {
    if (attempt !== importAttempt) return;
    error.textContent = report
      ? "Falha na importação. O relatório anterior continua em uso."
      : "Falha na importação. Selecione um arquivo JSON exportado para esta central.";
    error.hidden = false;
  }
});
byId("filters").addEventListener("input", render);
byId("filters").addEventListener("submit", event => event.preventDefault());
