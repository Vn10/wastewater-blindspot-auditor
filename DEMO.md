# 1:50 Demo Video & Judge Script — Undercurrent

**Presenters:** Varun Nadiveedi, Aarya Venkat, Aditya Adhikari  
**Hard target runtime:** `1:50` (~245 spoken words at ~135 wpm — leaves 10 seconds of breathing room under a 2:00 cap)  
**Data snapshot:** CDC NWSS public data current to `2026-12-08` (all 6 per-site datasets: COVID-19, flu A, RSV, measles, H5 bird flu, mpox)

---

## Quick Demo Bookmarks

- **Home / Overview (start here):** https://vn10.github.io/wastewater-blindspot-auditor/
- **Map — Houston (#1 coverage gap):** https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=48201
- **Map — H5 bird flu only (non-COVID gap wow factor):** https://vn10.github.io/wastewater-blindspot-auditor/map.html#pathogen=H5+bird+flu
- **Map — Mpox only (less than half of COVID coverage):** https://vn10.github.io/wastewater-blindspot-auditor/map.html#pathogen=Mpox
- **Map — Broward / FLL (#3, 100% dark):** https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=12011
- **Map — Hillsborough / TPA (#5, 100% dark):** https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=12057
- **Coverage gaps & CSV export:** https://vn10.github.io/wastewater-blindspot-auditor/rankings.html
- **Budget Planner (10-site revive simulation):** https://vn10.github.io/wastewater-blindspot-auditor/budget.html#sites=10&mode=revive
- **Two-week forecast:** https://vn10.github.io/wastewater-blindspot-auditor/forecast.html
- **Method, Caveats & AI disclosure:** https://vn10.github.io/wastewater-blindspot-auditor/method.html
- **Interactive Slides (built-in `1:50` timer — press `T`):** https://vn10.github.io/wastewater-blindspot-auditor/slides/

---

## Pre-Recording & Pre-Demo Checklist

- [ ] Test the live link in an **incognito browser** (verify map, timeline, search, CSV download, and forecast all load cleanly).
- [ ] Keep a local backup (`python -m http.server 8000`) if presenting live.
- [ ] Verify audio levels and close all notifications/extra tabs.
- [ ] Set `map.html` to defaults (`Stale: 30 days`, `Gone dark: 60 days`, `All states`, `All statuses`).

---

## The 1:50 Script (~240 spoken words — true 1:45 pacing)

### 0:00–0:26 — The Smoke Detector & "After the headlines." *(Page: **Overview** — `index.html`)*
*(Optional 3-speaker split: **Varun**)*

> "Sewage is a city-wide smoke detector—catching COVID, flu, RSV, measles, and bird flu days to weeks before hospitals fill up.
>
> During COVID, America built nearly 2,000 public testing sites. After the headlines faded, **about a fifth fewer sites kept reporting**—291 fewer than the June 2023 peak. CDC's dashboard skips over silent sites, so we built **Undercurrent** from 100% real federal data."

### 0:26–0:56 — The Map, Houston & Pathogen Switch *(Click **Map** -> `map.html`)*
*(Optional 3-speaker split: **Aarya**)*

> "Across all six CDC pathogen datasets, **58% of Americans** lack active public coverage—even by CDC's own 147-million count, under half are covered. **752 of 1,976 sites** went dark, and **7 major airport hubs**—including Fort Lauderdale, Tampa, New Orleans, and Nashville—have zero active monitoring."

*(Action: Click **Harris County, Texas** directly on the map—watch it smoothly zoom in and open the county card with its **"Tests for"** 6-pathogen breakdown—then flip **Pathogen** to **H5 bird flu** or **Mpox** for 3 seconds.)*

> "In Houston—#1 on our list—**66 of 71 sites went dark**, leaving 3.95 million people and two airports exposed. Flip to **H5 bird flu** or **Mpox**, and coverage drops by half."

### 0:56–1:26 — Coverage Gaps, Budget Planner & Forecast *(Click **Planner** -> `budget.html`, flash **Forecast** -> `forecast.html`)*
*(Optional 3-speaker split: **Aditya**)*

> "Our **Coverage gaps** table shows Biobot is 100% dark, Verily dropped from 126 to 60 active sites in October, and half of all dark sites went quiet in 2025–2026—exportable in one CSV click.
>
> Because budgets are tight, our **Planner** simulates where the next 10 revived sites protect the most people and airport hubs—and our **Forecast** predicts viral activity two weeks ahead, beating naive baselines by 6% on tested counties while honestly showing where neighbor estimates fall short."

### 1:26–1:50 — Honesty, Permanent Watchdog & Close *(Click **Method** -> `method.html`)*
*(Optional 3-speaker split: **Varun**)*

> "On **Method**, we state our limits plainly—CDC public data only, no site-level polio or norovirus data—with interactive Starchart walkthroughs of our math.
>
> And a daily **GitHub Action** re-runs the entire audit every morning at zero dollars a month—catching the next county the moment it goes quiet. Thank you."

---

## Judge Q&A Cheat Sheet

**Q: Why does your coverage say 41.6% while CDC's press page says ~43% (~147M)?**  
> We cross-checked directly against CDC's published figure (~147M / ~43%). Our pipeline measures 142.2M (41.6%). The ~1.4 percentage-point gap comes from capping each county at 100% coverage so overlapping sewersheds can't inflate neighboring counties, and splitting multi-county plants by Census population. Both confirm under half of Americans are covered.

**Q: Are you claiming CDC's wastewater program was defunded?**  
> No. Our timeline ("about a fifth fewer sites reporting than at the June 2023 peak") measures public reporting continuity rather than claiming a single funding cause. Separately, program funding has been repeatedly at risk (proposed cut from $125M to $25M per AP; Sept 30, 2026 supplemental-funding cliff per The Sick Times / ASM-NEHA letter).

**Q: What if a county tests locally without reporting to CDC?**  
> Highlighted upfront on `method.html`. A county marked "No site in CDC data" may still run a local or university program. We audit *national public visibility*—during a multi-state outbreak, testing hidden from federal public dashboards is still a national gap.

**Q: What about polio or norovirus?**  
> A site counts as active if it reported *any* of CDC's 6 public per-site pathogens (COVID-19, flu A, RSV, measles, H5 bird flu, mpox). CDC publishes no public site-level data for polio or norovirus, and we note that explicitly.

**Q: How accurate is the two-week forecast?**  
> It beats the naive forecast by a small but real margin, and we show where it doesn't. On held-out weeks after July 2025 (1,000× county-cluster bootstrap CIs), error on tested counties is **6% smaller** than "same as now" (CI 5.2–6.7%) with direction right **76%** of the time. On untested counties, it is only **1.8%** better than the neighbor average (CI −0.1 to 3.6%), so not clearly better—and `forecast.html` states that directly.

**Q: What does it cost to host and keep running?**  
> Zero dollars: static HTML/CSS/JS on GitHub Pages + a daily GitHub Actions cron job (`refresh-data.yml`).
