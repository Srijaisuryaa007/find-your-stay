"""
StayFinder Architectural Luxury 3D Emblem — Blender 5.2 Cycles PBR + AgX
Inspired by Apple / Stripe / luxury arch-viz 3D icons:
  - Color Management: AgX - Medium High Contrast (cinematic highlight roll-off)
  - Procedural PBR Shaders:
      * Anisotropic-style Brushed Brass (Noise -> Mapping Z=64 -> Roughness + Bump)
      * Bead-blasted Obsidian Aubergine Slate (micro-grain bump + clear coat)
      * Glazed Warm-Ivory Ceramic (micro-grain bump + coat + subtle SSS)
      * Frosted Teal Architectural Glass (IOR 1.46, Transmission 0.92, edge glow)
      * Honed Warm Oak Soffit trim
  - Multi-part Architectural Geometry:
      * Stepped chamfered obsidian squircle medallion + brushed-brass outer bezel
      * 4 machined brass corner pins + frosted-glass recessed halo plate
      * Honed-ceramic house volume on a stepped plinth with 4 architectural pilasters
      * Cantilevered double-eave brushed-brass pitched roof + ridge cap + oak soffit
      * Recessed arch doorway + brass architrave + glowing interior room light
        casting real soft shadows across the threshold + brass handle & welcome step
      * Orbiting brushed-brass verification ring + emerald crystal node at gable
  - 28-frame transparent RGBA WebP export (compact, silky UI-thread playback)
"""

import math
import os
import bmesh
import bpy


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def clear_scene():
    for col in (bpy.data.objects, bpy.data.meshes, bpy.data.curves,
                bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(col):
            col.remove(item, do_unlink=True)


def set_input(node, name, value):
    if name in node.inputs:
        node.inputs[name].default_value = value


def make_brushed_brass(name="BrushedBrass", base=(0.89, 0.59, 0.14)):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    set_input(bsdf, "Base Color", (*base, 1.0))
    set_input(bsdf, "Metallic", 1.0)
    set_input(bsdf, "Coat Weight", 0.35)
    set_input(bsdf, "Coat Roughness", 0.12)

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (4.0, 4.0, 68.0)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.65

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.14, 0.14, 0.14, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (0.34, 0.34, 0.34, 1.0)

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.11
    bump.inputs["Distance"].default_value = 0.015

    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_obsidian_slate(name="ObsidianSlate", base=(0.038, 0.022, 0.068)):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    set_input(bsdf, "Base Color", (*base, 1.0))
    set_input(bsdf, "Metallic", 0.42)
    set_input(bsdf, "Coat Weight", 0.45)
    set_input(bsdf, "Coat Roughness", 0.18)

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 65.0
    noise.inputs["Detail"].default_value = 10.0

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.2
    ramp.color_ramp.elements[0].color = (0.24, 0.24, 0.24, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.40, 0.40, 0.40, 1.0)

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.06
    bump.inputs["Distance"].default_value = 0.01

    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_glazed_ceramic(name="IvoryCeramic", base=(0.94, 0.91, 0.87)):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    set_input(bsdf, "Base Color", (*base, 1.0))
    set_input(bsdf, "Metallic", 0.02)
    set_input(bsdf, "Roughness", 0.27)
    set_input(bsdf, "Coat Weight", 0.62)
    set_input(bsdf, "Coat Roughness", 0.10)
    set_input(bsdf, "Subsurface Weight", 0.08)

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 95.0
    noise.inputs["Detail"].default_value = 6.0

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.03
    bump.inputs["Distance"].default_value = 0.008

    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_frosted_glass(name="FrostedTealGlass", tint=(0.14, 0.72, 0.62)):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    set_input(bsdf, "Base Color", (*tint, 1.0))
    set_input(bsdf, "Metallic", 0.0)
    set_input(bsdf, "Roughness", 0.22)
    set_input(bsdf, "IOR", 1.46)
    set_input(bsdf, "Transmission Weight", 0.88)
    set_input(bsdf, "Coat Weight", 0.5)
    set_input(bsdf, "Emission Color", (*tint, 1.0))
    set_input(bsdf, "Emission Strength", 0.28)
    return mat


def make_warm_oak(name="WarmOak"):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    set_input(bsdf, "Base Color", (0.42, 0.26, 0.13, 1.0))
    set_input(bsdf, "Roughness", 0.42)
    set_input(bsdf, "Coat Weight", 0.20)
    return mat


def make_warm_glow(name="InteriorWarmGlow"):
    mat = bpy.data.materials.new(name)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    set_input(bsdf, "Base Color", (1.0, 0.80, 0.45, 1.0))
    set_input(bsdf, "Emission Color", (1.0, 0.72, 0.32, 1.0))
    set_input(bsdf, "Emission Strength", 4.5)
    return mat


def link_bm(name, bm, location, mat, parent=None, rotation=(0, 0, 0), smooth=True):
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
    if parent:
        obj.parent = parent
    return obj


def add_box(name, size, location, mat, parent=None, bevel=0.02, segs=3, rotation=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    obj = link_bm(name, bm, location, mat, parent=parent, rotation=rotation)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = bevel
    mod.segments = segs
    mod.limit_method = "ANGLE"
    return obj


def add_cyl(name, r, depth, location, mat, parent=None, rotation=(0, 0, 0), segs=32):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=depth)
    return link_bm(name, bm, location, mat, parent=parent, rotation=rotation)


def add_torus(name, R, r, location, mat, parent=None, rotation=(0, 0, 0), segs=56, rsegs=20):
    bm = bmesh.new()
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
    return link_bm(name, bm, location, mat, parent=parent, rotation=rotation)


def make_squircle(name, half, radius, extrude, bevel_depth, mat, location, parent=None, fill="BOTH"):
    curve = bpy.data.curves.new(name, type="CURVE")
    curve.dimensions = "2D"
    curve.fill_mode = fill
    curve.extrude = extrude
    curve.bevel_depth = bevel_depth
    curve.bevel_resolution = 10

    spline = curve.splines.new("BEZIER")
    r, h, k = radius, half, 0.55228475 * radius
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
    if parent:
        obj.parent = parent
    return obj


def make_poly_extrude(name, coords, extrude, bevel_depth, mat, location, parent=None, cyclic=True):
    curve = bpy.data.curves.new(name, type="CURVE")
    curve.dimensions = "2D"
    curve.fill_mode = "BOTH" if cyclic else "NONE"
    curve.extrude = extrude
    curve.bevel_depth = bevel_depth
    curve.bevel_resolution = 8

    spline = curve.splines.new("POLY")
    spline.points.add(len(coords) - 1)
    for i, (x, y) in enumerate(coords):
        spline.points[i].co = (x, y, 0.0, 1.0)
    spline.use_cyclic_u = cyclic

    obj = bpy.data.objects.new(name, curve)
    obj.location = location
    obj.rotation_euler = (math.radians(90), 0, 0)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def make_arch_coords(w=0.22, bottom=-0.52, spring=-0.10, steps=20):
    coords = [(-w, bottom), (w, bottom)]
    for i in range(steps + 1):
        ang = math.pi * (i / steps)
        coords.append((w * math.cos(ang), spring + w * math.sin(ang)))
    return coords


def ease_out_back(t):
    c1 = 1.55
    c3 = c1 + 1.0
    return 1.0 + c3 * pow(t - 1.0, 3) + c1 * pow(t - 1.0, 2)


def ease_out_cubic(t):
    return 1.0 - pow(1.0 - t, 3)


def clamp01(v):
    return max(0.0, min(1.0, v))


# ---------------------------------------------------------------------------
# Build Scene
# ---------------------------------------------------------------------------
clear_scene()
scene = bpy.context.scene

# AgX Color Management for cinematic highlights
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass
scene.view_settings.exposure = 0.25

mat_brass = make_brushed_brass()
mat_brass_dark = make_brushed_brass("DarkBrass", base=(0.62, 0.39, 0.08))
mat_obsidian = make_obsidian_slate()
mat_ceramic = make_glazed_ceramic()
mat_glass = make_frosted_glass()
mat_oak = make_warm_oak()
mat_warm = make_warm_glow()

logo_root = bpy.data.objects.new("LogoRoot", None)
scene.collection.objects.link(logo_root)

# --- Layer 1: Stepped Obsidian Medallion + Machined Brass Bezel + Corner Pins
base_grp = bpy.data.objects.new("BaseGroup", None)
scene.collection.objects.link(base_grp)
base_grp.parent = logo_root

make_squircle("OuterBrassBezel", 1.24, 0.40, 0.14, 0.065, mat_brass, (0, 0.22, 0), base_grp)
make_squircle("ObsidianPlinth", 1.15, 0.36, 0.16, 0.055, mat_obsidian, (0, 0.16, 0), base_grp)
make_squircle("InnerBrassTrim", 0.99, 0.31, 0.04, 0.020, mat_brass_dark, (0, 0.02, 0), base_grp, fill="NONE")
make_squircle("FrostedGlassPlate", 0.95, 0.29, 0.035, 0.025, mat_glass, (0, 0.04, 0), base_grp)

# 4 precision machined brass corner pins
for idx, (cx, cz) in enumerate([(-0.88, 0.88), (0.88, 0.88), (0.88, -0.88), (-0.88, -0.88)]):
    add_cyl(f"CornerPin_{idx}", 0.038, 0.06, (cx, -0.02, cz), mat_brass, base_grp,
            rotation=(math.radians(90), 0, 0), segs=24)

# --- Layer 2: Honed Ceramic House Volume + Plinth + Architectural Pilasters
house_grp = bpy.data.objects.new("HouseGroup", None)
scene.collection.objects.link(house_grp)
house_grp.parent = logo_root

make_poly_extrude(
    "HouseFacade",
    [(-0.58, -0.52), (0.58, -0.52), (0.58, 0.06), (0.0, 0.56), (-0.58, 0.06)],
    extrude=0.18, bevel_depth=0.042, mat=mat_ceramic, location=(0, -0.10, -0.04), parent=house_grp,
)
# Stepped stone foundation plinth
add_box("HousePlinth", (1.30, 0.36, 0.11), (0, -0.10, -0.60), mat_brass_dark, house_grp, bevel=0.022)
add_box("HouseStep", (0.70, 0.42, 0.06), (0, -0.16, -0.65), mat_brass, house_grp, bevel=0.015)

# 4 sleek architectural vertical pilasters on the façade
for idx, px in enumerate([-0.50, -0.34, 0.34, 0.50]):
    h_val = 0.56 if abs(px) > 0.4 else 0.66
    add_box(f"Pilaster_{idx}", (0.045, 0.06, h_val), (px, -0.29, -0.26 + (h_val - 0.56) * 0.5),
            mat_ceramic, house_grp, bevel=0.012)

# Small side recessed brass-framed windows
for idx, wx in enumerate([-0.42, 0.42]):
    add_box(f"WinFrame_{idx}", (0.14, 0.04, 0.18), (wx, -0.30, -0.08), mat_brass_dark, house_grp, bevel=0.01)
    add_box(f"WinGlow_{idx}", (0.09, 0.02, 0.13), (wx, -0.32, -0.08), mat_warm, house_grp, bevel=0.005)

# --- Layer 3: Cantilevered Double-Eave Brushed-Brass Roof + Oak Soffit + Ridge Cap
roof_grp = bpy.data.objects.new("RoofGroup", None)
scene.collection.objects.link(roof_grp)
roof_grp.parent = logo_root

make_poly_extrude(
    "MainBrassRoof",
    [(-0.82, 0.04), (0.0, 0.72), (0.82, 0.04)],
    extrude=0.22, bevel_depth=0.058, mat=mat_brass, location=(0, -0.14, 0.02), parent=roof_grp, cyclic=False,
)
make_poly_extrude(
    "OakSoffit",
    [(-0.70, 0.06), (0.0, 0.62), (0.70, 0.06)],
    extrude=0.16, bevel_depth=0.030, mat=mat_oak, location=(0, -0.12, -0.04), parent=roof_grp, cyclic=False,
)
# Precision gable ridge finial
add_cyl("RidgeFinial", 0.065, 0.28, (0, -0.14, 0.74), mat_brass, roof_grp,
        rotation=(math.radians(90), 0, 0), segs=24)

# --- Layer 4: Illuminated Recessed Arch Doorway + Brass Architrave + Handle Orb
door_grp = bpy.data.objects.new("DoorGroup", None)
scene.collection.objects.link(door_grp)
door_grp.parent = logo_root

# Warm glowing interior arch backplate
make_poly_extrude(
    "ArchBackGlow", make_arch_coords(w=0.21, bottom=-0.52, spring=-0.10),
    extrude=0.04, bevel_depth=0.015, mat=mat_warm, location=(0, -0.24, -0.04), parent=door_grp,
)
# Curved frosted teal glass door leaf
make_poly_extrude(
    "ArchGlassDoor", make_arch_coords(w=0.19, bottom=-0.52, spring=-0.11),
    extrude=0.05, bevel_depth=0.022, mat=mat_glass, location=(0, -0.29, -0.04), parent=door_grp,
)
# Raised brushed-brass architrave trim ring
arch_trim_coords = make_arch_coords(w=0.23, bottom=-0.52, spring=-0.10)
make_poly_extrude(
    "ArchBrassTrim", arch_trim_coords,
    extrude=0.045, bevel_depth=0.024, mat=mat_brass, location=(0, -0.31, -0.04), parent=door_grp, cyclic=False,
)

# Brass handle sphere floating delicately at the center-top of the arch
bm_orb = bmesh.new()
bmesh.ops.create_uvsphere(bm_orb, u_segments=32, v_segments=20, radius=0.062)
orb = link_bm("DoorHandleOrb", bm_orb, (0.0, -0.40, -0.15), mat_brass, door_grp)

# --- Layer 5: Floating Verified Brass Halo + Emerald Crystal at Gable Peak
crown_grp = bpy.data.objects.new("CrownGroup", None)
scene.collection.objects.link(crown_grp)
crown_grp.parent = logo_root

add_torus("CrownHalo", 0.22, 0.022, (0, -0.22, 0.96), mat_brass, crown_grp,
          rotation=(math.radians(78), 0, 0), segs=48, rsegs=16)
bm_gem = bmesh.new()
bmesh.ops.create_icosphere(bm_gem, subdivisions=1, radius=0.075)
gem = link_bm("VerifiedGem", bm_gem, (0, -0.22, 0.96), mat_glass, crown_grp, smooth=False)

# ---------------------------------------------------------------------------
# Studio Lighting Rig (4 calibrated softboxes + real warm interior point light)
# ---------------------------------------------------------------------------
def add_area(name, loc, rot_deg, energy, size, color):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = energy
    ld.size = size
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    scene.collection.objects.link(lo)
    return lo

add_area("KeySoftbox", (3.2, -3.8, 3.0), (52, 0, 40), 320, 3.2, (1.0, 0.96, 0.90))
add_area("CoolRim", (-3.4, -2.4, 2.2), (62, 0, -52), 240, 2.4, (0.78, 0.98, 0.94))
add_area("TopStrip", (0.0, -1.8, 4.2), (24, 0, 0), 180, 3.6, (0.98, 0.95, 1.0))
add_area("BackHalo", (0.0, 3.2, 2.0), (-60, 0, 180), 220, 3.4, (0.90, 0.82, 1.0))
sweep_light = add_area("SpecularSweep", (-3.2, -2.6, 0.8), (82, 0, -32), 260, 1.2, (1.0, 0.88, 0.58))

# Warm doorway interior light casting real soft shadow across threshold
door_light_data = bpy.data.lights.new("InteriorBounce", type="POINT")
door_light_data.energy = 18.0
door_light_data.color = (1.0, 0.76, 0.42)
door_light_data.shadow_soft_size = 0.14
door_light = bpy.data.objects.new("InteriorBounce", door_light_data)
door_light.location = (0.0, -0.34, -0.22)
door_light.parent = logo_root
scene.collection.objects.link(door_light)

# Soft transparent world environment
world = bpy.data.worlds.new("StudioWorld")
scene.world = world
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    bg.inputs["Strength"].default_value = 0.18

# Camera
cam_data = bpy.data.cameras.new("HeroCam")
cam_data.lens = 58
cam_obj = bpy.data.objects.new("HeroCam", cam_data)
cam_obj.location = (0.0, -5.85, 0.10)
cam_obj.rotation_euler = (math.radians(89.2), 0, 0)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

# Cycles transparent RGBA WebP export
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 24
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.render.resolution_x = 448
scene.render.resolution_y = 448
scene.render.film_transparent = True

img_s = scene.render.image_settings
if hasattr(img_s, "media_type"):
    img_s.media_type = "IMAGE"
img_s.file_format = "WEBP"
img_s.color_mode = "RGBA"
img_s.quality = 86

out_dir = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "apps", "mobile", "assets", "logo_3d_frames")
os.makedirs(out_dir, exist_ok=True)

total = 28
for i in range(total):
    p = i / float(total - 1)

    # Whole medallion sweeps smoothly from 3/4 architectural angle to front lock
    tb = ease_out_cubic(clamp01(p / 0.56))
    logo_root.rotation_euler = (
        math.radians(11 * (1 - tb) + 2.0 * math.sin(2 * math.pi * p)),
        0.0,
        math.radians(-28 * (1 - tb) + 3.0 * math.sin(2 * math.pi * p)),
    )
    logo_root.location = (0.0, 0.0, 0.04 * math.sin(2 * math.pi * p))

    # Choreographed architectural assembly (depth + vertical glides with smooth overshoot)
    t_house = ease_out_back(clamp01((p - 0.04) / 0.42))
    t_roof = ease_out_back(clamp01((p - 0.14) / 0.44))
    t_door = ease_out_back(clamp01((p - 0.22) / 0.40))
    t_crown = ease_out_back(clamp01((p - 0.32) / 0.38))

    house_grp.location = (0.0, -0.85 * (1 - t_house), -0.35 * (1 - t_house))
    roof_grp.location = (0.0, -1.10 * (1 - t_roof), 0.65 * (1 - t_roof))
    door_grp.location = (0.0, -1.25 * (1 - t_door), -0.20 * (1 - t_door))
    crown_grp.location = (0.0, -0.90 * (1 - t_crown), 0.55 * (1 - t_crown))
    gem.rotation_euler = (math.radians(20 * p), math.radians(45 * p), math.radians(360 * p))

    # Warm gold specular rim-light sweep across brushed brass & ceramic bevels
    sweep_light.location = (-3.4 + 6.8 * clamp01((p - 0.40) / 0.52), -2.6, 0.9)

    scene.render.filepath = os.path.join(out_dir, f"frame_{i:02d}.webp")
    bpy.ops.render.render(write_still=True)
    print(f"Rendered PBR architectural logo frame {i:02d}/{total - 1}")

blend_path = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "blender", "stayfinder_logo_3d.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
print("DONE rendering 28 PBR architectural 3D logo WebP frames ->", out_dir)
