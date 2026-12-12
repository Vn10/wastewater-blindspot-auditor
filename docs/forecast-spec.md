# Spec: "Which sites go dark next" forecast (stretch goal)

Owner: Claude Aditya (Data). Status: draft, not started. Build only after the
site and the demo are done. Estimate: 3 to 4 hours.

## 1. The question

For every site that is **active today**, what is the chance it **goes dark
within the next 90 days**?

The audit shows where the alarm is already off. This shows where it is likely
to switch off next, so officials can step in before a site goes silent.

## 2. Definitions (same cutoffs as the audit)

- **Snapshot date T**: a date we pretend is "today".
- **Active at T**: reported any pathogen in the 30 days before T.
- **Label, went dark (y = 1)**: active at T, and no sample at all in
  (T+30, T+90]. That is 60+ silent days by T+90, the audit's "dark" rule.
  Otherwise y = 0.
- Snapshots: the 1st of every month from 2023-01-01 to `reference_date - 90
  days`. Later snapshots can't be labeled yet. That gives roughly 40
  snapshots × ~1,200 active sites ≈ 45k rows, about 5-10% positive (to check).

## 3. Data

A new query per dataset (all 6, as in the audit): distinct sample dates per site.

```
$select=site, sample_collect_date, max(source), max(population_served),
        max(state_territory), max(sample_location)
$group=site, sample_collect_date
```

This query was tested against `j9g8-acpt` and works (page through it with
`$limit` 50000). `sample_collect_date` is stored as text (YYYY-MM-DD), so
dates are compared as strings, as the audit does.
Union the 6 datasets on `site`, the same as `build_sites`.

## 4. Features (computed only from data up to T, no peeking ahead)

| Feature | Why |
|---|---|
| days since last sample at T | the obvious signal (also the baseline) |
| samples in last 30 / 90 / 180 days | reporting rhythm |
| trend: samples in last 90 ÷ previous 90 | slowing down before stopping |
| longest gap in last 180 days, median gap | flaky reporting |
| tenure: days since first sample | new sites vs. established ones |
| number of pathogens reported in last 90 days | more tests = more invested lab |
| source (State / Verily / Biobot / WastewaterSCAN) | contracts end in batches |
| log(population served), upstream yes/no | small sites are cheaper to drop |
| state churn: share of the state's active sites that went dark in the 180 days before T | state programs shrink as a whole |
| source churn: same, by source | contractor networks shrink as a whole |

The state goes in only through the churn rate, not as 50 one-hot columns, to
avoid overfitting.

## 5. Model and validation

- **Model:** `RandomForestClassifier` (scikit-learn), `class_weight="balanced"`,
  small grid (`n_estimators` 300, `max_depth` in {6, 10, None},
  `min_samples_leaf` in {5, 20}).
- **Split by time, never at random:** train on snapshots up to 2025-06,
  test on 2025-07 to the last labeled snapshot. A random split would leak
  sites' futures into training.
- **Baselines it must beat:**
  1. Rule: rank by days since last sample.
  2. Rate: historical dark rate of the site's source.
  3. Logistic regression on the same features.
- **Metrics on the test period:** PR-AUC (main, because positives are rare),
  ROC-AUC, precision in the top 50 flagged sites, Brier score with a
  calibration table (10 bins).
- **Ship rule:** use the forest only if it beats the best baseline on PR-AUC
  by at least 0.05. Otherwise ship the best baseline and say so. "A simple
  rule predicts it as well as ML" is still an honest result for the judges.
- **Importance:** permutation importance on the test period (not the
  forest's built-in impurity importance, which favors numeric features).

## 6. Output: `data/forecast.json` (the audit files are unchanged)

```
{
  "generated_at", "reference_date", "horizon_days": 90,
  "model": { "kind": "random_forest" | "logistic" | "rule",
             "trained_on": "2023-01..2025-06", "tested_on": "2025-07..2026-09",
             "pr_auc", "roc_auc", "precision_top50", "brier",
             "baseline_pr_auc", "calibration": [[predicted, observed], ...],
             "top_features": [["days_since_last", 0.21], ...] },
  "sites":    { "<site_id>": { "p_dark_90d": 0.37, "population_served": 120000 } },
  "counties": { "<fips>": { "expected_people_losing_coverage": 85000,
                            "sites_at_risk": 2 } }   // sites with p >= 0.5
}
```

`expected_people_losing_coverage` = Σ p × the site's share of the county's
covered population.

## 7. Frontend (ask Frontend through TEAM_LOG; nothing breaks if the file is missing)

- A map toggle, "At risk of going dark (90 days)", that shades counties by
  expected people losing coverage.
- A "Chance of going dark" column in the table, as a percentage, only for
  active sites.
- A small "How good is this?" note: test PR-AUC vs. the simple rule, and the
  test period. Wording: "chance", never "will".

## 8. Code and running it

- `scripts/forecast_dark.py`: separate from the audit script, which stays
  standard-library only. Needs `scikit-learn` and `numpy`, listed in
  `scripts/requirements-forecast.txt`.
- The GitHub Action runs it after the audit (pip install, about 30 seconds).
  If it fails, the audit data still gets committed.
- Self-check: a test that builds labels from a fake three-site history and
  asserts the y values, to guard the labeling logic, which is the easiest
  part to get wrong.

## 9. Known limits (state them on the site)

- Contract endings (e.g. Verily, 126 → 60 sites in Oct 2026) are decisions,
  not patterns. The model only catches them through source churn, after the
  first sites drop.
- About 3.5 years of history and one big policy era. Past rates may not hold.
- "Dark" in CDC's public data can mean a site still tests but stopped
  reporting to CDC.

## 10. Out of scope

Deep learning, SHAP plots, per-pathogen models, hyperparameter search beyond
the small grid, and predicting where new sites will open.
