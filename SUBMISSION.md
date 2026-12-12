# Hackathon Submission Copy (Ready to Paste)

**Project Name:** Wastewater Watchdog  
**Team:** Varun Nadiveedi, Aarya Venkat, Aditya Adhikari  
**Live App:** https://vn10.github.io/wastewater-blindspot-auditor/  
**Product Landing Page:** https://vn10.github.io/wastewater-blindspot-auditor/landing/  
**GitHub Repo:** https://github.com/Vn10/wastewater-blindspot-auditor  
**Deadline:** Sunday 2026-12-13, 1:00 PM ET (11:00 AM MST) — aim to submit by **12:00 PM ET (10:00 AM MST)**

---

## 1. Two-Sentence Key-Phrase Connection ("After the headlines")

> During COVID, the U.S. built nearly 2,000 public wastewater testing sites that catch outbreaks days to weeks before clinics do—but **after the headlines** faded, about a fifth fewer sites remained reporting than at the June 2023 peak, with 752 sites gone dark and over half of Americans left outside active public coverage. **Wastewater Watchdog** audits CDC's own public data every morning so reporters, health officials, and citizens can finally see where the early-warning network went silent—and which high-population counties and major airport hubs need coverage most.

---

## 2. Project Description (< 2,000 characters — ready to paste)

Sewage is a giant smoke detector for outbreaks: viruses like COVID-19, flu A, RSV, measles, H5 bird flu, and mpox show up in wastewater days to weeks before hospitals fill up. During COVID, the U.S. built nearly 2,000 public testing sites. After the headlines faded, hundreds quietly stopped reporting—yet CDC's official dashboard only shows readings from active sites, skipping over silent stations and unmonitored cities entirely.

Wastewater Watchdog audits America's public wastewater early-warning network using 100% real federal data (zero synthetic numbers). Our zero-dependency Python pipeline merges all six public per-site CDC NWSS datasets with 2025 U.S. Census county populations and 51 major FAA airport hubs, checking every site's reporting heartbeat (Active <=30d, Stale 30-60d, Gone dark >60d, or No CDC site).

Through Dec 8, 2026, our audit reveals:
- 58.4% of Americans (~199.6M) live outside active public CDC coverage (even by CDC's own ~147M count, under half are covered).
- 291 fewer sites reported in Nov 2026 than at the June 2023 peak (19% down), and 752 of 1,976 sites have gone dark—over half (377) in 2025-2026 alone.
- 7 major airport hubs (BNA, CVG, FLL, MSY, OGG, RSW, TPA) sit in counties with zero active public monitoring.
- #1 gap: Harris County, TX (Houston, IAH/HOU), where 66 of 71 sites went dark (50 in May 2026, 13 in Aug), leaving 3.95M people uncovered.

The static site lets anyone explore every U.S. county, adjust cutoffs live, inspect per-site histories via shareable deep links, export ranked state/national priority CSVs in one click, and view a validated two-week viral activity forecast (6% lower error than naive on tested counties, while openly showing where neighbor estimates fall short). A daily GitHub Action re-runs the audit at $0/month as a permanent watchdog. We state our limits plainly: CDC public data only, no site-level polio/norovirus data, and county-level estimates.

---

## 3. Pre-Submit Final Verification Checklist

- [ ] Open https://vn10.github.io/wastewater-blindspot-auditor/ in an **incognito browser** and test Overview, Map (`map.html#county=48201`), Rankings + CSV download, Forecast, and Method.
- [ ] Verify demo video is **<= 1:50**, audio is clear, and link is publicly viewable.
- [ ] Confirm `README.md`, `AI_USAGE.md`, and `method.html#built` are live on `main`.
- [ ] Submit at least **60 minutes before Sunday 1:00 PM ET (11:00 AM MST)**.
- [ ] Optional: leave Starchart AI feedback if eligible for the bonus prize.
