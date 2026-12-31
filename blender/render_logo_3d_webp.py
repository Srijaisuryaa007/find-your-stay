"""
StayFinder Modern 3D Emblem — Studio-Lit Cycles WebP Animation (Blender 5.2)
Creates a sleek, Apple/Linear-grade 3D emblem:
  - Beveled satin-obsidian squircle medallion with brushed-brass outer bezel
  - Sculpted ivory-ceramic modern house/arch silhouette (clean bezier bevels)
  - Glowing deep-teal arched doorway cavity + floating brushed-brass key/pin orb
  - Studio 3-point softbox lighting with animated specular rim-light sweep
  - Smooth 3D assembly + gentle heroic settle across 28 frames
Exports compact transparent RGBA WebP frames into:
  apps/mobile/assets/logo_3d_frames/frame_00.webp .. frame_27.webp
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
    for curve in list(bpy.data.curves):
        bpy.data.curves.remove(curve, do_unlink=True)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat, do_unlink=True)
    for light in list(bpy.data.lights):
        bpy.data.lights.remove(light, do_unlink=True)
    for cam in list(bpy.data.cameras):
        bpy.data.cameras.remove(cam, do_unlink=True)


def make_mat(name, color, metallic=0.0, roughness=0.3, coat=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def link_mesh(name, bm, location, mat, rotation=(0, 0, 0), smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def make_squircle_curve(name, half, radius, extrude, bevel_depth, mat, location=(0, 0, 0)):
    """Clean rounded-square (squircle) extruded along Y facing the camera."""
    curve = bpy.data.curves.new(name, type="CURVE")
    curve.dimensions = "2D"
    curve.fill_mode = "BOTH"
    curve.extrude = extrude
    curve.bevel_depth = bevel_depth
    curve.bevel_resolution = 8

    spline = curve.splines.new("BEZIER")
    # 8 control points forming a crisp rounded square
    r = radius
    h = half
    k = 0.55228475 * r
    pts = [
        ((-h + r, h), (-h + r - k, h), (-h + r + k, h)),
        ((h - r, h), (h - r - k, h), (h - r + k, h)),
        ((h, h - r), (h, h - r + k), (h, h - r - k)),
        ((h, -h + r), (h, -h + r + k), (h, -h + r - k)),
        ((h - r, -h), (h - r + k, -h), (h - r - k, -h)),
        ((-h + r, -h), (-h + r + k, -h), (-h + r - k, -h)),
        ((-h, -h + r), (-h, -h + r - k), (-h, -h + r + k)),
        ((-h, h - r), (-h, h - r - k), (-h, h - r + k)),
    ]
    spline.bezier_points.add(len(pts) - 1)
    for i, (co, hl, hr) in enumerate(pts):
        bp = spline.bezier_points[i]
        bp.co = (co[0], co[1], 0.0)
        bp.handle_left_type = "FREE"
        bp.handle_right_type = "FREE"
        bp.handle_left = (hl[0], hl[1], 0.0)
        bp.handle_right = (hr[0], hr[1], 0.0)
    spline.use_cyclic_u = True

    obj = bpy.data.objects.new(name, curve)
    obj.location = location
    obj.rotation_euler = (math.radians(90), 0, 0)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def make_house_body(name, mat, location=(0, 0, 0)):
    """Extruded modern rounded house silhouette with beveled edges."""
    curve = bpy.data.curves.new(name, type="CURVE")
    curve.dimensions = "2D"
    curve.fill_mode = "BOTH"
    curve.extrude = 0.14
    curve.bevel_depth = 0.045
    curve.bevel_resolution = 6

    spline = curve.splines.new("POLY")
    coords = [
        (-0.56, -0.52),
        (0.56, -0.52),
        (0.56, 0.06),
        (0.0, 0.56),
        (-0.56, 0.06),
    ]
    spline.points.add(len(coords) - 1)
    for i, (x, y) in enumerate(coords):
        spline.points[i].co = (x, y, 0.0, 1.0)
    spline.use_cyclic_u = True

    obj = bpy.data.objects.new(name, curve)
    obj.location = location
    obj.rotation_euler = (math.radians(90), 0, 0)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def make_roof_chevron(name, mat, location=(0, 0, 0)):
    """Bold floating architectural chevron roof with rounded bevel."""
    curve = bpy.data.curves.new(name, type="CURVE")
    curve.dimensions = "2D"
    curve.extrude = 0.15
    curve.bevel_depth = 0.055
    curve.bevel_resolution = 8

    spline = curve.splines.new("POLY")
    coords = [
        (-0.74, 0.08),
        (0.0, 0.72),
        (0.74, 0.08),
    ]
    spline.points.add(len(coords) - 1)
    for i, (x, y) in enumerate(coords):
        spline.points[i].co = (x, y, 0.0, 1.0)

    obj = bpy.data.objects.new(name, curve)
    obj.location = location
    obj.rotation_euler = (math.radians(90), 0, 0)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def make_arch_door(name, mat, location=(0, 0, 0)):
    """Sleek arched doorway with semi-circular top."""
    curve = bpy.data.curves.new(name, type="CURVE")
    curve.dimensions = "2D"
    curve.fill_mode = "BOTH"
    curve.extrude = 0.15
    curve.bevel_depth = 0.025
    curve.bevel_resolution = 6

    spline = curve.splines.new("POLY")
    coords = [(-0.20, -0.52), (0.20, -0.52)]
    # Semi-circle arch top
    steps = 16
    for i in range(steps + 1):
        ang = math.pi * (i / steps)
        coords.append((0.20 * math.cos(ang), -0.10 + 0.20 * math.sin(ang)))
    spline.points.add(len(coords) - 1)
    for i, (x, y) in enumerate(coords):
        spline.points[i].co = (x, y, 0.0, 1.0)
    spline.use_cyclic_u = True

    obj = bpy.data.objects.new(name, curve)
    obj.location = location
    obj.rotation_euler = (math.radians(90), 0, 0)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def ease_out_back(t):
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * pow(t - 1.0, 3) + c1 * pow(t - 1.0, 2)


def ease_out_cubic(t):
    return 1.0 - pow(1.0 - t, 3)


def clamp01(v):
    return max(0.0, min(1.0, v))


clear_scene()
scene = bpy.context.scene

# Luxury Editorial Materials (StayFinder Brand Palette)
mat_obsidian = make_mat("ObsidianAubergine", (0.042, 0.025, 0.070), metallic=0.55, roughness=0.22, coat=0.7)
mat_brass = make_mat("BrushedBrass", (0.88, 0.57, 0.12), metallic=0.96, roughness=0.18, coat=0.4)
mat_ivory = make_mat("IvoryCeramic", (0.94, 0.92, 0.89), metallic=0.05, roughness=0.22, coat=0.8)
mat_teal = make_mat("GlowingTeal", (0.03, 0.42, 0.36), metallic=0.25, roughness=0.20, coat=0.6,
                    emission=(0.06, 0.65, 0.54), emission_strength=0.65)

# Hierarchy
logo_root = bpy.data.objects.new("LogoRoot", None)
scene.collection.objects.link(logo_root)

# 1. Squircle Medallion Base + Brass Bezel
bezel = make_squircle_curve("BrassBezel", half=1.18, radius=0.38, extrude=0.12, bevel_depth=0.06, mat=mat_brass, location=(0, 0.18, 0))
bezel.parent = logo_root

medallion = make_squircle_curve("MedallionBase", half=1.08, radius=0.34, extrude=0.14, bevel_depth=0.05, mat=mat_obsidian, location=(0, 0.14, 0))
medallion.parent = logo_root

# 2. Modern Sculpted Ivory House Body
house = make_house_body("HouseBody", mat_ivory, location=(0, -0.06, -0.05))
house.parent = logo_root

# 3. Bold Floating Brushed-Brass Roof Chevron
roof = make_roof_chevron("RoofChevron", mat_brass, location=(0, -0.10, 0.02))
roof.parent = logo_root

# 4. Glowing Deep-Teal Arch Doorway
door = make_arch_door("ArchDoor", mat_teal, location=(0, -0.18, -0.05))
door.parent = logo_root

# 5. Floating Brass Key/Pin Orb tucked inside the arch top
bm_orb = bmesh.new()
bmesh.ops.create_uvsphere(bm_orb, u_segments=32, v_segments=20, radius=0.085)
orb = link_mesh("BrassPinOrb", bm_orb, (0, -0.34, -0.10), mat_brass)
orb.parent = logo_root

# Studio 3-Point Softbox Lighting
def add_area(name, loc, rot_deg, energy, size, color):
    ld = bpy.data.lights.new(name=name, type="AREA")
    ld.energy = energy
    ld.size = size
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    scene.collection.objects.link(lo)
    return lo

key_light = add_area("KeyLight", (2.8, -3.6, 2.8), (52, 0, 38), 260, 2.8, (1.0, 0.96, 0.90))
rim_light = add_area("RimLight", (-3.2, -2.5, 2.2), (60, 0, -48), 210, 2.2, (0.82, 0.98, 0.94))
sweep_light = add_area("SweepLight", (-2.6, -2.8, 0.6), (82, 0, -35), 140, 1.4, (1.0, 0.90, 0.65))
add_area("BackRim", (0.0, 3.0, 2.4), (-52, 0, 180), 190, 3.0, (0.94, 0.88, 1.0))

# World soft ambient
world = bpy.data.worlds.new("LogoWorld")
scene.world = world
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = (1, 1, 1, 1)
    bg.inputs["Strength"].default_value = 0.22

# Camera
cam_data = bpy.data.cameras.new("LogoCam")
cam_data.lens = 58
cam_obj = bpy.data.objects.new("LogoCam", cam_data)
cam_obj.location = (0.0, -5.2, 0.0)
cam_obj.rotation_euler = (math.radians(90), 0, 0)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

# Cycles transparent RGBA WebP export
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 18
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.render.resolution_x = 384
scene.render.resolution_y = 384
scene.render.film_transparent = True

img_settings = scene.render.image_settings
if hasattr(img_settings, "media_type"):
    img_settings.media_type = "IMAGE"
img_settings.file_format = "WEBP"
img_settings.color_mode = "RGBA"
img_settings.quality = 84

out_dir = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "apps", "mobile", "assets", "logo_3d_frames")
os.makedirs(out_dir, exist_ok=True)

total = 28
for i in range(total):
    p = i / float(total - 1)

    # Smooth hero medallion glide from 3/4 angle to front-facing lock
    t_base = ease_out_cubic(clamp01(p / 0.52))
    logo_root.rotation_euler = (
        math.radians(10 * (1 - t_base) + 2.5 * math.sin(2 * math.pi * p)),
        0.0,
        math.radians(-26 * (1 - t_base) + 4.0 * math.sin(2 * math.pi * p)),
    )
    logo_root.location = (0.0, 0.0, 0.05 * math.sin(2 * math.pi * p))

    # Depth assembly: components glide cleanly in from Y/Z offsets into tight lock
    t_house = ease_out_back(clamp01((p - 0.06) / 0.42))
    t_roof = ease_out_back(clamp01((p - 0.14) / 0.44))
    t_door = ease_out_back(clamp01((p - 0.22) / 0.40))
    t_orb = ease_out_back(clamp01((p - 0.30) / 0.36))

    house.location = (0.0, -0.06 - 0.95 * (1 - t_house), -0.05 - 0.35 * (1 - t_house))
    roof.location = (0.0, -0.10 - 1.25 * (1 - t_roof), 0.02 + 0.58 * (1 - t_roof))
    door.location = (0.0, -0.18 - 1.15 * (1 - t_door), -0.05 - 0.30 * (1 - t_door))
    orb.location = (0.0, -0.34 - 1.40 * (1 - t_orb), -0.10 + 0.22 * (1 - t_orb))

    # Warm specular sweep light glides across the brushed brass & ivory bevels
    sweep_x = -3.0 + 6.0 * clamp01((p - 0.42) / 0.50)
    sweep_light.location = (sweep_x, -2.7, 0.9)

    scene.render.filepath = os.path.join(out_dir, f"frame_{i:02d}.webp")
    bpy.ops.render.render(write_still=True)
    print(f"Rendered 3D logo frame {i:02d}/{total - 1}")

blend_path = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "blender", "stayfinder_logo_3d.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
print("DONE rendering 28 modern 3D StayFinder logo WebP frames ->", out_dir)
