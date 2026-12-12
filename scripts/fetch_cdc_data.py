#!/usr/bin/env python3
"""
Wastewater Blindspot Auditor - data pipeline.

Pulls CDC's public National Wastewater Surveillance System (NWSS) data,
checks each sampling site's "heartbeat" (when it last reported), joins
that with Census county populations and major airports, and writes:

  data/audit_data.json   - everything the map needs
  data/blind_spots.csv   - ranked list of the worst gaps

Standard library only, so it runs on any Python 3.8+ with no installs.

Usage:
  python scripts/fetch_cdc_data.py
  python scripts/fetch_cdc_data.py --stale-days 21 --dark-days 90
  python scripts/fetch_cdc_data.py --dataset ymmh-divb     (flu only; default is every pathogen)

Definitions (also shown on the site):
  Active    - site reported within --stale-days of the newest date in the dataset
  Stale     - last report between --stale-days and --dark-days ago
  Gone dark - no report for more than --dark-days
  No site   - county has no NWSS site in CDC's public data, ever
              (it may still be covered by a program that doesn't report to CDC)

Days are counted from the newest date anywhere in the dataset rather than
from today, so normal CDC reporting lag doesn't make every site look stale.
"""

import argparse
import csv
import datetime as dt
import json
import math
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

# python.org's macOS Python ships without CA certificates, so HTTPS fails with
# CERTIFICATE_VERIFY_FAILED. Fall back to the system bundle when nothing is set.
if "SSL_CERT_FILE" not in os.environ and os.path.exists("/etc/ssl/cert.pem"):
    os.environ["SSL_CERT_FILE"] = "/etc/ssl/cert.pem"

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")

SOCRATA = "https://data.cdc.gov"
# Census county population estimates. Plain CSV, no API key needed
# (api.census.gov started requiring one). Newest vintage first.
CENSUS_URLS = [
    ("2025", "https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/totals/co-est2025-alldata.csv"),
    ("2024", "https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/counties/totals/co-est2024-alldata.csv"),
]

# Possible column names in the CDC dataset, in order of preference.
# Checked against "CDC Wastewater Data for SARS-CoV-2" (j9g8-acpt) on 12 Dec 2026:
# site, state_territory, source, county_fips, counties_served,
# population_served, sample_collect_date, sample_location (wwtp / upstream).
# The script picks whichever ones the dataset actually has.
CANDIDATES = {
    "site": ["site", "key_plot_id", "wwtp_id", "sewershed_id"],
    "wwtp": ["wwtp_id"],
    "date": ["sample_collect_date", "date_end", "date"],
    "pop": ["population_served"],
    "fips": ["county_fips", "counties_fips", "fips"],
    "county_names": ["counties_served", "county_names", "counties"],
    "juris": ["state_territory", "wwtp_jurisdiction", "reporting_jurisdiction", "jurisdiction"],
    "location": ["sample_location"],
    "source": ["source"],
}


# --------------------------------------------------------------------------
# HTTP helpers
# --------------------------------------------------------------------------

def get_json(url, retries=3):
    headers = {"User-Agent": "wastewater-blindspot-auditor (hackathon project)"}
    token = os.environ.get("SOCRATA_APP_TOKEN")
    if token and url.startswith(SOCRATA):
        headers["X-App-Token"] = token
    last_err = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
            last_err = e
            body = ""
            if isinstance(e, urllib.error.HTTPError):
                try:
                    body = e.read().decode("utf-8")[:500]
                except Exception:
                    pass
            print(f"  ! request failed ({e}) {body}", file=sys.stderr)
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"Giving up on {url}: {last_err}")


def soql(dataset, params):
    return f"{SOCRATA}/resource/{dataset}.json?" + urllib.parse.urlencode(params)


# --------------------------------------------------------------------------
# 1. CDC NWSS data
# --------------------------------------------------------------------------

def discover_columns(dataset):
    """Return the dataset's field names, from metadata or a sample row."""
    try:
        meta = get_json(f"{SOCRATA}/api/views/{dataset}.json")
        cols = [c["fieldName"] for c in meta.get("columns", [])]
        if cols:
            print(f"  dataset title: {meta.get('name')}")
            return cols
    except Exception as e:
        print(f"  (metadata lookup failed, falling back to sample rows: {e})")
    rows = get_json(soql(dataset, {"$limit": 50}))
    cols = sorted({k for row in rows for k in row})
    return cols


def pick(cols, key, required=True):
    for name in CANDIDATES[key]:
        if name in cols:
            return name
    if required:
        raise SystemExit(
            f"Could not find a '{key}' column. Columns available:\n  "
            + ", ".join(cols)
            + f"\nAdd the right name to CANDIDATES['{key}'] at the top of this script."
        )
    return None


# CDC's public per-sample NWSS datasets. They share one site-id space, so a
# site counts as reporting if it sent a sample for ANY of these.
DATASETS = {
    "j9g8-acpt": "COVID-19",
    "ymmh-divb": "Influenza A",
    "45cq-cw4i": "RSV",
    "akvg-8vrb": "Measles",
    "mtpu-urpp": "H5 bird flu",
    "xpxn-rzgz": "Mpox",
}


def fetch_sites(dataset):
    """Grouped rows for one dataset: site, date range, population, counties."""
    print(f"  dataset {dataset} ({DATASETS.get(dataset, '?')})")
    cols = discover_columns(dataset)
    c = {k: pick(cols, k, required=k in ("site", "date")) for k in CANDIDATES}
    print("  using columns:", {k: v for k, v in c.items() if v})

    # Group by site + the descriptive fields, taking the latest date for each
    # combination. This keeps the download small (thousands of rows, not
    # millions) and avoids taking max() of text-typed numbers.
    group = [v for k, v in c.items() if v and k != "date"]
    group = list(dict.fromkeys(group))  # de-duplicate, keep order
    select = ", ".join(group + [f"max({c['date']}) AS last_date",
                                f"min({c['date']}) AS first_date"])
    rows, offset, page = [], 0, 50000
    while True:
        batch = get_json(soql(dataset, {
            "$select": select,
            "$group": ", ".join(group),
            "$order": c["site"],
            "$limit": page,
            "$offset": offset,
        }))
        rows.extend(batch)
        print(f"  fetched {len(rows)} grouped rows")
        if len(batch) < page:
            break
        offset += page

    out = []
    for r in rows:
        out.append({
            "site_id": r.get(c["site"]),
            "wwtp_id": r.get(c["wwtp"]) if c["wwtp"] else None,
            "last_date": (r.get("last_date") or "")[:10],
            "first_date": (r.get("first_date") or "")[:10],
            "population_served": to_int(r.get(c["pop"])) if c["pop"] else 0,
            "county_fips": split_fips(r.get(c["fips"])) if c["fips"] else [],
            "county_names": r.get(c["county_names"]) if c["county_names"] else None,
            "jurisdiction": r.get(c["juris"]) if c["juris"] else None,
            "sample_location": r.get(c["location"]) if c["location"] else None,
            "source": r.get(c["source"]) if c["source"] else None,
            "pathogen": DATASETS.get(dataset, dataset),
        })
    return out


def build_sites(rows, today=None):
    """One record per site, from the grouped rows of every dataset.

    - Descriptive fields come from the site's newest row; ties go to the
      State_Territory row, then by source name, so runs are repeatable.
    - population_served is the site's largest reported value: CDC sometimes
      re-reports a big plant with a tiny figure (San Antonio fell from 630k to
      12k), which would make an active county look uncovered.
    - Dates after today are dropped so one typo can't mark every site dark.
    """
    today = (today or dt.date.today()).isoformat()
    rows = [r for r in rows if r["site_id"] and r["last_date"] and r["last_date"] <= today]
    rows.sort(key=lambda r: (r["last_date"], r["source"] == "State_Territory", r["source"] or ""))
    sites = {}
    for r in rows:  # oldest first, so the newest row overwrites
        prev = sites.get(r["site_id"])
        site = dict(r)
        site.pop("pathogen")
        if prev:
            site["population_served"] = max(prev["population_served"], r["population_served"])
            site["first_date"] = min(filter(None, [prev["first_date"], r["first_date"]]), default="")
            site["pathogens"] = prev["pathogens"]
        else:
            site["pathogens"] = []
        if r["pathogen"] not in site["pathogens"]:
            site["pathogens"].append(r["pathogen"])
        sites[r["site_id"]] = site
    print(f"  {len(sites)} unique sampling sites")
    return list(sites.values())


def to_int(v):
    try:
        return int(float(str(v).replace(",", "")))
    except (TypeError, ValueError):
        return 0


# Connecticut swapped its 8 counties for 9 planning regions in 2022. CDC still
# tags sites with the old county codes; Census only has the regions. Map each
# old county to the region(s) it mostly overlaps.
# ponytail: approximate many-to-many crosswalk, swap in Census's town-level
# relationship file if CT accuracy ever matters.
CT_OLD_TO_REGION = {
    "09001": ["09120", "09190"],  # Fairfield  -> Greater Bridgeport, Western
    "09003": ["09110"],           # Hartford   -> Capitol
    "09005": ["09160"],           # Litchfield -> Northwest Hills
    "09007": ["09130"],           # Middlesex  -> Lower CT River Valley
    "09009": ["09170", "09140"],  # New Haven  -> South Central, Naugatuck Valley
    "09011": ["09180"],           # New London -> Southeastern
    "09013": ["09110"],           # Tolland    -> Capitol
    "09015": ["09150"],           # Windham    -> Northeastern
}


def split_fips(v):
    """'6073, 6059' -> ['06073', '06059']"""
    if not v:
        return []
    out = []
    for part in str(v).replace(";", ",").split(","):
        part = part.strip().split(".")[0]
        if part.isdigit():
            f = part.zfill(5)
            out.extend(CT_OLD_TO_REGION.get(f, [f]))
    return list(dict.fromkeys(out))


# --------------------------------------------------------------------------
# 2. Census county populations
# --------------------------------------------------------------------------

def fetch_counties():
    print("[2/4] Census county populations")
    for year, url in CENSUS_URLS:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "wastewater-blindspot-auditor"})
            with urllib.request.urlopen(req, timeout=120) as r:
                text = r.read().decode("latin-1")  # file is Latin-1 (e.g. Doña Ana)
            counties = {}
            for row in csv.DictReader(text.splitlines()):
                if row["SUMLEV"] != "050":  # 050 = county; skip state totals
                    continue
                fips = row["STATE"].zfill(2) + row["COUNTY"].zfill(3)
                counties[fips] = {"name": f"{row['CTYNAME']}, {row['STNAME']}",
                                  "population": to_int(row[f"POPESTIMATE{year}"])}
            print(f"  {len(counties)} counties, {year} estimates")
            return counties
        except Exception as e:
            print(f"  ! {url}: {e}")
    raise SystemExit("Could not download Census county populations.")


# --------------------------------------------------------------------------
# 3. Audit
# --------------------------------------------------------------------------

def site_status(days, stale_days, dark_days):
    if days <= stale_days:
        return "active"
    if days <= dark_days:
        return "stale"
    return "dark"


def audit(sites, counties, airports, stale_days, dark_days, airport_weight):
    print("[3/4] Auditing")
    newest = max(s["last_date"] for s in sites)
    ref = dt.date.fromisoformat(newest)

    county_sites = {}
    for s in sites:
        s["days_since_report"] = (ref - dt.date.fromisoformat(s["last_date"])).days
        s["status"] = site_status(s["days_since_report"], stale_days, dark_days)
        # CDC excludes upstream (non-treatment-plant) samples from population
        # totals because they double-count people already in a plant's sewershed.
        upstream = (s.get("sample_location") or "").lower().startswith("upstream")
        s["counts_toward_population"] = not upstream and s["population_served"] > 0
        for f in s["county_fips"]:
            county_sites.setdefault(f, []).append(s)

    airport_by_county = {}
    for a in airports:
        for f in a["county_fips"]:
            airport_by_county.setdefault(f, []).append(a["code"])

    rank_order = {"active": 0, "stale": 1, "dark": 2}
    out = {}
    for fips, info in counties.items():
        pop = info["population"]
        here = county_sites.get(fips, [])
        active_served = 0.0
        for s in here:
            if s["status"] == "active" and s["counts_toward_population"]:
                # A sewershed that spans several counties: split its population
                # across those counties in proportion to their size.
                listed = [counties.get(f, {}).get("population", 0) for f in s["county_fips"]]
                total = sum(listed) or 1
                active_served += s["population_served"] * pop / total
        coverage = min(1.0, active_served / pop) if pop else 0.0

        if not here:
            status = "none"
        else:
            status = min((s["status"] for s in here), key=rank_order.get)

        uncovered = round(pop * (1 - coverage))
        has_airport = fips in airport_by_county
        score = round(uncovered * (airport_weight if has_airport else 1))
        out[fips] = {
            "fips": fips,
            "name": info["name"],
            "population": pop,
            "status": status,  # best status among its sites, or "none"
            "coverage": round(coverage, 3),
            "uncovered_population": uncovered,
            "sites_total": len(here),
            "sites_active": sum(s["status"] == "active" for s in here),
            "sites_stale": sum(s["status"] == "stale" for s in here),
            "sites_dark": sum(s["status"] == "dark" for s in here),
            "last_report": max((s["last_date"] for s in here), default=None),
            "airports": airport_by_county.get(fips, []),
            "risk_score": score,
        }

    ranked = sorted((c for c in out.values() if c["uncovered_population"] > 0),
                    key=lambda c: c["risk_score"], reverse=True)
    for i, c in enumerate(ranked, 1):
        c["rank"] = i

    by_source, dark_years = {}, {}
    for s in sites:
        src = s.get("source") or "unknown"
        by_source.setdefault(src, {"active": 0, "stale": 0, "dark": 0})[s["status"]] += 1
        if s["status"] == "dark":
            y = s["last_date"][:4]
            dark_years[y] = dark_years.get(y, 0) + 1

    us_pop = sum(c["population"] for c in counties.values())
    covered = sum(c["population"] - c["uncovered_population"] for c in out.values())
    big = [c for c in out.values() if c["population"] >= 500000]
    summary = {
        "reference_date": newest,
        "sites_total": len(sites),
        "sites_active": sum(s["status"] == "active" for s in sites),
        "sites_stale": sum(s["status"] == "stale" for s in sites),
        "sites_dark": sum(s["status"] == "dark" for s in sites),
        "us_population": us_pop,
        "population_covered_active": round(covered),
        "pct_population_covered_active": round(100 * covered / us_pop, 1) if us_pop else 0,
        "counties_total": len(out),
        "counties_no_site": sum(c["status"] == "none" for c in out.values()),
        "counties_gone_dark": sum(c["status"] == "dark" for c in out.values()),
        "big_counties_500k_plus": len(big),
        "big_counties_without_active_site": sum(c["sites_active"] == 0 for c in big),
        "sites_by_source": by_source,
        "dark_sites_by_last_year": dict(sorted(dark_years.items())),
        "airport_counties_without_active_site": sorted(
            {code for c in out.values() if c["airports"] and c["sites_active"] == 0
             for code in c["airports"]}),
    }
    return summary, out, ranked


# --------------------------------------------------------------------------
# 4. Write outputs
# --------------------------------------------------------------------------

def write_outputs(datasets, args, summary, counties, ranked, sites):
    print("[4/4] Writing outputs")
    os.makedirs(DATA, exist_ok=True)
    payload = {
        "generated_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "source": {
            "nwss_dataset": f"{SOCRATA}/d/{datasets[0]}",  # kept for app.js
            "nwss_datasets": {DATASETS.get(d, d): f"{SOCRATA}/d/{d}" for d in datasets},
            "census": "US Census Bureau county population estimates (co-est alldata CSV)",
            "airports": "data/major_airports.json (hand-built, see note in file)",
        },
        "method": {
            "stale_days": args.stale_days,
            "dark_days": args.dark_days,
            "airport_weight": args.airport_weight,
            "days_measured_from": "newest report date in the dataset",
            "risk_score": "people not covered by an active site x airport_weight if the county has a major airport",
            "caveats": [
                "A site counts as reporting if it sent a sample for any pathogen CDC publishes (COVID-19, flu A, RSV, measles, H5 bird flu, mpox). Polio and norovirus have no public site-level CDC data.",
                "Population served is each site's largest reported value, because CDC sometimes re-reports a large plant with a much smaller figure.",
                "Only programs that report to CDC's public NWSS dataset are counted (state/territory programs, CDC contractors, and WastewaterSCAN). Local or private testing that doesn't report to CDC is invisible here.",
                "Sewersheds that cross county lines are split by county population, an approximation.",
                "Population served is as reported to CDC. Overlapping sewersheds can double-count people.",
                "Airport location is by county, not by the treatment plant that actually serves the airport.",
                "Connecticut sites are mapped from old counties to the 2022 planning regions, an approximation.",
                "Territories without Census county estimates (e.g. Guam, US Virgin Islands) are left out.",
            ],
        },
        "summary": summary,
        "counties": counties,
        "sites": sites,
    }
    path = os.path.join(DATA, "audit_data.json")
    with open(path, "w") as f:
        json.dump(payload, f, separators=(",", ":"))
    print(f"  {path} ({os.path.getsize(path) // 1024} KB)")

    csv_path = os.path.join(DATA, "blind_spots.csv")
    fields = ["rank", "fips", "name", "population", "status", "coverage",
              "uncovered_population", "sites_total", "sites_active", "sites_stale",
              "sites_dark", "last_report", "airports", "risk_score"]
    with open(csv_path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for c in ranked:
            row = {k: c.get(k) for k in fields}
            row["airports"] = " ".join(c["airports"])
            w.writerow(row)
    print(f"  {csv_path} ({len(ranked)} counties)")


def print_summary(summary, ranked):
    s = summary
    print("\n=== SANITY CHECK: compare these with CDC's own dashboard ===")
    print(f"Data current to:          {s['reference_date']}")
    print(f"Sampling sites:           {s['sites_total']}  "
          f"(active {s['sites_active']}, stale {s['sites_stale']}, gone dark {s['sites_dark']})")
    print(f"US pop. covered (active): {s['pct_population_covered_active']}%")
    print(f"Counties with no site:    {s['counties_no_site']} of {s['counties_total']}")
    print(f"500k+ counties, no active site: {s['big_counties_without_active_site']} "
          f"of {s['big_counties_500k_plus']}")
    print(f"Airports in counties with no active site: "
          f"{', '.join(s['airport_counties_without_active_site']) or 'none'}")
    print("Sites by source (active/stale/dark): " + "; ".join(
        f"{k} {v['active']}/{v['stale']}/{v['dark']}" for k, v in s["sites_by_source"].items()))
    print("Gone-dark sites by year of last report: " + ", ".join(
        f"{y}: {n}" for y, n in s["dark_sites_by_last_year"].items()))
    print("\nTop 10 blind spots:")
    for c in ranked[:10]:
        ap = f" [{' '.join(c['airports'])}]" if c["airports"] else ""
        print(f"  {c['rank']:>2}. {c['name']}{ap}: {c['uncovered_population']:,} people uncovered, "
              f"status={c['status']}, last report {c['last_report'] or 'never'}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--dataset", action="append", help="CDC Socrata dataset id; repeat for several (default: all in DATASETS)")
    p.add_argument("--stale-days", type=int, default=30)
    p.add_argument("--dark-days", type=int, default=60)
    p.add_argument("--airport-weight", type=float, default=2.0)
    args = p.parse_args()
    if args.dark_days <= args.stale_days:
        raise SystemExit("--dark-days must be larger than --stale-days")

    with open(os.path.join(DATA, "major_airports.json")) as f:
        airports = json.load(f)["airports"]

    datasets = args.dataset or list(DATASETS)
    print("[1/4] CDC NWSS data")
    sites = build_sites([r for d in datasets for r in fetch_sites(d)])
    if not sites:
        raise SystemExit("No sites returned. Check the dataset id.")
    counties = fetch_counties()
    summary, county_out, ranked = audit(sites, counties, airports,
                                        args.stale_days, args.dark_days, args.airport_weight)
    write_outputs(datasets, args, summary, county_out, ranked, sites)
    print_summary(summary, ranked)


if __name__ == "__main__":
    main()
