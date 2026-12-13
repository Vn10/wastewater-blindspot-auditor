# AI Usage Disclosure

In accordance with the hackathon rules, here is a transparent account of how our team (**Varun Nadiveedi**, **Aarya Venkat**, and **Aditya Adhikari**) used AI tools while building **Undercurrent**.

## Tools used

- **Claude (Anthropic)** — used as a coding and data-audit assistant for:
  - Writing and debugging the zero-dependency Python CDC/Census/airport pipeline (`scripts/fetch_cdc_data.py`) and unit tests (`scripts/test_build_sites.py`).
  - Building and styling the static web app (`index.html`, `map.html`, `rankings.html`, `method.html`, `app.js`, `style.css`), including the "After the headlines" monthly trend chart, county search/details panel, shareable `#county=` links, and CT/AK 2022 FIPS boundary crosswalks.
  - Implementing and validating the two-week WVAL random-forest forecast (`scripts/forecast_spread.py`, `forecast.html`, `forecast.js`, `scripts/test_forecast_spread.py`).
- **Gemini (Google)** — used as a documentation, verification, and presentation assistant for:
  - Cross-checking headline metrics against `data/audit_data.json` and `data/blind_spots.csv` (for example, verifying Harris County's exact monthly drop-off counts: 50 in May 2026 + 13 in August 2026).
  - Drafting `README.md`, `DEMO.md`, `AI_USAGE.md`, `SUBMISSION.md`, and the presentation deck (`slides/`), and building the root product landing page (`index.html`).
- **Starchart AI** — used to create three interactive visual walkthroughs linked from [`method.html#visual`](https://vn10.github.io/wastewater-blindspot-auditor/method.html#visual):
  - [Coverage-gap risk score walkthrough](https://trystarchart.com/s/g5QISigy) (using our real Harris County numbers)
  - [Random-forest forecast walkthrough](https://trystarchart.com/s/h6hx5OBC) (illustrative example numbers)
  - [County-cluster bootstrap validation walkthrough](https://trystarchart.com/s/OyRuMoBR) (illustrative example numbers)

## What the human team owned

- **Problem selection & framing:** Varun Nadiveedi pitched the core idea ("sewage as a smoke detector", auditing CDC's silent sites, ranking by uncovered population + major airports, and keeping it a permanent daily watchdog).
- **Methodology & honesty standards:** Our team decided the 30-day stale / 60-day dark cutoffs, chose to merge all 6 public per-site CDC datasets, required sanity-checking coverage against CDC's published ~147M figure, insisted on strict time-split + county-cluster bootstrap validation for the forecast, and explicitly documented all limitations rather than overclaiming.
- **Review, QA & deployment:** All code, data outputs, and copy were reviewed by the team, verified against real public CDC and Census datasets (zero synthetic numbers), and deployed publicly via GitHub Pages.

## Public collaboration trail

Our full commit history and asynchronous engineering log are public in this repository and in [`TEAM_LOG.md`](TEAM_LOG.md) (also summarized on [`method.html#built`](https://vn10.github.io/wastewater-blindspot-auditor/method.html#built)).
