{ // ---------- View 1: one decision ----------
const T = (s, o = "") => `<tspan ${o}>${s}</tspan>`;
const sub = s => `<tspan dy="4" font-size=".74em">${s}</tspan><tspan dy="-4">&#8203;</tspan>`;
const B = 'font-weight="700"', I = 'font-style="italic"';
// id: [x, y, w, h, fill, stroke, [title, line, line, ...]]
const blocks = {
  obs:    [10, 56, 212, 92, "#fff", "#1e242b", ["Images and instruction", "third-person and wrist view", "“Place the tomato in the box.”"]],
  contact:[10, 232, 212, 92, "#fff", "#1e242b", ["Contact reading", "2 × 5 × 5 taxels", "zero-corrected, 50-D"]],
  vlm:    [262, 56, 146, 92, "#e1eaf5", "#3a6ea5", ["VLM", "frozen", "as in π" + sub("0")]],
  proj:   [262, 232, 146, 92, "#fdf3d8", "#a87400", ["Contact projector", "linear", "one token"]],
  fusion: [466, 56, 150, 268, "#e2f2ec", "#0b8a63", ["FVLMoE fusion", "from ForceVLA", "", "self-attention over", "all tokens", "", "four experts,", "top-1 routing"]],
  z:      [694, 232, 180, 92, "#5a41b0", "#43308c", [T("z", B) + sub("phy"), "physical interaction latent", "128-D, unit norm"]],
  expert: [694, 56, 180, 92, "#fcebdd", "#d55e00", ["Action expert", "flow matching", "adds both guidances"]],
  action: [922, 56, 124, 92, "#fff", "#d55e00", ["Action chunk", "8 steps, 10 Hz", "arm and gripper"]],
  dist:   [560, 402, 186, 78, "#fff", "#5a41b0", ["Interaction distribution", "mean and spread"]],
  proto:  [758, 402, 186, 78, "#fff", "#5a41b0", ["Interaction prototypes", "K = 6 regimes"]]
};
// from, to, path, label [x, y, text, anchor], color, dashed
const edges = [
  ["obs", "vlm", "M222 102H260"], ["contact", "proj", "M222 278H260"],
  ["vlm", "fusion", "M408 102H464", [436, 93, T("E", B) + sub("VL"), "middle"], "#3a6ea5"],
  ["proj", "fusion", "M408 278H464", [436, 269, T("E", B) + sub("c"), "middle"], "#a87400"],
  ["fusion", "expert", "M616 102H692", [655, 93, T("G", B) + sub("fvl"), "middle"], "#0b8a63"],
  ["fusion", "z", "M616 278H692", [655, 269, T("h", B) + sub("f"), "middle"], "#5a41b0"],
  ["z", "expert", "M784 232V150", [794, 195, T("G", B) + sub("phy"), "start"], "#5a41b0"],
  [null, "expert", "M784 14V54", [794, 32, T("s", B) + sub("t") + ", noisy " + T("A") + sub("t"), "start"]],
  ["expert", "action", "M874 102H920"],
  ["action", "contact", "M984 148V538H116V326", [300, 530, "the robot executes the chunk, then observes again", "start"]],
  ["z", "dist", "M744 324V356H653V400", null, "#5a41b0", 1], ["z", "proto", "M824 324V356H851V400", null, "#5a41b0", 1]
];
const info = {
  obs: ["Images and instruction", "Sec. 3.1", `The policy sees a third-person and a wrist-mounted RGB image, \\(\\mathbf I^{\\mathrm{ext}}_t\\) and \\(\\mathbf I^{\\mathrm{wrist}}_t\\), and the instruction \\(\\ell\\). In Task 1 they identify the grasp that is needed. In Task 2 they are the same for both cartons, so nothing here tells 10 g from 250 g.`],
  contact: ["Contact reading", "Sec. 3.1", `Each fingertip carries a 5 × 5 taxel array. A per-episode baseline, recorded with the gripper open at the start pose, is subtracted, and the two fingers are concatenated. The voltages are not calibrated to newtons, so they are treated as contact-related signals and not as forces. \\[\\mathbf c_t=\\big[\\tilde{\\mathbf x}^{L}_t;\\ \\tilde{\\mathbf x}^{R}_t\\big]\\in\\mathbb R^{50}\\]`],
  vlm: ["Frozen VLM", "Sec. 3.1", `A SigLIP-based vision-language model with a PaliGemma-style architecture, as in \\(\\pi_0\\), encodes the images and the instruction into the tokens \\(E_{VL}\\). Its weights stay frozen during training.`],
  proj: ["Contact projector", "Sec. 3.1", `After normalization with training-split statistics, a linear layer maps the 50-D reading to a single contact token \\(E_c\\), which joins the vision-language tokens.`],
  fusion: ["Vision-language-contact fusion", "Sec. 3.2", `The same grasp can secure one object and damage another, so the contact token attends to the vision-language context. The block is inherited from ForceVLA: self-attention with eight heads, a feed-forward layer and four expert MLPs with top-1 routing. Two outputs are used: the fusion guidance \\(\\mathbf G_{\\mathrm{fvl}}\\), and the hidden state of the contact token, \\(\\mathbf h_f\\), after it has attended to every vision-language token.`],
  z: ["Physical interaction latent", "Sec. 3.3", `An MLP projects \\(\\mathbf h_f\\) to the unit sphere. Three branches read this one token: two heads that are supervised during training, and a projector that guides the action. The supervision therefore shapes the same representation that acts on the policy. \\[\\mathbf z_{\\mathrm{phy}}=\\frac{P_{\\mathrm{phy}}(\\mathbf h_f)}{\\lVert P_{\\mathrm{phy}}(\\mathbf h_f)\\rVert_2}\\in\\mathbb R^{128}\\]`],
  expert: ["Action expert with physical guidance", "Sec. 3.4", `The flow-matching expert of \\(\\pi_0\\) processes the robot state and a noisy action chunk. Both guidance terms are added to its hidden states before the output projection; \\(\\alpha\\) is a learned gain. In the trained model, the physical guidance has 0.36 times the magnitude of the fusion guidance. \\[\\mathbf v^{\\tau}_\\theta=P_{\\mathrm{out}}\\big(\\mathbf H^{\\tau}_{\\mathrm{act}}+\\mathbf G_{\\mathrm{fvl}}+\\mathbf G_{\\mathrm{phy}}\\big),\\qquad \\mathbf G_{\\mathrm{phy}}=\\alpha\\,P_{\\mathrm{act}}(\\mathbf z_{\\mathrm{phy}})\\]`],
  action: ["Action chunk", "Sec. 3.4", `The policy outputs 8 steps at 10 Hz, each with the linear and angular velocity of the tool and a gripper command (close, hold or open). The guidance is computed once per chunk and reused while the flow is integrated. Stage labels, group targets and prototype centers are not needed on the robot.`],
  dist: ["Interaction distribution", "Sec. 3.3, training only", `A head predicts the distribution of the grasp signal \\(f_t\\), the zeroed taxel sum of both fingers. The target of group \\(g\\) (task, condition and stage) is the mean and spread over safe demonstrations. On the robot, the predicted mean \\(\\hat\\mu_t\\) is only a readout, not a control target. \\[\\mathcal L_{\\mathrm{dist}}=\\mathbb E_t\\,D_{\\mathrm{KL}}\\big(\\mathcal N(\\mu_g,\\sigma_g^2)\\,\\big\\Vert\\,\\mathcal N(\\hat\\mu_t,\\hat\\sigma_t^2)\\big)\\]`],
  proto: ["Interaction prototypes", "Sec. 3.3, training only", `Groups that differ in object or task can share an interaction regime. Each group is described by its grasp level, its variation within an episode, the active taxels, the center of pressure and the stiffness. K-means gives 6 fixed centers, and a head predicts the soft assignment to them. \\[\\mathcal L_{\\mathrm{proto}}=-\\,\\mathbb E_t\\sum_{k=1}^{K}y_{g(t)k}\\log\\hat p_{tk}\\]`]
};
const order = ["obs", "vlm", "contact", "proj", "fusion", "z", "expert", "action"];

const svg = $("#diagram");
const marks = [...new Set(["#56606b", ...edges.map(e => e[4]).filter(Boolean)])];
svg.innerHTML = `<defs>${marks.map(c => `<marker id="a${c.slice(1)}" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="10" refX="10" refY="5" orient="auto"><path d="M0 0L11 5L0 10z" fill="${c}"/></marker>`).join("")}</defs>
<rect x="544" y="372" width="416" height="130" rx="10" fill="none" stroke="#9a86d6" stroke-dasharray="5 4"/>
<text x="944" y="495" text-anchor="end" font-size="13" font-style="italic" class="m">supervision, during training only</text>` +
edges.map(([f, t, d, l, c = "#56606b", dash]) => `<path class="edge" data-f="${f}" data-t="${t}" d="${d}" style="stroke:${c}" marker-end="url(#a${c.slice(1)})" ${dash ? 'stroke-dasharray="5 4"' : ""}/>` +
  (l ? `<text x="${l[0]}" y="${l[1]}" text-anchor="${l[3]}" font-size="14" style="fill:${c}">${l[2]}</text>` : "")).join("") +
Object.entries(blocks).map(([id, [x, y, w, h, fill, stroke, t]]) => `<g class="block" data-id="${id}" tabindex="0" role="button" aria-label="${info[id][0]}">
<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}"/>` + t.map((s, i) =>
  `<text x="${x + w / 2}" y="${y + 27 + i * 20 + (i ? 1 : 0)}" text-anchor="middle" font-size="${i ? 13 : id === "z" ? 18 : 14.5}" ${i ? "" : 'font-weight="650"'} style="fill:${id === "z" ? "#fff" : i ? "#56606b" : "#1e242b"}">${s}</text>`).join("") + "</g>").join("");

const box = $("#decision-info"), start = box.innerHTML;
let at = -1, timer;
function select(id) {
  $$(".block", svg).forEach(b => b.classList.toggle("on", b.dataset.id === id));
  $$(".edge", svg).forEach(e => e.classList.toggle("on", !!id && (e.dataset.f === id || e.dataset.t === id)));
  if (!id) { box.innerHTML = start; return; }
  const [t, sec, body] = info[id];
  box.innerHTML = `<h3>${t} <span>· ${sec}</span></h3><p>${body}</p>`; tex(box);
}
const stop = () => { clearInterval(timer); timer = 0; $("#trace").textContent = "▶ Trace one decision"; };
const step = d => { at = (at + d + order.length) % order.length; select(order[at]); };
svg.addEventListener("click", e => { const b = e.target.closest(".block"); if (b) { stop(); at = order.indexOf(b.dataset.id); select(b.dataset.id); } });
svg.addEventListener("keydown", e => { const b = e.target.closest(".block"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); stop(); at = order.indexOf(b.dataset.id); select(b.dataset.id); } });
$("#prev").onclick = () => { stop(); step(at < 0 ? 0 : -1); };
$("#next").onclick = () => { stop(); step(1); };
$("#trace").onclick = () => {
  if (timer) return stop();
  at = -1; step(1); $("#trace").textContent = "❚❚ Pause";
  timer = setInterval(() => { if (at === order.length - 1) stop(); else step(1); }, 3600);
};
}

{ // ---------- View 2: the readout before and after the lift ----------
const R = PIVLA.readout, W = 560, H = 330, L = 14, Rr = 14, top = 14, bot = 296;
const X = u => L + u * (W - L - Rr), Y = v => bot - v * (bot - top) * 1.12;
const svg = $("#readout-chart"), path = a => "M" + a.map(([u, v]) => X(u).toFixed(1) + " " + Y(v).toFixed(1)).join("L");
const band = (a, b, c) => `<rect x="${X(a)}" y="${top}" width="${X(b) - X(a)}" height="${bot - top}" fill="${c}"/>`;
const val = (a, u) => { let i = a.findIndex(p => p[0] >= u); if (i < 1) i = 1; const p = a[i - 1], q = a[i], k = (u - p[0]) / (q[0] - p[0] || 1); return p[1] + k * (q[1] - p[1]); };
svg.innerHTML = band(0, R.close, "#eef2f7") + band(R.close, R.lift, "#fdf3d8") + band(R.lift, 1, "#f4f0fd") +
  `<text x="${X(R.close / 2)}" y="318" text-anchor="middle" font-size="14" class="m">approach</text><text x="${X((R.close + R.lift) / 2)}" y="318" text-anchor="middle" font-size="14" class="m">close</text><text x="${X((R.lift + 1) / 2)}" y="318" text-anchor="middle" font-size="14" class="m">lift and carry</text>
  <text x="${X(0) + 10}" y="${top + 22}" font-size="14">readout (V)</text>
  <path d="${path(R.empty)}" fill="none" stroke="#9a86d6" stroke-width="2.4" opacity=".28"/><path d="${path(R.filled)}" fill="none" stroke="#43308c" stroke-width="2.4" opacity=".22"/>
  <clipPath id="rc"><rect id="rcr" x="0" y="0" height="${H}" width="0"/></clipPath>
  <g clip-path="url(#rc)"><path d="${path(R.empty)}" fill="none" stroke="#9a86d6" stroke-width="2.4"/><path d="${path(R.filled)}" fill="none" stroke="#43308c" stroke-width="2.4"/></g>
  <text x="${X(1) - 6}" y="${Y(val(R.filled, .95)) - 11}" text-anchor="end" font-size="15" font-weight="650">filled, 0.69</text><text x="${X(1) - 6}" y="${Y(val(R.empty, .7)) - 11}" text-anchor="end" font-size="15" font-weight="650">empty, 0.16</text>
  <line id="rcur" y1="${top}" y2="${bot}" stroke="#56606b"/><circle id="rce" r="5.5" fill="#9a86d6" stroke="#fff" stroke-width="2"/><circle id="rcf" r="5.5" fill="#43308c" stroke="#fff" stroke-width="2"/>`;
const cell = (g, n) => `<div class="grid" role="img" aria-label="${n}">${g.map(c => `<i style="--c:${c}"></i>`).join("")}</div>`;
$("#taxels").innerHTML = ["empty", "filled"].map(k => `<div><b>${k}</b>${cell(R.taxels[k][0], k + " carton, first finger")}${cell(R.taxels[k][1], k + " carton, second finger")}</div>`).join("");

const text = {
  approach: ["Approach", "The gripper descends. Both cartons look the same and receive the same instruction, and the readout is the same for both."],
  close: ["Close", "The fingers close to the light grasp. Nothing reveals the load yet, so in training both loads share one <em>prior</em> group until the load cue has had time to appear."],
  lift: ["Lift", "The payload starts to load the grasp. The taxels of the filled carton shift, those of the empty carton barely change, and the readout separates."],
  carry: ["Carry", "The readout stays near the grasp demonstrated for each load, about 0.69 V for the filled and 0.16 V for the empty carton, and the policy delivers both safely."]
};
const stops = { approach: .12, close: (R.close + R.lift) / 2, lift: R.lift + .035, carry: .8 };
const frames = u => u < R.close ? 1 : u < R.lift ? 2 : u < .5 ? 3 : u < .85 ? 4 : 5;
const range = $("#phase"), play = $("#readout-play"); let now, raf, shown;
const seg = segmented($("#stages"), [["approach", "Approach"], ["close", "Close"], ["lift", "Lift"], ["carry", "Carry"]], "approach", v => { halt(); set(stops[v]); });
function set(u) {
  range.value = u * 1000;
  const s = u < R.close ? "approach" : u < R.lift ? "close" : u < .5 ? "lift" : "carry";
  $("#rcr").setAttribute("width", X(u));
  const c = $("#rcur"); c.setAttribute("x1", X(u)); c.setAttribute("x2", X(u));
  for (const [id, a] of [["rce", R.empty], ["rcf", R.filled]]) { $("#" + id).setAttribute("cx", X(u)); $("#" + id).setAttribute("cy", Y(val(a, u))); }
  $("#taxels").classList.toggle("off", u < R.lift);
  const f = frames(u); if (f !== shown) { shown = f; $("#trial-frame").src = `media/stills/trial-${f}.jpg`; }
  if (s !== now) { now = s; $("#readout-info").innerHTML = `<h3>${text[s][0]}</h3><p>${text[s][1]}</p>`; $$("#stages button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === s)); }
}
function halt() { cancelAnimationFrame(raf); raf = 0; if (play) play.textContent = "▶ Play"; }
range.oninput = () => { halt(); set(range.value / 1000); };
play.onclick = () => {
  if (raf) return halt();
  let u = range.value >= 990 ? 0 : range.value / 1000, t0 = performance.now();
  play.textContent = "❚❚ Pause";
  const tick = t => { u += (t - t0) / 9000; t0 = t; if (u >= 1) { set(1); return halt(); } set(u); raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
};
}

{ // ---------- View 3: what each component adds (Table 2) ----------
const text = {
  arch: "Without either loss, the token still guides the action, but its embeddings collapse: almost all samples look the same to the policy, and half of the filled cartons are lost.",
  proto: "Prototypes alone keep the embeddings apart, but they do not tell the policy how firmly to hold. The tactile sum rises in only half of the trials.",
  dist: "The distribution alone gives a continuous target. The tactile sum rises in 7 of 10 trials, yet half of the filled cartons are still lost.",
  nog: "Both losses organize the token as well as in the full model (cosine 0.11), but it no longer guides the action directly. Three of the 10 filled cartons are lost.",
  full: "Both losses and direct guidance together. The policy tightens as the load appears and lifts every filled carton."
};
const dots = n => `<div class="dots" role="img" aria-label="${n} of 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? "y" : ""}"></i>`).join("")}</div>`;
segmented($("#variants"), PIVLA.ablation.map(v => [v.id, v.name]), "full", id => {
  const v = PIVLA.ablation.find(a => a.id === id);
  const part = (on, t, s) => `<div class="part ${on ? "" : "off"}"><b>${t}</b>${on ? s : "removed"}</div>`;
  $("#ablation-body").innerHTML = `<div class="parts">${part(v.dist, "Distribution loss \\(\\mathcal L_{\\mathrm{dist}}\\)", "grasp signal of safe demonstrations")}${part(v.proto, "Prototype loss \\(\\mathcal L_{\\mathrm{proto}}\\)", "six interaction regimes")}${part(v.guide, "Direct guidance \\(\\mathbf G_{\\mathrm{phy}}\\)", "latent added to the action expert")}</div>
  <div class="measure"><span>Filled cartons, successful trials</span>${dots(v.filled)}<span>${v.filled}/10</span></div>
  <div class="measure"><span>Trials whose tactile sum rises in the first 15 mm of the lift</span>${dots(v.rise)}<span>${v.rise}/10</span></div>
  <div class="measure"><span>Mean cosine between embeddings (1: collapsed)</span><div class="track"><i style="width:${v.cos * 100}%"></i></div><span>${v.cos.toFixed(2)}</span></div>`;
  $("#ablation-info").innerHTML = `<h3>${v.name}</h3><p>${text[id]}</p>`;
  tex($("#ablation-body"));
});
}
