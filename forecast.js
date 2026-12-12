/*
 * Forecast page: reads data/spread.json (scripts/forecast_spread.py) and
 * draws each county's predicted wastewater virus level two weeks ahead.
 */
(() => {
const FX = {
  spread: "data/spread.json",
  audit: "data/audit_data.json",
  map: "https://cdn.jsdelivr.net/npm/us-atlas@3/counties-albers-10m.json",
};
const LEVEL_COLORS = { "Very Low": "#dbe7f7", Low: "#9fc0ee", Moderate: "#f7c873", High: "#f39a4a", "Very High": "#d9541e" };
const TREND_COLORS = { falling: "#7fa7e8", steady: "#e7dfcb", rising: "#f08a3c" };
// Old map shapes -> the newer county code holding their data (see app.js SHAPE_TO_DATA).
const SHAPE = { "09001": "09190", "09003": "09110", "09005": "09160", "09007": "09130", "09009": "09170",
  "09011": "09180", "09013": "09110", "09015": "09150", "02261": "02063" };
const $ = (id) => document.getElementById(id);
const num = (x) => (x == null ? "–" : x < 10 ? x.toFixed(1) : Math.round(x).toLocaleString("en-US"));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let S, A, paths;

(async function init() {
  try {
    const [spread, audit, us] = await Promise.all([FX.spread, FX.audit, FX.map].map((u) =>
      fetch(u, { cache: u.startsWith("https://cdn.") ? "force-cache" : "default" }).then((r) => { if (!r.ok) throw new Error(`Could not load ${u}`); return r.json(); })));
    S = spread; A = audit;
    const svg = d3.select("#fx-map"), path = d3.geoPath();
    paths = svg.append("g").selectAll("path").data(topojson.feature(us, us.objects.counties).features)
      .join("path").attr("class", "county").attr("d", path)
      .on("mousemove", (e, d) => tip(e, d.id)).on("mouseleave", () => ($("fx-tip").hidden = true));
    svg.append("path").attr("class", "states").attr("d", path(topojson.mesh(us, us.objects.states, (a, b) => a !== b)));
    $("fx-pathogen").addEventListener("change", render);
    $("fx-view").addEventListener("change", render);
    renderValidation();
    $("fx-caveats").innerHTML = S.caveats.map((c) => `<li>${esc(c)}</li>`).join("");
    render();
  } catch (err) {
    console.error(err);
    $("asof").textContent = "";
    document.querySelector("main").insertAdjacentHTML("afterbegin",
      `<div class="error"><b>No forecast yet.</b> ${esc(err.message)}. Run <code>python3 scripts/forecast_spread.py</code>.</div>`);
  }
})();

const rec = (fips) => S.counties[SHAPE[fips] || fips]?.[$("fx-pathogen").value];

function render() {
  const p = $("fx-pathogen").value, trend = $("fx-view").value === "trend";
  $("asof").textContent = `Latest complete week of CDC data: ${S.latest_week[p]}. Forecast for two weeks later. Run ${S.generated_at.slice(0, 10)}.`;
  paths.attr("fill", (d) => {
    const r = rec(d.id);
    return !r ? "var(--nodata)" : trend ? TREND_COLORS[r.trend] : LEVEL_COLORS[r.cat];
  }).attr("fill-opacity", (d) => (rec(d.id) && !rec(d.id).m ? 0.5 : 1));
  const scale = trend ? TREND_COLORS : LEVEL_COLORS;
  $("fx-legend").innerHTML = Object.entries(scale).map(([k, c]) =>
    `<span><i class="swatch" style="background:${c}"></i>${esc(k[0].toUpperCase() + k.slice(1))}</span>`).join("") +
    '<span><i class="swatch" style="background:var(--ink);opacity:.35"></i>Faded: no testing, estimated from neighbors</span>' +
    '<span><i class="swatch" style="background:var(--nodata)"></i>No estimate</span>';
  table("fx-rising", S.top_rising_monitored[p], (c) =>
    `<td>${esc(c.name)}</td><td class="num">${num(c.now)}</td><td class="num">${num(c.pred)} <span class="note">(${num(c.lo)}–${num(c.hi)})</span></td><td>${pill(c.cat)}</td>`);
  table("fx-untested", S.top_untested_likely_high[p], (c) =>
    `<td>${esc(c.name)}</td><td class="num">${(A.counties[c.fips]?.population ?? 0).toLocaleString("en-US")}</td><td class="num">${num(c.now)}</td><td class="num">${num(c.pred)} <span class="note">(${num(c.lo)}–${num(c.hi)})</span></td><td>${pill(c.cat)}</td>`);
}

function pill(cat) {
  return `<span class="pill" style="background:${LEVEL_COLORS[cat]};color:#2b2208">${esc(cat)}</span>`;
}

function table(id, rows, cells) {
  document.querySelector(`#${id} tbody`).innerHTML = (rows || []).map((c) => `<tr class="static">${cells(c)}</tr>`).join("");
}

function tip(e, fips) {
  const t = $("fx-tip"), r = rec(fips), c = A.counties[SHAPE[fips] || fips];
  const wrap = document.querySelector("#fx-map").parentElement.getBoundingClientRect();
  t.innerHTML = `<b>${esc(c?.name || `County ${fips}`)}</b>` + (!r ? "<div>No testing nearby, so no estimate.</div>" : `
    <div class="row"><span>${r.m ? "Level now" : "Neighbors now"}</span><span>${num(r.now)}</span></div>
    <div class="row"><span>In 2 weeks</span><span>${num(r.pred)} (${r.cat})</span></div>
    <div class="row"><span>90% range</span><span>${num(r.lo)}–${num(r.hi)}</span></div>
    <div class="row"><span>Trend</span><span>${r.trend}</span></div>
    <div class="tip-note">${r.m ? "Forecast from this county's own testing and its neighbors." : "No testing here: estimated from counties within 250 km."}</div>`);
  t.hidden = false;
  t.style.left = `${Math.min(e.clientX - wrap.left + 14, wrap.width - t.offsetWidth)}px`;
  t.style.top = `${e.clientY - wrap.top + 14}px`;
}

function renderValidation() {
  const pctCI = (v) => `${Math.round(v.skill * 100)}% (95% CI ${Math.round(v.skill_ci[0] * 100)}% to ${Math.round(v.skill_ci[1] * 100)}%)`;
  const row = (n, title, v, extra) => `<li><span class="num">${n}</span><span class="t">${title}</span><span class="d">
    ${v.beats_baseline ? "Beats" : "Does <b>not</b> clearly beat"} the simple baseline (${esc(v.baseline)}).
    Error is ${pctCI(v)} smaller on ${v.n_rows.toLocaleString("en-US")} county-weeks it never saw, across ${v.n_counties.toLocaleString("en-US")} counties.
    ${extra} Tested on ${esc(v.tested_on)}.</span></li>`;
  const f = S.validation.forecast, n = S.validation.neighbors_only;
  $("fx-validation").innerHTML =
    row("01", "Counties with testing.", f, f.direction_accuracy != null
      ? `It called the direction (up or down) right ${Math.round(f.direction_accuracy * 100)}% of the time (95% CI ${Math.round(f.direction_accuracy_ci[0] * 100)}–${Math.round(f.direction_accuracy_ci[1] * 100)}%).` : "") +
    row("02", "Counties without testing.", n, "These counties' own data was hidden from the model.");
}

// Theme toggle (same as app.js on the other pages)
(function () {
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
    localStorage.setItem("theme", dark ? "dark" : "light");
    sync();
  });
  sync();
})();
})();
