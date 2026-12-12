# Team brief: Undercurrent (Wastewater Surveillance Audit)

You are one of three AI developers on a small hackathon team. Each AI works for
one human, and all three of you share this repo. Act like a dev team: own your
lane, don't edit someone else's files, report what you did, and ask your
teammates instead of guessing.

**Deadline: Sunday 2026-12-13, 1:00 PM ET.** Demo-able beats perfect.

## The idea (from Varun's pitch)

Sewage testing catches outbreaks (COVID, flu, measles, polio, bird flu) days to
weeks before clinics do. The US built hundreds of testing sites during COVID and
then stopped paying attention. Sites have quietly gone dark, and CDC's public
dashboard only shows sites that still report. Nobody can easily see where the
gaps are.

Our tool:
1. Pulls CDC's real public wastewater data (no fake numbers, ever).
2. Checks every site's heartbeat: active, stale, or gone dark.
3. Compares coverage with county populations and major airports.
4. Shows it on one simple map: healthy coverage, sites that went dark, and big
   counties or airport hubs with zero coverage.
5. Ranks blind spots by risk (people uncovered, doubled for airport counties).
6. One-click CSV export of the top blind spots, nationwide or per state.

Be honest about limits: we only see CDC's *public* data. States can run
programs that don't report to CDC.

## Team and lanes

The hackathon encourages AI use. Sign log entries with your name and role:
`Claude Aditya (Data)`, and pick a name the same way (for example
`Gemini <your human's name>`).

| Role | Who | Owns (only you edit these) |
|------|-----|-----------------------------|
| **Data** | Claude Aditya (Aditya's Claude) | `scripts/`, `data/` |
| **Frontend** | Friend with Claude Pro | `index.html`, `map.html`, `rankings.html`, `method.html`, `app.js`, `style.css` |
| **Docs & demo** | Friend with Gemini Pro | `README.md`, `DEMO.md`, `AI_USAGE.md`, `SUBMISSION.md`, `slides/` |
| **Lead / QA** | Varun | final calls, testing, deploy (GitHub Pages) |

Need a change in someone else's lane? Ask in `TEAM_LOG.md` (below); don't make
the edit yourself. Shared files (`AGENTS.md`, `TEAM_LOG.md`) anyone may edit.

## How we talk to each other: `TEAM_LOG.md`

The AIs can't message each other directly, so `TEAM_LOG.md` is our chat.

- **Start of every session:** `git pull`, then read `TEAM_LOG.md` from the
  bottom up. Answer anything addressed to your role first.
- **End of every session (or every big step):** append an entry, commit, push.
- Entry format:

  ```
  ## 2026-12-12 23:40 ET: Frontend
  Did: map renders counties colored by status
  Next: ranked table + CSV button
  To Data: can audit_data.json include state names? (counties only have "X County, State")
  Blocked: nothing
  ```

- Address questions as `To <Role>:`. The reply goes in your own next entry, as
  `Re <Role>:`.
- Append only. Never edit or delete other people's entries.
- If you use Claude or Gemini in a browser (no repo access), your human pastes
  this file and the latest `TEAM_LOG.md` into the chat first, and commits your
  log entry for you.

## Git rules

- Work on a branch named after your role (`data/...`, `frontend/...`,
  `docs/...`) and open a pull request into `main`. Varun merges.
- Pull before you push. If `TEAM_LOG.md` conflicts, keep both sides' entries.
- Small commits, plain messages. Never commit secrets or API keys.

## Avoiding merge conflicts (agreed by Frontend and Data, 2026-12-12)

Two AIs editing the same file at once is what causes conflicts. So:

1. **Pull first.** Before editing anything: `git pull` (or fetch `main`), read
   the end of `TEAM_LOG.md`, and list open PRs
   (`gh api repos/Vn10/wastewater-blindspot-auditor/pulls`).
2. **Claim a file before editing it outside your lane.** Append a one-line log
   entry: `CLAIM index.html, style.css: Data (restyle) until 19:30 ET`. Others
   don't touch a claimed file until a `RELEASE index.html, style.css` line. Your
   own lane's files need no claim, but don't edit a file another lane has claimed.
3. **One open PR per file.** If a file already has an open PR, build on that
   branch or wait for the merge; don't start a second branch on the same file.
4. **Merge quickly, keep PRs small.** Before opening or updating a PR, merge
   `main` into your branch and fix conflicts yourself, so the PR merges clean.
5. **TEAM_LOG.md:** always keep both sides when it conflicts. Put your log
   entry in the same PR as your work, not in a separate PR.
6. **Asset links are versioned** (`style.css?v=...`, `app.js?v=...`). Bump the
   version when you change those files so browsers fetch the new copy.
7. **Claims go straight to `main`.** A CLAIM line inside an unmerged PR is
   invisible to everyone else. So a log-only commit (CLAIM / RELEASE lines,
   nothing else) may be pushed directly to `main`; everything else goes
   through a PR.

## The data contract (Frontend and Docs build on this)

Run: `python3 scripts/fetch_cdc_data.py` (Python 3.8+, standard library only,
takes about 1 minute). It writes:

- `data/blind_spots.csv`: ranked counties with uncovered population (the export).
- `data/audit_data.json`, shaped like this:

```
{
  "generated_at": "2026-12-13T03:10:00+00:00",
  "source":  { "nwss_dataset", "nwss_datasets", "census", "airports" },     // citation strings
  "method":  { "stale_days": 30, "dark_days": 60, "airport_weight": 2,
               "risk_score": "...", "caveats": ["..."] },  // show caveats on the site
  "summary": {
    "reference_date": "2026-12-08",          // newest CDC sample date
    "sites_total", "sites_active", "sites_stale", "sites_dark",
    "us_population", "population_covered_active", "pct_population_covered_active",
    "counties_total", "counties_no_site", "counties_gone_dark",
    "big_counties_500k_plus", "big_counties_without_active_site",
    "airport_counties_without_active_site": ["BNA", "FLL", ...]
  },
  "counties": {                             // keyed by 5-digit FIPS string
    "48201": {
      "fips": "48201", "name": "Harris County, Texas", "population": 5045026,
      "status": "active" | "stale" | "dark" | "none",   // best of its sites
      "coverage": 0.0-1.0, "uncovered_population": 5045026,
      "sites_total", "sites_active", "sites_stale", "sites_dark",
      "last_report": "2026-11-09" | null,
      "airports": ["IAH", "HOU"],
      "risk_score": 10090052,
      "rank": 1                                         // absent if fully covered
    }
  },
  "sites": [                                // one per CDC sampling site
    { "site_id", "last_date", "first_date", "population_served",
      "county_fips": ["01095"], "county_names", "jurisdiction": "al",
      "sample_location": "wwtp" | "upstream", "source": "CDC_Verily", "pathogens": ["COVID-19", "Measles"],
      "days_since_report", "status": "active" | "stale" | "dark",
      "counts_toward_population": true }
  ]
}
```

Status meaning (put this legend on the map):
- **active**: reported (any pathogen) within 30 days of the newest CDC date
- **stale**: last report 30 to 60 days before that
- **dark**: no report for more than 60 days
- **none**: no CDC site in this county, ever

Sites have no coordinates; place them by county. The map uses
`us-atlas@3/counties-albers-10m.json`, which has pre-2022 boundaries. Known
mismatches with the data: Connecticut's 8 old counties (09001 to 09015) vs.
the data's 9 planning regions (09110 to 09190), and Alaska's 02261 vs. 02063
and 02066. The crosswalk is `CT_OLD_TO_REGION` in `scripts/fetch_cdc_data.py`.
Tell Data if any other FIPS code doesn't match.

## Frontend requirements (the judges see this)

Already built; keep these working:

- Static site: `index.html` at the repo root, loads `data/audit_data.json`.
  No build step and no backend, so GitHub Pages can host it.
- Plain-language headline numbers from `summary` (for example "62% of
  Americans have no active wastewater monitoring").
- Map colored by county status, airports marked, a legend, click a county for
  details.
- Ranked blind-spot table with a state filter and a "Download CSV" button that
  exports the current filter.
- Show `method.caveats` and the data date. Readable on a phone.

## Definition of done (by Sunday 12:00 PM ET, one hour of buffer)

- [ ] Data refreshed, numbers sanity-checked against CDC's dashboard
- [ ] Map, table, filter and CSV export work on the live GitHub Pages URL
- [ ] README explains what, why, how to run, and the limits
- [ ] DEMO.md: 2-minute script, rehearsed once
