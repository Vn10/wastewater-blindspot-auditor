# Blindspot Auditor — America's Wastewater Early-Warning Network, Audited

**Where America's disease early-warning system holds, where it lapsed, and where it never existed.**

[![Live Site](https://img.shields.io/badge/Live_Site-GitHub_Pages-1f6ff2)](https://vn10.github.io/wastewater-blindspot-auditor/)
[![CDC Data](https://img.shields.io/badge/CDC_NWSS_Data-Through_2026--12--08-4f8a5b)](https://data.cdc.gov/d/j9g8-acpt)
[![Pathogens](https://img.shields.io/badge/Datasets_Merged-6_Pathogens-ff7a1a)](#public-data-sources)
[![Zero Dependencies](https://img.shields.io/badge/Pipeline-Python_3.8%2B_Stdlib-2b2208)](#2-refresh-the-data-pipeline)

**Explore the live app:**
[Overview](https://vn10.github.io/wastewater-blindspot-auditor/) ·
[Interactive Map](https://vn10.github.io/wastewater-blindspot-auditor/map.html) ·
[Houston (#1 Blind Spot)](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=48201) ·
[Ranked Blind Spots & CSV](https://vn10.github.io/wastewater-blindspot-auditor/rankings.html) ·
[Method & Caveats](https://vn10.github.io/wastewater-blindspot-auditor/method.html) ·
[Forecast](https://vn10.github.io/wastewater-blindspot-auditor/forecast.html) ·
[Slide Deck](https://vn10.github.io/wastewater-blindspot-auditor/slides/)

Built in 24 hours for the **Blind Spot Hackathon** (Dec 12–13, 2026) by **Varun Nadiveedi**, **Aarya Venkat**, and **Aditya Adhikari**.

---

## Contents

- [Why this exists](#why-this-exists)
- [Key findings (through 2026-12-08)](#key-findings-cdc-data-through-2026-12-08)
- [Top 5 blind spots](#top-5-ranked-blind-spots)
- [Site pages & features](#site-pages--features)
- [Quick start (local & pipeline)](#quick-start)
- [Methodology & public data sources](#methodology--data-sources)
- [What this tool can't see](#what-this-tool-cant-see-limitations)
- [Roadmap](#roadmap)
- [Repository structure](#repository-structure)
- [Team & AI-use disclosure](#team--ai-use-disclosure)

---

## Why this exists

Wastewater surveillance detects outbreaks—COVID-19, influenza A, RSV, measles, H5 bird flu, mpox—**days to weeks before people show up at clinics or emergency rooms**, even when people stop testing at home. During COVID, the U.S. built nearly 2,000 public sewage-testing sites across the country.

When the headlines moved on, **about a fifth fewer sites remained reporting than at the June 2023 peak** (`291` fewer sites by November 2026, down `19%`). Meanwhile, program funding has been repeatedly at risk—including a proposed cut from $125M to $25M (AP) and a September 30, 2026 supplemental-funding cliff (The Sick Times; ASM/NEHA letter).

**The blind spot:** CDC's public National Wastewater Surveillance System (NWSS) dashboard shows readings from sites that *still report*. It does not show you which sites went silent, which major metros dropped off, or which international airport hubs sit in counties with zero public wastewater coverage.

**Blindspot Auditor** audits the reporting network itself—using **100% real public federal data** (never synthetic numbers)—and refreshes automatically every morning via GitHub Actions.

---

## Key findings (CDC data through `2026-12-08`)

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
| **#1 ranked blind spot** | **[Harris County, TX](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=48201)** (Houston — `IAH`, `HOU`): **66 of 71** sites gone dark (`50` stopped in May 2026, `13` in Aug 2026), leaving **3.95M people** uncovered |

### Who stopped reporting

| Program | Active | Stale | Gone dark |
| --- | ---: | ---: | ---: |
| State & territory health departments | 968 | 22 | **571** |
| CDC contract: Biobot | 0 | 0 | **92** |
| CDC contract: Verily | 85 | 0 | **69** |
| WastewaterSCAN (Stanford/Emory) | 148 | 1 | **20** |

> In CDC's COVID-19 dataset (`j9g8-acpt`), CDC's **Verily** contractor network fell from **126 to 60 active sites in October 2026**, and CDC's **Biobot** contract is **100% dark** (`92` of `92`).

### Top 5 ranked blind spots

Ranked by `uncovered population × 2` for counties with a major passenger airport hub (click any county to inspect its sites on the live map):

| # | County (live map link) | Status | Sites (A / S / D) | Uncovered people | Last report | Airports |
| ---: | --- | --- | ---: | ---: | --- | --- |
| **1** | [Harris County, TX](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=48201) (Houston) | Active (22%) | 5 / 0 / **66** | **3,950,071** | 2026-11-09 | `IAH`, `HOU` |
| **2** | [Los Angeles County, CA](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=06037) | Active (77%) | 4 / 0 / 0 | 2,218,567 | 2026-12-08 | `LAX` |
| **3** | [Broward County, FL](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=12011) (Ft. Lauderdale) | **Gone dark** | 0 / 0 / **2** | **2,013,317** | 2025-06-24 | `FLL` |
| **4** | [Maricopa County, AZ](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=04013) (Phoenix) | Active (60%) | 15 / 0 / 2 | 1,870,298 | 2026-11-25 | `PHX` |
| **5** | [Hillsborough County, FL](https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=12057) (Tampa) | **Gone dark** | 0 / 0 / **1** | **1,574,115** | 2025-06-05 | `TPA` |

---

## Site pages & features

Blindspot Auditor is a **zero-build static 5-page web app** (responsive on desktop and phone, with a persistent **Dark mode** toggle):

1. **[Overview (`index.html`)](https://vn10.github.io/wastewater-blindspot-auditor/):** Plain-language headline stat tiles ("In figures.") and the **"After the headlines."** monthly reporting timeline (2020–Nov 2026).
2. **[Map (`map.html`)](https://vn10.github.io/wastewater-blindspot-auditor/map.html):** Interactive D3 + `us-atlas` county map with all 51 major passenger airport hubs marked (red ring = zero active monitoring), autocomplete **Find a county** search, live **Stale after** (default 30d) and **Gone dark after** (default 60d) thresholds, state/status/airport filters, per-county **Details panel** (every site's program, status, pathogens, population served, first/last report, days silent), and shareable deep links (`map.html#county=48201`, with automatic redirect from legacy `/#county=48201` links) + **Copy link** button. Cleanly handles post-2022 Connecticut planning regions and Alaska Chugach/Copper River crosswalks (zero grey counties).
3. **[Blind spots (`rankings.html`)](https://vn10.github.io/wastewater-blindspot-auditor/rankings.html):** Ranked blind-spot table with filters, **Who stopped reporting** (by program), **When they went dark** (by last-report year), and a one-click **Download CSV** button exporting the exact filtered view nationwide or per state.
4. **[Method (`method.html`)](https://vn10.github.io/wastewater-blindspot-auditor/method.html):** Step-by-step audit method, explicit **"What this can't see."** caveats, clickable federal data citations, and our **[How we built it (`#built`)](https://vn10.github.io/wastewater-blindspot-auditor/method.html#built)** AI-use disclosure.
5. **[Forecast (`forecast.html`)](https://vn10.github.io/wastewater-blindspot-auditor/forecast.html):** "Where it's spreading." A random-forest forecast of each county's wastewater virus level **two weeks ahead** for COVID-19, influenza A and RSV, including **estimates for counties with no testing** (from counties within 250 km). Shows predicted level or rising/falling on a map, the biggest expected rises, untested counties likely to be high, and the model's out-of-sample scores with bootstrap 95% confidence intervals. See [Forecast model](#forecast-model).
6. **Permanent Daily Watchdog (`.github/workflows/refresh-data.yml`):** Runs every day at `11:17 UTC` (and on manual workflow dispatch) to pull fresh CDC data and commit updated `data/audit_data.json` + `data/blind_spots.csv` (and the forecast, `data/spread.json`) automatically at $0/month.

---

## Quick start

### 1. Run the site locally

Because browsers block `fetch()` over `file://`, serve the repo root over HTTP:

```bash
# macOS / Linux
python3 -m http.server 8000

# Windows (PowerShell / Command Prompt)
python -m http.server 8000
```

Then open:
- Main app: `http://localhost:8000/`
- Slide deck: `http://localhost:8000/slides/` *(Arrow keys / Space to navigate, `N` for speaker notes, `T` for 2:00 rehearsal timer, `D` for dark mode, `Ctrl+P` to export PDF)*

### 2. Refresh the data pipeline

Requires **Python 3.8+** only (standard library — no `pip install`, no API keys; takes ~1 minute):

```bash
python3 scripts/fetch_cdc_data.py
```

Optional flags:

```bash
# Custom heartbeat cutoffs
python3 scripts/fetch_cdc_data.py --stale-days 21 --dark-days 90

# Audit a single CDC dataset (e.g. Influenza A only; default merges all 6)
python3 scripts/fetch_cdc_data.py --dataset ymmh-divb
```

Outputs:
- `data/audit_data.json` — summary stats, per-county coverage & scores, and per-site metadata powering all 4 web pages
- `data/blind_spots.csv` — nationwide ranked blind-spot CSV export

### 3. Run pipeline self-checks

```bash
cd scripts && python3 test_build_sites.py
```

### 4. Run the forecast (optional)

Needs `numpy` and `scikit-learn`; takes about 2 minutes on a laptop. Run the pipeline first.

```bash
pip install -r scripts/requirements-forecast.txt
python3 scripts/forecast_spread.py            # writes data/spread.json
cd scripts && python3 test_forecast_spread.py # self-check
```

---

## Methodology & data sources

### Heartbeat definitions

Days since last report are measured from the **newest sample date anywhere in the CDC dataset** (not wall-clock "today") so routine CDC publication lag never makes healthy sites look late.

- **Active:** Reported for *any* of the 6 public CDC pathogens within **30 days** of the reference date.
- **Stale:** Last report **30–60 days** before the reference date.
- **Gone dark:** No report for **more than 60 days**.
- **No site in CDC data:** County has never appeared in CDC's public NWSS site-level data.

### Risk score

```text
risk_score = uncovered_population × (2 if county has a major airport hub else 1)
```

### Forecast model

`scripts/forecast_spread.py` predicts each county's CDC **Wastewater Viral Activity Level** (WVAL, dataset [`atcp-73re`](https://data.cdc.gov/d/atcp-73re), weekly since 2022 at ~1,800 sites) **two weeks ahead** for COVID-19, influenza A and RSV, with two random forests:

- **Counties with testing:** the county's own last four weeks, plus the population-weighted levels and trends of counties within 250 km, its state and the nation, and the season.
- **Counties without testing:** the same, minus anything from the county itself.

**Validation, on weeks it never trained on** (trained on target weeks before 2025-07-01, tested 2025-07-01 to 2026-12-05). 95% confidence intervals come from a **cluster bootstrap**: resample whole counties 1,000 times and recompute each score.

| Model | Compared with | Result | 95% CI | Clearly better? |
|---|---|---|---|---|
| Counties with testing | "same level as this week" | error 6.0% smaller | 5.2% to 6.7% | Yes, a small but real margin |
| Counties with testing | (direction of change) | rising/falling right 75.9% | 75.6% to 76.3% | |
| Counties without testing (held-out counties, own data hidden) | average of counties within 250 km | error 1.8% smaller | −0.1% to 3.6% | **No:** about as good as the neighbor average |

We report the second result as it is: for untested counties, the model's estimate is no clearly better than averaging the neighbors. Ranges shown on the site are 90% intervals from test-period errors (split-conformal). The forecast is of wastewater virus levels, not cases or hospital use.

### Public data sources

- **CDC NWSS (6 per-site public datasets on `data.cdc.gov`):**
  - [COVID-19 (`j9g8-acpt`)](https://data.cdc.gov/d/j9g8-acpt)
  - [Influenza A (`ymmh-divb`)](https://data.cdc.gov/d/ymmh-divb)
  - [RSV (`45cq-cw4i`)](https://data.cdc.gov/d/45cq-cw4i)
  - [Measles (`akvg-8vrb`)](https://data.cdc.gov/d/akvg-8vrb)
  - [H5 bird flu (`mtpu-urpp`)](https://data.cdc.gov/d/mtpu-urpp)
  - [Mpox (`xpxn-rzgz`)](https://data.cdc.gov/d/xpxn-rzgz)
- **Population:** U.S. Census Bureau County Population Estimates (`co-est` 2025 alldata CSV, no API key required).
- **Airports:** `data/major_airports.json` — 51 FAA large hubs and selected major medium international gateways checked against FAA CY2025 enplanement data.

---

## What this tool can't see (Limitations)

An audit tool should be explicit about its own blind spots:

1. **Public CDC data only:** States, municipalities, universities, or private programs that test wastewater without reporting to CDC's public NWSS datasets are invisible here.
2. **Pathogen coverage:** A site counts as reporting if it sent a sample for *any* of the 6 public per-site CDC datasets (COVID-19, Influenza A, RSV, Measles, H5 bird flu, Mpox). **Polio and norovirus have no public site-level CDC data.**
3. **Population served is an estimate:** Each site uses its largest reported population served (avoiding artifacts where CDC re-reports a major plant at a tiny fraction of its true size). Overlapping sewersheds can double-count people (counties are capped at 100% coverage), and multi-county sewersheds are split proportionally by county population.
4. **Airport matching is county-level:** Airports are mapped to the county (or counties) they sit in rather than the exact wastewater treatment plant serving the terminal.
5. **Boundary & territory caveats:** Connecticut sites are crosswalked from pre-2022 counties to 2022 planning regions (approximated); U.S. territories without Census county estimates (e.g., Guam, U.S. Virgin Islands) are excluded.
6. **Network audit, not lab testing:** This tool audits public reporting continuity—it does not measure pathogen levels directly.

---

## Roadmap

- **Shipped instead:** the two-week spread forecast above, which answers "where is it spreading, including where nobody is testing?"
- **90-day "which active sites go dark next" model (`docs/forecast-spec.md`):** Specced, not built. It would flag active sites likely to go silent, with the same time-split validation and a rule that ML ships only if it beats simple baselines.
- **Better untested-county estimates:** add travel links (airports, commuting) to the neighbors-only model, which doesn't yet beat a simple neighbor average.

---

## Repository structure

```text
.
├── index.html                        # Overview page (hero, headline figures, timeline)
├── map.html                          # Interactive county map, search, filters, site details
├── rankings.html                     # Ranked blind spots, program/year breakdowns, CSV export
├── method.html                       # Methodology, caveats, citations, AI-use disclosure (#built)
├── forecast.html / forecast.js       # Two-week county virus forecast page
├── app.js                            # Shared page logic, live threshold recomputation, dark mode
├── style.css                         # Kickoff-deck visual language + dark mode tokens
├── scripts/
│   ├── fetch_cdc_data.py             # Zero-dependency Python CDC + Census + airport pipeline
│   ├── test_build_sites.py           # Pipeline unit & repeatability self-checks
│   ├── forecast_spread.py            # Random-forest two-week spread forecast + bootstrap validation
│   ├── test_forecast_spread.py       # Forecast feature/target self-check
│   └── requirements-forecast.txt     # numpy + scikit-learn (forecast only)
├── data/
│   ├── audit_data.json               # Generated county + site dataset for the web app
│   ├── blind_spots.csv               # Generated nationwide ranked blind-spot export
│   ├── major_airports.json           # 51 FAA large/medium hubs mapped to county FIPS
│   └── spread.json                   # Generated two-week forecast + validation scores
├── docs/
│   └── forecast-spec.md              # Spec for the (unbuilt) 90-day "which sites go dark next" model
├── .github/workflows/
│   └── refresh-data.yml              # Daily automated data refresh ("permanent watchdog")
├── DEMO.md                           # Timed 2-minute judge script, bookmarks & Q&A cheat sheet
├── slides/
│   ├── index.html                    # Interactive 7-slide deck (kickoff-deck style + timer)
│   └── slides.md                     # Markdown mirror + speaker notes for Google Slides / Marp
├── AGENTS.md                         # Team architecture, lane ownership & data contract
└── TEAM_LOG.md                       # Async engineering log across human + AI teammates
```

---

## Team & AI-use disclosure

- **Varun Nadiveedi** — Lead, Product Pitch, QA & Deploy
- **Aarya Venkat** — Frontend (`index.html`, `map.html`, `rankings.html`, `method.html`, `app.js`, `style.css`)
- **Aditya Adhikari** — Data Pipeline, Audit & Design (`scripts/`, `data/`, `docs/forecast-spec.md`)
- **Docs & Demo** — `README.md`, `DEMO.md`, `slides/`

**AI-use disclosure (also on [`method.html#built`](https://vn10.github.io/wastewater-blindspot-auditor/method.html#built)):** We used **Claude** (Anthropic) and **Gemini** (Google) as coding and writing assistants. They wrote much of the data pipeline and site under our direction, sanity-checked numbers against CDC's published figures, and drafted documentation and demo materials. Our team chose the problem, made the design and methodology decisions, and reviewed all outputs. The complete commit and collaboration history is public in this repository and `TEAM_LOG.md`.
