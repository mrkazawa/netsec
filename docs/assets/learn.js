/* Interactives of the chapters. No tracking, nothing is stored or sent. */
(() => {
  "use strict";
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "on") for (const [e, f] of Object.entries(v)) n.addEventListener(e, f);
      else if (k === "html") n.innerHTML = v;
      else if (v === true) n.setAttribute(k, "");
      else if (v !== false && v != null) n.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null && c !== "") n.append(c);
    return n;
  };
  const btn = (t, f, c = "") => el("button", { type: "button", class: c, on: { click: f } }, t);
  const say = () => el("div", { class: "say", "aria-live": "polite" });
  const q = t => el("p", { class: "q" }, t);
  const range = (min, max, val, f, label) => el("input", { type: "range", min, max, value: val, step: 1, "aria-label": label, on: { input: e => f(+e.target.value) } });
  const set = (n, h) => { n.innerHTML = h; };
  const shuffle = a => { a = a.map((x, i) => [x, i]); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const W = {};

  /* ---------------------------------------------------------------- shared */
  W.sort = (box, d) => {
    let done = 0, first = 0;
    const s = say();
    box.append(q(d.q));
    d.items.forEach(([t, right, why]) => {
      let tried = false;
      const note = el("div", { class: "why", "aria-live": "polite" });
      const bs = d.bins.map((b, i) => btn(b, () => {
        if (i === right) {
          bs[i].classList.add("good"); bs.forEach(x => { x.disabled = true; }); note.textContent = why;
          done++; if (!tried) first++;
          if (done === d.items.length) set(s, `<b>${first} of ${done} right at the first try.</b>`);
        } else { bs[i].classList.add("bad"); bs[i].disabled = true; tried = true; note.textContent = "Not this one. Try again."; }
      }));
      box.append(el("div", { class: d.bins.length > 4 ? "item many" : "item" }, el("span", {}, t), el("div", { class: "bar" }, bs), note));
    });
    box.append(s);
  };

  W.spot = (box, d) => {
    const picks = new Set(), need = d.rows.filter(r => r[1]).length, s = say(), notes = el("div", { class: "notes" });
    const lines = d.rows.map(([t], i) => {
      const b = btn(t, () => { picks.has(i) ? picks.delete(i) : picks.add(i); b.classList.toggle("pick"); b.setAttribute("aria-pressed", picks.has(i)); set(s, `${picks.size} of ${need} marked`); });
      b.setAttribute("aria-pressed", "false");
      return b;
    });
    const check = btn("Check", () => {
      const hit = [...picks].filter(i => d.rows[i][1]).length, wrong = picks.size - hit;
      lines.forEach((b, i) => { b.disabled = true; b.classList.remove("pick"); if (d.rows[i][1]) b.classList.add("hit"); else if (picks.has(i)) b.classList.add("miss"); });
      set(s, `<b>${hit} of ${need} found${wrong ? `, ${wrong} marked by mistake` : ""}.</b>`);
      notes.replaceChildren(...d.rows.map(([t, bad, why], i) => (bad || picks.has(i)) ? el("div", {}, el("span", { class: "m" }, `${bad ? "Suspicious" : "Normal"}: `), el("span", {}, t.trim().replace(/\s+/g, " ").slice(0, 58) + " "), el("br"), el("span", { class: "dim" }, why)) : null).filter(Boolean));
      check.disabled = true;
    }, "go");
    const again = btn("Start again", () => { picks.clear(); lines.forEach(b => { b.disabled = false; b.className = ""; b.setAttribute("aria-pressed", "false"); }); notes.replaceChildren(); set(s, ""); check.disabled = false; });
    box.append(q(d.q), el("div", { class: "lines " + d.kind }, lines), el("div", { class: "bar" }, check, again), s, notes);
  };

  W.steps = (box, d) => {
    let i = 0;
    const svg = box.querySelector("svg"), groups = svg ? [...svg.querySelectorAll("[data-g]")] : [], marks = svg ? [...svg.querySelectorAll(".mk")] : [];
    const tabs = d.items.map((it, j) => btn(it[0], () => go(j)));
    const out = el("div", { class: "cols", "aria-live": "polite" });
    const go = j => {
      i = (j + d.items.length) % d.items.length;
      tabs.forEach((t, k) => { t.classList.toggle("go", k === i); t.setAttribute("aria-current", k === i ? "step" : "false"); });
      groups.forEach(g => g.classList.toggle("off", +g.dataset.g.slice(1) > i));
      marks.forEach(m => m.classList.toggle("on", +m.dataset.n === i + 1));
      set(out, `<div><b>The attacker</b><p>${d.items[i][1]}</p></div><div><b>You</b><p>${d.items[i][2]}</p></div>`);
    };
    marks.forEach(m => m.addEventListener("click", () => go(+m.dataset.n - 1)));
    box.append(el("div", { class: "bar" }, tabs), out, el("div", { class: "bar" }, btn("Back", () => go(i - 1)), btn("Next step", () => go(i + 1), "go")));
    go(0);
  };

  W.quiz = (box, d) => {
    let done = 0, ok = 0;
    const s = say();
    d.items.forEach(([t, opts, right, why], n) => {
      const note = el("div", { class: "why", "aria-live": "polite" });
      const bs = opts.map((o, i) => btn(o, () => {
        bs.forEach((b, k) => { b.disabled = true; if (k === right) b.classList.add("good"); });
        if (i !== right) bs[i].classList.add("bad"); else ok++;
        note.textContent = why; if (++done === d.items.length) set(s, `<b>${ok} of ${done}.</b> ${ok === done ? "Ready for class." : "Read the parts you missed once more."}`);
      }));
      box.append(el("div", { style: n ? "margin-top:1rem" : "" }, el("p", { class: "q" }, `${n + 1}. ${t}`), el("div", { class: "bar" }, bs), note));
    });
    box.append(s);
  };

  /* ---------------------------------------------------------------- week 1 */
  W.risk = box => {
    let L = 3, I = 3; const s = say(), cells = [], grid = el("div", { class: "grid5", "aria-hidden": "true" });
    for (let r = 5; r >= 1; r--) for (let c = 1; c <= 5; c++) { const n = r * c, e = el("i", { class: n >= 15 ? "c" : n >= 6 ? "b" : "a" }); cells.push([r, c, e]); grid.append(e); }
    const Lw = ["", "almost never", "once in several years", "about once a year", "several times a year", "every month"], Iw = ["", "hardly noticed", "annoying for a day", "loses a day of sales", "loses customers and money", "the shop may close"];
    const a = el("span"), b = el("span");
    const show = () => {
      cells.forEach(([r, c, e]) => e.classList.toggle("here", r === L && c === I)); a.textContent = Lw[L]; b.textContent = Iw[I];
      const n = L * I;
      set(s, `<span class="big">${n}</span> <b>${n >= 15 ? "Act now." : n >= 6 ? "Plan a measure." : "Accept and watch."}</b> The number helps you to sort. The reason behind it is what counts in your report.`);
    };
    box.append(q("The router still has its factory password. How big is the risk?"), el("div", { class: "cols" },
      el("div", {}, el("label", {}, "How likely? ", a, range(1, 5, 3, v => { L = v; show(); }, "How likely")), el("label", { style: "margin-top:.7rem" }, "How bad? ", b, range(1, 5, 3, v => { I = v; show(); }, "How bad"))),
      el("div", {}, grid, el("div", { class: "dim" }, "Up: more likely. Right: worse."))), s);
    show();
  };

  W.layers = box => {
    const names = ["Policies and people", "Physical", "Perimeter", "Internal network", "Host", "Application", "Data"];
    const what = ["staff know the rules", "locked cabinet, camera", "firewall", "separate guest Wi-Fi", "updates, antivirus", "login with MFA", "encryption, backup"];
    const cases = [["A caller asks the cashier for the password", { 0: "The cashier knows that nobody may ask for a password.", 5: "The password alone is not enough. The second proof is missing." }],
      ["A tablet is stolen from the counter", { 1: "The tablet was locked to the counter.", 5: "The app asks for a second proof.", 6: "The storage is encrypted. The thief has a tablet, not the data." }],
      ["An infected laptop joins the guest Wi-Fi", { 3: "Guests cannot reach the cashier's network.", 4: "The tablet is updated, so the infection finds no weakness.", 6: "Files are damaged, but there is a backup." }],
      ["Someone on the internet tries the router", { 2: "The firewall does not answer connections from outside.", 4: "The router has no known weakness and no default password." }]];
    const on = names.map(() => true), svg = box.querySelector("svg"), g = names.map((_, i) => svg.querySelector(`[data-g="l${i}"]`)), s = say();
    const tg = names.map((n, i) => btn(`${i + 1}. ${n}: ${what[i]}`, () => { on[i] = !on[i]; draw(); set(s, "Now send an attack."); }, "on"));
    const draw = () => tg.forEach((b, i) => { b.classList.toggle("on", on[i]); b.setAttribute("aria-pressed", on[i]); g[i].classList.toggle("off", !on[i]); });
    box.append(q("Layers, from the outside in"), el("div", { class: "bar" }, tg), q("Attacks"), el("div", { class: "bar" }, cases.map(([t, stop]) => btn(t, () => {
      const i = names.findIndex((_, k) => on[k] && stop[k]);
      set(s, i < 0 ? `<b>Nothing stopped it.</b> The layers that could help were off: ${Object.keys(stop).map(k => names[k].toLowerCase()).join(", ")}.` : `<b>Stopped at layer ${i + 1}, ${names[i].toLowerCase()}.</b> ${stop[i]}`);
    }))), s);
    draw();
  };

  /* ---------------------------------------------------------------- week 5 */
  W.spread = box => {
    const svg = box.querySelector("svg"), pcs = [...Array(12).keys()].map(i => svg.querySelector(`[data-g="pc${i}"]`)), wall = svg.querySelector('[data-g="wall"]');
    let kind = "worm", seg = false, patch = false, sick, fixed, t; const s = say();
    const opt = (label, get, flip) => { const b = btn(label, () => { flip(); b.classList.toggle("on", get()); b.setAttribute("aria-pressed", get()); reset(); }); return b; };
    const w1 = btn("Worm: spreads alone", () => { kind = "worm"; pick(); }), w2 = btn("Virus: needs a click", () => { kind = "virus"; pick(); });
    const pick = () => { w1.classList.toggle("go", kind === "worm"); w2.classList.toggle("go", kind === "virus"); reset(); };
    const draw = () => { pcs.forEach((p, i) => p.classList.toggle("sick", sick.has(i))); wall.classList.toggle("off", !seg); };
    const reset = () => { sick = new Set([0]); fixed = new Set(patch && kind === "worm" ? [1, 4, 6, 7, 9, 11] : []); t = 0; draw(); set(s, "Minute 0. One computer is infected."); };
    const step = () => {
      t++; const max = kind === "worm" ? sick.size : (t % 3 === 0 ? 1 : 0); let add = 0;
      for (let i = 0; i < 12 && add < max; i++) if (!sick.has(i) && !fixed.has(i) && (!seg || i < 6)) { sick.add(i); add++; }
      draw(); const pv = patch && kind === "virus", stuck = ![...Array(12).keys()].some(i => !sick.has(i) && !fixed.has(i) && (!seg || i < 6));
      set(s, `Minute ${t}. <b>${sick.size} of 12 infected.</b> ${stuck ? (pv ? (seg ? "The wall helped. The updates did not: people opened the file themselves." : "Updates do not stop a file that people open themselves.") : seg && patch ? "It stops. The wall and the updates saved the rest." : seg ? "It stops at the wall. The second room is safe." : patch ? "It stops. Updated computers are not infected." : "Nothing was left to stop it.") : kind === "virus" ? "It waits until someone opens the file." : ""}`);
    };
    box.append(el("div", { class: "bar" }, w1, w2), el("div", { class: "bar" }, opt("Wall between the rooms", () => seg, () => { seg = !seg; }), opt("Half of the computers updated", () => patch, () => { patch = !patch; })), el("div", { class: "bar" }, btn("Next minute", step, "go"), btn("Start again", () => reset())), s);
    pick();
  };

  W.cvss = box => {
    const M = [["AV", "Where must the attacker be?", [["N", "Internet"], ["A", "Same network"], ["L", "On the device"], ["P", "Touching it"]]], ["AC", "Is it difficult?", [["L", "No"], ["H", "Yes"]]], ["AT", "Is a special situation needed?", [["N", "No"], ["P", "Yes"]]], ["PR", "Is an account needed?", [["N", "None"], ["L", "Normal user"], ["H", "Administrator"]]], ["UI", "Must a user do something?", [["N", "No"], ["P", "A little"], ["A", "Yes, clearly"]]],
      ["VC", "Can data be read?", [["H", "All"], ["L", "Some"], ["N", "None"]]], ["VI", "Can data be changed?", [["H", "All"], ["L", "Some"], ["N", "None"]]], ["VA", "Can it be stopped?", [["H", "Completely"], ["L", "Partly"], ["N", "No"]]]];
    const v = { AV: "N", AC: "L", AT: "N", PR: "N", UI: "N", VC: "H", VI: "H", VA: "H" }, s = say(), bs = {};
    const ex = [["Default password on the internet-facing router", "N L N N N H H H"], ["Records program: opens a bad file, user must click", "L L N N A H H H"], ["Printer page shows its status to everyone", "A L N N N L N N"]];
    const show = () => {
      for (const k in v) for (const o in bs[k]) { bs[k][o].classList.toggle("go", v[k] === o); bs[k][o].setAttribute("aria-pressed", v[k] === o); }
      const sel = Object.assign({ SC: "N", SI: "N", SA: "N", E: "X", CR: "X", IR: "X", AR: "X" }, v); for (const k of ["MAV", "MAC", "MAT", "MPR", "MUI", "MVC", "MVI", "MVA", "MSC", "MSI", "MSA"]) sel[k] = "X";
      const n = window.cvss40(sel), name = n === 0 ? "None" : n < 4 ? "Low" : n < 7 ? "Medium" : n < 9 ? "High" : "Critical";
      set(s, `<span class="big">${n.toFixed(1)}</span> <b>${name}</b><br><span class="dim">CVSS:4.0/${Object.entries(v).map(([k, x]) => k + ":" + x).join("/")}/SC:N/SI:N/SA:N</span>`);
    };
    box.append(q("Rate a weakness yourself"), el("div", { class: "bar" }, el("span", { class: "dim" }, "Examples:"), ex.map(([t, c]) => btn(t, () => { c.split(" ").forEach((x, i) => { v[M[i][0]] = x; }); show(); }))));
    M.forEach(([k, t, o]) => { bs[k] = {}; box.append(el("div", { class: d.bins.length > 4 ? "item many" : "item" }, el("span", {}, t), el("div", { class: "bar" }, o.map(([c, l]) => bs[k][c] = btn(l, () => { v[k] = c; show(); }))))); });
    box.append(s, el("p", { class: "dim" }, "Base score only, without effect on other systems. Calculation: the official CVSS 4.0 code by FIRST."));
    show();
  };

  /* ---------------------------------------------------------------- week 6 */
  W.keyspace = box => {
    let len = 8, set_ = 0; const sets = [["lower-case letters", 26], ["+ capitals", 52], ["+ numbers", 62], ["+ symbols", 95]], a = el("b"), b = el("b"), s = say(), bar = el("i");
    const t = sec => sec < 1 ? "less than a second" : sec < 60 ? `${Math.round(sec)} seconds` : sec < 3600 ? `${Math.round(sec / 60)} minutes` : sec < 86400 ? `${Math.round(sec / 3600)} hours` : sec < 31557600 ? `${Math.round(sec / 86400)} days` : sec < 31557600e3 ? `${Math.round(sec / 31557600).toLocaleString("en")} years` : sec < 31557600e6 ? `${Math.round(sec / 31557600e3).toLocaleString("en")} thousand years` : sec < 31557600e9 ? `${Math.round(sec / 31557600e6).toLocaleString("en")} million years` : "longer than the age of the earth";
    const show = () => { const n = sets[set_][1] ** len, sec = n / 1e11; a.textContent = `${len} characters`; b.textContent = sets[set_][0]; bar.style.width = Math.min(100, Math.log10(n) / 40 * 100) + "%"; bar.className = sec < 86400 * 365 ? "r" : ""; set(s, `<span class="dim">Trying every combination of a stolen, fast hash takes up to</span><br><span class="big">${t(sec)}</span>`); };
    box.append(q("How long does it take to try everything?"), el("div", { class: "cols" }, el("label", {}, "Length: ", a, range(4, 20, 8, v => { len = v; show(); }, "Length")), el("label", {}, "Characters: ", b, range(0, 3, 0, v => { set_ = v; show(); }, "Kinds of characters"))), el("div", { class: "meter" }, bar), s,
      el("p", { class: "dim" }, "Assumes 100 billion attempts per second and a random password. \"Password123!\" is on every word list and falls at once, whatever its length."));
    show();
  };

  W.hash = box => {
    const users = ["Rina", "Dimas"], words = ["melati-hujan-7", "kopi-pagi-22", "sepeda-biru-9"], pw = [0, 0]; let salted = false; const out = el("div", { class: "tw" }), s = say(), salts = ["f3a9", "71c0"];
    const h = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, "0")).join("");
    const show = async () => {
      const r = await Promise.all(users.map((u, i) => h((salted ? salts[i] : "") + words[pw[i]])));
      set(out, `<table><thead><tr><th>User</th>${salted ? "<th>Salt</th>" : ""}<th>What the system stores (SHA-256)</th></tr></thead><tbody>${users.map((u, i) => `<tr><td>${u}</td>${salted ? `<td><code>${salts[i]}</code></td>` : ""}<td><code>${r[i].slice(0, 32)}…</code></td></tr>`).join("")}</tbody></table>`);
      set(s, r[0] === r[1] ? "<b>Same fingerprint.</b> Whoever steals this table sees that both use the same password. Crack one, open two." : pw[0] === pw[1] ? "<b>Same password, different fingerprint.</b> The salt did that. Each one must be attacked separately." : "<b>Different passwords, completely different fingerprints.</b> Even one changed letter changes everything.");
    };
    const row = i => { const c = words.map((w, j) => btn(w, () => { pw[i] = j; c.forEach((b, k) => b.classList.toggle("go", k === j)); show(); })); c[0].classList.add("go"); return el("div", { class: "item" }, el("span", {}, `${users[i]} chooses`), el("div", { class: "bar" }, c)); };
    const sb = btn("Add a salt for each user", () => { salted = !salted; sb.classList.toggle("on", salted); sb.setAttribute("aria-pressed", salted); show(); });
    box.append(q("Two invented employees, one password table"), row(0), row(1), el("div", { class: "bar" }, sb), out, s);
    show();
  };

  /* ---------------------------------------------------------------- week 9 */
  W.wire = box => {
    const out = el("div", { class: "cols" }), s = say(); let enc = false;
    const b1 = btn("HTTP", () => { enc = false; show(); }), b2 = btn("HTTPS", () => { enc = true; show(); });
    const show = () => {
      b1.classList.toggle("go", !enc); b2.classList.toggle("go", enc);
      set(out, `<div><b>The cashier types</b><table><tbody><tr><td>Address</td><td>${enc ? "https" : "http"}://pos.example/login</td></tr><tr><td>User</td><td>kasir1</td></tr><tr><td>Password</td><td>melati-hujan-7</td></tr></tbody></table></div><div><b>The sniffer sees</b><table><tbody><tr><td>From, to</td><td>192.168.1.20 → 203.0.113.50</td></tr><tr><td>Name</td><td>pos.example</td></tr><tr><td>Content</td><td><code>${enc ? "17 03 03 00 5c 8e 41 f0 b7 2a 9d c3 66 1e…" : "user=kasir1&amp;pass=melati-hujan-7"}</code></td></tr></tbody></table></div>`);
      set(s, enc ? "<b>The content is hidden.</b> Still visible: who talks to whom, when and how much." : "<b>Everything is readable.</b> Nothing was broken. It simply passed by.");
    };
    box.append(q("One login, seen from two sides"), el("div", { class: "bar" }, b1, b2), out, s); show();
  };

  W.arp = box => {
    let spoof = false, fix = false; const out = el("div"), s = say();
    const A = btn("A stranger answers \"I am the router\"", () => { spoof = !spoof; A.classList.toggle("bad", spoof); A.setAttribute("aria-pressed", spoof); show(); }), B = btn("Fixed entry for the router", () => { fix = !fix; B.classList.toggle("on", fix); B.setAttribute("aria-pressed", fix); show(); });
    const show = () => {
      const bad = spoof && !fix, mac = bad ? "ee:66" : "aa:01";
      set(out, `<div class="cols"><div><b>ARP table of the cashier's computer</b><table><thead><tr><th>IP address</th><th>Hardware address</th></tr></thead><tbody><tr><td>192.168.1.1 (router)</td><td><b>${mac}</b></td></tr><tr><td>192.168.1.66</td><td>ee:66</td></tr></tbody></table></div><div><b>Path of the traffic</b><p class="tiles"><span class="tile">Cashier</span> → ${bad ? '<span class="tile red">Stranger ee:66</span> → ' : ""}<span class="tile">Router aa:01</span> → <span class="tile">Internet</span></p></div></div>`);
      set(s, bad ? "<b>The internet still works, so nobody complains.</b> The sign: two IP addresses share one hardware address, ee:66." : spoof ? "<b>The lie is ignored.</b> The computer does not accept a new address for the router." : "<b>Normal.</b> The router's address belongs to the router.");
    };
    box.append(q("Whose address is this?"), el("div", { class: "bar" }, A, B), out, s); show();
  };

  W.syn = box => {
    let slots = [], cookies = false; const g = el("div", { class: "slots", "aria-hidden": "true" }), s = say(), N = 20;
    const draw = () => { g.replaceChildren(...[...Array(N).keys()].map(i => el("i", { class: slots[i] || "" }))); };
    const c = btn("SYN cookies", () => { cookies = !cookies; c.classList.toggle("on", cookies); c.setAttribute("aria-pressed", cookies); slots = []; draw(); set(s, cookies ? "The server now keeps no place free until the visitor answers." : "The server reserves a place for every greeting."); });
    box.append(q("The server has 20 waiting places"), g, el("div", { class: "bar" },
      btn("A customer connects", () => { if (slots.length >= N) return set(s, "<b>Refused.</b> All places wait for visitors who never answer."); slots.push("g"); draw(); set(s, "<b>Served.</b> SYN, SYN-ACK, ACK: greeting, answer, confirmation."); setTimeout(() => { const i = slots.indexOf("g"); if (i >= 0) slots.splice(i, 1); draw(); }, 1300); }, "go"),
      btn("8 false greetings", () => { if (cookies) return set(s, "<b>No effect.</b> No place is taken before the third step arrives."); for (let i = 0; i < 8 && slots.length < N; i++) slots.push("r"); draw(); set(s, `${slots.filter(x => x === "r").length} places wait for an answer that never comes.`); }), c, btn("Start again", () => { slots = []; draw(); set(s, ""); })), s);
    draw();
  };

  /* ---------------------------------------------------------------- week 10 */
  W.query = box => {
    const names = ["Dewi", "Jum'at", "O'Brien"]; let n = 0, safe = false; const out = el("div"), s = say(), nb = names.map((x, i) => btn(x, () => { n = i; show(); }));
    const m1 = btn("Glue the text into the sentence", () => { safe = false; show(); }), m2 = btn("Parameterized query", () => { safe = true; show(); });
    const show = () => {
      nb.forEach((b, i) => b.classList.toggle("go", i === n)); m1.classList.toggle("go", !safe); m2.classList.toggle("go", safe);
      const v = names[n], k = v.indexOf("'");
      const y = t => `<span class="tile yel">${t}</span>`, r = t => `<span class="tile red">${t}</span>`;
      set(out, safe ? `<p><b>Sentence:</b> <code>SELECT * FROM customers WHERE name = ?</code></p><p><b>Value, sent separately:</b> ${y(v)}</p>` : `<p><b>Sentence:</b> <code>SELECT * FROM customers WHERE name = '</code>${k < 0 ? y(v) : y(v.slice(0, k))}<code>'</code>${k < 0 ? "" : ` ${r(v.slice(k + 1) + "'")}`}</p>`);
      set(s, safe ? "<b>Works for every name.</b> The database knows: this is a value, never a command." : k < 0 ? "<b>Works.</b> The programmer tested with this name and was satisfied." : `<b>Error.</b> The quote mark in ${v} ends the text too early. The red part is now read as a command. An honest customer finds the bug, an attacker uses it.`);
    };
    box.append(q("A customer searches for their name"), el("div", { class: "bar" }, nb), el("div", { class: "bar" }, m1, m2), out, s); show();
  };

  /* ---------------------------------------------------------------- week 13 */
  W.share = box => {
    const rows = ["Data, accounts and sharing settings", "Application", "Platform and database", "Operating system", "Network and storage", "Building and machines"], mine = { "Own server": 6, IaaS: 4, PaaS: 2, SaaS: 1 }, out = el("div"), s = say();
    const ex = { "Own server": "Everything is your work, also the air conditioning.", IaaS: "Example: a rented virtual machine. Updating it is your job.", PaaS: "Example: a hosted database or web platform.", SaaS: "Example: an online video class or shared documents." };
    const bs = Object.keys(mine).map(k => btn(k, () => show(k)));
    const show = k => { bs.forEach(b => b.classList.toggle("go", b.textContent === k)); set(out, `<table><tbody>${rows.map((r, i) => `<tr><td>${r}</td><td style="width:8rem"><span class="tile ${i < mine[k] ? "yel" : "green"}">${i < mine[k] ? "You" : "Provider"}</span></td></tr>`).join("")}</tbody></table>`); set(s, ex[k]); };
    box.append(q("Who takes care of what?"), el("div", { class: "bar" }, bs), out, s); show("SaaS");
  };

  W.access = box => {
    const roles = ["Teacher", "Administration", "Student"], res = ["Own class grades", "All grades", "Payments", "Lesson videos"], want = [[1, 0, 0, 1], [0, 1, 1, 0], [0, 0, 0, 1]], v = roles.map(() => [0, 0, 0, 0]), s = say();
    const tb = el("tbody", {}, roles.map((r, i) => el("tr", {}, el("td", {}, r), res.map((x, j) => el("td", {}, el("input", { type: "checkbox", "aria-label": `${r}: ${x}`, on: { change: e => { v[i][j] = +e.target.checked; } } }))))));
    box.append(q("Teachers teach and grade their own classes. Administration handles payments and prints all reports. Students watch videos."), el("table", {}, el("thead", {}, el("tr", {}, el("th", {}, "Role"), res.map(x => el("th", {}, x)))), tb), el("div", { class: "bar" }, btn("Check", () => {
      const much = [], less = []; v.forEach((r, i) => r.forEach((x, j) => { if (x > want[i][j]) much.push(`${roles[i]}: ${res[j].toLowerCase()}`); if (x < want[i][j]) less.push(`${roles[i]}: ${res[j].toLowerCase()}`); }));
      set(s, !much.length && !less.length ? "<b>Exactly enough.</b> Everyone can work, and nobody can do more than the job needs." : `${much.length ? `<b>Too much:</b> ${much.join("; ")}. ` : ""}${less.length ? `<b>Cannot work without:</b> ${less.join("; ")}.` : ""}`);
    }, "go")), s);
  };

  W.segment = box => {
    const zones = ["Staff", "Servers", "Guests and devices"], dev = [["Teacher laptop", 0], ["Administration PC", 0], ["Grades server", 1], ["Student phone", 2], ["IP camera", 2]], at = [0, 0, 0, 0, 0], s = say(), z = el("div", { class: "zones" });
    let sick = null;
    const reach = i => dev.map((_, j) => j).filter(j => j !== i && at[j] === at[i]);
    const draw = () => z.replaceChildren(...zones.map((n, k) => el("div", { class: "zone" }, el("h5", {}, n), dev.map((d, i) => at[i] === k ? btn(d[0], () => { at[i] = (at[i] + 1) % 3; sick = null; draw(); set(s, "Press a device to move it to the next zone."); }, sick === i ? "bad" : sick !== null && reach(sick).includes(i) ? "bad" : "") : null))));
    const hit = i => { sick = i; draw(); const r = reach(i).map(j => dev[j][0]); const srv = at[2] === at[i]; set(s, `<b>${dev[i][0]} is infected.</b> It can reach directly: ${r.length ? r.join(", ") : "nothing else"}. ${srv ? "The grades are in danger." : dev.every((d, j) => at[j] === d[1]) ? "The grades are safe. The router still lets staff use the server, by rule." : "The grades server is in another zone. Now check whether staff and guests are apart too."}`); };
    box.append(q("Everything is in one zone. Move the devices, then infect one."), z, el("div", { class: "bar" }, btn("Infect the student phone", () => hit(3), "go"), btn("Infect the camera", () => hit(4), "go")), s);
    draw(); set(s, "Press a device to move it to the next zone.");
  };

  /* ---------------------------------------------------------------- week 14 */
  W.firewall = box => {
    let R = [["Allow", "everything", "from the depot office", (a, b) => a === "office"], ["Block", "everything", "from anyone", () => true], ["Allow", "VPN", "from the internet", (a, b) => a === "net" && b === "vpn"], ["Block", "the parcel server", "for guest Wi-Fi", (a, b) => a === "guest" && b === "server"], ["Allow", "internet", "for guest Wi-Fi", (a, b) => a === "guest" && b === "web"]];
    const T = [["Office opens the parcel server", "office", "server", 1], ["Coordinator at home connects by VPN", "net", "vpn", 1], ["Guest opens a website", "guest", "web", 1], ["Guest opens the parcel server", "guest", "server", 0], ["Stranger on the internet opens the parcel server", "net", "server", 0]];
    const list = el("div"), res = el("div"), s = say();
    const move = (i, d) => { const j = i + d; if (j < 0 || j >= R.length) return; [R[i], R[j]] = [R[j], R[i]]; draw(); };
    const draw = () => { list.replaceChildren(...R.map((r, i) => el("div", { class: "rule" }, el("b", {}, i + 1), el("span", {}, el("span", { class: "tile " + (r[0] === "Allow" ? "green" : "red") }, r[0]), ` ${r[1]} ${r[2]}`), el("div", { class: "bar", style: "margin:0" }, el("button", { type: "button", "aria-label": `Move rule ${i + 1} up`, on: { click: () => move(i, -1) } }, "Up"), el("button", { type: "button", "aria-label": `Move rule ${i + 1} down`, on: { click: () => move(i, 1) } }, "Down"))))); res.replaceChildren(); set(s, ""); };
    const run = () => {
      let ok = 0;
      set(res, `<table><thead><tr><th>Test</th><th>Should</th><th>Result</th><th>Rule</th></tr></thead><tbody>${T.map(([t, a, b, w]) => { const i = R.findIndex(r => r[3](a, b)), got = R[i][0] === "Allow" ? 1 : 0; if (got === w) ok++; return `<tr><td>${t}</td><td>${w ? "work" : "fail"}</td><td><span class="tile ${got === w ? "green" : "red"}">${got ? "works" : "fails"}</span></td><td>${i + 1}</td></tr>`; }).join("")}</tbody></table>`);
      set(s, ok === T.length ? "<b>All five tests are right.</b> The general block stands at the end, after every exception." : `<b>${ok} of 5 tests are right.</b> Look at the rule that stopped the wrong ones. Rules below a general rule are never reached.`);
    };
    box.append(q("Two things that should work do not. Repair the order."), list, el("div", { class: "bar" }, btn("Run the tests", run, "go")), res, s); draw();
  };

  /* ---------------------------------------------------------------- week 15 */
  W.tune = box => {
    const normal = [0, 1, 0, 2, 1, 0, 3, 1, 0, 1, 2, 0, 4, 1, 0, 6, 1, 0, 2, 1], bad = [5, 9, 14, 32]; let lim = 3; const a = el("b"), s = say(), out = el("div", { class: "cols" });
    const show = () => { const fp = normal.filter(x => x >= lim).length, tp = bad.filter(x => x >= lim).length; a.textContent = `${lim} failed logins`; set(out, `<div><b>20 normal users</b><p class="tiles">${normal.map(x => `<span class="tile ${x >= lim ? "yel" : ""}">${x}</span>`).join("")}</p>${fp} false warnings</div><div><b>4 attacks</b><p class="tiles">${bad.map(x => `<span class="tile ${x >= lim ? "green" : "red"}">${x}</span>`).join("")}</p>${tp} found, ${4 - tp} missed</div>`); set(s, lim <= 2 ? "Many warnings. After a week nobody reads them." : tp === 4 && fp <= 1 ? "<b>A good place.</b> All attacks found, and hardly any noise. The user with 6 attempts forgot a password." : tp === 4 ? "All attacks found, with some noise." : `<b>Quiet, but ${4 - tp} missed.</b> Slow attackers stay just below the limit.`); };
    box.append(q("Number of failed logins in ten minutes"), el("label", {}, "Warn from ", a, range(1, 20, 3, v => { lim = v; show(); }, "Limit")), out, s); show();
  };

  W.order = (box, d) => {
    let o = shuffle(d.items).map(x => x[1]); const list = el("div"), s = say(), notes = el("div", { class: "notes" });
    const move = (i, k) => { const j = i + k; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; draw(); };
    const draw = ok => list.replaceChildren(...o.map((x, i) => el("div", { class: "rule" }, el("b", {}, i + 1), el("span", { class: ok ? (Math.abs(x - i) === 0 ? "good" : "") : "" }, d.items[x][0]), el("div", { class: "bar", style: "margin:0" }, el("button", { type: "button", "aria-label": `Move step ${i + 1} up`, on: { click: () => move(i, -1) } }, "Up"), el("button", { type: "button", "aria-label": `Move step ${i + 1} down`, on: { click: () => move(i, 1) } }, "Down")))));
    box.append(q("What first?"), list, el("div", { class: "bar" }, btn("Compare", () => { const n = o.filter((x, i) => x === i).length; set(s, n === o.length ? "<b>Same order as the example.</b>" : `<b>${n} of ${o.length} in the same place as the example.</b> The example order, with reasons:`); notes.replaceChildren(...d.items.map(([t, w], i) => el("div", {}, el("span", { class: "m" }, `${i + 1}. ${t}. `), el("span", { class: "dim" }, w)))); }, "go")), s, notes);
    draw();
  };

  /* ---------------------------------------------------------------- practice sets and mock exam */
  const deck = b => shuffle(b).map(([x, i]) => ({ id: i, q: x[0], why: x[2], p: x[3], m: x[4], o: shuffle(x[1]).map(([t, j]) => [t, j === 0]) }));
  const page = (d, x) => x.p ? el("a", { href: `${d.base}#p=${x.p}`, target: "ehe-book" }, `p. ${x.p}`) : null;
  const pct = (a, b) => Math.round(a / b * 100);

  W.practice = (box, d) => {
    let rest = deck(d.bank), no = 0; const all = rest.length, sets = Math.ceil(all / d.n);
    const run = (list, title) => {
      let done = 0, ok = 0; const wrong = [], end = say();
      box.replaceChildren(el("div", { class: "dim" }, title), ...list.map((x, n) => {
        const note = el("div", { class: "why", "aria-live": "polite" });
        const bs = x.o.map(([t, right]) => btn(t, e => {
          bs.forEach((b, k) => { b.disabled = true; if (x.o[k][1]) b.classList.add("good"); });
          if (right) ok++; else { e.currentTarget.classList.add("bad"); wrong.push(x); }
          note.append(el("b", {}, right ? "Right. " : "Not right. "), x.why + " ", page(d, x) || "");
          if (++done === list.length) finish();
        }));
        return el("div", { class: "qq" }, el("p", { class: "q" }, `${n + 1}. ${x.q}`), el("div", { class: "opts" }, bs), note);
      }), end);
      const finish = () => {
        end.append(el("p", {}, el("span", { class: "big" }, `${ok} of ${list.length}`), el("span", { class: "dim" }, `  ${pct(ok, list.length)}%. The EHE exam asks for 70%.`)));
        const go = (l, t) => { run(l, t); box.scrollIntoView({ block: "start" }); };
        end.append(el("div", { class: "bar" },
          wrong.length ? btn(wrong.length === 1 ? "Repeat the wrong one" : `Repeat the ${wrong.length} wrong ones`, () => go(wrong.map(x => ({ ...x, o: shuffle(x.o).map(y => y[0]) })), "Once more"), "go") : null,
          btn(rest.length ? "Next set" : "Start again", next)));
      };
    };
    const next = () => { const first = no === 0; if (!rest.length) { rest = deck(d.bank); no = 0; } const l = rest.splice(0, d.n); no++; run(l, sets > 1 ? `Set ${no} of ${sets}. ${all} questions in total.` : `${all} questions.`); if (!first) box.scrollIntoView({ block: "start" }); };
    next();
  };

  W.mock = (box, d) => {
    let list, pos, ans, mark, end, tick;
    const total = Object.values(d.plan).reduce((a, b) => a + b, 0), clock = el("b", { class: "clock" });
    const intro = () => { clearInterval(tick); box.replaceChildren(el("p", { class: "q" }, `${total} questions, ${d.min} minutes, ${d.pass_}% to pass`), el("p", {}, "Every attempt draws a new selection, with as many questions per module as the real exam. You see the answers at the end. If you close or reload the page, the attempt is gone."), el("div", { class: "bar" }, btn("Start the mock exam", start, "go"))); };
    const start = () => {
      const by = {}; deck(d.bank).forEach(x => (by[x.m] = by[x.m] || []).push(x));
      list = shuffle(Object.entries(d.plan).flatMap(([m, n]) => by[m].slice(0, n))).map(x => x[0]);
      ans = list.map(() => null); mark = new Set(); pos = 0; end = Date.now() + d.min * 6e4;
      const time = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (!s) result(); };
      clearInterval(tick); tick = setInterval(time, 1000); time(); show();
    };
    const show = ask => {
      const x = list[pos], left = ans.filter(a => a === null).length;
      box.replaceChildren(
        el("div", { class: "bar top" }, el("span", {}, `Question ${pos + 1} of ${total}`), el("span", {}, "Time left ", clock)),
        el("p", { class: "q" }, x.q),
        el("div", { class: "opts" }, x.o.map(([t], k) => { const b = btn(t, () => { ans[pos] = k; show(); }, ans[pos] === k ? "go" : ""); b.setAttribute("aria-pressed", ans[pos] === k); return b; })),
        el("div", { class: "bar" }, btn("Previous", () => { pos = (pos + total - 1) % total; show(); }), btn("Next", () => { pos = (pos + 1) % total; show(); }, "go"), btn(mark.has(pos) ? "Marked for later" : "Mark for later", () => { mark.has(pos) ? mark.delete(pos) : mark.add(pos); show(); }, mark.has(pos) ? "yl" : "")),
        el("div", { class: "nums" }, list.map((_, i) => { const b = btn(i + 1, () => { pos = i; show(); }, (i === pos ? "now " : "") + (mark.has(i) ? "yl" : ans[i] !== null ? "done" : "")); b.setAttribute("aria-label", `Question ${i + 1}${ans[i] === null ? ", open" : ", answered"}${mark.has(i) ? ", marked" : ""}`); return b; })),
        ask ? el("div", { class: "say" }, el("b", {}, left ? `${left} still open. ` : ""), "Hand in now? ", el("span", { class: "bar" }, btn("Hand in", result, "go"), btn("Keep working", () => show()))) : el("div", { class: "bar" }, btn("Hand in", () => show(true))));
    };
    const result = () => {
      clearInterval(tick);
      const hit = list.map((x, i) => ans[i] !== null && x.o[ans[i]][1]), ok = hit.filter(Boolean).length, p = pct(ok, total);
      const rows = Object.keys(d.plan).map(Number).map(m => { const ix = list.map((x, i) => i).filter(i => list[i].m === m), r = ix.filter(i => hit[i]).length; return [m, r, ix.length]; }).sort((a, b) => a[1] / a[2] - b[1] / b[2]);
      const bad = list.map((x, i) => i).filter(i => !hit[i]);
      box.replaceChildren(...[el("p", {}, el("span", { class: "big" }, `${p}%`), ` ${ok} of ${total}. `, el("b", {}, ok / total * 100 >= d.pass_ ? "Above the pass mark." : `Below the pass mark of ${d.pass_}%.`)),
        el("p", { class: "dim" }, "Weakest modules first. Read those chapters again before the next attempt."),
        el("div", { class: "res" }, rows.map(([m, r, n]) => el("div", {}, el("a", { href: d.chap[m] }, `EHE ${m} ${d.names[m]}`), el("div", { class: "meter" }, el("i", { class: r / n * 100 < d.pass_ ? "r" : "", style: `width:${pct(r, n)}%` })), el("span", {}, `${r} of ${n}`)))),
        bad.length ? el("p", { class: "q", style: "margin-top:1.2rem" }, bad.length === 1 ? "One question to look at again" : `${bad.length} questions to look at again`) : null,
        ...bad.map(i => { const x = list[i]; return el("div", { class: "qq" }, el("p", {}, el("b", {}, x.q)), el("p", {}, `Your answer: ${ans[i] === null ? "none" : x.o[ans[i]][0]}`), el("p", {}, "Right answer: ", el("b", {}, x.o.find(o => o[1])[0])), el("p", { class: "why" }, x.why + " ", page(d, x) || "")); }),
        el("div", { class: "bar" }, btn("New mock exam", () => { intro(); box.scrollIntoView({ block: "start" }); }, "go"))].filter(Boolean));
      box.scrollIntoView({ block: "start" });
    };
    intro();
  };

  /* list of exam words: hide the meanings to test yourself */
  const words = b => {
    let off = false; const ms = [...b.querySelectorAll(".m")];
    const t = btn("Hide the meanings", () => { off = !off; t.textContent = off ? "Show all" : "Hide the meanings"; ms.forEach(m => m.classList.toggle("hid", off)); });
    ms.forEach(m => m.addEventListener("click", () => m.classList.remove("hid")));
    b.querySelector(".bar").append(t);
  };

  /* ---------------------------------------------------------------- start */
  const start = () => {
    document.querySelectorAll(".words").forEach(words);
    document.querySelectorAll(".w[data-w]").forEach(b => { if (b.dataset.ready) return; b.dataset.ready = 1; const d = JSON.parse(b.dataset.w); W[d.t](b, d); });
    document.querySelectorAll(".scene.side, .scene.wide").forEach(f => {
      const on = n => f.querySelectorAll("[data-n]").forEach(x => x.classList.toggle("on", x.dataset.n === n));
      f.querySelectorAll("[data-n]").forEach(x => ["mouseenter", "click"].forEach(e => x.addEventListener(e, () => on(x.dataset.n))));
      f.addEventListener("mouseleave", () => on(""));
    });
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
