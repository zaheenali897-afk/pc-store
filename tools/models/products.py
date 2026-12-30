"""The six homepage products and the processor's socket, modelled from the owner's reference photos. Each function returns its movable parts.

Outside: shape, proportions, colours and printed names follow the photos. Maker names are set in plain type, and
logo artwork is left out. Inside: typical construction for that kind of part, because the photos do not show it.
"""
import math

import numpy as np
from mathutils import Matrix, Vector
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

from kit import Part, brushed, circle, colour_image, font, grain, legend_atlas, mat, pcb, print_image, rounded


def common():
    brush, fine = brushed(), grain()
    return {
        "alu": mat("alu", (0.62, 0.65, 0.70), 1, 0.30, normal=brush, bump=0.35),
        "dark_alu": mat("dark_alu", (0.050, 0.054, 0.062), 1, 0.40, normal=brush, bump=0.5),
        "black_alu": mat("black_alu", (0.022, 0.024, 0.028), 0.9, 0.44, normal=brush, bump=0.5),
        "nickel": mat("nickel", (0.70, 0.70, 0.71), 1, 0.20),
        "copper": mat("copper", (0.86, 0.40, 0.23), 1, 0.24, normal=brush, bump=0.25),
        "gold": mat("gold", (0.93, 0.66, 0.26), 1, 0.24),
        "plastic": mat("plastic", (0.014, 0.015, 0.018), 0, 0.48, normal=fine, bump=0.4),
        "gloss": mat("gloss", (0.006, 0.007, 0.010), 0, 0.12, coat=0.8),
        "rubber": mat("rubber", (0.010, 0.011, 0.013), 0, 0.82, normal=fine, bump=0.7),
        "chip": mat("chip", (0.018, 0.019, 0.021), 0, 0.42, normal=fine, bump=0.25),
        "ceramic": mat("ceramic", (0.46, 0.38, 0.29), 0, 0.38),
        "white": mat("white", (0.62, 0.66, 0.72), 0, 0.4),
        "pad": mat("pad", (0.24, 0.27, 0.33), 0, 0.88, normal=fine, bump=0.5),
    }


def board_material(seed, rough=0.36, **kw):
    colour, normal = pcb(seed, **kw)
    return mat(f"pcb{seed}", (1, 1, 1), 0, rough, image=colour, normal=normal, bump=0.6)


def printed(name, size, draw, metal=0.0, rough=0.45, glow=0.0):
    sheet = print_image(name, size, draw)
    return mat(name, (1, 1, 1), metal, rough, printed=sheet, glow_image=sheet if glow else None, strength=glow)


def words(name, text, size, px, colour, weight=800, width=125, spacing=0, **kw):
    """One line of plain type."""
    def draw(d):
        face = font(px, weight, width)
        total = sum(d.textlength(c, font=face) + spacing for c in text) - spacing
        x = (size[0] - total) / 2
        for c in text:
            d.text((x, size[1] / 2), c, fill=colour, font=face, anchor="lm")
            x += d.textlength(c, font=face) + spacing
    return printed(name, size, draw, **kw)


def capacitors(part, m, spots, z, r=0.032, h=0.09, top="alu"):
    for x, y in spots:
        part.cyl((x, y, z + h / 2), r, h, m["dark_alu"], 20, bevel=0.005)
        part.cyl((x, y, z + h), r * 0.82, 0.004, m[top], 20, bevel=0)


def mirrored(points):
    return points + [(-x, y) for x, y in reversed(points)]


# ---------- graphics card ----------

def gpu():
    m = common()
    board = board_material(11)
    satin = mat("satin", (0.185, 0.198, 0.222), 0.92, 0.33, normal=brushed(), bump=0.45)
    fans = [-0.898, -0.010, 0.885]
    outline = [(-1.41, -0.44), (-0.645, -0.52), (1.41, -0.50), (1.41, 0.27), (1.245, 0.495), (-1.41, 0.495)]
    openings = unary_union([Point(x, 0).buffer(0.412, 32) for x in fans])

    back = Part("backplate", (0, 0, -0.62))
    plate = Polygon([(-1.41, -0.44), (1.40, -0.47), (1.40, 0.27), (1.24, 0.495), (-1.41, 0.495)])
    vents = unary_union([affinity.skew(box(0.62 + i * 0.105, -0.30, 0.67 + i * 0.105, 0.30), 18, 0, "center") for i in range(7)])
    back.shape(plate.difference(vents), -0.155, -0.132, satin, bevel=0.004)
    back.shape(Polygon([(-1.30, 0.40), (-0.42, 0.40), (-0.10, -0.36), (-1.30, -0.36)]), -0.163, -0.150, m["dark_alu"], bevel=0.004)
    for x, y in [(-1.36, 0.45), (-1.36, -0.40), (0.52, 0.42), (0.52, -0.42), (-0.33, 0.32), (0.23, 0.32), (-0.33, -0.28), (0.23, -0.28)]:
        back.cyl((x, y, -0.158), 0.028, 0.014, m["nickel"], 24)
        back.cyl((x, y, -0.166), 0.012, 0.004, m["chip"], 6, bevel=0)

    card = Part("pcb", (0, 0, -0.30))
    card.prism(rounded(-1.38, -0.50, 0.62, 0.47, 0.03), -0.075, -0.058, board, planar=(-1.38, -1.4, 0.62, 0.6), bevel=0.002)
    for side in (-1, 1):
        for i in range(8):
            x, y = -0.05 + side * (0.40 + (i // 4) * 0.14), 0.36 - (i % 4) * 0.22
            card.box((x, y, -0.035), (0.085, 0.16, 0.045), m["chip"], 0.005)
            card.box((x, y, -0.0125), (0.052, 0.10, 0.002), m["dark_alu"], 0)
    for i in range(8):
        y = 0.37 - i * 0.105
        card.box((-0.85, y, -0.028), (0.085, 0.085, 0.060), m["chip"], 0.008)
        card.box((-0.85, y, 0.0025), (0.055, 0.055, 0.002), m["dark_alu"], 0)
        card.box((-0.965, y, -0.050), (0.060, 0.060, 0.016), m["chip"], 0.002)
    capacitors(card, m, [(-1.10 + (i % 2) * 0.075, 0.38 - (i // 2) * 0.105) for i in range(14)], -0.058, 0.024, 0.07)
    for i in range(48):
        card.box((-0.32 + (i % 12) * 0.048, (0.41, 0.27, -0.27, -0.33)[i // 12], -0.051), (0.028, 0.014, 0.014), m["ceramic"], 0.002, segments=1)
    card.box((0.46, 0.41, -0.01), (0.24, 0.11, 0.09), m["plastic"], 0.006)
    for i in range(8):
        card.box((0.36 + i * 0.028, 0.467, -0.01), (0.014, 0.006, 0.030), m["gold"], 0, segments=1)

    pcie = Part("pcie", (0, 0, -0.30))
    pcie.box((-0.54, -0.565, -0.0665), (0.83, 0.15, 0.0165), board, 0.002, planar=(-1.0, -0.7, 0.0, 0.0))
    for i in range(37):
        if i != 5:
            for z in (-0.0577, -0.0753):
                pcie.box((-0.93 + i * 0.0215, -0.580, z), (0.013, 0.105, 0.0016), m["gold"], 0)

    chip = Part("chip", (0, 0, 0.02))
    green = board_material(12, size=(512, 512), base=(14, 34, 30), trace=(26, 58, 50))
    chip.prism(rounded(-0.29, -0.24, 0.19, 0.24, 0.012), -0.058, -0.044, green, planar=(-0.29, -0.24, 0.19, 0.24), bevel=0.001)
    chip.prism(rounded(-0.28, -0.23, 0.18, 0.23, 0.02), -0.044, -0.034, m["nickel"], [rounded(-0.23, -0.18, 0.13, 0.18, 0.02)[::-1]], bevel=0.002)
    chip.box((-0.05, 0, -0.034), (0.25, 0.25, 0.020), mat("silicon", (0.09, 0.11, 0.18), 0.75, 0.10, coat=0.8), 0.001)
    for i in range(32):
        a = 2 * math.pi * i / 32
        chip.box((-0.05 + 0.155 * max(-1, min(1, 1.4 * math.cos(a))), 0.155 * max(-1, min(1, 1.4 * math.sin(a))), -0.040), (0.012, 0.008, 0.006), m["ceramic"], 0, segments=1)

    pads = Part("thermal", (0, 0, 0.22))
    for side in (-1, 1):
        for i in range(2):
            pads.box((-0.05 + side * (0.40 + i * 0.14), 0.03, -0.004), (0.09, 0.82, 0.012), m["pad"], 0.003)
    pads.box((-0.05, 0, -0.018), (0.235, 0.235, 0.004), mat("paste", (0.33, 0.35, 0.38), 0.3, 0.55), 0.001)
    pads.box((-0.85, 0.0, 0.009), (0.09, 0.80, 0.010), m["pad"], 0.003)

    sink = Part("heatsink", (0, 0, 0.50))
    sink.box((-0.05, 0, 0.004), (0.50, 0.50, 0.034), m["copper"], 0.006)
    for i in range(6):
        y = -0.33 + i * 0.132
        ends = 1.24 - 0.05 * (i % 2)
        path = [(-ends, y, 0.10), (-0.60, y, 0.10), (-0.42, y * 0.72, 0.045), (-0.3, y * 0.62, 0.03), (0.2, y * 0.62, 0.03), (0.32, y * 0.72, 0.045), (0.50, y, 0.10), (ends, y, 0.10)]
        smooth = []
        for a, b in zip(path, path[1:]):
            smooth += [tuple(a[k] + (b[k] - a[k]) * t / 3 for k in range(3)) for t in range(3)]
        sink.tube(smooth + [path[-1]], 0.030, m["copper"], 12)
    for i in range(84):
        x = -1.33 + i * 0.0320
        # The last fins are cut back to follow the slanted corner of the shroud.
        low, high = -0.44 + 0.02 * (i % 2), min(0.46 - 0.02 * (i % 2), 0.44 - (x - 1.245) * 1.36)
        sink.box((x, (low + high) / 2, 0.160), (0.0050, high - low, 0.14), m["alu"], 0)

    # Slanted metal facets sit on a black frame. The gaps between them are the dark lines in the photos.
    shroud = Part("shroud", (0, 0, 1.16))
    shroud.shape(Polygon(outline).difference(openings), 0.335, 0.362, m["plastic"], bevel=0.004)
    facets = [
        ([(-1.41, 0.495), (-1.05, 0.495), (-0.37, 0.185), (-0.47, 0.0), (-1.27, -0.06), (-1.405, 0.38)], (-0.012, 0.030)),
        ([(-0.985, 0.495), (-0.815, 0.495), (0.53, 0.318), (0.44, -0.10), (0.43, -0.300), (-0.56, -0.150), (-0.45, 0.02), (-0.33, 0.19)], (0.0, -0.022)),
        ([(-0.760, 0.495), (1.245, 0.495), (1.385, 0.305), (0.585, 0.340)], (0.010, 0.060)),
        ([(-1.41, -0.10), (-1.31, -0.11), (-0.62, -0.285), (0.055, -0.513), (-0.645, -0.52), (-1.41, -0.44)], (-0.010, -0.060)),
        ([(0.585, 0.300), (1.41, 0.255), (1.41, -0.455), (1.31, -0.470), (0.47, -0.325), (0.44, 0.10)], (0.026, 0.0)),
        ([(-0.54, -0.290), (0.43, -0.365), (1.24, -0.495), (0.13, -0.512)], (0.0, -0.060)),
    ]
    for corners, (sx, sy) in facets:
        area = Polygon(corners).difference(openings.buffer(0.004)).buffer(-0.007, join_style="mitre")
        cx, cy = area.centroid.coords[0]
        shroud.shape(area, 0.350, 0.384, satin, bevel=0.004, tile=1.2, lift=lambda x, y, sx=sx, sy=sy, cx=cx, cy=cy: sx * (x - cx) + sy * (y - cy))
    for x in fans:
        shroud.prism(circle(x, 0, 0.424, 72), 0.352, 0.376, m["gloss"], [circle(x, 0, 0.410, 72)[::-1]], bevel=0.004)
    for a, b in zip(outline, outline[1:] + outline[:1]):
        deep = 0.12 if a[1] < 0 and b[1] < 0 else 0.44
        shroud.box(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.352 - deep / 2), (math.dist(a, b), 0.022, deep), m["plastic"], 0.005,
                   rot=("Z", math.atan2(b[1] - a[1], b[0] - a[0])))
    for x0, x1, z in ((-1.38, -0.30, 0.24), (-0.24, 0.62, 0.20), (0.68, 1.20, 0.24)):
        shroud.box(((x0 + x1) / 2, 0.508, z), (x1 - x0, 0.016, 0.17), satin, 0.005)
    shroud.box((1.420, -0.10, 0.17), (0.012, 0.52, 0.045), satin, 0.004)

    bracket = Part("bracket", (-0.55, 0, 0.12))
    steel = mat("bracket_steel", (0.12, 0.13, 0.15), 0.9, 0.38)
    bracket.box((-1.435, 0.0, 0.12), (0.014, 1.14, 0.40), steel, 0.004)
    bracket.box((-1.485, 0.565, 0.12), (0.11, 0.014, 0.40), steel, 0.004)
    for y, high in ((0.34, 0.055), (0.13, 0.055), (-0.08, 0.055), (-0.29, 0.060)):
        bracket.box((-1.445, y, 0.02), (0.05, 0.16, high), m["alu"], 0.004)
        bracket.box((-1.457, y, 0.02), (0.05, 0.128, high * 0.62), m["chip"], 0.002)
    for i in range(11):
        bracket.box((-1.444, 0.42 - i * 0.085, 0.215), (0.006, 0.050, 0.11), m["chip"], 0.002)

    parts = [back, card, pcie, chip, pads, sink, shroud, bracket]
    disc = mat("disc", (0.44, 0.47, 0.52), 1, 0.30, normal=grain(), bump=0.25)
    for n, x in enumerate(fans):
        fan = Part(f"fan{n + 1}", (0, 0, 1.86), (x, 0, 0.31))
        fan.cyl((x, 0, 0.300), 0.148, 0.090, m["gloss"], 56, bevel=0.010)
        fan.cyl((x, 0, 0.347), 0.126, 0.006, disc, 56, bevel=0.002)
        fan.cyl((x, 0, 0.24), 0.10, 0.06, m["plastic"], 32)
        for b in range(11):
            start = 2 * math.pi * b / 11

            def blade(u, v, start=start, x=x):
                """Swept blade with the raised ribs seen in the photos."""
                r = 0.135 + 0.265 * u
                a = start + 0.80 * u ** 1.2 + (v - 0.5) * (0.50 - 0.10 * u)
                lift = (v - 0.5) * (0.085 - 0.025 * u) + 0.012 * math.sin(math.pi * v)
                rib = 0.0050 * max(0, math.sin(v * math.pi * 6)) if 0.05 < u < 0.95 and v < 0.7 else 0
                return (x + r * math.cos(a), r * math.sin(a), 0.31 - lift + rib)

            fan.sheet(blade, 8, 12, 0.006, m["gloss"])
        parts.append(fan)
    return parts


# ---------- keyboard ----------

ROWS = [
    [("ESC", 1), (None, 1)] + [(f"F{i}", 1) for i in range(1, 5)] + [(None, 0.5)] + [(f"F{i}", 1) for i in range(5, 9)] + [(None, 0.5)] + [(f"F{i}", 1) for i in range(9, 13)] + [(None, 0.15), ("PRT", 1), ("SCR", 1), ("PAU", 1)],
    [(k, 1) for k in "`1234567890-="] + [("BACK", 2), (None, 0.15), ("INS", 1), ("HOME", 1), ("PGUP", 1)],
    [("TAB", 1.5)] + [(k, 1) for k in "QWERTYUIOP[]"] + [("\\", 1.5), (None, 0.15), ("DEL", 1), ("END", 1), ("PGDN", 1)],
    [("CAPS", 1.75)] + [(k, 1) for k in "ASDFGHJKL;'"] + [("ENTER", 2.25)],
    [("SHIFT", 2.25)] + [(k, 1) for k in "ZXCVBNM,./"] + [("SHIFT", 2.75), (None, 1.15), ("^", 1)],
    [("CTRL", 1.25), ("WIN", 1.25), ("ALT", 1.25), ("", 6.25), ("ALT", 1.25), ("FN", 1.25), ("MENU", 1.25), ("CTRL", 1.25), (None, 0.15), ("<", 1), ("v", 1), (">", 1)],
]
PITCH = 0.1905
UNITS = 18.15


def key_light(row, x):
    """Backlight colour by position, read from the photos. x runs from 0 to 1 across the keyboard."""
    stops = [
        [(0, (1, 0.0, 0.55)), (0.15, (0.9, 0.35, 0.9)), (0.30, (0.45, 0.65, 1)), (0.42, (0.15, 0.35, 1)), (0.56, (0.1, 0.45, 1)), (0.66, (0.0, 0.9, 0.4)), (0.80, (0.3, 1, 0.1)), (0.88, (0.95, 0.85, 0)), (1, (0, 0.9, 0.35))],
        [(0, (0.8, 0.25, 0.6)), (0.12, (1, 0.25, 0.6)), (0.24, (0.75, 0.85, 1)), (0.40, (0.3, 0.6, 1)), (0.55, (0.15, 0.45, 1)), (0.68, (0, 0.8, 0.6)), (0.78, (0.9, 0.85, 0)), (0.90, (0.9, 0.9, 0)), (1, (0.2, 0.9, 0.2))],
        [(0, (0.8, 0.95, 1)), (0.5, (0.6, 0.9, 1)), (1, (0.45, 0.8, 1))],
        [(0, (0.8, 0.95, 1)), (0.5, (0.55, 0.95, 1)), (1, (0.5, 0.85, 1))],
        [(0, (0, 0.85, 0.85)), (0.14, (0, 0.9, 0.55)), (0.26, (0.25, 1, 0.2)), (0.36, (0.95, 0.9, 0)), (0.46, (0.3, 1, 0.2)), (0.58, (0.1, 0.55, 1)), (0.80, (0.5, 0.8, 1)), (1, (0.3, 0.6, 1))],
        [(0, (0, 0.85, 0.9)), (0.16, (0, 0.9, 0.6)), (0.36, (0.9, 0.85, 0)), (0.62, (0, 0.6, 1)), (1, (0.1, 0.45, 1))],
    ][row]
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        if x <= b:
            t = (x - a) / (b - a)
            return tuple(p + (q - p) * t for p, q in zip(ca, cb))
    return stops[-1][1]


def keyboard():
    m = common()
    keys = []
    for r, row in enumerate(ROWS):
        x = 0.0
        for label, w in row:
            if label is not None:
                keys.append((label, (x + w / 2 - UNITS / 2) * PITCH, (2.5 - r) * PITCH - (0.02 if r else -0.02), w, r))
            x += w
    lights = [key_light(r, x / (UNITS * PITCH) + 0.5) for _, x, _, _, r in keys]
    # One key is a set of parts of its own, detailed enough to open in front of the camera.
    solo = next(i for i, key in enumerate(keys) if key[0] == "G")
    half_w, half_h = UNITS / 2 * PITCH + 0.045, 3 * PITCH + 0.075
    keycap = mat("keycap", (0.010, 0.0105, 0.012), 0, 0.66, normal=grain(), bump=0.5, glow_image=legend_atlas(list(zip([k[0] for k in keys], lights))), strength=1.1)
    # Each key has its own pool of light, brightest over its lamp.
    ramp = np.linspace(-1, 1, 24)
    pool = np.exp(-(ramp[:, None] ** 2 + ramp[None, :] ** 2) / 0.42)[:, :, None]
    palette = np.zeros((240, 240, 3))
    for i, colour in enumerate(lights):
        palette[i // 10 * 24:i // 10 * 24 + 24, i % 10 * 24:i % 10 * 24 + 24] = pool * colour
    glow = mat("key_glow", (0.02, 0.02, 0.02), 0, 0.5, glow_image=colour_image("palette", palette), strength=2.8)
    holes = [[(x - 0.07, y - 0.07), (x - 0.07, y + 0.07), (x + 0.07, y + 0.07), (x + 0.07, y - 0.07)] for _, x, y, _, _ in keys]

    def tint(i):
        """Places a point in its key's pool of light."""
        _, x, y, _, _ = keys[i]
        near = lambda d: max(-0.045, min(0.045, d * 0.33))
        return lambda co, n: ((i % 10 + 0.5) / 10 + near(co.x - x), 1 - (i // 10 + 0.5) / 10 + near(co.y - y))

    # A flat slab: the brushed top plate carries the keys, with no raised edge around them.
    case = Part("case", (0, 0, -0.55))
    case.prism(rounded(-half_w, -half_h, half_w, half_h, 0.035), -0.165, -0.135, m["plastic"], bevel=0.010)
    case.prism(rounded(-half_w, -half_h, half_w, half_h, 0.035), -0.140, -0.052, m["plastic"], [rounded(-half_w + 0.04, -half_h + 0.04, half_w - 0.04, half_h - 0.04, 0.02)[::-1]], bevel=0.006)
    for x in (-1.40, 1.40):
        case.box((x, half_h - 0.14, -0.185), (0.36, 0.08, 0.05), m["rubber"], 0.012)
        case.box((x, -half_h + 0.10, -0.170), (0.36, 0.06, 0.02), m["rubber"], 0.006)

    foam = Part("foam", (0, 0, -0.32))
    foam.prism(rounded(-half_w + 0.05, -half_h + 0.05, half_w - 0.05, half_h - 0.05, 0.02), -0.133, -0.106, m["pad"], bevel=0.004)

    card = Part("pcb", (0, 0, -0.10))
    w, h = half_w - 0.05, half_h - 0.05
    card.prism(rounded(-w, -h, w, h, 0.02), -0.102, -0.086, board_material(21, size=(512, 512)), planar=(-w, -w, w, w), bevel=0.002)
    for _, x, y, _, _ in keys:
        card.box((x, y + 0.05, -0.083), (0.034, 0.028, 0.008), m["white"], 0, segments=1)
    card.box((-1.18, h - 0.02, -0.07), (0.09, 0.075, 0.032), m["nickel"], 0.01)
    card.box((0.52, h - 0.09, -0.078), (0.09, 0.09, 0.016), m["chip"], 0.002)

    rgb = Part("leds", (0, 0, 0.0))
    for i, (_, x, y, _, _) in enumerate(keys):
        rgb.box((x, y + 0.05, -0.077), (0.024, 0.020, 0.006), glow, 0, segments=1, uv=tint(i))

    plate = Part("plate", (0, 0, 0.16))
    top = rounded(-half_w, -half_h, half_w, half_h, 0.035)
    plate.prism(top, -0.050, -0.015, m["black_alu"], holes, bevel=0)
    plate.box((0, -half_h - 0.020, -0.050), (2 * half_w, 0.080, 0.074), m["black_alu"], 0.016)
    for i, (_, x, y, width, _) in enumerate(keys):
        reach = width * PITCH / 2 - 0.004
        plate.prism([(x - reach, y - 0.088), (x + reach, y - 0.088), (x + reach, y + 0.088), (x - reach, y + 0.088)], -0.0150, -0.0145, glow, [holes[i]], bevel=0, uv=tint(i))
    for i in range(3):
        plate.box((1.40 + i * 0.13, -0.085, -0.0145), (0.035, 0.010, 0.002), m["white"], 0, segments=1)
    cable = [(-1.18, half_h - 0.02, -0.04), (-1.18, half_h + 0.10, -0.04), (-1.175, half_h + 0.26, -0.06), (-1.15, half_h + 0.42, -0.11), (-1.11, half_h + 0.60, -0.14)]
    plate.box((-1.18, half_h + 0.03, -0.04), (0.075, 0.14, 0.050), m["rubber"], 0.010)
    plate.tube(cable, 0.017, m["rubber"], 12)

    stabs = Part("stabilizers", (0, 0, 0.30))
    for _, x, y, width, _ in keys:
        if width >= 2:
            reach = 0.5 if width > 6 else 0.119
            for s in (-1, 1):
                stabs.box((x + s * reach, y - 0.012, 0.005), (0.062, 0.125, 0.075), m["gloss"], 0.006)
                stabs.box((x + s * reach, y - 0.01, 0.062), (0.030, 0.040, 0.05), m["white"], 0.003)
            stabs.tube([(x - reach, y + 0.03, 0), (x - reach, y - 0.085, 0), (x + reach, y - 0.085, 0), (x + reach, y + 0.03, 0)], 0.008, m["nickel"], 8)

    base, springs, stems = Part("switches", (0, 0, 0.44)), Part("springs", (0, 0, 0.74)), Part("stems", (0, 0, 0.98))
    stem = mat("stem", (0.50, 0.012, 0.010), 0, 0.35)
    clear = mat("switch_top", (0.16, 0.17, 0.19), 0, 0.18, coat=0.6)
    for i, (_, x, y, _, _) in enumerate(keys):
        if i == solo:
            continue
        base.box((x, y, -0.045), (0.138, 0.138, 0.055), m["plastic"], 0.006, segments=1)
        base.box((x, y, 0.012), (0.150, 0.150, 0.062), clear, 0.008, segments=1, taper=(0.78, 0.78))
        turns = [(x + 0.021 * math.cos(a), y + 0.021 * math.sin(a), -0.045 + 0.095 * a / (2 * math.pi * 4)) for a in (2 * math.pi * k / 5 for k in range(21))]
        springs.tube(turns, 0.0035, m["nickel"], 3)
        stems.box((x, y, 0.036), (0.070, 0.058, 0.030), stem, 0.004, segments=1)
        stems.box((x, y, 0.066), (0.041, 0.012, 0.036), stem, 0)
        stems.box((x, y, 0.066), (0.012, 0.041, 0.036), stem, 0)

    def cap(part, i, fine=False):
        _, x, y, width, r = keys[i]
        size = (width * PITCH - 0.012, PITCH - 0.012)
        tx, ty = size[0] - 0.052, size[1] - 0.050
        cx, cy = (i % 10 + 0.5) / 10, 1 - (i // 10 + 0.5) / 10

        def uv(co, n):
            if n.z > 0.6:
                return (cx + max(-0.041, min(0.041, co.x / 1.35)), cy + max(-0.041, min(0.041, co.y / 1.35)))
            return (cx, cy - 0.0488 + 0.0068 * max(0, min(1, (co.z + 0.013) / 0.088)))

        def shell(u, v):
            """A dished top, then a tapered skirt."""
            px, py = 2 * u - 1, 2 * v - 1
            edge = max(abs(px), abs(py))
            if edge > 0.70:
                t = (edge - 0.70) / 0.30
                sx, sy = tx / 2 + (size[0] - tx) / 2 * t, ty / 2 + (size[1] - ty) / 2 * t
                return (px / edge * sx, py / edge * sy, 0.075 - 0.088 * t ** 0.85)
            qx, qy = px / 0.70, py / 0.70
            return (qx * tx / 2, qy * ty / 2, 0.079 - (0.0 if width > 2.8 else 0.010 * (1 - qx * qx)))

        def smooth(u, v):
            """The same form with rounded edges, drawn in rings from the middle outwards."""
            a = 2 * math.pi * (u % 1)
            px, py = (math.copysign(abs(f) ** 0.2, f) if abs(f) > 1e-9 else 0 for f in (math.cos(a), math.sin(a)))
            turn = 0.006
            top, bend, side = min(1, v / 0.4), max(0, min(1, (v - 0.4) / 0.3)) * math.pi / 2, max(0, (v - 0.7) / 0.3)
            sx, sy = ((t / 2 - turn) * top + turn * math.sin(bend) + (s - t) / 2 * side for t, s in ((tx, size[0]), (ty, size[1])))
            dish = 0.010 * (1 - min(1, (px * sx / (tx / 2)) ** 2)) * (1 - side)
            return (px * sx, py * sy, 0.079 - dish - turn * (1 - math.cos(bend)) - (0.092 - turn) * side)

        tilt = Matrix.Rotation((2.6 - r) * 0.030, 4, "X")
        form = (smooth, 72, 20) if fine else (shell, 7, 7)
        part.sheet(*form, 0.011, keycap, uv=uv, weld=fine, matrix=Matrix.Translation((x, y, 0.085)) @ tilt)

    def caps(name, low, high, explode):
        part = Part(name, explode)
        for i, key in enumerate(keys):
            if low <= key[1] < high and i != solo:
                cap(part, i)
        return part

    _, x, y, _, _ = keys[solo]
    square = lambda w, h, corner=0.010: rounded(x - w / 2, y - h / 2, x + w / 2, y + h / 2, corner, 4)
    bowl, coil, plunger, lid, top_cap = (Part(name, (0, 0, lift)) for name, lift in (("key_base", 0.44), ("key_spring", 0.74), ("key_stem", 0.98), ("key_top", 1.10), ("key_cap", 1.54)))
    bowl.prism(square(0.138, 0.138), -0.0725, -0.062, m["plastic"], bevel=0.002)
    bowl.prism(square(0.138, 0.138), -0.0625, -0.004, m["plastic"], [square(0.112, 0.112, 0.006)[::-1]], bevel=0.002)
    bowl.prism(square(0.154, 0.154), -0.0145, -0.002, m["plastic"], [square(0.112, 0.112, 0.006)[::-1]], bevel=0.002)
    bowl.shape(Point(x, y).buffer(0.0145, 24).difference(Point(x, y).buffer(0.0095, 24)), -0.062, -0.022, m["plastic"], bevel=0.001)
    bowl.box((x - 0.044, y + 0.020, -0.034), (0.004, 0.030, 0.056), m["copper"], 0.001)
    bowl.box((x - 0.037, y + 0.020, -0.012), (0.004, 0.020, 0.030), m["gold"], 0.001, rot=("Y", 0.35))
    turns = 6
    coil.tube([(x + 0.021 * math.cos(a), y + 0.021 * math.sin(a), -0.058 + 0.074 * a / (2 * math.pi * turns)) for a in (2 * math.pi * k / 20 for k in range(20 * turns + 1))], 0.0028, m["nickel"], 8)
    plunger.box((x, y, 0.020), (0.072, 0.060, 0.034), stem, 0.004)
    for side in (-1, 1):
        plunger.box((x + side * 0.039, y, 0.006), (0.010, 0.024, 0.050), stem, 0.002)
    plunger.box((x - 0.030, y + 0.026, -0.008), (0.010, 0.010, 0.030), stem, 0.002)
    plunger.box((x, y, 0.060), (0.041, 0.0125, 0.052), stem, 0.0015)
    plunger.box((x, y, 0.060), (0.0125, 0.041, 0.052), stem, 0.0015)
    plunger.cyl((x, y, -0.018), 0.0075, 0.050, stem, 20, bevel=0.002)
    lid.prism(square(0.150, 0.150), -0.002, 0.034, clear, [square(0.128, 0.128, 0.006)[::-1]], bevel=0.003)
    lid.prism(square(0.142, 0.142), 0.030, 0.043, clear, [square(0.080, 0.066, 0.004)[::-1]], bevel=0.003)
    lid.box((x, y + 0.052, 0.0435), (0.040, 0.016, 0.004), m["white"], 0.001)
    cap(top_cap, solo, True)
    # Under the cap, a round post grips the cross on the stem.
    top_cap.shape(Point(x, y).buffer(0.029, 32).difference(unary_union([box(x - 0.0215, y - 0.007, x + 0.0215, y + 0.007), box(x - 0.007, y - 0.0215, x + 0.007, y + 0.0215)])), 0.052, 0.150, keycap, bevel=0.0015, uv=lambda co, n: (0.999, 0.001))

    return [case, foam, card, rgb, plate, stabs, base, springs, stems, caps("keycaps_left", -9, -0.60, (-0.05, 0, 1.46)),
            caps("keycaps_middle", -0.60, 0.60, (0, 0, 1.54)), caps("keycaps_right", 0.60, 9, (0.05, 0, 1.46)),
            bowl, coil, plunger, lid, top_cap]


# ---------- mouse ----------

def mouse():
    m = common()
    shell_mat = mat("shell", (0.018, 0.019, 0.022), 0, 0.50, normal=grain(), bump=0.65)
    grip = mat("grip", (0.024, 0.025, 0.029), 0, 0.62, normal=grain(), bump=0.9)
    ramp = np.zeros((64, 8, 3))
    for i in range(64):
        t = i / 63
        ramp[i, :] = (0.0, 0.62 - 0.50 * t, 1.0)
    glow = mat("light_guide", (0.01, 0.10, 0.22), 0, 0.22, glow_image=colour_image("guide", ramp), strength=0.75, coat=0.7)

    # Read from the top view photo: half of the outline, from the horn at the front to the point at the back.
    half = [(0.068, 0.615), (0.150, 0.565), (0.235, 0.500), (0.300, 0.330), (0.316, 0.130), (0.312, 0.030), (0.298, -0.070), (0.330, -0.200), (0.340, -0.270), (0.300, -0.350), (0.235, -0.440), (0.150, -0.550), (0.060, -0.610)]
    body = Polygon(mirrored(half)).buffer(-0.008).buffer(0.008)
    rows = sorted([(y, x) for x, y in half])

    def width(y):
        return float(np.interp(y, [r[0] for r in rows], [r[1] for r in rows]))

    def spine(y):
        return float(np.interp(y, [-0.61, -0.52, -0.38, -0.20, 0.0, 0.20, 0.42, 0.615], [0.085, 0.165, 0.258, 0.312, 0.318, 0.272, 0.195, 0.120]))

    def top(x, y):
        """Height of the shell. A crease runs back from the middle strip, and the sides fall away."""
        across = min(1, abs(x) / (width(y) + 0.02))
        crease = 0.016 * max(0, 1 - abs(abs(x) - 0.10 - 0.45 * max(0, -0.10 - y)) / 0.05) if y < -0.16 else 0
        return spine(y) * (1 - 0.42 * across ** 2.6) + crease - 0.012 * max(0, 1 - abs(x) / 0.05) * (y < -0.18)

    def both(points):
        shape = Polygon(points)
        return unary_union([shape, affinity.scale(shape, -1, 1, origin=(0, 0))])

    slot = Polygon([(-0.050, 0.44), (0.050, 0.44), (0.050, 0.235), (-0.050, 0.235)])
    strip = Polygon([(-0.046, 0.235), (0.046, 0.235), (0.028, -0.150), (-0.028, -0.150)])
    notch = Polygon([(-0.066, 0.70), (0.066, 0.70), (0.066, 0.44), (-0.066, 0.44)])
    nose = Polygon([(-0.066, 0.52), (-0.040, 0.545), (0.040, 0.545), (0.066, 0.52), (0.060, 0.456), (-0.060, 0.456)])
    side = both([(0.33, 0.150), (0.33, 0.062), (0.165, -0.022), (0.150, 0.020)])
    claw = both([(0.118, -0.200), (0.158, -0.232), (0.170, -0.275), (0.170, -0.345), (0.118, -0.372), (0.090, -0.350), (0.128, -0.318), (0.128, -0.262), (0.100, -0.232)])
    hook = both([(0.108, -0.392), (0.138, -0.392), (0.152, -0.430), (0.226, -0.470), (0.208, -0.500), (0.118, -0.462)])
    dividers = both([(0.09, -0.290), (0.20, -0.255), (0.20, -0.268), (0.09, -0.303)]).union(both([(0.09, -0.328), (0.20, -0.300), (0.20, -0.313), (0.09, -0.341)]))
    hatch = unary_union([LineString([(-0.262 + i * 0.012, 0.198 - i * 0.033), (-0.204 + i * 0.012, 0.138 - i * 0.033)]).buffer(0.007) for i in range(3)])
    lit = unary_union([strip, nose, side, claw.difference(dividers), hook, hatch])

    crease = [(0.036, -0.168), (0.128, -0.108), (0.150, -0.020)]
    front_right = body.intersection(Polygon([(0.0, 0.70), (0.40, 0.70), (0.40, 0.050), (0.165, -0.022), *crease[::-1], (0.0, -0.200)]))
    seam = unary_union([LineString([(0.30, 0.060), (0.165, -0.022), *crease[::-1], (0.0, -0.195)]).buffer(0.0035),
                        LineString([(-0.30, 0.060), (-0.165, -0.022), *[(-x, y) for x, y in crease[::-1]], (0.0, -0.195)]).buffer(0.0035)])
    cut = unary_union([lit.buffer(0.004), slot, notch, seam])

    left, right = Part("button_left", (-0.20, 0.12, 0.92)), Part("button_right", (0.20, 0.12, 0.92))
    hood = Part("shell", (0, -0.18, 0.80))
    front = front_right.difference(box(-1, -1, 0.006, 1))

    def panels(part, area):
        for piece in getattr(area, "geoms", [area]):
            if piece.area > 0.0006:
                part.drape(piece, top, 0.016, shell_mat, edge=0.007)

    panels(right, front.difference(cut))
    panels(left, affinity.scale(front, -1, 1, origin=(0, 0)).difference(cut))
    panels(hood, body.difference(unary_union([front, affinity.scale(front, -1, 1, origin=(0, 0)), box(-0.007, -0.17, 0.007, 0.70), cut])))
    name = words("mouse_name", "T-WOLF", (384, 96), 70, (225, 228, 235, 255), 600, 118, 6)
    hood.label((0, -0.415, top(0.0, -0.415) + 0.012), (0.20, 0.05), name, turn=-math.pi / 2, tilt=Matrix.Rotation(0.50, 4, "X"))

    guide = Part("frame", (0, 0, 0.42))
    for piece in lit.geoms:
        guide.drape(piece, lambda x, y: top(x, y) - 0.004, 0.018, glow, edge=0.004, uv=lambda co, n: (0.5, min(0.98, max(0.02, 0.5 + co.y / 1.24))))
    bridge = mat("guide_clear", (0.05, 0.16, 0.30), 0, 0.15, coat=0.8)
    for s in (-1, 1):
        guide.tube([(s * 0.20, 0.03, top(0.2, 0.03) - 0.04), (s * 0.145, -0.10, top(0.14, -0.10) - 0.045), (s * 0.13, -0.22, top(0.13, -0.22) - 0.045), (s * 0.13, -0.42, top(0.13, -0.42) - 0.045)], 0.012, bridge, 8)
        guide.tube([(s * 0.20, 0.03, top(0.2, 0.03) - 0.04), (s * 0.03, 0.02, top(0, 0.02) - 0.045)], 0.012, bridge, 8)

    # Side walls curve in under the shell, as in the side view.
    bottom = Part("base", (0, 0, -0.34))
    ring = [body.exterior.interpolate(i / 120, normalized=True).coords[0] for i in range(120)]
    walls = [(0.955, 0.000), (0.965, 0.030), (0.90, 0.36), (0.905, 0.66), (0.975, 0.93)]

    def wall(u, v):
        x, y = ring[round(u * 120) % 120]
        k = v * (len(walls) - 1)
        i = min(int(k), len(walls) - 2)
        t = k - i
        inset, rise = (walls[i][n] + (walls[i + 1][n] - walls[i][n]) * t for n in (0, 1))
        if y > 0.45 and abs(x) < 0.066:
            rise = min(rise, 0.30)
        return (x * inset, y * (0.5 + inset / 2), -0.030 + rise * (top(x, y) + 0.012))

    bottom.sheet(wall, 120, 8, 0.012, grip)
    floor = affinity.scale(body, 0.955, 0.978, origin=(0, 0))
    bottom.shape(floor.difference(Point(0, 0.02).buffer(0.055)), -0.042, -0.026, m["plastic"], bevel=0.004)
    for y, w in ((0.47, 0.15), (-0.46, 0.15)):
        bottom.prism(rounded(-w, y - 0.035, w, y + 0.035, 0.034), -0.049, -0.040, m["rubber"], bevel=0.002)
    for x, y in ((-0.16, 0.30), (0.16, 0.30), (-0.17, -0.30), (0.17, -0.30)):
        bottom.cyl((x, y, 0.01), 0.022, 0.08, m["plastic"], 16)

    card = Part("pcb", (0, 0, -0.10))
    outline = [(-0.19, -0.26), (0.19, -0.26), (0.19, 0.12), (0.215, 0.20), (0.215, 0.44), (0.07, 0.44), (0.07, 0.24), (-0.07, 0.24), (-0.07, 0.44), (-0.215, 0.44), (-0.215, 0.20), (-0.19, 0.12)]
    card.prism(outline, 0.026, 0.040, board_material(31, size=(512, 512)), [circle(0, 0.02, 0.05, 24)[::-1]], planar=(-0.4, -0.35, 0.4, 0.55), bevel=0.001)
    card.box((-0.09, -0.15, 0.048), (0.09, 0.09, 0.018), m["chip"], 0.003)
    card.box((0.09, -0.18, 0.046), (0.06, 0.05, 0.014), m["chip"], 0.003)
    for i in range(18):
        card.box((-0.15 + (i % 6) * 0.055, (-0.085, -0.23, 0.10)[i // 6], 0.044), (0.020, 0.011, 0.010), m["ceramic"], 0, segments=1)
    for i, (x, y) in enumerate(((0, 0.10), (0.12, 0.05), (-0.12, 0.05), (0.13, -0.22), (-0.13, -0.22))):
        spot = y + 0.085 * (i == 0)
        flat = lambda co, n: (0.5, 0.3)
        card.box((x, spot, 0.044), (0.042, 0.036, 0.010), m["white"], 0.003)
        card.cyl((x, spot, 0.055), 0.0145, 0.014, glow, 24, bevel=0, uv=flat)
        card.cyl((x, spot, 0.0655), 0.0145, 0.007, glow, 24, r2=0.0095, bevel=0.0015, uv=flat)
    # Parts a small board like this needs: a tall capacitor, a crystal, loose resistors and the plug for the cable.
    card.cyl((-0.135, 0.17, 0.062), 0.022, 0.044, m["gloss"], 28, bevel=0.003)
    card.cyl((-0.135, 0.17, 0.0845), 0.0185, 0.002, m["alu"], 28, bevel=0.0006)
    card.prism(rounded(0.045, -0.115, 0.115, -0.090, 0.012), 0.040, 0.058, m["nickel"], bevel=0.002)
    for i in range(14):
        a, b = -0.165 + (i % 7) * 0.052, (-0.045, -0.250)[i // 7]
        card.box((a, b, 0.0425), (0.010, 0.015, 0.006), m["chip"] if i % 3 else m["ceramic"], 0, segments=1)
        for e in (-1, 1):
            card.box((a, b + e * 0.009, 0.0420), (0.011, 0.004, 0.005), m["nickel"], 0, segments=1)
    for k in range(4):
        card.box((0.100 + k * 0.020, 0.140, 0.0725), (0.008, 0.026, 0.004), m["gold"], 0, segments=1)
    for i, (cx, cy, reach) in enumerate(((-0.09, -0.15, 0.052), (0.09, -0.18, 0.036))):
        for k in range(8 - 3 * i):
            for e in (-1, 1):
                card.box((cx + e * reach, cy - 0.033 + k * 0.0094 + 0.013 * i, 0.0425), (0.014, 0.0045, 0.004), m["nickel"], 0, segments=1)
    card.box((0.13, 0.14, 0.054), (0.10, 0.045, 0.034), m["white"], 0.004)

    sensor = Part("sensor", (0, 0, 0.13))
    sensor.box((0, 0.02, 0.058), (0.115, 0.15, 0.034), m["chip"], 0.004)
    # The window over the light-sensitive chip, in its gold ring.
    sensor.shape(Point(0, 0.02).buffer(0.034, 24).difference(Point(0, 0.02).buffer(0.026, 24)), 0.074, 0.0785, m["gold"], bevel=0.001)
    sensor.cyl((0, 0.02, 0.0755), 0.0265, 0.003, m["gloss"], 48, bevel=0.0008)
    sensor.box((0, 0.02, 0.0772), (0.017, 0.017, 0.0008), mat("die", (0.20, 0.24, 0.42), 1, 0.22), 0, segments=1)
    sensor.cyl((-0.043, 0.080, 0.0752), 0.0045, 0.0008, m["white"], 16, bevel=0)
    sensor.cyl((0, 0.02, 0.016), 0.040, 0.030, mat("lens", (0.55, 0.75, 0.95), 0, 0.05, coat=1), 32)
    for i in range(8):
        for s in (-1, 1):
            sensor.box((s * 0.064, -0.035 + i * 0.0157, 0.042), (0.018, 0.006, 0.006), m["gold"], 0, segments=1)

    switches = Part("switches", (0, 0, 0.20))
    for s in (-1, 1):
        switches.box((s * 0.145, 0.34, 0.072), (0.065, 0.130, 0.064), m["gloss"], 0.004)
        switches.box((s * 0.145, 0.34, 0.066), (0.067, 0.132, 0.010), m["white"], 0.002)
        switches.box((s * 0.145, 0.365, 0.108), (0.022, 0.018, 0.014), mat("plunger", (0.60, 0.02, 0.02), 0, 0.4), 0.004)
        for k in (-1, 0, 1):
            switches.box((s * 0.145, 0.34 + k * 0.045, 0.026), (0.012, 0.008, 0.035), m["gold"], 0, segments=1)
    switches.box((0, 0.17, 0.066), (0.060, 0.060, 0.050), m["chip"], 0.004)

    wheel = Part("wheel", (0, 0.10, 0.62), (0, 0.335, 0.150))
    wheel.cyl((0, 0.335, 0.150), 0.104, 0.074, m["rubber"], 56, "X", bevel=0.014)
    for i in range(34):
        a = 2 * math.pi * i / 34
        for s in (-1, 1):
            wheel.box((s * 0.018, 0.335 + 0.104 * math.cos(a), 0.150 + 0.104 * math.sin(a)), (0.027, 0.0105, 0.011), m["rubber"], 0.0022, segments=2, rot=("X", a + math.pi / 2))
    for s in (-1, 1):
        wheel.cyl((s * 0.039, 0.335, 0.150), 0.070, 0.006, m["dark_alu"], 48, "X", bevel=0.001)
    wheel.cyl((0, 0.335, 0.150), 0.014, 0.17, m["nickel"], 16, "X", bevel=0.001)

    cable = Part("cable", (0, 0.22, 0.10))
    for i in range(4):
        cable.cyl((0, 0.505 + i * 0.026, 0.065), 0.030 - 0.003 * i, 0.016, m["rubber"], 20, "Y", bevel=0.003)
    cable.tube([(0, 0.46, 0.065), (0, 0.60, 0.065), (0.005, 0.70, 0.055), (0.020, 0.82, 0.020), (0.050, 0.95, -0.020), (0.095, 1.08, -0.035)], 0.017, m["rubber"], 12)
    return [bottom, card, sensor, switches, guide, wheel, cable, hood, left, right]


# ---------- memory ----------

def ram():
    m = common()
    half, top, low = 0.735, 0.487, 0.040

    card = Part("pcb", (0, 0, 0))
    notch = 0.025
    outline = [(-0.6667, 0), (notch - 0.012, 0), (notch - 0.012, 0.04), (notch + 0.012, 0.04), (notch + 0.012, 0), (0.6667, 0), (0.6667, 0.313), (-0.6667, 0.313)]
    card.prism(outline, -0.0064, 0.0064, board_material(41), planar=(-0.6667, -0.5, 0.6667, 0.83), bevel=0.001)

    pins = Part("contacts", (0, 0, 0))
    for i in range(144):
        x = -0.640 + i * 0.00885
        if abs(x - notch) > 0.019:
            for z in (-0.0069, 0.0069):
                pins.box((x, 0.019, z), (0.0056, 0.030, 0.0009), m["gold"], 0)

    def chips(name, s):
        part = Part(name, (0, 0, s * 0.30))
        for i in range(8):
            x = (-0.565 + i * 0.128) + (0.232 if i > 3 else 0)
            part.box((x, 0.165, s * 0.0125), (0.100, 0.122, 0.0115), m["chip"], 0.002)
            part.box((x - 0.030, 0.205, s * 0.0184), (0.010, 0.010, 0.0004), m["white"], 0, segments=1)
        part.box((0, 0.165, s * 0.0115), (0.075, 0.075, 0.009), m["chip"], 0.002)
        for i in range(22):
            part.box((-0.58 + i * 0.0552, 0.072, s * 0.0095), (0.016, 0.008, 0.006), m["ceramic"], 0, segments=1)
        return part

    def pad(name, s):
        part = Part(name, (0, 0, s * 0.55))
        part.box((0, 0.175, s * 0.0225), (1.24, 0.15, 0.009), m["pad"], 0.002)
        return part

    # The mirror shell is lit from inside: cyan at one end, blue and violet between, magenta at the other.
    u = np.linspace(0, 1, 512)
    colours = np.stack([np.interp(u, [0, 0.3, 0.55, 0.8, 1], c) for c in ([0.0, 0.0, 0.14, 0.62, 1.0], [0.62, 0.30, 0.10, 0.05, 0.10], [0.85, 0.95, 0.95, 0.95, 0.70])], axis=1)
    v = np.linspace(1, 0, 128)[:, None, None]
    inside = np.exp(-((v - 0.30) / 0.24) ** 2) * 0.85 + np.exp(-((v - 0.92) / 0.10) ** 2) * 0.45 + 0.08
    flare = 0.35 + 0.65 * np.maximum(u, 1 - 1.5 * u)[None, :, None]
    faces = {
        1: mat("mirror", (0.15, 0.15, 0.18), 1, 0.13, glow_image=colour_image("ram_glow", colours[None] * inside * flare), strength=1.1, coat=0.6),
        -1: mat("mirror_back", (0.15, 0.15, 0.18), 1, 0.13, glow_image=colour_image("ram_glow_back", colours[None] * inside * flare), strength=1.1, coat=0.6),
    }
    bright = mat("light_bar", (0.20, 0.20, 0.24), 0, 0.30, glow_image=colour_image("ram_bar", np.repeat((colours * 0.72 + 0.28)[None], 8, 0)), strength=1.9, coat=0.4)
    band_print = words("ram_name", "XTREEM ARGB", (768, 96), 74, (232, 226, 240, 255), 700, 125, 6)
    force = words("ram_brand", "T-FORCE", (512, 96), 84, (236, 240, 250, 255), 750, 125, 4)

    def across(co, n):
        return (min(0.998, max(0.002, (co.x + half) / (2 * half))), min(0.99, max(0.01, (co.y - low) / (top - low))))

    def spreader(name, s):
        part = Part(name, (0, 0, s * 0.92))

        def slab(points, near, far, material, bevel):
            z0, z1 = sorted((s * near, s * far))
            part.prism(points, z0, z1, material, bevel=bevel, uv=across)

        slab([(-half, 0.235), (half, 0.235), (half, top - 0.018), (-half, top - 0.018)], 0.028, 0.0415, faces[s], 0.003)
        slab([(-half, 0.170), (half, 0.170), (half, 0.232), (-half, 0.232)], 0.028, 0.0440, m["gloss"], 0.003)
        slab([(-half, low), (half, low), (half, 0.167), (-half, 0.167)], 0.028, 0.0415, faces[s], 0.003)
        slab([(-half + 0.02, low + 0.02), (half - 0.02, low + 0.02), (half - 0.02, top - 0.03), (-half + 0.02, top - 0.03)], 0.026, 0.030, m["alu"], 0)
        turn = Matrix() if s > 0 else Matrix.Rotation(math.pi, 4, "Y")
        part.label((s * 0.40, 0.201, s * 0.0446), (0.42, 0.0525), band_print, tilt=turn)
        return part

    leds = Part("leds", (0, 0.22, 0))
    leds.box((0, 0.330, 0), (1.36, 0.022, 0.012), board_material(42, size=(256, 256)), 0.001)
    for i in range(14):
        leds.box((-0.624 + i * 0.096, 0.345, 0), (0.036, 0.010, 0.026), bright, 0.002, uv=lambda co, n, i=i: ((i + 0.5) / 14, 0.5))

    # The bar shows through the top as slanted streaks, and at both ends.
    diffuser = Part("diffuser", (0, 0.46, 0))
    diffuser.box((0, 0.418, 0), (1.44, 0.110, 0.050), bright, 0.006, uv=across)
    cap = Matrix.Translation((0, top - 0.018, 0)) @ Matrix.Rotation(-math.pi / 2, 4, "X")
    lid = box(-half, -0.0415, half, 0.0415)
    streaks = unary_union([Polygon([(a, -0.034), (a + 0.10, -0.034), (b, 0.034), (b - 0.42, 0.034)]).intersection(box(-half + 0.02, -0.034, half - 0.02, 0.034)) for a, b in ((-0.71, -0.20), (0.22, 0.98))])
    for piece in getattr(lid.difference(streaks), "geoms", [lid.difference(streaks)]):
        diffuser.shape(piece, 0, 0.018, m["gloss"], bevel=0.002, matrix=cap)
    diffuser.shape(streaks, 0, 0.013, bright, bevel=0, matrix=cap, uv=lambda co, n: (min(0.998, max(0.002, (co.x + half) / (2 * half))), 0.5))
    diffuser.label((0.04, top + 0.0006, 0), (0.32, 0.060), force, tilt=Matrix.Rotation(-math.pi / 2, 4, "X"))
    for s in (-1, 1):
        diffuser.box((s * (half - 0.004), 0.265, 0), (0.012, 0.40, 0.040), bright, 0.003, uv=lambda co, n, s=s: (0.5 + s * 0.49, 0.5))
    return [card, pins, chips("chips_front", 1), chips("chips_back", -1), pad("pad_front", 1), pad("pad_back", -1),
            spreader("spreader_front", 1), spreader("spreader_back", -1), leds, diffuser]


# ---------- processor ----------

def cpu():
    m = common()
    h = 0.2
    blue = board_material(51, base=(6, 52, 98), trace=(10, 72, 128))
    core = mat("core_edge", (0.20, 0.12, 0.09), 0, 0.6)

    base = Part("substrate", (0, 0, 0))
    square = box(-h, -h, h, h)
    keyed = square.difference(unary_union([Point(x, y).buffer(0.009) for x, y in ((0.045, -h), (-0.045, h), (0.045, h), (-0.045, -h))]))
    base.shape(keyed, -0.008, 0, blue, planar=(-h, -h, h, h), bevel=0.0008)
    base.shape(keyed, -0.018, -0.008, core, bevel=0.0008)
    base.prism([(-0.194, 0.194), (-0.194, 0.176), (-0.176, 0.194)], 0, 0.0006, m["gold"], bevel=0)
    for side in range(4):
        turn = Matrix.Rotation(side * math.pi / 2, 4, "Z")
        for s in (-1, 1):
            for row in range(2):
                for i in range(6 - 2 * row):
                    spot = turn @ Vector((s * 0.066 + (i - (5 - 2 * row) / 2) * 0.0115, -0.168 + row * 0.014, 0.0028))
                    size = (0.0065, 0.0100, 0.0052) if side % 2 == 0 else (0.0100, 0.0065, 0.0052)
                    base.box(spot, size, m["ceramic"], 0.0008, segments=1)
                    for e in (-1, 1):
                        tip = turn @ Vector((s * 0.066 + (i - (5 - 2 * row) / 2) * 0.0115, -0.168 + row * 0.014 + e * 0.0045, 0.0029))
                        base.box(tip, (0.0068, 0.0022, 0.0055) if side % 2 == 0 else (0.0022, 0.0068, 0.0055), m["nickel"], 0, segments=1)

    pads = Part("contacts", (0, 0, -0.10))
    for i in range(40):
        for j in range(40):
            if (13 < i < 26 and 13 < j < 26) or ((i < 1 or i > 38) and (j < 1 or j > 38)):
                continue
            pads.box((-0.1833 + i * 0.0094, -0.1833 + j * 0.0094, -0.0184), (0.0066, 0.0066, 0.0012), m["gold"], 0)

    caps = Part("capacitors", (0, 0, -0.10))
    for i in range(25):
        caps.box((-0.036 + (i % 5) * 0.018, -0.036 + (i // 5) * 0.018, -0.0210), (0.012, 0.0065, 0.006), m["ceramic"], 0.0008, segments=1)

    parts = [base, pads, caps]
    stack = [("layer_power", m["copper"]), ("layer_signal", mat("layer_signal", (0.03, 0.14, 0.42), 0.85, 0.28)), ("layer_logic", mat("layer_logic", (0.10, 0.34, 0.56), 0.85, 0.24))]
    for n, (name, surface) in enumerate(stack):
        # Wiring layers inside the substrate. The lines are drawn larger than life so they can be read.
        layer = Part(name, (0, 0, 0.09 + n * 0.075))
        z = 0.0003 + n * 0.0014
        layer.box((0, 0, z + 0.0005), (0.236, 0.236, 0.0010), surface, 0)
        for i in range(30):
            reach = 0.216 - 0.05 * (i % 3)
            at = -0.109 + i * 0.0075
            layer.box((0, at, z + 0.0012) if n % 2 else (at, 0, z + 0.0012), (reach, 0.0024, 0.0005) if n % 2 else (0.0024, reach, 0.0005), m["gold"], 0)
        parts.append(layer)

    # One compute die on a cache die, beside a separate input and output die.
    silicon = mat("silicon", (0.09, 0.11, 0.18), 0.75, 0.10, coat=0.8)
    gilt = mat("gilt", (0.80, 0.60, 0.30), 1, 0.20)
    io = Part("io_die", (0, 0, 0.30))
    io.box((0, 0.052, 0.0088), (0.128, 0.094, 0.0070), silicon, 0.0008)
    cache = Part("cache_die", (0, 0, 0.30))
    cache.box((0, -0.060, 0.0070), (0.106, 0.068, 0.0034), mat("cache", (0.05, 0.16, 0.34), 0.8, 0.14, coat=0.6), 0.0004)
    for i in range(12):
        cache.box((-0.044 + i * 0.008, -0.060, 0.0088), (0.0050, 0.056, 0.0003), mat("cache_cells", (0.12, 0.42, 0.62), 0.8, 0.16), 0)
    die = Part("die", (0, 0, 0.375))
    die.box((0, -0.060, 0.0106), (0.106, 0.066, 0.0036), silicon, 0.0005)
    tones = [mat(f"block{i}", tone, 0.8, 0.16, coat=0.6) for i, tone in enumerate(((0.06, 0.15, 0.42), (0.03, 0.26, 0.52), (0.10, 0.10, 0.34)))]
    rng = np.random.default_rng(3)

    def blocks(part, x0, y0, x1, y1, z, depth, surfaces):
        """Splits an area into the uneven blocks that a chip's surface shows."""
        if depth == 0:
            part.box(((x0 + x1) / 2, (y0 + y1) / 2, z), (x1 - x0 - 0.0008, y1 - y0 - 0.0008, 0.0003), surfaces[rng.integers(len(surfaces))], 0)
            return
        cut = 0.32 + 0.36 * rng.random()
        if x1 - x0 > y1 - y0:
            x = x0 + (x1 - x0) * cut
            blocks(part, x0, y0, x, y1, z, depth - 1, surfaces)
            blocks(part, x, y0, x1, y1, z, depth - 1, surfaces)
        else:
            y = y0 + (y1 - y0) * cut
            blocks(part, x0, y0, x1, y, z, depth - 1, surfaces)
            blocks(part, x0, y, x1, y1, z, depth - 1, surfaces)

    for i in range(8):
        x, y = -0.0375 + (i % 4) * 0.025, -0.060 + (0.019 if i < 4 else -0.019)
        blocks(die, x - 0.0115, y - 0.0125, x + 0.0115, y + 0.0125, 0.0125, 5, tones)
    blocks(die, -0.049, -0.0665, 0.049, -0.0535, 0.0125, 5, tones[1:])
    blocks(io, -0.060, 0.009, 0.060, 0.095, 0.0125, 7, [gilt, mat("gilt_dark", (0.52, 0.34, 0.16), 1, 0.26)])
    parts += [io, cache, die]

    solder = Part("solder", (0, 0, 0.45))
    indium = mat("indium", (0.70, 0.71, 0.74), 1, 0.42, normal=grain(), bump=0.4)
    solder.box((0, 0.052, 0.0136), (0.126, 0.092, 0.0014), indium, 0.0005)
    solder.box((0, -0.060, 0.0136), (0.104, 0.064, 0.0014), indium, 0.0005)
    parts.append(solder)

    # The lid stands on eight feet: four corners and the middle of each side.
    def lid_area(corner, middle, arm):
        pieces = [box(-0.138, -0.138, 0.138, 0.138)]
        for sx in (-1, 1):
            for sy in (-1, 1):
                pieces.append(affinity.scale(box(0.100, 0.100, corner, corner), sx, sy, origin=(0, 0)))
        for a in range(4):
            pieces.append(affinity.rotate(box(-arm, 0.10, arm, middle), 90 * a, origin=(0, 0)))
        return unary_union(pieces).buffer(-0.009).buffer(0.018).buffer(-0.009)

    nickel = mat("lid", (0.27, 0.267, 0.26), 1, 0.30)
    lid = Part("heat_spreader", (0, 0, 0.62))
    upper = lid_area(0.180, 0.168, 0.018)
    lid.shape(upper, 0.0145, 0.0340, nickel, bevel=0.0032, segments=3)
    lid.shape(lid_area(0.192, 0.180, 0.017).difference(box(-0.150, -0.150, 0.150, 0.150)), 0.0004, 0.0175, nickel, bevel=0.0026, segments=3)

    ink = (44, 43, 44, 255)

    def marking(d):
        d.text((40, 120), "AMD", fill=ink, font=font(226, 850, 125), anchor="lm")
        d.text((40, 318), "RYZEN", fill=ink, font=font(206, 640, 125), anchor="lm")
        d.text((40, 462), "AMD Ryzen 7 9800X3D", fill=ink, font=font(73, 720, 116), anchor="lm")
        for i, line in enumerate(("100-000001084", "MADE IN MALAYSIA", "© 2024 AMD")):
            d.text((390, 566 + i * 62), line, fill=ink, font=font(48, 460, 112), anchor="lm")
        rng = np.random.default_rng(7)
        for i in range(24):
            for j in range(24):
                if rng.random() < 0.5 or i == 0 or j == 23:
                    d.rectangle([42 + i * 11, 536 + j * 11, 52 + i * 11, 546 + j * 11], fill=ink)

    lid.label((0.004, 0.008, 0.0344), (0.246, 0.200), printed("cpu_print", (1024, 832), marking, 0.5, 0.5))
    parts.append(lid)
    return parts


def socket():
    """The place this processor sits in, drawn around it: the processor's own origin is the middle of the socket."""
    m = common()
    floor = -0.078
    card = Part("board", (0, 0, 0))
    card.shape(box(-1.1, -1.1, 1.1, 1.1).difference(box(-0.13, -0.13, 0.13, 0.13)), floor - 0.016, floor, board_material(71, rough=0.5, base=(6, 8, 12), trace=(16, 22, 32)), planar=(-1.1, -1.1, 1.1, 1.1), bevel=0.002)
    card.box((0, 0, floor - 0.012), (0.27, 0.27, 0.004), m["chip"], 0)
    rng = np.random.default_rng(11)
    # Power stages and their coils along two sides, as on the motherboard model.
    for i in range(9):
        for x, y in ((-0.60, 0.44 - i * 0.115), (-0.42 + i * 0.115, 0.62)):
            card.box((x, y, floor + 0.038), (0.088, 0.088, 0.076), m["chip"], 0.010)
            card.box((x, y, floor + 0.0765), (0.058, 0.058, 0.002), m["dark_alu"], 0)
            a, b = (x - 0.115, y) if x == -0.60 else (x, y + 0.115)
            card.box((a, b, floor + 0.011), (0.066, 0.066, 0.020), m["chip"], 0.002)
    capacitors(card, m, [(-0.44, 0.40 - i * 0.10) for i in range(9)] + [(-0.34 + i * 0.10, 0.46) for i in range(8)], floor, 0.030, 0.085)
    for i in range(150):
        x, y = rng.uniform(-0.40, 0.95), rng.uniform(-0.95, -0.42)
        if i > 90:
            x, y = rng.uniform(0.42, 0.95), rng.uniform(-0.42, 0.40)
        across = rng.random() < 0.5
        card.box((x, y, floor + 0.005), (0.022, 0.012, 0.011) if across else (0.012, 0.022, 0.011), m["ceramic"], 0.001, segments=1)
        for e in (-1, 1):
            card.box((x + e * 0.009 * across, y + e * 0.009 * (not across), floor + 0.0052), (0.006, 0.0125, 0.0116) if across else (0.0125, 0.006, 0.0116), m["nickel"], 0, segments=1)
    for i in range(6):
        card.box((0.44 + 0.115 * (i % 3), -0.60 - 0.13 * (i // 3), floor + 0.010), (0.070, 0.090, 0.020), m["chip"], 0.002)

    housing = Part("housing", (0, 0, 0))
    outer = rounded(-0.245, -0.262, 0.245, 0.262, 0.018)
    seat = box(-0.203, -0.203, 0.203, 0.203).union(unary_union([Point(x, y).buffer(0.02) for x in (-0.203, 0.203) for y in (-0.10, 0.10)]))
    housing.shape(Polygon(outer).difference(seat), floor, -0.002, m["plastic"], bevel=0.003)
    housing.shape(box(-0.206, -0.206, 0.206, 0.206).difference(box(-0.060, -0.060, 0.060, 0.060)), floor, -0.034, m["chip"], bevel=0)

    pins = Part("pins", (0, 0, 0))
    for i in range(40):
        for j in range(40):
            if (13 < i < 26 and 13 < j < 26) or ((i < 1 or i > 38) and (j < 1 or j > 38)):
                continue
            x, y = -0.1833 + i * 0.0094, -0.1833 + j * 0.0094
            pins.box((x, y - 0.0012, -0.0275), (0.0030, 0.0062, 0.0014), m["gold"], 0, rot=("X", 0.95))

    # The steel frame swings on a hinge at the back. Its window leaves the lid clear and presses on the base's edge.
    frame = Part("frame", (0, 0, 0))
    plate = box(-0.262, -0.292, 0.262, 0.285).buffer(-0.02).buffer(0.02)
    frame.shape(plate.difference(box(-0.1955, -0.1955, 0.1955, 0.1955).buffer(-0.004).buffer(0.004)), 0.0075, 0.0165, m["nickel"], bevel=0.0022)
    for x in (-1, 1):
        frame.box((x * 0.232, 0, 0.0185), (0.012, 0.40, 0.005), m["nickel"], 0.002)
        frame.tube([(x * 0.10, 0.300, 0.004), (x * 0.22, 0.300, 0.004)], 0.012, m["nickel"], 16)
    frame.box((0, -0.302, 0.0120), (0.10, 0.034, 0.009), m["nickel"], 0.002)

    base = Part("mount", (0, 0, 0))
    base.shape(box(-0.285, -0.34, 0.285, 0.335).buffer(-0.02).buffer(0.02).difference(box(-0.249, -0.266, 0.249, 0.266)), floor, floor + 0.012, m["nickel"], bevel=0.002)
    for x in (-1, 1):
        for y in (-0.318, 0.318):
            base.cyl((x * 0.255, y, floor + 0.022), 0.022, 0.022, m["nickel"], 28)
            base.cyl((x * 0.255, y, floor + 0.0335), 0.011, 0.002, m["chip"], 6, bevel=0)
        base.box((x * 0.16, 0.316, -0.036), (0.050, 0.012, 0.086), m["nickel"], 0.003)
    base.box((0, -0.322, -0.040), (0.13, 0.010, 0.076), m["nickel"], 0.002)

    lever = Part("lever", (0, 0, 0))
    lever.tube([(0.262, 0.250, -0.030), (0.300, 0.250, -0.030), (0.300, 0.10, -0.028), (0.300, -0.26, -0.026), (0.304, -0.36, -0.018), (0.330, -0.40, -0.010), (0.366, -0.40, -0.010)], 0.0085, m["nickel"], 14)
    return [card, housing, pins, frame, base, lever]


# ---------- motherboard ----------

def motherboard():
    m = common()
    w, h = 1.22, 1.525
    sx, sy = -0.10, 0.74
    armour_mat = mat("armour", (0.013, 0.0135, 0.016), 0.8, 0.40, normal=brushed(), bump=0.6)
    silver = mat("silver", (0.50, 0.51, 0.54), 1, 0.30, normal=brushed(), bump=0.4)
    etched = mat("etched", (0.10, 0.105, 0.115), 1, 0.34)

    def slanted(x, y0, y1, wide, slope=0.62):
        """A diagonal band rising to the right."""
        return Polygon([(x, y0), (x + wide, y0), (x + wide + (y1 - y0) * slope, y1), (x + (y1 - y0) * slope, y1)])

    card = Part("pcb", (0, 0, -0.34))
    card.prism(rounded(-w, -h, w, h, 0.025), -0.016, 0, board_material(61, rough=0.58, base=(5, 6, 8), trace=(11, 12, 16)), planar=(-h, -h, h, h), bevel=0.002)
    for x in (-1.15, 0.36, 1.15):
        for y in (-1.45, 0.06, 1.45):
            card.cyl((x, y, 0.0005), 0.034, 0.002, m["nickel"], 24, bevel=0)
    capacitors(card, m, [(0.98, 1.30 - i * 0.10) for i in range(8)] + [(-0.44 + i * 0.09, 0.30) for i in range(4)], 0, 0.030, 0.085)
    capacitors(card, m, [(-1.10 + (i % 2) * 0.075, -1.20 - (i // 2) * 0.080) for i in range(8)], 0, 0.028, 0.085, top="gold")
    for i in range(96):
        card.box((-0.46 + (i % 16) * 0.048, (0.40, 0.36, 0.33, 1.12, -0.63, -1.15)[i // 16], 0.005), (0.022, 0.012, 0.011), m["ceramic"], 0, segments=1)
    card.box((1.12, 0.74, 0.060), (0.11, 0.62, 0.12), m["plastic"], 0.006)
    for i in range(24):
        card.box((1.095 + (i % 2) * 0.050, 0.47 + (i // 2) * 0.049, 0.115), (0.030, 0.030, 0.014), m["gloss"], 0.001, segments=1)
    for y, tall in ((0.27, 0.13), (0.00, 0.24), (-0.36, 0.13), (-0.54, 0.13)):
        card.box((1.15, y, 0.050), (0.11, tall, 0.10), m["plastic"], 0.005)
        card.box((1.15, y, 0.099), (0.060, tall - 0.05, 0.004), m["gloss"], 0)
    for x in (0.55, 0.70, 0.85):
        card.box((x, 1.465, 0.035), (0.10, 0.045, 0.07), m["white"], 0.004)
    for i in range(6):
        card.box((-0.86 + i * 0.20, -1.465, 0.030), (0.15, 0.055, 0.06), m["chip"], 0.003)
    card.cyl((1.10, 1.16, 0.040), 0.062, 0.08, m["nickel"], 40, bevel=0.008)
    card.label((1.10, 1.16, 0.0808), (0.090, 0.0225), words("start", "START", (256, 64), 58, (30, 32, 36, 255)))
    card.box((1.09, 1.40, 0.030), (0.17, 0.11, 0.06), m["gloss"], 0.004)
    card.label((1.09, 1.40, 0.0606), (0.130, 0.0867), words("code", "88", (192, 128), 118, (215, 235, 255, 255), 400, 90, 14, glow=1.8))
    card.cyl((0.56, -1.33, 0.035), 0.115, 0.066, m["gloss"], 48, bevel=0.008)
    card.label((0.300, 0.74, 0.0008), (0.68, 0.0425), words("silk", "STRIX Z790-E GAMING WIFI", (1024, 64), 48, (150, 156, 168, 255), 600, 118, 8), turn=math.pi / 2)

    socket = Part("socket", (0, 0, 0.22))
    socket.prism(rounded(sx - 0.24, sy - 0.27, sx + 0.24, sy + 0.27, 0.02), 0, 0.026, m["plastic"], [rounded(sx - 0.17, sy - 0.20, sx + 0.17, sy + 0.20, 0.01)[::-1]], bevel=0.004)
    socket.box((sx, sy, 0.008), (0.35, 0.41, 0.012), m["chip"], 0)
    for i in range(20):
        for j in range(24):
            if not (7 < i < 12 and 8 < j < 15):
                socket.box((sx - 0.152 + i * 0.016, sy - 0.184 + j * 0.016, 0.018), (0.006, 0.006, 0.010), m["gold"], 0)
    frame = box(sx - 0.255, sy - 0.32, sx + 0.255, sy + 0.32).buffer(-0.03).buffer(0.03)
    window = box(sx - 0.165, sy - 0.195, sx + 0.165, sy + 0.195).union(box(sx - 0.185, sy - 0.10, sx + 0.185, sy + 0.10)).buffer(-0.015).buffer(0.015)
    socket.shape(frame.difference(window), 0.030, 0.044, m["nickel"], bevel=0.004)
    socket.tube([(sx - 0.20, sy + 0.335, 0.050), (sx + 0.20, sy + 0.335, 0.050)], 0.018, m["nickel"], 12)
    socket.tube([(sx + 0.278, sy + 0.33, 0.045), (sx + 0.278, sy - 0.30, 0.045), (sx + 0.268, sy - 0.37, 0.050), (sx + 0.225, sy - 0.40, 0.055), (sx + 0.165, sy - 0.385, 0.055)], 0.012, m["nickel"], 10)
    for x, y in ((-0.20, 0.355), (0.20, 0.355), (0, -0.345)):
        socket.cyl((sx + x, sy + y, 0.030), 0.034, 0.050, m["nickel"], 24)
        socket.cyl((sx + x, sy + y, 0.056), 0.016, 0.004, m["chip"], 6, bevel=0)
    for x in (-0.375, 0.375):
        for y in (-0.375, 0.375):
            socket.cyl((sx + x, sy + y, 0.002), 0.030, 0.006, m["nickel"], 20, bevel=0.001)

    vrm = Part("vrm", (0, 0, 0.42))
    for i in range(18):
        x, y = (-0.515, 0.38 + i * 0.088) if i < 10 else (-0.42 + (i - 10) * 0.090, 1.175)
        vrm.box((x, y, 0.036), (0.076, 0.076, 0.072), m["chip"], 0.010)
        vrm.box((x, y, 0.0725), (0.050, 0.050, 0.002), m["dark_alu"], 0)
        a, b = (x - 0.105, y) if i < 10 else (x, y + 0.105)
        vrm.box((a, b, 0.010), (0.062, 0.062, 0.018), m["chip"], 0.002)

    sinks = Part("vrm_heatsinks", (0, 0, 1.02))
    for i in range(9):
        y = 0.36 + i * 0.105
        sinks.shape(Polygon([(-0.86, y), (-0.60, y - 0.09), (-0.60, y - 0.02), (-0.86, y + 0.07)]), 0.10, 0.31 - 0.004 * i, armour_mat, bevel=0.006)
    sinks.box((-0.735, 0.80, 0.090), (0.25, 1.00, 0.050), armour_mat, 0.008)
    sinks.shape(Polygon([(-0.86, 1.24), (0.36, 1.24), (0.40, 1.30), (0.40, 1.44), (-0.86, 1.44)]), 0.070, 0.200, armour_mat, bevel=0.012, lift=lambda x, y: 0.10 * (y - 1.34))
    for i in range(3):
        sinks.box((-0.23, 1.262 + i * 0.024, 0.196), (1.14, 0.006, 0.030), m["chip"], 0, segments=1)
    for i in range(6):
        sinks.shape(slanted(-0.60 + i * 0.10, 1.435, 1.500, 0.062, -0.8), 0.080, 0.235, armour_mat, bevel=0.006)
    for i in range(7):
        sinks.shape(LineString([(0.06 + i * 0.045, 1.335), (0.10 + i * 0.045, 1.425 - 0.008 * i)]).buffer(0.0035), 0.200, 0.2105, silver, bevel=0)
    sinks.label((-0.36, 1.385, 0.2060), (0.50, 0.047), words("maker", "STRIX Z790-E", (768, 72), 58, (196, 200, 208, 255), 700, 125, 10), tilt=Matrix.Rotation(0.10, 4, "X"))
    sinks.tube([(-0.735, 0.40, 0.11), (-0.735, 1.22, 0.11), (-0.70, 1.31, 0.11), (-0.62, 1.345, 0.11), (0.32, 1.345, 0.11)], 0.028, m["copper"], 12)

    # The cover's light panel: magenta running into violet and blue behind smoked glass.
    def slashes(d):
        for k in range(1500):
            t = k / 1500
            d.line([(0, k), (640, k)], fill=(int(16 + 26 * (1 - t)), 8, int(38 + 36 * (1 - t)), 255))
        for i, (x, top, long, thick) in enumerate(((70, 330, 640, 74), (210, 470, 620, 62), (330, 620, 520, 54), (430, 780, 400, 44))):
            for k in range(long):
                t = k / long
                f = math.sin(math.pi * min(1, t * 1.05)) ** 0.6
                left = x + 190 * t ** 1.4
                d.line([(left, top + k), (left + thick * f + 4, top + k)], fill=(int(255 - 190 * t), int(20 + 30 * t), int(120 + 135 * t), 255))
        d.text((370, 1150), "STRIX", fill=(196, 84, 190, 255), font=font(104, 500, 125), anchor="mm")

    cover = Part("io_cover", (-0.30, 0, 1.36))
    shape = Polygon([(-1.24, 0.16), (-1.02, 0.16), (-0.88, 0.32), (-0.88, 1.38), (-1.08, 1.50), (-1.24, 1.50)])
    cover.shape(shape, 0.355, 0.385, m["gloss"], bevel=0.008)
    glass = Polygon([(-1.225, 0.62), (-0.90, 0.36), (-0.90, 1.365), (-1.09, 1.485), (-1.225, 1.485)])
    cover.shape(glass, 0.380, 0.392, mat("cover_glass", (0.01, 0.01, 0.02), 0, 0.08, coat=1), bevel=0.003)
    light = printed("cover_light", (640, 1500), slashes, glow=1.5, rough=0.1)
    cover.shape(glass.buffer(-0.012), 0.392, 0.3930, light, bevel=0, planar=(-1.225, 0.36, -0.90, 1.485))
    cover.shape(Polygon([(-1.225, 0.18), (-1.03, 0.18), (-0.90, 0.33), (-1.225, 0.58)]), 0.380, 0.398, armour_mat, bevel=0.005)
    cover.shape(Polygon([(-1.225, 0.18), (-1.10, 0.18), (-1.225, 0.28)]), 0.396, 0.402, silver, bevel=0.002)
    cover.box((-1.235, 0.83, 0.18), (0.022, 1.33, 0.35), m["plastic"], 0.006)

    rear = Part("io_ports", (-0.42, 0, 0.20))
    for y, a, b in [(0.28, 0.16, 0.26), (0.48, 0.15, 0.16), (0.67, 0.15, 0.16), (0.88, 0.17, 0.27), (1.09, 0.16, 0.10), (1.29, 0.13, 0.22)]:
        rear.box((-1.12, y, b / 2), (0.22, a, b), m["nickel"], 0.005)
        for k in range(2 if b > 0.12 else 1):
            rear.box((-1.228, y, b * (0.28 + 0.44 * k)), (0.012, a * 0.78, 0.045), m["chip"], 0.002)

    slots = Part("ram_slots", (0.30, 0, 0.46))
    for i in range(4):
        x = 0.52 + i * 0.098
        for s in (-1, 1):
            slots.box((x + s * 0.024, 0.74, 0.052), (0.018, 1.34, 0.104), m["plastic"], 0.004)
        slots.box((x, 0.74, 0.030), (0.040, 1.34, 0.060), m["gloss"], 0)
        slots.box((x, 0.74, 0.0605), (0.012, 1.28, 0.003), m["gold"], 0)
        slots.box((x, 0.66, 0.055), (0.036, 0.018, 0.090), m["white"], 0.002)
        slots.box((x, 1.43, 0.080), (0.060, 0.07, 0.16), m["gloss"], 0.010)
        slots.box((x, 0.06, 0.060), (0.060, 0.05, 0.12), m["plastic"], 0.008)

    pcie = Part("pcie_slots", (0, 0, 0.30))
    for y, sleeve in ((-0.105, True), (-0.700, False), (-1.150, False)):
        pcie.box((-0.41, y, 0.055), (0.90, 0.070, 0.11), m["gloss"], 0.005)
        if sleeve:
            for s in (-1, 1):
                pcie.box((-0.41, y + s * 0.043, 0.056), (0.92, 0.012, 0.112), m["nickel"], 0.003)
        pcie.box((-0.41, y, 0.1105), (0.85, 0.016, 0.003), m["gold"], 0)
        pcie.box((0.090, y, 0.05), (0.09, 0.050, 0.10), m["gloss"], 0.008)

    chipset = Part("chipset", (0, 0, 0.24))
    chipset.box((0.68, -0.45, 0.007), (0.28, 0.25, 0.014), board_material(62, size=(256, 256), base=(12, 40, 34), trace=(22, 66, 54)), 0.001)
    chipset.box((0.68, -0.45, 0.020), (0.13, 0.10, 0.014), m["gloss"], 0.001)
    ssd = board_material(63, size=(256, 256))
    for y in (0.150, -0.330, -0.930):
        chipset.box((-0.42, y, 0.024), (0.80, 0.22, 0.012), ssd, 0.001)
        for i in range(4):
            chipset.box((-0.70 + i * 0.19, y, 0.036), (0.13, 0.15, 0.014), m["chip"], 0.002)

    # Metal covers over the SSDs and chipset, split by a diagonal band.
    armour = Part("chipset_heatsink", (0, 0, 0.86))
    armour.shape(Polygon([(-1.02, 0.02), (0.36, 0.02), (0.44, 0.09), (0.44, 0.20), (-0.98, 0.20), (-1.02, 0.16)]), 0.060, 0.150, armour_mat, bevel=0.010)
    armour.shape(Polygon([(-0.62, 0.045), (-0.18, 0.045), (-0.10, 0.11), (-0.18, 0.185), (-0.58, 0.185), (-0.66, 0.11)]), 0.148, 0.172, etched, bevel=0.006)
    armour.shape(Polygon([(-0.14, 0.080), (0.02, 0.070), (0.06, 0.100), (0.02, 0.130), (-0.10, 0.135)]), 0.160, 0.180, silver, bevel=0.006)
    armour.label((-0.40, 0.115, 0.1726), (0.30, 0.075), words("m2", "M.2", (256, 64), 58, (170, 174, 182, 255), 500, 125, 8))
    upper = box(-1.08, -0.60, 1.03, -0.185)
    band = slanted(-0.16, -0.70, 0.0, 0.15)
    for area, z in ((upper.difference(band).intersection(box(-2, -1, 0.10, 1)), 0.142), (upper.difference(band).intersection(box(0.05, -1, 2, 1)), 0.150)):
        piece = max(getattr(area, "geoms", [area]), key=lambda g: g.area)
        armour.shape(piece.buffer(-0.004, join_style="mitre"), 0.055, z, armour_mat, bevel=0.008)
    armour.shape(upper.intersection(band).buffer(-0.004, join_style="mitre"), 0.055, 0.158, m["gloss"], bevel=0.006)
    armour.shape(slanted(-0.125, -0.60, -0.42, 0.135), 0.156, 0.164, silver, bevel=0.003)
    for i in range(8):
        armour.shape(LineString([(0.50 + i * 0.045, -0.515 + 0.006 * i), (0.60 + i * 0.036, -0.265)]).buffer(0.0035), 0.149, 0.1525, silver if 1 < i < 6 else etched, bevel=0)
    armour.shape(LineString([(-1.02, -0.385), (-0.02, -0.385)]).buffer(0.004), 0.140, 0.1435, m["chip"], bevel=0)
    armour.label((-0.70, -0.29, 0.1428), (0.42, 0.105), words("est", "STRIX", (512, 128), 116, (74, 77, 84, 255), 500, 125, 10, metal=0.8, rough=0.3))
    lower = box(-1.18, -1.065, 1.17, -0.790)
    bands = [slanted(-0.80, -1.10, -0.76, 0.12), slanted(0.12, -1.10, -0.76, 0.22)]
    armour.shape(lower.difference(unary_union(bands)).buffer(-0.004, join_style="mitre"), 0.055, 0.142, armour_mat, bevel=0.008)
    armour.shape(lower.intersection(bands[0]).buffer(-0.004, join_style="mitre"), 0.055, 0.148, silver, bevel=0.005)
    armour.shape(lower.intersection(bands[1]).buffer(-0.004, join_style="mitre"), 0.055, 0.150, m["gloss"], bevel=0.005)
    armour.box((-1.13, -0.93, 0.105), (0.10, 0.27, 0.085), silver, 0.008)
    for i in range(18):
        a = math.pi * (0.06 + 0.88 * i / 17)
        armour.shape(LineString([(-0.20 + 0.03 * math.cos(a), -0.99 + 0.02 * math.sin(a)), (-0.20 + 0.26 * math.cos(a), -0.99 + 0.17 * math.sin(a))]).buffer(0.0022), 0.141, 0.1440, etched, bevel=0)
    right = box(0.48, -0.785, 1.17, -0.612)
    armour.shape(right.buffer(-0.004, join_style="mitre"), 0.055, 0.146, armour_mat, bevel=0.008)
    for x, y in ((-0.94, -0.52), (0.92, -0.54), (0.24, -0.52), (-0.94, -1.00), (0.98, -0.99), (1.08, -0.69)):
        armour.cyl((x, y, 0.146), 0.026, 0.012, m["chip"], 24, bevel=0.002)
    return [card, socket, vrm, sinks, cover, rear, slots, pcie, chipset, armour]


PRODUCTS = {"gpu": gpu, "keyboard": keyboard, "mouse": mouse, "ram": ram, "cpu": cpu, "socket": socket, "motherboard": motherboard}
