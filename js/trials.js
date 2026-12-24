{
const D = PIVLA.loads, stills = { 250: { pi0: "carton dropped", pi05: "carton crushed", forcevla: "carton not lifted" } };
const label = m => m + " g" + (m === 10 ? ", empty" : m === 250 ? ", filled" : ", unseen");
segmented($("#load"), D.mass.map(m => [m, label(m)]), 250, m => {
  const i = D.mass.indexOf(+m), box = $("#carton-clips");
  box.innerHTML = POLICIES.map(p => {
    const fail = stills[m]?.[p.id];
    return `<figure class="clip" data-ratio="4/3" data-src="media/clips/carton-${m}g-${p.id}.mp4" data-note="one full trial with the ${m} g carton" ${fail ? `data-still="media/stills/c250-${p.id}.jpg" data-alt="Filled carton: ${fail}"` : ""}>
      <div class="clip-title"><span>${p.name}</span><span>${D[p.id][i] / 10}/10 safe</span></div>${fail ? `<figcaption>One failed trial of Fig. 1: ${fail}.</figcaption>` : ""}</figure>`;
  }).join("");
  $$("figure.clip", box).forEach(mountClip);
  $("#play-all").disabled = $("#restart").disabled = true;
});
$("#carton-clips").addEventListener("clipready", () => $("#play-all").disabled = $("#restart").disabled = false);
const vids = () => $$("#carton-clips video");
$("#play-all").onclick = () => { const p = vids().some(v => v.paused && !v.ended); vids().forEach(v => p ? v.play().catch(() => {}) : v.pause()); };
$("#restart").onclick = () => vids().forEach(v => { v.currentTime = 0; v.play().catch(() => {}); });

const C = PIVLA.table1;
$("#produce-clips").innerHTML = C.conditions.slice(0, 6).map((c, i) => `<figure class="clip" data-ratio="690/571" data-src="media/clips/produce-${c.toLowerCase()}-pivla.mp4" data-still="media/stills/t1-${c.toLowerCase()}.jpg" data-alt="The gripper holds the ${c.toLowerCase()}">
  <div class="clip-title"><span>${c}</span><span>${C.pivla.safe[i] / 10}/10 safe</span></div></figure>`).join("");
$$("#produce-clips .clip").forEach(mountClip);
}
