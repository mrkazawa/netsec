/* Module 09–11 simulations: Wi-Fi security comparison, evil-twin spotter, app permission desk,
 * IoT hardening, cloud console audit, Dockerfile audit. All defensive / conceptual. */
(function () {
  "use strict";
  const EHE = window.EHE, h = EHE.h;

  /* ======================= WI-FI SECURITY COMPARISON =======================
   * A guided lab (not an attack tool). Pick a standard, watch, at a high level –
   * why an attacker who already captured traffic succeeds or fails, per the book's
   * encryption comparison table (IV size, cipher, key management). */
  const STD = {
    WEP: { cipher: "RC4", iv: "24-bit (repeats)", key: "40 / 104-bit", mgmt: "none (static PSK)", integ: "CRC-32",
      verdict: "bad", effort: "minutes",
      story: [
        "A WEP network reuses a tiny <b>24-bit IV</b>, so the same keystream comes back after a while.",
        "An eavesdropper just collects traffic until enough IVs repeat, tools like AirSnort/WEPCrack and the Aircrack-ng suite are built for exactly this.",
        "With enough repeated IVs the static key is recovered by statistics. <b>No passphrase strength helps</b>, the flaw is in the protocol itself.",
      ],
      lesson: "WEP is broken by design (short IVs, RC4 misuse, CRC-32 integrity). Never use it." },
    WPA2: { cipher: "AES-CCMP", iv: "48-bit", key: "128-bit", mgmt: "4-way handshake", integ: "CBC-MAC",
      verdict: "depends", effort: "depends on passphrase",
      story: [
        "WPA2-PSK is solid <i>unless</i> the pre-shared passphrase is weak.",
        "An attacker captures the <b>4-way handshake</b> once (a deauth makes a client reconnect so the handshake is seen again).",
        "The handshake can't be replayed, but it lets the attacker guess passphrases <b>offline</b>, hashing candidates from a wordlist (e.g. rockyou.txt) against the capture.",
        "A dictionary passphrase like <code>kopinusa2024</code> falls quickly; a long random passphrase makes the offline guessing hopeless.",
      ],
      lesson: "WPA2-PSK is only as strong as its passphrase, because the captured handshake enables unlimited offline guessing. Use WPA2-Enterprise (802.1X) or a long random PSK." },
    WPA3: { cipher: "AES-GCMP-256", iv: "arbitrary (1–2⁶⁴)", key: "192-bit", mgmt: "SAE (Dragonfly)", integ: "BIP-GMAC-256",
      verdict: "good", effort: "infeasible",
      story: [
        "WPA3-Personal replaces the PSK handshake with <b>SAE (Simultaneous Authentication of Equals), a.k.a. Dragonfly</b>.",
        "There is no captured value an attacker can grind offline: SAE gives <b>resistance to offline dictionary attacks</b>.",
        "It also adds <b>forward secrecy</b>, even if the password leaks later, old traffic stays protected.",
      ],
      lesson: "WPA3's SAE handshake removes the offline-guessing weakness that WPA2-PSK has. Prefer WPA3; use WPA3-Enterprise / SuiteB-192 for high security." },
  };
  EHE.register("wifi", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Wi-Fi security showdown: WEP vs WPA2 vs WPA3", "Pick a standard and step through how someone listening in does against it. It shows why each standard holds or fails.");
    const obj = EHE.objectives(el, [
      { id: "WEP", t: "See why WEP falls in minutes (IV reuse)" },
      { id: "WPA2w", t: "Crack a WPA2 network that used a weak dictionary passphrase" },
      { id: "WPA2s", t: "Watch the same attack fail against a long random WPA2 passphrase" },
      { id: "WPA3", t: "See why WPA3-SAE resists offline guessing" },
    ], () => { EHE.complete(id, 110, "Wi-Fi showdown"); EHE.flagReveal(el, "secret-wep-falls-wpa3-stands"); });

    const tabs = h("div", { class: "rg-tabs" });
    const table = h("table", { class: "rg-table" });
    const stage = h("div", { class: "rg-flow__cap", style: { minHeight: "3rem" } });
    const meterWrap = h("div");
    const controls = h("div", { class: "rg-controls" });
    let cur = "WEP", pwChoice = "weak";
    Object.keys(STD).forEach((k, i) => {
      const b = h("button", { class: "rg-tab" + (i === 0 ? " on" : ""), text: k });
      b.onclick = () => { tabs.querySelectorAll(".rg-tab").forEach((x) => x.classList.remove("on")); b.classList.add("on"); cur = k; render(); };
      tabs.appendChild(b);
    });
    function render() {
      const s = STD[cur];
      table.innerHTML = "";
      table.append(h("tr", null, ["Property", cur].map((x) => h("th", { text: x }))),
        ...[["Cipher", s.cipher], ["IV size", s.iv], ["Key length", s.key], ["Key management", s.mgmt], ["Integrity", s.integ]].map(([k, v]) => h("tr", null, h("td", { text: k }), h("td", { class: "rg-mono", text: v }))));
      controls.innerHTML = ""; stage.innerHTML = "Press to run the walkthrough."; meterWrap.innerHTML = "";
      if (cur === "WPA2") controls.appendChild(h("label", { class: "rg-range" }, "Network passphrase: ",
        h("select", { class: "rg-select", onchange: (e) => (pwChoice = e.target.value) },
          h("option", { value: "weak", text: "kopinusa2024 (dictionary word + year)" }), h("option", { value: "strong", text: "7xQ!mZ2$vLp9#tK (long & random)" }))));
      controls.appendChild(h("button", { class: "md-button md-button--primary", text: "Run walkthrough", onclick: run }));
    }
    async function run() {
      const s = STD[cur], at = cur, lock = (on) => el.querySelectorAll(".rg-tab, .rg-controls button, .rg-controls select").forEach((b) => (b.disabled = on));
      lock(true);
      stage.innerHTML = ""; meterWrap.innerHTML = "";
      for (const line of s.story) { stage.appendChild(h("div", { html: "• " + line })); await EHE.sleep(900); }
      if (cur === "WPA2") {
        const weak = pwChoice === "weak";
        const bar = h("div", { class: "rg-gauge" }, h("span", { style: { width: "0%", background: weak ? "#d64f38" : "#4a9973" } }));
        const lbl = h("div", { style: { fontSize: ".7rem" } });
        meterWrap.append(h("div", { style: { fontSize: ".72rem", marginBottom: ".2rem" }, text: weak ? "Offline guessing against the captured handshake…" : "Offline guessing against a long random passphrase…" }), bar, lbl);
        const total = weak ? 100 : 100;
        for (let i = 0; i <= 100; i += weak ? 7 : 2) {
          bar.firstChild.style.width = i + "%";
          lbl.textContent = weak ? (i * 140000).toLocaleString() + " candidates tried…" : (i * 9e9).toExponential(1) + " of ~10⁶⁰ candidates…";
          await EHE.sleep(60);
          if (weak && i >= 42) { bar.firstChild.style.width = "100%"; break; }
        }
        if (weak) { lbl.innerHTML = "<b>Passphrase recovered: kopinusa2024</b>, a dictionary word fell in seconds."; obj.hit("WPA2w"); }
        else { lbl.innerHTML = "<b>Hopeless.</b> At billions of guesses/second this still needs longer than the universe's age. Length wins."; obj.hit("WPA2s"); }
      } else obj.hit(at);
      lock(false);
      stage.appendChild(h("div", { class: "rg-result " + (s.verdict === "good" ? "ok" : s.verdict === "bad" ? "bad" : ""), html: "<b>Lesson:</b> " + s.lesson }));
    }
    el.append(tabs, table, controls, stage, meterWrap, obj.el);
    render();
  });

  /* ======================= EVIL-TWIN / ROGUE AP SPOTTER ======================= */
  const AIR = [
    { ssid: "KopiNusa-Corp", bssid: "A0:11:22:33:44:01", ch: 6, enc: "WPA2-Ent", pwr: -52, kind: "legit", why: "The real corporate AP: enterprise auth, known BSSID, normal signal." },
    { ssid: "KopiNusa-Corp", bssid: "66:55:44:33:22:11", ch: 11, enc: "OPEN", pwr: -40, kind: "evil", why: "Evil twin: same SSID as the corp AP but a different BSSID, open (no auth) and an unusually strong signal to lure clients." },
    { ssid: "Airport_Free_WiFi", bssid: "12:34:56:78:9A:BC", ch: 1, enc: "OPEN", pwr: -44, kind: "rogue", why: "Rogue/honeypot AP: an inviting open name with a strong beacon, not run by the airport, classic 'Starbucks_WiFi_Free' trick." },
    { ssid: "Garuda-Lounge", bssid: "08:00:27:AA:BB:CC", ch: 36, enc: "WPA2-PSK", pwr: -67, kind: "legit", why: "A normal lounge network: WPA2-PSK, single BSSID, ordinary signal." },
    { ssid: "Free Public WiFi", bssid: "02:1A:2B:3C:4D:5E", ch: 6, enc: "OPEN", pwr: -58, kind: "rogue", why: "Ad-hoc 'Free Public WiFi' beacon, a well-known trap SSID, not a real hotspot." },
    { ssid: "iPhone de Maria", bssid: "9C:FC:01:22:33:44", ch: 11, enc: "WPA3", pwr: -70, kind: "legit", why: "Someone's personal hotspot: WPA3, weak signal, unique name, not a threat to you." },
    { ssid: "KopiNusa-Corp", bssid: "A0:11:22:33:44:01", ch: 6, enc: "WPA2-Ent", pwr: -75, kind: "legit", why: "The same real corp AP seen on another floor (identical BSSID, weaker signal), a duplicate sighting, not a twin." },
    { ssid: "Garuda-Lounge", bssid: "DE:AD:00:00:BE:EF", ch: 11, enc: "OPEN", pwr: -43, kind: "evil", why: "Evil twin of the lounge AP: same SSID, different BSSID, dropped to OPEN, boosted signal." },
  ];
  EHE.register("airscan", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Airport Wi-Fi: spot the trap", "You're about to connect at the airport. Label each beacon. Compare SSID + BSSID + encryption and signal: an <b>evil twin</b> copies an SSID but has a different BSSID and often a stronger signal.");
    const obj = { pass: false };
    const verdict = {};
    const t = h("table", { class: "rg-table" }, h("tr", null, ["SSID", "BSSID", "Ch", "Enc", "Signal", "Your call"].map((x) => h("th", { text: x }))));
    AIR.forEach((n, i) => {
      const sel = h("select", { class: "rg-select" }, h("option", { value: "", text: "choose" }),
        h("option", { value: "legit", text: "✓ Legit" }), h("option", { value: "evil", text: "Evil twin" }), h("option", { value: "rogue", text: "Rogue/honeypot" }));
      sel.onchange = () => (verdict[i] = sel.value);
      const bars = Math.max(1, Math.round((n.pwr + 90) / 12));
      t.appendChild(h("tr", null, h("td", { text: n.ssid }), h("td", { class: "rg-mono", text: n.bssid }), h("td", { text: n.ch }),
        h("td", { html: "<span class='rg-pill" + (n.enc === "OPEN" ? " amber" : " green") + "'>" + n.enc + "</span>" }),
        h("td", { title: n.pwr + " dBm", text: "▮".repeat(bars) + " " + n.pwr }), h("td", null, sel)));
    });
    el.append(t, h("div", { class: "rg-controls" }, h("button", { class: "md-button md-button--primary", text: "Submit", onclick: check })));
    function check() {
      let ok = 0; const rows = t.querySelectorAll("tr");
      AIR.forEach((n, i) => {
        const good = verdict[i] === n.kind;
        rows[i + 1].classList.toggle("sel", good);
        rows[i + 1].title = n.why;
        if (good) ok++;
      });
      const r = EHE.result(el, ok === AIR.length, "<b>" + ok + "/" + AIR.length + "</b> correct." + (ok === AIR.length ? " You safely picked only the trustworthy network. Hover any row for the reasoning." : " Hover each row for the explanation; evil twins share an SSID but never a BSSID.") +
        "<ul>" + AIR.map((n, i) => verdict[i] !== n.kind ? "<li><b>" + n.ssid + "</b> (" + n.bssid.slice(0, 8) + "…): " + n.why + "</li>" : "").join("") + "</ul>");
      if (ok === AIR.length && !obj.pass) { obj.pass = true; EHE.complete(id, 80, "Evil-twin spotter"); EHE.flagReveal(r, "secret-same-ssid-different-bssid"); }
    }
  });

  /* ======================= APP PERMISSION DESK ======================= */
  const APPS = [
    { name: "Senter LED", icon: "", cat: "Flashlight", want: ["Camera (for the flash LED)", "Read SMS", "Contacts", "Precise location"], bad: true, why: "A flashlight needs the camera/flash at most. SMS, contacts and location are classic over-permissioning used by malicious repackaged apps." },
    { name: "Peta Jalan", icon: "", cat: "Maps & navigation", want: ["Precise location", "Storage (offline maps)"], bad: false, why: "Location and storage are exactly what a navigation app needs." },
    { name: "Kalkulator Pro", icon: "", cat: "Calculator", want: ["Internet", "Read call log", "Microphone"], bad: true, why: "A calculator has no reason to read your call log or listen on the mic, and shipping your taps over the internet is a red flag." },
    { name: "KopiNusa Pay", icon: "", cat: "Banking", want: ["Internet", "Biometric (fingerprint)", "Notifications"], bad: false, why: "A payment app legitimately needs network, biometrics for auth and notifications." },
    { name: "Foto Lucu", icon: "", cat: "Photo filters", want: ["Camera", "Storage (photos)", "Install other apps", "Device admin"], bad: true, why: "Camera/storage are fine, but 'install other apps' and 'device admin' let it drop more malware and resist removal, never grant these to a filter app." },
    { name: "Catatan Harian", icon: "", cat: "Notes", want: ["Storage (save notes)"], bad: false, why: "A notes app only needs local storage. Minimal permissions = good sign." },
    { name: "Game Balap 3D", icon: "", cat: "Game", want: ["Internet (leaderboards)", "Read SMS", "Send SMS", "Contacts"], bad: true, why: "A racing game reading and sending SMS is a premium-SMS-fraud pattern; contacts enable spam/spread." },
    { name: "Cuaca Nusantara", icon: "", cat: "Weather", want: ["Approximate location", "Internet"], bad: false, why: "Approximate (coarse) location plus internet is the minimum a weather app needs, note it asked for coarse, not precise." },
  ];
  EHE.register("appperm", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "App-store review desk", "You vet apps before they reach the store. For each one, does the permission list match what the app actually does? <b>Approve</b> or <b>Reject</b>.");
    let i = 0, score = 0; const log = [];
    const card = h("div", { class: "rg-panel" });
    const prog = h("div", { class: "rg-gauge" }, h("span", { style: { width: "0%", background: "#4d7c98" } }));
    el.append(prog, card);
    function show() {
      prog.firstChild.style.width = (i / APPS.length) * 100 + "%";
      card.innerHTML = "";
      if (i >= APPS.length) return end();
      const a = APPS[i];
      card.append(h("div", { class: "rg-phone" },
        h("div", { class: "rg-phone__app" }, h("span", { text: a.icon }), h("div", null, h("b", { text: a.name }), h("div", { style: { fontSize: ".64rem", opacity: .7 }, text: a.cat }))),
        h("div", { style: { fontSize: ".7rem", fontWeight: 700 }, text: "Requests these permissions:" }),
        h("ul", null, a.want.map((w) => h("li", { text: w })))),
        h("div", { class: "rg-controls" },
          h("button", { class: "md-button md-button--primary", text: "✓ Approve", onclick: () => decide(false) }),
          h("button", { class: "md-button", text: "Reject (over-permissioned)", onclick: () => decide(true) })));
    }
    function decide(rej) {
      const a = APPS[i]; const ok = rej === a.bad; if (ok) score++;
      log.push({ a, ok }); EHE.toast(ok ? "Good call" : "Miss: " + a.why, ok ? "win" : "bad"); i++; show();
    }
    function end() {
      card.innerHTML = "";
      card.append(h("div", { class: "rg-end " + (score >= 7 ? "win" : "lose") }, h("div", { class: "rg-end__big", text: "Review score: " + score + "/" + APPS.length })),
        h("table", { class: "rg-table" }, log.map((l) => h("tr", null, h("td", { text: l.ok ? "✓" : "✗" }), h("td", { text: l.a.name }), h("td", { text: l.a.why })))),
        h("button", { class: "md-button", text: "↺ Replay", onclick: () => { i = 0; score = 0; log.length = 0; show(); } }));
      if (score >= 7) EHE.complete(id, 80, "App permission desk");
      if (score === APPS.length) EHE.flagReveal(card, "secret-flashlights-dont-need-sms");
    }
    show();
  });

  /* ======================= IoT BOTNET HARDENING ======================= */
  const DEVS = [
    { name: "IP Camera", icon: "camera", cred: "admin/admin", telnet: true },
    { name: "DVR", icon: "box", cred: "root/12345", telnet: true },
    { name: "Home Router", icon: "router", cred: "admin/admin", telnet: true },
    { name: "Smart TV", icon: "tv", cred: "admin/admin", telnet: false },
    { name: "Baby Monitor", icon: "camera", cred: "user/user", telnet: true },
    { name: "Smart Bulb", icon: "bulb", cred: "root/root", telnet: true },
    { name: "Door Lock", icon: "lock", cred: "admin/0000", telnet: false },
    { name: "Thermostat", icon: "tank", cred: "admin/admin", telnet: true },
  ];
  EHE.register("botnet", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Stop the Mirai-style botnet", "A scanner is sweeping the internet trying <b>default credentials</b> over Telnet (port 23), just like Mirai (2016). Harden each device, then start the scan. Any device still on defaults with Telnet open gets recruited.");
    const obj = EHE.objectives(el, [
      { id: "watch", t: "Run the scan once with nothing hardened, watch the botnet grow" },
      { id: "zero", t: "Harden the devices so zero of them are recruited" },
    ], () => EHE.complete(id, 90, "IoT botnet defense"));
    const state = DEVS.map((d) => ({ ...d, pwChanged: false, telnetOff: false, bot: false }));
    const grid = h("div", { class: "rg-devices" });
    const counter = h("div", { class: "rg-stat" });
    const cells = [];
    function draw() {
      grid.innerHTML = ""; cells.length = 0;
      state.forEach((d, i) => {
        const safe = d.pwChanged && (d.telnetOff || !d.telnet);
        const cell = h("div", { class: "rg-dev" + (d.bot ? " bot" : safe ? " hard" : "") },
          h("div", { class: "rg-dev__top" }, EHE.iconBox(d.icon), h("span", { text: d.name }), h("span", { style: { marginLeft: "auto", fontSize: "1rem" }, text: d.bot ? "in the botnet" : safe ? "safe" : "" })),
          h("div", { style: { fontSize: ".62rem", opacity: .75 }, text: d.bot ? "RECRUITED" : "login: " + (d.pwChanged ? "••••• (changed)" : d.cred) }),
          h("label", null, h("input", { type: "checkbox", checked: d.pwChanged, onchange: (e) => { d.pwChanged = e.target.checked; draw(); } }), "Change default password"),
          d.telnet ? h("label", null, h("input", { type: "checkbox", checked: d.telnetOff, onchange: (e) => { d.telnetOff = e.target.checked; draw(); } }), "Disable Telnet (port 23)") : h("div", { style: { fontSize: ".6rem", opacity: .6 }, text: "(no Telnet service)" }));
        grid.appendChild(cell); cells.push(cell);
      });
      const bots = state.filter((d) => d.bot).length;
      counter.innerHTML = "";
      counter.append(h("div", null, h("b", { text: bots, style: { color: bots ? "#d64f38" : "#4a9973" } }), h("small", { text: "devices in the botnet" })),
        h("div", null, h("b", { text: state.filter((d) => d.pwChanged && (d.telnetOff || !d.telnet)).length + "/" + state.length }), h("small", { text: "hardened" })));
    }
    let scanning = false;
    async function scan() {
      if (scanning) return; scanning = true;
      const lock = (on) => el.querySelectorAll(".rg-controls button").forEach((b) => (b.disabled = on));
      lock(true);
      state.forEach((d) => (d.bot = false)); draw();
      let recruited = 0;
      for (let i = 0; i < state.length; i++) {
        cells[i].classList.add("probe"); await EHE.sleep(260); cells[i].classList.remove("probe");
        const d = state[i];
        const vuln = !d.pwChanged && d.telnet && !d.telnetOff;
        if (vuln) { d.bot = true; recruited++; }
        draw();
        await EHE.sleep(120);
      }
      scanning = false; lock(false);
      obj.hit("watch");
      if (recruited === 0) { obj.hit("zero"); if (!el.querySelector(".rg-flag")) EHE.flagReveal(el, "secret-change-the-default-password"); EHE.toast("Botnet denied, 0 recruits!", "win"); }
      else EHE.toast(recruited + " devices recruited into the botnet", "bad");
    }
    el.append(grid, counter, h("div", { class: "rg-controls" },
      h("button", { class: "md-button md-button--primary", text: "Start scanner", onclick: scan }),
      h("button", { class: "md-button", text: "Harden all", onclick: () => { state.forEach((d) => { d.pwChanged = true; d.telnetOff = true; }); draw(); } }),
      h("button", { class: "md-button", text: "↺ Reset", onclick: () => { state.forEach((d) => { d.pwChanged = false; d.telnetOff = false; d.bot = false; }); draw(); } })),
      h("p", { html: "<small>Mirai spread by trying a short list of factory default logins over Telnet. The fix the book stresses: change default credentials and disable Telnet; also segment IoT behind a firewall and keep firmware updated.</small>" }), obj.el);
    draw();
  });

  /* ======================= CLOUD CONSOLE AUDIT ======================= */
  const CLOUD = {
    Storage: [
      { t: "Bucket 'kopinusa-backups', access: Public (all users can read)", bad: true, fix: "Make it private; grant access only to the specific roles that need it.", flag: true },
      { t: "Bucket 'kopinusa-web-assets', access: Public (static website images)", bad: false, note: "Intentionally public static assets are fine." },
      { t: "Bucket 'kopinusa-db-dumps', encryption at rest: Off", bad: true, fix: "Enable server-side encryption; database dumps must be encrypted at rest." },
    ],
    Network: [
      { t: "Security group 'sg-web', inbound SSH (22) from 0.0.0.0/0", bad: true, fix: "Restrict SSH to the VPN/bastion CIDR, never the whole internet." },
      { t: "Security group 'sg-web', inbound HTTPS (443) from 0.0.0.0/0", bad: false, note: "A public web server is supposed to accept 443 from anywhere." },
      { t: "Security group 'sg-db', inbound 3306 from 0.0.0.0/0", bad: true, fix: "The database should only accept connections from the app tier's security group, not the internet." },
    ],
    IAM: [
      { t: "Root/owner account, MFA: Disabled", bad: true, fix: "Enable MFA on the root account immediately; it is the keys to the kingdom." },
      { t: "User 'ci-deploy', policy: AdministratorAccess (*:*)", bad: true, fix: "Apply least privilege: grant only the deploy actions the pipeline needs." },
      { t: "User 'intern-readonly', policy: ReadOnlyAccess", bad: false, note: "A scoped read-only role is good practice." },
      { t: "Access key AKIA… 'app-key', last rotated: 1,040 days ago", bad: true, fix: "Rotate long-lived keys regularly; prefer short-lived role credentials." },
    ],
    Logging: [
      { t: "Audit logging (CloudTrail-equivalent): Disabled", bad: true, fix: "Turn on audit logging so actions are recorded for incident response." },
      { t: "Log bucket, versioning + object-lock: On", bad: false, note: "Immutable logs are exactly what you want." },
    ],
    Secrets: [
      { t: "Repo scan: AWS secret key hard-coded in app/config.js", bad: true, fix: "Remove secrets from code; use a secrets manager and rotate the leaked key." },
      { t: "Database password stored in the managed secrets manager", bad: false, note: "Correct place for a secret." },
    ],
  };
  EHE.register("cloudaudit", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Cloud console security audit", "Walk the console sections. Click every setting that is a <b>misconfiguration</b> (the #1 cloud risk category), then submit. Don't flag the safe ones.");
    const obj = { pass: false };
    const flagged = new Set();
    const nav = h("div", { class: "rg-console__nav" });
    const main = h("div", { class: "rg-console__main" });
    const sections = Object.keys(CLOUD);
    let cur = sections[0];
    sections.forEach((sname) => { const d = h("div", { class: sname === cur ? "on" : "", text: sname, onclick: () => { cur = sname; drawNav(); drawMain(); } }); nav.appendChild(d); });
    function drawNav() { [...nav.children].forEach((c) => c.classList.toggle("on", c.textContent === cur)); }
    let gid = 0; const gidMap = new Map();
    CLOUD[Object.keys(CLOUD)[0]]; Object.values(CLOUD).flat().forEach((it) => gidMap.set(it, gid++));
    function drawMain() {
      main.innerHTML = "";
      main.append(h("h5", { text: cur }));
      CLOUD[cur].forEach((it) => {
        const g = gidMap.get(it);
        const line = h("div", { class: "rg-dline" + (flagged.has(g) ? " flagged" : ""), html: "<span class='rg-dline__n'>" + (flagged.has(g) ? "●" : "▸") + "</span><span>" + EHE.esc(it.t) + "</span>" });
        line.onclick = () => { if (flagged.has(g)) flagged.delete(g); else flagged.add(g); drawMain(); };
        main.appendChild(line);
      });
      const n = CLOUD[cur].length, picked = CLOUD[cur].filter((it) => flagged.has(gidMap.get(it))).length;
      main.appendChild(h("div", { style: { fontSize: ".66rem", opacity: .7, marginTop: ".4rem" }, text: picked + " flagged in this section · click an item to flag/unflag" }));
    }
    el.append(h("div", { class: "rg-console" }, nav, main), h("div", { class: "rg-controls" }, h("button", { class: "md-button md-button--primary", text: "Submit audit report", onclick: check })));
    function check() {
      let tp = 0, fp = 0, fn = 0; const detail = [];
      Object.values(CLOUD).flat().forEach((it) => {
        const g = gidMap.get(it), picked = flagged.has(g);
        if (it.bad && picked) { tp++; detail.push("✓ " + it.t + ": " + it.fix); }
        else if (it.bad && !picked) { fn++; detail.push("✗ missed: " + it.t + ": " + it.fix); }
        else if (!it.bad && picked) { fp++; detail.push("false alarm: " + it.t + ": " + it.note); }
      });
      const totalBad = Object.values(CLOUD).flat().filter((it) => it.bad).length;
      const perfect = tp === totalBad && fp === 0;
      const r = EHE.result(el, perfect, "<b>" + tp + "/" + totalBad + "</b> misconfigurations found, " + fp + " false alarm(s)." + (perfect ? " Clean audit!" : "") + "<ul>" + detail.map((d) => "<li>" + d + "</li>").join("") + "</ul>");
      if (perfect && !obj.pass) { obj.pass = true; EHE.complete(id, 110, "Cloud audit"); EHE.flagReveal(r, "secret-public-bucket-private-data"); }
    }
    drawMain();
  });

  /* ======================= DOCKERFILE AUDIT ======================= */
  const DOCKER = [
    { t: "FROM node:18", bad: false, note: "Pinned-ish base image; fine (pinning the digest is even better)." },
    { t: "RUN apt-get update && apt-get install -y curl", bad: false, note: "Normal build step." },
    { t: "ENV DB_PASSWORD=Pr0d!DbPass2026", bad: true, why: "Secret baked into an image layer, anyone who pulls the image can read it. Use runtime secrets / a secrets manager." },
    { t: "COPY . .", bad: false, note: "Common; a .dockerignore should exclude secrets, but the line itself isn't the flaw." },
    { t: "USER root", bad: true, why: "Running the container as root means a container escape = host root. Create and switch to a non-root user." },
    { t: "EXPOSE 3000", bad: false, note: "Just documents a port." },
    { t: "VOLUME /var/run/docker.sock:/var/run/docker.sock", bad: true, why: "Mounting the Docker socket gives the container full control of the host's Docker daemon, effectively host root. Never do this for untrusted workloads." },
    { t: "--privileged (in the run command)", bad: true, why: "Privileged mode drops almost all isolation (capabilities, devices). Avoid it; add only the specific capabilities needed." },
    { t: "HEALTHCHECK CMD curl -f http://localhost:3000/ || exit 1", bad: false, note: "A healthcheck is good practice." },
    { t: "CMD [\"node\", \"server.js\"]", bad: false, note: "Standard entrypoint." },
  ];
  EHE.register("dockeraudit", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Container security review", "Here is a Dockerfile (plus a couple of run-time flags). Click every line that is a <b>container security problem</b>, then submit. Leave the safe lines alone.");
    const obj = { pass: false };
    const flagged = new Set();
    const box = h("div", { class: "rg-panel rg-log" });
    DOCKER.forEach((d, i) => {
      const line = h("div", { class: "rg-dline", html: "<span class='rg-dline__n'>" + (i + 1) + "</span><span>" + EHE.esc(d.t) + "</span>" });
      line.onclick = () => { if (flagged.has(i)) { flagged.delete(i); line.classList.remove("flagged"); } else { flagged.add(i); line.classList.add("flagged"); } };
      box.appendChild(line);
    });
    el.append(box, h("div", { class: "rg-controls" }, h("button", { class: "md-button md-button--primary", text: "Submit review", onclick: check })));
    function check() {
      let tp = 0, fp = 0; const detail = [];
      const rows = box.querySelectorAll(".rg-dline");
      DOCKER.forEach((d, i) => {
        rows[i].classList.remove("right", "wrong");
        if (d.bad && flagged.has(i)) { tp++; rows[i].classList.add("right"); rows[i].title = d.why; detail.push("✓ " + d.t + ": " + d.why); }
        else if (d.bad && !flagged.has(i)) { detail.push("✗ missed: " + d.t + ": " + d.why); }
        else if (!d.bad && flagged.has(i)) { fp++; rows[i].classList.add("wrong"); rows[i].title = d.note; detail.push("false alarm: " + d.t + ": " + d.note); }
      });
      const totalBad = DOCKER.filter((d) => d.bad).length;
      const perfect = tp === totalBad && fp === 0;
      const r = EHE.result(el, perfect, "<b>" + tp + "/" + totalBad + "</b> issues found, " + fp + " false alarm(s)." + (perfect ? " Hardened!" : "") + "<ul>" + detail.map((d) => "<li>" + d + "</li>").join("") + "</ul>");
      if (perfect && !obj.pass) { obj.pass = true; EHE.complete(id, 100, "Docker audit"); EHE.flagReveal(r, "secret-never-mount-the-docker-socket"); }
    }
  });
})();
