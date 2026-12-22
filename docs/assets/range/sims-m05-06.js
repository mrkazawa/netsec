/* Module 05–06 simulations: password strength lab, hash cracker, phishing inbox */
(function () {
  "use strict";
  const EHE = window.EHE, h = EHE.h;

  const COMMON = "123456 password 123456789 12345678 12345 qwerty 111111 1234567 dragon letmein monkey abc123 iloveyou admin welcome login princess sunshine football master shadow superman baseball trustno1 passw0rd qwerty123 hello freedom whatever starwars ninja azerty jakarta surabaya indonesia bandung kopi garuda sayang rahasia bismillah cinta merdeka password1 qwer0987 1q2w3e4r zaq12wsx asdfgh zxcvbn 000000 654321 666666 121212 7777777 meet123 december system admin123 root toor test guest user changeme secret".split(" ");
  const LEET = { "4": "a", "@": "a", "3": "e", "1": "i", "!": "i", "0": "o", "$": "s", "5": "s", "7": "t" };

  /* ======================= PASSWORD METER ======================= */
  EHE.register("pwmeter", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Password strength lab", "Type a password (it never leaves your browser and is not stored) and see how long each attack type would need.");
    const obj = EHE.objectives(el, [
      { id: "book", t: "Test three of the book's example passwords (buttons below)" },
      { id: "dict", t: "Discover that a 'complex-looking' password can still fall to a dictionary/hybrid attack" },
      { id: "strong", t: "Create a password that survives an offline GPU attack for 1,000+ years and has no dictionary pattern" },
    ], () => EHE.complete(id, 80, "Password strength lab"));
    const inp = h("input", { class: "rg-input", type: "text", placeholder: "type a password…", autocomplete: "off", spellcheck: "false", style: { width: "100%", fontSize: ".95rem", fontFamily: "var(--rg-mono)" } });
    const facts = h("div", { class: "rg-stat" });
    const bars = h("div");
    const notes = h("div", { class: "rg-panel", style: { marginTop: ".6rem" } });
    const tested = new Set();
    const examples = ["meet123", "POTHMYDE", "ap1@52", "bob@&ba", "3December!962", "qwer0987", "Hardtocrackveryeasily", "L8r_L8rNot2day", "TffcievwMi16wiwdm5g"];
    const RATES = [
      ["Online, with lockout (≈10 guesses/s)", 10],
      ["Online, no rate limit (≈1,000/s)", 1e3],
      ["Offline, slow hash e.g. bcrypt (≈10,000/s)", 1e4],
      ["Offline, fast hash on GPU, e.g. HashCat + MD5/NTLM (≈10 billion/s)", 1e10],
    ];
    function human(sec) {
      if (sec < 1) return "instantly";
      const u = [["years", 31557600], ["days", 86400], ["hours", 3600], ["minutes", 60], ["seconds", 1]];
      if (sec > 31557600 * 1e9) return "longer than the universe has existed ";
      for (const [n, v] of u) if (sec >= v) { const x = sec / v; return (x >= 1e6 ? x.toExponential(1) : Math.round(x).toLocaleString()) + " " + n; }
    }
    function analyse(pw) {
      let pool = 0;
      const cls = [];
      if (/[a-z]/.test(pw)) { pool += 26; cls.push("lowercase"); }
      if (/[A-Z]/.test(pw)) { pool += 26; cls.push("UPPERCASE"); }
      if (/[0-9]/.test(pw)) { pool += 10; cls.push("digits"); }
      if (/[^a-zA-Z0-9]/.test(pw)) { pool += 33; cls.push("symbols"); }
      const bits = pw.length * Math.log2(pool || 1);
      const low = pw.toLowerCase();
      const unleet = low.replace(/[4@31!05$7]/g, (c) => LEET[c]);
      const base = unleet.replace(/[^a-z]+$/, "").replace(/^[^a-z]+/, "");
      const warn = [];
      let guesses = Math.pow(2, bits);
      const word = COMMON.find((w) => w.length >= 4 && (low === w || unleet === w || base === w || (w.length >= 5 && unleet.includes(w))));
      if (COMMON.includes(low)) { warn.push("It is in every leaked-password dictionary (e.g. rockyou.txt) → a <b>dictionary attack</b> finds it in the first second."); guesses = COMMON.indexOf(low) + 1; }
      else if (word) { warn.push("Built from the dictionary word <b>" + word + "</b> with predictable changes (capitals, l33t, numbers/symbols added) → a <b>hybrid / rule-based attack</b> tries exactly these variations."); guesses = Math.min(guesses, 5e7); }
      if (/(qwer|asdf|zxcv|1234|2345|abcd|0987|9876)/.test(low)) { warn.push("Contains a keyboard walk / sequence (" + low.match(/(qwer|asdf|zxcv|1234|2345|abcd|0987|9876)/)[1] + "), attackers' dictionaries include these."); guesses = Math.min(guesses, 1e8); }
      if (/(19|20)\d\d/.test(pw)) warn.push("Contains a year, a classic hybrid-attack suffix.");
      if (/^(.)\1+$/.test(pw)) { warn.push("One repeated character."); guesses = Math.min(guesses, 1000); }
      if (pw.length < 8) warn.push("Shorter than 8 characters, brute force territory.");
      if (pw.length >= 16 && !word) warn.push("✓ Long! Length grows the keyspace exponentially, that's why passphrases work.");
      return { pool, cls, bits, guesses, warn, dictionary: !!word || COMMON.includes(low) };
    }
    function upd() {
      const pw = inp.value;
      facts.innerHTML = ""; bars.innerHTML = ""; notes.innerHTML = "";
      if (!pw) { notes.textContent = "Waiting for input…"; return; }
      const a = analyse(pw);
      facts.append(h("div", null, h("b", { text: pw.length }), h("small", { text: "characters" })),
        h("div", null, h("b", { text: a.pool }), h("small", { text: "character pool (" + a.cls.join(", ") + ")" })),
        h("div", null, h("b", { text: Math.round(a.bits) + " bits" }), h("small", { text: "brute-force entropy = length × log₂(pool)" })));
      RATES.forEach(([n, r]) => {
        const sec = a.guesses / 2 / r;
        const w = Math.max(2, Math.min(100, (Math.log10(sec + 1) / 17) * 100));
        const col = sec < 86400 ? "#d64f38" : sec < 31557600 * 100 ? "#c2921d" : "#4a9973";
        bars.append(h("div", { style: { margin: ".35rem 0" } }, h("div", { style: { fontSize: ".7rem", display: "flex", justifyContent: "space-between" } }, h("span", { text: n }), h("b", { text: human(sec) })),
          h("div", { class: "rg-gauge" }, h("span", { style: { width: w + "%", background: col } }))));
      });
      a.warn.forEach((x) => notes.appendChild(h("div", { html: "• " + x })));
      if (!a.warn.length) notes.textContent = "No obvious pattern detected.";
      if (examples.includes(pw)) { tested.add(pw); if (tested.size >= 3) obj.hit("book"); }
      if (a.dictionary && /[^a-z]/.test(pw) && pw.length >= 8) obj.hit("dict");
      const offline = a.guesses / 2 / 1e10;
      if (!a.dictionary && offline > 31557600 * 1000 && !obj.has("strong")) { obj.hit("strong"); EHE.flagReveal(el, "secret-length-beats-complexity"); }
    }
    inp.oninput = upd;
    el.append(inp, h("div", { class: "rg-hints" }, h("small", { text: "Book examples: " }), examples.map((x) => h("button", { text: x, onclick: () => { inp.value = x; upd(); } }))),
      h("div", { style: { marginTop: ".6rem" } }, facts), bars, notes, obj.el);
    upd();
  });

  /* ======================= CRACKER ======================= */
  const USERS = [["andi", "123456"], ["dewi", "password"], ["rudi", "kopi2024"], ["admin", "Surabaya1"], ["lina", "qwerty"], ["tono", "zx9q"], ["maya", "sunshine!"], ["sari", "Tq#8vR!m2pLz"]];
  const RAINBOW = ["123456", "password", "qwerty", "sunshine!", "letmein", "iloveyou", "abc123", "monkey", "dragon", "P@ssw0rd", "welcome1"];
  EHE.register("cracker", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Crack the leaked hash dump", "A (fictional) loyalty app leaked its user table with <b>unsalted MD5</b> hashes. In this offline attack, no login page slows you down. Choose a method.");
    const obj = EHE.objectives(el, [
      { id: "dict", t: "Run a dictionary attack" },
      { id: "hyb", t: "Crack the admin with a hybrid attack (word + capital + digits)" },
      { id: "bf", t: "Brute-force the short password" },
      { id: "rain", t: "Use a rainbow table (pre-computed hashes)" },
      { id: "salt", t: "Switch to the salted dump and see which attacks still work" },
    ], () => EHE.complete(id, 110, "Hash cracking lab"));
    let salted = false;
    const cracked = {};
    const rowsBox = h("div", { class: "rg-pkts", style: { maxHeight: "none" } });
    const status = h("div", { class: "rg-flow__cap", html: "Choose an attack." });
    const gauge = h("div", { class: "rg-gauge" }, h("span", { style: { width: "0%", background: "#967087" } }));
    const saltT = h("label", { class: "rg-toggle" }, h("input", { type: "checkbox", onchange: (e) => { salted = e.target.checked; for (const k in cracked) delete cracked[k]; draw(); if (salted) obj.hit("salt"); } }), "Salted dump (SHA-256 with a random salt per user)");
    const salts = {};
    USERS.forEach(([u]) => (salts[u] = Math.random().toString(16).slice(2, 10)));
    const hashOf = (u, p) => (salted ? EHE.hash.sha256(salts[u] + p) : EHE.hash.md5(p));
    function draw() {
      const t = h("table", { class: "rg-table" }, h("tr", null, h("th", { text: "user" }), salted ? h("th", { text: "salt" }) : null, h("th", { text: salted ? "sha256(salt+password)" : "md5(password)" }), h("th", { text: "cracked" })));
      USERS.forEach(([u, p]) => {
        const hh = hashOf(u, p);
        t.appendChild(h("tr", { class: cracked[u] ? "sel" : "" }, h("td", { text: u }), salted ? h("td", { class: "rg-mono", text: salts[u] }) : null, h("td", { class: "rg-mono", text: hh.slice(0, 24) + "…" }), h("td", { html: cracked[u] ? "<b>" + EHE.esc(cracked[u].p) + "</b> <span class='rg-pill'>" + cracked[u].how + "</span>" : "–" })));
      });
      rowsBox.innerHTML = ""; rowsBox.appendChild(t);
    }
    let busy = false;
    const lock = (on) => { busy = on; el.querySelectorAll(".rg-controls button, .rg-controls input").forEach((b) => (b.disabled = on)); };
    async function attack(name, candidates, label) {
      if (busy) return; lock(true);
      const targets = USERS.filter(([u]) => !cracked[u]).map(([u, p]) => ({ u, hh: hashOf(u, p) }));
      const t0 = performance.now(); let n = 0, found = 0;
      const total = candidates.length;
      status.innerHTML = "" + label + "…";
      for (let i = 0; i < total; i++) {
        const c = candidates[i];
        if (salted) { for (const tg of targets) { n++; if (!cracked[tg.u] && EHE.hash.sha256(salts[tg.u] + c) === tg.hh) { cracked[tg.u] = { p: c, how: name }; found++; } } }
        else { n++; const hh = EHE.hash.md5(c); for (const tg of targets) if (!cracked[tg.u] && tg.hh === hh) { cracked[tg.u] = { p: c, how: name }; found++; } }
        if (i % 4000 === 0) { gauge.firstChild.style.width = (i / total) * 100 + "%"; draw(); await EHE.sleep(0); }
      }
      const sec = (performance.now() - t0) / 1000;
      gauge.firstChild.style.width = "100%"; draw();
      status.innerHTML = "<b>" + label + "</b>: " + n.toLocaleString() + " hashes computed in " + sec.toFixed(2) + " s (" + Math.round(n / Math.max(sec, 0.001)).toLocaleString() + " H/s in your browser; a GPU running HashCat does ~10,000,000,000 H/s). " + (found ? "<b>" + found + " new password(s) cracked!</b>" : "Nothing new cracked.") + (salted && name !== "rainbow" ? " Note: with salts every guess must be hashed <i>once per user</i>, so the work multiplies." : "");
      lock(false);
      return found;
    }
    async function dict() { await attack("dictionary", COMMON, "Dictionary attack (" + COMMON.length + " words)"); obj.hit("dict"); }
    async function hybrid() {
      const c = [];
      const suf = [""].concat(Array.from({ length: 10 }, (_, i) => "" + i), Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0")), Array.from({ length: 37 }, (_, i) => "" + (1990 + i)), ["123"]);
      COMMON.forEach((w) => [w, w[0].toUpperCase() + w.slice(1)].forEach((b) => suf.forEach((x) => c.push(b + x))));
      await attack("hybrid", c, "Hybrid attack (" + c.length.toLocaleString() + " word+suffix combos)");
      if (cracked.admin) { obj.hit("hyb"); if (!el.querySelector(".rg-flag")) EHE.flagReveal(el.querySelector(".rg-flow__cap").parentNode === el ? status : el, "secret-admin-used-city-plus-digit"); }
    }
    async function brute() {
      const cs = "abcdefghijklmnopqrstuvwxyz0123456789", c = [];
      for (let L = 1; L <= 4; L++) { const idx = new Array(L).fill(0); for (;;) { c.push(idx.map((i) => cs[i]).join("")); let k = L - 1; while (k >= 0 && ++idx[k] === cs.length) { idx[k] = 0; k--; } if (k < 0) break; } }
      if (salted) c.length = 60000; // keep the demo responsive: salting multiplies work per user
      await attack("brute force", c, "Brute force a–z0–9, length 1–4 (" + c.length.toLocaleString() + " candidates" + (salted ? ", truncated, salting multiplies the work" : "") + ")");
      if (cracked.tono) obj.hit("bf");
    }
    async function rainbow() {
      if (busy) return;
      const table = {};
      RAINBOW.forEach((p) => (table[EHE.hash.md5(p)] = p));
      let found = 0;
      USERS.forEach(([u, p]) => { const hh = hashOf(u, p); if (!cracked[u] && table[hh]) { cracked[u] = { p: table[hh], how: "rainbow" }; found++; } });
      draw();
      status.innerHTML = "<b>Rainbow table lookup</b> (pre-computed MD5 → password, " + RAINBOW.length + " entries in this demo; real tables are gigabytes): " + USERS.length + " lookups, ~0 s. " +
        (salted ? "<b>0 hits</b>, the table was computed without these salts, so it is useless. Salting defeats rainbow tables." : found + " new password(s) cracked instantly.");
      obj.hit("rain");
      if (salted && !obj.flagged) { obj.flagged = true; EHE.flagReveal(el, "secret-salt-ruins-rainbows"); }
    }
    el.append(rowsBox, h("div", { class: "rg-controls" },
      h("button", { class: "md-button", text: "Dictionary", onclick: dict }),
      h("button", { class: "md-button", text: "Hybrid", onclick: hybrid }),
      h("button", { class: "md-button", text: "Brute force", onclick: brute }),
      h("button", { class: "md-button", text: "Rainbow table", onclick: rainbow }), saltT),
      gauge, status,
      h("p", { html: "<small>One user (sari) chose a 12-character random password. Watch it survive every attack. Wordlist used here is a tiny sample of what tools like HashCat and John the Ripper load (e.g. rockyou.txt, 14 million entries).</small>" }),
      obj.el);
    draw();
  });

  /* ======================= PHISHING INBOX ======================= */
  const MAILS = [
    { from: "Bank Nusa Security", addr: "security@banknusa-verify.example", subj: "URGENT: account suspended in 24 hours", time: "08:02", phish: true,
      hdr: "Return-Path: <bounce@mailer-x.example>\nSPF: FAIL · DKIM: none",
      body: "<p>Dear customer,</p><p>We detected unusual activity. Your account will be <b>suspended within 24 hours</b> unless you verify your identity.</p><p><a data-href='http://banknusa.example.verify-login.example/secure'>https://banknusa.example/login</a></p><p>Please confirm your card number, PIN and date of birth.</p><p>Bank Nusa</p>",
      ind: ["Bank imitation", "Email ID variation (banknusa-verify ≠ banknusa)", "Generic greeting", "Urgency", "Mismatched link", "Personal info request (PIN!)"] },
    { from: "Kampus IT Helpdesk", addr: "it-helpdesk@kampus.example", subj: "Planned network maintenance Saturday 02:00–04:00", time: "08:15", phish: false,
      hdr: "Return-Path: <it-helpdesk@kampus.example>\nSPF: PASS · DKIM: PASS (kampus.example)",
      body: "<p>Hi all,</p><p>The campus network will be offline on Saturday from 02:00 to 04:00 for switch upgrades. No action is needed from you.</p><p>Status page: <a data-href='https://status.kampus.example'>https://status.kampus.example</a></p><p>Regards,<br>Andreas Kurniawan<br>IT Infrastructure, Building B, ext. 2201</p>",
      ind: ["No requests, matching links, full signature, SPF/DKIM pass"] },
    { from: "Accounts Dept", addr: "accounts@supp1ier-nusa.example", subj: "Overdue invoce – pay today", time: "09:01", phish: true, att: "Invoice_88231.pdf.exe",
      hdr: "Return-Path: <accounts@supp1ier-nusa.example>\nSPF: softfail",
      body: "<p>Hello,</p><p>Your invoce is overdue. Open the attached file and pay today to avoid penalty.</p><p>thanks</p>",
      ind: ["Unexpected attachment", "Unusual format .pdf.exe", "Email ID variation (supp1ier with digit 1)", "Misspellings", "Urgency", "Incomplete signature"] },
    { from: "Budi Santoso", addr: "budi.santoso@kopinusa.example", subj: "Notes from Tuesday's sprint review", time: "09:40", phish: false,
      hdr: "Return-Path: <budi.santoso@kopinusa.example>\nSPF: PASS · DKIM: PASS",
      body: "<p>Hi team,</p><p>As discussed in the meeting, here are the notes: <a data-href='https://drive.kopinusa.example/notes/sprint-42'>drive.kopinusa.example/notes/sprint-42</a></p><p>Cheers,<br>Budi. Network Admin, PT Kopi Nusantara</p>",
      ind: ["Expected (follows a real meeting), internal domain, link matches text"] },
    { from: "Peduli Banjir Demak", addr: "bantuan.banjir2026@freemail.example", subj: "Children are waiting, donate before midnight ", time: "10:12", phish: true,
      hdr: "Return-Path: <bantuan.banjir2026@freemail.example>\nSPF: PASS (freemail.example)",
      body: "<p>Dear friend,</p><p>Thousands lost their homes. Donate <b>before midnight</b> via the link below, every rupiah counts!</p><p><a data-href='http://donasi-cepat.example/pay?id=99'>Donate via official Red Cross page</a></p>",
      ind: ["Charity donation request", "Urgency", "Generic greeting", "Mismatched link (not a Red Cross domain)", "Free-mail sender, no organisation"] },
    { from: "StreamFlix Billing", addr: "billing@streamflix-support.example", subj: "Payment failed, update your card", time: "11:30", phish: true,
      hdr: "Return-Path: <x7@bulk-sender.example>\nSPF: FAIL",
      body: "<p>Dear member,</p><p>We couldn't process you're payment. Update your billing details or your membership will be cancled.</p><p><a data-href='http://streamflix-support.example.account-billing.example/update'>https://www.streamflix.example/account</a></p><p>StreamFlix Team</p>",
      ind: ["Generic greeting", "Misspellings (you're, cancled)", "Mismatched link", "Email ID variation", "Personal/financial info request"] },
    { from: "TokoOnline", addr: "no-reply@tokoonline.example", subj: "Your order #TK-55102 has shipped ", time: "12:05", phish: false,
      hdr: "Return-Path: <no-reply@tokoonline.example>\nSPF: PASS · DKIM: PASS",
      body: "<p>Hi Rina,</p><p>Your order (USB-C hub) is on the way. Track it in your account: <a data-href='https://tokoonline.example/orders/TK-55102'>https://tokoonline.example/orders/TK-55102</a></p><p>We will never ask for your password by e-mail.</p><p>TokoOnline Customer Care · Jl. Raya Darmo 12, Surabaya</p>",
      ind: ["You did place this order; personalised; link matches; no requests"] },
    { from: "Hendra Wijaya (CEO)", addr: "hendra.wijaya.ceo@freemail.example", subj: "Quick favour – confidential", time: "13:47", phish: true,
      hdr: "Return-Path: <hendra.wijaya.ceo@freemail.example>\nSPF: PASS (freemail.example)",
      body: "<p>Are you at your desk? I need you to buy 5 gift cards (Rp 1.000.000 each) for a client right now. Keep this between us, I'm in a meeting. Send me the codes.</p><p>Sent from my iPhone</p>",
      ind: ["Email ID variation (CEO on free-mail)", "Urgency + secrecy", "Unusual financial request", "Incomplete signature"] },
    { from: "Kampus365", addr: "admin@kampus365-security.example", subj: "Your pasword expires today", time: "14:20", phish: true,
      hdr: "Return-Path: <admin@kampus365-security.example>\nSPF: none",
      body: "<p>Dear user,</p><p>Your pasword will expire in 2 hours. Keep your current pasword by logging in below.</p><p><a data-href='http://kampus365.example.login-reset.example/keep'>https://login.kampus.example</a></p>",
      ind: ["Generic greeting", "Misspellings", "Urgency", "Mismatched link", "Email ID variation"] },
    { from: "HR Kopi Nusantara", addr: "hr@kopinusa.example", subj: "Holiday schedule 2027", time: "15:00", phish: false, att: "holiday_schedule_2027.pdf",
      hdr: "Return-Path: <hr@kopinusa.example>\nSPF: PASS · DKIM: PASS",
      body: "<p>Dear colleagues,</p><p>As announced at the town hall, the 2027 holiday schedule is attached. Questions? Ask us at ext. 1100.</p><p>Warm regards,<br>Dewi Lestari<br>HR Manager, PT Kopi Nusantara</p>",
      ind: ["Expected attachment in a normal format (.pdf), announced earlier, full signature"] },
  ];
  EHE.register("phishbox", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Phishing inbox triage", "You are Rina from IT at PT Kopi Nusantara. Open each e-mail, <b>hover the links</b>, check the headers, then Report or mark Safe ✓.");
    const verdict = {};
    const list = h("div", { class: "rg-mail__list" });
    const view = h("div", { class: "rg-mail__view", html: "<p>Select an e-mail.</p>" });
    const score = h("div", { class: "rg-controls" });
    el.append(h("div", { class: "rg-mail" }, list, view), score);
    function drawList(sel) {
      list.innerHTML = "";
      MAILS.forEach((m, i) => {
        const v = verdict[i];
        list.appendChild(h("div", { class: "rg-mail__item" + (i === sel ? " sel" : "") + (v ? "" : " unread"), onclick: () => open(i) },
          h("div", { class: "rg-mail__from" }, h("span", { text: m.from }), h("span", { text: v ? (v.ok ? "✓" : "✗") : m.time })),
          h("div", { class: "rg-mail__subj", text: (m.att ? "" : "") + m.subj })));
      });
      const n = Object.keys(verdict).length, ok = Object.values(verdict).filter((v) => v.ok).length;
      score.innerHTML = "";
      score.append(h("span", { class: "rg-pill", text: n + "/10 triaged · " + ok + " correct" }));
      if (n === MAILS.length && !el.dataset.fin) {
        el.dataset.fin = 1;
        const r = EHE.result(el, ok >= 8, ok >= 8 ? "Inbox secured: " + ok + "/10. You used the book's indicators: sender variations, generic greetings, urgency, mismatched links, odd attachments, requests for personal info." : "" + ok + "/10, some phish got through. Re-open the ✗ e-mails and read the indicator list.");
        if (ok >= 8) EHE.complete(id, 100, "Phishing inbox");
        if (ok === 10) EHE.flagReveal(r, "secret-hover-before-you-click");
      }
    }
    function open(i) {
      const m = MAILS[i];
      drawList(i);
      const hover = h("div", { class: "rg-mail__hover", text: "Hover a link to see where it really goes" });
      const body = h("div", { class: "rg-mail__body", html: m.body });
      body.querySelectorAll("a").forEach((a) => {
        a.href = "#"; a.onclick = (e) => { e.preventDefault(); EHE.toast("Never click to check, hover instead!", "bad"); };
        a.onmouseenter = () => (hover.textContent = "" + a.dataset.href);
        a.onmouseleave = () => (hover.textContent = "Hover a link to see where it really goes");
      });
      const hdrBox = h("div", { class: "rg-mail__hdr", style: { display: "none", whiteSpace: "pre-wrap" }, text: m.hdr });
      view.innerHTML = "";
      view.append(h("div", { style: { fontSize: ".9rem", fontWeight: 800 }, text: m.subj }),
        h("div", { class: "rg-mail__hdr", html: "<b>From:</b> " + EHE.esc(m.from) + " &lt;" + EHE.esc(m.addr) + "&gt;<br><b>To:</b> rina.wijaya@kopinusa.example · " + m.time }),
        h("button", { class: "md-button rg-btn-sm", text: "Show headers", onclick: () => (hdrBox.style.display = hdrBox.style.display ? "" : "none") }), hdrBox,
        body, m.att ? h("div", { class: "rg-pill", style: { margin: ".3rem 0" }, text: "" + m.att }) : null, hover);
      const v = verdict[i];
      if (v) {
        view.appendChild(h("div", { class: "rg-result " + (v.ok ? "ok" : "bad"), html: (m.phish ? "<b>Phishing.</b> Indicators: " : "✓ <b>Legitimate.</b> Why: ") + m.ind.join(" · ") }));
      } else {
        view.appendChild(h("div", { class: "rg-controls" },
          h("button", { class: "md-button md-button--primary", text: "Report phishing", onclick: () => decide(i, true) }),
          h("button", { class: "md-button", text: "✓ Safe", onclick: () => decide(i, false) })));
      }
    }
    function decide(i, phish) { verdict[i] = { ok: phish === MAILS[i].phish }; open(i); }
    drawList(-1);
  });
})();
