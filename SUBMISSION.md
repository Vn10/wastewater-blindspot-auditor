# Hackathon Submission Copy (Ready to Paste)

**Project Name:** Undercurrent  
**Team:** Varun Nadiveedi, Aarya Venkat, Aditya Adhikari  
**Live App:** https://vn10.github.io/wastewater-blindspot-auditor/  
**GitHub Repo:** https://github.com/Vn10/wastewater-blindspot-auditor  
**Deadline:** Sunday 2026-12-13, 1:00 PM ET (11:00 AM MST) — aim to submit by **12:00 PM ET (10:00 AM MST)**

---

## 1. Two-Sentence Key-Phrase Connection ("After the headlines")

> During COVID, the U.S. built nearly 2,000 public wastewater testing sites that catch outbreaks days to weeks before clinics do—but **after the headlines** faded, about a fifth fewer sites remained reporting than at the June 2023 peak, with 752 sites gone dark and over half of Americans left outside active public coverage. **Undercurrent** audits CDC's own public data every morning so reporters, health officials, and citizens can finally see where the early-warning network went silent—and which high-population counties and major airport hubs need coverage most.

---

## 2. Project Description (< 2,000 characters — ready to paste)

Sewage is a city-wide smoke detector for outbreaks: COVID-19, flu A, RSV, measles, H5 bird flu, and mpox show up in wastewater days to weeks before hospitals fill up. During COVID, the U.S. built nearly 2,000 public testing sites. After the headlines faded, hundreds quietly went dark—yet CDC's official dashboard only shows active sites, skipping silent stations and unmonitored hubs entirely.

Undercurrent audits America's public wastewater network using 100% real federal data (zero synthetic numbers). Our zero-dependency Python pipeline merges all six public per-site CDC NWSS datasets with 2025 Census county populations and 51 major FAA airport hubs, checking every site's heartbeat (Active <=30d, Stale 30-60d, Gone dark >60d, or No CDC site).

Through Dec 8, 2026:
- 58.4% of Americans (~199.6M) lack active public CDC coverage (even by CDC's own ~147M count, under half are covered).
- 291 fewer sites reported in Nov 2026 than at the June 2023 peak (19% down), and 752 of 1,976 sites went dark—over half (377) in 2025-2026.
- 7 major airport hubs (BNA, CVG, FLL, MSY, OGG, RSW, TPA) sit in counties with zero active coverage.
- #1 gap: Harris County, TX (IAH/HOU), where 66 of 71 sites went dark (50 in May 2026, 13 in Aug), leaving 3.95M people uncovered.

The 6-page static app lets anyone explore every U.S. county, switch live across all 6 pathogens (exposing far wider gaps for H5 bird flu, measles, and mpox), copy shareable deep links, export ranked state/national CSVs, simulate where funding 1-50 new or revived sites protects the most people (Budget Planner), and inspect a validated two-week viral activity forecast (6% lower error than naive on tested counties, while openly showing where neighbor estimates fall short). A daily GitHub Action refreshes the audit at $0/month. We state our limits plainly: CDC public data only, no site-level polio/norovirus data, and county-level estimates.

---

## 3. Pre-Submit Final Verification Checklist

- [ ] Open https://vn10.github.io/wastewater-blindspot-auditor/ in an **incognito browser** and test Overview, Map (`map.html#county=48201`), Rankings + CSV download, Forecast, and Method.
- [ ] Verify demo video is **<= 1:50**, audio is clear, and link is publicly viewable.
- [ ] Confirm `README.md`, `AI_USAGE.md`, and `method.html#built` are live on `main`.
- [ ] Submit at least **60 minutes before Sunday 1:00 PM ET (11:00 AM MST)**.
- [ ] Optional: leave Starchart AI feedback if eligible for the bonus prize.
