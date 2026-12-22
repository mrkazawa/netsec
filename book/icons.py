# -*- coding: utf-8 -*-
"""Small drawings for the browser exercises, from the same kit as the chapter drawings."""
import re
from iso import Plate


def _web(p): p.monitor(0, 0, 0); p.rows("L", 1.4, 3.2, 8, 5, 3, 1.3, "t", key=99)
def _car(p):
    p.box(0, 0, 1.2, 15, 7, 3.4, "b"); p.box(3.5, .8, 4.6, 8, 5.4, 3, "b", key=30); p.quad("L", 4.4, 6.3, 5.2, 6.2, 1.8, "sky e", key=31)


def _build(p):
    p.box(0, 0, 0, 12, 10, 18, "n")
    for z in (3, 8, 13):
        p.quad("L", 1.6, 10.1, z, 3.4, 2.6, "sky e", key=90); p.quad("L", 7, 10.1, z, 3.4, 2.6, "sky e", key=90)


ICONS = {
    "person": lambda p: p.person(0, 0, 0, "p", "short"),
    "bad": lambda p: p.person(0, 0, 0, "r", "pawn"),
    "router": lambda p: p.router(0, 0, 0),
    "switch": lambda p: p.switch(0, 0, 0),
    "laptop": lambda p: p.laptop(0, 0, 0, "s1"),
    "botpc": lambda p: p.laptop(0, 0, 0, "r2"),
    "server": lambda p: p.rack(0, 0),
    "badserver": lambda p: p.rack(0, 0, c="r"),
    "sheet": lambda p: (p.box(0, 0, 0, 9, 11, 1.4, "n"), p.sheet(.8, .8, 1.5, 7.6, 9.4, key=50, n=6)),
    "db": lambda p: p.db(0, 0, r=7, h=4.6),
    "cloud": lambda p: p.cloud(0, 0, 0, r=13, c="n", h=4),
    "phone": lambda p: p.bigphone(0, 0, 0),
    "building": _build,
    "key": lambda p: p.key_(0, 0, 0, 2.0),
    "lock": lambda p: p.lock(0, 0, 0, 1.6),
    "shield": lambda p: p.shield(0, 0, 0, 1.6),
    "web": _web,
    "camera": lambda p: p.camera(0, 0, 0),
    "box": lambda p: p.box(0, 0, 0, 13, 10, 6, "g"),
    "tv": lambda p: p.monitor(0, 0, 0, w=15, h=9),
    "bulb": lambda p: (p.cyl(0, 0, 0, 2.2, 3, "g"), p.cyl(0, 0, 3, 3.6, 5, "y")),
    "car": _car,
    "tank": lambda p: p.cyl(0, 0, 0, 6, 12, "b"),
    "ap": lambda p: p.ap(0, 0, 0),
    "apx": lambda p: p.ap(0, 0, 0, c="r", wc="wvr"),
}


def sheet(names):
    """Hidden SVG with one symbol per icon, each centred in a square."""
    out = []
    for n in names:
        p = Plate("", pad=1)
        ICONS[n](p)
        s = p.svg()
        x, y, w, h = map(float, re.search(r'viewBox="(\S+) (\S+) (\S+) (\S+)"', s).groups())
        k = max(w, h)
        body = re.sub(r"^<svg[^>]*>|</svg>$", "", s)
        out.append(f'<symbol id="i-{n}" viewBox="{x - (k - w) / 2:.1f} {y - (k - h) / 2:.1f} {k:.1f} {k:.1f}"><g class="plate">{body}</g></symbol>')
    return f'<svg class="plate rg-icons" aria-hidden="true">{"".join(out)}</svg>'
