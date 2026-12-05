In 2019 the world generated about 350 million tonnes of plastic waste. Only 9% was recycled and 22% was mismanaged or littered, and about 22 million tonnes leaked into the environment, 6 million of it into rivers, lakes and the sea (OECD estimates, with OECD projections to 2060).

## What stands out

- **Plastic use is up 3.5 times since 1990.** The world used 130 million tonnes of plastics in 1990 and 460 million in 2019. Plastic waste more than doubled between 2000 and 2019, from 156 to 353 million tonnes.
- **Landfill takes the largest share of plastic waste, and little is recycled.** Of the 353 million tonnes in 2019, 49% was landfilled, 22% mismanaged or littered, 19% incinerated and 9% recycled (15% was collected for recycling; sorting losses take the rest). In 2000 only 4% was recycled.
- **Mismanaged waste is concentrated.** China, Other Asia and Other Africa account for half of the 79 million tonnes of mismanaged or littered waste in 2019. In Other Africa it is 64% of the region's plastic waste; in the United States 4%.
- **About 22 million tonnes of plastic leaked into the environment in 2019**, 19 million of it macroplastics and 3 million microplastics. About 6 million tonnes entered rivers, lakes and the sea, and 2 million were carried into the ocean that year. OECD puts the accumulated stock at 30 million tonnes in the oceans and 109 million in rivers and lakes.
- **On current policy, 2060 looks much worse.** OECD's baseline has waste near 1,000 million tonnes and leakage doubling to 44 million tonnes. Under its Global Ambition scenario waste is about 680 million tonnes, 59% of it recycled, and leakage falls to 6 million (mostly microplastics).

## Data

OECD's Global Plastics Outlook model, in million tonnes, for the world and 15 regions (each file has the columns `region_code`, `region`, `year`, `scenario`, `basis`):

- `data/plastic-waste.csv`: waste by end-of-life fate: `total`, `recycled`, `incinerated`, `landfilled`, `mismanaged_or_littered` (and `mismanaged`, `littered` separately for the estimates) and `collected_for_recycling`.
- `data/plastic-leakage.csv`: leakage into the environment (`leakage_total`, `leakage_macro`, `leakage_micro` for projections; `leakage_mismanaged_littered_waste` for the estimates), and plastic in water: `leakage_to_water`, `transport_to_oceans`, `stock_rivers_lakes`, `stock_oceans`.
- `data/plastics-use.csv`: plastics use (`use`).
- `data/plastics-use-world-breakdown.csv`: world plastics use by polymer, by application and by primary or secondary plastic.
- `data/regions-2019.csv`: the 15 regions in 2019 side by side (a convenience table built from the files above).

`scenario` is `historical` (OECD estimates, 1990-2019), `baseline` (OECD's projection with no new policy, 2019-2060, every region) or `global-ambition` and `region-action` (OECD's two policy scenarios, 2019-2060, World only). `basis` is `OECD` for values copied from OECD and `sum of OECD regions` for the World rows of the historical estimates, which OECD publishes only by region.

The 15 regions are Canada, the United States, China and India (single countries) and eleven groups: European Union countries in OECD; Other OECD America; OECD Asia (Israel, Japan, Korea); Non-European Union countries in OECD Europe; European Union non-OECD countries; Other non-OECD Eurasia; Latin America; Middle East and North Africa; Other Africa; Australia and New Zealand; Other Asia. OECD's codelist (`archive/DF_PW-structure.xml`) lists the member countries where it defines them.

## Caveats

- **These are model estimates, not measurements.** OECD calculates waste from plastics use with a lifespan method following Geyer, Jambeck and Law (2017), then applies end-of-life shares by country. The estimates stop at 2019, before the pandemic, and OECD marks its dataflows as non-production in its metadata.
- **Regions, not countries.** Only Canada, the United States, China and India stand alone. Every other country sits inside a group, so a country-level ranking is not possible from this data.
- **The fates start in 2000.** Before 2000 OECD gives only plastics use, leakage into the environment and waste collected for recycling. Other Africa has no incineration figure for 2000-2018 (left blank; the other fates add up to the total within rounding, which implies about zero).
- **2019 appears twice.** The projection starts from a slightly revised 2019: for example World mismanaged or littered waste is 79.33 million tonnes in the estimates and 79.29 in the baseline, and macroplastic leakage 19.18 and 19.38. OECD's estimate file calls its leakage figure "total leakage to the environment" (from mismanaged and littered waste); its projection file splits leakage into macro and microplastics. OECD does not say the two measure the same thing, so they are kept in separate columns.
- **Mismanaged includes litter.** In the projections OECD's mismanaged value only adds up to the total if it includes littered waste, so `mismanaged_or_littered` is the like-for-like column.
- **Scenarios are not forecasts.** Baseline, Global Ambition and Region Action describe what would happen under stated policy assumptions; OECD gives only the baseline by region.
- **Recycled is after losses.** `recycled` is what ends up recycled; `collected_for_recycling` is the larger amount sent for recycling.

## Source and licence

OECD, Global Plastics Outlook ([DOI 10.1787/de747aef-en](https://doi.org/10.1787/de747aef-en)) and Global Plastics Outlook: Policy Scenarios to 2060 ([DOI 10.1787/aa1edf33-en](https://doi.org/10.1787/aa1edf33-en)), data from the OECD Data Explorer API (agency OECD.ENV.EEI, dataflows DSD_PW@DF_PW, DF_PW_P, DSD_PL@DF_PL, DF_PL_P, DSD_PU@DF_PU and DF_PU_P, all version 1.0), retrieved 2026-12-04 and 2026-12-05; see `archive/PROVENANCE.md`. The build reads the archived files in `archive/` and copies OECD's values unchanged, apart from the computed World rows and shares noted above.

Please cite: OECD (2022), Global Plastics Outlook, plastic waste, leakage and use (OECD Data Explorer, https://data-explorer.oecd.org/), DOI 10.1787/de747aef-en (accessed on 5 December 2026). This is DataHub's tidy compilation of OECD data; it is not an official OECD product.

Terms: OECD's Terms and Conditions (last updated 1 July 2024), section 3 on Data, say: "Except where additional restrictions apply as stated above, you can extract from, download, copy, adapt, print, distribute, share and embed Data for any purpose, even for commercial use. You must give appropriate credit to the OECD by using the citation associated with the relevant Data, or, if no specific citation is available, you must cite the source information using the following format: OECD (year), (dataset name),(data source) DOI or URL (accessed on (date)). When sharing or licensing work created using the Data, you agree to include the same acknowledgment requirement in any sub-licenses that you grant, along with the requirement that any further sub-licensees do the same." The same section warns that some data may be owned by third parties; OECD's metadata for these dataflows names its own Outlook, its ENV-Linkages model and Geyer, Jambeck and Law (2017) as sources and flags no restriction. These are OECD's data terms, not CC BY 4.0 (the CC BY 4.0 licence on that page covers most OECD written content published from 1 July 2024, subject to exceptions), so the datapackage records the terms themselves. Anyone reusing this compilation must pass on the same credit requirement.

The terms page (https://www.oecd.org/en/about/terms-conditions.html) answers scripts and headless browsers with HTTP 403 (a Cloudflare check). It was read in the Internet Archive's snapshot of 3 December 2026; the extracted text is in `archive/`.

## Upkeep

This dataset is updated when OECD publishes a new vintage of the Global Plastics Outlook data (the current one is from 2022, with estimates to 2019; no new release is announced). A GitHub Actions job (`update.yml`) re-fetches the six OECD dataflows on the 12th of each month. If the data changed, the rebuilt files go to a review branch with an issue, not straight to the main branch, because the figures quoted above and in the chart descriptions need updating and checking first. The job fails, and publishes nothing, if a download fails or the structure changes or the build's consistency checks fail. A test run on a GitHub runner on 5 December 2026 downloaded all six dataflows and found no change. The fetch script calls `curl` because OECD answers Node's built-in `fetch` with HTTP 500 on the larger files. The chart titles, descriptions and labels in `datapackage.json` are hand-written, so update them on each refresh.
