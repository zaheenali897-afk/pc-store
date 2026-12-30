"""Small modelling kit for the homepage hardware models. Units are decimetres, Z is up."""
import math
import os
import tempfile

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import Point, box
from shapely.geometry.polygon import orient

TMP = tempfile.mkdtemp()
_materials = {}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _materials.clear()


# ---------- textures ----------

def _image(name, array, data=False):
    path = os.path.join(TMP, f"{name}.png")
    Image.fromarray(np.uint8(np.clip(array, 0, 1) * 255)).save(path)
    image = bpy.data.images.load(path)
    if data:
        image.colorspace_settings.name = "Non-Color"
    return image


def _normal_from_height(height, strength):
    dy, dx = np.gradient(height)
    n = np.dstack([-dx * strength, dy * strength, np.ones_like(height)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * 0.5 + 0.5


def _blur(a, times, axis):
    for _ in range(times):
        a = (np.roll(a, 1, axis) + a + np.roll(a, -1, axis)) / 3
    return a


def brushed():
    noise = np.random.default_rng(1).random((512, 512))
    streaks = _blur(noise, 260, 1)
    streaks = (streaks - streaks.min()) / np.ptp(streaks)
    return _image("brushed", _normal_from_height(streaks, 0.9), data=True)


def grain():
    noise = _blur(_blur(np.random.default_rng(2).random((256, 256)), 1, 0), 1, 1)
    return _image("grain", _normal_from_height(noise, 0.9), data=True)


def pcb(seed, size=(1024, 1024), base=(9, 14, 24), trace=(17, 29, 50)):
    """Solder mask with routed traces, vias and silkscreen, plus a matching normal map."""
    rng = np.random.default_rng(seed)
    w, h = size
    colour = Image.new("RGB", size, base)
    height = Image.new("L", size, 90)
    c, d = ImageDraw.Draw(colour), ImageDraw.Draw(height)
    step = 8
    for _ in range(150):
        x, y = rng.integers(0, w // step) * step, rng.integers(0, h // step) * step
        lanes = int(rng.integers(2, 9))
        dx, dy = [(1, 0), (0, 1), (1, 1), (1, -1), (-1, 0), (0, -1)][rng.integers(6)]
        for lane in range(lanes):
            px, py = x + lane * step * abs(dy), y + lane * step * abs(dx) * (1 if dy == 0 else 0)
            pts = [(px, py)]
            for leg in range(3):
                length = int(rng.integers(4, 26)) * step
                ddx, ddy = (dx, dy) if leg != 1 else (dx or 1, dy or 1)
                px, py = px + ddx * length, py + ddy * length
                pts.append((px, py))
            c.line(pts, fill=trace, width=3)
            d.line(pts, fill=190, width=3)
            for end in (pts[0], pts[-1]):
                box = [end[0] - 4, end[1] - 4, end[0] + 4, end[1] + 4]
                c.ellipse(box, fill=(120, 96, 52))
                d.ellipse(box, fill=230)
    for _ in range(46):
        x, y = int(rng.integers(0, w)), int(rng.integers(0, h))
        a, b = int(rng.integers(10, 44)), int(rng.integers(8, 26))
        c.rectangle([x, y, x + a, y + b], outline=(120, 132, 150), width=1)
    # The relief needs half the detail of the colour, which saves a third of the download.
    relief = np.asarray(height.resize((w // 2, h // 2), Image.LANCZOS)) / 255
    return _image(f"pcb{seed}", np.asarray(colour) / 255), _image(f"pcb{seed}_n", _normal_from_height(relief, 1.0), data=True)


FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "Archivo.ttf")


def font(px, weight=800, width=125):
    face = ImageFont.truetype(FONT, px)
    face.set_variation_by_axes([weight, width])
    return face


def print_image(name, size, draw):
    """Printed or etched markings: draw(d) paints on a clear sheet."""
    image = Image.new("RGBA", size, (0, 0, 0, 0))
    draw(ImageDraw.Draw(image))
    path = os.path.join(TMP, f"{name}.png")
    image.save(path)
    return bpy.data.images.load(path)


def colour_image(name, array):
    return _image(name, array)


def legend_atlas(keys, cells=10):
    """One cell for each key, in the colour its light has. Used as the glow map, like a shine-through legend."""
    cell = 120
    image = Image.new("RGB", (cells * cell, cells * cell))
    draw = ImageDraw.Draw(image)
    for i, (label, colour) in enumerate(keys):
        x, y = (i % cells + 0.5) * cell, (i // cells + 0.40) * cell
        tint = tuple(int(255 * (0.30 + 0.70 * c)) for c in colour)
        if label:
            size = 54 if len(label) == 1 else min(34, 34 * 88 / font(34, 800, 112).getlength(label))
            draw.text((x, y), label, fill=tint, font=font(size, 800, 112), anchor="mm")
        else:
            draw.rectangle([x - 16, y - 22, x + 16, y - 15], fill=tint)
        # The foot of each cell colours the sides of the key, where the light from below spills over them.
        for step in range(9):
            shade, foot = 0.62 * (step / 8) ** 2, (i // cells + 1) * cell - 9 + step
            draw.line([x - 58, foot, x + 58, foot], fill=tuple(int(255 * shade * c) for c in colour))
    return _image("legends", np.asarray(image) / 255)


# ---------- materials ----------

def mat(name, colour=(0.5, 0.5, 0.5), metal=0.0, rough=0.5, image=None, normal=None, bump=0.4,
        glow=None, glow_image=None, strength=1.0, coat=0.0, alpha=1.0, printed=None):
    if name in _materials:
        return _materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    p = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*colour, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.12
    p.inputs["Alpha"].default_value = alpha

    def texture(img):
        node = nodes.new("ShaderNodeTexImage")
        node.image = img
        return node

    if image:
        links.new(texture(image).outputs["Color"], p.inputs["Base Color"])
    if printed:
        sheet = texture(printed)
        links.new(sheet.outputs["Color"], p.inputs["Base Color"])
        links.new(sheet.outputs["Alpha"], p.inputs["Alpha"])
    if normal:
        nm = nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = bump
        links.new(texture(normal).outputs["Color"], nm.inputs["Color"])
        links.new(nm.outputs["Normal"], p.inputs["Normal"])
    if glow or glow_image:
        p.inputs["Emission Color"].default_value = (*(glow or (1, 1, 1)), 1)
        p.inputs["Emission Strength"].default_value = strength
        if glow_image:
            links.new(texture(glow_image).outputs["Color"], p.inputs["Emission Color"])
    _materials[name] = m
    # Fine grain has to repeat often, or it looks like leather up close.
    m["tile"] = 9.0 if normal and normal.name.startswith("grain") else 2.0
    return m


# ---------- geometry ----------

class Part:
    """One independently movable component. `explode` is its offset when the product is apart."""

    def __init__(self, name, explode=(0, 0, 0), origin=(0, 0, 0)):
        self.name, self.explode, self.origin = name, explode, Vector(origin)
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.materials = []

    def _add(self, bm, material, bevel=0.0, segments=2, tile=None, planar=None, matrix=None, uv=None):
        tile = tile or material.get("tile", 2.0)
        if bevel:
            edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.6]
            bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=segments, profile=0.5,
                            affect="EDGES", clamp_overlap=True)
        if material not in self.materials:
            self.materials.append(material)
        index = self.materials.index(material)
        layer = bm.loops.layers.uv.get("UVMap") or bm.loops.layers.uv.new("UVMap")
        bm.normal_update()
        for f in bm.faces:
            f.material_index = index
            f.smooth = True
            n = f.normal
            axis = max(range(3), key=lambda i: abs(n[i]))
            for loop in f.loops:
                co = loop.vert.co
                if uv:
                    loop[layer].uv = uv(co, n)
                elif planar and axis == 2:
                    x0, y0, x1, y1 = planar
                    loop[layer].uv = ((co.x - x0) / (x1 - x0), (co.y - y0) / (y1 - y0))
                else:
                    a, b = [(co.y, co.z), (co.x, co.z), (co.x, co.y)][axis]
                    loop[layer].uv = (a * tile, b * tile)
        if matrix:
            bm.transform(matrix)
        mesh = bpy.data.meshes.new("tmp")
        bm.to_mesh(mesh)
        bm.free()
        self.bm.from_mesh(mesh)
        bpy.data.meshes.remove(mesh)
        return self

    def box(self, centre, size, material, bevel=0.006, rot=None, taper=None, **kw):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            if taper and v.co.z > 0:
                v.co.x *= taper[0]
                v.co.y *= taper[1]
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        matrix = Matrix.Translation(centre)
        if rot:
            matrix = matrix @ Matrix.Rotation(rot[1], 4, rot[0])
        return self._add(bm, material, min(bevel, min(size) * 0.45), matrix=matrix, **kw)

    def cyl(self, centre, r, h, material, seg=40, axis="Z", r2=None, bevel=0.004, **kw):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
        turn = {"Z": Matrix(), "X": Matrix.Rotation(math.pi / 2, 4, "Y"), "Y": Matrix.Rotation(math.pi / 2, 4, "X")}[axis]
        return self._add(bm, material, bevel, matrix=Matrix.Translation(centre) @ turn, **kw)

    def prism(self, outline, z0, z1, material, holes=(), bevel=0.006, matrix=None, lift=None, **kw):
        """Extrudes a 2D outline, with optional holes. lift(x, y) raises the top, for slanted faces."""
        bm = bmesh.new()
        for loop in (outline, *holes):
            verts = [bm.verts.new((x, y, z0)) for x, y in loop]
            for a, b in zip(verts, verts[1:] + verts[:1]):
                bm.edges.new((a, b))
        filled = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=bm.edges[:])
        faces = [g for g in filled["geom"] if isinstance(g, bmesh.types.BMFace)]
        top = bmesh.ops.extrude_face_region(bm, geom=faces, use_keep_orig=True)
        for v in (g for g in top["geom"] if isinstance(g, bmesh.types.BMVert)):
            v.co.z += z1 - z0 + (lift(v.co.x, v.co.y) if lift else 0)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self._add(bm, material, bevel, matrix=matrix, **kw)

    def shape(self, area, z0, z1, material, **kw):
        """Extrudes a Shapely area."""
        for piece in getattr(area, "geoms", [area]):
            piece = orient(piece.simplify(0.0002))
            self.prism(piece.exterior.coords[:-1], z0, z1, material, [hole.coords[:-1] for hole in piece.interiors], **kw)
        return self

    def drape(self, area, surface, thickness, material, cell=0.035, edge=0.010, **kw):
        """Lays a 2D area over surface(x, y) as a panel with rounded edges."""
        bm = bmesh.new()
        rim = area.buffer(-edge)
        x0, y0, x1, y1 = area.bounds
        for region in (rim, area.difference(rim)):
            for i in range(math.floor(x0 / cell), math.ceil(x1 / cell)):
                for j in range(math.floor(y0 / cell), math.ceil(y1 / cell)):
                    found = region.intersection(box(i * cell, j * cell, (i + 1) * cell, (j + 1) * cell))
                    for piece in getattr(found, "geoms", [found]):
                        if piece.geom_type != "Polygon" or piece.area < 1e-7:
                            continue
                        verts = []
                        for x, y in orient(piece).exterior.coords[:-1]:
                            near = min(edge, area.exterior.distance(Point(x, y))) / edge
                            verts.append(bm.verts.new((x, y, surface(x, y) - edge * 0.8 * (1 - near) ** 2)))
                        bm.faces.new(verts)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0004)
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thickness)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self._add(bm, material, **kw)

    def label(self, centre, size, material, turn=0.0, tilt=None):
        """A flat sheet for printed markings, facing up unless tilted."""
        bm = bmesh.new()
        w, h = size[0] / 2, size[1] / 2
        bm.faces.new([bm.verts.new(c) for c in ((-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0))])
        matrix = Matrix.Translation(centre) @ (tilt or Matrix()) @ Matrix.Rotation(turn, 4, "Z")
        return self._add(bm, material, matrix=matrix, uv=lambda co, n: (co.x / (2 * w) + 0.5, co.y / (2 * h) + 0.5))

    def tube(self, path, r, material, seg=10, closed=False, **kw):
        bm = bmesh.new()
        pts = [Vector(p) for p in path]
        rings, count = [], len(pts)
        side = None
        for i, p in enumerate(pts):
            before = pts[(i - 1) % count] if closed or i else p
            after = pts[(i + 1) % count] if closed or i < count - 1 else p
            t = (after - before).normalized()
            if side is None:
                side = t.orthogonal().normalized()
            side = (side - t * side.dot(t)).normalized()
            other = t.cross(side)
            rings.append([bm.verts.new(p + (side * math.cos(a) + other * math.sin(a)) * r)
                          for a in (2 * math.pi * k / seg for k in range(seg))])
        pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
        for a, b in pairs:
            for k in range(seg):
                bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
        if not closed:
            bm.faces.new(rings[0][::-1])
            bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self._add(bm, material, **kw)

    def sheet(self, fn, nu, nv, thickness, material, bevel=0.0, matrix=None, weld=False, **kw):
        """A curved panel from fn(u, v), given a real thickness. `weld` joins the ends of a panel that goes all the way round."""
        bm = bmesh.new()
        grid = [[bm.verts.new(fn(u / nu, v / nv)) for v in range(nv + 1)] for u in range(nu + 1)]
        for u in range(nu):
            for v in range(nv):
                bm.faces.new((grid[u][v], grid[u + 1][v], grid[u + 1][v + 1], grid[u][v + 1]))
        if weld:
            bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thickness)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self._add(bm, material, bevel, matrix=matrix, **kw)

    def build(self):
        mesh = bpy.data.meshes.new(self.name)
        self.bm.transform(Matrix.Translation(-self.origin))
        self.bm.to_mesh(mesh)
        self.bm.free()
        for m in self.materials:
            mesh.materials.append(m)
        mesh.set_sharp_from_angle(angle=math.radians(38))
        ob = bpy.data.objects.new(self.name, mesh)
        ob.location = self.origin
        ob["explode"] = [float(v) for v in self.explode]
        bpy.context.scene.collection.objects.link(ob)
        weighted = ob.modifiers.new("Weighted", "WEIGHTED_NORMAL")
        weighted.keep_sharp = True
        return ob


def shade(parts):
    """Bakes how much light reaches each corner of a part into its vertex colours."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    if scene.world is None:
        scene.world = bpy.data.worlds.new("Shade")
    corners = [ob.matrix_world @ Vector(c) for ob in parts for c in ob.bound_box]
    scene.world.light_settings.distance = 0.06 * max(max(c[i] for c in corners) - min(c[i] for c in corners) for i in range(3))
    for ob in parts:
        ob.data.color_attributes.new("Shade", "BYTE_COLOR", "POINT")
        ob.hide_render = True
    for ob in parts:
        ob.hide_render = False
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        ob.select_set(False)
        ob.hide_render = True
        # Corners that touch another surface get no light at all, so the shade is kept partial.
        shades = ob.data.color_attributes["Shade"].data
        for corner in shades:
            corner.color = (*(0.35 + 0.65 * c for c in corner.color[:3]), 1)
    for ob in parts:
        ob.hide_render = False


def circle(cx, cy, r, seg=48):
    return [(cx + r * math.cos(2 * math.pi * i / seg), cy + r * math.sin(2 * math.pi * i / seg)) for i in range(seg)]


def rounded(x0, y0, x1, y1, r, seg=5):
    pts = []
    for cx, cy, start in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270)):
        for i in range(seg + 1):
            a = math.radians(start + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts
