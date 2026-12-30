"""Builds one model: python build.py <product> <folder> [--still samples width]
Needs: pip install bpy==5.3.1 pillow shapely

Writes <product>.glb, and with --still also transparent studio images: whole, apart, close, and a second light colour where there is one.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from products import PRODUCTS

# Camera direction (from the product), and turn of the product.
VIEWS = {
    "gpu": ((0.35, -1.0, 0.55), (74, 0, -44)),
    "keyboard": ((0.0, -1.0, 0.75), (14, 0, -26)),
    "mouse": ((0.3, -1.0, 0.55), (12, 0, 152)),
    "ram": ((0.2, -1.0, 0.30), (90, 0, -30)),
    "cpu": ((0.2, -1.0, 0.75), (10, 0, 38)),
    "motherboard": ((0.2, -1.0, 0.7), (48, 0, -26)),
}
CLOSE = {
    "gpu": ((-0.2, -1.0, 0.35), (80, 0, 30)),
    "keyboard": ((0.0, -1.0, 1.4), (4, 0, 18)),
    "mouse": ((0.0, -1.0, 0.35), (6, 0, 75)),
    "ram": ((0.0, -1.0, 0.15), (90, 0, 24)),
    "cpu": ((0.0, -1.0, 1.7), (0, 0, -14)),
    "motherboard": ((0.0, -1.0, 0.9), (12, 0, 28)),
}
# The photos show this product lit in two colours, so it gets a second set of pictures.
SECOND_LIGHT = {"mouse": ("light_guide", (0.0, 0.85, 0.72, 1))}


def relight(name, colour):
    shader = next(n for n in bpy.data.materials[name].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    socket = shader.inputs["Emission Color"]
    for link in list(socket.links):
        bpy.data.materials[name].node_tree.links.remove(link)
    socket.default_value = colour


def light(name, location, size, power, colour=(1, 1, 1)):
    data = bpy.data.lights.new(name, "AREA")
    data.shape, data.size, data.size_y = "RECTANGLE", *size
    data.energy, data.color = power, colour
    ob = bpy.data.objects.new(name, data)
    ob.location = location
    ob.rotation_euler = (-Vector(location)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(ob)


def still(objects, view, apart, path, samples, width):
    scene = bpy.context.scene
    direction, turn = view
    rotation = Matrix.Rotation(math.radians(turn[2]), 4, "Z") @ Matrix.Rotation(math.radians(turn[0]), 4, "X")
    if turn[0] < 30:
        rotation = Matrix.Rotation(math.radians(turn[0]), 4, "X") @ Matrix.Rotation(math.radians(turn[2]), 4, "Z")
    for ob, home in objects:
        ob.matrix_world = rotation @ Matrix.Translation(home + (Vector(ob["explode"]) if apart else Vector()))
    bpy.context.view_layer.update()
    corners = [ob.matrix_world @ Vector(c) for ob, _ in objects for c in ob.bound_box]
    centre = (Vector(map(min, zip(*corners))) + Vector(map(max, zip(*corners)))) / 2
    radius = max((c - centre).length for c in corners)
    for ob, _ in objects:
        ob.matrix_world = Matrix.Scale(1 / radius, 4) @ Matrix.Translation(-centre) @ ob.matrix_world
    camera = scene.camera
    camera.location = Vector(direction).normalized() * 5
    camera.rotation_euler = (-camera.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()
    points = [c for ob, _ in objects for c in (ob.matrix_world @ Vector(b) for b in ob.bound_box)]
    location, _ = camera.camera_fit_coords(bpy.context.evaluated_depsgraph_get(), [v for p in points for v in p])
    camera.location = location + Vector(direction).normalized() * 0.12
    scene.render.resolution_x, scene.render.resolution_y = width, width * 3 // 4
    scene.cycles.samples = samples
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    name, folder = sys.argv[1], sys.argv[2]
    kit.reset()
    parts = [part.build() for part in PRODUCTS[name]()]
    kit.shade(parts)
    triangles = sum(len(p.vertices) - 2 for ob in parts for p in ob.data.polygons)
    bpy.ops.export_scene.gltf(filepath=os.path.join(folder, f"{name}.glb"), export_format="GLB", export_apply=True,
                              export_extras=True, export_vertex_color="ACTIVE", export_yup=True, export_image_format="WEBP", export_image_quality=80)
    print(name, "parts", len(parts), "triangles", triangles)
    if "--still" not in sys.argv:
        return
    samples, width = (int(v) for v in sys.argv[sys.argv.index("--still") + 1:][:2])
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    world = bpy.data.worlds.new("Studio")
    world.use_nodes = True
    next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (0.010, 0.016, 0.032, 1)
    scene.world = world
    light("key", (-2.6, -2.8, 3.4), (2.4, 1.6), 260, (0.72, 0.86, 1))
    light("top", (0.6, 1.0, 4.2), (3.6, 0.7), 210, (0.90, 0.92, 1))
    light("blue", (-3.6, -1.2, 0.4), (0.9, 3.2), 190, (0.05, 0.42, 1))
    light("purple", (3.3, -1.5, 0.9), (0.9, 3.2), 340, (0.50, 0.16, 1))
    light("fill", (1.6, -4.4, 1.4), (4.5, 0.9), 110, (0.86, 0.84, 1))
    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    camera.data.lens = 70
    scene.collection.objects.link(camera)
    scene.camera = camera
    homes = [(ob, ob.location.copy()) for ob in parts]
    # The first product stands the way it does when the homepage opens.
    whole = ((0.0, -1.0, 0.1), (90, 0, -28)) if name == "gpu" else VIEWS[name]
    close = CLOSE[name]
    # Boards are tall, so the view from above fills the picture better.
    if name == "motherboard":
        whole, close = close, whole

    def shot(view, apart, label):
        still(homes, view, apart, os.path.join(folder, f"{name}-{label}.png"), samples, width)

    shot(whole, False, "whole")
    shot(VIEWS[name], True, "apart")
    shot(close, False, "close")
    if name in SECOND_LIGHT:
        relight(*SECOND_LIGHT[name])
        shot(whole, False, "cyan")
        shot(close, False, "cyan-close")


main()
