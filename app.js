/* Undercurrent — U.S. wastewater surveillance audit front end.
 *
 * Reads data/audit_data.json (made by scripts/fetch_cdc_data.py) and
 * data/major_airports.json, then draws the county map, stat tiles and
 * ranked table. Site statuses are recomputed in the browser so the
 * "Stale after" / "Gone dark after" dropdowns update everything live.
 */

const MAP_URL = "https://cdn.jsdelivr.net/npm/us-atlas@3/counties-albers-10m.json";
const DATA_URL = "data/audit_data.json";
const AIRPORTS_URL = "data/major_airports.json";

const STATUS = {
  active: { label: "Active", color: "var(--active)" },
  stale: { label: "Stale", color: "var(--stale)" },
  dark: { label: "Gone dark", color: "var(--dark)" },
  none: { label: "No site in CDC data", color: "var(--none)" },
};
const RANK = { active: 0, stale: 1, dark: 2, none: 3 };

// The map's county shapes (us-atlas) predate 2022. The data uses newer codes:
// Connecticut's 9 planning regions replaced its 8 counties, and Alaska's
// Valdez-Cordova (02261) split into Chugach (02063) and Copper River (02066).
// Each old shape is colored from the newer area(s) it covers. Mirrors
// CT_OLD_TO_REGION in scripts/fetch_cdc_data.py.
const SHAPE_TO_DATA = {
  "09001": ["09120", "09190"], // Fairfield  -> Greater Bridgeport, Western
  "09003": ["09110"],          // Hartford   -> Capitol
  "09005": ["09160"],          // Litchfield -> Northwest Hills
  "09007": ["09130"],          // Middlesex  -> Lower CT River Valley
  "09009": ["09170", "09140"], // New Haven  -> South Central, Naugatuck Valley
  "09011": ["09180"],          // New London -> Southeastern
  "09013": ["09110"],          // Tolland    -> Capitol
  "09015": ["09150"],          // Windham    -> Northeastern
  "02261": ["02063", "02066"], // Valdez-Cordova -> Chugach, Copper River
};
const TABLE_ROWS = 100;

const fmt = (n) => (n == null ? "–" : Math.round(n).toLocaleString("en-US"));
const pct = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const $ = (id) => document.getElementById(id);

const state = {
  data: null,
  airports: [],
  countySites: {},   // fips -> [site]
  results: {},       // fips -> computed county record
  ranked: [],
  selected: null,
  features: [],
};

init().catch(showError);

// The site is several pages sharing this script. Each part below runs only if
// its elements are on the current page.
async function init() {
  // Old single-page links (…/#county=48201) now live on the map page.
  if (!$("map") && /(^#|&)county=/.test(location.hash)) return location.replace(`map.html${location.hash}`);
  // Old section links from the one-page site (…/#method, …/#rankings) go to
  // the page that now holds that section, unless this page has it.
  const OLD_SECTIONS = {
    explore: "map.html", map: "map.html", details: "map.html",
    rankings: "rankings.html", method: "method.html",
    built: "method.html#built", context: "method.html#context", trend: "index.html",
  };
  const section = decodeURIComponent(location.hash.slice(1));
  if (section && OLD_SECTIONS[section] && !document.getElementById(section)) {
    return location.replace(OLD_SECTIONS[section]);
  }
  const hasMap = !!$("map");
  const [data, airportFile, us] = await Promise.all([
    fetchJson(DATA_URL, { ttlMs: 600000 }),
    fetchJson(AIRPORTS_URL, { ttlMs: 600000 }),
    hasMap ? fetchJson(MAP_URL, { immutable: true }) : null,
  ]);
  state.data = data;
  // The "which sites go dark next" forecast is optional. Data turns it on by
  // adding "forecast_file": "data/forecast.json" to audit_data.json, so pages
  // never request a file that isn't there (a 404 shows as an error).
  const forecast = data.forecast_file && (hasMap || $("ranked"))
    ? await fetchJson(data.forecast_file, { ttlMs: 600000 }).catch(() => null)
    : null;
  state.forecast = forecast && forecast.sites && forecast.counties ? forecast : null;
  state.airports = airportFile.airports || [];

  for (const s of data.sites) {
    for (const f of s.county_fips || []) (state.countySites[f] ||= []).push(s);
  }

  // Default the dropdowns to whatever thresholds the pipeline used.
  const hasControls = !!$("f-stale");
  if (hasControls) {
    setSelect("f-stale", data.method.stale_days);
    setSelect("f-dark", data.method.dark_days);
    fillPathogenFilter();
    fillStateFilter();
  }
  if ($("f-search")) fillSearch();
  if (state.forecast) setupForecast();
  renderStatic();
  if ($("timeline")) renderTimeline();
  if (hasMap) drawMap(us);
  const startCounty = hasControls ? readHash() : null;
  for (const id of ["f-pathogen", "f-state", "f-status", "f-noactive", "f-airport", "f-stale", "f-dark", "f-risk"]) {
    $(id)?.addEventListener("change", update);
  }
  $("export")?.addEventListener("click", exportCsv);
  $("f-search")?.addEventListener("change", onSearch);
  $("f-search")?.addEventListener("keydown", (e) => { if (e.key === "Enter") onSearch(); });
  $("d-close")?.addEventListener("click", closeDetails);
  $("d-share")?.addEventListener("click", copyLink);
  // Picking a state flies the map to it (after the filter has been applied).
  if (hasMap) $("f-state")?.addEventListener("change", onStateChange);
  update();
  if (startCounty && (shapeRecord(startCounty))) openCounty(startCounty, { scroll: true });
  else if (hasMap && $("f-state")?.value) zoomToView();
}

async function fetchJson(url, { immutable = false, ttlMs = 0 } = {}) {
  const key = ttlMs ? `uc_cache_v1:${url}` : null;
  if (key) {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed.t < ttlMs) return parsed.d;
      }
    } catch {}
  }
  const r = await fetch(url, { cache: immutable ? "force-cache" : "default" });
  if (!r.ok) throw new Error(`Could not load ${url} (HTTP ${r.status})`);
  const data = await r.json();
  if (key) {
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch {}
  }
  return data;
}

function showError(err) {
  console.error(err);
  if ($("asof")) $("asof").textContent = "";
  if (!document.querySelector("main")) return;
  const box = document.createElement("div");
  box.className = "error";
  box.innerHTML = `<b>No data yet.</b> ${escapeHtml(err.message)}.<br>
    Run <code>python3 scripts/fetch_cdc_data.py</code> to create <code>data/audit_data.json</code>,
    then commit it. If you opened this file directly from your computer, start a local server
    instead: <code>python3 -m http.server</code> and visit <code>http://localhost:8000</code>.`;
  document.querySelector("main").prepend(box);
}

function setSelect(id, value) {
  const sel = $(id);
  if (value == null) return;
  if (![...sel.options].some((o) => o.value === String(value))) {
    sel.add(new Option(`${value} days`, String(value)));
  }
  sel.value = String(value);
}

/* ---------------- Core calculation (mirrors the Python pipeline) ---------------- */

function activePathogen() {
  return $("f-pathogen")?.value || "";
}

function siteMatchesPathogen(s, pathogen) {
  return !pathogen || (s.pathogens || []).includes(pathogen);
}

function fillPathogenFilter() {
  const sel = $("f-pathogen");
  if (!sel) return;
  const order = ["COVID-19", "Influenza A", "RSV", "H5 bird flu", "Measles", "Mpox"];
  const found = new Set();
  for (const s of state.data.sites) for (const p of s.pathogens || []) found.add(p);
  const list = [...order.filter((p) => found.has(p)), ...[...found].filter((p) => !order.includes(p)).sort()];
  for (const p of list) sel.add(new Option(p, p));
}

function compute(staleDays, darkDays, pathogen = "") {
  const { counties, method } = state.data;
  const weight = method.airport_weight || 2;
  const airportsByCounty = {};
  for (const a of state.airports) {
    for (const f of a.county_fips) (airportsByCounty[f] ||= []).push(a.code);
  }

  const siteStatus = (s) =>
    s.days_since_report <= staleDays ? "active" : s.days_since_report <= darkDays ? "stale" : "dark";
  for (const s of state.data.sites) s._status = siteStatus(s);

  const results = {};
  for (const [fips, c] of Object.entries(counties)) {
    const here = (state.countySites[fips] || []).filter((s) => siteMatchesPathogen(s, pathogen));
    let served = 0;
    for (const s of here) {
      if (s._status !== "active" || !s.counts_toward_population) continue;
      const total = s.county_fips.reduce((t, f) => t + (counties[f]?.population || 0), 0) || 1;
      served += (s.population_served * c.population) / total;
    }
    const coverage = c.population ? Math.min(1, served / c.population) : 0;
    const status = here.length
      ? here.map((s) => s._status).sort((a, b) => RANK[a] - RANK[b])[0]
      : "none";
    const uncovered = Math.round(c.population * (1 - coverage));
    const airports = airportsByCounty[fips] || [];
    results[fips] = {
      fips,
      name: c.name,
      stateName: c.name.split(", ").pop(),
      population: c.population,
      status,
      coverage,
      uncovered,
      sitesTotal: here.length,
      sitesActive: here.filter((s) => s._status === "active").length,
      sitesStale: here.filter((s) => s._status === "stale").length,
      sitesDark: here.filter((s) => s._status === "dark").length,
      lastReport: here.reduce((m, s) => (s.last_date > m ? s.last_date : m), "") || null,
      airports,
      score: Math.round(uncovered * (airports.length ? weight : 1)),
    };
  }
  const ranked = Object.values(results)
    .filter((c) => c.uncovered > 0)
    .sort((a, b) => b.score - a.score);
  ranked.forEach((c, i) => (c.rank = i + 1));
  return { results, ranked };
}

function summarize(results, pathogen = "") {
  const sites = state.data.sites.filter((s) => siteMatchesPathogen(s, pathogen));
  const all = Object.values(results);
  const usPop = all.reduce((t, c) => t + c.population, 0);
  const covered = all.reduce((t, c) => t + (c.population - c.uncovered), 0);
  const big = all.filter((c) => c.population >= 500000);
  const airportsUncovered = new Set();
  for (const c of all) if (c.airports.length && c.sitesActive === 0) c.airports.forEach((a) => airportsUncovered.add(a));
  return {
    sitesTotal: sites.length,
    active: sites.filter((s) => s._status === "active").length,
    stale: sites.filter((s) => s._status === "stale").length,
    dark: sites.filter((s) => s._status === "dark").length,
    pctCovered: usPop ? covered / usPop : 0,
    countiesTotal: all.length,
    countiesNone: all.filter((c) => c.status === "none").length,
    bigTotal: big.length,
    bigNoActive: big.filter((c) => c.sitesActive === 0).length,
    airportsUncovered: [...airportsUncovered].sort(),
  };
}

/* ---------------- Rendering ---------------- */

function update() {
  const staleDays = +($("f-stale")?.value ?? state.data.method.stale_days);
  let darkDays = +($("f-dark")?.value ?? state.data.method.dark_days);
  if (darkDays <= staleDays) {
    darkDays = staleDays + 1;
  }
  const pathogen = activePathogen();
  const { results, ranked } = compute(staleDays, darkDays, pathogen);
  state.results = results;
  state.ranked = ranked;
  const summary = summarize(results, pathogen);
  if ($("stats")) renderStats(summary, staleDays, darkDays);
  if ($("pathogen-note")) {
    const pn = $("pathogen-note");
    if (pathogen) {
      pn.hidden = false;
      pn.textContent =
        `${pathogen} only: ${fmt(summary.active)} active sites (${pct(summary.pctCovered)} of US population covered · ` +
        `${fmt(summary.airportsUncovered.length)} of ${state.airports.length} major airports without an active site). ` +
        `Heartbeat reflects each site's latest CDC report.`;
    } else {
      pn.hidden = true;
      pn.textContent = "";
    }
  }
  if ($("by-source")) renderBreakdown(pathogen);
  if (gCounties) paintMap();
  if ($("ranked")) renderTable();
  if (state.selected && $("details")) { renderDetails(); renderMapCard(); }
  if ($("f-stale")) writeHash();
}

// Record to show for a map shape: the county itself, or a combination of the
// newer areas an old shape covers (see SHAPE_TO_DATA).
function shapeRecord(id) {
  if (state.results[id]) return state.results[id];
  const parts = (SHAPE_TO_DATA[id] || []).map((f) => state.results[f]).filter(Boolean);
  if (!parts.length) return null;
  if (parts.length === 1) return { ...parts[0], shapeNote: true, parts };
  const pop = parts.reduce((t, c) => t + c.population, 0);
  const uncovered = parts.reduce((t, c) => t + c.uncovered, 0);
  return {
    fips: id,
    name: parts.map((c) => c.name.split(", ")[0]).join(" + ") + ", " + parts[0].stateName,
    stateName: parts[0].stateName,
    population: pop,
    status: parts.map((c) => c.status).sort((a, b) => RANK[a] - RANK[b])[0],
    coverage: pop ? 1 - uncovered / pop : 0,
    uncovered,
    sitesTotal: parts.reduce((t, c) => t + c.sitesTotal, 0),
    sitesActive: parts.reduce((t, c) => t + c.sitesActive, 0),
    sitesStale: parts.reduce((t, c) => t + c.sitesStale, 0),
    sitesDark: parts.reduce((t, c) => t + c.sitesDark, 0),
    lastReport: parts.reduce((m, c) => (c.lastReport && c.lastReport > m ? c.lastReport : m), "") || null,
    airports: [...new Set(parts.flatMap((c) => c.airports))],
    rank: Math.min(...parts.map((c) => c.rank || Infinity)),
    shapeNote: true,
    parts,
  };
}

function shapeIsSelected(id) {
  return id === state.selected || (SHAPE_TO_DATA[id] || []).includes(state.selected);
}

function filters() {
  return {
    st: $("f-state")?.value || "",
    status: $("f-status")?.value || "",
    noActive: !!$("f-noactive")?.checked,
    airport: !!$("f-airport")?.checked,
  };
}

function matches(c, f) {
  if (!c) return false;
  if (f.st && c.stateName !== f.st) return false;
  if (f.status && c.status !== f.status) return false;
  if (f.noActive && c.sitesActive > 0) return false;
  if (f.airport && !c.airports.length) return false;
  return true;
}

function renderStatic() {
  const { data } = state;
  if ($("asof")) $("asof").textContent =
    `CDC data current to ${data.summary.reference_date}. Audit run ${data.generated_at.slice(0, 10)}.`;

  renderLegend();

  const caveats = [
    ...(data.method.caveats || []),
    "A county with no site here may still be tested by a local or private program that doesn't report to CDC.",
    "This tool doesn't test water. It audits the public reporting network.",
  ];
  if ($("caveats")) $("caveats").innerHTML = caveats.map((c) => `<li>${escapeHtml(c)}</li>`).join("");

  if ($("method-note")) $("method-note").textContent =
    `Days are counted from the newest report anywhere in the dataset (${data.summary.reference_date}), ` +
    `so normal reporting delays don't make every site look late.`;

  const src = data.source;
  if ($("sources")) {
    // One link per CDC dataset, so anyone can check our numbers at the source.
    const sets = src.nwss_datasets || { "COVID-19": src.nwss_dataset };
    const cdc = Object.entries(sets)
      .map(([name, url]) => `<a href="${escapeHtml(url)}">${escapeHtml(name)}</a>`).join(", ");
    // Data may add source.census_vintage; the pipeline currently loads the
    // Vintage 2025 file (July 1, 2025 populations).
    const vintage = src.census_vintage || "2025";
    const censusUrl = src.census_url ||
      `https://www2.census.gov/programs-surveys/popest/datasets/2020-${vintage}/counties/totals/co-est${vintage}-alldata.csv`;
    $("sources").innerHTML =
      `CDC National Wastewater Surveillance System public data, one dataset per pathogen: ${cdc}. ` +
      `County populations: <a href="${escapeHtml(censusUrl)}">U.S. Census Bureau Vintage ${escapeHtml(vintage)} ` +
      `county population estimates</a> (July 1, ${escapeHtml(vintage)}). ` +
      `Major airports: <a href="https://github.com/Vn10/wastewater-blindspot-auditor/blob/main/data/major_airports.json">` +
      `a hand-built list</a> of FAA large and selected medium hub airports and the county each sits in.`;
  }
}

function renderStats(s, staleDays, darkDays) {
  const tiles = [
    { value: pct(1 - s.pctCovered), label: "of Americans are not covered by an active testing site", alert: true },
    { value: fmt(s.dark), label: `of ${fmt(s.sitesTotal)} sites have gone dark (silent ${darkDays}+ days)`, alert: true },
    { value: fmt(s.stale), label: `sites are stale (late by ${staleDays}–${darkDays} days)` },
    { value: fmt(s.countiesNone), label: `of ${fmt(s.countiesTotal)} counties have never had a CDC site` },
    { value: `${fmt(s.bigNoActive)} of ${fmt(s.bigTotal)}`, label: "counties of 500,000+ people have no active site", alert: s.bigNoActive > 0 },
    {
      value: fmt(s.airportsUncovered.length),
      label: s.airportsUncovered.length
        ? `major airports sit in counties with no active site: ${shortList(s.airportsUncovered, 8)}`
        : "major airports sit in counties with no active site",
      alert: s.airportsUncovered.length > 0,
    },
  ];
  $("stats").innerHTML = tiles
    .map((t) => `<div class="stat${t.alert ? " alert" : ""}"><div class="value">${t.value}</div><div class="label">${escapeHtml(t.label)}</div></div>`)
    .join("");
}

const SOURCE_LABELS = {
  State_Territory: "State & territory health departments",
  CDC_Verily: "CDC contract: Verily",
  CDC_Biobot: "CDC contract: Biobot",
  WastewaterSCAN: "WastewaterSCAN (Stanford/Emory)",
};

function renderBreakdown(pathogen = "") {
  const bySource = {}, byYear = {};
  for (const s of state.data.sites) {
    if (!siteMatchesPathogen(s, pathogen)) continue;
    const src = s.source || "unknown";
    bySource[src] ||= { active: 0, stale: 0, dark: 0 };
    bySource[src][s._status] += 1;
    if (s._status === "dark") {
      const y = s.last_date.slice(0, 4);
      byYear[y] = (byYear[y] || 0) + 1;
    }
  }
  document.querySelector("#by-source tbody").innerHTML = Object.entries(bySource)
    .sort((a, b) => b[1].dark - a[1].dark)
    .map(([src, v]) => `<tr><td>${escapeHtml(SOURCE_LABELS[src] || src)}</td>
      <td class="num">${fmt(v.active)}</td><td class="num">${fmt(v.stale)}</td><td class="num">${fmt(v.dark)}</td></tr>`)
    .join("");
  const max = Math.max(1, ...Object.values(byYear));
  $("by-year").innerHTML = Object.keys(byYear).sort()
    .map((y) => `<div class="bar"><span>${y}</span><span class="track"><span class="fill" style="display:block;width:${(100 * byYear[y]) / max}%"></span></span><span class="n">${fmt(byYear[y])}</span></div>`)
    .join("") || '<p class="note">No sites have gone dark under these cutoffs.</p>';
}

function shortList(items, n) {
  return items.length > n ? `${items.slice(0, n).join(", ")} and ${items.length - n} more` : items.join(", ");
}

function fillStateFilter() {
  const names = [...new Set(Object.values(state.data.counties).map((c) => c.name.split(", ").pop()))].sort();
  const sel = $("f-state");
  for (const n of names) sel.add(new Option(n, n));
}

/* ---------------- "After the headlines" timeline ---------------- */

function monthlyReporting() {
  // Count each site in every month from its first to its last report.
  // Stop at the last complete month before the newest CDC date, because the
  // current month is still filling in.
  const ref = state.data.summary.reference_date;
  const end = new Date(`${ref.slice(0, 7)}-01T00:00:00Z`);
  end.setUTCMonth(end.getUTCMonth() - 1);
  const firsts = state.data.sites.map((s) => s.first_date).filter(Boolean).sort();
  if (!firsts.length) return [];
  const start = new Date(`${firsts[0].slice(0, 7)}-01T00:00:00Z`);
  const key = (d) => d.toISOString().slice(0, 7);
  const months = [];
  for (const d = new Date(start); d <= end; d.setUTCMonth(d.getUTCMonth() + 1)) months.push(key(d));
  const counts = Object.fromEntries(months.map((m) => [m, 0]));
  for (const s of state.data.sites) {
    if (!s.first_date) continue;
    const a = s.first_date.slice(0, 7), b = s.last_date.slice(0, 7);
    for (const m of months) if (m >= a && m <= b) counts[m] += 1;
  }
  return months.map((m) => ({ month: m, date: new Date(`${m}-01T00:00:00Z`), n: counts[m] }));
}

function renderTimeline() {
  const series = monthlyReporting();
  const svg = d3.select("#timeline");
  if (series.length < 2) { $("timeline-note").textContent = "Not enough history to chart."; return; }
  const W = 960, H = 260, m = { top: 28, right: 24, bottom: 28, left: 48 };
  const x = d3.scaleUtc().domain(d3.extent(series, (d) => d.date)).range([m.left, W - m.right]);
  const y = d3.scaleLinear().domain([0, d3.max(series, (d) => d.n) * 1.15]).nice().range([H - m.bottom, m.top]);

  svg.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.left - m.right)).tickFormat(""));
  svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`)
    .call(d3.axisBottom(x).ticks(d3.utcYear.every(1)).tickFormat(d3.utcFormat("%Y")));
  svg.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(4).tickFormat(d3.format(",")));

  svg.append("path").datum(series).attr("class", "area")
    .attr("d", d3.area().x((d) => x(d.date)).y0(y(0)).y1((d) => y(d.n)));
  svg.append("path").datum(series).attr("class", "line")
    .attr("d", d3.line().x((d) => x(d.date)).y((d) => y(d.n)));

  const peak = series.reduce((a, b) => (b.n > a.n ? b : a));
  const last = series[series.length - 1];
  const label = d3.utcFormat("%b %Y");
  const mark = (d, color, title, anchor, dy) => {
    svg.append("circle").attr("class", "marker").attr("cx", x(d.date)).attr("cy", y(d.n)).attr("r", 5).attr("stroke", color);
    svg.append("text").attr("class", "ann").attr("x", x(d.date)).attr("y", y(d.n) + dy).attr("text-anchor", anchor)
      .text(`${title}: ${fmt(d.n)} sites`);
    svg.append("text").attr("class", "ann-sub").attr("x", x(d.date)).attr("y", y(d.n) + dy + 15).attr("text-anchor", anchor)
      .text(label(d.date));
  };
  mark(peak, "var(--active)", "Peak", "middle", -26);
  mark(last, "var(--dark)", "Latest full month", "end", -26);

  const drop = peak.n ? Math.round((100 * (peak.n - last.n)) / peak.n) : 0;
  $("timeline-note").textContent = drop > 0
    ? `${fmt(peak.n - last.n)} fewer sites reporting in ${label(last.date)} than at the peak in ${label(peak.date)} (${drop}% down).`
    : `Sites reporting in ${label(last.date)}: ${fmt(last.n)}.`;
}

/* ---------------- Map ---------------- */

let gCounties, gAirports, path;
let zoomRoot, zoomBehavior, featureById = new Map(), dataToShape = {};
let stateFeatures = new Map(), stateOutline; // state name -> us-atlas state shape
const MAP_W = 975, MAP_H = 610; // #map viewBox
const reduceMotion = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function drawMap(us) {
  const svg = d3.select("#map");
  path = d3.geoPath();
  state.features = topojson.feature(us, us.objects.counties).features;

  // Everything that zooms lives in one group.
  zoomRoot = svg.append("g").attr("class", "zoom-root");
  gCounties = zoomRoot.append("g")
    .selectAll("path")
    .data(state.features)
    .join("path")
    .attr("class", "county")
    .attr("d", path)
    .on("mousemove", (event, d) => showTip(event, d.id))
    .on("mouseleave", hideTip)
    .on("click", (event, d) => {
      hideTip();
      if (state.selected === d.id) closeDetails();
      else openCounty(d.id);
    });

  zoomRoot.append("path")
    .attr("class", "states")
    .attr("d", path(topojson.mesh(us, us.objects.states, (a, b) => a !== b)));
  for (const f of topojson.feature(us, us.objects.states).features) stateFeatures.set(f.properties.name, f);
  // Outline of the state picked in the State filter.
  stateOutline = zoomRoot.append("path").attr("class", "state-outline").attr("d", null);

  // One marker per county, so JFK/LGA, ORD/MDW etc. share a pin.
  const byCounty = new Map();
  for (const a of state.airports) {
    const f = a.county_fips[0];
    if (!byCounty.has(f)) byCounty.set(f, []);
    byCounty.get(f).push(a.code);
  }
  featureById = new Map(state.features.map((f) => [f.id, f]));
  dataToShape = {};
  for (const [shape, parts] of Object.entries(SHAPE_TO_DATA)) for (const p of parts) dataToShape[p] = shape;
  const pins = [...byCounty]
    .map(([f, codes]) => [featureById.has(f) ? f : dataToShape[f], codes])
    .filter(([f]) => featureById.has(f))
    .map(([f, codes]) => {
      const [x, y] = path.centroid(featureById.get(f));
      return { fips: f, codes, x, y };
    });

  gAirports = zoomRoot.append("g").selectAll("g").data(pins).join("g")
    .attr("transform", (d) => `translate(${d.x},${d.y})`);
  gAirports.append("circle").attr("class", "airport").attr("r", 3.5);
  gAirports.append("text").attr("class", "airport-label").attr("x", 5).attr("y", -4)
    .text((d) => d.codes.join("/"));

  setupZoom(svg);
}

/* ---------------- Zoom: click a county to fly to it ---------------- */

function setupZoom(svg) {
  zoomBehavior = d3.zoom()
    .scaleExtent([1, 16])
    .translateExtent([[-MAP_W * 0.25, -MAP_H * 0.1], [MAP_W * 1.1, MAP_H * 1.1]])
    // Drag to pan and pinch on touch screens; the mouse wheel keeps scrolling the page.
    .filter((event) => event.type !== "wheel" && event.type !== "dblclick" && !event.button)
    .on("zoom", (event) => {
      const t = event.transform;
      zoomRoot.attr("transform", t);
      // Keep airport pins and labels the same size on screen at any zoom.
      gAirports.attr("transform", (d) => `translate(${d.x},${d.y}) scale(${1 / t.k})`);
      $("map-reset").hidden = t.k < 1.05;
    });
  svg.call(zoomBehavior);

  const wrap = document.querySelector(".map-wrap");
  const reset = document.createElement("button");
  reset.type = "button";
  reset.id = "map-reset";
  reset.className = "map-reset";
  reset.textContent = "Show all of the U.S.";
  reset.hidden = true;
  reset.addEventListener("click", () => {
    // "Show all of the U.S." clears the state filter too.
    if ($("f-state")?.value) { $("f-state").value = ""; state.selected = null; update(); }
    if (state.selected) closeDetails(); else zoomToView();
  });
  wrap.appendChild(reset);

  const card = document.createElement("div");
  card.id = "map-card";
  card.className = "map-card-info";
  card.hidden = true;
  card.setAttribute("aria-live", "polite");
  wrap.appendChild(card);

  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && state.selected) closeDetails(); });
}

function shapeFeature(fips) {
  return featureById.get(fips) || featureById.get(dataToShape[fips]);
}

function zoomToCounty(fips) {
  const f = shapeFeature(fips);
  // Fill about 40% of the map with the county, so its neighbors stay in view.
  if (f) zoomToFeature(f, 0.4, true);
}

// Fly to the selected state, or back out to the whole country.
function zoomToView() {
  const name = $("f-state")?.value;
  const f = name && stateFeatures.get(name);
  if (stateOutline) stateOutline.attr("d", f ? path(f) : null);
  if (f) zoomToFeature(f, 0.85, false);
  else zoomOut();
}

function onStateChange() {
  // A new state replaces the open county, if any.
  if (state.selected) {
    state.selected = null;
    $("details").hidden = true;
    hideTip();
    highlightSelection();
    renderMapCard();
    writeHash();
  }
  zoomToView();
}

function zoomToFeature(f, fill, leaveRoomForCard) {
  const svg = d3.select("#map");
  if (!zoomBehavior) return;
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  const k = Math.max(1, Math.min(12, fill / Math.max((x1 - x0) / MAP_W, (y1 - y0) / MAP_H)));
  // On wide screens the info card sits over the map's left side, so put the
  // county a little right of center to keep it clear of the card.
  const cx = !leaveRoomForCard || window.matchMedia?.("(max-width: 760px)").matches ? MAP_W / 2 : MAP_W * 0.62;
  const t = d3.zoomIdentity.translate(cx, MAP_H / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  svg.transition().duration(reduceMotion() ? 0 : 850).ease(d3.easeCubicInOut).call(zoomBehavior.transform, t);
}

function zoomOut() {
  if (!zoomBehavior) return;
  d3.select("#map").transition().duration(reduceMotion() ? 0 : 650).ease(d3.easeCubicInOut)
    .call(zoomBehavior.transform, d3.zoomIdentity);
}

// Which pathogens this county's sites test for, and how many of those sites
// are still active (one heartbeat per site, as everywhere on the site).
function pathogenRows(fips) {
  const codes = state.results[fips] ? [fips] : SHAPE_TO_DATA[fips] || [];
  const sites = new Map();
  for (const f of codes) for (const s of state.countySites[f] || []) sites.set(s.site_id, s);
  if (!sites.size) return "";
  const order = [...$("f-pathogen")?.options || []].map((o) => o.value).filter(Boolean);
  const names = order.length ? order : ["COVID-19", "Influenza A", "RSV", "H5 bird flu", "Measles", "Mpox"];
  const picked = activePathogen();
  const rows = names.map((name) => {
    const testing = [...sites.values()].filter((s) => (s.pathogens || []).includes(name));
    const active = testing.filter((s) => s._status === "active").length;
    const cls = active ? "active" : testing.length ? "dark" : "none";
    const text = !testing.length ? "not tested"
      : active ? `${active} of ${testing.length} active` : `${testing.length} site${testing.length === 1 ? "" : "s"}, none active`;
    return `<li class="${name === picked ? "picked" : ""}"><span class="mc-dot ${cls}"></span><span>${escapeHtml(name)}</span><span class="mc-pv">${text}</span></li>`;
  }).join("");
  return `<div class="mc-sub">Tests for</div><ul class="mc-pathogens">${rows}</ul>`;
}

// A small card on the map with the county's key numbers; the full site list
// is in the details panel below the map.
function renderMapCard() {
  const card = $("map-card");
  if (!card) return;
  const c = state.selected && shapeRecord(state.selected);
  if (!c) { card.hidden = true; return; }
  const sites = sitesFor(state.selected);
  card.innerHTML = `
    <div class="mc-head">
      <b>${escapeHtml(c.name)}</b>
      <button type="button" class="mc-close" aria-label="Close and zoom out">×</button>
    </div>
    <div class="mc-status"><span class="pill ${c.status}">${STATUS[c.status].label}</span>
      ${c.rank && isFinite(c.rank) ? `<span class="mc-rank">Coverage-gap rank #${fmt(c.rank)}</span>` : ""}</div>
    <dl class="mc-grid">
      <div><dt>Population</dt><dd>${fmt(c.population)}</dd></div>
      <div><dt>Covered</dt><dd>${pct(c.coverage)}</dd></div>
      <div><dt>Not covered</dt><dd>${fmt(c.uncovered)}</dd></div>
      <div><dt>Sites</dt><dd>${c.sitesActive} active · ${c.sitesStale} stale · ${c.sitesDark} dark</dd></div>
      <div><dt>Last report</dt><dd>${c.lastReport || "never"}</dd></div>
      ${c.airports.length ? `<div><dt>Airports</dt><dd>${escapeHtml(c.airports.join(", "))}</dd></div>` : ""}
    </dl>
    ${pathogenRows(state.selected)}
    ${sites.length
      ? `<button type="button" class="mc-more">See all ${fmt(sites.length)} site${sites.length === 1 ? "" : "s"} ↓</button>`
      : `<p class="mc-note">No CDC wastewater site has ever reported from here.</p>`}`;
  card.hidden = false;
  card.querySelector(".mc-close").addEventListener("click", closeDetails);
  card.querySelector(".mc-more")?.addEventListener("click", () =>
    $("details").scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
}

function paintMap() {
  const f = filters();
  gCounties
    .attr("fill", (d) => {
      const c = shapeRecord(d.id);
      if (!c) return "var(--nodata)";
      return riskOn() ? riskColor(riskFor(d.id)) : STATUS[c.status].color;
    })
    .classed("faded", (d) => !matches(shapeRecord(d.id), f))
    .classed("selected", (d) => shapeIsSelected(d.id));
  renderLegend();
  gAirports.select("circle")
    .classed("uncovered", (d) => {
      const c = shapeRecord(d.fips);
      return !c || c.sitesActive === 0;
    });
}

function showTip(event, fips) {
  const tip = $("tooltip");
  const c = shapeRecord(fips);
  const wrap = document.querySelector(".map-wrap").getBoundingClientRect();
  if (!c) {
    tip.innerHTML = `<b>County ${escapeHtml(fips)}</b><div>No matching Census record.</div>`;
  } else {
    tip.innerHTML = `
      <b>${escapeHtml(c.name)}</b>
      <div style="margin:4px 0 6px"><span class="pill ${c.status}">${STATUS[c.status].label}</span></div>
      <div class="row"><span>Population</span><span>${fmt(c.population)}</span></div>
      <div class="row"><span>Covered by active sites</span><span>${pct(c.coverage)}</span></div>
      <div class="row"><span>Sites (active / stale / dark)</span><span>${c.sitesActive} / ${c.sitesStale} / ${c.sitesDark}</span></div>
      <div class="row"><span>Last report</span><span>${c.lastReport || "never"}</span></div>
      ${c.airports.length ? `<div class="row"><span>Airports</span><span>${c.airports.join(", ")}</span></div>` : ""}
      ${c.rank && isFinite(c.rank) ? `<div class="row"><span>Coverage-gap rank</span><span>#${fmt(c.rank)}</span></div>` : ""}
      ${state.forecast ? `<div class="row"><span>Expected to lose coverage, 90 days</span><span>${fmt(riskFor(fips).people)}</span></div>` : ""}
      ${c.shapeNote ? `<div class="tip-note">Map outline predates 2022. Figures are for ${escapeHtml(c.parts.map((p) => p.name.split(", ")[0]).join(" and "))}.</div>` : ""}`;
  }
  tip.hidden = false;
  let x = event.clientX - wrap.left + 14;
  let y = event.clientY - wrap.top + 14;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  if (x + w > wrap.width) x = Math.max(0, x - w - 28);
  if (y + h > wrap.height) y = Math.max(0, y - h - 28);
  tip.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
}

function hideTip() { $("tooltip").hidden = true; }

/* ---------------- County details, search, shareable links ---------------- */

function highlightSelection() {
  paintMap();
  const sel = new Set([state.selected, ...(SHAPE_TO_DATA[state.selected] || [])]);
  document.querySelectorAll("#ranked tbody tr").forEach((tr) =>
    tr.classList.toggle("selected", sel.has(tr.dataset.fips)));
}

function openCounty(fips, { scroll = false } = {}) {
  if (!shapeRecord(fips)) return;
  if (!$("map")) { location.href = `map.html#county=${fips}`; return; }  // e.g. a row on the rankings page
  state.selected = fips;
  highlightSelection();
  renderDetails();
  renderMapCard();
  zoomToCounty(fips);
  writeHash();
  if (scroll) $("map").scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeDetails() {
  state.selected = null;
  $("details").hidden = true;
  hideTip();
  highlightSelection();
  renderMapCard();
  zoomToView();
  writeHash();
}

function sitesFor(fips) {
  const pathogen = activePathogen();
  const codes = state.results[fips] ? [fips] : SHAPE_TO_DATA[fips] || [];
  const seen = new Set();
  const out = [];
  for (const f of codes) for (const s of state.countySites[f] || []) {
    if (!siteMatchesPathogen(s, pathogen)) continue;
    if (!seen.has(s.site_id)) { seen.add(s.site_id); out.push(s); }
  }
  return out.sort((a, b) => (a.last_date < b.last_date ? 1 : -1));
}

function renderDetails() {
  const c = shapeRecord(state.selected);
  if (!c) return closeDetails();
  const sites = sitesFor(state.selected);
  $("details").hidden = false;
  $("d-title").innerHTML = `${escapeHtml(c.name)} <span class="pill ${c.status}">${STATUS[c.status].label}</span>`;
  const bits = [
    `${fmt(c.population)} people`,
    `${pct(c.coverage)} covered by active sites`,
    `${fmt(c.uncovered)} not covered`,
  ];
  if (c.rank && isFinite(c.rank)) bits.push(`coverage-gap rank #${fmt(c.rank)}`);
  if (c.airports.length) bits.push(`airports: ${c.airports.join(", ")}`);
  $("d-sub").textContent = bits.join(" · ");

  const tbody = document.querySelector("#d-sites tbody");
  tbody.className = "static";
  tbody.innerHTML = sites.length
    ? sites.map((s) => `
      <tr>
        <td>${escapeHtml(s.site_id)}${s.sample_location === "upstream" ? ' <span class="note">(upstream)</span>' : ""}</td>
        <td>${escapeHtml(SOURCE_LABELS[s.source] || s.source || "–")}</td>
        <td>${escapeHtml((s.pathogens || []).join(", ") || "–")}</td>
        <td><span class="pill ${s._status}">${STATUS[s._status].label}</span></td>
        <td class="num">${s.population_served ? fmt(s.population_served) : "–"}</td>
        <td>${escapeHtml(s.first_date || "–")}</td>
        <td>${escapeHtml(s.last_date)}</td>
        <td class="num">${fmt(s.days_since_report)}</td>
        ${state.forecast ? `<td class="num">${siteChance(s)}</td>` : ""}
      </tr>`).join("")
    : `<tr><td colspan="${state.forecast ? 9 : 8}">No CDC wastewater site has ever reported from here.</td></tr>`;

  const notes = [];
  if (!sites.length) notes.push("It may still be covered by local or private testing that doesn't report to CDC.");
  if (sites.some((s) => s.county_fips.length > 1)) notes.push("Some sites serve several counties; their population is split by county size.");
  if (sites.some((s) => s.sample_location === "upstream")) notes.push("Upstream samples (inside the sewer network) don't add to the population count, to avoid counting people twice.");
  if (c.shapeNote) notes.push(`Map outline predates 2022; figures are for ${c.parts.map((p) => p.name.split(", ")[0]).join(" and ")}.`);
  $("d-note").textContent = notes.join(" ");
}

function fillSearch() {
  const names = Object.values(state.data.counties).map((c) => c.name).sort();
  $("county-list").innerHTML = names.map((n) => `<option value="${escapeHtml(n)}">`).join("");
}

function onSearch() {
  const q = $("f-search").value.trim().toLowerCase();
  if (!q) return;
  const all = Object.values(state.data.counties);
  const hit = all.find((c) => c.name.toLowerCase() === q)
    || all.find((c) => c.name.toLowerCase().startsWith(q))
    || all.find((c) => c.name.toLowerCase().includes(q));
  if (hit) {
    openCounty(hit.fips, { scroll: true });
  } else {
    $("f-search").setCustomValidity("No county matches that name");
    $("f-search").reportValidity();
    setTimeout(() => $("f-search").setCustomValidity(""), 1500);
  }
}

const HASH_KEYS = { pathogen: "f-pathogen", state: "f-state", status: "f-status", stale: "f-stale", dark: "f-dark" };

function writeHash() {
  const p = new URLSearchParams();
  if (state.selected) p.set("county", state.selected);
  for (const [k, id] of Object.entries(HASH_KEYS)) {
    const el = $(id);
    if (!el) continue;
    const v = el.value;
    const def = k === "stale" ? String(state.data.method.stale_days) : k === "dark" ? String(state.data.method.dark_days) : "";
    if (v && v !== def) p.set(k, v);
  }
  if ($("f-noactive")?.checked) p.set("noactive", "1");
  if ($("f-airport")?.checked) p.set("airport", "1");
  if (riskOn()) p.set("risk", "1");
  const hash = p.toString();
  history.replaceState(null, "", hash ? `#${hash}` : location.pathname + location.search);
}

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  for (const [k, id] of Object.entries(HASH_KEYS)) {
    const el = $(id);
    if (el && p.has(k)) {
      if (k === "stale" || k === "dark") setSelect(id, p.get(k));
      else if ([...el.options].some((o) => o.value === p.get(k))) el.value = p.get(k);
    }
  }
  if ($("f-noactive")) $("f-noactive").checked = p.get("noactive") === "1";
  if ($("f-airport")) $("f-airport").checked = p.get("airport") === "1";
  if ($("f-risk")) $("f-risk").checked = p.get("risk") === "1";
  return p.get("county");
}

async function copyLink() {
  const btn = $("d-share");
  try {
    await navigator.clipboard.writeText(location.href);
    btn.textContent = "Link copied";
  } catch {
    window.prompt("Copy this link:", location.href);
  }
  setTimeout(() => (btn.textContent = "Copy link"), 1800);
}

/* ---------------- Forecast: chance of going dark (optional) ----------------
 * Shown only when data/forecast.json exists (see docs/forecast-spec.md).
 * Wording rule from the spec: "chance", never "will".
 */

const RISK_BINS = [1, 10000, 50000, 200000]; // expected people losing coverage
const RISK_COLORS = [
  "var(--none)",
  "color-mix(in srgb, var(--dark) 22%, var(--panel))",
  "color-mix(in srgb, var(--dark) 45%, var(--panel))",
  "color-mix(in srgb, var(--dark) 72%, var(--panel))",
  "var(--dark)",
];

function riskOn() { return !!(state.forecast && $("f-risk")?.checked); }

// Expected people losing coverage for a county or an old map shape.
function riskFor(fips) {
  const codes = state.data.counties[fips] ? [fips] : SHAPE_TO_DATA[fips] || [fips];
  let people = 0, sites = 0;
  for (const f of codes) {
    const r = state.forecast?.counties?.[f];
    if (r) { people += r.expected_people_losing_coverage || 0; sites += r.sites_at_risk || 0; }
  }
  return { people, sites };
}

function riskColor(r) {
  let i = 0;
  while (i < RISK_BINS.length && r.people >= RISK_BINS[i]) i++;
  return RISK_COLORS[i];
}

function siteChance(s) {
  const p = state.forecast?.sites?.[s.site_id]?.p_dark_90d;
  return s._status === "active" && p != null ? pct(p) : "–";
}

function setupForecast() {
  const f = state.forecast;
  // Map page: a toggle beside the other filters, and a note on how good the model is.
  if ($("f-airport") && $("legend")) {
    const label = document.createElement("label");
    label.className = "check";
    label.innerHTML = `<input type="checkbox" id="f-risk"> At risk of going dark (next ${f.horizon_days || 90} days)`;
    $("f-airport").closest("label").after(label);
    const note = document.createElement("p");
    note.className = "note";
    note.id = "risk-note";
    note.hidden = true;
    note.textContent = forecastNote(f);
    $("legend").after(note);
  }
  // Extra columns, filled in by renderDetails / renderTable.
  const addTh = (table, text) => {
    const tr = document.querySelector(`#${table} thead tr`);
    if (!tr) return;
    const th = document.createElement("th");
    th.scope = "col";
    th.className = "num";
    th.textContent = text;
    tr.appendChild(th);
  };
  addTh("d-sites", "Chance of going dark, 90 days");
  addTh("ranked", "Expected to lose coverage, 90 days");
}

function forecastNote(f) {
  const m = f.model || {};
  const kind = { random_forest: "random-forest", logistic: "logistic-regression", rule: "rule-based" }[m.kind] || "statistical";
  const parts = [
    `Shaded by expected people losing coverage in the next ${f.horizon_days || 90} days: each active site's chance of going dark times the people it covers. These are chances, not predictions about any one site.`,
  ];
  if (m.trained_on && m.tested_on) parts.push(`A ${kind} model trained on ${m.trained_on} and checked on ${m.tested_on}, a period it never saw.`);
  if (m.pr_auc != null && m.baseline_pr_auc != null) {
    parts.push(`On that test period it scored ${m.pr_auc.toFixed(2)} on PR-AUC (higher is better at picking out the sites that went dark), against ${m.baseline_pr_auc.toFixed(2)} for a simple rule.`);
  }
  return parts.join(" ");
}

function renderLegend() {
  if (!$("legend")) return;
  if (riskOn()) {
    const labels = ["None expected", "Under 10,000", "10,000–50,000", "50,000–200,000", "200,000 or more"];
    $("legend").innerHTML = `<span><b>Expected people losing coverage:</b></span>` + RISK_COLORS
      .map((c, i) => `<span><i class="swatch" style="background:${c}"></i>${labels[i]}</span>`).join("");
  } else {
    $("legend").innerHTML = Object.entries(STATUS)
      .map(([, s]) => `<span><i class="swatch" style="background:${s.color}"></i>${s.label}</span>`)
      .join("");
  }
  if ($("risk-note")) $("risk-note").hidden = !riskOn();
}

/* ---------------- Table + export ---------------- */

function filteredRanked() {
  const f = filters();
  return state.ranked.filter((c) => matches(c, f));
}

function renderTable() {
  const rows = filteredRanked();
  const tbody = document.querySelector("#ranked tbody");
  tbody.innerHTML = rows.slice(0, TABLE_ROWS).map((c) => `
    <tr data-fips="${c.fips}"${c.fips === state.selected ? ' class="selected"' : ""}>
      <td>${c.rank}</td>
      <td>${escapeHtml(c.name)}</td>
      <td class="num">${fmt(c.population)}</td>
      <td><span class="pill ${c.status}">${STATUS[c.status].label}</span></td>
      <td class="num">${pct(c.coverage)}</td>
      <td class="num">${fmt(c.uncovered)}</td>
      <td>${c.lastReport || "never"}</td>
      <td>${c.airports.join(", ")}</td>
      ${state.forecast ? `<td class="num">${fmt(riskFor(c.fips).people)}</td>` : ""}
    </tr>`).join("");
  tbody.querySelectorAll("tr").forEach((tr) =>
    tr.addEventListener("click", () => openCounty(tr.dataset.fips, { scroll: true })));
  $("table-count").textContent = rows.length > TABLE_ROWS
    ? `Showing the top ${TABLE_ROWS} of ${fmt(rows.length)} counties. Download the CSV for all of them.`
    : `${fmt(rows.length)} counties match.`;
}

function exportCsv() {
  const rows = filteredRanked();
  const head = ["rank", "fips", "county", "population", "status", "coverage_pct",
    "people_not_covered", "sites_active", "sites_stale", "sites_dark", "last_report", "airports"];
  if (state.forecast) head.push("expected_people_losing_coverage_90d");
  const lines = [head.join(",")];
  for (const c of rows) {
    lines.push([
      c.rank, c.fips, c.name, c.population, STATUS[c.status].label, Math.round(c.coverage * 100),
      c.uncovered, c.sitesActive, c.sitesStale, c.sitesDark, c.lastReport || "", c.airports.join(" "),
      ...(state.forecast ? [Math.round(riskFor(c.fips).people)] : []),
    ].map(csvCell).join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  const scope = ($("f-state").value || "US").replace(/\s+/g, "_");
  const patho = activePathogen() ? `_${activePathogen().replace(/\s+/g, "_")}` : "";
  a.href = URL.createObjectURL(blob);
  a.download = `undercurrent_coverage_gaps${patho}_${scope}_${state.data.summary.reference_date}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

/* ---------------- Theme toggle (every page) ---------------- */

(function themeToggle() {
  const btn = $("theme-toggle");
  if (!btn) return;
  const sync = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    btn.textContent = dark ? "Light" : "Dark";
    btn.setAttribute("aria-pressed", String(dark));
  };
  btn.addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    if (dark) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
    sync();
  });
  sync();
})();
