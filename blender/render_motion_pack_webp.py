"""
StayFinder 3D Motion Graphics Pack — Blender 5.2 Cycles PBR + AgX
Renders 3 compact, studio-lit transparent RGBA WebP loops in one run:
  1. saved_bookmark_3d (20 frames, 300x300) -> assets/empty_saved_frames/
  2. leads_envelope_3d (20 frames, 300x300) -> assets/empty_leads_frames/
  3. location_pin_3d   (20 frames, 220x220) -> assets/pin_3d_frames/
"""

import math
import os
import bmesh
import bpy


ASSETS_ROOT = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "apps", "mobile", "assets")


def clear_scene():
    for col in (bpy.data.objects, bpy.data.meshes, bpy.data.curves,
                bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(col):
            col.remove(item, do_unlink=True)


def set_in(node, name, val):
    if name in node.inputs:
        node.inputs[name].default_value = val


def make_brass(name="Brass", base=(0.89, 0.59, 0.14)):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    set_in(bsdf, "Base Color", (*base, 1.0))
    set_in(bsdf, "Metallic", 1.0)
    set_in(bsdf, "Roughness", 0.20)
    set_in(bsdf, "Coat Weight", 0.35)
    return m


def make_obsidian(name="Obsidian", base=(0.04, 0.024, 0.072)):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    set_in(bsdf, "Base Color", (*base, 1.0))
    set_in(bsdf, "Metallic", 0.45)
    set_in(bsdf, "Roughness", 0.28)
    set_in(bsdf, "Coat Weight", 0.48)
    return m


def make_glass(name="TealGlass", tint=(0.14, 0.72, 0.62), emit=0.35):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    set_in(bsdf, "Base Color", (*tint, 1.0))
    set_in(bsdf, "Roughness", 0.20)
    set_in(bsdf, "IOR", 1.46)
    set_in(bsdf, "Transmission Weight", 0.88)
    set_in(bsdf, "Coat Weight", 0.55)
    set_in(bsdf, "Emission Color", (*tint, 1.0))
    set_in(bsdf, "Emission Strength", emit)
    return m


def make_ivory(name="Ivory"):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    set_in(bsdf, "Base Color", (0.94, 0.91, 0.87, 1.0))
    set_in(bsdf, "Roughness", 0.26)
    set_in(bsdf, "Coat Weight", 0.60)
    return m


def link_bm(name, bm, loc, mat, parent=None, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def add_box(name, size, loc, mat, parent=None, bevel=0.03, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    obj = link_bm(name, bm, loc, mat, parent=parent, rot=rot)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = bevel
    mod.segments = 3
    mod.limit_method = "ANGLE"
    return obj


def add_poly(name, coords, extrude, bevel_depth, mat, loc=(0, 0, 0), parent=None, rot=(math.radians(90), 0, 0)):
    c = bpy.data.curves.new(name, type="CURVE")
    c.dimensions = "2D"
    c.fill_mode = "BOTH"
    c.extrude = extrude
    c.bevel_depth = bevel_depth
    c.bevel_resolution = 6
    sp = c.splines.new("POLY")
    sp.points.add(len(coords) - 1)
    for i, (x, y) in enumerate(coords):
        sp.points[i].co = (x, y, 0.0, 1.0)
    sp.use_cyclic_u = True
    obj = bpy.data.objects.new(name, c)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def setup_studio(res=300, samples=16, cam_dist=4.8):
    scene = bpy.context.scene
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = 0.25

    def add_area(name, loc, rot_deg, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        scene.collection.objects.link(lo)

    add_area("Key", (2.8, -3.4, 2.8), (52, 0, 38), 280, 2.8, (1.0, 0.96, 0.90))
    add_area("Rim", (-3.0, -2.2, 2.0), (62, 0, -50), 220, 2.2, (0.78, 0.98, 0.94))
    add_area("Back", (0.0, 3.0, 2.0), (-58, 0, 180), 200, 3.0, (0.90, 0.84, 1.0))

    w = bpy.data.worlds.new("StudioW")
    scene.world = w
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (1, 1, 1, 1)
        bg.inputs["Strength"].default_value = 0.20

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 54
    cam = bpy.data.objects.new("Cam", cam_d)
    cam.location = (0.0, -cam_dist, 0.05)
    cam.rotation_euler = (math.radians(90), 0, 0)
    scene.collection.objects.link(cam)
    scene.camera = cam

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.film_transparent = True
    img_s = scene.render.image_settings
    if hasattr(img_s, "media_type"):
        img_s.media_type = "IMAGE"
    img_s.file_format = "WEBP"
    img_s.color_mode = "RGBA"
    img_s.quality = 80
    return scene


# ---------------------------------------------------------------------------
# Asset 1: Saved Rooms 3D Bookmark Ribbon + Frosted Glass Card
# ---------------------------------------------------------------------------
def render_saved_bookmark():
    clear_scene()
    scene = setup_studio(res=300, samples=16, cam_dist=4.8)
    out = os.path.join(ASSETS_ROOT, "empty_saved_frames")
    os.makedirs(out, exist_ok=True)

    root = bpy.data.objects.new("Root", None)
    scene.collection.objects.link(root)

    mat_b = make_brass()
    mat_o = make_obsidian()
    mat_g = make_glass(emit=0.30)

    # Frosted teal glass card behind
    add_box("GlassCard", (1.45, 0.14, 1.80), (0, 0.22, -0.04), mat_g, root, bevel=0.09)
    add_box("CardRim", (1.50, 0.08, 1.85), (0, 0.28, -0.04), mat_o, root, bevel=0.09)

    # Brushed-brass notched bookmark ribbon floating in front
    ribbon = add_poly(
        "Ribbon",
        [(-0.42, 0.92), (0.42, 0.92), (0.42, -0.68), (0.0, -0.28), (-0.42, -0.68)],
        extrude=0.10, bevel_depth=0.045, mat=mat_b, loc=(0, -0.14, 0.06), parent=root,
    )

    total = 20
    for i in range(total):
        t = i / float(total)
        ang = 2 * math.pi * t
        root.rotation_euler = (math.radians(5 * math.sin(ang)), math.radians(3 * math.cos(ang)), math.radians(14 * math.sin(ang)))
        root.location = (0, 0, 0.07 * math.sin(ang))
        ribbon.location = (0, -0.14 - 0.08 * math.cos(ang), 0.06 + 0.05 * math.sin(ang))
        scene.render.filepath = os.path.join(out, f"frame_{i:02d}.webp")
        bpy.ops.render.render(write_still=True)
    print("DONE saved_bookmark_3d ->", out)


# ---------------------------------------------------------------------------
# Asset 2: Owner Leads 3D Envelope + Glowing Teal Orb
# ---------------------------------------------------------------------------
def render_leads_envelope():
    clear_scene()
    scene = setup_studio(res=300, samples=16, cam_dist=5.0)
    out = os.path.join(ASSETS_ROOT, "empty_leads_frames")
    os.makedirs(out, exist_ok=True)

    root = bpy.data.objects.new("Root", None)
    scene.collection.objects.link(root)

    mat_b = make_brass()
    mat_o = make_obsidian()
    mat_g = make_glass(emit=0.55)
    mat_i = make_ivory()

    # Envelope body
    add_box("EnvBack", (1.92, 0.14, 1.24), (0, 0.10, -0.12), mat_o, root, bevel=0.06)
    add_box("EnvRim", (1.98, 0.08, 1.30), (0, 0.16, -0.12), mat_b, root, bevel=0.06)

    # Ivory card peeking slightly out
    card = add_box("MsgCard", (1.56, 0.05, 0.96), (0, 0.02, 0.12), mat_i, root, bevel=0.03)

    # Front lower chevron pocket
    add_poly(
        "EnvFront",
        [(-0.96, -0.74), (0.96, -0.74), (0.96, 0.42), (0.0, -0.14), (-0.96, 0.42)],
        extrude=0.06, bevel_depth=0.025, mat=mat_o, loc=(0, -0.06, 0.0), parent=root,
    )

    # Floating glowing teal notification orb
    bm_orb = bmesh.new()
    bmesh.ops.create_uvsphere(bm_orb, u_segments=28, v_segments=18, radius=0.22)
    orb = link_bm("NotifyOrb", bm_orb, (0.68, -0.24, 0.48), mat_g, parent=root)

    # Top brass flap gently breathing open/closed
    flap = add_poly(
        "EnvFlap",
        [(-0.94, 0.0), (0.94, 0.0), (0.0, -0.58)],
        extrude=0.04, bevel_depth=0.022, mat=mat_b, loc=(0, -0.04, 0.46), parent=root,
    )

    total = 20
    for i in range(total):
        t = i / float(total)
        ang = 2 * math.pi * t
        root.rotation_euler = (math.radians(8 + 4 * math.sin(ang)), 0, math.radians(-12 + 12 * math.sin(ang)))
        root.location = (0, 0, 0.06 * math.sin(ang))
        card.location = (0, 0.02, 0.14 + 0.18 * (0.5 + 0.5 * math.sin(ang)))
        orb.location = (0.68, -0.24, 0.52 + 0.12 * math.cos(ang))
        flap.rotation_euler = (math.radians(90 - (18 + 14 * (0.5 + 0.5 * math.sin(ang)))), 0, 0)
        scene.render.filepath = os.path.join(out, f"frame_{i:02d}.webp")
        bpy.ops.render.render(write_still=True)
    print("DONE leads_envelope_3d ->", out)


# ---------------------------------------------------------------------------
# Asset 3: Glossy 3D Location Pin (Explore Header)
# ---------------------------------------------------------------------------
def render_location_pin():
    clear_scene()
    scene = setup_studio(res=220, samples=14, cam_dist=4.5)
    out = os.path.join(ASSETS_ROOT, "pin_3d_frames")
    os.makedirs(out, exist_ok=True)

    root = bpy.data.objects.new("Root", None)
    scene.collection.objects.link(root)

    mat_b = make_brass()
    mat_g = make_glass(emit=0.55)

    # Smooth teardrop map-pin profile
    coords = [(0.0, -1.08)]
    steps = 24
    for i in range(steps + 1):
        ang = math.radians(-30 + 240 * (i / steps))
        coords.append((0.76 * math.cos(ang), 0.24 + 0.76 * math.sin(ang)))
    add_poly("PinBody", coords, extrude=0.22, bevel_depth=0.14, mat=mat_b, loc=(0, 0, 0), parent=root)

    # Glowing teal inner verification sphere
    bm_c = bmesh.new()
    bmesh.ops.create_uvsphere(bm_c, u_segments=28, v_segments=18, radius=0.32)
    link_bm("PinCore", bm_c, (0, -0.22, 0.24), mat_g, parent=root)
    link_bm("PinCoreBack", bm_c.copy() if False else bmesh.new(), (0, 0.22, 0.24), mat_g, parent=root)
    bm_c2 = bmesh.new()
    bmesh.ops.create_uvsphere(bm_c2, u_segments=28, v_segments=18, radius=0.32)
    link_bm("PinCoreRear", bm_c2, (0, 0.22, 0.24), mat_g, parent=root)

    total = 20
    for i in range(total):
        t = i / float(total)
        root.rotation_euler = (math.radians(6 * math.sin(2 * math.pi * t)), 0.0, 2 * math.pi * t)
        root.location = (0.0, 0.0, 0.07 * math.sin(2 * math.pi * t))
        scene.render.filepath = os.path.join(out, f"frame_{i:02d}.webp")
        bpy.ops.render.render(write_still=True)
    print("DONE location_pin_3d ->", out)


render_saved_bookmark()
render_leads_envelope()
render_location_pin()
print("ALL 3 MOTION GRAPHICS PACKS COMPLETE")
