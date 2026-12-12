# 2-Minute Judge Demo Script — Blindspot Auditor

**Presenters:** Varun Nadiveedi, Aarya Venkat, Aditya Adhikari  
**Target runtime:** `2:00` (hard cap, ~270 spoken words at ~135 wpm)  
**Data snapshot:** CDC NWSS public data current to `2026-12-08` (all 6 per-site datasets: COVID-19, flu A, RSV, measles, H5 bird flu, mpox)

---

## Quick Demo Bookmarks (open these before presenting)

- **Overview (start here):** https://vn10.github.io/wastewater-blindspot-auditor/
- **Map — Houston (#1 blind spot):** https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=48201
- **Map — Broward / FLL (#3, 100% dark):** https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=12011
- **Map — Hillsborough / TPA (#5, 100% dark):** https://vn10.github.io/wastewater-blindspot-auditor/map.html#county=12057
- **Blind spots & CSV export:** https://vn10.github.io/wastewater-blindspot-auditor/rankings.html
- **Method, Caveats & AI disclosure:** https://vn10.github.io/wastewater-blindspot-auditor/method.html
- **Interactive Slides (with built-in 2:00 timer — press `T`):** https://vn10.github.io/wastewater-blindspot-auditor/slides/

---

## Pre-Demo Setup Checklist (5 minutes before presenting)

- [ ] Open the live **Overview** page at 100% zoom (`https://vn10.github.io/wastewater-blindspot-auditor/`).
- [ ] Keep a **local backup tab** running (`python -m http.server 8000` -> `http://localhost:8000`) in case venue Wi-Fi drops.
- [ ] Pre-check `map.html` has default thresholds (`Stale: 30 days`, `Gone dark: 60 days`, `All states`, `All statuses`).
- [ ] Keep `.github/workflows/refresh-data.yml` (or the repo Actions tab) open in a background tab in case a judge asks about ongoing automation.
- [ ] Silence notifications and close unrelated tabs.

---

## The 2-Minute Script (4-Page Walkthrough)

### 0:00–0:32 — The Hook & "After the headlines." *(Page: **Overview** — `index.html`)*
*(Optional 3-speaker split: **Varun** opens here)*

> "Sewage testing catches outbreaks—COVID, flu, RSV, measles, H5 bird flu—days to weeks before people ever walk into an ER.
>
> During COVID, the U.S. built nearly two thousand public testing sites. Look at this chart right at the top: **about a fifth fewer sites are reporting now than at the June 2023 peak**—291 fewer sites by November 2026. Meanwhile, funding has faced repeated threats, including a proposed cut from $125 million to $25 million and a September 2026 supplemental-funding cliff.
>
> Here's the blind spot: CDC's public dashboard only shows readings from sites that *still report*. Nobody could easily see where the network went silent. So we built **Blindspot Auditor**—using 100% real federal data, zero synthetic numbers."

### 0:32–1:05 — The Map & Houston Deep Dive *(Click **Map** -> `map.html`)*
*(Optional 3-speaker split: **Aarya** takes over for Map + Search)*

> "From CDC's latest data across all six public pathogen datasets: **58% of Americans** live outside active public coverage—even by CDC's own count of 147 million people, **under half of Americans are covered**. **752 of 1,976 sites** have gone dark, **2,028 counties** have never had a CDC site, and **7 major airport hubs**—including Fort Lauderdale, Tampa, New Orleans, and Nashville—have a red ring: zero active monitoring.
>
> Let's search **Harris County, Texas**—our #1 blind spot."

*(Action: Type **"Harris County, Texas"** into **Find a county**—or click straight to `map.html#county=48201`—opening the county details panel.)*

> "Houston—home to both `IAH` and `HOU`—had 71 CDC sites. **66 have gone dark**: 50 stopped in May 2026 and 13 more in August, leaving **3.95 million people** uncovered. You can inspect every site's pathogens and last report date, and click **Copy link** to send this exact county view (`map.html#county=48201`) to a journalist or health official."

### 1:05–1:38 — Accountability & One-Click Export *(Click **Blind spots** -> `rankings.html`)*
*(Optional 3-speaker split: **Aditya** takes over for Rankings + Method)*

> "On **Blind spots**, we rank every county by uncovered population, doubled for major airport hubs. Look right behind Houston: **Broward County (`FLL`)** at #3 and **Hillsborough County (`TPA`)** at #5—3.6 million Floridians whose sites went completely dark in June 2025.
>
> Below the table, two breakdowns show *who* stopped and *when*: CDC's Biobot contract is 100% dark, Verily dropped from 126 to 60 active sites in October 2026, and **more than half of all dark sites—377 of 752—went silent in just 2025 and 2026**."

*(Action: Filter to **Florida** or **Texas** briefly, then click **Download CSV**.)*

> "One click exports the exact filtered priority list as a CSV."

### 1:38–2:00 — Honesty, Permanent Watchdog & Close *(Click **Method** -> `method.html`)*
*(Optional 3-speaker split: **Varun** closes)*

> "On **Method**, we state our own blind spots upfront: we only see CDC's *public* reporting—states can run private programs that don't report to CDC, and CDC publishes no public site-level data for polio or norovirus.
>
> Finally, this isn't a one-day snapshot. A daily **GitHub Action** re-runs our zero-dependency Python pipeline every morning and commits updates straight to this static site—a **$0/month permanent watchdog** that flags the next county the moment it goes dark.
>
> Thank you—happy to take questions."

---

## Judge Q&A Cheat Sheet

**Q: Why does your coverage say 41.6% while CDC's press page says ~43% (~147M)?**  
> We cross-checked directly against CDC's published figure (~147M / ~43%). Our pipeline measures 142.2M (41.6%). The ~1.4 percentage-point difference comes from methodology—we cap each county at 100% coverage so overlapping sewersheds can't inflate neighboring counties, and split multi-county plants proportionally by Census population. Both numbers confirm the same reality: under half of Americans are covered.

**Q: Are you saying CDC's wastewater program was defunded?**  
> No—we're careful not to overclaim. NWSS hasn't been eliminated, and our timeline chart ("about a fifth fewer sites reporting than at the June 2023 peak") measures public reporting continuity rather than claiming a single funding cause. Separately, program funding has been repeatedly at risk (a proposed cut from $125M to $25M reported by AP, and a Sept 30, 2026 supplemental-funding cliff cited by The Sick Times and the ASM/NEHA letter).

**Q: What if a county tests wastewater locally and just doesn't send data to CDC?**  
> We call that out directly on `method.html` under "What this can't see." A county marked "No site in CDC data" may still run a local or university program. What we audit is *national public visibility*—because during a multi-state outbreak, testing that isn't visible in CDC's public network is still a national blind spot.

**Q: What pathogens are included? What about polio or norovirus?**  
> A site counts as active if it reported *any* of the 6 pathogens CDC publishes at site level: COVID-19, Influenza A, RSV, Measles, H5 bird flu, and Mpox. CDC does not publish public site-level data for polio or norovirus, and we explicitly note that caveat on the site.

**Q: How did you handle messy CDC and Census data?**  
> Three real bugs we caught and fixed during our data audit:
> 1. **Reporting lag:** Staleness is measured from the *newest date in CDC's dataset* (`2026-12-08`), not today's clock, with a 30-day active window so batch state reporters aren't falsely flagged.
> 2. **Population drops:** CDC occasionally re-reports a major plant at ~2% of its true size (we caught this in San Antonio), so we take each site's largest reported population served.
> 3. **2022 map boundary changes:** We crosswalked Connecticut's 8 legacy counties to its 9 planning regions and Alaska's Valdez-Cordova split (`02261` -> `02063`/`02066`) so zero counties render grey.

**Q: What does it cost to host and keep running?**  
> Zero dollars. Four static HTML pages on GitHub Pages + a standard-library Python script running on a daily GitHub Actions cron job (`refresh-data.yml`). No servers, no API keys, no database bills.

**Q: What's next on your roadmap?**  
> We already drafted a spec (`docs/forecast-spec.md`) for a **90-day early-warning forecast**: predicting which *currently active* sites are most likely to go dark next—using reporting-rhythm decay, state/contractor churn, and strict time-split validation against simple baselines (ML only ships if it beats simple rules by ≥0.05 PR-AUC)—so health officials can intervene *before* the alarm switches off.

---

## Rehearsal Timing Notes

- Rehearse once with the built-in `2:00` timer in `slides/index.html` (press `T`) before Sunday 12:00 PM ET.
- If running behind at `1:05`, skip filtering on `rankings.html` and click **Download CSV** right away, then jump straight to **Method** to close.
- Pause half a beat on the anchor numbers: **about a fifth fewer sites**, **58% uncovered**, **752 dark**, **7 major airports**, **Houston: 66 of 71 dark**.
