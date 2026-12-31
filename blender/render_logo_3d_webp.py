"""
StayFinder Minimalist Sculptural 3D Emblem — Blender 5.2 Cycles (AgX)
Replaces the cluttered house icon with a single, clean, Airbnb/Apple-style mark:
  - One continuous fluid Bézier ribbon forming an inverted pin / open arch
    (symbolizes both "location pin" and "open home doorway")
  - Cradles a single dark smoked-teal optical glass sphere inside (IOR 1.52)
  - Zero backing boxes, zero clipart windows, zero clutter
  - Soft studio cyclorama wrap lighting with AgX - Medium High Contrast
  - Silky 28-frame continuous loop (gentle 3/4 sculptural turntable + float)
Exports compact transparent RGBA WebP frames into:
  apps/mobile/assets/logo_3d_frames/frame_00.webp .. frame_27.webp
"""

import math
import os
import bmesh
import bpy


def clear_scene():
    for col in (bpy.data.objects, bpy.data.meshes, bpy.data.curves,
                bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(col):
            col.remove(item, do_unlink=True)


def set_in(node, name, val):
    if name in node.inputs:
        node.inputs[name].default_value = val


def make_champagne_gold():
    """Satin liquid champagne gold — subtle micro-roughness, zero brassy yellow."""
    mat = bpy.data.materials.new("ChampagneGold")
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    set_in(bsdf, "Base Color", (0.87, 0.67, 0.36, 1.0))
    set_in(bsdf, "Metallic", 1.0)
    set_in(bsdf, "Coat Weight", 0.25)
    set_in(bsdf, "Coat Roughness", 0.08)

    tc = nt.nodes.new("ShaderNodeTexCoord")
    ns = nt.nodes.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 32.0
    ns.inputs["Detail"].default_value = 6.0

    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.25
    cr.color_ramp.elements[0].color = (0.11, 0.11, 0.11, 1.0)
    cr.color_ramp.elements[1].position = 0.80
    cr.color_ramp.elements[1].color = (0.24, 0.24, 0.24, 1.0)

    nt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
    nt.links.new(ns.outputs["Fac"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Roughness"])
    return mat


def make_optical_glass():
    """Dark smoked obsidian-teal optical glass core with crisp studio reflections."""
    mat = bpy.data.materials.new("SmokedTealGlass")
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    set_in(bsdf, "Base Color", (0.04, 0.28, 0.26, 1.0))
    set_in(bsdf, "Metallic", 0.15)
    set_in(bsdf, "Roughness", 0.06)
    set_in(bsdf, "IOR", 1.52)
    set_in(bsdf, "Transmission Weight", 0.90)
    set_in(bsdf, "Coat Weight", 0.9)
    set_in(bsdf, "Coat Roughness", 0.04)
    set_in(bsdf, "Emission Color", (0.05, 0.48, 0.42, 1.0))
    set_in(bsdf, "Emission Strength", 0.18)
    return mat


def make_ribbon_arch(mat, parent):
    """
    Single continuous fluid Bézier loop shaped like an iconic minimal
    location-pin / doorway arch with smooth volumetric thickness.
    """
    curve = bpy.data.curves.new("StayFinderRibbon", type="CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 32
    curve.bevel_depth = 0.165
    curve.bevel_resolution = 16
    curve.use_fill_caps = True

    spline = curve.splines.new("BEZIER")
    # Smooth closed teardrop/arch curve with subtle S-depth along Y for sculptural 3D feel
    pts = [
        ((0.0, 0.00, -1.08), (-0.28, -0.06, -0.92), (0.28, 0.06, -0.92)),
        ((0.84, 0.14, -0.18), (0.86, 0.08, -0.56), (0.82, 0.18, 0.26)),
        ((0.56, 0.06, 0.66), (0.80, 0.12, 0.46), (0.30, -0.04, 0.88)),
        ((0.0, -0.10, 0.96), (0.24, -0.08, 0.96), (-0.24, -0.08, 0.96)),
        ((-0.56, 0.06, 0.66), (-0.30, -0.04, 0.88), (-0.80, 0.12, 0.46)),
        ((-0.84, 0.14, -0.18), (-0.82, 0.18, 0.26), (-0.86, 0.08, -0.56)),
    ]
    spline.bezier_points.add(len(pts) - 1)
    for i, (co, hl, hr) in enumerate(pts):
        bp = spline.bezier_points[i]
        bp.co = co
        bp.handle_left_type = "FREE"
        bp.handle_right_type = "FREE"
        bp.handle_left = hl
        bp.handle_right = hr
    spline.use_cyclic_u = True

    obj = bpy.data.objects.new("StayFinderRibbon", curve)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def make_inner_orb(mat, parent):
    """Single pristine optical glass sphere nestled inside the arch."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=0.42)
    mesh = bpy.data.meshes.new("CoreGlassOrb")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new("CoreGlassOrb", mesh)
    obj.location = (0.0, 0.02, 0.06)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def make_halo_ring(mat, parent):
    """Ultra-thin precision orbital ring hugging the emblem at a slight architectural tilt."""
    bm = bmesh.new()
    R, r, segs, rsegs = 1.24, 0.022, 96, 16
    grid = []
    for i in range(segs):
        th = 2 * math.pi * i / segs
        ct, st = math.cos(th), math.sin(th)
        ring = []
        for j in range(rsegs):
            ph = 2 * math.pi * j / rsegs
            cp, sp = math.cos(ph), math.sin(ph)
            ring.append(bm.verts.new(((R + r * cp) * ct, (R + r * cp) * st, r * sp)))
        grid.append(ring)
    for i in range(segs):
        ni = (i + 1) % segs
        for j in range(rsegs):
            nj = (j + 1) % rsegs
            bm.faces.new((grid[i][j], grid[ni][j], grid[ni][nj], grid[i][nj]))
    mesh = bpy.data.meshes.new("OrbitRing")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new("OrbitRing", mesh)
    obj.location = (0, 0, 0.02)
    obj.rotation_euler = (math.radians(74), math.radians(-16), 0)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


# ---------------------------------------------------------------------------
# Build Scene
# ---------------------------------------------------------------------------
clear_scene()
scene = bpy.context.scene

# Cinematic AgX color management
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass
scene.view_settings.exposure = 0.2

mat_gold = make_champagne_gold()
mat_glass = make_optical_glass()

root = bpy.data.objects.new("EmblemRoot", None)
scene.collection.objects.link(root)

ribbon = make_ribbon_arch(mat_gold, root)
orb = make_inner_orb(mat_glass, root)
ring = make_halo_ring(mat_gold, root)

# Clean studio wrap lighting (large softboxes for creamy liquid-metal reflections)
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

add_area("KeySoftbox", (3.6, -3.4, 3.0), (50, 0, 44), 380, 4.2, (1.0, 0.97, 0.92))
add_area("CoolFill", (-3.8, -2.6, 1.4), (72, 0, -54), 260, 4.0, (0.86, 0.96, 1.0))
add_area("TopStrip", (0.0, -1.6, 4.4), (20, 0, 0), 220, 4.8, (1.0, 0.98, 0.95))
add_area("BackRim", (0.0, 3.6, 2.2), (-56, 0, 180), 320, 4.0, (0.82, 0.98, 0.95))
add_area("UnderBounce", (0.0, -2.0, -3.2), (138, 0, 0), 120, 4.0, (0.94, 0.90, 0.85))

world = bpy.data.worlds.new("StudioWrap")
scene.world = world
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = (0.92, 0.90, 0.96, 1.0)
    bg.inputs["Strength"].default_value = 0.25

# Camera
cam_data = bpy.data.cameras.new("EmblemCam")
cam_data.lens = 65
cam_obj = bpy.data.objects.new("EmblemCam", cam_data)
cam_obj.location = (0.0, -6.2, 0.0)
cam_obj.rotation_euler = (math.radians(90), 0, 0)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

# Cycles transparent RGBA WebP export (60 frames for true 60fps playback)
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.render.resolution_x = 360
scene.render.resolution_y = 360
scene.render.film_transparent = True

img_s = scene.render.image_settings
if hasattr(img_s, "media_type"):
    img_s.media_type = "IMAGE"
img_s.file_format = "WEBP"
img_s.color_mode = "RGBA"
img_s.quality = 76

out_dir = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "apps", "mobile", "assets", "logo_3d_frames")
os.makedirs(out_dir, exist_ok=True)

total = 60
for i in range(total):
    t = i / float(total)
    ang = 2 * math.pi * t
    # Silky sculptural continuous rotation + gentle floating drift
    ribbon.rotation_euler = (math.radians(6 * math.sin(ang)), 0.0, ang)
    ring.rotation_euler = (math.radians(74 + 10 * math.cos(ang)), math.radians(-16), -ang)
    orb.location = (0.0, 0.02, 0.06 + 0.06 * math.sin(ang))
    root.location = (0.0, 0.0, 0.05 * math.sin(ang))

    scene.render.filepath = os.path.join(out_dir, f"frame_{i:02d}.webp")
    bpy.ops.render.render(write_still=True)
    print(f"Rendered minimal sculptural logo frame {i:02d}/{total - 1}")

blend_path = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "blender", "stayfinder_logo_3d.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
print("DONE rendering 60fps minimalist sculptural 3D StayFinder logo WebP frames ->", out_dir)
