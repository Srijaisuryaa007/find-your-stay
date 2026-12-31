"""
StayFinder 3D Booking Success Key & Emerald Ring — 24-frame Transparent WebP Loop
Builds a sleek burnished-brass 3D key floating inside a verified emerald ring
matching StayFinder's brand palette (#241B2F, #C8921F, #0F766E) and exports
24 compact RGBA WebP frames into apps/mobile/assets/key_frames/frame_00.webp .. frame_23.webp
"""

import math
import os
import bmesh
import bpy


def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh, do_unlink=True)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat, do_unlink=True)
    for light in list(bpy.data.lights):
        bpy.data.lights.remove(light, do_unlink=True)
    for cam in list(bpy.data.cameras):
        bpy.data.cameras.remove(cam, do_unlink=True)


def make_mat(name, color, metallic=0.0, roughness=0.3, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def link_bm(name, bm, location, mat, rotation=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def add_torus(name, major_r, minor_r, location, mat, rotation=(0, 0, 0), segs=48, rsegs=20):
    bm = bmesh.new()
    verts_grid = []
    for i in range(segs):
        theta = 2 * math.pi * i / segs
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(rsegs):
            phi = 2 * math.pi * j / rsegs
            cp, sp = math.cos(phi), math.sin(phi)
            x = (major_r + minor_r * cp) * ct
            y = (major_r + minor_r * cp) * st
            z = minor_r * sp
            ring.append(bm.verts.new((x, y, z)))
        verts_grid.append(ring)
    for i in range(segs):
        ni = (i + 1) % segs
        for j in range(rsegs):
            nj = (j + 1) % rsegs
            bm.faces.new((verts_grid[i][j], verts_grid[ni][j], verts_grid[ni][nj], verts_grid[i][nj]))
    return link_bm(name, bm, location, mat, rotation=rotation)


def add_box(name, size, location, mat, bevel=0.025, rotation=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    obj = link_bm(name, bm, location, mat, rotation=rotation)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = bevel
    mod.segments = 3
    return obj


def add_cyl(name, radius, depth, location, mat, rotation=(0, 0, 0), segs=32):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=radius, radius2=radius, depth=depth)
    return link_bm(name, bm, location, mat, rotation=rotation)


clear_scene()
scene = bpy.context.scene

# Brand Palette
mat_brass = make_mat("BurnishedBrass", (0.86, 0.56, 0.12), metallic=0.95, roughness=0.20)
mat_brass_dark = make_mat("BrassDark", (0.55, 0.34, 0.06), metallic=0.92, roughness=0.28)
mat_emerald = make_mat("DeepTeal", (0.04, 0.38, 0.32), metallic=0.35, roughness=0.26, emission=(0.06, 0.55, 0.45), emission_strength=0.45)
mat_aubergine = make_mat("Aubergine", (0.06, 0.03, 0.09), metallic=0.4, roughness=0.35)

# Root empties for independent smooth motion
root = bpy.data.objects.new("KeyRoot", None)
scene.collection.objects.link(root)

ring_root = bpy.data.objects.new("RingRoot", None)
scene.collection.objects.link(ring_root)

# 1. Outer verified emerald halo ring + thin brass accent ring
halo = add_torus("EmeraldHalo", 1.28, 0.065, (0, 0, 0), mat_emerald, rotation=(math.radians(90), 0, 0))
halo.parent = ring_root

inner_ring = add_torus("BrassRing", 1.12, 0.025, (0, 0, 0), mat_aubergine, rotation=(math.radians(90), 0, 0))
inner_ring.parent = ring_root

# 2. Burnished Brass Key (centered vertically, angled slightly for 3D depth)
key_bow = add_torus("KeyBow", 0.34, 0.085, (0, 0, 0.52), mat_brass, rotation=(math.radians(90), 0, 0))
key_bow.parent = root

key_collar = add_cyl("KeyCollar", 0.13, 0.10, (0, 0, 0.16), mat_brass_dark)
key_collar.parent = root

key_shaft = add_cyl("KeyShaft", 0.075, 1.08, (0, 0, -0.34), mat_brass)
key_shaft.parent = root

# Key teeth
tooth_1 = add_box("KeyTooth1", (0.28, 0.09, 0.12), (0.16, 0, -0.58), mat_brass, bevel=0.02)
tooth_1.parent = root
tooth_2 = add_box("KeyTooth2", (0.20, 0.09, 0.11), (0.12, 0, -0.76), mat_brass, bevel=0.02)
tooth_2.parent = root

# Subtle floating gold sparkles (small faceted octagons)
for idx, pos in enumerate([(-0.82, 0.15, 0.55), (0.86, -0.1, 0.42), (0.72, 0.1, -0.62), (-0.75, -0.1, -0.45)]):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.065)
    spark = link_bm(f"GoldNode_{idx}", bm, pos, mat_brass)
    spark.parent = ring_root

# 3. Studio Three-Point Lighting
def add_area_light(name, loc, target_rot, energy, size, color):
    ldata = bpy.data.lights.new(name=name, type="AREA")
    ldata.energy = energy
    ldata.size = size
    ldata.color = color
    lobj = bpy.data.objects.new(name, ldata)
    lobj.location = loc
    lobj.rotation_euler = target_rot
    scene.collection.objects.link(lobj)

add_area_light("KeyLight", (3.2, -3.5, 3.0), (math.radians(52), 0, math.radians(40)), 220, 2.5, (1.0, 0.96, 0.88))
add_area_light("RimLight", (-3.0, 2.8, 2.0), (math.radians(65), 0, math.radians(-135)), 160, 2.0, (0.78, 0.98, 0.94))
add_area_light("FillLight", (-2.8, -2.6, 0.5), (math.radians(82), 0, math.radians(-45)), 80, 3.0, (0.95, 0.92, 1.0))

# World soft ambient (transparent film)
world = bpy.data.worlds.new("KeyWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = (1, 1, 1, 1)
    bg.inputs["Strength"].default_value = 0.25

# Camera
cam_data = bpy.data.cameras.new("KeyCam")
cam_data.lens = 50
cam_obj = bpy.data.objects.new("KeyCam", cam_data)
cam_obj.location = (0.0, -4.7, 0.35)
cam_obj.rotation_euler = (math.radians(86), 0, 0)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

# Cycles transparent RGBA WebP export
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.render.resolution_x = 320
scene.render.resolution_y = 320
scene.render.film_transparent = True

img_settings = scene.render.image_settings
if hasattr(img_settings, "media_type"):
    img_settings.media_type = "IMAGE"
img_settings.file_format = "WEBP"
img_settings.color_mode = "RGBA"
img_settings.quality = 80

out_dir = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "apps", "mobile", "assets", "key_frames")
os.makedirs(out_dir, exist_ok=True)

total_out = 24
for i in range(total_out):
    t = i / float(total_out)
    # Full smooth turntable spin on the brass key + gentle bob
    root.rotation_euler = (math.radians(8) * math.sin(2 * math.pi * t), math.radians(-12), 2 * math.pi * t)
    root.location = (0, 0, 0.08 * math.sin(2 * math.pi * t))
    # Subtle counter-tilt on outer emerald halo
    ring_root.rotation_euler = (math.radians(6) * math.cos(2 * math.pi * t), math.radians(8) * math.sin(2 * math.pi * t), 0)

    scene.render.filepath = os.path.join(out_dir, f"frame_{i:02d}.webp")
    bpy.ops.render.render(write_still=True)
    print(f"Rendered key frame {i:02d}/{total_out - 1}")

blend_path = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "blender", "stayfinder_booking_key.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
print("DONE rendering 24 booking key WebP frames ->", out_dir)
