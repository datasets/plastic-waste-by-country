# Provenance

Retrieved on 2026-12-04 (plastics use, plastic waste) and 2026-12-05 (plastic leakage) by `scripts/fetch.mjs` from the OECD Data Explorer SDMX API (https://sdmx.oecd.org/public/rest/). No key is needed. Every request sends `User-Agent: datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`; no personal details. `sources.json` records each URL, size, sha256 and retrieval date.

## What was fetched

The six dataflows of agency `OECD.ENV.EEI` behind the OECD Global Plastics Outlook (DOI 10.1787/de747aef-en), all version 1.0, each downloaded whole as SDMX-CSV with codes and labels (`format=csvfilewithlabels`) plus its structure (`references=all`). Together they are under 4 MB.

| File | Dataflow | Observations |
|---|---|---|
| `DF_PU.csv` | `DSD_PU@DF_PU`, Plastics Use - Estimations from 1990 to 2019 | 1,410 |
| `DF_PU_P.csv` | `DSD_PU_P@DF_PU_P`, Projections of Plastics Use | 2,226 |
| `DF_PW.csv` | `DSD_PW@DF_PW`, Plastic Waste - Estimations from 1990 to 2019 | 2,231 |
| `DF_PW_P.csv` | `DSD_PW_P@DF_PW_P`, Projections of Plastic Waste | 3,780 |
| `DF_PL.csv` | `DSD_PL@DF_PL`, Plastic Leakage - Estimations from 1990 to 2019 | 1,650 |
| `DF_PL_P.csv` | `DSD_PL_P@DF_PL_P`, Projections of Plastic Leakage | 4,032 |

The dataflows were found by listing all dataflows of `OECD.ENV.EEI`. The same agency also holds `_2019` snapshot flows and greenhouse-gas flows (`DF_GHG_PLC`, `DF_GHG_PLC_P`), which are not used. In the dataflow metadata OECD describes the data as estimates for the 15 regions of its ENV-Linkages model, "calculated as a function of plastics use (in volumes), following Geyer, Jambeck and Law (2017), using a methodology based on lifespan distributions"; its sources are the Outlook (and for the projections, Policy Scenarios to 2060, DOI 10.1787/aa1edf33-en), the ENV-Linkages model and Geyer, Jambeck and Law (2017). The waste dataflows' descriptions say so; every structure file carries the annotation `NonProductionDataflow = true`.

Fetching: OECD rate-limits (HTTP 429, sometimes 500) and answered Node's `fetch` with HTTP 500 for the larger files, where `curl` on the same URL returned 200; the script therefore calls `curl`, spaces requests 15 seconds apart and retries with back-off.

## What the build does

`scripts/build.mjs` reads the code columns by name and writes five tidy CSVs in `data/`, copying values unchanged. Computed values: the World rows of the historical estimates (OECD gives World only in the projection files and for use), summed over the 15 regions and marked `basis = sum of OECD regions`; `mismanaged_or_littered` for the historical rows (mismanaged plus littered); and the percentage share in `regions-2019.csv`. It stops if a structure id, unit, observation status or frequency changes, a key repeats, the number of regions is not 15, a World sum differs from OECD's own World figure (use, 2019 waste, baseline waste, 2019 stocks) or the polymer, application or type breakdowns do not add to the World total, or the fates do not add up to the total (Other Africa's missing incineration 2000-2018, where the other fates add to the total within rounding, is the one hand-checked exception).

## Terms of use

OECD's terms page (https://www.oecd.org/en/about/terms-conditions.html) answers scripts and a headless browser with HTTP 403 (a Cloudflare check) on 2026-12-04. It was read in the Internet Archive's snapshot of 2026-12-03 21:18 UTC (https://web.archive.org/web/20261203211859/https://www.oecd.org/en/about/terms-conditions.html); the page text is in `oecd-terms-and-conditions.txt`. The page says "Last updated on 1 July 2024". Section 3 (Data) is quoted in the README. OECD's CC BY 4.0 on that page applies to written content (section 1), not to data, so this package records the data terms themselves.
