const POLICIES = [
  { id: "pivla",    name: "PiVLA",    color: "#5a41b0", contact: true },
  { id: "forcevla", name: "ForceVLA", color: "#d55e00", contact: true },
  { id: "pi05",     name: "π<sub>0.5</sub>", svg: 'π<tspan dy="4" font-size=".74em">0.5</tspan>', color: "#0b8a63", contact: false },
  { id: "pi0",      name: "π<sub>0</sub>", svg: 'π<tspan dy="4" font-size=".74em">0</tspan>', color: "#3a8fc4", contact: false }
];
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Mathematics: \( ... \) inline, \[ ... \] displayed.
function tex(root) {
  if (window.renderMathInElement) renderMathInElement(root, { throwOnError: false, delimiters: [
    { left: "\\(", right: "\\)", display: false }, { left: "\\[", right: "\\]", display: true }] });
}

// Tooltip shared by all charts: put the HTML in data-tip.
const tip = document.createElement("div");
tip.className = "tip"; tip.hidden = true; document.body.append(tip);
function moveTip(x, y, html) {
  tip.innerHTML = html; tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = Math.max(6, Math.min(innerWidth - r.width - 6, x + 14)) + "px";
  tip.style.top = (y + 16 + r.height > innerHeight ? y - r.height - 10 : y + 16) + "px";
}
document.addEventListener("pointermove", e => {
  const t = e.target.closest?.("[data-tip]");
  if (t) moveTip(e.clientX, e.clientY, t.dataset.tip); else if (!e.target.closest?.("[data-own-tip]")) tip.hidden = true;
});
document.addEventListener("focusin", e => {
  const t = e.target.closest?.("[data-tip]");
  if (t) { const r = t.getBoundingClientRect(); moveTip(r.right, r.top, t.dataset.tip); } else tip.hidden = true;
});
addEventListener("scroll", () => tip.hidden = true, { passive: true });

// Segmented control: calls fn(value) on every change and once at the start.
function segmented(el, options, value, fn) {
  el.classList.add("segmented"); el.setAttribute("role", "group");
  el.innerHTML = options.map(([v, label]) => `<button type="button" data-v="${v}">${label}</button>`).join("");
  const set = v => { $$("button", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.v === String(v))); fn(v); };
  el.addEventListener("click", e => { const b = e.target.closest("button"); if (b) set(b.dataset.v); });
  set(value); return set;
}

// Tabs of "How it works"; each view has its own address (#how, #readout, #ablation).
const tabs = $(".tabs");
if (tabs) {
  const names = $$("button", tabs).map(b => b.dataset.view);
  const show = v => {
    $$("button", tabs).forEach(b => { const on = b.dataset.view === v; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
    names.forEach(n => $("#view-" + n).hidden = n !== v);
    dispatchEvent(new Event("viewchange"));
  };
  tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.view); });
  tabs.addEventListener("keydown", e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const i = (names.indexOf(document.activeElement.dataset.view) + d + names.length) % names.length;
    show(names[i]); $$("button", tabs)[i].focus();
  });
  const fromHash = () => {
    const h = location.hash.slice(1);
    if (h === "readout" || h === "ablation") { show(h); $("#how").scrollIntoView(); }
  };
  show("decision"); fromHash(); addEventListener("hashchange", fromHash);
}

const copy = $("#copy-bib");
if (copy) copy.onclick = async () => {
  try { await navigator.clipboard.writeText($("#bib").textContent); copy.textContent = "Copied"; }
  catch { getSelection().selectAllChildren($("#bib")); copy.textContent = "Selected"; }
  setTimeout(() => copy.textContent = "Copy", 1800);
};
tex(document.body);
