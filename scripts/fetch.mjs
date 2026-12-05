// Download the OECD Global Plastics Outlook data from the OECD Data Explorer SDMX API
// (https://sdmx.oecd.org/public/rest/, no key) into archive/.
//   node scripts/fetch.mjs        (no dependencies; Node 18+)
//
// Six dataflows of agency OECD.ENV.EEI, each small (0.4 to 1.3 MB as CSV), so each is
// downloaded whole: plastics use (DF_PU, DF_PU_P), plastic waste by end-of-life fate
// (DF_PW, DF_PW_P) and plastic leakage to the environment and water (DF_PL, DF_PL_P);
// the _P flows are the projections to 2060. Writes archive/<flow>.csv (SDMX-CSV with
// labels), archive/<flow>-structure.xml and archive/sources.json (URL, bytes, sha256, date).
// Requests carry an identified User-Agent with a project contact; no personal details.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ARCHIVE = join(dirname(fileURLToPath(import.meta.url)), "..", "archive");
const UA = "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)";
const API = "https://sdmx.oecd.org/public/rest";
const AGENCY = "OECD.ENV.EEI";
// DSD_<x>@DF_<x>. FLOWS=PL,PL_P re-fetches only those (OECD rate-limits; merges into sources.json).
const FLOWS = (process.env.FLOWS ?? "PU,PU_P,PW,PW_P,PL,PL_P").split(",");

const sha = (b) => createHash("sha256").update(b).digest("hex");

// OECD rate-limits (HTTP 429, sometimes 500); space requests out and back off.
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// curl, not Node's fetch: OECD answers Node's HTTP/1.1 client with HTTP 500 on the larger files
// (the same URL returns 200 to curl), and rate-limits with 429 or 500, so retry with back-off.
async function get(url) {
  await pause(15000);
  for (let attempt = 1; ; attempt++) {
    try {
      return execFileSync("curl", ["-sS", "--fail", "--compressed", "-A", UA, url], { maxBuffer: 64 * 1024 * 1024 });
    } catch (e) {
      if (attempt >= 8) throw new Error(`${url}: ${String(e.stderr ?? e.message).trim()}`);
      await pause(30000 * attempt);
    }
  }
}

async function latestVersion(id) {
  const xml = (await get(`${API}/dataflow/${AGENCY}/${id}/all`)).toString("utf8");
  const versions = [...xml.matchAll(/<structure:Dataflow [^>]*version="([^"]+)"/g)].map((m) => m[1]);
  if (!versions.length) throw new Error(`no versions listed for ${id}`);
  const n = (v) => v.split(".").map(Number);
  versions.sort((a, b) => { const [x, y] = [n(a), n(b)]; for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; });
  return { latest: versions.at(-1), all: versions };
}

const files = [];
for (const f of FLOWS) {
  const id = `DSD_${f}@DF_${f}`;
  const { latest: version, all } = await latestVersion(id);
  const dataUrl = `${API}/data/${AGENCY},${id},${version}/all?format=csvfilewithlabels`;
  const structureUrl = `${API}/dataflow/${AGENCY}/${id}/${version}?references=all`;
  const data = await get(dataUrl);
  const text = data.toString("utf8");
  if (!/^(STRUCTURE|DATAFLOW),/.test(text)) throw new Error(`${f}: not SDMX-CSV: ${text.slice(0, 120)}`);
  const rows = text.trim().split("\n").length - 1;
  const structure = await get(structureUrl);
  writeFileSync(join(ARCHIVE, `DF_${f}.csv`), data);
  writeFileSync(join(ARCHIVE, `DF_${f}-structure.xml`), structure);
  files.push({ name: `DF_${f}.csv`, url: dataUrl, dataflow: `${AGENCY}:${id}(${version})`, versionsListed: all, rows, bytes: data.length, sha256: sha(data) });
  files.push({ name: `DF_${f}-structure.xml`, url: structureUrl, bytes: structure.length, sha256: sha(structure) });
  console.log(`${id} v${version}: ${rows} observations`);
}
const sj = join(ARCHIVE, "sources.json");
const old = existsSync(sj) ? JSON.parse(readFileSync(sj, "utf8")).files.filter((f) => !files.some((g) => g.name === f.name)) : [];
const retrieved = new Date().toISOString().slice(0, 10);
files.forEach((f) => (f.retrieved = retrieved));
writeFileSync(sj, JSON.stringify({ userAgent: UA, files: [...old, ...files].sort((a, b) => a.name.localeCompare(b.name)) }, null, 2) + "\n");
