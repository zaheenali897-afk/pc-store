"""Six original gaming hardware models. Each function returns its movable parts.

Proportions follow public form-factor sizes (ATX, DIMM, PCIe). The designs are original and carry no brand marks.
"""
import math

from kit import Part, brushed, circle, grain, legend_atlas, mat, pcb, rounded

BLUE, CYAN = (0.02, 0.13, 0.83), (0.0, 0.62, 1.0)


def common():
    brush, fine = brushed(), grain()
    return {
        "alu": mat("alu", (0.62, 0.65, 0.70), 1, 0.30, normal=brush, bump=0.35),
        "dark_alu": mat("dark_alu", (0.085, 0.100, 0.135), 1, 0.38, normal=brush, bump=0.4),
        "navy_alu": mat("navy_alu", (0.045, 0.10, 0.25), 1, 0.36, normal=brush, bump=0.4),
        "nickel": mat("nickel", (0.72, 0.73, 0.75), 1, 0.18),
        "copper": mat("copper", (0.83, 0.37, 0.20), 1, 0.24, normal=brush, bump=0.25),
        "gold": mat("gold", (0.93, 0.66, 0.26), 1, 0.24),
        "plastic": mat("plastic", (0.014, 0.017, 0.024), 0, 0.46, normal=fine, bump=0.35),
        "gloss": mat("gloss", (0.008, 0.010, 0.016), 0, 0.16, coat=0.6),
        "rubber": mat("rubber", (0.010, 0.011, 0.013), 0, 0.82, normal=fine, bump=0.7),
        "chip": mat("chip", (0.020, 0.021, 0.024), 0, 0.42, normal=fine, bump=0.25),
        "ceramic": mat("ceramic", (0.46, 0.38, 0.29), 0, 0.38),
        "white": mat("white", (0.62, 0.66, 0.72), 0, 0.4),
        "pad": mat("pad", (0.24, 0.30, 0.40), 0, 0.88, normal=fine, bump=0.5),
        "blue_glow": mat("blue_glow", (0.01, 0.05, 0.3), 0, 0.4, glow=BLUE, strength=1.6),
        "cyan_glow": mat("cyan_glow", (0.0, 0.12, 0.25), 0, 0.4, glow=(0.0, 0.42, 1.0), strength=1.3),
    }


def board_material(seed, **kw):
    colour, normal = pcb(seed, **kw)
    return mat(f"pcb{seed}", (1, 1, 1), 0, 0.38, image=colour, normal=normal, bump=0.6)


def ports(part, m, x, ys, z, size, face):
    for y in ys:
        part.box((x, y, z), (0.05, *size), m["nickel"], 0.004)
        part.box((x + face * 0.012, y, z), (0.05, size[0] * 0.8, size[1] * 0.62), m["chip"], 0.002)


def capacitors(part, m, spots, z, r=0.032, h=0.09):
    for x, y in spots:
        part.cyl((x, y, z + h / 2), r, h, m["dark_alu"], 20, bevel=0.005)
        part.cyl((x, y, z + h), r * 0.82, 0.004, m["alu"], 20, bevel=0)


# ---------- graphics card ----------

def gpu():
    m = common()
    board = board_material(11)
    outline = [(-1.5, -0.55), (-1.5, 0.55), (-1.38, 0.64), (1.30, 0.64), (1.5, 0.48), (1.5, -0.42), (1.36, -0.58), (-1.42, -0.58)]
    fans = [-0.98, 0.0, 0.98]

    back = Part("backplate", (0, 0, -0.62))
    slots = [[(1.02 + i * 0.075, -0.34), (1.05 + i * 0.075, -0.34), (1.05 + i * 0.075, 0.38), (1.02 + i * 0.075, 0.38)][::-1] for i in range(5)]
    back.prism(outline, -0.155, -0.130, m["dark_alu"], slots)
    for i in range(3):
        x = -1.1 + i * 0.13
        back.prism([(x, -0.4), (x + 0.04, -0.4), (x + 0.44, 0.45), (x + 0.40, 0.45)], -0.162, -0.150, m["navy_alu"], bevel=0.003)
    back.prism([(-0.25, -0.30), (0.35, -0.30), (0.35, 0.30), (-0.25, 0.30)], -0.166, -0.150, m["dark_alu"], bevel=0.006)
    for x, y in [(-1.38, 0.5), (-1.38, -0.45), (0.9, 0.5), (0.9, -0.45), (-0.33, 0.38), (0.43, 0.38), (-0.33, -0.38), (0.43, -0.38)]:
        back.cyl((x, y, -0.158), 0.030, 0.014, m["nickel"], 24)
        back.cyl((x, y, -0.167), 0.013, 0.004, m["chip"], 6, bevel=0)

    card = Part("pcb", (0, 0, -0.30))
    card.prism(rounded(-1.42, -0.52, 1.02, 0.56, 0.03), -0.075, -0.058, board, planar=(-1.42, -1.7, 1.02, 0.74), bevel=0.002)
    for side in (-1, 1):
        for i in range(8):
            x = 0.05 + side * 0.60
            card.box((x + side * (i // 4) * 0.13, 0.40 - (i % 4) * 0.23, -0.035), (0.085, 0.17, 0.045), m["chip"], 0.005)
            card.box((x + side * (i // 4) * 0.13, 0.40 - (i % 4) * 0.23, -0.0335), (0.05, 0.10, 0.046), m["dark_alu"], 0.002)
    capacitors(card, m, [(-1.30 + (i % 2) * 0.09, 0.40 - i * 0.075) for i in range(10)], -0.058, 0.026, 0.07)
    for i in range(30):
        card.box((-0.22 + (i % 10) * 0.055, (0.33, -0.36, -0.40)[i // 10], -0.051), (0.030, 0.015, 0.014), m["ceramic"], 0.002, segments=1)
    card.box((0.86, 0.50, -0.02), (0.22, 0.12, 0.09), m["plastic"], 0.006)
    for i in range(6):
        card.box((0.78 + i * 0.032, 0.565, -0.02), (0.016, 0.02, 0.03), m["gold"], 0.002, segments=1)

    pcie = Part("pcie", (0, 0, -0.30))
    pcie.box((-0.55, -0.585, -0.0665), (0.86, 0.14, 0.0165), board, 0.002, planar=(-1.0, -0.7, 0.0, 0.0))
    for i in range(38):
        if i != 5:
            for z in (-0.0577, -0.0753):
                pcie.box((-0.955 + i * 0.0218, -0.592, z), (0.013, 0.105, 0.0016), m["gold"], 0)

    chip = Part("chip", (0, 0, 0.02))
    chip.prism(rounded(-0.19, -0.24, 0.29, 0.24, 0.012), -0.058, -0.044, board_material(12, size=(512, 512), base=(14, 34, 30), trace=(26, 58, 50)), planar=(-0.19, -0.24, 0.29, 0.24), bevel=0.001)
    chip.prism(rounded(-0.18, -0.23, 0.28, 0.23, 0.02), -0.044, -0.034, m["nickel"], [rounded(-0.13, -0.18, 0.23, 0.18, 0.02)[::-1]], bevel=0.002)
    chip.box((0.05, 0, -0.034), (0.25, 0.25, 0.020), m["gloss"], 0.001)
    for i in range(24):
        a = 2 * math.pi * i / 24
        chip.box((0.05 + 0.155 * max(-1, min(1, 1.4 * math.cos(a))), 0.155 * max(-1, min(1, 1.4 * math.sin(a))), -0.040), (0.012, 0.008, 0.006), m["ceramic"], 0, segments=1)

    pads = Part("thermal", (0, 0, 0.22))
    for side in (-1, 1):
        for i in range(2):
            pads.box((0.05 + side * (0.60 + i * 0.13), 0.055, -0.006), (0.09, 0.86, 0.012), m["pad"], 0.003)
    pads.box((0.05, 0, -0.018), (0.235, 0.235, 0.004), mat("paste", (0.33, 0.35, 0.38), 0.3, 0.55), 0.001)
    pads.box((-1.10, 0.05, -0.006), (0.12, 0.80, 0.012), m["pad"], 0.003)

    sink = Part("heatsink", (0, 0, 0.50))
    sink.box((0.05, 0, 0.004), (0.52, 0.52, 0.034), m["copper"], 0.006)
    for i in range(6):
        y = -0.36 + i * 0.144
        ends = 1.34 - 0.05 * (i % 2)
        path = [(-ends, y, 0.10), (-0.55, y, 0.10), (-0.36, y * 0.72, 0.045), (-0.2, y * 0.62, 0.03), (0.3, y * 0.62, 0.03), (0.46, y * 0.72, 0.045), (0.65, y, 0.10), (ends, y, 0.10)]
        smooth = []
        for a, b in zip(path, path[1:]):
            smooth += [tuple(a[k] + (b[k] - a[k]) * t / 3 for k in range(3)) for t in range(3)]
        sink.tube(smooth + [path[-1]], 0.032, m["copper"], 12)
    for i in range(74):
        x = -1.36 + i * 0.0372
        sink.box((x, 0, 0.165), (0.0065, 0.98 - 0.05 * (i % 2), 0.15), m["alu"], 0)

    shroud = Part("shroud", (0, 0, 1.62))
    shroud.prism(outline, 0.355, 0.385, m["plastic"], [circle(x, 0.02, 0.452, 72)[::-1] for x in fans], bevel=0.008)
    for x in fans:
        shroud.prism(circle(x, 0.02, 0.478, 72), 0.372, 0.396, m["dark_alu"], [circle(x, 0.02, 0.455, 72)[::-1]], bevel=0.005)
    for a, b in zip(outline, outline[1:] + outline[:1]):
        length = math.dist(a, b)
        deep = 0.30 if abs(a[1] - b[1]) < 0.02 else 0.46
        shroud.box(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.372 - deep / 2), (length, 0.026, deep), m["plastic"], 0.005,
                   rot=("Z", math.atan2(b[1] - a[1], b[0] - a[0])))
    for x in (-0.49, 0.49):
        for s in (-1, 1):
            shroud.prism([(x - 0.17, s * 0.60), (x + 0.17, s * 0.60), (x + 0.035, s * 0.30), (x - 0.035, s * 0.30)][::s], 0.380, 0.408, m["navy_alu"], bevel=0.008)
            shroud.prism([(x - 0.085, s * 0.565), (x - 0.055, s * 0.565), (x + 0.008, s * 0.37), (x - 0.008, s * 0.37)][::s], 0.404, 0.412, m["cyan_glow"], bevel=0.002)
    shroud.box((0.05, 0.655, 0.27), (1.7, 0.012, 0.030), m["blue_glow"], 0.004)

    bracket = Part("bracket", (-0.55, 0, 0.12))
    bracket.box((-1.535, 0.0, 0.12), (0.016, 1.16, 0.40), m["nickel"], 0.004)
    bracket.box((-1.585, 0.585, 0.12), (0.11, 0.016, 0.40), m["nickel"], 0.004)
    ports(bracket, m, -1.545, (0.30, 0.08, -0.14), 0.02, (0.16, 0.055), -1)
    ports(bracket, m, -1.545, (-0.36,), 0.02, (0.16, 0.06), -1)
    for i in range(9):
        bracket.box((-1.546, 0.40 - i * 0.10, 0.215), (0.006, 0.055, 0.11), m["chip"], 0.002)

    parts = [back, card, pcie, chip, pads, sink, shroud, bracket]
    for n, x in enumerate(fans):
        fan = Part(f"fan{n + 1}", (0, 0, 1.08), (x, 0.02, 0.31))
        fan.cyl((x, 0.02, 0.31), 0.125, 0.085, m["gloss"], 48, bevel=0.012)
        fan.cyl((x, 0.02, 0.354), 0.085, 0.004, m["navy_alu"], 48, bevel=0.001)
        fan.prism(circle(x, 0.02, 0.440, 72), 0.292, 0.328, m["plastic"], [circle(x, 0.02, 0.428, 72)[::-1]], bevel=0.003)
        for b in range(11):
            start = 2 * math.pi * b / 11

            def blade(u, v, start=start, x=x):
                r = 0.115 + 0.317 * u
                a = start + 0.62 * u ** 1.25 + (v - 0.5) * (0.60 - 0.12 * u)
                lift = (v - 0.5) * (0.085 - 0.030 * u) + 0.012 * math.sin(math.pi * v)
                return (x + r * math.cos(a), 0.02 + r * math.sin(a), 0.31 - lift)

            fan.sheet(blade, 7, 5, 0.007, m["plastic"])
        parts.append(fan)
    return parts


# ---------- keyboard ----------

ROWS = [
    [("Esc", 1)] + [(f"F{i}", 1) for i in range(1, 13)] + [("Prt", 1), ("Del", 1), (None, 1)],
    [(k, 1) for k in "`1234567890-="] + [("Back", 2), ("Home", 1)],
    [("Tab", 1.5)] + [(k, 1) for k in "QWERTYUIOP[]"] + [("\\", 1.5), ("PgUp", 1)],
    [("Caps", 1.75)] + [(k, 1) for k in "ASDFGHJKL;'"] + [("Enter", 2.25), ("PgDn", 1)],
    [("Shift", 2.25)] + [(k, 1) for k in "ZXCVBNM,./"] + [("Shift", 1.75), ("Up", 1), ("End", 1)],
    [("Ctrl", 1.25), ("Super", 1.25), ("Alt", 1.25), ("", 6.25), ("Alt", 1), ("Fn", 1), ("Ctrl", 1), ("Left", 1), ("Down", 1), ("Right", 1)],
]
PITCH = 0.1905


def keyboard():
    m = common()
    keys, labels = [], []
    for r, row in enumerate(ROWS):
        x = 0.0
        for label, w in row:
            if label is not None:
                keys.append((label, (x + w / 2 - 8) * PITCH, (2.5 - r) * PITCH, w, r))
                if label not in labels:
                    labels.append(label)
            x += w
    half_w, half_h = 8 * PITCH + 0.075, 3 * PITCH + 0.075
    legends = legend_atlas(labels)
    keycap = mat("keycap", (0.016, 0.019, 0.028), 0, 0.42, normal=grain(), bump=0.4, glow_image=legends, strength=1.4)
    accent = mat("keycap_accent", (0.012, 0.055, 0.26), 0, 0.40, normal=grain(), bump=0.4, glow_image=legends, strength=1.4)
    board = board_material(21)
    holes = [[(x - 0.07, y - 0.07), (x - 0.07, y + 0.07), (x + 0.07, y + 0.07), (x + 0.07, y - 0.07)] for _, x, y, _, _ in keys]

    case = Part("case", (0, 0, -0.55))
    outer = rounded(-half_w, -half_h, half_w, half_h, 0.07)
    inner = rounded(-half_w + 0.055, -half_h + 0.055, half_w - 0.055, half_h - 0.055, 0.035)
    case.prism(outer, -0.18, -0.145, m["dark_alu"], bevel=0.012)
    case.prism(outer, -0.150, 0.075, m["dark_alu"], [inner[::-1]], bevel=0.012)
    case.box((0, half_h + 0.004, -0.02), (2.2, 0.012, 0.022), m["cyan_glow"], 0.003)
    for x in (-1.25, 1.25):
        case.box((x, half_h - 0.16, -0.20), (0.42, 0.10, 0.05), m["rubber"], 0.012)
        case.box((x, -half_h + 0.14, -0.187), (0.42, 0.08, 0.02), m["rubber"], 0.006)
    case.box((-1.1, half_h, -0.07), (0.10, 0.03, 0.045), m["chip"], 0.012)

    foam = Part("foam", (0, 0, -0.32))
    foam.prism(rounded(-half_w + 0.065, -half_h + 0.065, half_w - 0.065, half_h - 0.065, 0.03), -0.140, -0.108, m["pad"], bevel=0.004)

    card = Part("pcb", (0, 0, -0.10))
    w, h = half_w - 0.065, half_h - 0.065
    card.prism(rounded(-w, -h, w, h, 0.03), -0.102, -0.086, board, planar=(-w, -w, w, w), bevel=0.002)
    for _, x, y, _, _ in keys:
        card.box((x, y + 0.05, -0.083), (0.034, 0.028, 0.008), m["white"], 0, segments=1)
    card.box((-1.1, h - 0.02, -0.07), (0.09, 0.075, 0.032), m["nickel"], 0.01)

    rgb = Part("leds", (0, 0, 0.0))
    for _, x, y, _, _ in keys:
        rgb.box((x, y + 0.05, -0.077), (0.022, 0.018, 0.006), m["cyan_glow"] if (x + y) > 0 else m["blue_glow"], 0, segments=1)

    plate = Part("plate", (0, 0, 0.16))
    plate.prism(rounded(-w, -h, w, h, 0.03), -0.030, -0.015, m["navy_alu"], [q for q in holes], bevel=0)

    stabs = Part("stabilizers", (0, 0, 0.30))
    for _, x, y, width, _ in keys:
        if width >= 2:
            reach = 0.5 if width > 6 else 0.119
            for s in (-1, 1):
                stabs.box((x + s * reach, y - 0.012, 0.005), (0.062, 0.125, 0.075), m["gloss"], 0.006)
                stabs.box((x + s * reach, y - 0.01, 0.062), (0.030, 0.040, 0.05), m["white"], 0.003)
            stabs.tube([(x - reach, y + 0.03, 0), (x - reach, y - 0.085, 0), (x + reach, y - 0.085, 0), (x + reach, y + 0.03, 0)], 0.008, m["nickel"], 8)

    base = Part("switches", (0, 0, 0.44))
    springs = Part("springs", (0, 0, 0.74))
    stems = Part("stems", (0, 0, 0.98))
    stem = mat("stem", (0.0, 0.32, 0.80), 0, 0.35)
    top = mat("switch_top", (0.10, 0.13, 0.19), 0, 0.22, coat=0.4)
    for _, x, y, _, _ in keys:
        base.box((x, y, -0.045), (0.138, 0.138, 0.055), m["plastic"], 0.006, segments=1, taper=(1.0, 1.0))
        base.box((x, y, 0.012), (0.150, 0.150, 0.062), top, 0.008, segments=1, taper=(0.78, 0.78))
        turns = [(x + 0.021 * math.cos(a), y + 0.021 * math.sin(a), -0.045 + 0.095 * a / (2 * math.pi * 5)) for a in (2 * math.pi * k / 7 for k in range(36))]
        springs.tube(turns, 0.0035, m["nickel"], 3)
        stems.box((x, y, 0.036), (0.070, 0.058, 0.030), stem, 0.004, segments=1)
        stems.box((x, y, 0.066), (0.041, 0.012, 0.036), stem, 0)
        stems.box((x, y, 0.066), (0.012, 0.041, 0.036), stem, 0)

    def caps(name, chosen, explode):
        part = Part(name, explode)
        for label, x, y, width, r in chosen:
            size = (width * PITCH - 0.010, PITCH - 0.010)
            tx, ty = size[0] - 0.056, size[1] - 0.052
            i, cell = labels.index(label), 1 / 12
            cx, cy = (i % 12 + 0.5) * cell, 1 - (i // 12 + 0.5) * cell
            special = label in ("Esc", "Enter", "W", "A", "S", "D", "Up", "Left", "Down", "Right")

            def uv(co, n, cx=cx, cy=cy):
                if n.z > 0.6:
                    return (cx + max(-0.48, min(0.48, co.x / 0.135)) * cell, cy + max(-0.48, min(0.48, (co.y - 0.006) / 0.135)) * cell)
                return (0.999, 0.001)

            def shell(u, v, size=size, tx=tx, ty=ty):
                """A dished top, then a tapered skirt."""
                px, py = 2 * u - 1, 2 * v - 1
                edge = max(abs(px), abs(py))
                if edge > 0.72:
                    t = (edge - 0.72) / 0.28
                    sx, sy = tx / 2 + (size[0] - tx) / 2 * t, ty / 2 + (size[1] - ty) / 2 * t
                    return (px / edge * sx, py / edge * sy, 0.075 - 0.095 * t ** 0.9)
                qx, qy = px / 0.72, py / 0.72
                dish = 0.0 if width > 2 else 0.011 * (1 - qx * qx)
                return (qx * tx / 2, qy * ty / 2, 0.079 - dish)

            from mathutils import Matrix
            tilt = Matrix.Rotation((2.6 - r) * 0.030, 4, "X")
            part.sheet(shell, 8, 8, 0.012, accent if special else keycap, uv=uv, matrix=Matrix.Translation((x, y, 0.085)) @ tilt)
        return part

    left = caps("keycaps_left", [k for k in keys if k[1] < -0.55], (-0.05, 0, 1.46))
    middle = caps("keycaps_middle", [k for k in keys if -0.55 <= k[1] < 0.55], (0, 0, 1.54))
    right = caps("keycaps_right", [k for k in keys if k[1] >= 0.55], (0.05, 0, 1.46))
    dial = Part("dial", (0.05, 0.06, 1.10), (7.5 * PITCH, 2.5 * PITCH, 0.05))
    dial.cyl((7.5 * PITCH, 2.5 * PITCH, 0.055), 0.078, 0.10, m["alu"], 56, bevel=0.008)
    for i in range(36):
        a = 2 * math.pi * i / 36
        dial.box((7.5 * PITCH + 0.079 * math.cos(a), 2.5 * PITCH + 0.079 * math.sin(a), 0.058), (0.004, 0.006, 0.070), m["dark_alu"], 0, rot=("Z", a))
    dial.cyl((7.5 * PITCH, 2.5 * PITCH, 0.0), 0.030, 0.09, m["nickel"], 20)
    return [case, foam, card, rgb, plate, stabs, base, springs, stems, left, middle, right, dial]


# ---------- mouse ----------

def mouse():
    from mathutils import Vector
    m = common()
    length, front = 1.24, 0.62
    shell_mat = mat("shell", (0.013, 0.016, 0.024), 0, 0.40, normal=grain(), bump=0.45, coat=0.15)

    def width(t):  # t: 0 at the back, 1 at the front
        end = (1 - abs(2 * t - 1) ** 5.5) ** 0.42
        return (0.335 - 0.045 * math.sin(math.pi * min(1, max(0, (t - 0.18) / 0.72)))) * end

    def height(t):
        return (0.10 + 0.30 * math.sin(math.pi * min(1, (t * 0.86 + 0.10))) ** 0.85) * (1 - (2 * t - 1) ** 8) ** 0.4

    def skin(u, t, inset=0.0):  # u: -1 left, 1 right
        a = u * math.pi / 2
        w, h = width(t) - inset, height(t) - inset
        sx = math.copysign(abs(math.sin(a)) ** 0.72, a)
        sz = abs(math.cos(a)) ** 0.60
        waist = 1 - 0.10 * (1 - sz) * math.sin(math.pi * t)
        return Vector((sx * w * waist, (t - 0.5) * length, -0.02 + sz * h))

    def panel(part, u0, u1, t0, t1, nu, nv, material, inset=0.0, thick=0.016):
        part.sheet(lambda u, v: skin(u0 + (u1 - u0) * u, t0 + (t1 - t0) * v, inset), nu, nv, -thick, material)

    bottom = Part("base", (0, 0, -0.34))
    outline = [(-width(t), (t - 0.5) * length) for t in [i / 40 for i in range(1, 40)]]
    outline += [(-x, y) for x, y in reversed(outline)]
    bottom.prism(outline[::-1], -0.050, -0.022, m["plastic"], [circle(0, 0.02, 0.055, 32)], bevel=0.007)
    for y, w in ((0.52, 0.17), (-0.52, 0.22)):
        bottom.prism(rounded(-w, y - 0.035, w, y + 0.035, 0.034), -0.057, -0.048, m["white"], bevel=0.002)
    bottom.prism(circle(0, 0.02, 0.085, 40), -0.057, -0.048, m["white"], [circle(0, 0.02, 0.060, 32)[::-1]], bevel=0.001)

    frame = Part("frame", (0, 0, 0.30))
    bone = mat("frame", (0.030, 0.075, 0.22), 0, 0.45, normal=grain(), bump=0.3)
    size = 0.052
    for row in range(9):
        for col in range(-4, 5):
            x, y = (col + 0.5 * (row % 2)) * size * 1.80, -0.50 + row * size * 1.56
            t = y / length + 0.5
            if t < 0.05 or abs(x) > width(t) - 0.085:
                continue
            ring = [(x + size * math.cos(math.radians(60 * k + 30)), y + size * math.sin(math.radians(60 * k + 30))) for k in range(6)]
            hole = [(x + size * 0.80 * math.cos(math.radians(60 * k + 30)), y + size * 0.80 * math.sin(math.radians(60 * k + 30))) for k in range(6)]
            z = 0.05 + 0.10 * math.sin(math.pi * t)
            frame.prism(ring, z, z + 0.028, bone, [hole[::-1]], bevel=0.002)
    for s in (-1, 1):
        frame.tube([tuple(skin(s * 0.80, 0.08 + i * 0.05, 0.028)) for i in range(18)], 0.014, bone, 8)
    for y in (-0.42, 0.10):
        for s in (-1, 1):
            frame.cyl((s * 0.20, y, 0.03), 0.022, 0.10, bone, 16)

    card = Part("pcb", (0, 0, -0.10))
    outline = [(-0.19, -0.30), (0.19, -0.30), (0.19, 0.12), (0.245, 0.20), (0.245, 0.50), (0.07, 0.50), (0.07, 0.24), (-0.07, 0.24), (-0.07, 0.50), (-0.245, 0.50), (-0.245, 0.20), (-0.19, 0.12)]
    card.prism(outline, -0.012, 0.002, board_material(31, size=(512, 512)), [circle(0, 0.02, 0.05, 24)[::-1]], planar=(-0.4, -0.35, 0.4, 0.55), bevel=0.001)
    card.box((-0.09, -0.17, 0.010), (0.09, 0.09, 0.018), m["chip"], 0.003)
    card.box((0.09, -0.20, 0.008), (0.06, 0.05, 0.014), m["chip"], 0.003)
    for i in range(18):
        card.box((-0.15 + (i % 6) * 0.055, (-0.085, -0.25, 0.10)[i // 6], 0.006), (0.020, 0.011, 0.010), m["ceramic"], 0, segments=1)
    card.box((0, 0.47, 0.012), (0.10, 0.07, 0.034), m["nickel"], 0.010)

    sensor = Part("sensor", (0, 0, 0.13))
    sensor.box((0, 0.02, 0.020), (0.115, 0.15, 0.034), m["chip"], 0.004)
    sensor.cyl((0, 0.02, 0.039), 0.030, 0.008, m["gold"], 32)
    sensor.cyl((0, 0.02, -0.020), 0.040, 0.030, mat("lens", (0.55, 0.75, 0.95), 0, 0.05, coat=1), 32)
    for i in range(8):
        for s in (-1, 1):
            sensor.box((s * 0.064, -0.035 + i * 0.0157, 0.004), (0.018, 0.006, 0.006), m["gold"], 0, segments=1)

    switches = Part("switches", (0, 0, 0.20))
    for s in (-1, 1):
        switches.box((s * 0.155, 0.34, 0.040), (0.065, 0.130, 0.070), m["gloss"], 0.004)
        switches.box((s * 0.155, 0.34, 0.052), (0.067, 0.132, 0.012), m["blue_glow"], 0.002)
        switches.box((s * 0.155, 0.365, 0.080), (0.022, 0.018, 0.016), m["white"], 0.004)
        for k in (-1, 0, 1):
            switches.box((s * 0.155, 0.34 + k * 0.045, -0.012), (0.012, 0.008, 0.035), m["gold"], 0, segments=1)

    wheel = Part("wheel", (0, 0.20, 0.62), (0, 0.33, 0.235))
    wheel.cyl((0, 0.33, 0.235), 0.108, 0.070, m["rubber"], 56, "X", bevel=0.014)
    for i in range(28):
        a = 2 * math.pi * i / 28
        wheel.box((0, 0.33 + 0.109 * math.cos(a), 0.235 + 0.109 * math.sin(a)), (0.056, 0.009, 0.007), m["rubber"], 0.002, segments=1, rot=("X", a + math.pi / 2))
    for s in (-1, 1):
        wheel.cyl((s * 0.037, 0.33, 0.235), 0.086, 0.006, m["cyan_glow"], 48, "X", bevel=0.001)
        wheel.cyl((s * 0.040, 0.33, 0.235), 0.070, 0.008, m["dark_alu"], 48, "X", bevel=0.001)
    wheel.cyl((0, 0.33, 0.235), 0.014, 0.19, m["nickel"], 16, "X", bevel=0.001)

    left, right = Part("button_left", (-0.20, 0.12, 0.92)), Part("button_right", (0.20, 0.12, 0.92))
    panel(left, -0.80, -0.045, 0.535, 0.985, 14, 18, shell_mat)
    panel(right, 0.045, 0.80, 0.535, 0.985, 14, 18, shell_mat)

    back = Part("shell", (0, -0.18, 0.80))
    panel(back, -1, 1, 0.012, 0.525, 40, 22, shell_mat)
    panel(back, -1, -0.812, 0.525, 0.985, 5, 18, shell_mat)
    panel(back, 0.812, 1, 0.525, 0.985, 5, 18, shell_mat)
    spine = [tuple(skin(0, 0.14 + i * 0.03, -0.003)) for i in range(8)]
    for s in (-1, 1):
        back.tube([(x + s * (0.035 + 0.012 * i), y, z - 0.004 * i * 0.3) for i, (x, y, z) in enumerate(spine)], 0.007, m["cyan_glow"], 6)

    side = Part("side_buttons", (-0.42, 0, 0.36))
    for t0, t1 in ((0.40, 0.525), (0.535, 0.66)):
        side.sheet(lambda u, v, t0=t0, t1=t1: skin(-0.885 + 0.10 * u, t0 + (t1 - t0) * v, -0.012), 5, 8, -0.018, m["gloss"], 0.004)
    return [bottom, card, sensor, switches, frame, wheel, back, left, right, side]


# ---------- memory ----------

def ram():
    m = common()
    half, top = 0.6667, 0.36

    card = Part("pcb", (0, 0, 0), (0, 0, 0))
    notch = 0.045
    outline = [(-half, 0), (notch - 0.012, 0), (notch - 0.012, 0.04), (notch + 0.012, 0.04), (notch + 0.012, 0), (half, 0), (half, 0.313), (-half, 0.313)]
    card.prism(outline, -0.0064, 0.0064, board_material(41), planar=(-half, -0.5, half, 0.83), bevel=0.001)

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
        part.box((0, 0.175, s * 0.0215), (1.24, 0.15, 0.007), m["pad"], 0.002)
        return part

    def spreader(name, s):
        part = Part(name, (0, 0, s * 0.92))
        z0, z1 = sorted((s * 0.026, s * 0.038))
        edge = [(-half, 0.055), (-0.22, 0.055), (-0.17, 0.085), (0.17, 0.085), (0.22, 0.055), (half, 0.055), (half, top), (0.40, top), (0.34, top - 0.045), (-0.34, top - 0.045), (-0.40, top), (-half, top)]
        part.prism(edge, z0, z1, m["dark_alu"], bevel=0.004)
        z0, z1 = sorted((s * 0.036, s * 0.050))
        part.prism([(-0.64, 0.10), (-0.30, 0.10), (-0.10, 0.30), (-0.64, 0.30)], z0, z1, m["navy_alu"], bevel=0.005)
        part.prism([(0.64, 0.30), (0.06, 0.30), (-0.14, 0.10), (0.64, 0.10)], z0, z1, m["dark_alu"], bevel=0.005)
        for i in range(7):
            x = 0.20 + i * 0.058
            z0, z1 = sorted((s * 0.049, s * 0.057))
            part.prism([(x, 0.13), (x + 0.018, 0.13), (x + 0.108, 0.27), (x + 0.090, 0.27)], z0, z1, m["alu"], bevel=0.002)
        z0, z1 = sorted((s * 0.038, s * 0.047))
        part.prism([(-0.265, 0.10), (-0.250, 0.10), (-0.050, 0.30), (-0.065, 0.30)], z0, z1, m["blue_glow"], bevel=0.001)
        return part

    leds = Part("leds", (0, 0.22, 0))
    leds.box((0, 0.325, 0), (1.22, 0.022, 0.012), board_material(42, size=(256, 256)), 0.001)
    for i in range(10):
        leds.box((-0.54 + i * 0.12, 0.340, 0), (0.036, 0.010, 0.026), m["cyan_glow"], 0.002)

    diffuser = Part("diffuser", (0, 0.46, 0))
    glow = mat("diffuser", (0.30, 0.42, 0.60), 0, 0.32, glow=(0.0, 0.20, 1.0), strength=0.9, coat=0.5)
    diffuser.prism([(-half, 0.350), (half, 0.350), (half, 0.405), (0.42, 0.430), (-0.42, 0.430), (-half, 0.405)], -0.030, 0.030, glow, bevel=0.010, segments=3)
    return [card, pins, chips("chips_front", 1), chips("chips_back", -1), pad("pad_front", 1), pad("pad_back", -1),
            spreader("spreader_front", 1), spreader("spreader_back", -1), leds, diffuser]


# ---------- processor ----------

def cpu():
    m = common()
    h = 0.2
    green = board_material(51, base=(12, 40, 34), trace=(22, 66, 54))

    base = Part("substrate", (0, 0, 0))
    outline = [(-h, -h), (h, -h), (h, 0.09), (h - 0.008, 0.095), (h - 0.008, 0.115), (h, 0.12), (h, h), (-h, h), (-h, 0.12), (-h + 0.008, 0.115), (-h + 0.008, 0.095), (-h, 0.09)]
    base.prism(outline, -0.012, 0, green, planar=(-h, -h, h, h), bevel=0.0008)
    base.prism([(-0.192, -0.192), (-0.170, -0.192), (-0.192, -0.170)], 0, 0.0006, m["gold"], bevel=0)

    pads = Part("contacts", (0, 0, -0.10))
    for i in range(34):
        for j in range(34):
            if 11 < i < 22 and 11 < j < 22:
                continue
            pads.box((-0.1815 + i * 0.011, -0.1815 + j * 0.011, -0.0124), (0.0080, 0.0080, 0.0012), m["gold"], 0)

    caps = Part("capacitors", (0, 0, -0.10))
    for i in range(25):
        caps.box((-0.036 + (i % 5) * 0.018, -0.036 + (i // 5) * 0.018, -0.0150), (0.012, 0.0065, 0.006), m["ceramic"], 0.0008, segments=1)

    stack = [
        ("layer_power", "copper", (0.80, 0.42, 0.22)),
        ("layer_signal", "layer_signal", (0.02, 0.18, 0.62)),
        ("layer_logic", "layer_logic", (0.10, 0.50, 0.72)),
    ]
    parts = [base, pads, caps]
    for n, (name, material, colour) in enumerate(stack):
        layer = Part(name, (0, 0, 0.09 + n * 0.075))
        surface = m[material] if material in m else mat(material, colour, 0.85, 0.28)
        z = 0.0005 + n * 0.0022
        layer.box((0, 0, z + 0.0007), (0.150, 0.112, 0.0014), surface, 0)
        # Conductors shown larger than life so the layer can be read.
        for i in range(22):
            if n % 2:
                layer.box((0, -0.050 + i * 0.0048, z + 0.0017), (0.142 - 0.03 * (i % 3), 0.0016, 0.0006), m["gold"], 0)
            else:
                layer.box((-0.068 + i * 0.0065, 0, z + 0.0017), (0.0022, 0.104 - 0.02 * (i % 3), 0.0006), m["gold"], 0)
        parts.append(layer)

    die = Part("die", (0, 0, 0.32))
    die.box((0, 0, 0.0100), (0.150, 0.112, 0.0060), mat("silicon", (0.09, 0.11, 0.18), 0.75, 0.10, coat=0.8), 0.0008)
    blocks = [(-0.050, 0.030, 0.040, 0.040), (-0.004, 0.030, 0.040, 0.040), (0.042, 0.030, 0.040, 0.040), (-0.050, -0.030, 0.040, 0.040), (-0.004, -0.030, 0.040, 0.040), (0.042, -0.030, 0.040, 0.040), (-0.004, 0, 0.130, 0.012)]
    tones = [(0.06, 0.15, 0.42), (0.03, 0.26, 0.52), (0.10, 0.12, 0.34)]
    for i, (x, y, a, b) in enumerate(blocks):
        die.box((x, y, 0.0131), (a, b, 0.0004), mat(f"block{i % 3}", tones[i % 3], 0.8, 0.16, coat=0.6), 0)
    parts.append(die)

    solder = Part("solder", (0, 0, 0.41))
    solder.box((0, 0, 0.0145), (0.154, 0.116, 0.0018), mat("indium", (0.70, 0.71, 0.74), 1, 0.42, normal=grain(), bump=0.4), 0.0006)
    parts.append(solder)

    lid = Part("heat_spreader", (0, 0, 0.56))
    rim = rounded(-0.176, -0.176, 0.176, 0.176, 0.016, 6)
    lid.prism(rim, 0.0010, 0.0160, m["nickel"], [rounded(-0.118, -0.118, 0.118, 0.118, 0.014)[::-1]], bevel=0.002)
    lid.prism(rim, 0.0158, 0.0215, m["nickel"], bevel=0.002)
    lid.prism(rounded(-0.150, -0.160, 0.150, 0.160, 0.014, 6), 0.0205, 0.0335, m["alu"], bevel=0.0035, segments=3, tile=3)
    etched = mat("etched", (0.20, 0.23, 0.30), 0.9, 0.55)
    for i in range(3):
        x = -0.055 + i * 0.030
        lid.prism([(x, -0.045), (x + 0.012, -0.045), (x + 0.062, 0.055), (x + 0.050, 0.055)], 0.0334, 0.0338, etched, bevel=0)
    lid.box((0, -0.105, 0.0336), (0.150, 0.0022, 0.0004), etched, 0)
    parts.append(lid)
    return parts


# ---------- motherboard ----------

def motherboard():
    m = common()
    w, h = 1.22, 1.525
    sx, sy = -0.12, 0.72

    card = Part("pcb", (0, 0, -0.34))
    card.prism(rounded(-w, -h, w, h, 0.025), -0.016, 0, board_material(61), planar=(-h, -h, h, h), bevel=0.002)
    for x in (-1.15, 0.38, 1.14):
        for y in (-1.44, 0.10, 1.44):
            card.cyl((x, y, 0.0005), 0.034, 0.002, m["nickel"], 24, bevel=0)
    capacitors(card, m, [(0.33, 0.45 + i * 0.09) for i in range(6)] + [(-1.05 + i * 0.09, -1.40) for i in range(6)], 0, 0.028, 0.08)
    for i in range(60):
        card.box((-0.40 + (i % 12) * 0.05, (0.36, 0.30, -0.34, -0.72, -1.10)[i // 12], 0.005), (0.022, 0.012, 0.011), m["ceramic"], 0, segments=1)
    card.box((1.14, 0.42, 0.055), (0.10, 0.52, 0.11), m["plastic"], 0.006)
    for i in range(24):
        card.box((1.115 + (i % 2) * 0.05, 0.20 + (i // 2) * 0.040, 0.105), (0.026, 0.026, 0.014), m["chip"], 0.001, segments=1)
    for i in range(3):
        card.box((1.16, -0.52 - i * 0.19, 0.045), (0.12, 0.15, 0.09), m["plastic"], 0.005)
    card.box((-0.78, 1.45, 0.05), (0.24, 0.10, 0.10), m["plastic"], 0.005)
    card.cyl((0.30, -0.95, 0.022), 0.10, 0.032, m["nickel"], 40)
    for i in range(5):
        card.box((-0.85 + i * 0.30, -1.46, 0.03), (0.20, 0.05, 0.06), m["chip"], 0.003)

    socket = Part("socket", (0, 0, 0.22))
    socket.prism(rounded(sx - 0.30, sy - 0.32, sx + 0.30, sy + 0.32, 0.02), 0, 0.030, m["plastic"], [rounded(sx - 0.20, sy - 0.20, sx + 0.20, sy + 0.20, 0.01)[::-1]], bevel=0.004)
    socket.box((sx, sy, 0.010), (0.41, 0.41, 0.012), m["chip"], 0)
    for i in range(24):
        for j in range(24):
            if not (8 < i < 15 and 8 < j < 15):
                socket.box((sx - 0.184 + i * 0.016, sy - 0.184 + j * 0.016, 0.020), (0.006, 0.006, 0.010), m["gold"], 0)
    socket.prism(rounded(sx - 0.29, sy - 0.30, sx + 0.29, sy + 0.30, 0.03), 0.032, 0.046, m["nickel"], [rounded(sx - 0.18, sy - 0.17, sx + 0.18, sy + 0.17, 0.03)[::-1]], bevel=0.003)
    socket.tube([(sx + 0.335, sy - 0.30, 0.030), (sx + 0.335, sy + 0.30, 0.030), (sx + 0.30, sy + 0.345, 0.030), (sx - 0.05, sy + 0.345, 0.030)], 0.011, m["nickel"], 10)
    for x in (-0.31, 0.31):
        for y in (-0.37, 0.37):
            socket.cyl((sx + x, sy + y, 0.012), 0.026, 0.024, m["nickel"], 20)

    vrm = Part("vrm", (0, 0, 0.42))
    spots = [(-0.62, 0.36 + i * 0.105) for i in range(8)] + [(-0.42 + i * 0.105, 1.24) for i in range(8)]
    for i, (x, y) in enumerate(spots):
        vertical = i < 8
        vrm.box((x, y, 0.038), (0.088, 0.088, 0.075), m["chip"], 0.008)
        vrm.box((x, y, 0.0765), (0.058, 0.058, 0.002), m["dark_alu"], 0)
        a, b = (x - 0.105, y) if vertical else (x, y + 0.105)
        vrm.box((a, b, 0.010), (0.062, 0.062, 0.018), m["chip"], 0.002)

    sinks = Part("vrm_heatsinks", (0, 0, 1.02))
    for i in range(9):
        y = 0.40 + i * 0.105
        sinks.box((-0.735, y, 0.175), (0.23, 0.068, 0.16), m["dark_alu"], 0.008)
    sinks.box((-0.735, 0.82, 0.110), (0.25, 0.98, 0.050), m["navy_alu"], 0.008)
    for i in range(9):
        x = -0.42 + i * 0.098
        sinks.box((x, 1.345, 0.165), (0.064, 0.20, 0.14), m["dark_alu"], 0.008)
    sinks.box((-0.03, 1.345, 0.110), (0.90, 0.22, 0.050), m["navy_alu"], 0.008)
    sinks.tube([(-0.735, 0.45, 0.13), (-0.735, 1.20, 0.13), (-0.70, 1.30, 0.13), (-0.62, 1.345, 0.13), (0.38, 1.345, 0.13)], 0.028, m["copper"], 12)

    cover = Part("io_cover", (-0.30, 0, 1.36))
    cover.prism([(-1.20, 0.10), (-0.90, 0.10), (-0.86, 0.22), (-0.86, 1.32), (-0.92, 1.46), (-1.20, 1.46)], 0.33, 0.36, m["dark_alu"], bevel=0.008)
    cover.box((-1.195, 0.78, 0.18), (0.022, 1.36, 0.33), m["dark_alu"], 0.006)
    for i in range(3):
        y = 0.55 + i * 0.12
        cover.prism([(-1.14, y), (-0.93, y + 0.21), (-0.93, y + 0.25), (-1.14, y + 0.04)], 0.355, 0.364, m["cyan_glow"], bevel=0.002)

    rear = Part("io_ports", (-0.42, 0, 0.20))
    for y, a, b in [(0.24, 0.16, 0.26), (0.46, 0.15, 0.16), (0.66, 0.15, 0.16), (0.88, 0.17, 0.27), (1.10, 0.16, 0.10), (1.30, 0.13, 0.22)]:
        rear.box((-1.10, y, b / 2), (0.22, a, b), m["nickel"], 0.005)
        for k in range(2 if b > 0.12 else 1):
            rear.box((-1.208, y, b * (0.28 + 0.44 * k)), (0.012, a * 0.78, 0.045), m["blue_glow"] if k else m["chip"], 0.002)

    slots = Part("ram_slots", (0.30, 0, 0.46))
    for i in range(4):
        x = 0.50 + i * 0.105
        slots.box((x, 0.70, 0.045), (0.066, 1.36, 0.09), m["plastic"], 0.005)
        slots.box((x, 0.70, 0.0905), (0.018, 1.30, 0.003), m["gold"], 0)
        if i % 2:
            slots.box((x, 0.70, 0.050), (0.074, 1.30, 0.070), m["alu"], 0.004)
        for s in (-1, 1):
            slots.box((x, 0.70 + s * 0.70, 0.075), (0.056, 0.07, 0.15), m["gloss"], 0.008)

    pcie = Part("pcie_slots", (0, 0, 0.30))
    for y, length, armour in ((-0.06, 0.90, True), (-0.74, 0.90, True), (-1.16, 0.90, False)):
        pcie.box((-0.44, y, 0.055), (length, 0.075, 0.11), m["plastic"], 0.005)
        if armour:
            pcie.box((-0.44, y, 0.056), (length + 0.012, 0.092, 0.088), m["alu"], 0.006)
        pcie.box((-0.44, y, 0.1105), (length - 0.05, 0.018, 0.003), m["gold"], 0)
        pcie.box((-0.44 + length / 2 + 0.05, y, 0.05), (0.09, 0.05, 0.10), m["gloss"], 0.008)

    chipset = Part("chipset", (0, 0, 0.24))
    chipset.box((0.68, -0.72, 0.007), (0.26, 0.26, 0.014), board_material(62, size=(256, 256), base=(12, 40, 34), trace=(22, 66, 54)), 0.001)
    chipset.box((0.68, -0.72, 0.020), (0.12, 0.12, 0.014), m["gloss"], 0.001)
    chipset.box((-0.42, -0.42, 0.024), (0.80, 0.20, 0.012), board_material(63, size=(256, 256)), 0.001)
    for i in range(4):
        chipset.box((-0.70 + i * 0.19, -0.42, 0.036), (0.13, 0.15, 0.014), m["chip"], 0.002)

    armour = Part("chipset_heatsink", (0, 0, 0.86))
    armour.prism([(0.34, -1.10), (0.94, -1.10), (1.02, -1.02), (1.02, -0.42), (0.94, -0.34), (0.48, -0.34), (0.34, -0.48)], 0.040, 0.105, m["dark_alu"], bevel=0.010)
    for i in range(6):
        x = 0.42 + i * 0.07
        armour.prism([(x, -1.02), (x + 0.028, -1.02), (x + 0.188, -0.44), (x + 0.160, -0.44)], 0.100, 0.118, m["navy_alu"] if i != 2 else m["cyan_glow"], bevel=0.004)
    armour.prism([(-0.88, -0.54), (0.02, -0.54), (0.10, -0.46), (0.10, -0.30), (-0.88, -0.30)], 0.050, 0.100, m["dark_alu"], bevel=0.008)
    for i in range(14):
        armour.box((-0.80 + i * 0.055, -0.42, 0.103), (0.018, 0.17, 0.012), m["navy_alu"], 0.003)
    return [card, socket, vrm, sinks, cover, rear, slots, pcie, chipset, armour]


PRODUCTS = {"gpu": gpu, "keyboard": keyboard, "mouse": mouse, "ram": ram, "cpu": cpu, "motherboard": motherboard}
