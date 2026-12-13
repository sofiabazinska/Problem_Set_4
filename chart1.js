// Chart 1: scatter plot of peak output response vs. HtM share, with live OLS regression.
// No external libraries. Needs data.js (COUNTRY_DATA) and the elements defined in index.html.
(function () {
  "use strict";

  // ---------- statistics helpers ----------
  function ols(points) {
    const n = points.length;
    if (n < 3) return null;
    const mx = points.reduce((s, p) => s + p.htm, 0) / n;
    const my = points.reduce((s, p) => s + p.peak, 0) / n;
    let sxx = 0, sxy = 0, syy = 0;
    points.forEach(p => {
      sxx += (p.htm - mx) ** 2;
      sxy += (p.htm - mx) * (p.peak - my);
      syy += (p.peak - my) ** 2;
    });
    if (sxx === 0) return null;
    const slope = sxy / sxx;
    const intercept = my - slope * mx;
    let rss = 0;
    points.forEach(p => { rss += (p.peak - intercept - slope * p.htm) ** 2; });
    const df = n - 2;
    const s2 = rss / df;
    const seSlope = Math.sqrt(s2 / sxx);
    const seInt = Math.sqrt(s2 * (1 / n + mx * mx / sxx));
    const r2 = syy === 0 ? 0 : 1 - rss / syy;
    const rho = syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
    const t = seSlope === 0 ? Infinity : slope / seSlope;
    return { n, df, slope, intercept, seSlope, seInt, r2, rho, t, p: pValueT(t, df), mx, my };
  }

  // two-sided p-value of a t statistic via the regularized incomplete beta function
  function pValueT(t, df) {
    if (!isFinite(t)) return 0;
    const x = df / (df + t * t);
    return betaInc(x, df / 2, 0.5);
  }
  function lgamma(z) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
      -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = z, tmp = z + 5.5;
    tmp -= (z + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) ser += c[j] / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / z);
  }
  function betaInc(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * betacf(x, a, b) / a;
    return 1 - bt * betacf(1 - x, b, a) / b;
  }
  function betacf(x, a, b) {
    const MAXIT = 200, EPS = 3e-12, FPMIN = 1e-30;
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }

  // ---------- state ----------
  const data = COUNTRY_DATA.slice().sort((a, b) => a.country.localeCompare(b.country));
  const selected = new Set(data.map(d => d.code));
  const baseline = ols(data);

  // ---------- DOM ----------
  const svg = document.getElementById("scatter");
  const listEl = document.getElementById("country-list");
  const tableBody = document.getElementById("reg-table-body");
  const readout = document.getElementById("readout");
  const tooltip = document.getElementById("tooltip");
  const showBaseline = document.getElementById("show-baseline");
  const NS = "http://www.w3.org/2000/svg";

  // plot geometry
  const W = 640, H = 430, M = { l: 62, r: 20, t: 16, b: 56 };
  const X0 = 0, X1 = 0.7, Y0 = 0, Y1 = 0.8;
  const sx = v => M.l + (v - X0) / (X1 - X0) * (W - M.l - M.r);
  const sy = v => H - M.b - (v - Y0) / (Y1 - Y0) * (H - M.t - M.b);

  function el(name, attrs, text) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // ---------- controls ----------
  data.forEach(d => {
    const label = document.createElement("label");
    label.className = "country-check";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = true;
    cb.dataset.code = d.code;
    cb.addEventListener("change", () => {
      if (cb.checked) selected.add(d.code); else selected.delete(d.code);
      render();
    });
    label.appendChild(cb);
    label.appendChild(document.createTextNode(" " + d.country));
    listEl.appendChild(label);
  });
  function setAll(on) {
    listEl.querySelectorAll("input").forEach(cb => {
      cb.checked = on;
      if (on) selected.add(cb.dataset.code); else selected.delete(cb.dataset.code);
    });
    render();
  }
  document.getElementById("select-all").addEventListener("click", () => setAll(true));
  document.getElementById("select-none").addEventListener("click", () => setAll(false));
  showBaseline.addEventListener("change", render);

  // ---------- label positions ----------
  // [dx, dy, anchor] relative to the dot. Default: up and to the right. Checked by hand so that no
  // two labels overlap and every label stays next to its own dot (ES and DE share almost the same
  // point, so ES goes above it and DE to its right).
  const DEFAULT_POS = [9, -6, "start"];
  const LABEL_POS_OVERRIDE = {
    MT: [-9, -6, "end"],
    LU: [-9, -6, "end"],
    BE: [-9, -6, "end"],
    NL: [-11, 4, "end"],
    ES: [0, -13, "middle"],
    DE: [11, 5, "start"],
    IE: [9, 14, "start"],
    IT: [9, 14, "start"]
  };
  const LABEL_POS = {};
  data.forEach(d => { LABEL_POS[d.code] = LABEL_POS_OVERRIDE[d.code] || DEFAULT_POS; });

  // ---------- rendering ----------
  function fmt(v, d) { return isFinite(v) ? v.toFixed(d === undefined ? 3 : d) : "n/a"; }
  function fmtP(p) { return p < 0.001 ? "<0.001" : p.toFixed(3); }
  function stars(p) { return p < 0.01 ? "***" : p < 0.05 ? "**" : p < 0.1 ? "*" : ""; }

  function drawAxes() {
    for (let v = 0; v <= 0.7001; v += 0.1) {
      svg.appendChild(el("line", { x1: sx(v), x2: sx(v), y1: M.t, y2: H - M.b, class: "grid" }));
      svg.appendChild(el("text", { x: sx(v), y: H - M.b + 18, class: "tick", "text-anchor": "middle" },
        Math.round(v * 100) + "%"));
    }
    for (let v = 0; v <= 0.8001; v += 0.2) {
      svg.appendChild(el("line", { x1: M.l, x2: W - M.r, y1: sy(v), y2: sy(v), class: "grid" }));
      svg.appendChild(el("text", { x: M.l - 8, y: sy(v) + 4, class: "tick", "text-anchor": "end" }, v.toFixed(1)));
    }
    svg.appendChild(el("line", { x1: M.l, x2: W - M.r, y1: H - M.b, y2: H - M.b, class: "axis" }));
    svg.appendChild(el("line", { x1: M.l, x2: M.l, y1: M.t, y2: H - M.b, class: "axis" }));
    svg.appendChild(el("text", { x: (M.l + W - M.r) / 2, y: H - 12, class: "axis-label", "text-anchor": "middle" },
      "Share of hand-to-mouth households"));
    svg.appendChild(el("text", {
      x: 16, y: (M.t + H - M.b) / 2, class: "axis-label", "text-anchor": "middle",
      transform: "rotate(-90 16 " + ((M.t + H - M.b) / 2) + ")"
    }, "Peak output response (percentage points)"));
  }

  function drawLine(fit, cls) {
    if (!fit) return;
    const xa = X0 + 0.02, xb = X1 - 0.02;
    svg.appendChild(el("line", {
      x1: sx(xa), y1: sy(fit.intercept + fit.slope * xa),
      x2: sx(xb), y2: sy(fit.intercept + fit.slope * xb), class: cls
    }));
  }

  function render() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    drawAxes();

    const pts = data.filter(d => selected.has(d.code));
    const fit = ols(pts);

    if (showBaseline.checked) drawLine(baseline, "line-baseline");
    drawLine(fit, "line-fit");

    data.forEach(d => {
      const on = selected.has(d.code);
      const g = el("g", { class: "pt " + (on ? "on" : "off"), tabindex: 0 });
      g.appendChild(el("circle", { cx: sx(d.htm), cy: sy(d.peak), r: on ? 6 : 5 }));
      const lp = LABEL_POS[d.code];
      g.appendChild(el("text", {
        x: sx(d.htm) + lp[0], y: sy(d.peak) + lp[1], class: "pt-label", "text-anchor": lp[2]
      }, d.code));
      const show = ev => {
        tooltip.hidden = false;
        tooltip.innerHTML = "<strong>" + d.country + "</strong><br>HtM share: " + fmt(d.htm * 100, 1) +
          "%<br>Peak: " + fmt(d.peak, 2) + " pp" + (on ? "" : "<br><em>currently excluded</em>");
        const r = svg.getBoundingClientRect();
        const box = svg.parentElement.getBoundingClientRect();
        const cx = r.left + sx(d.htm) / W * r.width - box.left;
        const cy = r.top + sy(d.peak) / H * r.height - box.top;
        tooltip.style.left = Math.min(cx + 12, box.width - 170) + "px";
        tooltip.style.top = Math.max(cy - 60, 0) + "px";
      };
      g.addEventListener("mouseenter", show);
      g.addEventListener("focus", show);
      g.addEventListener("mouseleave", () => { tooltip.hidden = true; });
      g.addEventListener("blur", () => { tooltip.hidden = true; });
      g.addEventListener("click", () => {
        const cb = listEl.querySelector('input[data-code="' + d.code + '"]');
        cb.checked = !cb.checked;
        cb.dispatchEvent(new Event("change"));
      });
      svg.appendChild(g);
    });

    renderTable(fit, pts.length);
  }

  function row(label, cur, base) {
    return "<tr><th scope=\"row\">" + label + "</th><td>" + cur + "</td><td class=\"muted\">" + base + "</td></tr>";
  }

  function renderTable(fit, n) {
    const b = baseline;
    if (!fit) {
      tableBody.innerHTML = row("Observations", n, b.n) +
        "<tr><td colspan=\"3\">Select at least 3 countries to estimate the regression.</td></tr>";
      readout.textContent = "Select at least three countries to see the relationship.";
      return;
    }
    tableBody.innerHTML =
      row("HtM share (slope)", fmt(fit.slope) + stars(fit.p), fmt(b.slope) + stars(b.p)) +
      row("&nbsp;&nbsp;standard error", "(" + fmt(fit.seSlope) + ")", "(" + fmt(b.seSlope) + ")") +
      row("Constant", fmt(fit.intercept), fmt(b.intercept)) +
      row("&nbsp;&nbsp;standard error", "(" + fmt(fit.seInt) + ")", "(" + fmt(b.seInt) + ")") +
      row("Correlation &rho;", fmt(fit.rho), fmt(b.rho)) +
      row("t-statistic (slope)", fmt(fit.t, 2), fmt(b.t, 2)) +
      row("p-value (slope)", fmtP(fit.p), fmtP(b.p)) +
      row("R&sup2;", fmt(fit.r2), fmt(b.r2)) +
      row("Observations", fit.n, b.n);

    const per10 = fit.slope * 0.1;
    readout.textContent = "With " + fit.n + " countries, a 10-percentage-point higher share of " +
      "hand-to-mouth households goes together with a peak output response that is " +
      fmt(Math.abs(per10), 2) + " percentage points " + (per10 >= 0 ? "higher" : "lower") +
      " (correlation " + fmt(fit.rho, 2) + ", p " + (fit.p < 0.001 ? "< 0.001" : "= " + fmt(fit.p)) + ").";
  }

  render();
})();
