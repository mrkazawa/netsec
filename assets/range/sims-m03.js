/* Module 03 simulations: outbreak (virus vs worm), be-the-antivirus */
(function () {
  "use strict";
  const EHE = window.EHE, h = EHE.h;

  /* ======================= OUTBREAK ======================= */
  EHE.register("outbreak", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Outbreak: virus vs worm", "A <b>virus</b> needs a human to run the infected file; a <b>worm</b> copies itself across the network on its own. Run both, then try to contain the worm.");
    const obj = EHE.objectives(el, [
      { id: "worm", t: "Run a worm with no defenses and watch it take over (> 70% infected)" },
      { id: "virus", t: "Run a virus and compare how fast it spreads" },
      { id: "contain", t: "Contain a worm outbreak to under 20% infected" },
    ], () => EHE.complete(id, 90, "Outbreak lab"));
    const cv = h("canvas", { class: "rg-canvas", width: 760, height: 330 });
    const chart = h("canvas", { class: "rg-canvas", width: 760, height: 90, style: { marginTop: ".4rem" } });
    const kind = h("select", { class: "rg-select" }, h("option", { value: "worm", text: "Worm (self-propagating)" }), h("option", { value: "virus", text: "Virus (needs user action)" }));
    const patch = h("input", { type: "range", min: 0, max: 90, step: 10, value: 0 });
    const aware = h("input", { type: "range", min: 0, max: 90, step: 10, value: 0 });
    const seg = h("input", { type: "checkbox" });
    const pv = h("b", { text: "0%" }), av = h("b", { text: "0%" });
    const stats = h("div", { class: "rg-stat" });
    const runBtn = h("button", { class: "md-button md-button--primary", text: "Release patient zero" });
    patch.oninput = () => { pv.textContent = patch.value + "%"; layout(); draw(); };
    aware.oninput = () => (av.textContent = aware.value + "%");
    seg.onchange = () => draw();

    const SEGS = [{ n: "HR", x: 10, y: 10 }, { n: "Finance", x: 390, y: 10 }, { n: "Dev", x: 10, y: 170 }, { n: "Guest Wi-Fi", x: 390, y: 170 }];
    let hosts = [], history = [], timer = null, links = [];
    function layout() {
      hosts = [];
      const rnd = mulberry(42);
      SEGS.forEach((sg, si) => {
        for (let i = 0; i < 16; i++) {
          const cx = sg.x + 30 + (i % 8) * 43 + (Math.floor(i / 8) % 2) * 20, cy = sg.y + 45 + Math.floor(i / 8) * 55 + rnd() * 18;
          hosts.push({ x: cx, y: cy, seg: si, st: "ok", patched: false });
        }
      });
      const n = Math.round((patch.value / 100) * hosts.length);
      EHE.shuffle(hosts.slice(1)).slice(0, n).forEach((x) => (x.patched = true));
    }
    function mulberry(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function draw() {
      const c = cv.getContext("2d");
      const dark = document.body.getAttribute("data-md-color-scheme") === "slate";
      c.clearRect(0, 0, cv.width, cv.height);
      SEGS.forEach((sg) => {
        c.strokeStyle = seg.checked ? "#c2921d" : dark ? "#334155" : "#cbd5e1"; c.lineWidth = seg.checked ? 3 : 1.5;
        c.setLineDash(seg.checked ? [] : [6, 5]);
        c.beginPath(); c.roundRect(sg.x, sg.y, 360, 150, 14); c.stroke(); c.setLineDash([]);
        c.fillStyle = dark ? "#94a3b8" : "#475569"; c.font = "bold 12px sans-serif"; c.fillText((seg.checked ? "" : "") + sg.n, sg.x + 10, sg.y + 18);
      });
      links.forEach((l) => { c.strokeStyle = "rgba(239,68,68," + l.a + ")"; c.lineWidth = 2; c.beginPath(); c.moveTo(l.a1.x, l.a1.y); c.lineTo(l.b.x, l.b.y); c.stroke(); });
      hosts.forEach((ho) => {
        c.beginPath(); c.arc(ho.x, ho.y, 11, 0, Math.PI * 2);
        c.fillStyle = ho.st === "inf" ? "#d64f38" : ho.patched ? "#4a9973" : dark ? "#475569" : "#cbd5e1";
        c.fill();
        c.font = "12px sans-serif"; c.textAlign = "center"; c.fillStyle = "#fff";
        c.fillText(ho.st === "inf" ? "!" : ho.patched ? "✓" : "", ho.x, ho.y + 4); c.textAlign = "left";
      });
      // chart
      const g = chart.getContext("2d"); g.clearRect(0, 0, chart.width, chart.height);
      g.strokeStyle = dark ? "#334155" : "#e2e8f0"; g.strokeRect(0.5, 0.5, chart.width - 1, chart.height - 1);
      g.strokeStyle = "#d64f38"; g.lineWidth = 2.5; g.beginPath();
      history.forEach((v, i) => { const x = 8 + (i / 60) * (chart.width - 16), y = chart.height - 8 - (v / hosts.length) * (chart.height - 16); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.stroke(); g.fillStyle = dark ? "#94a3b8" : "#64748b"; g.font = "11px sans-serif"; g.fillText("infected hosts over time", 10, 14);
      const inf = hosts.filter((x) => x.st === "inf").length;
      stats.innerHTML = "";
      stats.append(h("div", null, h("b", { text: inf + "/" + hosts.length }), h("small", { text: "infected" })),
        h("div", null, h("b", { text: Math.round((inf / hosts.length) * 100) + "%" }), h("small", { text: "of the network" })),
        h("div", null, h("b", { text: history.length ? history.length - 1 : 0 }), h("small", { text: "ticks elapsed" })));
    }
    function run() {
      clearInterval(timer); layout(); links = [];
      hosts[0].st = "inf"; hosts[0].patched = false; history = [1];
      const isWorm = kind.value === "worm";
      const segOn = seg.checked, aw = aware.value / 100;
      let stale = 0;
      runBtn.disabled = true;
      timer = setInterval(() => {
        links = links.map((l) => ({ ...l, a: l.a - 0.25 })).filter((l) => l.a > 0);
        const infected = hosts.filter((x) => x.st === "inf");
        const newly = [];
        infected.forEach((src) => {
          const tries = isWorm ? 2 : 1;
          for (let t = 0; t < tries; t++) {
            if (!isWorm && Math.random() > 0.22 * (1 - aw)) continue; // victim must open the attachment
            const pool = segOn ? hosts.filter((x) => x.seg === src.seg || Math.random() < 0.015) : hosts;
            const tgt = pool[Math.floor(Math.random() * pool.length)];
            if (tgt.st === "ok" && !tgt.patched) { newly.push(tgt); links.push({ a1: src, b: tgt, a: 1 }); }
          }
        });
        newly.forEach((x) => (x.st = "inf"));
        history.push(hosts.filter((x) => x.st === "inf").length);
        stale = newly.length ? 0 : stale + 1;
        draw();
        if (history.length > 60 || stale > 12) finish(isWorm);
      }, 160);
    }
    function finish(isWorm) {
      clearInterval(timer); runBtn.disabled = false;
      const pct = history[history.length - 1] / hosts.length;
      if (isWorm && pct > 0.7 && +patch.value === 0 && !seg.checked) obj.hit("worm");
      if (!isWorm) obj.hit("virus");
      if (isWorm && pct < 0.2 && !obj.has("contain")) { obj.hit("contain"); EHE.flagReveal(el, "secret-segment-patch-contain", "worm contained"); }
      EHE.toast("Outbreak over: " + Math.round(pct * 100) + "% infected", pct < 0.2 ? "win" : "info");
    }
    runBtn.onclick = run;
    el.append(cv, chart, stats,
      h("div", { class: "rg-controls" }, kind,
        h("label", { class: "rg-range", style: { minWidth: "180px" } }, "Patched", patch, pv),
        h("label", { class: "rg-range", style: { minWidth: "180px" } }, "User awareness", aware, av),
        h("label", { class: "rg-toggle" }, seg, "Network segmentation"), runBtn),
      h("p", { html: "<small>Patched hosts (green ✓) cannot be infected. Awareness only helps against the virus (fewer people open the attachment). Segmentation puts firewalls between the four zones.</small>" }),
      obj.el);
    layout(); draw();
  });

  /* ======================= BE THE ANTIVIRUS ======================= */
  const SIGDB = ["9f2c1e", "77ab03", "c0ffee"];
  const SAMPLES = [
    { n: "invoice_0423.pdf.exe", hash: "9f2c1e…a1", beh: ["Double extension", "Drops file in Startup folder", "Connects to unknown IP on port 4444"], bad: true, why: "Known Trojan, its hash is in the signature DB." },
    { n: "photo_viewer_setup.exe", hash: "51d8e0…77", beh: ["Installs to Program Files", "Creates desktop shortcut", "Digitally signed by vendor"], bad: false, why: "Normal installer behaviour, valid signature." },
    { n: "lockbit_variant_b.exe", hash: "e41a9b…02", beh: ["Encrypts hundreds of files per minute", "Deletes shadow copies", "Drops README_RESTORE.txt"], bad: true, why: "Ransomware. New hash (signature misses it) but the behaviour is unmistakable, heuristics catch it." },
    { n: "backup_tool.exe", hash: "3b7744…9c", beh: ["Reads many files", "Writes one archive to D:\\Backup", "Scheduled by IT at 02:00"], bad: false, why: "Reading many files is normal for backup software; nothing is encrypted in place." },
    { n: "update.ps1 (no file on disk)", hash: "– memory only –", beh: ["PowerShell launched by Word macro", "Downloads code and runs it in memory", "Injects into explorer.exe"], bad: true, why: "Fileless malware: nothing for a signature to match; behaviour monitoring is the only way." },
    { n: "keyboard_helper.dll", hash: "77ab03…5e", beh: ["Hooks keyboard API", "Writes keystrokes to hidden file"], bad: true, why: "Known keylogger signature (spyware)." },
    { n: "chrome_update.exe", hash: "a90c4d…11", beh: ["Signed by Google LLC", "Replaces files in its own folder"], bad: false, why: "Legitimate signed updater." },
    { n: "free_game_crack.exe", hash: "6d03f1…b8", beh: ["Mutates its own code on each run (polymorphic)", "Disables antivirus service", "Adds Run registry key"], bad: true, why: "Polymorphic malware: hash changes every time, so signatures fail; killing the AV and persistence are red flags." },
    { n: "report_q3.xlsx", hash: "2e19aa…40", beh: ["Opens in Excel", "No macros"], bad: false, why: "Plain spreadsheet without macros." },
    { n: "svch0st.exe", hash: "c0ffee…13", beh: ["Name imitates a Windows process", "Runs from Temp folder", "Beacons to C2 every 60 s"], bad: true, why: "Known botnet agent (hash match) masquerading as svchost." },
  ];
  EHE.register("avscan", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Be the antivirus engine", "Ten files arrive. Use the <b>signature DB</b> first, then the <b>sandbox behaviour</b> report. Allow or quarantine each one.");
    const queue = EHE.shuffle(SAMPLES);
    let idx = 0, score = 0;
    const decisions = [];
    const card = h("div", { class: "rg-panel" });
    const prog = h("div", { class: "rg-gauge" }, h("span", { style: { width: "0%", background: "#4d7c98" } }));
    el.append(h("div", { class: "rg-panel", style: { marginBottom: ".6rem" } }, h("h5", { text: "Signature database (hash prefixes)" }), h("code", { text: SIGDB.join("   ") })), prog, card);
    function show() {
      prog.firstChild.style.width = (idx / queue.length) * 100 + "%";
      card.innerHTML = "";
      if (idx >= queue.length) return end();
      const f = queue[idx];
      const sigOut = h("div", { class: "rg-mono", style: { minHeight: "1.4em" } });
      const behOut = h("ul", { style: { display: "none" } }, f.beh.map((b) => h("li", { text: b })));
      card.append(h("h5", { text: "File " + (idx + 1) + " of " + queue.length }),
        h("div", { style: { fontSize: ".9rem", fontWeight: 800 }, text: "" + f.n }),
        h("div", { class: "rg-mono", text: "hash: " + f.hash }),
        h("div", { class: "rg-controls" },
          h("button", { class: "md-button", text: "Signature lookup", onclick: () => {
            const hit = SIGDB.some((p) => f.hash.startsWith(p));
            sigOut.innerHTML = hit ? "<span class='rg-pill red'>MATCH</span> known malware signature" : "<span class='rg-pill'>no match</span> " + (f.hash.startsWith("–") ? "there is no file to hash!" : "unknown hash");
          } }),
          h("button", { class: "md-button", text: "Run in sandbox (behaviour)", onclick: () => (behOut.style.display = "") })),
        sigOut, behOut,
        h("div", { class: "rg-controls" },
          h("button", { class: "md-button", text: "✓ Allow", onclick: () => decide(false) }),
          h("button", { class: "md-button md-button--primary", text: "Quarantine", onclick: () => decide(true) })));
    }
    function decide(q) {
      const f = queue[idx];
      const ok = q === f.bad; if (ok) score++;
      decisions.push({ f, ok, q });
      EHE.toast(ok ? "Correct call" : "Wrong call: " + f.why, ok ? "win" : "bad");
      idx++; show();
    }
    function end() {
      card.append(h("div", { class: "rg-end " + (score >= 8 ? "win" : "lose") }, h("div", { class: "rg-end__big", text: "Detection score: " + score + "/10" })),
        h("table", { class: "rg-table" }, decisions.map((d) => h("tr", null, h("td", { text: d.ok ? "✓" : "✗" }), h("td", { text: d.f.n }), h("td", { text: d.f.why })))),
        h("p", { html: "Notice: only <b>3 of 6</b> malicious samples were catchable by signatures. Polymorphic and fileless malware need <b>heuristic / behavioural</b> detection." }),
        h("button", { class: "md-button", text: "↺ Replay", onclick: () => { idx = 0; score = 0; decisions.length = 0; show(); } }));
      if (score >= 8) EHE.complete(id, 80, "Be the antivirus");
      if (score === 10) EHE.flagReveal(card, "secret-behaviour-beats-signatures");
    }
    show();
  });
})();
