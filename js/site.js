// ---------------------------------------------------------------------------
// Video slots whose file is missing show a placeholder in local previews. On the
// public site they are hidden, or show only their still image.
const SHOW_PLACEHOLDERS = !location.hostname.endsWith("github.io");
// ---------------------------------------------------------------------------

const POLICIES = [
  { id: "pivla",    name: "PiVLA",    color: "#5a41b0", contact: true },
  { id: "forcevla", name: "ForceVLA", color: "#d55e00", contact: true },
  { id: "pi05",     name: "π<sub>0.5</sub>", svg: 'π<tspan dy="4" font-size=".74em">0.5</tspan>', color: "#0b8a63", contact: false },
  { id: "pi0",      name: "π<sub>0</sub>", svg: 'π<tspan dy="4" font-size=".74em">0</tspan>', color: "#3a8fc4", contact: false }
];
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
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

// Video slots. A <figure class="clip" data-src="media/clips/x.mp4"> looks for its file:
// if it is there, the video is shown; if not, the still image and/or the placeholder.
//   data-still  image shown until the video exists       data-ratio  e.g. "4/3" (default 16/9)
//   data-note   what the clip should show                data-loop   plays by itself, muted, in a loop
const PLAY = '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15.5" fill="#fff" stroke="#8d97a2" stroke-width="1.5"/><path d="M14 11.2v11.6L23.4 17z" fill="#56606b"/></svg>';
function mountClip(fig) {
  const { src, still, note = "", ratio, loop, alt = "" } = fig.dataset;
  const file = src.split("/").pop();
  const frame = document.createElement("div");
  frame.className = "frame" + (still ? "" : " empty") + (fig.hasAttribute("data-natural") ? " natural" : "");
  if (ratio) frame.style.setProperty("--ratio", ratio);
  frame.innerHTML = (still ? `<img src="${still}" alt="${alt}">` : "") + (!SHOW_PLACEHOLDERS ? "" : still
    ? `<div class="chip">Still image · video to be added: <code>${file}</code></div>`
    : `<div class="slot">${PLAY}<b>Video to be added</b><code>${file}</code><span>${note}</span></div>`);
  $(".frame", fig)?.remove();
  const title = $(".clip-title", fig);
  title ? title.after(frame) : fig.prepend(frame);
  if (!still && !SHOW_PLACEHOLDERS) {
    if (fig.hasAttribute("data-soon")) frame.innerHTML = `<div class="slot">${PLAY}<b>Video coming soon</b></div>`; else fig.hidden = true;
  }

  const v = document.createElement("video");
  v.muted = true; v.playsInline = true; v.preload = "metadata"; v.controls = true;
  if (loop !== undefined) { v.loop = true; v.autoplay = !REDUCED; }
  v.addEventListener("loadedmetadata", () => {
    frame.className = "frame"; frame.replaceChildren(v); fig.hidden = false;
    frame.style.setProperty("--ratio", v.videoWidth + "/" + v.videoHeight);
    fig.dispatchEvent(new CustomEvent("clipready", { bubbles: true }));
  }, { once: true });
  v.src = src;
}
$$("figure.clip").forEach(mountClip);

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
