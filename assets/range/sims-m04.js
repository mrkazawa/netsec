/* Module 04 simulations: OSINT recon terminal, Nmap simulator, covering-tracks log hunt */
(function () {
  "use strict";
  const EHE = window.EHE, h = EHE.h, s = EHE.svg;

  function hints(el, term, list) {
    el.appendChild(h("div", { class: "rg-hints" }, h("small", { text: "Try: " }), list.map((c) => h("button", { text: c, onclick: () => term.type(c) }))));
  }

  /* ======================= RECON ======================= */
  const DOM = "kopinusa.example";
  EHE.register("recon", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "OSINT recon: PT Kopi Nusantara", "You were hired with a signed contract to footprint <code>" + DOM + "</code>. Gather intel passively first, then a little actively. Type <code>help</code>.");
    const obj = EHE.objectives(el, [
      { id: "whois", t: "Find the registrar and name servers (whois)" },
      { id: "mx", t: "Find the mail server (MX record)" },
      { id: "axfr", t: "Enumerate hidden subdomains with a DNS zone transfer" },
      { id: "fmt", t: "Learn the employee e-mail address format" },
      { id: "dork", t: "Locate an exposed login portal with a Google dork" },
    ], () => EHE.complete(id, 100, "OSINT recon"));
    const rec = {
      A: ["kopinusa.example.        300 IN A     203.0.113.10"],
      AAAA: ["kopinusa.example.        300 IN AAAA  2001:db8:10::10"],
      MX: ["kopinusa.example.        300 IN MX 10 mail.kopinusa.example."],
      NS: ["kopinusa.example.        86400 IN NS  ns1.kopinusa.example.", "kopinusa.example.        86400 IN NS  ns2.kopinusa.example."],
      SOA: ["kopinusa.example.        3600 IN SOA ns1.kopinusa.example. hostmaster.kopinusa.example. 2026112001 7200 3600 1209600 300"],
      TXT: ['kopinusa.example.        300 IN TXT "v=spf1 mx include:_spf.mailhost.example -all"', 'kopinusa.example.        300 IN TXT "dev-note=remove-before-prod secret-txt-records-talk-too-much"'],
      CNAME: ["www.kopinusa.example.    300 IN CNAME kopinusa.example."],
    };
    let seenTxt = false;
    const cmds = {
      whois: { help: "whois <domain>   registration info (TCP 43)", run: (a, t) => {
        if (!a[0]) return t.print("usage: whois <domain>", "err");
        if (a[0].replace(/^www\./, "") !== DOM) return t.print("No match for \"" + a[0] + "\" in this lab.", "warn");
        t.slow(["Domain Name: KOPINUSA.EXAMPLE", "Registrar: Nusantara Names Registrar Ltd.", "Creation Date: 2014-03-02T08:11:00Z", "Registry Expiry Date: 2027-03-02T08:11:00Z",
          "Registrant Organization: PT Kopi Nusantara", "Registrant City: Surabaya", "Admin Email: it-admin@kopinusa.example", "Admin Phone: +62.31.5550123",
          "Name Server: NS1.KOPINUSA.EXAMPLE", "Name Server: NS2.KOPINUSA.EXAMPLE", "Domain Status: clientTransferProhibited", "NetRange: 203.0.113.0 - 203.0.113.255"], 60);
        obj.hit("whois");
      } },
      nslookup: { help: "nslookup [-type=X] <domain>", run: (a, t) => {
        let type = "A", d = null;
        a.forEach((x) => { if (/^-type=/i.test(x)) type = x.split("=")[1].toUpperCase(); else d = x; });
        if (!d) return t.print("usage: nslookup -type=MX " + DOM, "err");
        lookup(t, d, type);
      } },
      dig: { help: "dig [@server] <domain> [TYPE|AXFR]", run: (a, t) => {
        const server = (a.find((x) => x.startsWith("@")) || "").slice(1);
        const rest = a.filter((x) => !x.startsWith("@") && !x.startsWith("+"));
        const d = rest[0], type = (rest[1] || "A").toUpperCase();
        if (!d) return t.print("usage: dig " + DOM + " MX   |   dig axfr @ns1." + DOM + " " + DOM, "err");
        if (d.toLowerCase() === "axfr") return axfr(t, server, rest[1]);
        if (type === "AXFR") return axfr(t, server, d);
        lookup(t, d, type);
      } },
      search: { help: "search <google dork>   e.g. search site:" + DOM + " filetype:pdf", run: (a, t, line) => dork(t, line.replace(/^search\s+/, "")) },
      wayback: { help: "wayback <domain>   archived snapshots (archive.org)", run: (a, t) => {
        if (!a[0] || !a[0].includes(DOM)) return t.print("usage: wayback " + DOM, "err");
        t.slow(["Snapshots for " + DOM + ": 2016 (14) · 2019 (31) · 2023 (8)", "", "[2019-08-14] /about/team.html, 'Meet our team'",
          "   Rina Wijaya. Head of IT        rina.wijaya@kopinusa.example", "   Budi Santoso. Network Admin   budi.santoso@kopinusa.example",
          "   Sari Utami. Finance Manager    sari.utami@kopinusa.example", "(this page was removed from the live site in 2021, but the archive remembers)"], 70);
        obj.hit("fmt");
      } },
      harvest: { help: "harvest <domain>   collect e-mails/hosts from public sources", run: (a, t) => {
        if (!a[0] || !a[0].includes(DOM)) return t.print("usage: harvest " + DOM, "err");
        t.slow(["[*] Searching public sources for " + DOM + " ...", "[+] Emails found: 4", "    it-admin@kopinusa.example", "    rina.wijaya@kopinusa.example",
          "    budi.santoso@kopinusa.example", "    careers@kopinusa.example", "[+] Hosts found: 3", "    www.kopinusa.example : 203.0.113.10", "    mail.kopinusa.example : 203.0.113.25", "    portal.kopinusa.example : 203.0.113.40"], 80);
        obj.hit("fmt");
      } },
      sherlock: { help: "sherlock <username>   find a username across social sites", run: (a, t) => {
        if (!a[0]) return t.print("usage: sherlock budi_santoso", "err");
        const u = a[0];
        if (/budi/i.test(u)) t.slow(["[*] Checking username " + u + " on 400+ sites", "[+] GitHub: https://github.example/" + u + "  (repo: kopinusa-net-scripts, 'router backup cron')",
          "[+] LinkedIn: https://linkedin.example/in/" + u + "  ('Network Admin at PT Kopi Nusantara, Cisco & FortiGate')", "[+] Instagram: https://instagram.example/" + u, "[*] 3 results"], 80);
        else t.print("[*] No accounts found for " + u + " (try a staff member's name)", "warn");
      } },
    };
    function lookup(t, d, type) {
      d = d.toLowerCase().replace(/\.$/, "");
      if (!d.endsWith(DOM)) return t.print(";; NXDOMAIN, only " + DOM + " exists in this lab", "warn");
      if (d !== DOM && d !== "www." + DOM) {
        const sub = { "mail": "203.0.113.25", "portal": "203.0.113.40", "vpn": "203.0.113.41", "dev": "203.0.113.77", "jenkins-staging": "203.0.113.78" }[d.split(".")[0]];
        return t.print(sub ? d + ".   300 IN A " + sub : ";; NXDOMAIN " + d, sub ? "ok" : "warn");
      }
      if (type === "ANY") { Object.values(rec).flat().forEach((r) => t.print(r)); seenTxt = true; obj.hit("mx"); return; }
      const r = rec[type];
      if (!r) return t.print(";; no " + type + " records", "warn");
      r.forEach((x) => t.print(x, "ok"));
      if (type === "MX") obj.hit("mx");
      if (type === "TXT") seenTxt = true;
      if (seenTxt && !flagShown) { flagShown = true; EHE.toast("Something hides in that TXT record…", "win"); }
    }
    let flagShown = false;
    function axfr(t, server, d) {
      if (!d || !d.includes(DOM)) return t.print("usage: dig axfr @ns1." + DOM + " " + DOM, "err");
      if (!server) return t.print(";; specify the authoritative server, e.g. @ns1." + DOM + " (find it with whois or NS lookup)", "warn");
      if (!server.includes("ns1")) return t.print("; Transfer failed. (" + server + " refuses AXFR, correctly configured!)", "warn");
      t.slow(["; <<>> DiG <<>> axfr @" + server + " " + DOM, ";; Zone transfer ALLOWED, ns1 is misconfigured!", rec.SOA[0], ...rec.NS, rec.A[0], rec.MX[0],
        "www.kopinusa.example.            300 IN CNAME kopinusa.example.", "mail.kopinusa.example.           300 IN A 203.0.113.25", "portal.kopinusa.example.         300 IN A 203.0.113.40",
        "vpn.kopinusa.example.            300 IN A 203.0.113.41", "dev.kopinusa.example.            300 IN A 203.0.113.77", "jenkins-staging.kopinusa.example. 300 IN A 203.0.113.78",
        "intranet.kopinusa.example.       300 IN A 10.20.0.5   <- internal IP leaked!", ";; XFR size: 14 records"], 55);
      obj.hit("axfr");
    }
    function dork(t, q) {
      const ql = q.toLowerCase();
      if (!ql.trim()) return t.print("usage: search site:" + DOM + " inurl:login", "err");
      if (/:\s/.test(q)) t.print("Tip: no space between operator and term (site:x, not site: x)", "warn");
      const res = [];
      if (ql.includes("site:" + DOM) || ql.includes("site:portal." + DOM)) {
        if (ql.includes("inurl:login") || ql.includes("intitle:login") || ql.includes("inurl:portal")) res.push(["portal.kopinusa.example/login", "Kopi Nusantara Staff Portal. Login (Outlook Web, HR, payroll)"]);
        if (ql.includes("filetype:pdf") || ql.includes("ext:pdf")) res.push(["kopinusa.example/docs/employee_handbook_2024.pdf", "Employee Handbook 2024. Author: rina.wijaya · VPN: use FortiClient to vpn.kopinusa.example"]);
        if (ql.includes("intitle:\"index of\"") || ql.includes("intitle:index")) res.push(["kopinusa.example/backup/", "Index of /backup, db_2023-12-01.sql.gz, site_old.zip"]);
        if (ql.includes("filetype:xls") || ql.includes("filetype:xlsx")) res.push(["kopinusa.example/files/supplier_prices.xlsx", "Supplier price list (internal)"]);
        if (!res.length) res.push(["kopinusa.example", "PT Kopi Nusantara. Premium Indonesian coffee since 2014"], ["kopinusa.example/careers", "Careers, we're hiring a Junior SysAdmin (Windows Server, RDP, FortiGate)"]);
      } else res.push(["(no lab results)", "Scope your dork to the target, e.g. site:" + DOM]);
      t.print("Results for: " + q, "hl");
      res.forEach(([u, d]) => { t.print("  ▸ " + u, "ok"); t.print("    " + d); });
      if (res.some((r) => r[0].includes("/login"))) obj.hit("dork");
    }
    const term = new EHE.Terminal(el, { prompt: "recon@kali:~$ ", title: "recon, " + DOM, banner: "Authorized engagement #KN-2026-07 · scope: " + DOM + " · type 'help'", commands: cmds });
    hints(el, term, ["whois " + DOM, "nslookup -type=MX " + DOM, "dig " + DOM + " TXT", "dig axfr @ns1." + DOM + " " + DOM, "wayback " + DOM, "search site:" + DOM + " inurl:login", "sherlock budi_santoso"]);
    el.appendChild(obj.el);
  });

  /* ======================= NMAP ======================= */
  const HOSTS = {
    "10.10.10.1": { name: "gw.lab", mac: "00:1A:2B:00:00:01 (Cisco)", os: "Linux 4.x (embedded router)", ttl: 64,
      tcp: { 53: ["domain", "dnsmasq 2.89"], 80: ["http", "lighttpd 1.4.59 (router admin)"] }, udp: { 53: ["domain", "dnsmasq 2.89"], 67: ["dhcps", ""] } },
    "10.10.10.10": { name: "web01.lab", mac: "52:54:00:AA:10:10 (QEMU)", os: "Linux 5.15 - 6.2 (Ubuntu)", ttl: 64,
      tcp: { 22: ["ssh", "OpenSSH 8.9p1 Ubuntu 3ubuntu0.10"], 80: ["http", "Apache httpd 2.4.52"], 443: ["https", "Apache httpd 2.4.52 (SSL)"] }, filtered: [3306], udp: {} },
    "10.10.10.20": { name: "fs01.lab", mac: "00:15:5D:20:20:20 (Microsoft Hyper-V)", os: "Microsoft Windows Server 2019", ttl: 128, windows: true,
      tcp: { 135: ["msrpc", "Microsoft Windows RPC"], 139: ["netbios-ssn", "Microsoft Windows netbios-ssn"], 445: ["microsoft-ds", "Windows Server 2019 SMB"], 3389: ["ms-wbt-server", "Microsoft Terminal Services (RDP)"] },
      udp: { 137: ["netbios-ns", "Microsoft Windows netbios-ns"] } },
    "10.10.10.30": { name: "printer.lab", mac: "3C:D9:2B:30:30:30 (HP)", os: "HP embedded (JetDirect)", ttl: 64, tcp: { 80: ["http", "HP HTTP Server 2.0"], 9100: ["jetdirect", ""] }, udp: { 161: ["snmp", "SNMPv1 server; community: public"] } },
    "10.10.10.42": { name: "dev42.lab", mac: "08:00:27:42:42:42 (VirtualBox)", os: "Linux 3.2 - 4.9 (old Debian)", ttl: 64,
      tcp: { 21: ["ftp", "vsftpd 3.0.3, banner: 220 (vsFTPd 3.0.3) secret-banners-leak-versions"], 8080: ["http-proxy", "Jetty 9.4 (Jenkins 2.150)"] }, udp: { 161: ["snmp", "net-snmp; community: public"] } },
  };
  const COMMON = [21, 22, 23, 25, 53, 80, 110, 135, 139, 143, 443, 445, 3306, 3389, 8080, 9100];
  const UCOMMON = [53, 67, 123, 137, 161, 500];
  function ipRange(target) {
    let m;
    if ((m = target.match(/^10\.10\.10\.(\d+)$/))) return [target];
    if (/^10\.10\.10\.0\/24$/.test(target) || target === "10.10.10.*") return Array.from({ length: 254 }, (_, i) => "10.10.10." + (i + 1));
    if ((m = target.match(/^10\.10\.10\.(\d+)-(\d+)$/))) { const a = +m[1], b = +m[2]; return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => "10.10.10." + (a + i)); }
    return null;
  }
  function parsePorts(spec, udp) {
    if (!spec) return udp ? UCOMMON : COMMON;
    if (spec === "-") return "all";
    const out = [];
    spec.split(",").forEach((p) => { const m = p.match(/^(\d+)-(\d+)$/); if (m) { for (let x = +m[1]; x <= +m[2] && out.length < 70000; x++) out.push(x); } else if (/^\d+$/.test(p)) out.push(+p); });
    return out;
  }
  EHE.register("nmap", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Nmap simulator · lab subnet 10.10.10.0/24", "Scan an isolated, imaginary lab network. Watch the packets each scan type sends. Type <code>help</code> or click a suggestion.");
    const obj = EHE.objectives(el, [
      { id: "sweep", t: "Ping-sweep the subnet and find the live hosts (-sn)" },
      { id: "syn", t: "Run a half-open SYN scan (-sS) and find an open port" },
      { id: "rdp", t: "Find the host exposing RDP on port 3389" },
      { id: "ver", t: "Grab service versions with -sV" },
      { id: "os", t: "Fingerprint an operating system with -O" },
      { id: "udp", t: "Find an SNMP service with a UDP scan (-sU)" },
    ], () => EHE.complete(id, 120, "Nmap simulator"));

    // packet animation panel
    const W = 760, H = 150;
    const svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "rg-flow__svg" });
    const pk = s("g");
    const mkNode = (x, icon, label) => { const g = s("g", { transform: "translate(" + x + ",62)" }); g.append(s("circle", { r: 28, class: "rg-flow__disc" }), EHE.icon(icon, 42), s("text", { class: "rg-flow__label", y: 48, "text-anchor": "middle" }, label)); return g; };
    const tgtLabel = mkNode(660, "server", "target");
    svg.append(s("line", { x1: 100, y1: 62, x2: 660, y2: 62, class: "rg-flow__link" }), mkNode(100, "laptop", "you (10.10.10.99)"), tgtLabel, pk);
    const pcap = h("div", { class: "rg-flow__cap", html: "Packets of your last scan are animated here." });
    async function packet(dirRight, label, color) {
      const g = s("g", { class: "rg-pkt" });
      const w = label.length * 7.5 + 18;
      g.append(s("rect", { x: -w / 2, y: -12, width: w, height: 24, rx: 12, fill: EHE.COLORS[color] || color }), s("text", { y: 4, "text-anchor": "middle", class: "rg-pkt__txt" }, label));
      pk.appendChild(g);
      const x0 = dirRight ? 140 : 620, x1 = dirRight ? 620 : 140, t0 = performance.now(), dur = 700;
      await new Promise((res) => (function tick(now) {
        const t = Math.min(1, (now - t0) / dur);
        g.setAttribute("transform", "translate(" + (x0 + (x1 - x0) * t) + "," + (dirRight ? 42 : 84) + ")");
        if (t < 1) requestAnimationFrame(tick); else res();
      })(t0));
      setTimeout(() => g.remove(), 900);
    }
    let animQ = Promise.resolve();
    function animate(seq, caption, tgt) {
      animQ = animQ.then(async () => {
        tgtLabel.querySelector(".rg-flow__label").textContent = tgt;
        pcap.innerHTML = caption;
        for (const [r, l, c] of seq) { await packet(r, l, c); await EHE.sleep(120); }
        await EHE.sleep(300);
      });
    }

    const term = new EHE.Terminal(el, {
      prompt: "root@kali:~# ", title: "nmap lab, 10.10.10.0/24 (simulated)", banner: "Nmap simulator · lab subnet 10.10.10.0/24 · try: nmap -sn 10.10.10.0/24",
      commands: {
        nmap: { help: "nmap [-sn|-sS|-sT|-sU|-sX|-sF|-sN] [-sV] [-O] [-A] [-p ports] <target>", run: (a, t) => nmap(a, t) },
        ping: { help: "ping <ip>", run: (a, t) => { const ho = HOSTS[a[0]]; t.print(ho ? "64 bytes from " + a[0] + ": icmp_seq=1 ttl=" + ho.ttl + " time=0.42 ms" : "Request timeout for " + a[0], ho ? "ok" : "warn"); } },
      },
    });
    el.appendChild(h("div", { class: "rg-flow", style: { marginTop: ".6rem" } }, svg));
    el.appendChild(pcap);
    hints(el, term, ["nmap -sn 10.10.10.0/24", "nmap -sS 10.10.10.10", "nmap -sS -p 3389 10.10.10.1-50", "nmap -sT -p 22,80 10.10.10.10", "nmap -sV 10.10.10.42", "nmap -O 10.10.10.20", "nmap -sU 10.10.10.30", "nmap -sX 10.10.10.10"]);
    el.appendChild(obj.el);

    async function nmap(a, t) {
      const o = { scan: null, sV: false, O: false, ports: null };
      let target = null;
      for (let i = 0; i < a.length; i++) {
        const x = a[i];
        if (/^-s[nSTUXFN]$/.test(x)) o.scan = x.slice(2);
        else if (x === "-sV") o.sV = true;
        else if (x === "-O") o.O = true;
        else if (x === "-A") { o.sV = true; o.O = true; }
        else if (x === "-p") o.ports = a[++i];
        else if (/^-p\S/.test(x)) o.ports = x.slice(2);
        else if (/^-(v|vv|Pn|T[0-5]|PE|PR|PS|PU|PO|n)$/.test(x)) { /* accepted, no effect */ }
        else if (x.startsWith("-")) return t.print("nmap: unrecognized option " + x + " (this simulator supports -sn -sS -sT -sU -sX -sF -sN -sV -O -A -p)", "err");
        else target = x;
      }
      if (!target) return t.print("usage: nmap -sS 10.10.10.10   (see 'help')", "err");
      const ips = ipRange(target);
      if (!ips) return t.print("Out of scope! Only 10.10.10.0/24 is authorized in this engagement. ", "err");
      const live = ips.filter((ip) => HOSTS[ip]);
      const lines = ["Starting Nmap 7.95 ( https://nmap.org ) at 2026-12-11 09:00 WIB"];
      if (o.scan === "n") {
        live.forEach((ip) => lines.push("Nmap scan report for " + HOSTS[ip].name + " (" + ip + ")", "Host is up (0.00042s latency).", "MAC Address: " + HOSTS[ip].mac));
        lines.push("Nmap done: " + ips.length + " IP address" + (ips.length > 1 ? "es" : "") + " (" + live.length + " host" + (live.length === 1 ? "" : "s") + " up) scanned in " + (ips.length * 0.012 + 1.1).toFixed(2) + " seconds");
        await t.slow(lines, 45);
        if (ips.length > 10 && live.length) obj.hit("sweep");
        animate([[true, "ICMP echo", "blue"], [false, "echo reply", "green"]], "<b>Host discovery (-sn):</b> no port scan, just \"are you alive?\". On a local subnet Nmap actually uses ARP requests (-PR); remotely, ICMP echo (-PE), TCP SYN/ACK pings and more.", live[0] || target);
        return;
      }
      const scan = o.scan || "S";
      const udp = scan === "U";
      const portsSpec = parsePorts(o.ports, udp);
      for (const ip of live) {
        const ho = HOSTS[ip];
        const table = udp ? ho.udp : ho.tcp;
        let ports = portsSpec === "all" ? Object.keys(table).map(Number).concat(ho.filtered || []) : portsSpec;
        lines.push("", "Nmap scan report for " + ho.name + " (" + ip + ")", "Host is up (0.00051s latency).");
        const rows = [];
        let closed = 0;
        const stealthy = ["X", "F", "N"].includes(scan);
        ports.forEach((p) => {
          const svc = table[p];
          if (stealthy) {
            if (ho.windows) { closed++; return; }
            if (svc) rows.push([p + "/tcp", "open|filtered", svc[0], ""]); else closed++;
            return;
          }
          if (svc) rows.push([p + "/" + (udp ? "udp" : "tcp"), "open", svc[0], o.sV ? svc[1] : ""]);
          else if (!udp && ho.filtered && ho.filtered.includes(p)) rows.push([p + "/tcp", "filtered", "mysql", ""]);
          else closed++;
        });
        if (rows.length) {
          if (closed) lines.push("Not shown: " + closed + (udp ? " closed udp ports (port-unreach)" : stealthy && ho.windows ? " closed tcp ports (reset)" : " closed tcp ports (reset)"));
          lines.push({ html: "<b>PORT      STATE         SERVICE" + (o.sV ? "        VERSION" : "") + "</b>" });
          rows.forEach((r) => lines.push({ html: EHE.esc(r[0].padEnd(10) + r[1].padEnd(14) + r[2].padEnd(15) + r[3]).replace(/(EHE\{[^}]+\})/, "<b style='color:#fde68a'>$1</b>"), cls: r[1] === "open" ? "ok" : "warn" }));
        } else lines.push("All " + ports.length + " scanned ports on " + ho.name + " are in ignored states." + (stealthy && ho.windows ? " (Windows answers RST to every Xmas/FIN/NULL probe, so these scans can't tell open from closed here.)" : ""));
        if (o.O) lines.push("MAC Address: " + ho.mac, "OS details: " + ho.os, "Network Distance: 1 hop (TTL " + ho.ttl + ")");
      }
      lines.push("", "Nmap done: " + ips.length + " IP address" + (ips.length > 1 ? "es" : "") + " (" + live.length + " up) scanned in " + (2 + ips.length * 0.05 + (o.sV ? 6 : 0) + (udp ? 9 : 0)).toFixed(2) + " seconds");
      if (!live.length) lines.splice(1, 0, "Note: Host seems down. If it is really up, but blocking our ping probes, try -Pn");
      await t.slow(lines, 35);

      // objectives
      const anyOpen = live.some((ip) => (portsSpec === "all" ? Object.keys(HOSTS[ip].tcp) : portsSpec).some((p) => HOSTS[ip].tcp[p]));
      if (scan === "S" && anyOpen && !o.sV && !o.O) obj.hit("syn");
      if (live.includes("10.10.10.20") && !udp && !["X", "F", "N"].includes(scan) && (portsSpec === "all" || portsSpec.includes(3389))) obj.hit("rdp");
      if (o.sV && live.length && !udp) obj.hit("ver");
      if (o.O && live.length) obj.hit("os");
      if (udp && live.some((ip) => HOSTS[ip].udp[161] && (portsSpec === "all" || portsSpec.includes(161)))) obj.hit("udp");
      if (o.sV && live.includes("10.10.10.42") && (portsSpec === "all" || portsSpec.includes(21))) EHE.toast("Read that FTP banner carefully…", "win");

      // animation for the first live host
      const ip = live[0];
      if (!ip) return;
      const ho = HOSTS[ip];
      const tbl = udp ? ho.udp : ho.tcp;
      const plist = portsSpec === "all" ? Object.keys(tbl).map(Number) : portsSpec;
      const op = plist.find((p) => tbl[p]), cl = plist.find((p) => !tbl[p]);
      const seq = [];
      let cap = "";
      if (scan === "S") {
        if (op) seq.push([true, "SYN :" + op, "blue"], [false, "SYN/ACK", "green"], [true, "RST", "gray"]);
        if (cl) seq.push([true, "SYN :" + cl, "blue"], [false, "RST/ACK", "red"]);
        cap = "<b>Half-open SYN scan (-sS):</b> open port → target answers <b>SYN/ACK</b> and Nmap immediately sends RST, never completing the handshake (stealthier, fewer logs). Closed port → <b>RST</b>.";
      } else if (scan === "T") {
        if (op) seq.push([true, "SYN :" + op, "blue"], [false, "SYN/ACK", "green"], [true, "ACK", "blue"], [true, "RST", "gray"]);
        if (cl) seq.push([true, "SYN :" + cl, "blue"], [false, "RST/ACK", "red"]);
        cap = "<b>TCP connect / full-open scan (-sT):</b> completes the full three-way handshake (SYN, SYN/ACK, ACK) on open ports, reliable but noisy: the connection shows up in the target's logs.";
      } else if (scan === "U") {
        if (op) seq.push([true, "UDP :" + op, "purple"], [false, "UDP reply", "green"]);
        if (cl) seq.push([true, "UDP :" + cl, "purple"], [false, "ICMP unreach", "red"]);
        cap = "<b>UDP scan (-sU):</b> no handshake. A reply means open; ICMP port-unreachable means closed; silence means open|filtered, that's why UDP scans are slow.";
      } else {
        const fl = { X: "FIN+PSH+URG", F: "FIN", N: "(no flags)" }[scan];
        if (op) seq.push([true, fl + " :" + op, "amber"]);
        if (cl) seq.push([true, fl + " :" + cl, "amber"], [false, "RST", "red"]);
        cap = "<b>Inverse TCP flag scan (" + { X: "Xmas", F: "FIN", N: "NULL" }[scan] + "):</b> sends odd flag combinations. Per the TCP RFC a closed port answers RST and an open port stays silent. Windows ignores the RFC and always sends RST.";
      }
      animate(seq, cap, ho.name);
    }
  });

  /* ======================= LOG TAMPER HUNT ======================= */
  const LOG = [
    ["18227", "2026-11-28 01:52:10", "4624", "Logon success: user=rina.wijaya src=10.10.10.51 type=10 (RDP)", 0],
    ["18228", "2026-11-28 01:58:44", "4625", "Logon FAILED: user=administrator src=10.10.10.66 reason=bad password", 0],
    ["18229", "2026-11-28 01:58:45", "4625", "Logon FAILED: user=administrator src=10.10.10.66 reason=bad password", 0],
    ["18230", "2026-11-28 01:58:46", "4625", "Logon FAILED: user=helpdesk02 src=10.10.10.66 reason=bad password", 0],
    ["18231", "2026-11-28 01:58:51", "4624", "Logon success: user=helpdesk02 src=10.10.10.66 type=10 (RDP)", "Successful logon right after a burst of failures from the same IP = password guessing worked."],
    ["18232", "2026-11-28 02:03:17", "4672", "Special privileges assigned to new logon: user=helpdesk02 (SeDebugPrivilege, SeTakeOwnershipPrivilege)", "A help-desk account suddenly holding admin-level privileges = privilege escalation."],
    ["18233", "2026-11-28 02:14:09", "4688", "Process created: C:\\Windows\\System32\\cmd.exe by helpdesk02", 0],
    ["18412", "2026-11-28 04:02:51", "4688", "Process created: C:\\Windows\\explorer.exe by rina.wijaya", "Record numbers jump from 18233 to 18412 and nearly two hours vanish: entries were deleted."],
    ["18413", "2026-11-28 04:03:02", "4720", "A user account was created: sysupdate$ by helpdesk02", "A new, innocent-looking account = a backdoor for maintaining access."],
    ["18414", "2026-11-28 04:03:40", "7045", "Service installed: name=WinDefendUpdate path=C:\\Users\\Public\\svch0st.exe", "Payload disguised with a legit-sounding name, running from a public folder."],
    ["18415", "2026-11-28 04:04:12", "4719", "System audit policy was changed: Logon/Logoff success=disabled failure=disabled", "Auditing switched off (auditpol) so future logons leave no trace."],
    ["18416", "2026-11-28 04:05:00", "4634", "Logoff: user=helpdesk02", 0],
    ["18417", "2026-11-28 07:30:12", "4624", "Logon success: user=sari.utami src=10.10.10.53 type=2 (interactive)", 0],
    ["18418", "2026-11-28 07:41:55", "4688", "Process created: C:\\Program Files\\Microsoft Office\\EXCEL.EXE by sari.utami", 0],
    ["1", "2026-11-28 08:00:03", "1102", "The audit log was cleared. Subject: sysupdate$", "Event 1102, the Security log was wiped, by the brand-new account."],
    ["2", "2026-11-28 08:15:27", "4624", "Logon success: user=budi.santoso src=10.10.10.52 type=10 (RDP)", 0],
  ];
  const CM = [
    ["Forward logs in real time to a separate, hardened log server (e.g. in the DMZ / SIEM)", true],
    ["Store logs in append-only / immutable mode and back them up to unalterable media", true],
    ["Restrict log file permissions with strict ACLs (minimal read/write)", true],
    ["Alert on audit-policy changes (4719) and log clearing (1102)", true],
    ["Let old events be overwritten when the log is full, to save disk space", false],
    ["Give every help-desk account local admin rights so they can read logs", false],
    ["Disable logging on servers that 'aren't critical' to reduce noise", false],
  ];
  EHE.register("logtamper", function (el) {
    const id = el.dataset.id;
    EHE.header(el, "", "Log detective: who covered their tracks?", "This is the Security log of file server <code>fs01</code> the morning after an incident. Click every line that shows an attack step or a tampering trace, then submit.");
    const picked = new Set();
    const box = h("div", { class: "rg-panel rg-log" });
    box.appendChild(h("div", { class: "rg-dline", style: { fontWeight: 800, cursor: "default" }, html: "<span class='rg-dline__n'>#</span><span>Record · Time · EventID · Message</span>" }));
    const rows = LOG.map((r, i) => {
      const d = h("div", { class: "rg-dline", html: "<span class='rg-dline__n'>" + (i + 1) + "</span><span>" + r[0].padStart(5) + "  " + r[1] + "  [" + r[2] + "]  " + EHE.esc(r[3]) + "</span>" });
      d.onclick = () => { if (picked.has(i)) picked.delete(i); else picked.add(i); d.classList.toggle("flagged"); };
      box.appendChild(d); return d;
    });
    const cmBox = h("div", { class: "rg-panel" }, h("h5", { text: "Which countermeasures would have helped? (tick all that apply)" }));
    const cms = EHE.shuffle(CM).map(([t, ok]) => { const c = h("input", { type: "checkbox" }); cmBox.appendChild(h("label", { class: "rg-dev", style: { display: "flex", gap: ".4rem", margin: ".25rem 0", cursor: "pointer" } }, c, t)); return { c, ok, t }; });
    el.append(box, cmBox, h("div", { class: "rg-controls" }, h("button", { class: "md-button md-button--primary", text: "Submit investigation", onclick: check })));
    function check() {
      let tp = 0, fp = 0; const missed = [];
      LOG.forEach((r, i) => {
        rows[i].classList.remove("right", "wrong");
        if (r[4] && picked.has(i)) { tp++; rows[i].classList.add("right"); rows[i].title = r[4]; }
        else if (r[4]) missed.push(r[4]);
        else if (picked.has(i)) { fp++; rows[i].classList.add("wrong"); rows[i].title = "Normal activity"; }
      });
      const total = LOG.filter((r) => r[4]).length;
      const cmOk = cms.every((x) => x.c.checked === x.ok);
      const pass = tp >= total - 1 && fp <= 1 && cmOk;
      const r = EHE.result(el, pass, "<b>" + tp + "/" + total + "</b> indicators found, " + fp + " false alarm(s). Countermeasures: " + (cmOk ? "✓ all correct" : "✗ not quite, hardened, separate, append-only logging is the theme") + "." +
        (missed.length && tp < total ? "<br>Still hidden: " + missed.length + " indicator(s). Look at record numbers, timestamps and event IDs 1102 / 4719 / 4720 / 7045." : "") +
        (pass ? "<br>Attack path: brute force → privilege escalation → deleted entries → backdoor account → disguised service → auditing disabled → log cleared." : ""));
      if (pass) EHE.complete(id, 90, "Log detective");
      if (pass && tp === total && fp === 0) EHE.flagReveal(r, "secret-logs-remember-what-attackers-forget");
    }
  });
})();
