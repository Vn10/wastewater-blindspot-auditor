# Submission texts

Copy these into the Team Submission Form. Numbers are from CDC data through 2026-12-08.

## How it connects to the key phrase (2 sentences max)

After COVID left the headlines, the sewage-testing network built to catch outbreaks early quietly shrank: 752 of the 1,976 sites in CDC's public data have gone dark, and only about 42% of Americans are covered by an active site. Blindspot Auditor makes that unreported decline visible, ranks the gaps, and forecasts where viruses are rising, including where no one is testing.

## Description (2,000 characters max: this one is 1,751)

Why it matters: Wastewater testing spots COVID-19, flu, RSV, measles and bird flu days before clinics do, for a whole town from one sample. The U.S. built about 2,000 sites during COVID. When the news moved on, funding wavered and sites quietly stopped reporting. CDC's dashboard only shows sites that still report, so the gaps are invisible.

What inspired it: We wanted to know who is still watching. No public tool answers that.

How it works: A Python pipeline pulls all six of CDC's public per-site wastewater datasets plus Census populations and FAA airports. It checks each site's last report (active, stale or gone dark), measures how many people in each county are covered, and ranks blind spots by people uncovered, doubled for counties with a major airport. A GitHub Action reruns it daily, so new gaps show up automatically.

Findings: only about 42% of Americans are covered by an active site. 752 sites have gone dark, sites reporting are 19% below their 2023 peak, and 18 of the 150 counties with 500,000+ people have no active site. Houston's county is the #1 blind spot: most of its sites stopped reporting in May 2026, leaving about 4 million people uncovered.

Forecast: random forests predict each county's virus level two weeks ahead, including untested counties estimated from their neighbors. On weeks it never saw, it beat "same as now" by 6% (95% CI 5 to 7%, county bootstrap) and called rising vs falling 76% of the time. For untested counties it did not clearly beat a simple neighbor average, and the site says so.

Limits: only public CDC data; programs that don't report to CDC are invisible. We used Claude and Gemini as coding assistants, disclosed on the Method page.

Site: vn10.github.io/wastewater-blindspot-auditor

## Links

- Repo: https://github.com/Vn10/wastewater-blindspot-auditor
- Live app: https://vn10.github.io/wastewater-blindspot-auditor/
- Demo video: (add the public link after recording; judges stop at 2:00)
