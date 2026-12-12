/* Undercurrent — Apple-style scroll-phased reveal motion.
 * Standalone so it stays conflict-free with app.js / forecast.js.
 * Respects prefers-reduced-motion and observes dynamically rendered cards.
 */
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;

  document.documentElement.classList.add("has-motion");

  // 1. Subtle 2px Apple scroll-progress hairline beneath the sticky nav
  var nav = document.querySelector(".nav");
  var bar = null;
  if (nav) {
    bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    nav.appendChild(bar);
  }

  // 2. Hero / page-head keynote entrance stagger
  var hero = document.querySelector(".hero, .page-head");
  var heroWrap = hero ? hero.querySelector(".wrap") : null;
  if (heroWrap) {
    var heroKids = heroWrap.children;
    for (var i = 0; i < heroKids.length; i++) {
      heroKids[i].classList.add("phase-el", "phase-hero");
      heroKids[i].style.setProperty("--phase-delay", (i * 85) + "ms");
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        for (var j = 0; j < heroKids.length; j++) {
          heroKids[j].classList.add("phase-in");
        }
      });
    });
  }

  // 3. Scroll-linked hero fade & drift + scroll progress bar
  var heroIsFull = !!(hero && hero.classList.contains("hero"));
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      if (bar) {
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var pct = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
        bar.style.transform = "scaleX(" + pct.toFixed(4) + ")";
      }
      if (heroIsFull && heroWrap) {
        var h = hero.offsetHeight || 420;
        var p = Math.min(1, Math.max(0, y / (h * 0.95)));
        heroWrap.style.opacity = String((1 - p * 0.85).toFixed(3));
        heroWrap.style.transform = "translate3d(0, " + (-p * 26).toFixed(1) + "px, 0) scale(" + (1 - p * 0.025).toFixed(4) + ")";
      }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 4. IntersectionObserver for scroll-phased section & card reveals
  var io = new IntersectionObserver(function (entries) {
    for (var k = 0; k < entries.length; k++) {
      var en = entries[k];
      if (!en.isIntersecting) continue;
      en.target.classList.add("phase-in");
      io.unobserve(en.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });

  var SELECTORS = [
    "main .block > h2",
    "main .block > .note",
    "main .block > .table-head",
    "main .stats > .stat",
    "main .rows > li",
    "main .method-card",
    "main .two-col > div",
    "main .map-wrap",
    "main .table-scroll",
    "main .caveats > li",
    "main #timeline",
    "main .controls",
    "main .details",
    "footer.foot"
  ].join(",");

  function register(root) {
    var nodes = (root || document).querySelectorAll(SELECTORS);
    // Group siblings to compute clean Apple-style stagger delays
    var parentCounts = new WeakMap();
    for (var m = 0; m < nodes.length; m++) {
      var el = nodes[m];
      if (el.dataset.phaseBound) continue;
      el.dataset.phaseBound = "1";
      el.classList.add("phase-el");
      if (el.classList.contains("map-wrap") || el.id === "timeline") {
        el.classList.add("phase-nobur");
      }
      var parent = el.parentElement;
      var idx = 0;
      if (parent && (el.classList.contains("stat") || el.tagName === "LI" || el.classList.contains("method-card"))) {
        idx = parentCounts.get(parent) || 0;
        parentCounts.set(parent, idx + 1);
      }
      var delay = Math.min(idx, 6) * 70;
      el.style.setProperty("--phase-delay", delay + "ms");

      // If already above or inside initial viewport, reveal immediately on next frame
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        (function (target) {
          requestAnimationFrame(function () { target.classList.add("phase-in"); });
        })(el);
      } else {
        io.observe(el);
      }
    }
  }

  register(document);

  // 5. Observe dynamically injected content (stats, caveats, tables rendered by app.js / forecast.js)
  var main = document.querySelector("main");
  if (main && "MutationObserver" in window) {
    var mo = new MutationObserver(function () { register(main); });
    mo.observe(main, { childList: true, subtree: true });
  }
  // 6. Instant hover-prefetch for internal nav links so cross-page switches feel like an SPA
  var prefetched = {};
  function prefetchUrl(href) {
    if (!href || prefetched[href] || href.indexOf("http") === 0 || href.indexOf("#") === 0) return;
    prefetched[href] = true;
    var link = document.createElement("link");
    link.rel = "prefetch";
    link.href = href;
    document.head.appendChild(link);
  }
  document.querySelectorAll(".nav-links a[href]").forEach(function (a) {
    a.addEventListener("pointerenter", function () { prefetchUrl(a.getAttribute("href")); }, { passive: true, once: true });
  });
})();
