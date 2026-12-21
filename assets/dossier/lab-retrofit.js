/* ══════════════════════════════════════════════════════════════════
   LAB RETROFIT v0.18.0 — Editorial Sheet Chrome Injection
   · Turns each section into a numbered sheet: cropmarks + running head + folio
   · Adds concise manual metadata strip under masthead
   · Deterministic ?skip=1 support
   ══════════════════════════════════════════════════════════════════ */
(function () {
  if (location.search.includes("skip")) {
    document.querySelectorAll(".boot").forEach((b) => b.classList.add("off"));
    document.body.classList.remove("locked");
    const sy = new URLSearchParams(location.search).get("scroll");
    if (sy) setTimeout(() => window.scrollTo(0, +sy), 180);
  }

  const secs = [...document.querySelectorAll(".page section.section, .page section.mark-wrap")];
  secs.forEach((sec, i) => {
    ["tl", "tr", "bl", "br"].forEach((p) => {
      if (sec.querySelector(":scope > .cm." + p)) return;
      const s = document.createElement("span");
      s.className = "cm " + p;
      sec.appendChild(s);
    });

    const h = [...sec.children].find((el) => el.classList && el.classList.contains("demo-h") && !el.classList.contains("conv"));
    if (h) {
      const m = h.textContent.trim().match(/^(\d{2})\s*\/\s*(.*)$/);
      if (m) {
        const rh = document.createElement("div");
        rh.className = "rh";
        const no = document.createElement("span"); no.className = "no"; no.textContent = m[1];
        const ti = document.createElement("span"); ti.className = "ti"; ti.innerHTML = h.innerHTML.replace(/^\s*\d{2}\s*\/\s*/, "");
        const fo = document.createElement("span"); fo.className = "fo"; fo.textContent = "P." + String(i + 1).padStart(2, "0");
        rh.append(no, ti, fo);
        sec.insertBefore(rh, h);
        h.classList.add("conv");
      }
    }

    if (!sec.querySelector(":scope > .folio")) {
      const f = document.createElement("div");
      f.className = "folio";
      f.textContent = "P." + String(i + 1).padStart(2, "0") + " — MOTION LAB v0.20.0";
      sec.appendChild(f);
    }
  });

  const head = document.querySelector(".hud-header");
  if (head && !document.querySelector(".lab-note")) {
    const n = document.createElement("div");
    n.className = "lab-note";
    n.innerHTML =
      "<span><b>MOTION LAB</b> / 动效手册 — 莱茵生命 FUI 与印刷交互仪器库</span>" +
      "<span>MODULES " + String(secs.length).padStart(2, "0") + " · 21 WEBAUDIO SFX · KEYBOARD READY</span>" +
      "<span>FILE X-001 // REFERENCE MANUAL</span>";
    head.parentNode.insertBefore(n, head.nextSibling);
  }
})();
