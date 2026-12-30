// Grasp signal under a video, in step with it.
// A clip media/clips/NAME.mp4 may have media/clips/NAME.json beside it:
//   { "t": [s], "f": [V], "taxels": [[50 values in V], ...], "mu": [V], "sigma": [V],
//     "events": { "contact": s, "lift": s, "release": s },
//     "target": { "mu": V, "sigma": V }, "caption": "..." }
// Time 0 is the first frame of the clip. t, f and events.lift are required, the rest is
// optional. The first 25 taxels are the left finger, row by row, already zeroed.
{
const load = async src => {
  try { const r = await fetch(src.replace(/\.mp4$/, ".json")); if (!r.ok) return null; const d = await r.json(); return d.t && d.f ? d : null; }
  catch { return null; }
};
// Last sample at or before time s: the value the robot had on that frame, never a later one.
const at = (t, s) => { let a = 0, b = t.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (t[m] <= s + 1e-6) a = m; else b = m - 1; } return a; };
const peak = d => Math.max(...d.f, ...(d.mu || [0]), d.target ? d.target.mu + (d.target.sigma || 0) : 0);
const nice = v => [.1, .2, .4, .6, .8, 1, 1.2, 1.5, 2, 3, 5, 10].find(m => m >= v * 1.04) || v;
const tmax = d => d.taxels ? Math.max(...d.taxels.map(r => Math.max(...r.map(Math.abs)))) : 0;

// Runs fn on every shown frame while the video plays, and after every seek.
function follow(v, fn) {
  const tick = () => { fn(v.currentTime); if (!v.paused && !v.ended) next(); };
  const next = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
  v.addEventListener("play", next);
  for (const e of ["seeked", "pause", "ended", "timeupdate"]) v.addEventListener(e, () => fn(v.currentTime));
  fn(v.currentTime);
}

// series: [{ d: data, color, name }]. One curve for a clip, two for the pair on the overview page.
let count = 0;
function chart(svg, series, height, seek) {
  const id = "sig" + count++, end = Math.max(...series.map(s => s.d.t[s.d.t.length - 1]));
  let max = nice(Math.max(...series.map(s => peak(s.d)))), now = 0, W = 0, X, Y;
  const L = 34, R = 8, top = 20, bot = height - 24;
  const line = (d, key) => "M" + d.t.map((t, i) => X(t).toFixed(1) + " " + Y(d[key][i]).toFixed(1)).join("L");
  function draw() {
    W = svg.clientWidth; if (!W) return;
    X = s => L + s / end * (W - L - R); Y = v => bot - Math.max(-.04, v / max) * (bot - top);
    svg.setAttribute("viewBox", `0 0 ${W} ${height}`); svg.setAttribute("height", height);
    const ev = series[0].d.events || {}, ticks = [0, max / 2, max], step = [1, 2, 5, 10, 20].find(s => end / s <= W / 60) || 30;
    svg.innerHTML = series.map(s => { const g = s.d.target; return !g ? "" :
        `<rect x="${L}" width="${W - L - R}" y="${Y(g.mu + (g.sigma || 0)) - 1}" height="${Math.max(2, Y(g.mu - (g.sigma || 0)) - Y(g.mu + (g.sigma || 0)) + 2)}" fill="${s.color}" opacity=".16"/>`; }).join("") +
      ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v ? "#e2e4e8" : "#8d97a2"}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12" class="m">${+v.toFixed(2)}</text>`).join("") +
      Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => `<text x="${X(i * step)}" y="${height - 7}" text-anchor="middle" font-size="12" class="m">${i * step}${i ? "" : " s"}</text>`).join("") +
      (series.length > 1 ? ["lift"] : ["lift", "release"]).filter(k => ev[k] != null && ev[k] <= end).map(k => `<line x1="${X(ev[k])}" x2="${X(ev[k])}" y1="${top - 4}" y2="${bot}" stroke="#8d97a2" stroke-dasharray="3 3"/><text x="${X(ev[k])}" y="12" text-anchor="${k === "release" ? "end" : "middle"}" font-size="12" class="m">${k}</text>`).join("") +
      `<clipPath id="${id}"><rect x="0" y="0" height="${height}" width="0"/></clipPath>` +
      series.map(s => `<path d="${line(s.d, "f")}" fill="none" stroke="${s.color}" stroke-width="1.6" opacity=".25"/>`).join("") +
      `<g clip-path="url(#${id})">${series.map(s => (s.d.mu ? `<path d="${line(s.d, "mu")}" fill="none" stroke="${s.color}" stroke-width="1.6" stroke-dasharray="5 3"/>` : "") + `<path d="${line(s.d, "f")}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round"/>`).join("")}</g>` +
      `<line class="now" y1="${top - 4}" y2="${bot}" stroke="#1e242b"/>` + series.map(s => `<circle r="4.5" fill="${s.color}" stroke="#fff" stroke-width="1.5"/>`).join("");
    update(now);
  }
  function update(s) {
    now = Math.min(s, end); if (!W) return;
    const x = X(now), n = $(".now", svg);
    $("clipPath rect", svg).setAttribute("width", x); n.setAttribute("x1", x); n.setAttribute("x2", x);
    $$("circle", svg).forEach((c, i) => { const d = series[i].d; c.setAttribute("cx", x); c.setAttribute("cy", Y(d.f[at(d.t, now)])); });
  }
  const to = e => { const r = svg.getBoundingClientRect(); seek(Math.max(0, Math.min(end, (e.clientX - r.left - L) / (W - L - R) * end))); };
  svg.addEventListener("pointerdown", e => { svg.setPointerCapture(e.pointerId); to(e); });
  svg.addEventListener("pointermove", e => { if (e.buttons) to(e); });
  const ro = new ResizeObserver(draw); ro.observe(svg);
  return { update, scale(m) { max = m; draw(); } };
}

// Both 5 x 5 arrays: purple where the voltage rose since the open gripper, orange where it fell.
const shade = (v, m) => { const k = Math.min(1, Math.abs(v) / (m || 1)), c = v >= 0 ? [75, 57, 145] : [213, 94, 0]; return `rgb(${c.map(x => Math.round(255 - (255 - x) * k)).join()})`; };
const pads = '<div class="pads">' + '<div class="pad">' + "<i></i>".repeat(25) + "</div>" + '<div class="pad">' + "<i></i>".repeat(25) + "</div></div>";
const paint = (el, d, s, m) => { const row = d.taxels[at(d.t, s)]; $$("i", el).forEach((c, i) => c.style.background = shade(row[i], m)); };

// ---------- One clip: panel under the video ----------
const colorOf = src => (POLICIES.find(p => src.endsWith("-" + p.id + ".mp4")) || POLICIES[0]).color;
const panels = [];
async function attach(fig) {
  if (fig.dataset.signal) return; fig.dataset.signal = "1";
  const v = $("video", fig), d = await load(fig.dataset.src);
  if (!d || !fig.isConnected) return;
  const box = document.createElement("div"); box.className = "signal";
  box.innerHTML = `<svg role="img" aria-label="Grasp signal of this trial over time, in volts"></svg><div class="side"><b></b>${d.taxels ? pads : ""}</div>`;
  $(".frame", fig).after(box);
  const cap = $("figcaption", fig);
  if (d.caption) { if (cap) cap.textContent = d.caption; else box.insertAdjacentHTML("afterend", "<figcaption></figcaption>"), box.nextElementSibling.textContent = d.caption; }
  const c = chart($("svg", box), [{ d, color: colorOf(fig.dataset.src) }], 132, s => { v.currentTime = s; });
  const group = fig.closest(".clips") || fig, me = { group, fig, d, c, m: tmax(d) };
  panels.push(me);
  // Clips shown side by side share one scale, so that their curves can be compared.
  const peers = panels.filter(p => p.group === group && p.fig.isConnected);
  const y = nice(Math.max(...peers.map(p => peak(p.d)))), m = Math.max(...peers.map(p => tmax(p.d)));
  peers.forEach(p => { p.m = m; p.c.scale(y); p.show?.(); });
  me.show = (s = v.currentTime) => { c.update(s); $(".side b", box).textContent = d.f[at(d.t, s)].toFixed(2) + " V"; if (d.taxels) paint(box, d, s, me.m); };
  follow(v, me.show);
  $$(".signal-note").forEach(n => n.hidden = false);
}
document.addEventListener("clipready", e => attach(e.target));
$$("figure.clip").filter(f => $("video", f)).forEach(attach);

// ---------- Overview page: empty and filled carton with one shared curve ----------
const pair = $("#pair");
if (pair) (async () => {
  const names = ["carton-10g-pivla", "carton-250g-pivla"], colors = ["#9a86d6", "#43308c"], labels = ["empty, 10 g", "filled, 250 g"];
  const ds = await Promise.all(names.map(n => load(`media/clips/${n}.mp4`)));
  if (ds.some(d => !d)) { pair.hidden = !SHOW_PLACEHOLDERS; return; }
  pair.hidden = false;
  const vs = $$(".frame", pair).map((f, i) => {
    const v = document.createElement("video"); v.muted = v.playsInline = true; v.preload = "auto"; v.src = `media/clips/${names[i]}.mp4`;
    f.className = "frame"; f.replaceChildren(v);
    v.addEventListener("loadedmetadata", () => f.style.setProperty("--ratio", v.videoWidth + "/" + v.videoHeight), { once: true });
    return v;
  });
  const m = Math.max(...ds.map(tmax)), touch = $$(".touch", pair), play = $("#pair-play");
  touch.forEach((t, i) => t.innerHTML = `<b>${labels[i]}</b><span></span>${ds[i].taxels ? pads : ""}`);
  const seek = s => { vs.forEach(v => v.currentTime = Math.min(s, v.duration || s)); };
  const c = chart($("svg", pair), ds.map((d, i) => ({ d, color: colors[i] })), 190, seek);
  $("#pair-body").hidden = false;
  // The longer clip leads; the other one is pulled back when it drifts by more than two frames.
  const lead = ds[0].t[ds[0].t.length - 1] > ds[1].t[ds[1].t.length - 1] ? 0 : 1, other = vs[1 - lead];
  follow(vs[lead], s => {
    if (!vs[lead].paused && !other.ended && Math.abs(other.currentTime - s) > .07 && s < (other.duration || 0)) other.currentTime = s;
    c.update(s);
    touch.forEach((t, i) => { $("span", t).textContent = ds[i].f[at(ds[i].t, s)].toFixed(2) + " V"; if (ds[i].taxels) paint(t, ds[i], s, m); });
  });
  const on = () => !vs[lead].paused && !vs[lead].ended;
  const start = () => { if (vs[lead].ended) seek(0); vs.forEach(v => v.play().catch(() => {})); };
  play.onclick = () => on() ? vs.forEach(v => v.pause()) : start();
  for (const e of ["play", "pause", "ended"]) vs[lead].addEventListener(e, () => play.textContent = on() ? "❚❚ Pause" : "▶ Play");
  $("#pair-restart").onclick = () => { seek(0); start(); };
})();
}
