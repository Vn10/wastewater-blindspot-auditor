# Undercurrent — U.S. Wastewater Surveillance Coverage Auditor

**A live audit of America's public wastewater early-warning network: where coverage holds, where sites went dark, and which communities are left unwatched.**

[![Live Site](https://img.shields.io/badge/Live_Site-GitHub_Pages-0071e3)](https://vn10.github.io/wastewater-blindspot-auditor/)
[![CDC Data](https://img.shields.io/badge/CDC_NWSS_Data-Through_2026--12--08-248a3d)](https://data.cdc.gov/d/j9g8-acpt)
[![Pathogens](https://img.shields.io/badge/Datasets_Merged-6_Pathogens-ff7a1a)](#methodology--public-data-sources)
[![Zero Dependencies](https://img.shields.io/badge/Pipeline-Python_3.8%2B_Stdlib-1d1d1f)](#2-refresh-the-data-pipeline)

**Explore the live app:**
[Home / Overview](https://vn10.github.io/wastewater-blindspot-auditor/) ·
[Interactive Map](https://vn10.github.io/wastewater-blindspot-auditor/map.html) ·
[Houston (#1 Gap)](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=48201) ·
[Coverage Gaps & CSV](https://vn10.github.io/wastewater-blindspot-auditor/rankings.html) ·
[Budget Planner](https://vn10.github.io/wastewater-blindspot-auditor/budget.html) ·
[Two-Week Forecast](https://vn10.github.io/wastewater-blindspot-auditor/forecast.html) ·
[Method](https://vn10.github.io/wastewater-blindspot-auditor/method.html) ·
[Slides](https://vn10.github.io/wastewater-blindspot-auditor/slides/)

Built by **Varun Nadiveedi**, **Aarya Venkat**, and **Aditya Adhikari**.

---

## Importance — Why wastewater surveillance matters

Sewage is a giant smoke detector for outbreaks. When a virus—COVID-19, influenza A, RSV, measles, H5 bird flu, or mpox—begins spreading in a community, it shows up in wastewater **days to weeks before people feel sick enough to visit a clinic or ER**. Instead of testing 100,000 individuals one by one, a single water sample from a city's treatment plant tells you whether an outbreak is growing across the whole metro, even when people stop testing at home.

If the next major outbreak arrives through an unmonitored international airport or takes hold in a county whose testing site went quiet months ago, public health officials won't notice until hospitals are already filling up.

## Neglectedness — Nobody can easily see where the batteries died

During COVID, the U.S. built nearly 2,000 public sewage-testing sites. Once the headlines faded, **about a fifth fewer sites remained reporting than at the June 2023 peak** (`291` fewer sites by November 2026, down `19%`). Meanwhile, program funding has faced repeated threats, including a proposed cut from $125M to $25M (AP) and a September 30, 2026 supplemental-funding cliff (The Sick Times; ASM/NEHA letter).

**What was missing:** CDC's official National Wastewater Surveillance System (NWSS) dashboard only displays viral levels from sites that are *actively reporting*. If a site quietly goes offline—or if a major county with an international airport has zero public monitoring—the map simply skips over it. Today, finding out where surveillance dropped off forces journalists and researchers to manually email dozens of state health departments.

## Tractability — Making every gap visible and actionable

**Undercurrent** reads 100% real, public federal records directly—zero synthetic numbers—and turns them into a live, permanent watchdog:

- **Checks every site's heartbeat** across all 6 public CDC per-site pathogen datasets: **Active** (≤30d), **Stale** (30–60d), **Gone dark** (>60d), or **No CDC site**.
- **Helps tight budgets go further:** Ranks every county by uncovered population, doubled for counties with major passenger airports (51 FAA hubs), showing officials the exact counties where one new site protects the most people per dollar.
- **Creates instant public accountability:** Anyone—a reporter, student, or local health officer—can search any county, copy a shareable deep link (`map.html#county=48201`), or click **Download CSV** for their state or nationwide.
- **Runs automatically at $0/month:** A daily GitHub Actions workflow (`refresh-data.yml`) re-runs the pipeline every morning so the map catches the next site the moment it goes quiet.

---

## Verified findings (CDC data through `2026-12-08`)

Merging all **6 public per-site CDC NWSS datasets** (COVID-19, Influenza A, RSV, Measles, H5 bird flu, Mpox):

| Metric | Verified value |
| --- | --- |
| **US population covered by an active site** | **41.6%** (`142.2M` of `341.8M`) — **58.4%** (`~199.6M`) have no active public coverage *(even by CDC's own ~147M / ~43% press figure, under half of Americans are covered)* |
| **Trend vs. June 2023 peak** | **291 fewer sites** reporting in Nov 2026 than at the June 2023 peak (**19% down** — about a fifth fewer sites) |
| **Total sites ever in CDC public data** | **1,976** (`1,201` active · `23` stale · **`752` gone dark**) |
| **Sites that went dark in 2025–2026** | **377 of 752 (50.1%)** (`218` in 2025, `159` in 2026) |
| **Counties with never a CDC site** | **2,028 of 3,144** (plus **293** counties that have gone completely dark) |
| **Large counties (500k+ people) with no active site** | **18 of 150** |
| **Major airport hubs in counties with no active site** | **7 of 51:** `BNA`, `CVG`, `FLL`, `MSY`, `OGG`, `RSW`, `TPA` |
| **#1 ranked coverage gap** | **[Harris County, TX](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=48201)** (Houston — `IAH`, `HOU`): **66 of 71** sites gone dark (`50` stopped in May 2026, `13` in Aug 2026), leaving **3.95M people** uncovered |

### Who stopped reporting

| Program | Active | Stale | Gone dark |
| --- | ---: | ---: | ---: |
| State & territory health departments | 968 | 22 | **571** |
| CDC contract: Biobot | 0 | 0 | **92** |
| CDC contract: Verily | 85 | 0 | **69** |
| WastewaterSCAN (Stanford/Emory) | 148 | 1 | **20** |

> In CDC's COVID-19 dataset (`j9g8-acpt`), CDC's **Verily** contractor network fell from **126 to 60 active sites in October 2026**, and CDC's **Biobot** contract is **100% dark** (`92` of `92`).

### Top 5 ranked coverage gaps

Ranked by `uncovered_population × 2` for counties with a major passenger airport hub:

| # | County (live map link) | Status | Sites (A / S / D) | Uncovered people | Last report | Airports |
| ---: | --- | --- | ---: | ---: | --- | --- |
| **1** | [Harris County, TX](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=48201) (Houston) | Active (22%) | 5 / 0 / **66** | **3,950,071** | 2026-11-09 | `IAH`, `HOU` |
| **2** | [Los Angeles County, CA](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=06037) | Active (77%) | 4 / 0 / 0 | 2,218,567 | 2026-12-08 | `LAX` |
| **3** | [Broward County, FL](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=12011) (Ft. Lauderdale) | **Gone dark** | 0 / 0 / **2** | **2,013,317** | 2025-06-24 | `FLL` |
| **4** | [Maricopa County, AZ](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=04013) (Phoenix) | Active (60%) | 15 / 0 / 2 | 1,870,298 | 2026-11-25 | `PHX` |
| **5** | [Hillsborough County, FL](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=12057) (Tampa) | **Gone dark** | 0 / 0 / **1** | **1,574,115** | 2025-06-05 | `TPA` |

---

## Site pages & features

1. **[Home / Overview (`index.html`)](https://vn10.github.io/wastewater-blindspot-auditor/):** Apple-style product landing page with live headline figures, the **"After the headlines"** monthly reporting chart, 6-card feature bento, dark coverage-gap waffle & Houston spotlight, dark mode, and scroll-phased reveals.
2. **[Map (`map.html`)](https://vn10.github.io/wastewater-blindspot-auditor/map.html):** Interactive D3 + `us-atlas` county map with **click-to-zoom on counties and states** (smooth fly-to animation + state outline + overlaid county card showing a **"Tests for"** breakdown across all 6 pathogens), 51 major airport hubs, **live Pathogen selector** (All 6, COVID-19, Influenza A, RSV, H5 bird flu, Measles, Mpox), autocomplete county search, live 30/60-day threshold controls, per-county site details panel, and shareable deep links (`map.html#county=48201`, `map.html#state=Texas`, `map.html#pathogen=H5+bird+flu`). Handles post-2022 Connecticut planning regions and Alaska Chugach/Copper River crosswalks (zero grey counties).
3. **[Coverage gaps (`rankings.html`)](https://vn10.github.io/wastewater-blindspot-auditor/rankings.html):** Ranked county table, **Who stopped reporting** and **When they went dark** breakdowns, and one-click **Download CSV** for the active filter.
4. **[Budget Planner (`budget.html`)](https://vn10.github.io/wastewater-blindspot-auditor/budget.html):** Interactive allocation simulator—pick `1` to `50` new or revived sites, choose a strategy (*Airport-weighted risk*, *Max people covered*, *Revive gone-dark sites first*, or *Zero-coverage counties only*), filter by state or pathogen, watch the diminishing-returns curve update live, and export a ready-to-share allocation CSV or deep link.
4. **[Two-Week Forecast (`forecast.html`)](https://vn10.github.io/wastewater-blindspot-auditor/forecast.html):** Random-forest forecast of each county's CDC wastewater viral activity level (WVAL, dataset `atcp-73re`) two weeks ahead for COVID-19, flu A, and RSV; untested counties are estimated from neighbors within 250 km. Validated on held-out weeks after `2025-07-01` (1,000× county-cluster bootstrap CIs): **6% lower error** than "same as now" on tested counties (95% CI 5.2–6.7%, direction right **76%** of the time); for untested counties only **1.8%** better than the neighbor average (CI −0.1 to 3.6%), so **not clearly better** — and the page states that openly.
5. **[Method (`method.html`)](https://vn10.github.io/wastewater-blindspot-auditor/method.html):** Step-by-step audit method, interactive **Starchart AI visual walkthroughs** ([`method.html#visual`](https://vn10.github.io/wastewater-blindspot-auditor/method.html#visual): risk score, random forest, bootstrap), explicit limitations, data citations, and AI-use disclosure (`#built`).
6. **Daily Watchdog (`.github/workflows/refresh-data.yml`):** Automated daily cron at `11:17 UTC` refreshing `data/audit_data.json`, `data/blind_spots.csv`, and `data/spread.json`.

---

## Quick start

### 1. Run the site locally

```bash
# macOS / Linux
python3 -m http.server 8000

# Windows (PowerShell / Command Prompt)
python -m http.server 8000
```

Open `http://localhost:8000/` (or `/map.html`, `/rankings.html`, `/forecast.html`, `/method.html`, `/slides/`).

### 2. Refresh the data pipeline

Requires **Python 3.8+** standard library only (no `pip install`, no API keys; ~1 minute):

```bash
python3 scripts/fetch_cdc_data.py
python3 scripts/fetch_cdc_data.py --stale-days 21 --dark-days 90
python3 scripts/fetch_cdc_data.py --dataset ymmh-divb   # Influenza A only (default merges all 6)
```

### 3. Run pipeline self-checks

```bash
cd scripts && python3 test_build_sites.py
cd scripts && python3 test_forecast_spread.py   # requires numpy
```

---

## Methodology & public data sources

- **Reference clock:** Days silent are measured from the **newest sample date anywhere in the CDC dataset** (`2026-12-08`), not wall-clock "today", so normal CDC reporting lag never flags healthy sites as stale.
- **Risk score:** `uncovered_population × (2 if county has a major airport hub else 1)`
- **CDC NWSS (6 per-site public datasets on `data.cdc.gov`):**
  - [COVID-19 (`j9g8-acpt`)](https://data.cdc.gov/d/j9g8-acpt) · [Influenza A (`ymmh-divb`)](https://data.cdc.gov/d/ymmh-divb) · [RSV (`45cq-cw4i`)](https://data.cdc.gov/d/45cq-cw4i) · [Measles (`akvg-8vrb`)](https://data.cdc.gov/d/akvg-8vrb) · [H5 bird flu (`mtpu-urpp`)](https://data.cdc.gov/d/mtpu-urpp) · [Mpox (`xpxn-rzgz`)](https://data.cdc.gov/d/xpxn-rzgz)
  - Plus [CDC WVAL (`atcp-73re`)](https://data.cdc.gov/d/atcp-73re) for the two-week forecast.
- **Population:** U.S. Census Bureau 2025 county population estimates (`co-est` alldata CSV, no API key).
- **Airports:** `data/major_airports.json` — 51 FAA large hubs and selected busy medium international gateways checked against FAA CY2025 enplanement data.

---

## Honesty & limitations — What this tool can't see

1. **Public CDC data only:** States, cities, universities, or private labs that test wastewater without reporting to CDC's public NWSS datasets are invisible here.
2. **Pathogen coverage:** Covers all 6 public per-site CDC datasets (COVID-19, Influenza A, RSV, Measles, H5 bird flu, Mpox). **Polio and norovirus have no public site-level CDC data.**
3. **Population served is an estimate:** Uses each site's largest reported population served (preventing drops where CDC re-reports a plant at a fraction of its size). Overlapping sewersheds can double-count people (counties are capped at 100% coverage), and multi-county sewersheds are split by county population.
4. **Airport matching is county-level:** Airports are mapped to their county rather than the specific treatment plant serving the terminal.
5. **Boundary & territory caveats:** Connecticut sites are crosswalked from legacy counties to 2022 planning regions; territories without Census county estimates (e.g., Guam, U.S. Virgin Islands) are excluded.
6. **Network audit, not lab testing:** This tool audits public reporting continuity—it does not test water samples itself.
7. **Forecast honesty:** Our two-week WVAL forecast beats the naive baseline by a small but real margin on tested counties (6% lower error) and is *not* clearly better than a neighbor average on untested counties—and `forecast.html` says so upfront.

---

## Repository structure

```text
.
├── index.html                        # Apple-style product landing & overview page (live CDC data)
├── map.html                          # Interactive county map, search, filters, site details
├── rankings.html                     # Ranked coverage gaps, program/year breakdowns, CSV export
├── forecast.html / forecast.js       # Two-week county WVAL forecast page
├── method.html                       # Methodology, caveats, citations, AI-use disclosure (#built)
├── app.js / style.css / motion.js    # Shared page logic, Apple design tokens, scroll-phase reveals
├── slides/                           # 7-slide HTML presentation (with 1:50 timer) + Markdown mirror
├── scripts/
│   ├── fetch_cdc_data.py             # Zero-dependency Python CDC + Census + airport pipeline
│   ├── forecast_spread.py            # Random-forest WVAL forecast
│   ├── test_build_sites.py           # Audit pipeline self-checks
│   └── test_forecast_spread.py       # Forecast validation self-checks
├── data/
│   ├── audit_data.json               # Generated county + site dataset
│   ├── blind_spots.csv               # Generated nationwide ranked CSV export
│   ├── spread.json                   # Generated two-week county forecast
│   └── major_airports.json           # 51 FAA large/medium hubs mapped to county FIPS
├── docs/forecast-spec.md             # Stretch-goal spec: 90-day "which sites go dark next" model
├── .github/workflows/refresh-data.yml# Daily automated data refresh ("permanent watchdog")
├── DEMO.md                           # Hard 1:50 demo video script & Judge Q&A cheat sheet
├── AI_USAGE.md                       # Transparent AI-use disclosure
├── SUBMISSION.md                     # Ready-to-paste key-phrase connection & <2,000-char blurb
├── AGENTS.md                         # Team architecture, lane ownership & data contract
└── TEAM_LOG.md                       # Async engineering log
```

---

## Team & AI-use disclosure

- **Varun Nadiveedi** — Lead, Product Pitch, QA & Deploy
- **Aarya Venkat** — Frontend (`index.html`, `map.html`, `rankings.html`, `method.html`, `app.js`, `style.css`)
- **Aditya Adhikari** — Data Pipeline, Forecast & Audit (`scripts/`, `data/`, `forecast.html`, `docs/forecast-spec.md`)
- **Docs & Demo** — [README.md](README.md), [DEMO.md](DEMO.md), [AI_USAGE.md](AI_USAGE.md), [SUBMISSION.md](SUBMISSION.md), [slides/](slides/)

See [AI_USAGE.md](AI_USAGE.md) and [`method.html#built`](https://vn10.github.io/wastewater-blindspot-auditor/method.html#built) for our full AI-use disclosure.
