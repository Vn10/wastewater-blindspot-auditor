/* Undercurrent — Coverage Budget Planner (budget.html).
 * Reads data/audit_data.json + data/major_airports.json (reusing sessionStorage cache),
 * simulates funding/reviving K sites under 4 strategies, draws a diminishing-returns curve,
 * and exports a ready-to-share allocation CSV + URL hash.
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n || 0).toLocaleString("en-US");
  const pct = (x) => `${(x * 100).toFixed(1)}%`;
  const millions = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : fmt(n));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Theme toggle (shared with all other Undercurrent pages)
  const themeBtn = $("theme-toggle");
  function syncTheme() {
    const dark = document.documentElement.dataset.theme === "dark";
    themeBtn.textContent = dark ? "Light" : "Dark";
    themeBtn.setAttribute("aria-pressed", String(dark));
  }
  themeBtn.addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme === "dark";
    if (dark) { delete document.documentElement.dataset.theme; try { localStorage.setItem("theme", "light"); } catch {} }
    else { document.documentElement.dataset.theme = "dark"; try { localStorage.setItem("theme", "dark"); } catch {} }
    syncTheme();
  });
  syncTheme();

  const S = { data: null, airports: [], countySites: {}, currentPlan: [] };

  async function fetchCached(url) {
    const key = `uc_cache_v1:${url}`;
    try {
      const raw = JSON.parse(sessionStorage.getItem(key) || "null");
      if (raw && Date.now() - raw.t < 600000) return raw.d;
    } catch {}
    const r = await fetch(url, { cache: "default" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch {}
    return d;
  }

  function buildCounties(pathogen) {
    const { counties, method } = S.data;
    const staleDays = method.stale_days || 30;
    const darkDays = method.dark_days || 60;
    const weight = method.airport_weight || 2;
    const apByFips = {};
    for (const a of S.airports) for (const f of a.county_fips) (apByFips[f] ||= []).push(a.code);

    const out = [];
    for (const [fips, c] of Object.entries(counties)) {
      const here = (S.countySites[fips] || []).filter((s) => !pathogen || (s.pathogens || []).includes(pathogen));
      let served = 0, active = 0, dark = 0;
      for (const s of here) {
        const st = s.days_since_report <= staleDays ? "active" : s.days_since_report <= darkDays ? "stale" : "dark";
        if (st === "active") {
          active++;
          if (s.counts_toward_population) {
            const tot = s.county_fips.reduce((t, f) => t + (counties[f]?.population || 0), 0) || 1;
            served += (s.population_served * c.population) / tot;
          }
        } else if (st === "dark") {
          dark++;
        }
      }
      const cov = c.population ? Math.min(1, served / c.population) : 0;
      const uncovered = Math.round(c.population * (1 - cov));
      const airports = apByFips[fips] || [];
      const status = active > 0 ? "active" : here.length === 0 ? "none" : dark === here.length ? "dark" : "stale";
      out.push({
        fips,
        name: c.name,
        state: c.name.split(", ").pop(),
        population: c.population,
        coverage: cov,
        uncovered,
        active,
        dark,
        status,
        airports,
        score: Math.round(uncovered * (airports.length ? weight : 1)),
      });
    }
    return out;
  }

  function actionFor(c) {
    if (c.active === 0 && c.dark > 0) return { label: `Revive gone-dark (${c.dark})`, cls: "tag-revive", kind: "revive" };
    if (c.active > 0 && c.dark > 0) return { label: `Restore ${c.dark} dark sites`, cls: "tag-revive", kind: "revive" };
    if (c.active > 0) return { label: "Expand coverage", cls: "tag-expand", kind: "expand" };
    return { label: "Build new site", cls: "tag-new", kind: "new" };
  }

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    if (p.has("sites")) $("p-k").value = String(Math.max(1, Math.min(50, +p.get("sites") || 10)));
    if (p.has("mode") && [...$("p-mode").options].some((o) => o.value === p.get("mode"))) $("p-mode").value = p.get("mode");
    if (p.has("state") && [...$("p-state").options].some((o) => o.value === p.get("state"))) $("p-state").value = p.get("state");
    if (p.has("pathogen") && [...$("p-pathogen").options].some((o) => o.value === p.get("pathogen"))) $("p-pathogen").value = p.get("pathogen");
  }

  function writeHash() {
    const p = new URLSearchParams();
    if ($("p-k").value !== "10") p.set("sites", $("p-k").value);
    if ($("p-mode").value !== "risk") p.set("mode", $("p-mode").value);
    if ($("p-state").value) p.set("state", $("p-state").value);
    if ($("p-pathogen").value) p.set("pathogen", $("p-pathogen").value);
    const h = p.toString();
    history.replaceState(null, "", h ? `#${h}` : location.pathname + location.search);
  }

  function drawCurve(candidates, k, scopePop, baseCovered) {
    const svg = $("curve");
    const maxN = Math.min(50, Math.max(1, candidates.length));
    const pts = [0];
    let cum = 0;
    for (let i = 0; i < maxN; i++) {
      cum += candidates[i].uncovered;
      pts.push(cum);
    }
    const W = 920, H = 250, L = 58, R = 24, T = 26, B = 34;
    const maxY = Math.max(1, pts[maxN]);
    const x = (i) => L + (i / maxN) * (W - L - R);
    const y = (v) => T + (1 - v / (maxY * 1.1)) * (H - T - B);
    const kClamped = Math.min(k, maxN);
    const dLine = pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
    const dArea = `${dLine}L${x(maxN).toFixed(1)},${H - B}L${x(0).toFixed(1)},${H - B}Z`;
    const ticks = [0, Math.round(maxN * 0.25), Math.round(maxN * 0.5), Math.round(maxN * 0.75), maxN]
      .filter((v, i, a) => a.indexOf(v) === i);
    const kx = x(kClamped), ky = y(pts[kClamped]);
    const newPct = scopePop ? ((baseCovered + pts[kClamped]) / scopePop) : 0;

    svg.innerHTML =
      `<defs><linearGradient id="cg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--blue)" stop-opacity=".22"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient></defs>` +
      `<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="var(--line)"/>` +
      `<line x1="${L}" x2="${W - R}" y1="${y(maxY)}" y2="${y(maxY)}" stroke="var(--rule)" stroke-dasharray="3 4"/>` +
      `<text x="${L - 8}" y="${y(maxY) + 4}" text-anchor="end">${millions(maxY)}</text>` +
      `<text x="${L - 8}" y="${H - B + 4}" text-anchor="end">0</text>` +
      `<path d="${dArea}" fill="url(#cg)"/>` +
      `<path d="${dLine}" fill="none" stroke="var(--blue)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<line x1="${kx.toFixed(1)}" x2="${kx.toFixed(1)}" y1="${ky.toFixed(1)}" y2="${H - B}" stroke="var(--blue)" stroke-dasharray="3 3" opacity=".6"/>` +
      `<circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="6" fill="var(--bg)" stroke="var(--blue)" stroke-width="3"/>` +
      `<text class="lbl" x="${Math.min(W - R - 8, Math.max(L + 8, kx)).toFixed(1)}" y="${Math.max(16, ky - 12).toFixed(1)}" text-anchor="${kx > W - 160 ? "end" : kx < L + 120 ? "start" : "middle"}">${kClamped} sites → +${millions(pts[kClamped])} (${pct(newPct)})</text>` +
      ticks.map((t) => `<text x="${x(t).toFixed(1)}" y="${H - 10}" text-anchor="middle">${t} sites</text>`).join("");

    $("curve-note").textContent =
      `Top ${kClamped} sites capture ${Math.round((pts[kClamped] / maxY) * 100)}% of the gain possible across the top ${maxN} sites.`;
  }

  function update() {
    const k = +$("p-k").value;
    const mode = $("p-mode").value;
    const st = $("p-state").value;
    const patho = $("p-pathogen").value;
    $("k-val").textContent = `${k} ${k === 1 ? "site" : "sites"}`;

    const all = buildCounties(patho).filter((c) => !st || c.state === st);
    const scopePop = all.reduce((t, c) => t + c.population, 0);
    const baseCovered = all.reduce((t, c) => t + (c.population - c.uncovered), 0);

    let candidates = all.filter((c) => c.uncovered > 0);
    if (mode === "revive") candidates = candidates.filter((c) => c.dark > 0);
    if (mode === "zero") candidates = candidates.filter((c) => c.active === 0);

    candidates.sort((a, b) => (mode === "pop" ? b.uncovered - a.uncovered : b.score - a.score));
    const plan = candidates.slice(0, k);
    S.currentPlan = plan;

    const gained = plan.reduce((t, c) => t + c.uncovered, 0);
    const basePct = scopePop ? baseCovered / scopePop : 0;
    const newPct = scopePop ? (baseCovered + gained) / scopePop : 0;
    const apProtected = new Set();
    let revivedCount = 0;
    for (const c of plan) {
      if (c.active === 0 && c.airports.length) c.airports.forEach((a) => apProtected.add(a));
      if (c.dark > 0) revivedCount++;
    }
    const apList = [...apProtected].sort();

    $("p-stats").innerHTML = [
      { v: `+${millions(gained)}`, l: `people newly protected with ${plan.length} targeted ${plan.length === 1 ? "site" : "sites"}` },
      { v: `${pct(basePct)} → ${pct(newPct)}`, l: `${st || "U.S."} population under active public monitoring` },
      { v: fmt(apList.length), l: apList.length ? `unwatched major airport hubs restored: ${apList.join(", ")}` : "unwatched major airport hubs newly covered in this selection", alert: apList.length > 0 },
      { v: `${revivedCount} of ${plan.length}`, l: "selected counties can revive previously reporting dark sites" },
    ].map((t) => `<div class="stat${t.alert ? " alert" : ""}"><div class="value">${t.v}</div><div class="label">${esc(t.l)}</div></div>`).join("");

    drawCurve(candidates, k, scopePop, baseCovered);

    const tbody = document.querySelector("#plan-table tbody");
    tbody.innerHTML = plan.length
      ? plan.map((c, i) => {
          const act = actionFor(c);
          return `<tr data-fips="${c.fips}">
            <td>${i + 1}</td>
            <td><b>${esc(c.name)}</b></td>
            <td><span class="tag-action ${act.cls}">${esc(act.label)}</span></td>
            <td class="num">${pct(c.coverage)}</td>
            <td class="num">+${fmt(c.uncovered)}</td>
            <td>${esc(c.airports.join(", ") || "–")}</td>
          </tr>`;
        }).join("")
      : `<tr><td colspan="6" class="note">No counties match this strategy and filter.</td></tr>`;

    tbody.querySelectorAll("tr[data-fips]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const hash = patho ? `#county=${tr.dataset.fips}&pathogen=${encodeURIComponent(patho)}` : `#county=${tr.dataset.fips}`;
        location.href = `map.html${hash}`;
      });
    });

    $("plan-sub").textContent =
      `Showing ${plan.length} recommended counties (${st || "Nationwide"}${patho ? ` · ${patho}` : ""}). Click any row to inspect its sites on the map.`;
    writeHash();
  }

  function exportCsv() {
    const head = ["priority", "fips", "county", "recommended_action", "current_coverage_pct", "people_gained_upper_bound", "airports"];
    const lines = [head.join(",")];
    S.currentPlan.forEach((c, i) => {
      const act = actionFor(c).label;
      lines.push([i + 1, c.fips, c.name, act, (c.coverage * 100).toFixed(1), c.uncovered, c.airports.join(" ")]
        .map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))).join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    const scope = ($("p-state").value || "US").replace(/\s+/g, "_");
    a.href = URL.createObjectURL(blob);
    a.download = `undercurrent_allocation_plan_${$("p-k").value}sites_${scope}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function copyPlan() {
    const btn = $("p-share");
    try { await navigator.clipboard.writeText(location.href); btn.textContent = "Plan link copied"; }
    catch { window.prompt("Copy plan link:", location.href); }
    setTimeout(() => (btn.textContent = "Copy plan link"), 1800);
  }

  async function init() {
    const [data, apFile] = await Promise.all([
      fetchCached("data/audit_data.json"),
      fetchCached("data/major_airports.json"),
    ]);
    S.data = data;
    S.airports = apFile.airports || [];
    for (const s of data.sites) for (const f of s.county_fips || []) (S.countySites[f] ||= []).push(s);

    $("asof").textContent = `CDC data current to ${data.summary.reference_date}. Audit run ${data.generated_at.slice(0, 10)}.`;

    const states = [...new Set(Object.values(data.counties).map((c) => c.name.split(", ").pop()))].sort();
    for (const st of states) $("p-state").add(new Option(st, st));

    const order = ["COVID-19", "Influenza A", "RSV", "H5 bird flu", "Measles", "Mpox"];
    const found = new Set();
    for (const s of data.sites) for (const p of s.pathogens || []) found.add(p);
    for (const p of order.filter((x) => found.has(x))) $("p-pathogen").add(new Option(p, p));

    readHash();
    for (const id of ["p-k", "p-mode", "p-state", "p-pathogen"]) {
      $(id).addEventListener(id === "p-k" ? "input" : "change", update);
    }
    $("p-export").addEventListener("click", exportCsv);
    $("p-share").addEventListener("click", copyPlan);
    update();
  }

  init().catch((err) => { $("asof").textContent = `Could not load data: ${err.message}`; });
})();
