# Undercurrent — Slide Deck (Markdown + Speaker Notes)

> Tip: Open `slides/index.html` (or https://vn10.github.io/wastewater-blindspot-auditor/slides/) in any browser to present directly: Arrow keys / Space to advance, `N` for speaker notes, `T` for the built-in `1:50` rehearsal countdown timer (`R` to reset), `G` for slide jumper, `D` for dark mode, `Ctrl+P` / `Cmd+P` to export PDF.

---

## Slide 1: Undercurrent — America's Early-Warning Network, Audited.

- Where U.S. wastewater surveillance holds, where it lapsed, and where it never existed — built from **100% real public federal data**, refreshed automatically every morning.
- **CDC's dashboard shows readings from sites that still report.** We built the audit that reveals the sites that went silent—and the communities left uncovered.
- **Team:** Varun Nadiveedi · Aarya Venkat · Aditya Adhikari
- **Data:** CDC NWSS (6 public datasets through `2026-12-08`) · U.S. Census (2025 estimates) · FAA CY2025 hubs

**Speaker Notes (0:00–0:15):**
Open with the smoke-detector hook: sewage testing spots COVID, flu, RSV, measles, and bird flu days to weeks before ERs. During COVID we built nearly 2,000 sites—then the headlines moved on.

---

## Slide 2: Nobody Can See Where the Batteries Died.

**Why wastewater matters**
- Detects **COVID-19, flu A, RSV, measles, H5 bird flu, and mpox** days to weeks before clinic visits or ER spikes.
- Works even when people stop testing at home.
- Post-COVID, the U.S. built nearly **2,000** public NWSS sampling sites nationwide.

**Why coverage gaps stay hidden**
- **About a fifth fewer sites** are reporting now than at the June 2023 peak (**291 fewer sites** by Nov 2026, down 19%).
- Funding has been repeatedly at risk: a proposed cut from **$125M to $25M** (AP) and a **Sept 30, 2026** supplemental-funding cliff (The Sick Times; ASM/NEHA letter).
- CDC's public dashboard only displays active readings, making silence invisible.

**Our approach:** Audit every site's heartbeat—**Active** (≤30d), **Stale** (30–60d), **Gone dark** (>60d), or **No CDC site**—and rank gaps by uncovered population weighted 2× for major airport hubs.

**Speaker Notes (0:15–0:30):**
Lead with the "After the headlines" trend ("about a fifth fewer sites reporting than at the June 2023 peak", keeping it distinct from funding claims), then cite the funding risks ($125M -> $25M proposed cut per AP; Sept 30, 2026 cliff).

---

## Slide 3: In Figures. (CDC Data Through `2026-12-08`)

- **58.4% of Americans (~199.6M)** live where no active public CDC site is watching (**41.6%** covered; even CDC's ~147M / ~43% press count is under half).
- **752 of 1,976 sites** have gone dark (silent 60+ days); `1,201` active · `23` stale.
- **2,028 of 3,144 counties** have never had a public CDC site (+ **293** counties gone dark).
- **18 of 150** large counties (500,000+ residents) have **zero** active sites.
- **7 of 51** major airport hubs sit in counties with zero active sites: **`BNA`, `CVG`, `FLL`, `MSY`, `OGG`, `RSW`, `TPA`**.
- **6 pathogens merged per site** (COVID-19, flu A, RSV, measles, H5 bird flu, mpox) so no active site is miscounted.

**Speaker Notes (0:30–0:50):**
Walk through the headline figures slowly. Emphasize: even by CDC's own press count (~147M / ~43%), under half of Americans are covered. Call out the 7 uncovered major airport hubs.

---

## Slide 4: Who Stopped Reporting — And When.

### By program
| Program | Active | Stale | Gone dark |
| --- | ---: | ---: | ---: |
| State & territory health departments | 968 | 22 | **571** |
| CDC contract: Biobot | 0 | 0 | **92** |
| CDC contract: Verily | 85 | 0 | **69** |
| WastewaterSCAN (Stanford/Emory) | 148 | 1 | **20** |

### Gone-dark sites by last report year
- 2020: `5` · 2021: `36` · 2022: `56` · 2023: `156` · 2024: `122` · **2025: `218`** · **2026: `159`**

**Key takeaways**
- **377 of 752 dark sites (50.1%)** went quiet in just **2025–2026**.
- CDC's **Biobot** contract is **100% dark** (92/92).
- CDC's **Verily** contractor network dropped from **126 to 60 active sites in October 2026** (`j9g8-acpt`).

**Speaker Notes (0:50–1:05):**
Point to both accountability visuals on `rankings.html`. Highlight Biobot (100% dark), Verily's Oct 2026 drop, and the fact that over half of all silent sites went dark in 2025–2026.

---

## Slide 5: Top 5 Coverage Gaps.
*Risk Score = Uncovered Population × 2 for counties with a major airport hub*

| # | County | Status | Sites (A/S/D) | Uncovered | Last report | Airports |
| ---: | --- | --- | ---: | ---: | --- | --- |
| **1** | **Harris County, TX** (Houston) | Active (22%) | 5 / 0 / **66** | **3,950,071** | 2026-11-09 | `IAH`, `HOU` |
| **2** | Los Angeles County, CA | Active (77%) | 4 / 0 / 0 | 2,218,567 | 2026-12-08 | `LAX` |
| **3** | **Broward County, FL** (Ft. Lauderdale) | **Gone dark** | 0 / 0 / **2** | **2,013,317** | 2025-06-24 | `FLL` |
| **4** | Maricopa County, AZ (Phoenix) | Active (60%) | 15 / 0 / 2 | 1,870,298 | 2026-11-25 | `PHX` |
| **5** | **Hillsborough County, FL** (Tampa) | **Gone dark** | 0 / 0 / **1** | **1,574,115** | 2025-06-05 | `TPA` |

- **Houston (#1):** 50 of Harris County's sites stopped in **May 2026** (plus 13 more in August 2026), leaving 3.95M residents and two major airports mostly blind (`map.html#county=48201`).
- **Florida hubs (#3 & #5):** Broward (`FLL`) and Hillsborough (`TPA`) went **100% dark in June 2025**—3.6M residents with zero public coverage.

**Speaker Notes (1:05–1:25):**
Spotlight Houston (#1) and Florida's FLL/TPA (#3 and #5), then click straight into the live map (`map.html#county=48201`) and ranked CSV export (`rankings.html`).

---

## Slide 6: Zero Servers. Refreshed Every Morning.

1. **Public Federal Data:** 6 CDC NWSS datasets + Census 2025 population CSV + 51 FAA CY2025 airport hubs.
2. **Stdlib Pipeline (`scripts/fetch_cdc_data.py`):** Python 3.8+ standard library only; handles reporting lag, max sewershed size, and CT/AK 2022 FIPS crosswalks.
3. **Daily Watchdog (`.github/workflows/refresh-data.yml`):** Runs daily at 11:17 UTC and commits fresh JSON + CSV + forecast updates automatically.
4. **Static Web App (GitHub Pages):** Overview (`index.html`), Map + 6-Pathogen Selector (`map.html`), Coverage Gaps & CSV (`rankings.html`), Budget Planner (`budget.html`), Two-Week Forecast (`forecast.html`), Method (`method.html`) + Dark mode.

**Live demo links:**
- Overview: https://vn10.github.io/wastewater-blindspot-auditor/
- Houston on Map: https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=48201
- H5 Bird Flu Map: https://vn10.github.io/wastewater-blindspot-auditor/map.html#pathogen=H5+bird+flu
- Budget Planner (10-site revive): https://vn10.github.io/wastewater-blindspot-auditor/budget.html#sites=10&mode=revive
- Coverage Gaps & CSV: https://vn10.github.io/wastewater-blindspot-auditor/rankings.html
- Two-Week Forecast: https://vn10.github.io/wastewater-blindspot-auditor/forecast.html
- Method: https://vn10.github.io/wastewater-blindspot-auditor/method.html

**Speaker Notes (1:25–1:35):**
Show the $0/month architecture and click straight into the live app.

---

## Slide 7: An Audit Tool Should State Its Own Limits.

**Explicit limitations (shown on `method.html`)**
- **CDC public data only:** Local, university, or state programs that don't report to CDC are invisible here.
- **Pathogen scope:** Merges all 6 public per-site CDC datasets; **polio and norovirus** have no public site-level CDC data.
- **Geographic estimates:** Multi-county sewersheds split by population; airports matched by county; territories without Census estimates excluded.

**Built to last after today**
- **Always on:** Daily GitHub Action catches the next county the moment it goes quiet.
- **2-week WVAL forecast (`forecast.html`):** Beats naive baseline by 6% on tested counties (76% direction accuracy) and honestly flags where neighbor estimates aren't clearly better.
- **Live Site:** https://vn10.github.io/wastewater-blindspot-auditor/
- **Team:** Varun Nadiveedi · Aarya Venkat · Aditya Adhikari

**Speaker Notes (1:35–1:50):**
Close with radical honesty on limitations and the forecast, highlight the daily watchdog, and invite judge questions.
