const byId = Object.fromEntries(POLICIES.map(p => [p.id, p]));
const legend = (el, extra = []) => el.innerHTML = [...extra, ...POLICIES].map(p => `<span><i class="${p.cls || ""}" style="--c:${p.color}"></i>${p.name}</span>`).join("");

{ // ---------- Safe success by group of conditions (Table 1) ----------
const T = PIVLA.table1, sets = { all: [0, 8], produce: [0, 6], cartons: [6, 8], empty: [6, 7], filled: [7, 8] };
segmented($("#success-set"), [["all", "All 8 conditions"], ["produce", "Produce"], ["cartons", "Cartons"], ["empty", "Empty"], ["filled", "Filled"]], "all", k => {
  const [a, b] = sets[k], n = (b - a) * 10;
  $("#success").innerHTML = `<span class="h">Policy</span><span class="h">Safe success</span><span class="h n">Trials</span><span class="h n">${k === "all" ? "Damaged" : ""}</span>` + POLICIES.map(p => {
    const s = T[p.id].safe.slice(a, b), sum = s.reduce((x, y) => x + y) / 10;
    const list = T.conditions.slice(a, b).map((c, i) => `${c}: ${s[i] / 10}/10`).join("<br>");
    return `<div><b>${p.name}</b><small>${p.contact ? "with contact" : "no contact"}</small></div>
      <div class="track" tabindex="0" data-tip="<b>${p.name}</b><br>${list}" style="--c:${p.color}"><i style="width:${sum / n * 100}%"></i></div>
      <b class="n">${sum}/${n}</b><span class="n">${k === "all" ? T[p.id].damaged : ""}</span>`;
  }).join("");
});
}

{ // ---------- Grasp profiles (Fig. 3) ----------
const series = [{ id: "demos", name: "demonstrations", color: "#8d97a2" }, ...POLICIES];
legend($("#profile-legend"), [series[0]]);
const W = 236, H = 190, L = 40, top = 30, bot = 178;
$("#profiles").innerHTML = PIVLA.profiles.map(p => {
  const Y = v => bot - v / p.max * (bot - top), carton = p.name.includes("carton");
  return `<div class="${carton ? "carton" : ""}"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${p.name}">
  <text x="${L}" y="17" font-size="14" font-weight="650">${p.name}</text>` +
  p.ticks.filter(t => !carton || t % .5 === 0).map(t => `<line x1="${L}" x2="${W - 4}" y1="${Y(t)}" y2="${Y(t)}" stroke="${t ? "#e2e4e8" : "#8d97a2"}"/><text x="${L - 6}" y="${Y(t) + 4.5}" text-anchor="end" font-size="13" class="m">${t}</text>`).join("") +
  series.map((s, i) => { const [a, b, c, d] = p[s.id], x = L + 22 + i * 37;
    return `<g tabindex="0" data-tip="<b>${p.name}, ${s.name}</b><br>box ${b.toFixed(2)} to ${c.toFixed(2)} V<br>whiskers ${a.toFixed(2)} to ${d.toFixed(2)} V"><rect x="${x - 17}" y="${top}" width="34" height="${bot - top}" fill="transparent"/>
    <path d="M${x} ${Y(a)}V${Y(b)}M${x} ${Y(c)}V${Y(d)}M${x - 5} ${Y(a)}h10M${x - 5} ${Y(d)}h10" stroke="${s.color}" stroke-width="1.6"/><rect x="${x - 10}" y="${Y(c)}" width="20" height="${Math.max(2, Y(b) - Y(c))}" rx="2" fill="${s.color}" fill-opacity=".32" stroke="${s.color}" stroke-width="1.6"/></g>`; }).join("") + "</svg></div>";
}).join("");
}

{ // ---------- Unseen loads: safe success (Table 3) and readout (Fig. 4) ----------
const D = PIVLA.loads, W = 540, H = 330, L = 48, R = 84, top = 34, bot = 276;
const X = m => L + (m + 8) / 270 * (W - L - R), Y = v => bot - v / 100 * (bot - top);
const unseen = (X, y0, y1) => `<rect x="${X(92)}" y="${y0}" width="${X(208) - X(92)}" height="${y1 - y0}" fill="#f7f7f8"/><text x="${(X(92) + X(208)) / 2}" y="${y0 - 14}" text-anchor="middle" font-size="13" class="m">unseen loads</text>`;
const grid = (X, Y, ticks, x1, f = t => t) => ticks.map(t => `<line x1="${L}" x2="${x1}" y1="${Y(t)}" y2="${Y(t)}" stroke="${t ? "#e2e4e8" : "#8d97a2"}"/><text x="${L - 8}" y="${Y(t) + 4.5}" text-anchor="end" font-size="13" class="m">${f(t)}</text>`).join("");
const xt = (X, ms, y) => ms.map(m => `<text x="${X(m)}" y="${y}" text-anchor="middle" font-size="13" class="m">${m}</text>`).join("");
const svg = $("#load-success");
svg.innerHTML = unseen(X, top, bot) + grid(X, Y, [0, 25, 50, 75, 100], W - R) + xt(X, D.mass, 295) + `<text x="${(L + W - R) / 2}" y="318" text-anchor="middle" font-size="13" class="m">carton mass (g)</text>` +
  `<line id="lcur" y1="${top}" y2="${bot}" stroke="#56606b" visibility="hidden"/>` +
  [...POLICIES].reverse().map(p => `<path d="M${D[p.id].map((v, i) => X(D.mass[i]) + " " + Y(v)).join("L")}" fill="none" stroke="${p.color}" stroke-width="2.2" stroke-linejoin="round"/>` +
    D[p.id].map((v, i) => `<circle cx="${X(D.mass[i])}" cy="${Y(v)}" r="5" fill="${p.color}" stroke="#fff" stroke-width="2"/>`).join("") + `<text x="${X(250) + 12}" y="${Y(D[p.id][3]) + 5}" font-size="14">${p.svg || p.name}</text>`).join("");
svg.setAttribute("data-own-tip", "");
svg.addEventListener("pointermove", e => {
  const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
  const i = D.mass.reduce((b, m, j) => Math.abs(X(m) - x) < Math.abs(X(D.mass[b]) - x) ? j : b, 0), c = $("#lcur");
  c.setAttribute("x1", X(D.mass[i])); c.setAttribute("x2", X(D.mass[i])); c.setAttribute("visibility", "visible");
  moveTip(e.clientX, e.clientY, `<b>${D.mass[i]} g${i % 3 ? ", unseen" : ""}</b><br>` + POLICIES.map(p => `${p.name}: ${D[p.id][i] / 10}/10`).join("<br>"));
});
svg.addEventListener("pointerleave", () => { $("#lcur").setAttribute("visibility", "hidden"); tip.hidden = true; });

const W2 = 420, X2 = m => L + (m + 8) / 270 * (W2 - L - 12), Y2 = v => bot - (v + .1) / 1.15 * (bot - top);
const masses = [10, 60, 120, 180, 250], avg = masses.map(m => { const s = PIVLA.sweep.filter(d => d[0] === m).map(d => d[1]); return s.reduce((a, b) => a + b) / s.length; });
$("#lambda").innerHTML = unseen(X2, top, bot) + grid(X2, Y2, [0, .5, 1], W2 - 12) + xt(X2, masses, 295) + `<text x="${(L + W2 - 12) / 2}" y="318" text-anchor="middle" font-size="13" class="m">carton mass (g)</text>
  <path d="M${masses.map((m, i) => X2(m) + " " + Y2(avg[i])).join("L")}" fill="none" stroke="#5a41b0" stroke-width="2"/>` +
  PIVLA.sweep.map(([m, v]) => `<circle cx="${X2(m)}" cy="${Y2(v)}" r="5" fill="#5a41b0" stroke="#fff" stroke-width="1.5" data-tip="<b>${m} g</b>, one sweep trial<br>λ = ${v.toFixed(2)}"/>`).join("") +
  PIVLA.lambdaMean.map(([m, v]) => `<circle cx="${X2(m) + 13}" cy="${Y2(v)}" r="5" fill="#fff" stroke="#d55e00" stroke-width="2.4" data-tip="<b>${m} g</b>, mean of all carton trials<br>λ = ${v.toFixed(2)}"/>`).join("");
}
