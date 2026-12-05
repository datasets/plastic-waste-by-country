// Build data/*.csv from the archived OECD SDMX-CSV files in archive/.
//   node scripts/build.mjs        (no dependencies; Node 18+)
//
// Four tidy files, all in million tonnes (OECD UNIT_MEASURE=T with UNIT_MULT=6):
//   plastics-use.csv                 region x year x scenario
//   plastic-waste.csv                region x year x scenario, one column per end-of-life fate
//   plastic-leakage.csv              region x year x scenario: leakage and plastic in water
//   plastics-use-world-breakdown.csv world use by polymer, application, primary/secondary
//   regions-2019.csv                 the 15 regions in 2019, side by side (a convenience view of the files above)
// Values are copied unchanged from OECD. The only computed values are "World" rows for the
// historical estimates (OECD gives no World total there): the sum of the 15 OECD regions,
// marked basis="sum of OECD regions". The build stops if a structure or code changes, a key
// repeats, a World sum disagrees with OECD's own World figure, or fates do not add to the total.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCSV, toCSV } from "./csv.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const fail = (m) => { console.error(`build: ${m}`); process.exit(1); };
const load = (f) => parseCSV(readFileSync(join(ROOT, "archive", `DF_${f}.csv`), "utf8")).records;

const SCEN = { CENTRAL_BASELINE: "baseline", OBOV_FULL: "global-ambition", MODERATE_FULL: "region-action" };
const REGION_ORDER = ["CAN", "USA", "EUOECD", "OECDA_O", "OECDS", "OECDEXEU", "EUXOECD", "ESXOECD_O", "CHN", "IND", "A8", "F98", "F_O", "O6", "S_O"];
const names = new Map([["W", "World"]]);
const WORLD_SUM = "sum of OECD regions";

function checkFlow(rows, flow, status) {
  if (!rows.length) fail(`${flow}: empty`);
  const seen = new Set();
  for (const r of rows) {
    if (r.STRUCTURE_ID !== `OECD.ENV.EEI:DSD_${flow}@DF_${flow}(1.0)`) fail(`${flow}: structure ${r.STRUCTURE_ID}`);
    if (r.UNIT_MEASURE !== "T" || r.UNIT_MULT !== "6") fail(`${flow}: unit ${r.UNIT_MEASURE}/${r.UNIT_MULT}`);
    if (r.OBS_STATUS !== status) fail(`${flow}: OBS_STATUS ${r.OBS_STATUS}`);
    if (r.FREQ !== "A") fail(`${flow}: FREQ ${r.FREQ}`);
    if (!Number.isFinite(Number(r.OBS_VALUE)) || r.OBS_VALUE === "") fail(`${flow}: bad value ${r.OBS_VALUE}`);
    if (REGION_ORDER.includes(r.REF_AREA)) { if (names.get(r.REF_AREA) && names.get(r.REF_AREA) !== r["Reference area"]) fail("region label changed"); names.set(r.REF_AREA, r["Reference area"]); }
    else if (r.REF_AREA !== "W") fail(`${flow}: unexpected area ${r.REF_AREA}`);
    const key = Object.entries(r).filter(([k]) => !/^(OBS_VALUE|Observation value|STRUCTURE.*|ACTION)$/.test(k) && k === k.toUpperCase() && !k.startsWith("Reference")).map(([, v]) => v).join("|");
    if (seen.has(key)) fail(`${flow}: duplicate key ${key}`);
    seen.add(key);
  }
}

const PW = load("PW"), PWP = load("PW_P"), PL = load("PL"), PLP = load("PL_P"), PU = load("PU"), PUP = load("PU_P");
checkFlow(PW, "PW", "E"); checkFlow(PWP, "PW_P", "F"); checkFlow(PL, "PL", "E"); checkFlow(PLP, "PL_P", "F"); checkFlow(PU, "PU", "E"); checkFlow(PUP, "PU_P", "F");
if (names.size !== 16) fail(`expected 15 regions + World, got ${names.size}`);

// cells[table][`${area}|${scenario}|${year}`] = {column: value}
const mk = () => new Map();
const put = (t, area, scenario, year, col, value, basis = "OECD") => {
  const k = `${area}|${scenario}|${year}`;
  if (!t.has(k)) t.set(k, { region_code: area, region: names.get(area), year: Number(year), scenario, basis });
  const row = t.get(k);
  if (row[col] !== undefined) fail(`cell set twice: ${k} ${col}`);
  row[col] = value;
};
const num = (v) => Number(v);
const round = (x) => Number(x.toFixed(6));

// World rows for historical estimates = sum of the 15 regions
function addWorldSums(t, cols) {
  const years = [...new Set([...t.values()].filter((r) => r.scenario === "historical").map((r) => r.year))];
  for (const y of years) for (const c of cols) {
    const vals = REGION_ORDER.map((a) => t.get(`${a}|historical|${y}`)?.[c]);
    const have = vals.filter((v) => v !== undefined);
    if (!have.length) continue;
    if (have.length !== 15) { if (c === "incinerated") { /* Other Africa: see checkWaste */ } else fail(`World sum ${c} ${y}: ${have.length} of 15 regions`); }
    put(t, "W", "historical", y, c, round(have.reduce((a, b) => a + num(b), 0)), WORLD_SUM);
  }
}

// ---------- plastics-use ----------
const use = mk();
for (const r of PU) if (r.MEASURE === "PU_REGION") put(use, r.REF_AREA, "historical", r.TIME_PERIOD, "use", r.OBS_VALUE);
for (const r of PUP) if (r.MEASURE === "PU_REGION_PROJECTION") put(use, r.REF_AREA, SCEN[r.SCENARIO], r.TIME_PERIOD, "use", r.OBS_VALUE);
for (const r of PU) if (r.MEASURE === "PU_TYPE" && r.PLASTIC_TYPE === "TOTAL") {
  const sum = REGION_ORDER.reduce((a, c) => a + num(use.get(`${c}|historical|${r.TIME_PERIOD}`).use), 0);
  if (Math.abs(sum - num(r.OBS_VALUE)) > 0.01) fail(`use World ${r.TIME_PERIOD}: OECD ${r.OBS_VALUE} vs regions ${sum}`);
  put(use, "W", "historical", r.TIME_PERIOD, "use", r.OBS_VALUE);
}
for (const r of PUP) if (r.MEASURE === "PU_TYPE_PROJECTION" && r.PLASTIC_TYPE === "TOTAL") {
  put(use, "W", SCEN[r.SCENARIO], r.TIME_PERIOD, "use", r.OBS_VALUE);
  if (r.SCENARIO === "CENTRAL_BASELINE") {
    const sum = REGION_ORDER.reduce((a, c) => a + num(use.get(`${c}|baseline|${r.TIME_PERIOD}`).use), 0);
    if (Math.abs(sum - num(r.OBS_VALUE)) > 0.01) fail(`use baseline World ${r.TIME_PERIOD}: OECD ${r.OBS_VALUE} vs regions ${sum}`);
  }
}

// ---------- world breakdown ----------
const brk = [];
const dim = (flowRows, hist) => {
  for (const r of flowRows) {
    const m = r.MEASURE.replace("_PROJECTION", "");
    let dimension, code, label;
    if (m === "PU_POLYM" && r.PLASTIC_POLYMER !== "TOTAL") [dimension, code, label] = ["polymer", r.PLASTIC_POLYMER, r["Plastic polymer"]];
    else if (m === "PU_APP" && r.PLASTIC_APP !== "TOTAL") [dimension, code, label] = ["application", r.PLASTIC_APP, r["Plastics application"]];
    else if (m === "PU_TYPE" && r.PLASTIC_TYPE !== "TOTAL") [dimension, code, label] = ["type", r.PLASTIC_TYPE, r["Plastic type"]];
    else continue;
    if (r.REF_AREA !== "W") fail("breakdown not world");
    brk.push({ year: Number(r.TIME_PERIOD), scenario: hist ? "historical" : SCEN[r.SCENARIO], dimension, category_code: code, category: label, use: r.OBS_VALUE });
  }
};
dim(PU, true); dim(PUP, false);
// polymer and application each add up to the World total
for (const d of ["polymer", "application", "type"]) for (const [sc, yr] of [["historical", 2019], ["baseline", 2019], ["baseline", 2060]]) {
  const s = brk.filter((b) => b.dimension === d && b.scenario === sc && b.year === yr).reduce((a, b) => a + num(b.use), 0);
  const w = num(use.get(`W|${sc}|${yr}`).use);
  if (Math.abs(s - w) > 0.05) fail(`breakdown ${d} ${sc} ${yr}: ${s} vs World ${w}`);
}

// ---------- plastic-waste ----------
const waste = mk();
const FATE = { TOTAL: "total", REC: "recycled", INC: "incinerated", LAN: "landfilled", MIS: "mismanaged", LIT: "littered" };
for (const r of PW) {
  if (r.MEASURE === "PW_EL_REGION") put(waste, r.REF_AREA, "historical", r.TIME_PERIOD, FATE[r.PLASTIC_END_LIFE], r.OBS_VALUE);
  else if (r.MEASURE === "PW_RECYCL") put(waste, r.REF_AREA, "historical", r.TIME_PERIOD, "collected_for_recycling", r.OBS_VALUE);
  else fail(`PW measure ${r.MEASURE}`);
}
const PROJ_FATE = { TOTAL: "total", REC: "recycled", INC: "incinerated", LAN: "landfilled", MIS: "mismanaged_or_littered" };
for (const r of PWP) put(waste, r.REF_AREA, SCEN[r.SCENARIO], r.TIME_PERIOD, PROJ_FATE[r.PLASTIC_END_LIFE], r.OBS_VALUE);

// Historical: Other Africa (F_O) has no incineration figure before 2019. Its other fates add to
// the total in those years, so incineration is zero there; leave it blank, as OECD does.
const NOINC = [];
for (const row of waste.values()) {
  if (row.scenario !== "historical" || row.total === undefined || row.recycled === undefined) continue;
  const parts = ["recycled", "landfilled", "mismanaged", "littered"].reduce((a, c) => a + num(row[c]), 0);
  if (row.incinerated === undefined) {
    if (row.region_code !== "F_O" || Math.abs(parts - num(row.total)) > 0.001) fail(`no incineration and fates do not add: ${row.region_code} ${row.year}`);
    NOINC.push(row.year);
  } else if (Math.abs(parts + num(row.incinerated) - num(row.total)) > 0.001) fail(`fates do not add: ${row.region_code} ${row.year}`);
  row.mismanaged_or_littered = round(num(row.mismanaged) + num(row.littered));
}
if (NOINC.length !== 19 || NOINC[0] !== 2000 || NOINC.at(-1) !== 2018) fail(`unexpected Other Africa incineration gap: ${NOINC}`);
for (const row of waste.values()) {
  if (row.scenario === "historical") continue;
  const parts = num(row.recycled) + num(row.incinerated) + num(row.landfilled) + num(row.mismanaged_or_littered);
  if (Math.abs(parts - num(row.total)) > 0.001) fail(`projected fates do not add: ${row.region_code} ${row.scenario} ${row.year}`);
}
addWorldSums(waste, ["total", "recycled", "incinerated", "landfilled", "mismanaged", "littered", "mismanaged_or_littered", "collected_for_recycling"]);
for (const r of waste.values()) if (r.region_code === "W" && r.scenario === "baseline") {
  const s = REGION_ORDER.reduce((a, c) => a + num(waste.get(`${c}|baseline|${r.year}`).total), 0);
  if (Math.abs(s - num(r.total)) > 0.01) fail(`waste baseline World ${r.year}`);
}
// historical world total (sum of regions) equals OECD's own 2019 World total in the projection file
{ const a = num(waste.get("W|historical|2019").total), b = num(waste.get("W|baseline|2019").total); if (Math.abs(a - b) > 0.001) fail(`waste World 2019 ${a} vs ${b}`); }

// ---------- plastic-leakage ----------
const leak = mk();
const WATER = { PLAS_LEAKAGE_FROM_MIS_W_AND_L: "leakage_to_water", TRANSPORT_TO_OCEANS: "transport_to_oceans", ACCUMULATED_STOCK_IN_RIVERS: "stock_rivers_lakes", ACCUMULATED_STOCK_IN_FRESHWATER: "stock_rivers_lakes", ACCUMULATED_STOCK_IN_OCEANS: "stock_oceans" };
for (const r of PL) {
  if (r.MEASURE === "PL_MLW") put(leak, r.REF_AREA, "historical", r.TIME_PERIOD, "leakage_mismanaged_littered_waste", r.OBS_VALUE);
  else if (r.MEASURE === "PL_AQ_O") put(leak, r.REF_AREA, "historical", r.TIME_PERIOD, WATER[r.PLASTIC_WATER], r.OBS_VALUE);
  else fail(`PL measure ${r.MEASURE}`);
}
const CAT = { TOTAL: "leakage_total", MACROPLASTICS: "leakage_macro", MICROPLASTICS: "leakage_micro" };
for (const r of PLP) {
  const sc = SCEN[r.SCENARIO];
  if (r.MEASURE === "PL_REGION_PROJECTION" || r.MEASURE === "PL_PROJECTION") put(leak, r.REF_AREA, sc, r.TIME_PERIOD, CAT[r.PLASTIC_CATEGORY], r.OBS_VALUE);
  else if (r.MEASURE === "PL_AQ_O_REG_PROJ" || r.MEASURE === "PL_AQ_O_PROJECTION") put(leak, r.REF_AREA, sc, r.TIME_PERIOD, WATER[r.PLASTIC_WATER], r.OBS_VALUE);
  else fail(`PL_P measure ${r.MEASURE}`);
}
addWorldSums(leak, ["leakage_mismanaged_littered_waste", "leakage_to_water", "transport_to_oceans", "stock_rivers_lakes", "stock_oceans"]);
for (const [c, tol] of [["stock_rivers_lakes", 0.01], ["stock_oceans", 0.01]]) {
  const a = num(leak.get("W|historical|2019")[c]), b = num(leak.get("W|baseline|2019")[c]);
  if (Math.abs(a - b) > tol) fail(`leak World 2019 ${c} ${a} vs ${b}`);
}

// ---------- write ----------
const order = (rows) => {
  const sOrd = ["historical", "baseline", "global-ambition", "region-action"];
  const aOrd = ["W", ...REGION_ORDER];
  return [...rows].sort((a, b) => aOrd.indexOf(a.region_code) - aOrd.indexOf(b.region_code) || sOrd.indexOf(a.scenario) - sOrd.indexOf(b.scenario) || a.year - b.year);
};
const COMMON = ["region_code", "region", "year", "scenario", "basis"];
const files = {
  "plastics-use.csv": [COMMON, ["use"], use],
  "plastic-waste.csv": [COMMON, ["total", "recycled", "incinerated", "landfilled", "mismanaged_or_littered", "mismanaged", "littered", "collected_for_recycling"], waste],
  "plastic-leakage.csv": [COMMON, ["leakage_total", "leakage_macro", "leakage_micro", "leakage_mismanaged_littered_waste", "leakage_to_water", "transport_to_oceans", "stock_rivers_lakes", "stock_oceans"], leak],
};
mkdirSync(join(ROOT, "data"), { recursive: true });
for (const [f, [a, b, t]] of Object.entries(files)) {
  const rows = order([...t.values()]);
  writeFileSync(join(ROOT, "data", f), toCSV([...a, ...b], rows));
  console.log(`${f}: ${rows.length} rows`);
}
const dOrd = ["polymer", "application", "type"], sOrd = ["historical", "baseline", "global-ambition", "region-action"];
brk.sort((a, b) => dOrd.indexOf(a.dimension) - dOrd.indexOf(b.dimension) || sOrd.indexOf(a.scenario) - sOrd.indexOf(b.scenario) || a.category.localeCompare(b.category) || a.year - b.year);
writeFileSync(join(ROOT, "data", "plastics-use-world-breakdown.csv"), toCSV(["year", "scenario", "dimension", "category_code", "category", "use"], brk));
console.log(`plastics-use-world-breakdown.csv: ${brk.length} rows`);

// regions-2019.csv: the latest estimate year for the 15 regions (no World), one row each
{
  const rows = REGION_ORDER.map((a) => {
    const w = waste.get(`${a}|historical|2019`), l = leak.get(`${a}|historical|2019`), u = use.get(`${a}|historical|2019`);
    return {
      region_code: a, region: names.get(a), year: 2019, use: u.use, waste: w.total, recycled: w.recycled, incinerated: w.incinerated, landfilled: w.landfilled,
      mismanaged_or_littered: w.mismanaged_or_littered, mismanaged_or_littered_share_pct: round(100 * num(w.mismanaged_or_littered) / num(w.total)).toFixed(1),
      leakage_mismanaged_littered_waste: l.leakage_mismanaged_littered_waste, leakage_to_water: l.leakage_to_water,
    };
  });
  writeFileSync(join(ROOT, "data", "regions-2019.csv"), toCSV(Object.keys(rows[0]), rows));
  console.log(`regions-2019.csv: ${rows.length} rows`);
}
