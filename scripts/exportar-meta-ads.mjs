import {writeFile} from "node:fs/promises";

const accounts = (process.env.WINDSOR_META_ACCOUNTS ?? "").split(",").map(id => id.trim());
const dimensions = {
  overview: [],
  campaigns: ["campaign_id", "campaign"],
  creatives: ["ad_id", "ad_name"],
  countries: ["country"],
  hours: ["hourly_stats_aggregated_by_advertiser_time_zone", "account_timezone"],
};
const measures = {
  spend: "spend",
  impressions: "impressions",
  clicks: "clicks",
  conversations: "actions_onsite_conversion_messaging_conversation_started_7d",
  purchases: "actions_omni_purchase",
  purchaseValue: "action_values_omni_purchase",
};
const baseFields = ["date", "account_id", "account_currency", ...Object.values(measures).slice(0, 4)];

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return false;
  const date = new Date(value);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}

function number(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function query(key, account, start, end, fields) {
  const url = new URL("https://connectors.windsor.ai/facebook");
  url.search = new URLSearchParams({
    api_key: key,
    date_from: start,
    date_to: end,
    fields: fields.join(","),
    select_accounts: account,
  });
  try {
    const response = await fetch(url, {redirect:"error", signal:AbortSignal.timeout(120_000)});
    if (!response.ok) return null;
    const payload = await response.json();
    if (payload.error || !Array.isArray(payload.data) ||
        (payload.total_rows != null && Number(payload.total_rows) !== payload.data.length)) return null;
    if (payload.data.some(row => String(row.account_id) !== account ||
        !validDate(row.date) || row.date < start || row.date > end ||
        !/^[A-Z]{3}$/.test(row.account_currency))) return null;
    return payload.data;
  } catch {
    return null;
  }
}

function normalize(row, group) {
  const record = {date:row.date, account:String(row.account_id), currency:row.account_currency};
  for (const [name, field] of Object.entries(measures)) record[name] = number(row[field]);
  switch (group) {
    case "campaigns":
      return {...record, id:String(row.campaign_id ?? row.campaign ?? ""), label:row.campaign || "Campanha sem nome"};
    case "creatives":
      return {...record, id:String(row.ad_id ?? row.ad_name ?? ""), label:row.ad_name || "Anúncio sem nome"};
    case "countries":
      return {...record, id:row.country || "", label:row.country || "País não informado"};
    case "hours": {
      const hour = row.hourly_stats_aggregated_by_advertiser_time_zone || "Horário não informado";
      const label = row.account_timezone ? hour + " · " + row.account_timezone : hour;
      return {...record, id:label, label};
    }
    default:
      return record;
  }
}

const [start, end, output] = process.argv.slice(2);
const apiKey = process.env.WINDSOR_API_KEY;
if (!apiKey || accounts.length !== 2 || accounts[0] === accounts[1] || !accounts.every(id => /^\d+$/.test(id)) ||
    !output || !validDate(start) || !validDate(end) || start > end) {
  console.error("Informe WINDSOR_API_KEY, WINDSOR_META_ACCOUNTS (dois IDs), data inicial, data final e saída privada.");
  process.exitCode = 1;
} else {
  const groups = {};
  const accountNames = ["Alanne Dias", "Alanne Dias - Monogramas"];
  for (const [group, extra] of Object.entries(dimensions)) {
    const fields = group === "overview" ? [...baseFields, measures.purchases, measures.purchaseValue] : [...baseFields, ...extra];
    const results = await Promise.all(accounts.map(async account => {
      const rows = await query(apiKey, account, start, end, fields);
      return rows === null && group === "overview" ? query(apiKey, account, start, end, baseFields) : rows;
    }));
    groups[group] = results.includes(null) ? null : results.flat().map(row => normalize(row, group));
  }
  if (groups.overview === null) {
    console.error("O Windsor.ai não retornou uma visão geral válida. Confira acesso, contas e período.");
    process.exitCode = 1;
  } else {
    const report = {version:1, source:"windsor-facebook", start, end, fetchedAt:new Date().toISOString(),
      accounts:accounts.map((id, index) => ({id, name:accountNames[index]})), groups};
    try {
      await writeFile(output, JSON.stringify(report), {encoding:"utf8", flag:"wx", mode:0o600});
      console.log("Relatório privado criado.");
    } catch {
      console.error("Não foi possível escrever o relatório. Use um caminho acessível e um arquivo novo.");
      process.exitCode = 1;
    }
  }
}
