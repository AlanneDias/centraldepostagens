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

const cacheKey="studio-meta-private-report-v1";
let importAttempt=0, watchHandle=null, watchTimer=null, lastModified=null, watchBusy=false;
function remember(){
 if(!byId("remember-report").checked||!report)return;
 try{localStorage.setItem(cacheKey,JSON.stringify(report));}
 catch{byId("watch-status").textContent="Não foi possível guardar o relatório localmente.";}
}
function activateReport(next, origin){
 report=parseReport(next);
 const accounts=byId("account"), previous=accounts.value, startField=byId("start"),endField=byId("end");
 const oldStart=startField.value,oldEnd=endField.value;
 accounts.replaceChildren(new Option("Todas as contas",""));
 for(const {id,name} of report.accounts)accounts.add(new Option(name,id));
 if(report.accounts.some(a=>a.id===previous))accounts.value=previous;
 startField.min=endField.min=report.start;startField.max=endField.max=report.end;
 startField.value=oldStart>=report.start&&oldStart<=report.end?oldStart:report.start;
 endField.value=oldEnd>=startField.value&&oldEnd<=report.end?oldEnd:report.end;
 byId("filters").hidden=false;
 byId("report-error").hidden=true;
 byId("sync").textContent=origin+" · relatório gerado em "+dateFormat.format(new Date(report.fetchedAt))+" (Brasília) · cobertura de "+report.start.split("-").reverse().join("/")+" a "+report.end.split("-").reverse().join("/")+".";
 remember();render();
}
async function readReport(file,origin,attempt){
 if(file.size>25*1024*1024)throw Error("Arquivo muito grande.");
 const next=parseReport(JSON.parse(await file.text()));
 if(attempt!==importAttempt)return false;
 activateReport(next,origin);return true;
}
function stopWatch(){if(watchTimer!==null)clearInterval(watchTimer);watchTimer=null;watchHandle=null;lastModified=null;}
byId("report").addEventListener("change",async event=>{
 const input=event.currentTarget,file=input.files[0];if(!file)return;input.value="";
 const attempt=++importAttempt;stopWatch();
 try{await readReport(file,"Relatório importado",attempt);byId("watch-status").textContent="";}
 catch{if(attempt!==importAttempt)return;const error=byId("report-error");error.textContent=report?"Falha na importação. O relatório anterior continua em uso.":"Arquivo JSON incompatível.";error.hidden=false;}
});
byId("remember-report").addEventListener("change",()=>{
 if(byId("remember-report").checked)remember();else try{localStorage.removeItem(cacheKey)}catch{}
});
byId("forget-report").addEventListener("click",()=>{
 ++importAttempt;stopWatch();try{localStorage.removeItem(cacheKey)}catch{}
 report=undefined;byId("remember-report").checked=false;byId("filters").hidden=true;byId("performance").replaceChildren();byId("performance").hidden=true;byId("filter-error").hidden=true;byId("report-error").hidden=true;byId("sync").textContent="Nenhum relatório carregado.";byId("watch-status").textContent="Relatório removido deste painel e do armazenamento local.";
});
async function refreshWatched(){
 if(!watchHandle||watchBusy)return;watchBusy=true;const handle=watchHandle;
 try{const f=await handle.getFile();if(handle!==watchHandle)return;if(f.lastModified!==lastModified){const attempt=++importAttempt;if(await readReport(f,"Arquivo local vinculado",attempt)){lastModified=f.lastModified;}}byId("watch-status").textContent="Arquivo local monitorado enquanto a página estiver aberta. Última verificação: "+dateFormat.format(new Date());}
 catch{if(handle===watchHandle)byId("watch-status").textContent="Não foi possível ler o arquivo atualizado. O relatório anterior foi preservado.";}
 finally{watchBusy=false;}
}
if(typeof window.showOpenFilePicker==="function"){
 const b=byId("watch-report");b.hidden=false;b.addEventListener("click",async()=>{
 try{const [handle]=await window.showOpenFilePicker({multiple:false,types:[{description:"Relatório Meta Ads",accept:{"application/json":[".json"]}}]});if(!handle)return;stopWatch();watchHandle=handle;await refreshWatched();watchTimer=setInterval(refreshWatched,60000);}
 catch(e){if(e.name!=="AbortError")byId("watch-status").textContent="Vínculo não disponível neste navegador. Use a importação.";}
 });
}
try{const saved=localStorage.getItem(cacheKey);if(saved){byId("remember-report").checked=true;activateReport(JSON.parse(saved),"Último relatório guardado");}}catch{try{localStorage.removeItem(cacheKey)}catch{}}
byId("filters").addEventListener("input", render);
byId("filters").addEventListener("submit", event => event.preventDefault());
