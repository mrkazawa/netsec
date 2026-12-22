# -*- coding: utf-8 -*-
"""The plates. One opening scene per chapter, set in a business from the case cards, plus section drawings."""
from iso import Plate, P


# ------------------------------------------------------------------ week 1: Kopi Senja
def w1_shop():
    p = Plate("Cutaway of the Kopi Senja coffee shop with cashier, guests, Wi-Fi and router")
    p.room(100, 84, 38)
    p.window("L", 58, 12, 32, 19, mull=2)
    p.quad("L", 8, 0, 15, 30, 16, "ink e", key=-990)                      # menu board
    p.rows("L", 11, 0, 27, 11, 4, 3, "tw", key=-989)
    p.rows("L", 25, 0, 27, 10, 4, 3, "tw", key=-989, widths=(.8, .5, 1, .6))
    p.window("R", 50, 0, 17, 29, "w2", mull=0)                             # door
    p.quad("R", 0, 53, 13, 11, 12, "sky e", key=-989)
    # counter
    p.box(10, 20, 0, 42, 11, 12, "w")
    p.box(9, 19, 12, 44, 13, 1.2, "n", key=60)
    p.box(13, 21, 13.2, 13, 8, 10, "g", key=61)                            # espresso machine
    p.quad("L", 15, 29, 14.5, 9, 3.6, "ink", key=61.1)
    p.quad("L", 14.4, 29, 19.6, 10.2, 2, "r1", key=61.1)
    p.box(16.5, 27.5, 13.2, 1.6, 1.6, 2, "n", key=61.2)
    p.box(20.5, 27.5, 13.2, 1.6, 1.6, 2, "n", key=61.2)
    p.box(41, 23, 13.2, 3, 3, 1, "g", key=62)                               # tablet
    p.monitor(38, 23, 13.2, "y1", key=62.1, w=9, h=6.4)
    p.person(46, 13, 0, "v", "cap", key=46)
    p.person(47, 43, 0, "q", "hijab")
    p.phone(52, 38, 13, "y1", key=95)
    # router shelf
    p.box(82, 1, 18, 14, 6, 1, "w", key=-980)
    p.router(85, 1.5, 19, key=-979)
    p.cable([(89, 2, 18), (89, 2, 1), (89, 14, 0), (57, 14, 0), (57, 26, 0)], "cb")
    p.ap(2, 34, 33, key=-900)
    p.camera(0, 74, 33, key=-900)
    # guests
    p.table(70, 40, 18, 14, 11)
    p.laptop(75, 43, 11, "s1", key=140)
    p.person(80, 34, 0, "p", "long", key=113)
    p.cyl(72.5, 50, 11, 1.3, 2, "n", key=141)
    p.table(66, 66, 14, 12, 11)
    p.phone(70, 69, 11, "s1", key=160)
    p.person(73, 82, 0, "q", "short", skin="k2", key=161)
    p.plant(93, 74, 0, 1.5)
    p.plant(6, 7, 0, 1.4)
    p.tag(1, 34, 24, 29).tag(2, 56, 47, 14).tag(3, 0, 34, 50).tag(4, 89, 2, 35).tag(5, 76, 50, 22)
    return p


def w1_gates():
    p = Plate("Three gates in a row: who are you, what may you do, what did you do", pad=8)
    p.box(0, 0, -1.6, 150, 30, 1.6, "f", key=-1000)
    for i, c in ((20, "v"), (66, "v"), (112, "v")):
        p.box(i, 2, 0, 3, 3, 26, c, key=i + 3)
        p.box(i, 25, 0, 3, 3, 26, c, key=i + 27)
        p.box(i, 2, 26, 3, 26, 3, c, key=i + 28)
    p.person(8, 15, 0, "q", "hijab")
    p.quad("R", 23.2, 9, 12, 12, 8, "paper e", key=60)
    p.person(48, 15, 0, "q", "hijab", key=62)
    p.box(78, 12, 0, 8, 8, 9, "y", key=96)
    p.box(92, 12, 0, 8, 8, 9, "n", key=107)
    p.lock(94, 14, 9, .8, "g", key=109)
    p.sheet(128, 9, 9, 9, 12, key=152, n=5)
    p.box(127, 8, 0, 11, 14, 9, "w", key=151)
    p.tag(1, 21, 14, 36).tag(2, 67, 14, 36).tag(3, 113, 14, 36)
    return p


LAYERS = ["Policies and people", "Physical", "Perimeter", "Internal network", "Host", "Application", "Data"]


def w1_layers():
    """Seven nested slabs, each one its own group, for the defence-in-depth interactive."""
    p = Plate("Seven layers of protection stacked around the data")
    for i in range(7):
        s = 104 - i * 14
        o = i * 7
        z = i * 4.6
        p.group(f"l{i}", lambda q, s=s, o=o, z=z, i=i: q.box(o, o, z, s, s, 4.6, "y" if i == 6 else ("v" if i % 2 else "n"), key=i * 10))
    p.person(-30, 40, 0, "r", "pawn", key=-50)
    return p


# ------------------------------------------------------------------ week 2: who is on the other side
def w2_people():
    p = Plate("Seven game pieces, one for each type of hacker", pad=8)
    p.box(0, 0, -1.6, 152, 24, 1.6, "f", key=-1000)
    cast = [("g", "brim-g", "k1"), ("n", "brim-n", "k2"), ("p", "brim-g", "k1"), ("q", "cap", "k2"), ("w", "long", "k1"), ("b", "short", "k1"), ("v", "hijab", "k2")]
    for i, (c, h, k) in enumerate(cast):
        x = 12 + i * 21
        p.disc(x, 12, 0, 6.6, "n2 e", key=x - 5)
        p.person(x, 12, .6, c, h, k, s=1.15)
        p.tag(i + 1, x + 6, 28, 0)
    a, b = P(96, 12, 14)                                                  # placard of the hacktivist
    p.add(118, f'<path class="an" d="M{a+7:.1f},{b+8:.1f}V{b-22:.1f}"/><path class="paper e" d="M{a-1:.1f},{b-34:.1f}l16,2v13l-16,-2z"/><path class="ln" d="M{a+2:.1f},{b-29.4:.1f}l10,1.2M{a+2:.1f},{b-26:.1f}l7,.9"/>', [(a, b - 35)])
    a, b = P(138, 12, 10)                                                 # staff badge of the insider
    p.add(151, f'<path class="ln2" d="M{a-3.4:.1f},{b-8:.1f}L{a-1:.1f},{b-1:.1f}L{a+2:.1f},{b-8:.1f}"/><rect class="paper e" x="{a-3:.1f}" y="{b-1:.1f}" width="4.4" height="5.6"/><rect class="b2" x="{a-2:.1f}" y="{b+.2:.1f}" width="2.4" height="2"/>', [])
    a, b = P(117, 12, 10)                                                 # tie of the state-sponsored one
    p.add(130, f'<path class="r2 e" d="M{a-1.8:.1f},{b-9.4:.1f}h2.6l.7,8 -2,2.6 -2,-2.6z"/>', [])
    return p


STAGES = ["Reconnaissance", "Weaponization", "Delivery", "Exploitation", "Installation", "Command and control", "Actions on objectives"]


def w2_chain():
    """Seven platforms from the street to the safe."""
    p = Plate("Seven platforms leading from outside the shop to the safe", pad=10)
    pos = [(0, 40), (30, 40), (60, 40), (90, 40), (90, 10), (120, 10), (150, 10)]
    for i, (x, y) in enumerate(pos):
        z = i * 4
        p.group(f"s{i}", lambda q, x=x, y=y, z=z, i=i: q.box(x, y, 0, 24, 24, 4 + z, "n" if i < 6 else "y", key=x + y + 24 - (.5 if i == 4 else 0)))
    top = lambda i: 4 + i * 4
    # 0 watching: binoculars person; 1 bench with a parcel; 2 envelope; 3 broken lock; 4 box moved in; 5 antenna; 6 safe
    x, y = pos[0]; p.person(x + 11, y + 12, top(0), "r", "pawn", key=70)
    x, y = pos[1]; p.table(x + 4, y + 7, 16, 10, 8, z=top(1)); p.box(x + 8, y + 9, top(1) + 8, 7, 6, 5, "r", key=116)
    x, y = pos[2]; p.envelope(x + 5, y + 14, top(2) + 1, 14, 9, "y", key=140); p.box(x + 16, y + 13, top(2) + 8, 3, 1, 3, "r", key=140.5)
    x, y = pos[3]; p.lock(x + 5, y + 9, top(3), 2, "g", key=170, open_=True)
    x, y = pos[4]; p.box(x + 6, y + 6, top(4), 11, 11, 9, "g", key=125); p.box(x + 9, y + 9, top(4) + 9, 5, 5, 4, "r", key=126)
    x, y = pos[5]; p.router(x + 7, y + 9, top(5), key=158, c="r")
    x, y = pos[6]; p.box(x + 4, y + 5, top(6), 15, 13, 17, "g", key=190); p.quad("L", x + 6, y + 18, top(6) + 2, 11, 13, "b2 e", key=190.1)
    p.add(190.2, '<g transform="translate(%.1f %.1f) skewY(30)"><circle class="y1 e" r="2.6"/><path class="ln" d="M-3.6,0h7.2M0,-3.6v7.2"/></g>' % P(x + 11.5, y + 18, top(6) + 8.5), [])
    for i, (x, y) in enumerate(pos):
        p.tag(i + 1, x + 3 if i != 4 else x + 21, y + 24 if i != 4 else y + 3, top(i) - 2 if i != 4 else top(i) + 1)
    return p


# ------------------------------------------------------------------ week 3: the warehouse with numbered doors
def w3_warehouse():
    p = Plate("The Batik Laras warehouse. A stranger outside looks at the doors, one of them is open", pad=10)
    p.box(-6, -6, -1.6, 150, 112, 1.6, "f", key=-1000)
    p.box(20, 4, 0, 92, 50, 34, "n", key=60)
    for i in range(3):                                                    # roof vents and a saw-tooth roof
        a = 20 + i * 30.7
        p.poly([(a, 54, 34), (a + 30.7, 54, 34), (a + 30.7, 54, 45)], "n2 e", key=61 + i * .1)
        p.poly([(a, 4, 34), (a, 54, 34), (a + 30.7, 54, 45), (a + 30.7, 4, 45)], "n1 e", key=61.02 + i * .1)
        if i == 2:
            p.poly([(112, 4, 34), (112, 54, 34), (112, 54, 45), (112, 4, 45)], "n3 e", key=61.05 + i * .1)
    for i in range(5):                                                    # doors
        x = 25 + i * 17.5
        open_ = i == 3
        p.quad("L", x, 54, 0, 12, 20, "ink e" if open_ else "w2 e", key=62)
        if open_:
            p.poly([(x, 54, 0), (x - 4, 64, 0), (x - 4, 64, 20), (x, 54, 20)], "w1 e", key=62.2)
            p.box(x + 4, 50, 0, 1, 1, 1, "y", key=62.1)
        else:
            p.disc(x + 10, 54.2, 9, .7, "y1 e", key=62.1)
        p.quad("L", x - .5, 54, 22, 13, 7.4, "paper e", key=62.1)
        a, b = P(x + 6, 54, 23.8)
        p.add(62.3, f'<text class="num" transform="translate({a:.1f} {b:.1f}) matrix(.866 .5 0 1 0 0)" text-anchor="middle">{("22", "53", "80", "3389", "443")[i]}</text>', [])
    p.quad("R", 112, 12, 14, 14, 12, "sky e", key=62)
    p.quad("R", 112, 33, 14, 14, 12, "sky e", key=62)
    p.camera(112, 50, 30, key=140)
    p.person(20, 92, 0, "r", "pawn")
    p.box(118, 78, 0, 11, 9, 9, "w"); p.box(120, 80, 9, 8, 6, 7, "w", key=203); p.box(108, 86, 0, 9, 8, 7, "w")
    p.person(134, 62, 0, "v", "cap")
    p.line([(26, 88, 14), (80, 56, 12)], "dash", key=400)
    p.plant(2, 20, 0, 2)
    p.tag(1, 20, 92, 37).tag(2, 31, 55, 38).tag(3, 78, 68, 2).tag(4, 122, 88, 0).tag(5, 113, 52, 41)
    return p


# ------------------------------------------------------------------ week 5: the clinic
def w5_clinic():
    p = Plate("Registration desk of Klinik Sehat Bersama. One computer shows a lock screen", pad=10)
    p.room(104, 80, 38)
    p.window("L", 10, 13, 26, 18, mull=1)
    p.quad("L", 58, 0, 17, 14, 14, "paper e", key=-990)                    # cross sign
    p.quad("L", 63.4, 0, 19, 3.2, 10, "v1", key=-989); p.quad("L", 60, 0, 22.4, 10, 3.2, "v1", key=-989)
    p.window("R", 46, 0, 18, 29, "w2", mull=0)
    p.box(16, 26, 0, 62, 11, 12, "w"); p.box(15, 25, 12, 64, 13, 1.2, "n", key=88)
    p.monitor(22, 28, 13.2, "s1", key=89, w=10); p.monitor(42, 28, 13.2, "r1", key=89.1, w=10); p.monitor(62, 28, 13.2, "s1", key=89.2, w=10)
    p.lock(45, 28.2, 17, .62, "y", key=89.3)
    p.rows("L", 23.4, 29.3, 20.6, 7, 4, 1.3, "t", key=89.4); p.rows("L", 63.4, 29.3, 20.6, 7, 4, 1.3, "t", key=89.4)
    p.person(29, 18, 0, "v", "hijab", key=40); p.person(66, 18, 0, "v", "short", "k2", key=70)
    p.person(48, 54, 0, "q", "long"); p.person(30, 58, 0, "p", "short")
    p.box(57, 33, 13.2, 3.4, 1.4, .8, "r", key=90); p.box(60.4, 33.2, 13.4, 1.2, 1, .4, "g", key=90.1)      # USB stick
    p.rack(90, 8, 0, 26, units=5, key=100, light="ok")
    p.cable([(90, 20, 0), (84, 20, 0), (84, 22, 0), (26, 22, 0)], "cb")
    p.box(82, 56, 0, 16, 9, 6, "b"); p.box(82, 54, 6, 16, 2.4, 8, "b", key=145)
    p.box(82, 70, 0, 16, 9, 6, "b"); p.box(82, 68, 6, 16, 2.4, 8, "b", key=158)
    p.plant(8, 72, 0, 1.6)
    p.tag(1, 44, 34, 27).tag(2, 58, 42, 13).tag(3, 22, 34, 24).tag(4, 94, 12, 34).tag(5, 66, 18, 37)
    return p


def w5_spread():
    """Twelve computers in two rooms; the interactive colours them."""
    p = Plate("Two rooms with six computers each, joined by one door", pad=8)
    p.box(0, 0, -1.6, 66, 60, 1.6, "f", key=-1000); p.box(72, 0, -1.6, 66, 60, 1.6, "f", key=-1000)
    p.box(66, 22, -1.6, 6, 16, 1.6, "f", key=-999)
    p.group("wall", lambda q: q.box(67.5, 0, 0, 3, 60, 9, "v", key=110))
    n = 0
    for ox in (0, 72):
        for r in range(2):
            for c in range(3):
                x, y = ox + 6 + c * 20, 12 + r * 26
                p.table(x, y, 14, 10, 8, key=None) if False else p.box(x, y, 0, 14, 10, 8, "w")
                p.group(f"pc{n}", lambda q, x=x, y=y: q.monitor(x + 2, y + 3, 8, "s1", key=x + y + 13, w=10, h=7))
                n += 1
    return p


# ------------------------------------------------------------------ week 6: keys
def w6_keys():
    p = Plate("The key rack at Segar Katering. Three hooks still hold keys of people who left", pad=10)
    p.room(92, 62, 44)
    p.box(12, 0, 16, 56, 1.6, 24, "w", key=-900)
    for i in range(8):
        x = 18 + (i % 4) * 14.5
        z = 34 if i < 4 else 22.5
        gone = i in (2, 5, 7)
        p.quad("L", x - 4.4, 1.6, z + .6, 8.8, 2.4, "paper s", key=-899)
        p.line([(x - 3.2, 1.6, z + 1.8), (x + (2 if i % 2 else 3), 1.6, z + 1.8)], "t", key=-898)
        if not (i == 3):
            p.key_(x, 1.6, z, .82, "r" if gone else "y", key=-897)
    p.window("R", 14, 14, 24, 18, mull=1)
    p.table(28, 26, 40, 18, 12)
    p.laptop(44, 30, 12, "s1", key=122); p.rows("L", 45.4, 31, 17, 4, 3, 1.1, "t", key=122.2)
    p.sheet(33, 31, 12, 6, 8, key=121)
    p.phone(58, 33, 12, "v1", key=123)
    p.person(56, 20, 0, "v", "hijab", key=75)
    p.person(14, 48, 0, "p", "short", "k2")
    p.key_(20.5, 48, 17, .8, "r", key=80)
    p.box(74, 6, 0, 13, 9, 15, "n"); p.quad("L", 76, 15, 2, 9, 5, "n1 e", key=96); p.quad("L", 76, 15, 8.4, 9, 5, "n1 e", key=96)
    p.plant(80, 10, 15, 1.1, key=97)
    p.tag(1, 40, 1.6, 47).tag(2, 14, 48, 36).tag(3, 33, 42, 12).tag(4, 62, 41, 12).tag(5, 45, 32, 24)
    return p


def w6_factors():
    p = Plate("Three different proofs: something you know, something you have, something you are", pad=8)
    for i in range(3):
        p.cyl(18 + i * 46, 18 - i * 0, 0, 15, 4, "n")
    # know: a sheet with dots
    p.box(8, 13, 4, 18, 8, 1.2, "w", key=40)
    p.quad("L", 9, 21.2, 10, 17, 7, "paper e", key=42)
    for j in range(5):
        a, b = P(11.4 + j * 3, 21.2, 13.4); p.add(42.1, f'<circle class="ink" cx="{a:.1f}" cy="{b:.1f}" r="1.15"/>', [])
    p.bigphone(58, 18, 4, "v1", key=90, w=11, h=22)
    p.rows("L", 61, 19.4, 17, 5.5, 2, 2.4, "tw", key=90.2)
    a, b = P(110, 18, 16)
    p.add(140, '<g transform="translate(%.1f %.1f)"><ellipse class="k1 e" rx="9" ry="12.4"/>%s</g>' % (a, b + 2, "".join(
        f'<path class="ln" d="M{-r:.1f},{4+r*.4:.1f}C{-r*1.05:.1f},{-r*1.35:.1f} {r*1.05:.1f},{-r*1.35:.1f} {r:.1f},{2+r*.5:.1f}"/>' for r in (1.4, 3, 4.6, 6.2))), [(a - 9, b - 11), (a + 9, b + 15)])
    p.tag(1, 18, 34, 0).tag(2, 64, 34, 0).tag(3, 110, 34, 0)
    return p


# ------------------------------------------------------------------ week 7: the workshop
def motorbike(p, x, y, z=0, c="r"):
    """Underbone motorbike seen from the side, drawn in the plane y."""
    a, b = P(x, y, z)
    p.add(x + y + 14, f'<g transform="translate({a:.1f} {b:.1f}) matrix(.866 .5 0 1 0 0)">'
          f'<circle class="ink" cx="7" cy="-6" r="6"/><circle class="n1 s" cx="7" cy="-6" r="3"/><circle class="ink" cx="33" cy="-6" r="6"/><circle class="n1 s" cx="33" cy="-6" r="3"/>'
          f'<path class="g2 e" d="M7,-6L15,-9.4H24L22,-4.6H14.6Z"/><path class="{c}2 e" d="M5,-14.6L9,-16.4 17.4,-15.4C19,-11 23,-10.4 25.6,-14.4L29.4,-22.6 32,-22 33.6,-13.4C36,-13.8 38.6,-12.6 39.6,-10L34,-12.6 30.6,-11.6 26,-7.4C23,-5.8 18,-6.2 15.6,-8.4L12,-11.4 4,-12Z"/>'
          f'<path class="ink" d="M4.6,-15.4C8,-18.6 15,-18.8 18.4,-16.8L17.4,-15 9,-15.6Z"/><path class="an" d="M28.4,-24.6L33.6,-6M26.6,-25.4l4,1.4"/><circle class="y1 e" cx="32.4" cy="-19.6" r="1.6"/></g>', [(a, b - 26), (a + 36, b + 20)])
    return p


def w7_workshop():
    p = Plate("Bengkel Maju Jaya. A caller asks the cashier to pay an invoice today", pad=10)
    p.room(104, 78, 38)
    p.quad("L", 12, 0, 14, 40, 19, "n2 e", key=-990)                       # tool board
    for i, h in enumerate((9, 12, 7, 11, 8, 12, 9)):
        p.quad("L", 15 + i * 5.2, 0, 30 - h, 1.3, h, "ink", key=-989); p.disc(15.6 + i * 5.2, 0, 30, 1.2, "g1l e", key=-988)
    p.window("L", 66, 13, 28, 18, mull=2)
    motorbike(p, 14, 36, 0, "r")
    p.box(10, 40, 0, 46, 9, 1.2, "n", key=40)
    p.person(20, 58, 0, "g", "cap", "k2")
    p.box(38, 62, 0, 9, 7, 6, "r"); p.box(40, 64, 6, 5, 1, 1.6, "g", key=112)
    p.box(66, 38, 0, 28, 13, 12, "w"); p.box(65, 37, 12, 30, 15, 1.2, "n", key=138)
    p.monitor(70, 40, 13.2, "s1", key=139, w=10); p.envelope(72, 41.3, 16.4, 6, 3.6, "r", key=139.2)
    p.sheet(84, 41, 13.3, 7, 9, key=139.4, n=5)
    p.person(80, 30, 0, "v", "hijab", key=111)
    a, b = P(80, 30, 24)
    p.add(111.5, f'<rect class="ink" x="{a+3.4:.1f}" y="{b-1:.1f}" width="2" height="5.4" rx=".8" transform="rotate(12 {a+4:.1f} {b:.1f})"/>', [])
    p.person(136, 52, 0, "r", "pawn")                                     # the caller, outside the room
    a, b = P(136, 52, 24)
    p.add(300, f'<rect class="ink" x="{a-5.4:.1f}" y="{b-1:.1f}" width="2" height="5.4" rx=".8" transform="rotate(-12 {a-4:.1f} {b:.1f})"/>', [])
    p.disc(136, 52, -1, 9, "n2 e", key=150)
    p.line([(131, 50, 30), (112, 38, 38), (88, 29, 27)], "dashr", key=500)
    p.box(4, 8, 0, 8, 8, 5, "g"); p.box(4, 8, 5, 8, 8, 5, "g", key=20.1); p.plant(98, 8, 0, 1.4)
    p.tag(1, 136, 52, 38).tag(2, 78, 28, 41).tag(3, 69, 45, 25).tag(4, 92, 48, 13).tag(5, 20, 58, 36)
    return p


# ------------------------------------------------------------------ week 9: the cable cupboard
def w9_lan():
    p = Plate("Office network: laptops, one switch, one router, and a stranger between them", pad=10)
    p.room(116, 88, 0)
    p.box(44, 6, 0, 30, 12, 10, "w"); p.switch(46, 8, 10, key=75, w=14, ports=7); p.router(64, 9, 10, key=76)
    p.cloud(112, -14, 24, 13, "n", key=10)
    p.cable([(76, 10, 0), (96, 10, 0), (108, 0, 0), (110, -8, 0), (110, -8, 22)], "cb", key=5)
    for x, y, c, h, sk in ((8, 40, "p", "long", "k1"), (8, 68, "q", "short", "k2"), (78, 66, "v", "hijab", "k1")):
        p.table(x + 2, y, 18, 12, 11); p.laptop(x + 7, y + 2, 11, "s1", key=x + y + 26); p.person(x + 11, y - 5, 0, c, h, sk, key=x + y + 2)
    p.table(46, 46, 18, 12, 11); p.laptop(51, 48, 11, "r1", key=120); p.person(55, 41, 0, "r", "pawn", key=94)
    p.cable([(20, 38, 0), (20, 26, 0), (48, 26, 0), (48, 20, 0)], "cb")
    p.cable([(6, 72, 0), (4, 72, 0), (4, 22, 0), (46, 22, 0), (46, 19, 0)], "cb")
    p.cable([(88, 60, 0), (88, 28, 0), (60, 28, 0), (60, 19, 0)], "cb")
    p.cable([(54, 38, 0), (54, 19, 0)], "cr")
    p.box(34, 25, 0, 2.6, 2.6, 2.2, "y", key=61); p.box(74, 27, 0, 2.6, 2.6, 2.2, "y", key=102); p.box(53, 30, 0, 2.6, 2.6, 2.2, "y", key=84)
    p.plant(8, 8, 0, 1.6); p.box(98, 30, 0, 10, 10, 8, "g"); p.box(99, 31, 8, 8, 8, 1, "n", key=139)
    p.tag(1, 48, 9, 21).tag(2, 74, 8, 21).tag(3, 55, 41, 37).tag(4, 19, 63, 38).tag(5, 79, 32, 0)
    return p


# ------------------------------------------------------------------ week 10: a web shop in four parts
def w10_web():
    p = Plate("The Batik Laras web shop: browser, web server, application and database on one path", pad=10)
    p.box(0, 0, -1.6, 178, 44, 1.6, "f", key=-1000)
    # browser window as a slab
    p.box(8, 16, 0, 34, 2, 28, "g", key=40)
    p.quad("L", 9.4, 18, 1.4, 31.2, 20.6, "paper s", key=41); p.quad("L", 9.4, 18, 22.8, 31.2, 3.6, "n2 s", key=41)
    p.quad("L", 15, 18, 23.6, 24, 2, "paper s", key=41.1)
    for i in range(3):                                                     # three batik shirts on the page
        x = 11.4 + i * 9.6
        p.quad("L", x, 18, 7.6, 8, 11.6, ("y1", "v1", "b1")[i] + " s", key=41.2)
        for j in range(3):
            p.line([(x + .8, 18, 9.6 + j * 3.4), (x + 4, 18, 11.8 + j * 3.4), (x + 7.2, 18, 9.6 + j * 3.4)], "ln2", key=41.3)
        p.rows("L", x, 18, 5.6, 7, 2, 1.8, "t", key=41.3)
    p.person(16, 34, 0, "q", "long")
    p.rack(66, 13, 0, 28, c="b", units=5, key=88)
    p.box(100, 11, 0, 20, 16, 16, "n", key=124); p.quad("L", 103, 27, 4, 14, 8, "ink s", key=124.1); p.rows("L", 104.6, 27, 10.4, 9, 4, 1.6, "tw", key=124.2)
    p.cyl(110, 19, 16, 5.6, 2, "w", key=124.5); p.cyl(110, 19, 18, 3.2, 3, "w", key=124.6)
    p.db(152, 19, 0, 10, "y", key=172, n=4, h=6)
    for a, b in ((43, 65), (75, 99), (121, 141)):
        p.cable([(a, 21, 0), (b, 21, 0)], "cb", key=-900)
        p.poly([(b - 4, 18.6, 0), (b, 21, 0), (b - 4, 23.4, 0)], "b2", key=-899)
    p.box(52, 19, 0, 4, 4, 3, "y", key=74); p.box(86, 19, 0, 4, 4, 3, "r", key=107)
    p.shield(131, 32, 0, 1.2, "v", key=175)
    p.tag(1, 25, 17, 37).tag(2, 70, 17, 37).tag(3, 110, 19, 31).tag(4, 152, 19, 37).tag(5, 88, 30, 0)
    return p


# ------------------------------------------------------------------ week 11: the boarding house
def w11_kos():
    p = Plate("Kos Pintar boarding house, two floors, with cameras, smart locks and phones", pad=10)
    p.box(-14, -8, -1.6, 140, 100, 1.6, "f", key=-1000)
    def floor(z, k):
        p.box(0, 0, z, 84, 46, 1.6, "n", key=k)
        p.box(0, 0, z + 1.6, 84, 1.4, 27, "n", key=k + .1); p.box(0, 1.4, z + 1.6, 1.4, 44.6, 27, "n", key=k + .1)
        for x in (28, 56):
            p.box(x, 1.4, z + 1.6, 1.2, 30, 27, "n", key=k + 20 + x)
        for i, x in enumerate((6, 34, 62)):
            p.window("L", x + 1, z + 11, 14, 11, key=k + .2 + x * .001, mull=1)
        p.box(3, 6, z + 1.6, 10, 20, 4, "w", key=k + 5); p.box(3, 6, z + 5.6, 10, 20, 1.6, ("b" if z else "q"), key=k + 5.1); p.box(4, 7, z + 7.2, 8, 4, 1.2, "n", key=k + 5.2)
        p.table(33, 6, 14, 9, 10, z=z + 1.6)
    floor(0, 0);
    p.laptop(37, 8, 11.6, "s1", key=58); p.person(42, 20, 1.6, "p", "long", key=63)
    p.box(62, 5, 1.6, 16, 7, 12, "w", key=70); p.monitor(65, 6, 13.6, "s1", key=71, w=10)
    p.person(18, 34, 1.6, "q", "short", "k2", key=60)
    # smart lock door, ground floor right room
    p.box(59, 33, 1.6, 1.2, 0, 0, "n", key=-1)
    floor(62, 200)
    for c in ((0, 0), (84, 0), (0, 46), (84, 46)):
        p.line([(*c, 31), (*c, 62)], "dash", key=190)
    p.person(20, 22, 63.6, "v", "hijab", key=235); p.phone(38, 9, 73.6, "s1", key=259)
    p.person(70, 26, 63.6, "p", "short", key=300)
    for x in (28, 56):
        p.box(x + 1.2, 28, 63.6 + 12, .8, 3, 5, "g", key=400); p.disc(x + 2.4, 29.6, 79, .7, "ok", key=401)
    p.camera(84, 6, 82, key=420); p.camera(1.4, 40, 87, key=421)
    p.ap(42, 38, 64, key=300, waves=True)
    # evil twin outside
    p.box(98, 58, 0, 14, 10, 8, "w"); p.router(101, 60, 8, key=176, c="r"); p.person(92, 74, 0, "r", "pawn")
    a, b = P(105, 62, 16)
    p.add(177, "".join(f'<path class="wvr" d="M{a-r:.1f},{b-r*.55:.1f}A{r*1.15:.1f},{r*1.15:.1f} 0 0 1 {a+r:.1f},{b-r*.55:.1f}"/>' for r in (5, 9, 13)), [])
    p.person(60, 76, 0, "q", "long"); p.phone(66, 74, 9, "s1", key=150)
    p.plant(-6, 60, 0, 2); p.plant(4, 82, 0, 1.6)
    p.tag(1, 42, 38, 80).tag(2, 104, 62, 31).tag(3, 91, 7, 90).tag(4, 60, 32, 86).tag(5, 60, 76, 36)
    return p


# ------------------------------------------------------------------ week 13: divided network and a rented cloud
def w13_split():
    p = Plate("Cerdas Les office divided into three network zones, with a rented cloud above", pad=10)
    zones = [(0, "q", "s"), (46, "y", "t"), (92, "b", "g")]
    for i, (x, c, _) in enumerate(zones):
        p.box(x, 0, -2, 42, 66, 2, "f", key=-1000 + i)
        p.box(x, 0, 0, 42, 1.4, 9, c, key=-900 + i); p.box(x, 1.4, 0, 1.4, 64.6, 9, c, key=-900 + i)
    p.table(10, 12, 24, 12, 11); p.laptop(17, 14, 11, "s1", key=50); p.person(22, 7, 0, "v", "hijab", key=28)
    p.table(10, 40, 24, 12, 11); p.laptop(17, 42, 11, "s1", key=78); p.person(22, 35, 0, "p", "short", "k2", key=56)
    p.rack(58, 14, 0, 26, units=5, key=82); p.db(78, 20, 0, 5.4, "y", key=98); p.lock(62, 42, 0, 2, "v", key=112)
    p.camera(93.4, 12, 22, key=100); p.box(104, 12, 0, 12, 9, 9, "n"); p.box(106, 13, 9, 8, 5, 2, "g", key=127)
    p.phone(118, 40, 0, "s1", key=160); p.person(108, 34, 0, "q", "long"); p.person(124, 56, 0, "p", "short", key=180)
    # gate between zones: firewall router in front
    p.box(56, 72, -2, 24, 14, 2, "f", key=100); p.router(64, 75, 0, key=152)
    for x in (21, 67, 113):
        p.cable([(x, 66, 0), (x, 78, 0), (68, 78, 0)], "cg", key=130)
    p.cloud(68, -4, 62, 27, "n", key=500, h=7)
    p.box(56, -10, 69, 9, 9, 8, "b", key=501); p.box(69, -10, 69, 9, 9, 8, "y", key=502)
    p.line([(67, 12, 27), (67, 6, 58)], "dash", key=490)
    p.tag(1, 14, 60, 4).tag(2, 60, 60, 4).tag(3, 106, 60, 4).tag(4, 78, 84, 0).tag(5, 80, -10, 86)
    return p


# ------------------------------------------------------------------ week 14: two depots, one tunnel
def w14_depots():
    p = Plate("Two Trans Cepat depots joined by an encrypted tunnel, each behind a gate", pad=10)
    p.box(0, 0, -1.6, 186, 58, 1.6, "f", key=-1000)
    def depot(x, k):
        p.box(x, 4, 0, 36, 24, 22, "n", key=k)
        p.quad("L", x + 4, 28, 0, 12, 14, "w2 e", key=k + .1)
        for j in range(4): p.line([(x + 4, 28, 3 + j * 3), (x + 16, 28, 3 + j * 3)], "ln2", key=k + .2)
        p.quad("L", x + 21, 28, 8, 11, 8, "sky e", key=k + .1)
        p.quad("L", x + 3, 28, 17, 30, 3.4, "r1 s", key=k + .1)
        p.quad("R", x + 36, 9, 8, 12, 8, "sky e", key=k + .1)
    depot(4, 40); depot(142, 170)
    # tunnel
    a0, b0 = P(52, 18, 5); a1, b1 = P(134, 18, 5)
    p.add(100, f'<path class="v2 e" d="M{a0-4:.1f},{b0+5.4:.1f}L{a1-4:.1f},{b1+5.4:.1f}A6,7.4 -24 0 0 {a1+4:.1f},{b1-5.4:.1f}L{a0+4:.1f},{b0-5.4:.1f}A6,7.4 -24 0 0 {a0-4:.1f},{b0+5.4:.1f}Z"/>'
               f'<path class="v1" d="M{a0+3.4:.1f},{b0-4.6:.1f}L{a1+3.2:.1f},{b1-4.8:.1f}l-3,2.6L{a0+.6:.1f},{b0-1.4:.1f}Z"/>'
               + "".join(f'<path class="ln2" d="M{a0+(a1-a0)*t-4:.1f},{b0+(b1-b0)*t+5.4:.1f}A6,7.4 -24 0 0 {a0+(a1-a0)*t+4:.1f},{b0+(b1-b0)*t-5.4:.1f}"/>' for t in (.17, .33, .5, .67, .83)), [(a0 - 6, b0 - 8), (a1 + 6, b1 + 8)])
    # gates
    for x, k in ((42, 74), (134, 166)):
        p.box(x, 14, 0, 3, 3, 14, "v", key=k); p.box(x, 24, 0, 3, 3, 14, "v", key=k + 10); p.box(x, 14, 14, 3, 13, 2.4, "v", key=k + 11)
    # van
    x, y = 60, 40
    for wx in (x + 5, x + 21):
        a, b = P(wx, y + 11, 3); p.add(125, f'<ellipse class="ink" cx="{a:.1f}" cy="{b:.1f}" rx="2.9" ry="3.8" transform="rotate(-18 {a:.1f} {b:.1f})"/>', [])
    p.box(x, y, 2.6, 21, 11, 13, "n", key=121); p.box(x + 21, y, 2.6, 7, 11, 7, "r", key=122); p.poly([(x + 21, y, 9.6), (x + 21, y + 11, 9.6), (x + 21, y + 11, 15.6), (x + 21, y, 15.6)], "sky e", key=122.1)
    p.quad("L", x + 2, y + 11, 7, 17, 4, "r1 s", key=121.1)
    p.person(112, 46, 0, "r", "pawn"); p.person(30, 42, 0, "v", "cap"); p.person(160, 44, 0, "q", "hijab")
    p.box(46, 44, 0, 8, 7, 6, "w"); p.line([(108, 40, 16), (100, 26, 11)], "dashr", key=300)
    p.tag(1, 44, 20, 26).tag(2, 78, 18, 19).tag(3, 112, 46, 36).tag(4, 70, 52, 2).tag(5, 160, 44, 35)
    return p


# ------------------------------------------------------------------ week 15: the response desk
def w15_desk():
    p = Plate("The response desk: logs on the screens, a timeline on the wall, one unplugged computer", pad=10)
    p.room(110, 78, 42)
    p.quad("L", 14, 0, 13, 56, 24, "paper e", key=-990)                    # wall timeline
    p.line([(18, 0, 24), (66, 0, 24)], "ln", key=-989)
    for i, c in enumerate(("v1", "y1", "r1", "r1", "v1")):
        x = 21 + i * 10.6
        p.quad("L", x - 2.6, 0, 26.4 if i % 2 else 17, 6.4, 5, c + " s", key=-988); p.line([(x, 0, 24), (x, 0, 26.4 if i % 2 else 22)], "ln2", key=-988); p.disc(x, 0, 24, .8, "ink", key=-987)
    a, b = P(88, 0, 27)
    p.add(-988, f'<g transform="translate({a:.1f} {b:.1f}) matrix(.866 .5 0 1 0 0)"><circle class="paper e" r="6.4"/><path class="ln" d="M0,0V-4.4M0,0L3.2,1.6"/></g>', [])
    p.table(18, 24, 58, 15, 12)
    p.monitor(24, 28, 12, "s1", key=100, w=14, h=9); p.monitor(42, 28, 12, "s1", key=100.2, w=14, h=9); p.laptop(62, 30, 12, "s1", key=101)
    p.rows("L", 25.4, 29.3, 21, 11, 5, 1.4, "t", key=100.5)
    p.rows("L", 43.4, 29.3, 21, 11, 5, 1.4, "t", key=100.5); p.line([(43.4, 29.3, 18.2), (53, 29.3, 18.2)], "tr", key=100.6)
    p.person(20, 52, 0, "v", "short"); p.person(66, 48, 0, "q", "hijab")
    p.box(84, 44, 0, 15, 11, 9, "w"); p.monitor(87, 46, 9, "g1l", key=156, w=9, h=6)
    p.cable([(92, 56, 0), (92, 63, 0), (86, 66, 0)], "cr"); p.cable([(76, 70, 0), (58, 70, 0), (50, 74, 0)], "cr"); p.box(82, 64.6, 0, 4, 2.6, 1.6, "r", key=170)
    p.box(4, 58, 0, 9, 12, 14, "n"); p.quad("R", 13, 60, 8, 8, 4.4, "n1 e", key=90); p.quad("R", 13, 60, 2, 8, 4.4, "n1 e", key=90)
    p.phone(68, 27, 12, "s1", key=99); p.plant(102, 8, 0, 1.5)
    p.tag(1, 34, 40, 12).tag(2, 40, 0, 43).tag(3, 93, 48, 25).tag(4, 78, 66, 4).tag(5, 66, 48, 37)
    return p


# ------------------------------------------------------------------ section drawings
def w5_specimens():
    p = Plate("Six kinds of malware shown as objects on plinths", pad=8)
    for i in range(6):
        x, y = (i % 3) * 44, (i // 3) * 40
        p.box(x, y, 0, 30, 24, 4, "n", key=x + y - 60)
    k = 4
    # virus: a sheet with a red patch
    p.quad("L", 7, 14, k, 14, 17, "paper e", key=30); p.rows("L", 9, 14, k + 13.4, 10, 4, 2.4, "t", key=30.1); p.quad("L", 13, 14, k + 2, 7, 5.4, "r1 e", key=30.2)
    # worm: a chain of small red boxes moving on
    for j in range(4): p.box(46 + j * 6.6, 8 + (j % 2) * 5, k, 5, 5, 4 + j * 1.6, "r", key=60 + j)
    # trojan: a gift with red inside
    p.box(95, 6, k, 13, 12, 10, "y", key=115); p.quad("L", 99.8, 18, k, 3, 10, "paper s", key=115.1); p.quad("R", 108, 10.6, k, 3, 10, "paper s", key=115.1); p.box(97, 8, k + 10, 9, 8, 2.6, "r", key=115.2)
    p.poly([(94, 5, k + 12), (108, 5, k + 17), (108, 18, k + 17), (94, 18, k + 12)], "y1 e", key=115.3)
    # ransomware: chained box with a lock
    p.box(6, 45, k, 17, 13, 11, "b", key=80); p.lock(10.5, 55, k + 1, 1.05, "r", key=81)
    # spyware: a screen with an eye
    p.monitor(50, 48, k, "s1", key=116, w=17, h=12); a, b = P(58.5, 49.2, k + 8.4)
    p.add(116.2, f'<g transform="translate({a:.1f} {b:.1f}) matrix(.866 .5 0 1 0 0)"><path class="paper e" d="M-6,0Q0,-6.4 6,0Q0,6.4 -6,0Z"/><circle class="r2 e" r="2.5"/><circle class="ink" r="1"/></g>', [])
    # botnet: one red router steering three machines
    p.router(97, 45, k + 7, key=165, c="r"); p.box(98, 45.6, k, 6, 4, 7, "n", key=164.5)
    for j, (u, v) in enumerate(((91, 56), (101, 58), (111, 53))): p.box(u, v, k, 5, 4, 4.4, "g", key=u + v + 25); p.line([(101, 50, k + 8), (u + 2.5, v + 2, k + 4.4)], "dashr", key=u + v + 26)
    for i in range(6):
        p.tag(i + 1, (i % 3) * 44 + 3, (i // 3) * 40 + 25, 1)
    return p


def w9_crowd():
    p = Plate("A crowd of red pawns fills the counter while the real customer waits outside", pad=8)
    p.box(0, 0, -1.6, 130, 60, 1.6, "f", key=-1000)
    p.box(8, 6, 0, 12, 46, 12, "w", key=40); p.box(7, 5, 12, 14, 48, 1.2, "n", key=41); p.person(4, 24, 0, "v", "cap", key=20); p.monitor(11, 32, 13.2, "s1", key=42, face="R")
    for i in range(15):
        p.person(32 + (i // 3) * 12 + (i % 2) * 2, 12 + (i % 3) * 16, 0, "r", "pawn", s=.92)
    p.person(112, 30, 0, "q", "long")
    p.tag(1, 4, 24, 38).tag(2, 56, 10, 34).tag(3, 112, 30, 36)
    return p


def w11_purdue():
    p = Plate("Factory network below, office network above, a guarded zone between them", pad=8)
    def slab(z, c, k): p.box(0, 0, z, 92, 40, 2.4, c, key=k)
    slab(0, "n", 0)
    p.box(8, 8, 2.4, 52, 9, 7, "g", key=70)
    for j in range(4): p.box(12 + j * 12, 10, 9.4, 6, 5, 5, "w", key=71 + j)
    p.box(70, 8, 2.4, 10, 10, 14, "b", key=90); p.cyl(75, 13, 16.4, 2, 5, "n", key=91); p.person(38, 31, 2.4, "v", "cap", key=95)
    slab(50, "v", 1000)
    p.box(24, 12, 52.4, 16, 12, 11, "n", key=1060); p.shield(32, 24, 53.4, .8, "v", key=1061); p.rack(58, 12, 52.4, 18, units=4, key=1090)
    slab(100, "n", 2000)
    p.box(10, 9, 102.4, 22, 10, 9, "w", key=2050); p.laptop(17, 11, 111.4, "s1", key=2051); p.person(40, 16, 102.4, "q", "hijab", key=2064)
    p.box(54, 9, 102.4, 22, 10, 9, "w", key=2070); p.monitor(60, 12, 111.4, "s1", key=2071, w=10); p.person(83, 22, 102.4, "p", "short", key=2120)
    p.tag(1, 0, 40, 105).tag(2, 0, 40, 55).tag(3, 0, 40, 5)
    return p


def w14_crypt():
    p = Plate("One key for both sides, a pair of keys, and a press that makes a fixed-size print", pad=8)
    p.box(0, 0, -1.6, 156, 46, 1.6, "f", key=-1000)
    # one shared key
    p.lock(18, 14, 0, 2, "g", key=40)
    for x in (8, 38): p.box(x - 3, 30, 0, 7, 6, 3, "n", key=x + 34); p.key_(x + .4, 33, 18, 1.4, "y", key=x + 36)
    # a pair
    p.lock(70, 14, 0, 2, "g", key=92)
    p.box(57, 30, 0, 7, 6, 3, "n", key=91); p.key_(60.4, 33, 18, 1.4, "v", key=93); p.box(87, 30, 0, 7, 6, 3, "n", key=121); p.key_(90.4, 33, 18, 1.4, "r", key=123)
    # hash press
    p.box(114, 8, 0, 26, 16, 5, "g", key=138); p.box(116, 10, 5, 3, 3, 20, "g", key=131); p.box(135, 10, 5, 3, 3, 20, "g", key=149); p.box(121, 9, 14, 13, 13, 5, "b", key=145); p.box(126, 13, 19, 3, 3, 8, "g", key=145.5); p.box(114, 8, 25, 26, 8, 4, "g", key=150)
    p.sheet(121, 9.5, 5.2, 12, 14, key=144, n=5); p.box(120, 32, 0, 14, 6, 2.4, "y", key=165)
    for j in range(6): p.quad("L", 121.4 + j * 2, 38, .7, 1.2, 1.1, "ink", key=166)
    p.tag(1, 22, 46, 0).tag(2, 74, 46, 0).tag(3, 126, 46, 0)
    return p


def w13_models():
    p = Plate("Three stacks of the same six blocks. Green blocks are run by the provider, yellow blocks by the customer", pad=8)
    for m, mine in enumerate((4, 2, 1)):                                  # IaaS, PaaS, SaaS: how many blocks from the top are ours
        x = m * 48
        for j in range(6):
            ours = j >= 6 - mine
            p.box(x, 0, j * 9, 28, 22, 8, "y" if ours else "v", key=x + j)
        p.tag(m + 1, x + 14, 32, 0)
    return p


def w15_loop():
    p = Plate("Six stations in a ring around a table with the plan on it", pad=8)
    import math as M
    p.cyl(0, 0, -2, 62, 2, "f", key=-1000)
    p.cyl(0, 0, 0, 15, 9, "w", key=0); p.sheet(-8, -7, 9.1, 15, 13, key=1, n=5)
    for i, c in enumerate(("n", "b", "v", "y", "r", "v")):
        t = M.radians(-135 + i * 60)
        x, y = 43 * M.cos(t), 43 * M.sin(t)
        p.cyl(x, y, 0, 11, 4, c, key=x + y)
        kk = x + y + 1
        if i == 0: p.box(x - 5, y - 4, 4, 10, 8, 9, "w", key=kk); p.sheet(x - 3.6, y - 3, 13.1, 7, 6, key=kk + .1, n=3)
        if i == 1: p.monitor(x - 6, y - 1, 4, "s1", key=kk, w=12, h=8); p.rows("L", x - 4.6, y + .3, 12, 9, 3, 1.8, "t", key=kk + .1)
        if i == 2: p.shield(x, y, 4, 1.25, "v", key=kk)
        if i == 3: p.ap(x, y, 5, key=kk, c="r", wc="wvr"); p.cyl(x, y, 4, 4.4, 1.4, "n", key=kk - .1)
        if i == 4: p.person(x - 3, y + 2, 4, "v", "cap", key=kk); p.lock(x + 2, y - 3, 4, .9, "r", key=kk - .2)
        if i == 5: p.rack(x - 4, y - 4, 4, 15, units=3, key=kk)
        u, v = 59 * M.cos(t), 59 * M.sin(t)
        p.tag(i + 1, *((-47, -28, 0) if i == 0 else (u, v, 0)))
    return p


def w_review(kind):
    """The four assessment weeks share one classroom. The board and the table show what is assessed."""
    T = {4: "A student explains a network map on the board", 8: "A student defends one square of a risk grid", 12: "A student points at one red line in a printed log", 16: "The lab table with router, switch and rack, and a clock on the wall"}
    p = Plate(T[kind], pad=10)
    p.room(100, 72, 42)
    p.quad("L", 18, 0, 12, 50, 26, "paper e", key=-990)
    if kind == 4:
        p.line([(28, 0, 32), (43, 0, 25), (58, 0, 32)], "cb", key=-989); p.line([(43, 0, 25), (43, 0, 17)], "cb", key=-989)
        for x, z, c in ((25, 29.5, "v1"), (40, 22.5, "b1"), (55, 29.5, "y1"), (40, 14.5, "n2")): p.quad("L", x, 0, z, 6, 5, c + " s", key=-988)
    if kind == 8:
        for r in range(4):
            for q in range(4): p.quad("L", 27 + q * 8, 0, 14 + r * 5.6, 7.2, 4.9, ("v1" if q + r < 3 else "y1" if q + r < 5 else "r1") + " s", key=-988)
    if kind == 12:
        p.rows("L", 22, 0, 34.5, 40, 8, 2.7, "t", key=-989); p.line([(22, 0, 23.7), (56, 0, 23.7)], "cr", key=-988)
    if kind == 16:
        p.rows("L", 22, 0, 34, 26, 5, 3, "t", key=-989); p.shield(57, .4, 20, 1.3, "v", key=-988)
    a, b = P(84, 0, 28)
    p.add(-988, f'<g transform="translate({a:.1f} {b:.1f}) matrix(.866 .5 0 1 0 0)"><circle class="paper e" r="6"/><path class="ln" d="M0,0V-4.2M0,0L3,1.5"/></g>', [])
    if kind == 16:
        p.table(20, 26, 52, 18, 12)
        p.router(26, 32, 12, key=100); p.switch(40, 32, 12, key=101); p.laptop(60, 31, 12, "s1", key=103)
        p.cable([(34, 34, 12.2), (41, 34, 12.2)], "cb", key=102); p.cable([(54, 34, 12.2), (61, 34, 12.2)], "cb", key=102)
        p.rack(84, 12, 0, 26, units=5); p.sheet(30, 38, 12.1, 6, 5, key=104, n=3)
        p.person(56, 54, 0, "q", "hijab"); p.person(12, 46, 0, "v", "short")
    else:
        p.person(76, 14, 0, "q", "hijab" if kind != 8 else "short", key=60)
        p.table(24, 40, 40, 14, 11)
        for x in (28, 40): p.sheet(x, 43, 11.1, 6, 8, key=90, n=4)
        p.laptop(54, 43, 11, "s1", key=101)
        p.person(34, 62, 0, "v", "short" if kind != 8 else "long"); p.person(52, 62, 0, "p", "long" if kind == 4 else "cap" if kind == 12 else "hijab", skin="k2")
    p.plant(6, 60 if kind != 16 else 8, 0, 1.6)
    return p


# ------------------------------------------------------------------ practice pages
def p_vm():
    p = Plate("A student laptop with a separate practice computer inside it, and a saved copy beside it", pad=10)
    p.box(0, 0, -2, 118, 62, 2, "f", key=-1000)
    p.box(8, 14, 0, 74, 40, 3, "g", key=10); p.quad("T", 14, 34, 3, 62, 12, "k2f", key=11)          # the laptop, seen large
    p.box(8, 12, 3, 74, 2.4, 44, "g", key=8); p.quad("L", 11, 14.4, 6, 68, 38, "sky e", key=9)
    p.quad("L", 34, 14.5, 9, 41, 31, "paper e", key=9.1); p.quad("L", 34, 14.6, 36, 41, 4, "ink", key=9.2)   # the machine in its window
    p.rows("L", 38, 14.6, 32, 24, 5, 4, "t", key=9.3)
    p.quad("L", 14, 14.5, 32, 13, 9, "w2", key=9.1); p.quad("L", 14, 14.5, 19, 13, 9, "w2", key=9.1)
    p.box(90, 18, 0, 18, 14, 3, "y", key=120); p.box(91, 19, 3, 16, 12, 3, "n", key=121); p.box(92, 20, 6, 14, 10, 3, "y", key=122)
    p.person(100, 50, 0, "q", "hijab", key=170)
    p.tag(1, 20, 14, 46).tag(2, 72, 14, 36).tag(3, 99, 25, 14)
    return p


def p_net():
    p = Plate("The shop network of the practice: guest, staff and server, joined by one router", pad=10)
    for i, (x, c) in enumerate(((0, "q"), (46, "y"), (92, "b"))):
        p.box(x, 0, -2, 42, 46, 2, "f", key=-1000 + i); p.box(x, 0, 0, 42, 1.4, 8, c, key=-900 + i); p.box(x, 1.4, 0, 1.4, 44.6, 8, c, key=-900 + i)
    p.person(16, 12, 0, "p", "long"); p.phone(24, 22, 0, "s1", key=60)
    p.table(56, 12, 22, 12, 11); p.laptop(63, 14, 11, "s1", key=96); p.person(68, 7, 0, "v", "hijab", key=74)
    p.rack(108, 12, 0, 26, units=5, key=125)
    p.box(54, 54, -2, 26, 14, 2, "f", key=100); p.router(63, 58, 0, key=152); p.lock(74, 58, 0, 1.3, "v", key=154)
    for x in (21, 67, 113): p.cable([(x, 46, 0), (x, 60, 0), (67, 60, 0)], "cg", key=110)
    p.tag(1, 10, 40, 4).tag(2, 56, 40, 4).tag(3, 104, 40, 4).tag(4, 60, 68, 0)
    return p


HERO = {1: w1_shop, 2: w2_chain, 3: w3_warehouse, 5: w5_clinic, 6: w6_keys, 7: w7_workshop, 9: w9_lan, 10: w10_web, 11: w11_kos, 13: w13_split, 14: w14_depots, 15: w15_desk,
        **{k: (lambda k=k: w_review(k)) for k in (4, 8, 12, 16)}}
FIG = {"gates": w1_gates, "layers": w1_layers, "people": w2_people, "spread": w5_spread, "factors": w6_factors,
       "specimens": w5_specimens, "crowd": w9_crowd, "purdue": w11_purdue, "crypt": w14_crypt, "models": w13_models, "loop": w15_loop, "vm": p_vm, "net": p_net}
