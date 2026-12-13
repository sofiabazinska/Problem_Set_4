// Chart 2: impulse responses of output to an expansionary monetary policy shock.
// Mode "groups": average response of countries with high vs. low hand-to-mouth (HtM) share
//                (split at the median of the 18 countries with HFCS data).
// Mode "countries": individual countries (one country: with 1 and 2 standard-error bands).
// Needs irfs.js (IRF_DATA), data.js (COUNTRY_DATA) and the elements defined in index.html.
(function () {
  "use strict";

  const H = 36;
  const PALETTE = ["#1f3a8a", "#e11d48", "#059669", "#d97706", "#7c3aed", "#0891b2", "#be185d", "#4d7c0f"];
  const HIGH_COLOR = "#e11d48", LOW_COLOR = "#1f3a8a", EURO_COLOR = "#6b7385";

  // ---------- data ----------
  const htmOf = {};
  COUNTRY_DATA.forEach(d => { htmOf[d.country] = d.htm; });
  const names = Object.keys(IRF_DATA).filter(n => n !== "Euro area").sort((a, b) => a.localeCompare(b));
  const withHtm = names.filter(n => htmOf[n] !== undefined);
  const sortedHtm = withHtm.map(n => htmOf[n]).sort((a, b) => a - b);
  const medianHtm = (sortedHtm[Math.floor((sortedHtm.length - 1) / 2)] + sortedHtm[Math.ceil((sortedHtm.length - 1) / 2)]) / 2;
  const highGroup = withHtm.filter(n => htmOf[n] > medianHtm);
  const lowGroup = withHtm.filter(n => htmOf[n] <= medianHtm);

  function avg(list) {
    const m = new Array(H).fill(0);
    list.forEach(n => IRF_DATA[n].mean.forEach((v, i) => { m[i] += v / list.length; }));
    return m;
  }
  function peakOf(mean) {
    let k = 0;
    mean.forEach((v, i) => { if (v > mean[k]) k = i; });
    return { value: mean[k], month: k + 1 };
  }

  // ---------- state ----------
  let mode = "groups";
  const selected = new Set(["Euro area"]);
  let euroInGroups = false;

  // ---------- DOM ----------
  const svg = document.getElementById("irf-chart");
  const tooltip = document.getElementById("irf-tooltip");
  const legendEl = document.getElementById("irf-legend");
  const listEl = document.getElementById("irf-country-list");
  const readout = document.getElementById("irf-readout");
  const peaksBody = document.getElementById("irf-peaks-body");
  const groupNote = document.getElementById("irf-group-note");
  const NS = "http://www.w3.org/2000/svg";
  const W = 640, HT = 400, M = { l: 62, r: 20, t: 16, b: 56 };

  function el(name, attrs, text) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const sx = h => M.l + (h - 1) / (H - 1) * (W - M.l - M.r);

  // ---------- controls ----------
  const allNames = ["Euro area"].concat(names);
  const checks = {};
  allNames.forEach(n => {
    const label = document.createElement("label");
    label.className = "country-check";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = selected.has(n);
    cb.addEventListener("change", () => {
      if (mode === "groups") { euroInGroups = cb.checked; }
      else if (cb.checked) selected.add(n); else selected.delete(n);
      render();
    });
    checks[n] = cb;
    label.appendChild(cb);
    label.appendChild(document.createTextNode(" " + n + (htmOf[n] === undefined && n !== "Euro area" ? " (no HtM data)" : "")));
    listEl.appendChild(label);
  });
  document.querySelectorAll('input[name="irf-mode"]').forEach(r => {
    r.addEventListener("change", () => { mode = r.value; render(); });
  });
  document.getElementById("irf-clear").addEventListener("click", () => {
    selected.clear(); euroInGroups = false; render();
  });

  // ---------- helpers ----------
  const fmt = (v, d) => v.toFixed(d === undefined ? 2 : d);

  function buildLines() {
    const lines = [], thin = [];
    if (mode === "groups") {
      lines.push({ label: "High HtM share (" + highGroup.length + " countries)", color: HIGH_COLOR,
        mean: avg(highGroup), htm: highGroup.reduce((s, n) => s + htmOf[n], 0) / highGroup.length });
      lines.push({ label: "Low HtM share (" + lowGroup.length + " countries)", color: LOW_COLOR,
        mean: avg(lowGroup), htm: lowGroup.reduce((s, n) => s + htmOf[n], 0) / lowGroup.length });
      highGroup.forEach(n => thin.push({ mean: IRF_DATA[n].mean, color: HIGH_COLOR }));
      lowGroup.forEach(n => thin.push({ mean: IRF_DATA[n].mean, color: LOW_COLOR }));
      if (euroInGroups) lines.push({ label: "Euro area", color: EURO_COLOR, dash: true, mean: IRF_DATA["Euro area"].mean });
    } else {
      allNames.filter(n => selected.has(n)).forEach(n => {
        lines.push({
          label: n, mean: IRF_DATA[n].mean, se: IRF_DATA[n].se, htm: htmOf[n],
          color: n === "Euro area" ? EURO_COLOR : PALETTE[names.indexOf(n) % PALETTE.length],
          dash: n === "Euro area"
        });
      });
    }
    return { lines, thin };
  }

  // ---------- rendering ----------
  let current = { lines: [], thin: [], y: null };

  function render() {
    // sync controls
    allNames.forEach(n => {
      checks[n].checked = mode === "groups" ? (n === "Euro area" && euroInGroups) : selected.has(n);
      checks[n].disabled = mode === "groups" && n !== "Euro area";
    });
    groupNote.hidden = mode !== "groups";
    groupNote.innerHTML = "<strong>High HtM share</strong> (above the median of " + fmt(medianHtm * 100, 1) +
      "%): " + highGroup.join(", ") + ".<br><strong>Low HtM share:</strong> " + lowGroup.join(", ") +
      ".<br>Lithuania has no HtM data and is not part of either group.";

    const { lines, thin } = buildLines();
    const single = mode === "countries" && lines.length === 1;

    // y range
    let lo = 0, hi = 0.4;
    lines.forEach(l => l.mean.forEach((v, i) => {
      lo = Math.min(lo, single && l.se ? v - 2 * l.se[i] : v);
      hi = Math.max(hi, single && l.se ? v + 2 * l.se[i] : v);
    }));
    thin.forEach(l => l.mean.forEach(v => { lo = Math.min(lo, v); hi = Math.max(hi, v); }));
    const step = 0.2;
    const y0 = Math.floor((lo - 0.01) / step) * step, y1 = Math.ceil((hi + 0.01) / step) * step;
    const sy = v => HT - M.b - (v - y0) / (y1 - y0) * (HT - M.t - M.b);
    current = { lines, thin, sy };

    while (svg.firstChild) svg.removeChild(svg.firstChild);

    // grid and axes
    for (let v = y0; v <= y1 + 1e-9; v += step) {
      svg.appendChild(el("line", { x1: M.l, x2: W - M.r, y1: sy(v), y2: sy(v), class: "grid" }));
      svg.appendChild(el("text", { x: M.l - 8, y: sy(v) + 4, class: "tick", "text-anchor": "end" }, v.toFixed(1)));
    }
    [1, 6, 12, 18, 24, 30, 36].forEach(h => {
      svg.appendChild(el("line", { x1: sx(h), x2: sx(h), y1: M.t, y2: HT - M.b, class: "grid" }));
      svg.appendChild(el("text", { x: sx(h), y: HT - M.b + 18, class: "tick", "text-anchor": "middle" }, h));
    });
    svg.appendChild(el("line", { x1: M.l, x2: W - M.r, y1: sy(0), y2: sy(0), class: "zero" }));
    svg.appendChild(el("line", { x1: M.l, x2: W - M.r, y1: HT - M.b, y2: HT - M.b, class: "axis" }));
    svg.appendChild(el("line", { x1: M.l, x2: M.l, y1: M.t, y2: HT - M.b, class: "axis" }));
    svg.appendChild(el("text", { x: (M.l + W - M.r) / 2, y: HT - 12, class: "axis-label", "text-anchor": "middle" },
      "Months after the shock"));
    const ym = (M.t + HT - M.b) / 2;
    svg.appendChild(el("text", { x: 16, y: ym, class: "axis-label", "text-anchor": "middle",
      transform: "rotate(-90 16 " + ym + ")" }, "Output response (%)"));

    const path = (arr, f) => arr.map((v, i) => (i ? "L" : "M") + sx(i + 1).toFixed(1) + " " + f(v, i).toFixed(1)).join(" ");

    // uncertainty bands for a single country
    if (single && lines[0].se) {
      const l = lines[0];
      [[2, 0.12], [1, 0.22]].forEach(([k, op]) => {
        const up = l.mean.map((v, i) => [sx(i + 1), sy(v + k * l.se[i])]);
        const dn = l.mean.map((v, i) => [sx(i + 1), sy(v - k * l.se[i])]).reverse();
        const d = "M" + up.concat(dn).map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L") + " Z";
        svg.appendChild(el("path", { d, fill: l.color, "fill-opacity": op, stroke: "none" }));
      });
    }
    // thin country lines (group mode)
    thin.forEach(l => svg.appendChild(el("path", { d: path(l.mean, v => sy(v)), fill: "none",
      stroke: l.color, "stroke-opacity": 0.22, "stroke-width": 1.2 })));
    // main lines + peak markers
    lines.forEach(l => {
      const p = el("path", { d: path(l.mean, v => sy(v)), fill: "none", stroke: l.color, "stroke-width": 2.8 });
      if (l.dash) p.setAttribute("stroke-dasharray", "7 5");
      svg.appendChild(p);
      const pk = peakOf(l.mean);
      svg.appendChild(el("circle", { cx: sx(pk.month), cy: sy(pk.value), r: 5.5, fill: "#fff", stroke: l.color, "stroke-width": 2.5 }));
    });

    // hover layer
    const vline = el("line", { y1: M.t, y2: HT - M.b, class: "vline", visibility: "hidden" });
    svg.appendChild(vline);
    const overlay = el("rect", { x: M.l, y: M.t, width: W - M.l - M.r, height: HT - M.t - M.b, fill: "transparent" });
    svg.appendChild(overlay);
    overlay.addEventListener("mousemove", ev => {
      if (!lines.length) return;
      const r = svg.getBoundingClientRect();
      const px = (ev.clientX - r.left) / r.width * W;
      const h = Math.max(1, Math.min(H, Math.round(1 + (px - M.l) / (W - M.l - M.r) * (H - 1))));
      vline.setAttribute("x1", sx(h)); vline.setAttribute("x2", sx(h)); vline.setAttribute("visibility", "visible");
      let html = "<strong>Month " + h + "</strong>";
      lines.forEach(l => {
        html += "<br><span style=\"color:" + l.color + "\">&#9632;</span> " + l.label.replace(/ \(.*/, "") + ": " + fmt(l.mean[h - 1], 2) + "%";
        if (single && l.se) html += " (SE " + fmt(l.se[h - 1], 2) + ")";
      });
      tooltip.hidden = false; tooltip.innerHTML = html;
      const box = svg.parentElement.getBoundingClientRect();
      tooltip.style.left = Math.min(Math.max(ev.clientX - box.left + 14, 0), box.width - 190) + "px";
      tooltip.style.top = Math.max(ev.clientY - box.top - 20, 0) + "px";
    });
    overlay.addEventListener("mouseleave", () => { tooltip.hidden = true; vline.setAttribute("visibility", "hidden"); });

    renderLegendAndTable(lines, single);
  }

  function renderLegendAndTable(lines, single) {
    legendEl.innerHTML = lines.map(l =>
      "<span class=\"legend-item\"><span class=\"swatch\" style=\"background:" + l.color + "\"></span>" + l.label + "</span>").join("");

    if (!lines.length) {
      peaksBody.innerHTML = "<tr><td colspan=\"4\">Select at least one country.</td></tr>";
      readout.textContent = "Select at least one country to see its response.";
      return;
    }
    peaksBody.innerHTML = lines.map(l => {
      const pk = peakOf(l.mean);
      return "<tr><th scope=\"row\"><span class=\"swatch\" style=\"background:" + l.color + "\"></span> " + l.label +
        "</th><td>" + fmt(pk.value, 2) + "</td><td>" + pk.month + "</td><td>" +
        (l.htm !== undefined ? fmt(l.htm * 100, 1) + "%" : "n/a") + "</td></tr>";
    }).join("");

    if (mode === "groups") {
      const hi = peakOf(lines[0].mean), lo = peakOf(lines[1].mean);
      readout.textContent = "The average response of the " + highGroup.length + " countries with many hand-to-mouth households peaks at " +
        fmt(hi.value, 2) + "% after " + hi.month + " months. For the " + lowGroup.length + " countries with few it peaks at " +
        fmt(lo.value, 2) + "% after " + lo.month + " months.";
    } else if (single) {
      const pk = peakOf(lines[0].mean);
      readout.textContent = lines[0].label + ": output peaks at " + fmt(pk.value, 2) + "% after " + pk.month +
        " months. The shaded areas show one and two standard errors.";
    } else {
      readout.textContent = "Circles mark the peak of each response. Select a single country to see its uncertainty bands.";
    }
  }

  render();
})();
