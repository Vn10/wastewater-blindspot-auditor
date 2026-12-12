#!/usr/bin/env python3
"""
Where are viruses spreading? A two-week wastewater forecast by county.

For COVID-19, influenza A and RSV, predicts each county's wastewater viral
activity level (CDC's WVAL) two weeks ahead with two random forests:

  forecast        counties WITH testing: their own recent levels, plus the
                  levels and trends of counties within 250 km, their state
                  and the nation.
  neighbors-only  counties WITHOUT testing (the blind spots): the same, minus
                  anything from the county itself.

Validation (printed and saved in data/spread.json):
  - Trained on target weeks before 2025-07-01, tested on the weeks after.
  - neighbors-only is also tested on counties held out of training, with
    their own data hidden.
  - Baselines: "same as now" (forecast) and "average of the neighbors"
    (neighbors-only).
  - 95% confidence intervals from a cluster bootstrap: resample whole counties
    1,000 times, recompute error, skill and direction accuracy.
  - Prediction ranges: split-conformal, the 90th percentile of absolute
    test error.

Needs numpy and scikit-learn (scripts/requirements-forecast.txt). Run
fetch_cdc_data.py first: site -> county links come from data/audit_data.json.

Usage:
  python scripts/forecast_spread.py [--cache /tmp/wval.json]
"""

import argparse
import csv
import datetime as dt
import io
import json
import os
import sys
import urllib.request
import zipfile
import zlib

import numpy as np
from sklearn.ensemble import RandomForestRegressor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_cdc_data import DATA, get_json, soql  # noqa: E402  (also sets up SSL)

WVAL_DATASET = "atcp-73re"
GAZETTEER = ("https://www2.census.gov/geo/docs/maps-data/data/gazetteer/"
             "2024_Gazetteer/2024_Gaz_counties_national.zip")
PATHOGENS = {"SARS-CoV-2": "COVID-19", "Influenza A virus": "Influenza A", "RSV": "RSV"}
CATEGORIES = ["Very Low", "Low", "Moderate", "High", "Very High"]
HORIZON = 2          # weeks ahead
RADIUS_KM = 250      # "nearby" counties
SPLIT = "2025-07-01"  # target weeks before: train; after: test
BOOT = 1000
HOLDOUT_EVERY = 5    # neighbors-only: every 5th county (by FIPS hash) held out

FEATURES_OWN = ["own_now", "own_d1", "own_d2", "own_d4"]
FEATURES_CTX = ["nb_now", "nb_d2", "nb_n", "st_now", "st_d2", "nat_now", "nat_d2",
                "woy_sin", "woy_cos", "log_pop", "airport"] + [f"p_{p}" for p in PATHOGENS.values()]


# --------------------------------------------------------------------------
# Data
# --------------------------------------------------------------------------

def fetch_wval(cache):
    if cache and os.path.exists(cache):
        return json.load(open(cache))
    print(f"[1/5] CDC wastewater viral activity levels ({WVAL_DATASET})")
    rows, offset, page = [], 0, 50000
    while True:
        batch = get_json(soql(WVAL_DATASET, {
            "$select": "site, week_end, pathogen_target, site_wval, site_wval_category",
            "$where": "site_wval IS NOT NULL",
            "$order": "site, week_end, pathogen_target",
            "$limit": page, "$offset": offset}))
        rows += batch
        print(f"  {len(rows)} rows")
        if len(batch) < page:
            break
        offset += page
    if cache:
        json.dump(rows, open(cache, "w"))
    return rows


def fetch_centroids():
    print("[2/5] County centroids (Census Gazetteer)")
    req = urllib.request.Request(GAZETTEER, headers={"User-Agent": "wastewater-blindspot-auditor"})
    with urllib.request.urlopen(req, timeout=120) as r:
        z = zipfile.ZipFile(io.BytesIO(r.read()))
    text = z.read(z.namelist()[0]).decode("latin-1")
    out = {}
    for row in csv.DictReader(text.splitlines(), delimiter="\t"):
        row = {k.strip(): v.strip() for k, v in row.items()}
        out[row["GEOID"]] = (float(row["INTPTLAT"]), float(row["INTPTLONG"]))
    return out


# --------------------------------------------------------------------------
# Feature building (pure numpy; checked in test_forecast_spread.py)
# --------------------------------------------------------------------------

def lag(x, k):
    """Shift along axis 0 (weeks) by k, padding with NaN."""
    out = np.full_like(x, np.nan)
    out[k:] = x[:-k]
    return out


def weighted_mean(L, Wm):
    """Per week, the mean of L over each county's weighted neighbors (rows of Wm).

    L: (weeks, counties) with NaN where a county has no data that week.
    Wm: (counties, counties) non-negative weights, zero on the diagonal.
    Returns (mean, count of contributing neighbors), NaN where none report.
    """
    M = ~np.isnan(L)
    V = np.where(M, L, 0.0)
    num = V @ Wm.T
    den = M.astype(float) @ Wm.T
    cnt = M.astype(float) @ (Wm > 0).T.astype(float)
    with np.errstate(invalid="ignore", divide="ignore"):
        return np.where(den > 0, num / den, np.nan), cnt


def build_features(L, A_nb, A_st, pop, airport, weeks, pathogen):
    """Feature cube (weeks, counties, features) and target (weeks, counties)."""
    nW, nC = L.shape
    nb, nb_n = weighted_mean(L, A_nb)
    st, _ = weighted_mean(L, A_st)
    M = ~np.isnan(L)
    with np.errstate(invalid="ignore", divide="ignore"):
        nat = np.where(M, L, 0).dot(pop) / (M.astype(float).dot(pop))
    nat = np.where(np.isfinite(nat), nat, np.nan)[:, None].repeat(nC, 1)
    woy = np.array([w.isocalendar()[1] for w in weeks], float)[:, None].repeat(nC, 1)
    f = {
        "own_now": L, "own_d1": L - lag(L, 1), "own_d2": L - lag(L, 2), "own_d4": L - lag(L, 4),
        "nb_now": nb, "nb_d2": nb - lag(nb, 2), "nb_n": nb_n,
        "st_now": st, "st_d2": st - lag(st, 2),
        "nat_now": nat, "nat_d2": nat - lag(nat, 2),
        "woy_sin": np.sin(2 * np.pi * woy / 52.18), "woy_cos": np.cos(2 * np.pi * woy / 52.18),
        "log_pop": np.log1p(pop)[None, :].repeat(nW, 0),
        "airport": airport[None, :].repeat(nW, 0).astype(float),
    }
    for p in PATHOGENS.values():
        f[f"p_{p}"] = np.full((nW, nC), float(p == pathogen))
    target = np.full_like(L, np.nan)
    target[:-HORIZON] = L[HORIZON:]
    return f, target


# --------------------------------------------------------------------------
# Validation
# --------------------------------------------------------------------------

def bootstrap(err_m, err_b, dir_ok, county, seed=0):
    """Cluster bootstrap over counties: CIs for MAE, skill, direction accuracy."""
    ids, inv = np.unique(county, return_inverse=True)
    n = np.bincount(inv).astype(float)
    sm, sb = np.bincount(inv, err_m), np.bincount(inv, err_b)
    sd = np.bincount(inv, dir_ok) if dir_ok is not None else None
    rng = np.random.default_rng(seed)
    mae, skill, dacc = [], [], []
    for _ in range(BOOT):
        i = rng.integers(0, len(ids), len(ids))
        m, b = sm[i].sum() / n[i].sum(), sb[i].sum() / n[i].sum()
        mae.append(m)
        skill.append(1 - m / b)
        if sd is not None:
            dacc.append(sd[i].sum() / n[i].sum())
    ci = lambda a: [round(float(np.percentile(a, 2.5)), 4), round(float(np.percentile(a, 97.5)), 4)]
    out = {
        "mae": round(float(err_m.mean()), 4), "mae_ci": ci(mae),
        "baseline_mae": round(float(err_b.mean()), 4),
        "skill": round(float(1 - err_m.mean() / err_b.mean()), 4), "skill_ci": ci(skill),
        "n_rows": int(len(err_m)), "n_counties": int(len(ids)),
    }
    if sd is not None:
        out["direction_accuracy"] = round(float(dir_ok.mean()), 4)
        out["direction_accuracy_ci"] = ci(dacc)
    out["beats_baseline"] = out["skill_ci"][0] > 0
    return out


def forest():
    return RandomForestRegressor(n_estimators=200, min_samples_leaf=20, max_features=0.5,
                                 max_samples=0.25, n_jobs=-1, random_state=0)


def category_cuts(rows):
    """Per pathogen, log1p(WVAL) cut points between CDC's categories, from the
    last year of data: midpoint between neighbouring categories' medians."""
    recent = max(r["week_end"][:10] for r in rows)
    since = (dt.date.fromisoformat(recent) - dt.timedelta(days=365)).isoformat()
    vals = {}
    for r in rows:
        if r["week_end"][:10] >= since and r.get("site_wval_category") in CATEGORIES:
            vals.setdefault((r["pathogen_target"], r["site_wval_category"]), []).append(
                np.log1p(float(r["site_wval"])))
    cuts = {}
    for p, name in PATHOGENS.items():
        meds = [np.median(vals[(p, c)]) for c in CATEGORIES if (p, c) in vals]
        cuts[name] = [round(float((a + b) / 2), 4) for a, b in zip(meds, meds[1:])]
    return cuts


def to_category(lv, cuts):
    return CATEGORIES[int(np.searchsorted(cuts, lv))]


# --------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cache", help="cache the raw CDC download here (for re-runs)")
    args = ap.parse_args()

    audit = json.load(open(os.path.join(DATA, "audit_data.json")))
    airports = json.load(open(os.path.join(DATA, "major_airports.json")))["airports"]
    rows = fetch_wval(args.cache)
    cents = fetch_centroids()

    fips = sorted(f for f in audit["counties"] if f in cents)
    ci = {f: i for i, f in enumerate(fips)}
    nC = len(fips)
    pop = np.array([audit["counties"][f]["population"] for f in fips], float)
    airport = np.zeros(nC)
    for a in airports:
        for f in a["county_fips"]:
            if f in ci:
                airport[ci[f]] = 1
    state = np.array([f[:2] for f in fips])
    site_info = {s["site_id"]: s for s in audit["sites"]}

    print("[3/5] County-week levels and neighbors")
    dates = sorted({r["week_end"][:10] for r in rows})
    w0 = dt.date.fromisoformat(dates[0])
    nW = (dt.date.fromisoformat(dates[-1]) - w0).days // 7 + 1
    weeks = [w0 + dt.timedelta(weeks=i) for i in range(nW)]
    # population-weighted mean of log1p(WVAL) over each county's sites
    num = {p: np.zeros((nW, nC)) for p in PATHOGENS.values()}
    den = {p: np.zeros((nW, nC)) for p in PATHOGENS.values()}
    unmatched = set()
    for r in rows:
        s = site_info.get(r["site"].replace("ID:", "").strip())
        p = PATHOGENS.get(r["pathogen_target"])
        if not s or not p:
            unmatched.add(r["site"])
            continue
        d = (dt.date.fromisoformat(r["week_end"][:10]) - w0).days
        if d % 7:
            continue
        w, v = d // 7, np.log1p(max(float(r["site_wval"]), 0.0))
        wt = max(s.get("population_served") or 0, 1)
        for f in s["county_fips"]:
            if f in ci:
                num[p][w, ci[f]] += wt * v
                den[p][w, ci[f]] += wt
    print(f"  {nW} weeks, {nC} counties; {len(unmatched)} site ids not in the audit (skipped)")
    L = {p: np.where(den[p] > 0, num[p] / np.where(den[p] > 0, den[p], 1), np.nan) for p in num}

    lat, lon = np.radians([cents[f][0] for f in fips]), np.radians([cents[f][1] for f in fips])
    # ponytail: dense 3k x 3k haversine, fine at county scale
    dlat, dlon = lat[:, None] - lat[None, :], lon[:, None] - lon[None, :]
    h = np.sin(dlat / 2) ** 2 + np.cos(lat)[:, None] * np.cos(lat)[None, :] * np.sin(dlon / 2) ** 2
    km = 2 * 6371 * np.arcsin(np.sqrt(h))
    A_nb = ((km <= RADIUS_KM) & (km > 0)) * pop[None, :]
    A_st = ((state[:, None] == state[None, :]) & ~np.eye(nC, dtype=bool)) * pop[None, :]
    del dlat, dlon, h, km

    print("[4/5] Training and validating")
    split_w = (dt.date.fromisoformat(SPLIT) - w0).days // 7 - HORIZON  # feature week of first test target
    holdout = np.array([zlib.crc32(f.encode()) % HOLDOUT_EVERY == 0 for f in fips])
    names_fc, names_nb = FEATURES_OWN + FEATURES_CTX, FEATURES_CTX
    cubes = {}
    X_fc, y_fc, g_fc, t_fc, X_nb, y_nb, g_nb, t_nb = ([] for _ in range(8))
    base_fc, base_nb, own_now = [], [], []
    for p, Lp in L.items():
        f, y = build_features(Lp, A_nb, A_st, pop, airport, weeks, p)
        cubes[p] = (f, Lp)
        W_idx, C_idx = np.indices(Lp.shape)
        ok_fc = ~np.isnan(Lp) & ~np.isnan(y)
        ok_nb = ~np.isnan(f["nb_now"]) & ~np.isnan(y)
        for ok, names, X, Y, G, T in ((ok_fc, names_fc, X_fc, y_fc, g_fc, t_fc),
                                      (ok_nb, names_nb, X_nb, y_nb, g_nb, t_nb)):
            X.append(np.column_stack([f[n][ok] for n in names]))
            Y.append(y[ok]); G.append(C_idx[ok]); T.append(W_idx[ok])
        base_fc.append(Lp[ok_fc]); own_now.append(Lp[ok_fc])
        base_nb.append(f["nb_now"][ok_nb])
    X_fc, y_fc, g_fc, t_fc = map(np.concatenate, (X_fc, y_fc, g_fc, t_fc))
    X_nb, y_nb, g_nb, t_nb = map(np.concatenate, (X_nb, y_nb, g_nb, t_nb))
    base_fc, base_nb, own_now = map(np.concatenate, (base_fc, base_nb, own_now))

    validation = {}
    # forecast: time split
    tr, te = t_fc < split_w, t_fc >= split_w
    m = forest().fit(X_fc[tr], y_fc[tr])
    pred = m.predict(X_fc[te])
    err_m, err_b = np.abs(pred - y_fc[te]), np.abs(base_fc[te] - y_fc[te])
    move = np.abs(y_fc[te] - own_now[te]) >= 0.05  # ignore flat weeks for direction
    dir_ok = np.where(move, np.sign(pred - own_now[te]) == np.sign(y_fc[te] - own_now[te]), np.nan)
    keep = ~np.isnan(dir_ok)
    validation["forecast"] = bootstrap(err_m, err_b, None, g_fc[te])
    validation["forecast"].update({k: v for k, v in bootstrap(err_m[keep], err_b[keep], dir_ok[keep],
                                                              g_fc[te][keep]).items() if k.startswith("direction")})
    validation["forecast"]["baseline"] = "same level as this week"
    q_fc = float(np.quantile(err_m, 0.9))
    imp = sorted(zip(names_fc, m.feature_importances_), key=lambda x: -x[1])[:6]
    validation["forecast"]["top_features"] = [[n, round(float(v), 3)] for n, v in imp]

    # neighbors-only: time split AND county holdout
    tr = (t_nb < split_w) & ~holdout[g_nb]
    te = (t_nb >= split_w) & holdout[g_nb]
    m = forest().fit(X_nb[tr], y_nb[tr])
    pred = m.predict(X_nb[te])
    err_m, err_b = np.abs(pred - y_nb[te]), np.abs(base_nb[te] - y_nb[te])
    validation["neighbors_only"] = bootstrap(err_m, err_b, None, g_nb[te])
    validation["neighbors_only"]["baseline"] = "population-weighted average of counties within 250 km"
    q_nb = float(np.quantile(err_m, 0.9))
    for k, v in validation.items():
        v["horizon_weeks"] = HORIZON
        v["error_scale"] = "absolute error in log(1 + WVAL)"
        v["interval_90_halfwidth"] = round(q_fc if k == "forecast" else q_nb, 4)
        v["trained_on"] = f"target weeks before {SPLIT}"
        v["tested_on"] = f"target weeks from {SPLIT} to {weeks[-1].isoformat()}"
    validation["neighbors_only"]["tested_on"] += f", on 1 in {HOLDOUT_EVERY} counties never used in training"

    print("[5/5] Predicting from the latest complete week")
    fc_all, nb_all = forest().fit(X_fc, y_fc), forest().fit(X_nb, y_nb)
    cuts = category_cuts(rows)
    out_counties, latest = {}, {}
    for p, (f, Lp) in cubes.items():
        counts = (~np.isnan(Lp)).sum(1)
        t = max(i for i in range(nW) if counts[i] >= 0.8 * np.median(counts[-9:-1]))
        latest[p] = weeks[t].isoformat()
        mon = ~np.isnan(Lp[t])
        est = ~mon & ~np.isnan(f["nb_now"][t])
        Xf = np.column_stack([f[n][t] for n in names_fc])[mon]
        Xn = np.column_stack([f[n][t] for n in names_nb])[est]
        for idx, P, q, monitored, ref in ((np.where(mon)[0], fc_all.predict(Xf) if mon.any() else [], q_fc, True, Lp[t]),
                                          (np.where(est)[0], nb_all.predict(Xn) if est.any() else [], q_nb, False, f["nb_now"][t])):
            for i, lv in zip(idx, P):
                ch = lv - ref[i]
                out_counties.setdefault(fips[i], {})[p] = {
                    "m": monitored,
                    "now": round(float(np.expm1(ref[i])), 2),  # own level, or neighbors' if not monitored
                    "pred": round(float(np.expm1(lv)), 2),
                    "lo": round(float(np.expm1(max(lv - q, 0))), 2),
                    "hi": round(float(np.expm1(lv + q)), 2),
                    "cat": to_category(lv, cuts[p]),
                    "trend": "rising" if ch > 0.1 else "falling" if ch < -0.1 else "steady",
                }

    def hot(p, monitored, n=15):
        items = [(f, c[p]) for f, c in out_counties.items() if p in c and c[p]["m"] == monitored]
        key = (lambda x: x[1]["pred"] - x[1]["now"]) if monitored else \
              (lambda x: x[1]["pred"] * audit["counties"][x[0]]["population"])
        return [{"fips": f, "name": audit["counties"][f]["name"], **v}
                for f, v in sorted(items, key=key, reverse=True)[:n]]

    payload = {
        "generated_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "source": f"https://data.cdc.gov/d/{WVAL_DATASET} (CDC Wastewater Viral Activity Level)",
        "horizon_weeks": HORIZON,
        "latest_week": latest,
        "categories": CATEGORIES,
        "category_cuts_log1p": cuts,
        "validation": validation,
        "caveats": [
            "Predictions are for wastewater viral activity, not case counts or hospital use.",
            "Counties without testing are estimated only from counties within 250 km; travel and other links aren't modeled.",
            "The test period covers one and a half respiratory seasons; a very different season could behave differently.",
            "Sewersheds that cross county lines count toward every county they serve.",
            "Ranges are 90% intervals from test-period errors, not guarantees.",
        ],
        "top_rising_monitored": {p: hot(p, True) for p in PATHOGENS.values()},
        "top_untested_likely_high": {p: hot(p, False) for p in PATHOGENS.values()},
        "counties": out_counties,
    }
    path = os.path.join(DATA, "spread.json")
    with open(path, "w") as fh:
        json.dump(payload, fh, separators=(",", ":"))
    print(f"  wrote {path} ({os.path.getsize(path) // 1024} KB)")

    for k, v in validation.items():
        print(f"\n{k}: MAE {v['mae']} (95% CI {v['mae_ci']}) vs baseline {v['baseline_mae']}; "
              f"skill {v['skill']} (95% CI {v['skill_ci']}); beats baseline: {v['beats_baseline']}")
        if "direction_accuracy" in v:
            print(f"  direction right {v['direction_accuracy']} (95% CI {v['direction_accuracy_ci']})")
    print("latest weeks:", latest)


if __name__ == "__main__":
    main()
