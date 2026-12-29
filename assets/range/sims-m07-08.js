/* Module 07–08 simulations: SYN flood, packet sniffer, SQL injection (real SQLite), XSS, directory traversal */
(function () {
  "use strict";
  const EHE = window.EHE, h = EHE.h;

  /* ======================= SYN FLOOD ======================= */
  EHE.register("synflood", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "SYN flood vs the listen queue", "Each green square is a legit handshake in progress; red ones are half-open connections from spoofed SYNs that never send the final ACK (held ≥ 75 s). When the queue is full, new SYNs are dropped.");
    const obj = EHE.objectives(el, [
      { id: "down", t: "Launch the flood and push legit success below 30%" },
      { id: "backlog", t: "Try only a bigger backlog under attack, does it really help?" },
      { id: "cookie", t: "Keep legit success above 90% during the flood" },
    ], () => EHE.complete(id, 90, "SYN flood lab"));
    const queueEl = h("div", { class: "rg-queue" });
    const stats = h("div", { class: "rg-stat" });
    const chart = h("canvas", { class: "rg-canvas", width: 760, height: 110, style: { marginTop: ".5rem" } });
    const atk = h("input", { type: "checkbox" }), cookies = h("input", { type: "checkbox" }), rate = h("input", { type: "checkbox" }), big = h("input", { type: "checkbox" });
    let queue = [], tick = 0, hist = [], ok = 0, fail = 0, win = [], running = false, timer = null, defUsed = new Set(), flagged = false;
    function size() { return big.checked ? 256 : 64; }
    function step() {
      tick++;
      // age entries: 1 tick = 1 simulated second; half-open lives 75 s, legit handshakes finish in 1 s
      queue = queue.filter((e) => (e.legit ? e.t + 1 > tick : e.t + 75 > tick));
      // attacker: 40 spoofed SYN/s (rate limiting at the edge cuts it heavily)
      if (atk.checked) {
        let n = rate.checked ? 6 : 40;
        if (!cookies.checked) for (let i = 0; i < n; i++) if (queue.length < size()) queue.push({ t: tick, legit: false });
      }
      // legit: 5 clients/s
      let tickOk = 0, tickFail = 0;
      for (let i = 0; i < 5; i++) {
        if (cookies.checked || queue.length < size()) { if (!cookies.checked) queue.push({ t: tick, legit: true }); tickOk++; } else tickFail++;
      }
      ok += tickOk; fail += tickFail;
      win.push([tickOk, tickFail]); if (win.length > 10) win.shift();
      const wOk = win.reduce((a, b) => a + b[0], 0), wAll = win.reduce((a, b) => a + b[0] + b[1], 0);
      const succ = wAll ? Math.round((wOk / wAll) * 100) : 100;
      hist.push(succ); if (hist.length > 120) hist.shift();
      draw(succ);
      if (atk.checked && succ < 30 && !cookies.checked) obj.hit("down");
      if (atk.checked && big.checked && !cookies.checked && !rate.checked && tick > 30) obj.hit("backlog");
      if (atk.checked && cookies.checked && win.length >= 10 && succ > 90) { obj.hit("cookie"); if (!flagged) { flagged = true; EHE.flagReveal(el, "secret-cookies-that-save-servers"); } }
    }
    function draw(succ) {
      queueEl.innerHTML = "";
      const n = size(), shown = Math.min(n, 256);
      for (let i = 0; i < shown; i++) { const e = queue[i]; queueEl.appendChild(h("i", { class: e ? (e.legit ? "legit" : "half") : "" })); }
      stats.innerHTML = "";
      stats.append(h("div", null, h("b", { text: queue.length + "/" + n }), h("small", { text: cookies.checked ? "queue (SYN cookies: no state kept)" : "listen queue used" })),
        h("div", null, h("b", { text: succ + "%", style: { color: succ > 90 ? "#4a9973" : succ > 50 ? "#c2921d" : "#d64f38" } }), h("small", { text: "legit handshakes succeeding (last 10 s)" })),
        h("div", null, h("b", { text: "t = " + tick + " s" }), h("small", { text: "simulated time (fast-forward)" })));
      const g = chart.getContext("2d"); g.clearRect(0, 0, chart.width, chart.height);
      g.strokeStyle = "rgba(127,127,127,.3)"; g.beginPath(); g.moveTo(0, chart.height - 10 - 0.9 * (chart.height - 20)); g.lineTo(chart.width, chart.height - 10 - 0.9 * (chart.height - 20)); g.stroke();
      g.strokeStyle = "#4a9973"; g.lineWidth = 2.5; g.beginPath();
      hist.forEach((v, i) => { const x = (i / 119) * chart.width, y = chart.height - 10 - (v / 100) * (chart.height - 20); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.stroke(); g.fillStyle = "#64748b"; g.font = "11px sans-serif"; g.fillText("legit success % over time (dotted = 90%)", 8, 14);
    }
    const btn = h("button", { class: "md-button md-button--primary", text: "Start server" });
    btn.onclick = () => {
      running = !running; btn.textContent = running ? "Pause" : "Start server";
      clearInterval(timer); if (running) timer = setInterval(step, 120);
    };
    el.append(queueEl, stats, chart, h("div", { class: "rg-controls" }, btn,
      h("label", { class: "rg-toggle", style: { borderColor: "#d64f38" } }, atk, "Launch SYN flood (spoofed IPs)"),
      h("label", { class: "rg-toggle" }, big, "Bigger backlog (256)"),
      h("label", { class: "rg-toggle" }, rate, "Edge rate limiting / ISP filtering"),
      h("label", { class: "rg-toggle" }, cookies, "TCP SYN cookies")),
      h("p", { html: "<small>SYN cookies encode the connection state into the server's SYN/ACK sequence number, so no queue slot is used until a real ACK comes back, spoofed SYNs cost nothing.</small>" }), obj.el);
    draw(100);
  });

  /* ======================= SNIFFER ======================= */
  const ME = "10.0.0.66", GW = "10.0.0.1", DEWI = "10.0.0.21", BUDI = "10.0.0.22";
  const PKTS = [
    { src: DEWI, dst: GW, proto: "ARP", info: "Who has 10.0.0.1? Tell 10.0.0.21", data: "ARP request (broadcast)", bcast: true },
    { src: DEWI, dst: "10.0.0.53", proto: "DNS", info: "Standard query A intranet.kopinusa.example", data: "DNS query: intranet.kopinusa.example → A?" },
    { src: DEWI, dst: "10.20.0.5", proto: "HTTP", info: "POST /login HTTP/1.1", data: "POST /login HTTP/1.1\r\nHost: intranet.kopinusa.example\r\nContent-Type: application/x-www-form-urlencoded\r\n\r\nusername=dewi.lestari&password=Kopi%232026!", cred: "http" },
    { src: "10.20.0.5", dst: DEWI, proto: "HTTP", info: "HTTP/1.1 302 Found (Set-Cookie)", data: "HTTP/1.1 302 Found\r\nSet-Cookie: SESSIONID=8f2a91c0d7e4; path=/\r\nLocation: /dashboard" },
    { src: BUDI, dst: "10.20.0.9", proto: "FTP", info: "Request: USER budi", data: "USER budi\r\n" },
    { src: "10.20.0.9", dst: BUDI, proto: "FTP", info: "Response: 331 Please specify the password.", data: "331 Please specify the password.\r\n" },
    { src: BUDI, dst: "10.20.0.9", proto: "FTP", info: "Request: PASS ********", data: "PASS Sb!2026backup\r\n", cred: "ftp" },
    { src: BUDI, dst: "203.0.113.80", proto: "TLS", info: "Application Data (HTTPS)", data: "17 03 03 01 a0 9c 4e 1d f2 88 0b 7a c3 51 ee 02 6d 94 b8 31 a7 0f 5c 2e 99 41 d8 ... (encrypted, unreadable without the session keys)", tls: true },
    { src: BUDI, dst: "10.20.0.12", proto: "TELNET", info: "Telnet data", data: "login: root\r\nPassword: toor\r\n# cat /root/flag.txt\r\nsecret-cleartext-is-a-postcard\r\n", cred: "telnet" },
    { src: DEWI, dst: "203.0.113.25", proto: "TLS", info: "Client Hello (SNI=mail.kopinusa.example)", data: "16 03 01 02 00 01 00 01 fc 03 03 ... SNI: mail.kopinusa.example (only the server name is visible)", tls: true },
    { src: ME, dst: GW, proto: "DNS", info: "Standard query A updates.example", data: "your own traffic" },
    { src: GW, dst: "ff:ff:ff:ff:ff:ff", proto: "ARP", info: "Gratuitous ARP 10.0.0.1 is at 00:1a:2b:00:00:01", data: "ARP announcement (broadcast)", bcast: true },
  ];
  EHE.register("sniffer", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Packet sniffer (mini-Wireshark)", "You are 10.0.0.66 with your NIC in <b>promiscuous mode</b>. What you capture depends on the network: hub, switch, or switch after ARP poisoning. Click packets to inspect them.");
    const obj = EHE.objectives(el, [
      { id: "switch", t: "Notice that on a switch you only see your own + broadcast traffic" },
      { id: "http", t: "Find a username/password sent over HTTP" },
      { id: "ftp", t: "Find the FTP password" },
      { id: "tls", t: "Open an HTTPS (TLS) packet and see why it is safe" },
    ], () => EHE.complete(id, 90, "Packet sniffer"));
    const mode = h("select", { class: "rg-select" },
      h("option", { value: "switch", text: "Switched network (normal)" }), h("option", { value: "hub", text: "Hub (shared Ethernet)" }), h("option", { value: "arp", text: "Switch + ARP poisoning (MITM)" }));
    const filter = h("input", { class: "rg-input", placeholder: "display filter: http, ftp, telnet, tls, dns, arp, ip.addr==10.0.0.22" });
    const listBox = h("div", { class: "rg-pkts" });
    const detail = h("div", { class: "rg-hex", text: "Select a packet…" });
    function visible() {
      const m = mode.value;
      return PKTS.map((p, i) => ({ ...p, n: i + 1 })).filter((p) => m !== "switch" || p.bcast || p.src === ME || p.dst === ME);
    }
    function match(p, f) {
      f = f.trim().toLowerCase(); if (!f) return true;
      const m = f.match(/^ip\.addr\s*==\s*([\d.]+)$/); if (m) return p.src === m[1] || p.dst === m[1];
      return p.proto.toLowerCase() === f;
    }
    function draw() {
      const rows = visible().filter((p) => match(p, filter.value));
      const t = h("table", { class: "rg-table" }, h("tr", null, ["No.", "Source", "Destination", "Protocol", "Info"].map((x) => h("th", { text: x }))));
      rows.forEach((p) => {
        const tr = h("tr", { class: "clickable" }, h("td", { text: p.n }), h("td", { text: p.src }), h("td", { text: p.dst }), h("td", { html: "<span class='rg-pill" + (p.tls ? " green" : p.cred ? " red" : "") + "'>" + p.proto + "</span>" }), h("td", { text: p.info }));
        tr.onclick = () => {
          listBox.querySelectorAll("tr").forEach((x) => x.classList.remove("sel")); tr.classList.add("sel");
          detail.textContent = "Frame " + p.n + ": " + p.src + " → " + p.dst + " [" + p.proto + "]\n\n" + p.data;
          if (p.cred === "http") obj.hit("http");
          if (p.cred === "ftp") obj.hit("ftp");
          if (p.tls) obj.hit("tls");
          if (p.cred === "telnet" && !el.querySelector(".rg-flag")) EHE.flagReveal(el, "secret-cleartext-is-a-postcard", "Telnet sends everything in cleartext");
        };
        t.appendChild(tr);
      });
      listBox.innerHTML = ""; listBox.appendChild(t);
      if (mode.value === "switch") { obj.hit("switch"); }
      note.innerHTML = { switch: "A switch forwards each frame only to the port of its destination MAC, so promiscuous mode alone shows you little. Attackers respond with MAC flooding or ARP poisoning.",
        hub: "A hub repeats every frame to every port, passive sniffing sees everything and is hard to detect.",
        arp: "You told Dewi and Budi that <i>you</i> are the gateway (10.0.0.1). Their traffic now flows through you (MITM). Defenses: Dynamic ARP Inspection, static ARP entries, encryption." }[mode.value];
    }
    const note = h("div", { class: "rg-flow__cap" });
    mode.onchange = draw; filter.oninput = draw;
    el.append(h("div", { class: "rg-controls" }, mode, filter), note, listBox, h("h5", { text: "Packet bytes", style: { margin: ".6rem 0 .3rem" } }), detail, obj.el);
    draw();
  });

  /* ======================= SQL INJECTION ======================= */
  let sqlPromise = null;
  function loadSql() {
    if (sqlPromise) return sqlPromise;
    sqlPromise = new Promise((res, rej) => {
      const sc = document.createElement("script");
      sc.src = EHE.assetUrl("../vendor/sqljs/sql-wasm.js");
      sc.onload = () => window.initSqlJs({ locateFile: (f) => EHE.assetUrl("../vendor/sqljs/" + f) }).then(res, rej);
      sc.onerror = () => rej(new Error("The small database did not load. Reload the page."));
      document.head.appendChild(sc);
    });
    return sqlPromise;
  }
  const SEED = `
    CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, password TEXT, role TEXT);
    INSERT INTO users VALUES (1,'admin','Sup3r!Secret','admin'),(2,'dewi','kopi4ever','staff'),(3,'budi','Budi#1990','staff'),(4,'guest','guest','guest');
    CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER, category TEXT);
    INSERT INTO products VALUES (1,'Kopi Gayo 250g',85000,'beans'),(2,'Kopi Toraja 250g',95000,'beans'),(3,'Kopi Luwak 100g',350000,'beans'),(4,'V60 Dripper',120000,'gear'),(5,'Moka Pot',275000,'gear'),(6,'Kopi Tubruk Mug',45000,'merch');
    CREATE TABLE zz_internal_vault (id INTEGER, label TEXT, secret TEXT);
    INSERT INTO zz_internal_vault VALUES (1,'payment-api-key','pk_live_FAKE_9d8f7e'),(2,'ctf','secret-union-select-all-the-secrets');`;
  function hl(sql, inputs) {
    let out = EHE.esc(sql);
    inputs.filter(Boolean).forEach((v) => { const e = EHE.esc(v); out = out.split(e).join("<span class='inj'>" + e + "</span>"); });
    return out.replace(/\b(SELECT|FROM|WHERE|AND|OR|LIKE|UNION|ORDER BY|ALL|INSERT|DROP|TABLE)\b/g, "<span class='kw'>$1</span>").replace(/(--.*)$/m, "<span class='cm'>$1</span>");
  }
  function resultTable(res) {
    if (!res || !res.length) return h("div", { class: "rg-pill", text: "0 rows" });
    const r = res[res.length - 1];
    return h("table", { class: "rg-table" }, h("tr", null, r.columns.map((c) => h("th", { text: c }))), r.values.map((v) => h("tr", null, v.map((x) => h("td", { text: String(x) })))));
  }
  EHE.register("sqli", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "SQL injection lab (real SQLite in your browser)", "Two pages of a vulnerable coffee shop build SQL by gluing strings together. Your input is shown <b>in red</b> inside the query.");
    const obj = EHE.objectives(el, [
      { id: "bypass", t: "Log in as admin without knowing the password (tautology)" },
      { id: "error", t: "Trigger a database error message (error-based)" },
      { id: "cols", t: "Find the number of columns with ORDER BY" },
      { id: "union", t: "Dump usernames and passwords with UNION SELECT" },
      { id: "vault", t: "Discover the hidden table and read its secret" },
      { id: "fix", t: "Turn on parameterized queries and watch your payload fail" },
    ], () => EHE.complete(id, 140, "SQL injection lab"));
    const status = h("div", { class: "rg-flow__cap", text: "Loading SQLite (WebAssembly)…" });
    el.appendChild(status);
    let db = null, SQL = null;
    const safe = h("input", { type: "checkbox" });
    function fresh() { if (db) db.close(); db = new SQL.Database(); db.run(SEED); }
    loadSql().then((S) => { SQL = S; fresh(); status.innerHTML = "✓ Database ready. Tables visible to the app: <code>users</code>, <code>products</code> … and maybe more."; build(); })
      .catch((e) => { status.textContent = "" + e.message; });

    function build() {
      // --- login ---
      const u = h("input", { class: "rg-input", placeholder: "username", value: "dewi" });
      const p = h("input", { class: "rg-input", placeholder: "password", value: "" });
      const q1 = h("div", { class: "rg-code" }), out1 = h("div");
      function preview1() {
        q1.innerHTML = safe.checked ? hl("SELECT * FROM users WHERE username = ? AND password = ?", []) + "\n<span class='param'>-- params: [" + EHE.esc(JSON.stringify(u.value)) + ", " + EHE.esc(JSON.stringify(p.value)) + "]</span>"
          : hl("SELECT * FROM users WHERE username = '" + u.value + "' AND password = '" + p.value + "'", [u.value, p.value]);
      }
      u.oninput = p.oninput = preview1;
      function login() {
        out1.innerHTML = "";
        try {
          let rows;
          if (safe.checked) {
            const st = db.prepare("SELECT * FROM users WHERE username = ? AND password = ?"); st.bind([u.value, p.value]);
            rows = []; while (st.step()) rows.push(st.getAsObject()); st.free();
          } else {
            const r = db.exec("SELECT * FROM users WHERE username = '" + u.value + "' AND password = '" + p.value + "'");
            rows = r.length ? r[r.length - 1].values.map((v) => ({ username: v[1], role: v[3] })) : [];
          }
          if (rows.length) {
            out1.appendChild(h("div", { class: "rg-result ok", html: "✓ Welcome, <b>" + EHE.esc(rows[0].username) + "</b> (role: " + EHE.esc(rows[0].role) + ")" }));
            if (rows[0].username === "admin" && p.value !== "Sup3r!Secret" && !safe.checked) obj.hit("bypass");
          } else {
            out1.appendChild(h("div", { class: "rg-result bad", text: "✗ Invalid username or password" }));
            if (safe.checked && /'|--/.test(u.value + p.value)) obj.hit("fix");
          }
        } catch (e) {
          out1.appendChild(h("div", { class: "rg-result bad", html: "<b>Database error:</b> <code>" + EHE.esc(e.message) + "</code><br><small>Verbose errors leak the query structure, the basis of error-based SQLi.</small>" }));
          obj.hit("error");
        }
      }
      // --- search ---
      const s = h("input", { class: "rg-input", placeholder: "search products", value: "Kopi" });
      const q2 = h("div", { class: "rg-code" }), out2 = h("div");
      const SQL2 = (x) => "SELECT name, price FROM products WHERE name LIKE '%" + x + "%'";
      function preview2() { q2.innerHTML = safe.checked ? hl("SELECT name, price FROM products WHERE name LIKE ?", []) + "\n<span class='param'>-- params: [" + EHE.esc(JSON.stringify("%" + s.value + "%")) + "]</span>" : hl(SQL2(s.value), [s.value]); }
      s.oninput = preview2;
      function search() {
        out2.innerHTML = "";
        try {
          let res;
          if (safe.checked) {
            const st = db.prepare("SELECT name, price FROM products WHERE name LIKE ?"); st.bind(["%" + s.value + "%"]);
            const vals = []; while (st.step()) vals.push(st.get()); st.free();
            res = [{ columns: ["name", "price"], values: vals }];
            if (/union|order by|'/i.test(s.value)) obj.hit("fix");
          } else res = db.exec(SQL2(s.value));
          out2.appendChild(resultTable(res));
          const flat = JSON.stringify(res);
          if (/union/i.test(s.value) && flat.includes("Sup3r!Secret")) obj.hit("union");
          if (/order\s+by\s+2/i.test(s.value) && !safe.checked) EHE.toast("ORDER BY 2 works… try 3?", "info");
          if (flat.includes("secret-union-select-all-the-secrets") && !obj.has("vault")) { obj.hit("vault"); EHE.flagReveal(el, "secret-union-select-all-the-secrets"); }
        } catch (e) {
          out2.appendChild(h("div", { class: "rg-result bad", html: "<b>Database error:</b> <code>" + EHE.esc(e.message) + "</code>" }));
          obj.hit("error");
          if (/order\s+by\s+3/i.test(s.value) && /out of range|ORDER BY term/i.test(e.message)) { obj.hit("cols"); EHE.toast("ORDER BY 3 fails → the query has 2 columns!", "win"); }
        }
      }
      const payloads = ["admin'--", "' OR '1'='1", "'", "' ORDER BY 3--", "' UNION SELECT username, password FROM users--", "' UNION SELECT name, sql FROM sqlite_master--"];
      el.append(
        h("div", { class: "rg-split" },
          h("div", { class: "rg-panel rg-site" }, h("h4", { text: "KopiNusa · Staff login" }), u, p, h("div", { class: "rg-controls" }, h("button", { class: "md-button md-button--primary", text: "Log in", onclick: login })), q1, out1),
          h("div", { class: "rg-panel rg-site" }, h("h4", { text: "Product search" }), s, h("div", { class: "rg-controls" }, h("button", { class: "md-button md-button--primary", text: "Search", onclick: search })), q2, out2)),
        h("div", { class: "rg-hints" }, h("small", { text: "Classic payloads (click to copy into the right box): " }), payloads.map((x, i) => h("button", { text: x, onclick: () => { if (i < 3) { (i === 0 ? u : p).value = x; if (i === 0) p.value = "anything"; preview1(); } else { s.value = x; preview2(); } } }))),
        h("div", { class: "rg-controls" },
          h("label", { class: "rg-toggle", style: { borderColor: "#4a9973" } }, safe, "Use parameterized queries (prepared statements)"),
          h("button", { class: "md-button", text: "↺ Reset database", onclick: () => { fresh(); EHE.toast("Database restored", "info"); } })),
        obj.el);
      safe.onchange = () => { preview1(); preview2(); };
      preview1(); preview2();
    }
  });

  /* ======================= XSS ======================= */
  const PRELUDE = (nonce) => `<script nonce="${nonce}">
    (function(){var send=function(m){parent.postMessage({ehexss:String(m)},"*")};
    window.alert=send; window.prompt=send; window.confirm=send;
    try{Object.defineProperty(document,"cookie",{get:function(){return window.__who==="admin"?"session=ADMIN-7f3a9c; role=admin":"session=guest-1123"},configurable:true})}catch(e){}
    })();<\/script>`;
  EHE.register("xss", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Cross-site scripting playground", "The pages below run in an isolated sandbox. Make the browser execute <i>your</i> JavaScript, e.g. <code>&lt;script&gt;alert(document.cookie)&lt;/script&gt;</code> or <code>&lt;img src=x onerror=alert(1)&gt;</code>.");
    const obj = EHE.objectives(el, [
      { id: "refl", t: "Pop a reflected XSS through the search box" },
      { id: "stored", t: "Plant a stored XSS in the guestbook that fires when the admin views it" },
      { id: "enc", t: "Turn on output encoding, the same payload is now harmless text" },
      { id: "csp", t: "Turn on a Content Security Policy, inline scripts are blocked" },
    ], () => EHE.complete(id, 110, "XSS playground"));
    const enc = h("input", { type: "checkbox" }), csp = h("input", { type: "checkbox" });
    const frame = h("iframe", { sandbox: "allow-scripts", title: "sandboxed victim page" });
    const urlBar = h("input", { readonly: true });
    const alertBox = h("div", { class: "rg-flow__cap", text: "No script has run yet." });
    let comments = [{ who: "Sari", t: "Love the Toraja beans! " }, { who: "Andi", t: "Fast delivery, thanks." }];
    let view = "search", lastPayload = "", viewer = "guest";
    const esc = (x) => EHE.esc(x);
    function render(bodyHtml) {
      const nonce = "n" + Math.random().toString(36).slice(2);
      const meta = csp.checked ? `<meta http-equiv="Content-Security-Policy" content="script-src 'nonce-${nonce}'">` : "";
      frame.srcdoc = `<!doctype html><html><head>${meta}${PRELUDE(nonce)}<script nonce="${nonce}">window.__who=${JSON.stringify(viewer)}<\/script>
        <style>body{font:14px system-ui;margin:12px;color:#111}h3{margin:0 0 8px}.c{border-bottom:1px solid #ddd;padding:6px 0}.tag{background:#eee;border-radius:4px;padding:0 4px;font-size:11px}</style></head><body>${bodyHtml}</body></html>`;
    }
    function searchPage(q) {
      lastPayload = q;
      urlBar.value = "https://shop.kopinusa.example/search?q=" + encodeURIComponent(q);
      view = "search"; viewer = "guest";
      render(`<h3>KopiNusa search</h3><p>You searched for: <b>${enc.checked ? esc(q) : q}</b></p><p>0 products found.</p>`);
    }
    function guestbook(as) {
      view = "guest"; viewer = as;
      urlBar.value = "https://shop.kopinusa.example/guestbook" + (as === "admin" ? "  (viewing as admin)" : "");
      render(`<h3>Guestbook ${as === "admin" ? '<span class="tag">admin view</span>' : ""}</h3>` + comments.map((c) => `<div class="c"><b>${esc(c.who)}</b>: ${enc.checked ? esc(c.t) : c.t}</div>`).join(""));
    }
    window.addEventListener("message", (e) => {
      if (e.source !== frame.contentWindow || !e.data || !("ehexss" in e.data)) return;
      alertBox.innerHTML = "<b>Script executed!</b> alert() said: <code>" + EHE.esc(e.data.ehexss) + "</code>";
      EHE.toast("XSS fired!", "win");
      if (view === "search") obj.hit("refl");
      if (view === "guest" && viewer === "admin") { obj.hit("stored"); if (/ADMIN/.test(e.data.ehexss) && !el.querySelector(".rg-flag")) EHE.flagReveal(el, "secret-stored-xss-steals-sessions", "admin session cookie captured"); }
    });
    const q = h("input", { class: "rg-input", value: "<script>alert(document.cookie)</script>" });
    const cmt = h("input", { class: "rg-input", value: "<img src=x onerror=alert(document.cookie)>" });
    function run(fn) {
      alertBox.textContent = "Rendering… (no script has run)";
      fn();
      const payload = view === "search" ? lastPayload : comments.map((c) => c.t).join(" ");
      setTimeout(() => {
        if (alertBox.textContent.startsWith("Rendering")) {
          alertBox.innerHTML = "Page rendered, <b>no script ran</b>." + (enc.checked ? " Output encoding turned &lt; into &amp;lt;, the browser shows the payload as text." : csp.checked ? " The CSP only allows scripts with the page's secret nonce; injected inline code and event handlers are refused." : "");
          if (/<|on\w+=/i.test(payload)) { if (enc.checked) obj.hit("enc"); else if (csp.checked) obj.hit("csp"); }
        }
      }, 500);
    }
    el.append(
      h("div", { class: "rg-split" },
        h("div", { class: "rg-panel" }, h("h5", { text: "1 · Reflected (search box)" }), q, h("div", { class: "rg-controls" }, h("button", { class: "md-button md-button--primary", text: "Search", onclick: () => run(() => searchPage(q.value)) })),
          h("small", { html: "Reflected XSS lives in a link: the attacker sends the victim the crafted URL." })),
        h("div", { class: "rg-panel" }, h("h5", { text: "2 · Stored (guestbook)" }), cmt, h("div", { class: "rg-controls" },
          h("button", { class: "md-button", text: "Post comment", onclick: () => { comments.push({ who: "you", t: cmt.value }); run(() => guestbook("guest")); } }),
          h("button", { class: "md-button md-button--primary", text: "Admin opens guestbook", onclick: () => run(() => guestbook("admin")) }),
          h("button", { class: "md-button", text: "Clear comments", onclick: () => { comments = comments.slice(0, 2); run(() => guestbook("guest")); } })),
          h("small", { html: "Stored XSS is saved on the server and runs for <i>every</i> visitor, including admins." }))),
      h("div", { class: "rg-browser", style: { marginTop: ".6rem" } }, h("div", { class: "rg-browser__bar" }, h("span", { text: "" }), urlBar), frame),
      alertBox,
      h("div", { class: "rg-controls" }, h("label", { class: "rg-toggle" }, enc, "Output encoding (HTML-escape)"), h("label", { class: "rg-toggle" }, csp, "Content-Security-Policy")),
      obj.el);
    searchPage("coffee");
    setTimeout(() => (alertBox.textContent = "No script has run yet."), 300);
  });

  /* ======================= DIRECTORY TRAVERSAL ======================= */
  const FS = {
    "/var/www/app/public/downloads/menu.pdf": "%PDF-1.7 … KopiNusa menu: Kopi Gayo, Toraja, Luwak …",
    "/var/www/app/public/downloads/brochure.pdf": "%PDF-1.7 … Corporate brochure 2026 …",
    "/var/www/app/config/.env": "APP_ENV=production\nDB_HOST=10.20.0.30\nDB_USER=kopinusa_app\nDB_PASSWORD=Pr0d!DbPass2026\nJWT_SECRET=secret-dot-dot-slash-to-the-secrets",
    "/var/www/app/app.py": "from flask import Flask, request, send_file\n...\n@app.route('/download')\ndef download():\n    return send_file(BASE + request.args['file'])   # <-- no validation!",
    "/etc/passwd": "root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nbudi:x:1000:1000:Budi Santoso:/home/budi:/bin/bash",
    "/etc/hostname": "web01-kopinusa",
  };
  const BASE = "/var/www/app/public/downloads/";
  function resolve(p) {
    const parts = [];
    p.split("/").forEach((seg) => { if (seg === "..") parts.pop(); else if (seg && seg !== ".") parts.push(seg); });
    return "/" + parts.join("/");
  }
  EHE.register("traversal", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Directory traversal", "The download endpoint takes a file name from the URL and appends it to <code>" + BASE + "</code>. Edit the <code>file=</code> parameter and press Go.");
    const obj = EHE.objectives(el, [
      { id: "passwd", t: "Read /etc/passwd from outside the web root" },
      { id: "env", t: "Steal the application's secrets in config/.env" },
      { id: "bypass", t: "Defeat the naive '../'-stripping filter" },
      { id: "fixed", t: "Confirm the canonicalize + allow-list fix blocks you" },
    ], () => EHE.complete(id, 90, "Directory traversal"));
    const mode = h("select", { class: "rg-select" },
      h("option", { value: "vuln", text: "No validation" }), h("option", { value: "naive", text: "Naive filter: remove '../' once" }), h("option", { value: "fixed", text: "Canonicalize + allow-list" }));
    const url = h("input", { value: "brochure.pdf" });
    const out = h("div", { class: "rg-hex" });
    const trace = h("div", { class: "rg-code" });
    function go() {
      let raw = url.value;
      let decoded; try { decoded = decodeURIComponent(raw); } catch (e) { decoded = raw; }
      const lines = ["GET /download?file=" + raw, "decoded parameter: " + decoded];
      let fileParam = decoded;
      if (mode.value === "naive") { const stripped = raw.split("../").join(""); try { fileParam = decodeURIComponent(stripped); } catch (e) { fileParam = stripped; } lines.splice(1, 1, "filter strips '../' from the RAW input: " + stripped, "then decodes it: " + fileParam); }
      const full = resolve(BASE + fileParam);
      lines.push("server opens: " + BASE + fileParam, "canonical path: " + full);
      if (mode.value === "fixed") {
        const allowed = ["menu.pdf", "brochure.pdf"];
        if (!full.startsWith(BASE) || !allowed.includes(full.slice(BASE.length))) {
          trace.textContent = lines.concat(["rejected: canonical path is outside " + BASE + " or not on the allow-list → 403"]).join("\n");
          out.textContent = "HTTP/1.1 403 Forbidden";
          if (/\.\.|%2e/i.test(raw)) obj.hit("fixed");
          return;
        }
      }
      trace.textContent = lines.join("\n");
      if (FS[full]) {
        out.textContent = "HTTP/1.1 200 OK\n\n" + FS[full];
        if (full === "/etc/passwd") obj.hit("passwd");
        if (full.endsWith("/.env") && !obj.has("env")) { obj.hit("env"); EHE.flagReveal(el, "secret-dot-dot-slash-to-the-secrets"); }
        if (mode.value === "naive" && !full.startsWith(BASE)) obj.hit("bypass");
      } else out.textContent = "HTTP/1.1 404 Not Found";
    }
    url.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    el.append(h("div", { class: "rg-controls" }, h("span", { text: "Server code:" }), mode),
      h("div", { class: "rg-browser" }, h("div", { class: "rg-browser__bar" }, h("span", { text: "https://files.kopinusa.example/download?file=" }), url, h("button", { class: "md-button rg-btn-sm", text: "Go", onclick: go }))),
      h("div", { class: "rg-hints" }, h("small", { text: "Try: " }), ["menu.pdf", "../../../../../etc/passwd", "../../config/.env", "....//....//config/.env", "%2e%2e%2f%2e%2e%2fconfig/.env"].map((x) => h("button", { text: x, onclick: () => { url.value = x; go(); } }))),
      h("h5", { text: "Server-side trace", style: { margin: ".6rem 0 .3rem" } }), trace, h("h5", { text: "Response", style: { margin: ".6rem 0 .3rem" } }), out, obj.el);
    go();
  });
})();
