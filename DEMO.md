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

## The 1:50 Script

### 0:00–0:28 — The Smoke Detector & "After the headlines." *(Page: **Overview** — `index.html`)*
*(Optional 3-speaker split: **Varun**)*

> "Sewage is a giant smoke detector for outbreaks—catching COVID, flu, RSV, measles, and bird flu days to weeks before hospitals fill up.
>
> During COVID, the U.S. built nearly two thousand public testing sites. Look at this chart at the top of **Undercurrent**: **about a fifth fewer sites are reporting now than at the June 2023 peak**—291 fewer sites by November 2026—while program funding has faced repeated threats.
>
> The problem: CDC's dashboard only shows sites that *still report*. Nobody can easily see where the batteries died. So we built a live watchdog from 100% real federal data."

### 0:28–0:58 — The Map & Houston Deep Dive *(Click **Map** -> `map.html`)*
*(Optional 3-speaker split: **Aarya**)*

> "Across all six public CDC pathogen datasets, **58% of Americans** live outside active public coverage—even by CDC's own count of 147 million people, **under half are covered**. **752 of 1,976 sites** have gone dark, **2,028 counties** have never had a CDC site, and **7 major airport hubs**—including Fort Lauderdale, Tampa, New Orleans, and Nashville—have zero active monitoring.
>
> Search **Harris County, Texas**—our #1 gap."

*(Action: Type **"Harris County, Texas"** or jump to `map.html#county=48201` to open the county details panel.)*

> "Houston—home to `IAH` and `HOU`—had 71 CDC sites. **66 have gone dark**: 50 stopped in May 2026 and 13 more in August, leaving **3.95 million people** uncovered. One click copies a shareable link for a reporter or health official."

### 0:58–1:28 — Accountability, Export & Forecast *(Click **Rankings** -> `rankings.html`, then brief glance at `forecast.html`)*
*(Optional 3-speaker split: **Aditya**)*

> "Our ranked table scores every county by uncovered population, doubled for major airport hubs—putting **Broward (`FLL`)** and **Hillsborough (`TPA`)** right behind Houston after both went 100% dark in June 2025.
>
> Below, we show *who* stopped and *when*: CDC's Biobot contract is 100% dark, Verily dropped from 126 to 60 active sites in October 2026, and **half of all dark sites—377 of 752—went quiet in 2025–2026**."

*(Action: Filter to **Florida** briefly, click **Download CSV**, then click **Forecast** for 3 seconds.)*

> "One click exports a clean priority CSV—and we also added a two-week viral activity forecast that beats the naive baseline by a small but real margin on tested counties, and openly shows where it doesn't."

### 1:28–1:50 — Honesty, Visual Walkthroughs, Permanent Watchdog & Close *(Click **Method** -> `method.html`)*
*(Optional 3-speaker split: **Varun**)*

> "On **Method**, we state our limits clearly—public CDC data only, no private state labs, and no public site-level data for polio or norovirus—and link three interactive Starchart visual walkthroughs explaining our risk score, random forest, and bootstrap checks."

*(Optional 5-second beat: hover/flash `method.html#visual` Starchart links.)*

> "And this isn't a one-day snapshot: a daily **GitHub Action** re-runs our zero-dependency Python pipeline every morning at $0/month—flagging the next county the moment it goes quiet. Thank you."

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
