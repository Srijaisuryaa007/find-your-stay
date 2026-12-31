"""
StayFinder Realistic 3D Loading Animation (Blender 3.x / 4.x / 5.x)
Theme:
  - Deep Ink Aubergine (#241B2F) matte ceramic
  - Burnished Brass Gold (#C8921F) brushed metal
  - Deep Teal Emerald (#0F766E) glossy accent & glow
  - Warm Cream (#F6F6F4) frosted glowing interior windows

Seamless 3-second loop (Frames 1–90 @ 30fps).
Works cleanly inside Blender's Scripting tab AND headless CLI.

How to use inside Blender:
  1. Open Blender -> Scripting tab -> Open this file
  2. Click Play (Run Script)
  3. Switch viewport shading to "Material Preview" or "Rendered"
  4. Press Spacebar to watch the smooth 360° seamless loop
  5. Press Ctrl + F12 to export the animation
"""

import math
import os
import bpy


# ---------------------------------------------------------------------------
# Safe Context Clear (GUI + Background safe)
# ---------------------------------------------------------------------------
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


def make_mat(name, color, roughness=0.35, metallic=0.0, coat=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.diffuse_color = (*color, 1.0)
    if not mat.use_nodes:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_box(name, size, loc, mat, bevel=0.05, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = bevel
    mod.segments = 4
    mod.limit_method = "ANGLE"
    bpy.ops.object.shade_smooth()
    if parent:
        obj.parent = parent
    return obj


# ---------------------------------------------------------------------------
# Scene & Theme Materials
# ---------------------------------------------------------------------------
clear_scene()
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 90
scene.render.fps = 30

# Minimal, muted architectural palette (Apple / Aesop aesthetic — zero bright neon)
m_aubergine = make_mat("AubergineCeramic", (0.06, 0.048, 0.075), roughness=0.42, metallic=0.05, coat=0.25)
m_aubergine_soft = make_mat("AubergineSoft", (0.11, 0.095, 0.13), roughness=0.52, metallic=0.04, coat=0.15)
m_brass = make_mat("ChampagneBrass", (0.58, 0.46, 0.28), roughness=0.30, metallic=0.88, coat=0.18)
m_brass_glow = make_mat(
    "BrassBead",
    (0.76, 0.64, 0.44),
    roughness=0.26,
    metallic=0.65,
    emission=(0.82, 0.70, 0.50),
    emission_strength=1.8,
)
m_teal = make_mat("WarmSlate", (0.28, 0.29, 0.31), roughness=0.34, metallic=0.65, coat=0.35)
m_teal_glow = make_mat(
    "PearlGem",
    (0.78, 0.76, 0.73),
    roughness=0.22,
    metallic=0.35,
    emission=(0.88, 0.85, 0.80),
    emission_strength=1.4,
)
m_cream = make_mat("WarmCream", (0.86, 0.84, 0.81), roughness=0.42, coat=0.15)
m_window_glow = make_mat(
    "WindowWarmGlow",
    (0.95, 0.90, 0.80),
    roughness=0.25,
    emission=(0.98, 0.90, 0.74),
    emission_strength=2.1,
)

# ---------------------------------------------------------------------------
# Central Floating 3D StayFinder Home Emblem
# ---------------------------------------------------------------------------
hero_root = bpy.data.objects.new("HeroHouseRoot", None)
scene.collection.objects.link(hero_root)

# Rounded cream plinth base under house
add_box("HouseBase", (1.28, 1.28, 0.14), (0, 0, -0.52), m_brass, bevel=0.05, parent=hero_root)
# Main matte aubergine pavilion body
add_box("HouseBody", (1.12, 1.12, 0.92), (0, 0, 0.0), m_aubergine, bevel=0.10, parent=hero_root)

# Architectural pitched roof (two angled slabs meeting cleanly + brass ridge)
add_box("RoofL", (0.88, 1.32, 0.14), (-0.34, 0, 0.66), m_aubergine_soft, bevel=0.04, rot=(0, math.radians(-38), 0), parent=hero_root)
add_box("RoofR", (0.88, 1.32, 0.14), (0.34, 0, 0.66), m_aubergine_soft, bevel=0.04, rot=(0, math.radians(38), 0), parent=hero_root)
add_box("RoofRidgeBrass", (0.12, 1.36, 0.10), (0, 0, 0.94), m_brass, bevel=0.03, parent=hero_root)

# Glowing cream front arched-feel window + teal door accent
for wx in (-0.24, 0.24):
    add_box(f"WinFront_{wx}", (0.28, 0.06, 0.28), (wx, -0.56, 0.14), m_window_glow, bevel=0.025, parent=hero_root)
    add_box(f"WinBack_{wx}", (0.28, 0.06, 0.28), (wx, 0.56, 0.14), m_window_glow, bevel=0.025, parent=hero_root)
add_box("DoorFront", (0.26, 0.06, 0.34), (0, -0.56, -0.26), m_teal, bevel=0.02, parent=hero_root)
add_box("DoorTrim", (0.32, 0.04, 0.38), (0, -0.545, -0.26), m_brass, bevel=0.015, parent=hero_root)

# Subtle glowing side windows
for wy in (-0.24, 0.24):
    add_box(f"WinSideL_{wy}", (0.06, 0.26, 0.26), (-0.56, wy, 0.12), m_window_glow, bevel=0.025, parent=hero_root)
    add_box(f"WinSideR_{wy}", (0.06, 0.26, 0.26), (0.56, wy, 0.12), m_window_glow, bevel=0.025, parent=hero_root)

# Floating Verified Emerald Gem hovering above the roof peak
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.17, location=(0, 0, 1.34))
gem = bpy.context.active_object
gem.name = "VerifiedGem"
gem.scale = (0.85, 0.85, 1.2)
gem.data.materials.append(m_teal_glow)
bpy.ops.object.shade_smooth()
gem.parent = hero_root

# ---------------------------------------------------------------------------
# Dual Counter-Rotating Metallic Orbital Rings
# ---------------------------------------------------------------------------
outer_orbit = bpy.data.objects.new("OuterBrassOrbit", None)
scene.collection.objects.link(outer_orbit)
outer_orbit.rotation_euler = (math.radians(72), math.radians(12), 0)

bpy.ops.mesh.primitive_torus_add(
    major_radius=1.92,
    minor_radius=0.052,
    major_segments=96,
    minor_segments=24,
    location=(0, 0, 0),
)
brass_ring = bpy.context.active_object
brass_ring.name = "BrassOrbitRing"
brass_ring.data.materials.append(m_brass)
bpy.ops.object.shade_smooth()
brass_ring.parent = outer_orbit

# Glowing Gold Comet Bead riding the outer brass ring
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(1.92, 0, 0))
gold_bead = bpy.context.active_object
gold_bead.name = "GoldBead"
gold_bead.data.materials.append(m_brass_glow)
bpy.ops.object.shade_smooth()
gold_bead.parent = outer_orbit

inner_orbit = bpy.data.objects.new("InnerTealOrbit", None)
scene.collection.objects.link(inner_orbit)
inner_orbit.rotation_euler = (math.radians(-68), math.radians(24), 0)

bpy.ops.mesh.primitive_torus_add(
    major_radius=1.52,
    minor_radius=0.036,
    major_segments=96,
    minor_segments=20,
    location=(0, 0, 0),
)
teal_ring = bpy.context.active_object
teal_ring.name = "TealOrbitRing"
teal_ring.data.materials.append(m_teal)
bpy.ops.object.shade_smooth()
teal_ring.parent = inner_orbit

bpy.ops.mesh.primitive_uv_sphere_add(radius=0.095, location=(-1.52, 0, 0))
teal_bead = bpy.context.active_object
teal_bead.name = "TealBead"
teal_bead.data.materials.append(m_teal_glow)
bpy.ops.object.shade_smooth()
teal_bead.parent = inner_orbit

# ---------------------------------------------------------------------------
# Seamless 360° Keyframe Animations (Frames 1–90 @ 30fps)
# ---------------------------------------------------------------------------
# Linear spin on rings & house (exact 360° loop with frame 91 wrap)
def set_linear_spin(obj, axis_idx, degrees_end):
    obj.rotation_euler[axis_idx] = 0.0
    obj.keyframe_insert("rotation_euler", index=axis_idx, frame=1)
    obj.rotation_euler[axis_idx] = math.radians(degrees_end)
    obj.keyframe_insert("rotation_euler", index=axis_idx, frame=91)
    if obj.animation_data and obj.animation_data.action and hasattr(obj.animation_data.action, "fcurves"):
        for fc in obj.animation_data.action.fcurves:
            if fc.data_path == "rotation_euler" and fc.array_index == axis_idx:
                for kp in fc.keyframe_points:
                    kp.interpolation = "LINEAR"

set_linear_spin(hero_root, 2, 360)
set_linear_spin(outer_orbit, 2, 360)
set_linear_spin(inner_orbit, 2, -360)

# Gentle floating bob on central house
for frame, z_val in [(1, 0.0), (23, 0.14), (45, 0.0), (68, -0.14), (91, 0.0)]:
    hero_root.location.z = z_val
    hero_root.keyframe_insert("location", index=2, frame=frame)

# Breathing verified gem hover
for frame, z_val in [(1, 1.32), (45, 1.48), (91, 1.32)]:
    gem.location.z = z_val
    gem.keyframe_insert("location", index=2, frame=frame)

# ---------------------------------------------------------------------------
# Studio Camera & 3-Point Realistic Lighting
# ---------------------------------------------------------------------------
cam_data = bpy.data.cameras.new("LoaderCam")
cam_data.lens = 50
cam_obj = bpy.data.objects.new("LoaderCam", cam_data)
scene.collection.objects.link(cam_obj)
cam_obj.location = (0.0, -7.2, 2.2)
cam_obj.rotation_euler = (math.radians(74), 0, 0)
scene.camera = cam_obj

# Warm Golden Key Light
key = bpy.data.lights.new("KeyLight", type="AREA")
key.energy = 260
key.size = 4.0
key.color = (1.0, 0.94, 0.84)
key_obj = bpy.data.objects.new("KeyLight", key)
scene.collection.objects.link(key_obj)
key_obj.location = (4.2, -4.5, 4.8)
key_obj.rotation_euler = (math.radians(52), 0, math.radians(42))

# Cool Soft Rim Light (separates aubergine silhouette beautifully)
rim = bpy.data.lights.new("RimLight", type="AREA")
rim.energy = 220
rim.size = 3.5
rim.color = (0.72, 0.86, 1.0)
rim_obj = bpy.data.objects.new("RimLight", rim)
scene.collection.objects.link(rim_obj)
rim_obj.location = (-3.8, 3.6, 3.4)
rim_obj.rotation_euler = (math.radians(122), 0, math.radians(-42))

# Soft Neutral Bounce Fill (zero neon tint)
fill = bpy.data.lights.new("NeutralFill", type="POINT")
fill.energy = 45
fill.color = (0.92, 0.90, 0.88)
fill.shadow_soft_size = 1.1
fill_obj = bpy.data.objects.new("NeutralFill", fill)
scene.collection.objects.link(fill_obj)
fill_obj.location = (-2.6, -2.5, -1.6)

# Warm Internal Core Glow
inner_glow = bpy.data.lights.new("InnerWarmGlow", type="POINT")
inner_glow.color = (1.0, 0.82, 0.45)
inner_glow.shadow_soft_size = 0.4
inner_obj = bpy.data.objects.new("InnerWarmGlow", inner_glow)
scene.collection.objects.link(inner_obj)
inner_obj.location = (0, -0.75, 0.1)
inner_obj.parent = hero_root
for frame, e in [(1, 22.0), (45, 58.0), (91, 22.0)]:
    inner_glow.energy = e
    inner_glow.keyframe_insert("energy", frame=frame)

# World background (transparent for overlay, dark studio preview)
if scene.world is None:
    scene.world = bpy.data.worlds.new("StudioWorld")
if not scene.world.use_nodes:
    scene.world.use_nodes = True
bg = scene.world.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = (0.018, 0.012, 0.028, 1.0)
    bg.inputs["Strength"].default_value = 0.8

# Render settings
out_dir = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "blender")
os.makedirs(out_dir, exist_ok=True)
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 48
scene.render.resolution_x = 900
scene.render.resolution_y = 900
scene.render.film_transparent = True
if hasattr(scene.render.image_settings, "media_type"):
    scene.render.image_settings.media_type = "IMAGE"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
preview_path = os.path.join(out_dir, "stayfinder_loader_preview.png")
scene.render.filepath = preview_path

scene.frame_set(18)
blend_path = os.path.join(out_dir, "stayfinder_loading_animation.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)

if bpy.app.background:
    bpy.ops.render.render(write_still=True)
    print("Preview saved:", preview_path)
else:
    scene.frame_set(1)
    print("StayFinder 3D Loading Animation ready! Press Spacebar to watch the seamless loop.")
