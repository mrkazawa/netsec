# -*- coding: utf-8 -*-
"""Build the practice files for students. Everything is invented and the same on every run. Standard library only.
Run alone:  python labs/make_files.py OUT_DIR"""
import csv, hashlib, io, os, random, struct, sys, zipfile
from datetime import datetime, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = "netsec-practice"


def table(rows):
    f = io.StringIO()
    csv.writer(f, lineterminator="\n").writerows(rows)
    return f.getvalue()


# ------------------------------------------------------------------ week 2: indicators
def week2():
    files = {"menu.txt": "Kopi Senja menu, March. Kopi susu 18,000. Teh tarik 15,000.\n",
             "opening-hours.txt": "Open every day from 07:00 to 22:00.\n",
             "suppliers.txt": "Milk: Susu Segar Jaya. Beans: Kebun Lereng.\n",
             "update-notes.txt": "Harmless text. In this story it stands for the file that the attacker left behind.\n",
             "staff-rota.txt": "Morning: Rina, Budi. Evening: Sari, Dewa.\n",
             "wifi-notice.txt": "Ask the cashier for the guest Wi-Fi code.\n"}
    h = hashlib.sha256(files["update-notes.txt"].encode()).hexdigest()
    ind = table([["indicator", "value", "seen_in"], ["file hash (SHA-256)", h, "breach report, invented"], ["IP address", "203.0.113.66", "breach report, invented"],
                 ["domain", "cdn-kopi.example", "breach report, invented"], ["pattern", "login between 02:00 and 04:00, then a large upload", "breach report, invented"]])
    log = ["2027-03-02 07:58:10 cashier-1  192.0.2.10     pos.example          2 kB", "2027-03-02 12:14:41 cashier-2  192.0.2.10     pos.example          3 kB",
           "2027-03-03 02:41:07 office-pc  203.0.113.66   cdn-kopi.example     1 kB", "2027-03-03 02:55:32 office-pc  203.0.113.66   cdn-kopi.example   840 MB",
           "2027-03-03 08:01:19 cashier-1  192.0.2.10     pos.example          2 kB"]
    return {**{f"week-02/files/{k}": v for k, v in files.items()}, "week-02/indicators.csv": ind, "week-02/connections.log": "\n".join(log) + "\n"}


# ------------------------------------------------------------------ week 7: three messages
def week7():
    def mail(frm, reply, res, subj, body, date):
        return (f"Received: from mail.{frm.split('@')[1]} by mx.bengkelmajujaya.example; {date}\nAuthentication-Results: mx.bengkelmajujaya.example; {res}\n"
                f"From: {frm}\nReply-To: {reply}\nTo: kasir@bengkelmajujaya.example\nSubject: {subj}\nDate: {date}\nContent-Type: text/plain; charset=utf-8\n\n{body}\n")
    ok = lambda d: f"spf=pass smtp.mailfrom={d}; dkim=pass header.d={d}; dmarc=pass"
    return {
        "week-07/message-1.eml": mail("finance@sukucadangprima.example", "finance@sukucadangprima.example", ok("sukucadangprima.example"), "Invoice INV-0379",
                                      "Dear Ms Wulan,\n\nPlease find the total for order PO-118: Rp 6,200,000.\nPayment to the usual account, within 30 days.\n\nThank you,\nPT Suku Cadang Prima", "Mon, 05 Apr 2027 09:12:00 +0700"),
        "week-07/message-2.eml": mail("finance@sukucadang-prima.example", "sukucadang.finance@freemail.example", "spf=fail smtp.mailfrom=sukucadang-prima.example; dkim=none; dmarc=fail", "New bank account for INV-0381",
                                      "Dear customer,\n\nOur bank account has changed. Please use the new number for INV-0381 today, before 15:00.\nDo not call, our phone line is under repair.\n\nFinance department", "Tue, 06 Apr 2027 13:47:00 +0700"),
        "week-07/message-3.eml": mail("pak.hadi@bengkelmajujaya.example", "pak.hadi@bengkelmajujaya.example", ok("bengkelmajujaya.example"), "Urgent: count the brake pads today",
                                      "Wulan, please count the brake pads before closing time. The auditor comes tomorrow.\n\nHadi", "Tue, 06 Apr 2027 14:05:00 +0700")}


# ------------------------------------------------------------------ week 9: a small capture, written byte by byte
def week9():
    mac = lambda s: bytes.fromhex(s.replace(":", ""))
    ip4 = lambda s: bytes(map(int, s.split(".")))
    M = {"router": mac("02:00:00:00:aa:01"), "pc": mac("02:00:00:00:00:20"), "till": mac("02:00:00:00:00:31"), "stock": mac("02:00:00:00:00:50"), "other": mac("02:00:00:00:ee:66")}
    out, t0 = [], 1808186400

    def csum(b):
        b += b"\0" * (len(b) % 2)
        s = sum(struct.unpack(f"!{len(b) // 2}H", b))
        while s >> 16:
            s = (s & 0xffff) + (s >> 16)
        return ~s & 0xffff

    def put(t, eth):
        eth = eth.ljust(60, b"\0")
        out.append((t, struct.pack("<IIII", t0 + int(t), int(t % 1 * 1e6), len(eth), len(eth)) + eth))

    def arp(t, src, op, smac, sip, tmac, tip, dst=None):
        put(t, (dst or b"\xff" * 6) + src + b"\x08\x06" + struct.pack("!HHBBH", 1, 0x800, 6, 4, op) + smac + ip4(sip) + tmac + ip4(tip))

    def ip(t, sm, dm, s, d, proto, seg):
        h = struct.pack("!BBHHHBBH4s4s", 0x45, 0, 20 + len(seg), len(out) & 0xffff, 0x4000, 64, proto, 0, ip4(s), ip4(d))
        put(t, dm + sm + b"\x08\x00" + h[:10] + struct.pack("!H", csum(h)) + h[12:] + seg)

    def pseudo(s, d, proto, seg): return ip4(s) + ip4(d) + struct.pack("!BBH", 0, proto, len(seg)) + seg

    def tcp(t, sm, dm, s, sp, d, dp, seq, ack, fl, data=b""):
        seg = struct.pack("!HHIIBBHHH", sp, dp, seq, ack, 0x50, fl, 64240, 0, 0) + data
        ip(t, sm, dm, s, d, 6, seg[:16] + struct.pack("!H", csum(pseudo(s, d, 6, seg))) + seg[18:])

    def udp(t, sm, dm, s, sp, d, dp, data):
        seg = struct.pack("!HHHH", sp, dp, 8 + len(data), 0) + data
        ip(t, sm, dm, s, d, 17, seg[:6] + struct.pack("!H", csum(pseudo(s, d, 17, seg)) or 0xffff) + data)

    def talk(t, a, b, sp, dp, msgs):
        """A complete TCP visit. msgs: (from client?, bytes)."""
        (am, ai), (bm, bi) = a, b
        x, y = 1000 + sp, 5000 + sp
        tcp(t, am, bm, ai, sp, bi, dp, x, 0, 2); tcp(t + .01, bm, am, bi, dp, ai, sp, y, x + 1, 18); x += 1; y += 1
        tcp(t + .02, am, bm, ai, sp, bi, dp, x, y, 16); t += .03
        for c, data in msgs:
            if c: tcp(t, am, bm, ai, sp, bi, dp, x, y, 24, data); x += len(data)
            else: tcp(t, bm, am, bi, dp, ai, sp, y, x, 24, data); y += len(data)
            t += .02
        tcp(t, am, bm, ai, sp, bi, dp, x, y, 17); tcp(t + .01, bm, am, bi, dp, ai, sp, y, x + 1, 17); tcp(t + .02, am, bm, ai, sp, bi, dp, x + 1, y + 1, 16)

    def name(q): return b"".join(bytes([len(p)]) + p.encode() for p in q.split(".")) + b"\0"

    def dns(t, who, i, q, a):
        udp(t, who[0], M["router"], who[1], 40000 + i, "192.168.1.1", 53, struct.pack("!HHHHHH", i, 0x100, 1, 0, 0, 0) + name(q) + b"\0\1\0\1")
        udp(t + .02, M["router"], who[0], "192.168.1.1", 53, who[1], 40000 + i, struct.pack("!HHHHHH", i, 0x8180, 1, 1, 0, 0) + name(q) + b"\0\1\0\1" + b"\xc0\x0c\0\1\0\1\0\0\1\x2c\0\4" + ip4(a))

    r = random.Random(9)
    pc, till, stock, web = (M["pc"], "192.168.1.20"), (M["till"], "192.168.1.31"), (M["stock"], "192.168.1.50"), (M["router"], "198.51.100.20")
    tls = lambda n: b"\x17\x03\x03" + struct.pack("!H", n) + r.randbytes(n)
    arp(0, M["pc"], 1, M["pc"], "192.168.1.20", b"\0" * 6, "192.168.1.1"); arp(.01, M["router"], 2, M["router"], "192.168.1.1", M["pc"], "192.168.1.20", M["pc"])
    dns(1, pc, 1, "supplier.example", "198.51.100.20")
    talk(1.1, pc, web, 50001, 443, [(True, tls(300)), (False, tls(900)), (True, tls(120)), (False, tls(1100))])
    page = b"<html><body>Stock list</body></html>"
    http = lambda b: b"HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: " + str(len(b)).encode() + b"\r\n\r\n" + b
    talk(6, till, stock, 50002, 80, [(True, b"GET / HTTP/1.1\r\nHost: stock.local\r\n\r\n"), (False, http(page))])
    form = b"user=kasir&password=contoh-saja"
    talk(9, till, stock, 50003, 80, [(True, b"POST /login HTTP/1.1\r\nHost: stock.local\r\nContent-Type: application/x-www-form-urlencoded\r\nContent-Length: " + str(len(form)).encode() + b"\r\n\r\n" + form), (False, http(b"<html><body>Welcome</body></html>"))])
    dns(14, pc, 2, "news.example", "198.51.100.30")
    talk(14.1, pc, (M["router"], "198.51.100.30"), 50004, 443, [(True, tls(250)), (False, tls(1200))])
    for i in range(40):                                              # a second device says it is the router
        arp(30 + i * .5, M["other"], 2, M["other"], "192.168.1.1", M["pc"], "192.168.1.20", M["pc"])
    dns(40.2, pc, 3, "mail.example", "198.51.100.40")
    for i in range(300):                                             # connection requests that are never completed
        tcp(70 + i * .01, M["router"], M["stock"], f"203.0.113.{r.randint(1, 254)}", r.randint(20000, 60000), "192.168.1.50", 80, r.randint(1, 2**31), 0, 2)
    out.sort(key=lambda x: x[0])
    return {"week-09/office.pcap": struct.pack("<IHHiIII", 0xa1b2c3d4, 2, 4, 0, 0, 65535, 1) + b"".join(b for _, b in out)}


# ------------------------------------------------------------------ week 10: one evening of a web shop
def week10():
    r, rows = random.Random(10), []
    day = datetime(2027, 4, 27, 19, 0)

    def add(sec, ip, req, code, size): rows.append((sec, f'{ip} - - [{(day + timedelta(seconds=sec)).strftime("%d/%b/%Y:%H:%M:%S")} +0700] "{req} HTTP/1.1" {code} {size}'))
    for i in range(70):
        ip, t = f"192.0.2.{r.randint(20, 220)}", r.randint(0, 10000)
        for _ in range(r.randint(3, 10)):
            t += r.randint(4, 60); add(t, ip, f"GET /product/{r.randint(1, 60)}", 200, r.randint(7200, 9300))
        if r.random() < .35:
            add(t + 20, ip, "POST /cart", 200, 540); add(t + 70, ip, "POST /checkout", 302, 0)
    for i in range(3): add(3000 + i * 12, "192.0.2.15", "POST /login", 401, 310)
    add(3040, "192.0.2.15", "POST /login", 302, 0); add(3050, "192.0.2.15", "GET /account/orders/1052", 200, 2410)
    for i in range(45): add(1500 + i * 40, "198.51.100.77", f"GET /product/{i + 1}", 200, 8100)
    add(1490, "198.51.100.77", "GET /robots.txt", 200, 120)
    bad, t = "203.0.113.9", 7500
    for n in ["old", "backup", "test", "admin", "admin2", "manage", "panel", "db", "private", "staff", "dev", "tmp", "files", "config", "site-old", "shop-old", "logs", "export", "upload", "archive"]:
        add(t, bad, f"GET /{n}", 403 if n == "admin" else 404, 298); t += 2
    t += 60
    for i in range(64): add(t, bad, "POST /login", 401, 310); t += 3
    add(t, bad, "POST /login", 302, 0); t += 25
    for i in range(1040, 1070): add(t, bad, f"GET /account/orders/{i}", 200, r.randint(2300, 2500)); t += 2
    add(t + 90, bad, "GET /account/export", 200, 482300)
    rows.sort(key=lambda x: x[0])
    return {"week-10/access.log": "\n".join(x for _, x in rows) + "\n"}


# ------------------------------------------------------------------ week 11: devices and Wi-Fi of Kos Pintar
def week11():
    D = [["name", "type", "building", "firmware", "factory_password", "network", "talks_to"]]
    for i in range(1, 9): D.append([f"camera-{i}", "IP camera", f"{(i - 1) // 2 + 1}", "2026", "no", "devices", "recorder"])
    for i in range(1, 7): D.append([f"lock-{i}", "smart lock", f"{(i - 1) // 2 + 1}", "2026", "no", "devices", "lock server"])
    D += [["recorder", "video recorder", "1", "2026", "no", "devices", "cameras"], ["office-pc", "computer", "1", "2026", "no", "office", "internet"],
          ["camera-9", "IP camera", "5", "2021", "yes", "office", "unknown address abroad"], ["lock-7", "smart lock", "4", "2022", "no", "devices", "lock server"],
          ["printer", "printer", "1", "2020", "yes", "office", "office-pc"], ["tv-lobby", "smart TV", "2", "2025", "no", "guest", "internet"],
          ["thermostat", "sensor", "3", "2023", "yes", "devices", "vendor cloud"]]
    W = [["name", "hardware_address", "channel", "security", "signal_dbm", "on_our_list"], ["KosPintar", "02:10:00:aa:10:01", "1", "WPA2", "-48", "yes"], ["KosPintar", "02:10:00:aa:10:02", "6", "WPA2", "-61", "yes"],
         ["KosPintar", "02:10:00:aa:10:03", "11", "WPA2", "-70", "yes"], ["KosPintar", "02:77:00:9e:01:4c", "6", "open", "-39", "no"], ["WarungBuTini", "02:20:00:51:00:08", "3", "WPA2", "-82", "no"],
         ["Printer-Setup", "02:30:00:77:12:01", "11", "open", "-44", "no"], ["KosPintar-Tamu", "02:10:00:aa:10:01", "1", "WPA3", "-48", "yes"]]
    return {"week-11/devices.csv": table(D), "week-11/wifi.csv": table(W)}


def network():
    return {f"network/{f}": open(os.path.join(HERE, "network", f), encoding="utf-8").read().replace("\r\n", "\n") for f in ("net.sh", "week-13.nft", "week-14.nft")}


def files():
    F = {**week2(), **week7(), **week9(), **week10(), **week11(), **network()}
    F["README.txt"] = ("Practice files for Network Security ISB02503402.\nAll businesses, people, messages, addresses and log lines are invented. There is no malware in this folder.\n"
                       "Use the files only on your own computer, with the task of the same week.\n")
    return {k: v if isinstance(v, bytes) else v.encode() for k, v in F.items()}


def pack(path):
    """One zip, identical on every build."""
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for k, v in sorted(files().items()):
            i = zipfile.ZipInfo(f"{TOP}/{k}", (2026, 12, 22, 0, 0, 0))
            i.compress_type = zipfile.ZIP_DEFLATED
            i.create_system = 3
            i.external_attr = (0o755 if k.endswith(".sh") else 0o644) << 16
            z.writestr(i, v)


if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    pack(os.path.join(sys.argv[1], f"{TOP}.zip"))
