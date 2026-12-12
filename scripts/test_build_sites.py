"""Quick self-check for build_sites: python3 scripts/test_build_sites.py"""
import datetime as dt
from fetch_cdc_data import build_sites


def row(site, last, pop, source, pathogen="COVID-19", first="2022-01-01"):
    return {"site_id": site, "wwtp_id": None, "last_date": last, "first_date": first,
            "population_served": pop, "county_fips": ["48029"], "county_names": None,
            "jurisdiction": "tx", "sample_location": "wwtp", "source": source, "pathogen": pathogen}


sites = {s["site_id"]: s for s in build_sites([
    row("1", "2023-09-01", 630000, "CDC_Biobot"),                 # old, big population
    row("1", "2026-12-01", 12000, "State_Territory", "Measles"),  # newest wins, pop stays max
    row("2", "2026-12-01", 5, "WastewaterSCAN"),                  # tie on date: State wins
    row("2", "2026-12-01", 7, "State_Territory"),
    row("3", "2030-01-01", 9, "State_Territory"),                 # future typo: dropped
], today=dt.date(2026, 12, 12))}

assert sites["1"]["last_date"] == "2026-12-01"
assert sites["1"]["population_served"] == 630000
assert sites["1"]["source"] == "State_Territory"
assert sites["1"]["pathogens"] == ["COVID-19", "Measles"]
assert sites["2"]["source"] == "State_Territory"
assert "3" not in sites
print("ok")
