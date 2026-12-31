"""
StayFinder Isometric Modern Room Diorama (Blender 3.x / 4.x Python Script)
Run inside Blender:
  1. Open Blender
  2. Click the "Scripting" tab at the top
  3. Click "Open" and choose this file (stayfinder_isometric_room.py)
  4. Click the Play (Run Script) button
  5. Press F12 to render your high-res hero image (PNG saved to same folder)
"""

import math
import os
import bmesh
import bpy


# ---------------------------------------------------------------------------
# Helpers (100% context-safe: uses bmesh/bpy.data, never active_object)
# ---------------------------------------------------------------------------
def clear_scene():
    # Remove existing objects/data safely WITHOUT resetting Blender's GUI context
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


def make_material(name, color, roughness=0.45, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    if not mat.use_nodes:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def _link_mesh(name, bm, location, mat, rotation=(0, 0, 0), smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def add_beveled_box(name, size, location, mat, bevel_width=0.03, rotation=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    obj = _link_mesh(name, bm, location, mat, rotation=rotation, smooth=True)

    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = bevel_width
    mod.segments = 3
    mod.limit_method = "ANGLE"
    return obj


def add_cylinder(name, radius, depth, location, mat, segments=32, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segments,
        radius1=radius,
        radius2=radius,
        depth=depth,
    )
    return _link_mesh(name, bm, location, mat, smooth=smooth)


def add_uv_sphere(name, radius, location, mat, scale=(1.0, 1.0, 1.0), segments=32, ring_count=16):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(
        bm,
        u_segments=segments,
        v_segments=ring_count,
        radius=radius,
    )
    obj = _link_mesh(name, bm, location, mat, smooth=True)
    obj.scale = scale
    return obj


# ---------------------------------------------------------------------------
# Build Scene
# ---------------------------------------------------------------------------
clear_scene()
scene = bpy.context.scene

# StayFinder Editorial Palette (linear approximations)
mat_aubergine = make_material("Aubergine", (0.045, 0.025, 0.075), roughness=0.62)
mat_wall_cream = make_material("WallCream", (0.86, 0.84, 0.80), roughness=0.72)
mat_oak = make_material("WarmOak", (0.48, 0.31, 0.17), roughness=0.42)
mat_oak_dark = make_material("DarkOak", (0.24, 0.14, 0.08), roughness=0.38)
mat_brass = make_material("BurnishedBrass", (0.72, 0.44, 0.07), roughness=0.22, metallic=0.92)
mat_linen = make_material("CrispLinen", (0.92, 0.90, 0.87), roughness=0.88)
mat_duvet = make_material("WarmDuvet", (0.22, 0.16, 0.28), roughness=0.85)
mat_rug = make_material("TexturedRug", (0.76, 0.72, 0.65), roughness=0.95)
mat_leaf = make_material("PlantLeaf", (0.07, 0.32, 0.24), roughness=0.48)
mat_pot = make_material("CeramicPot", (0.84, 0.82, 0.79), roughness=0.35)
mat_window_glow = make_material(
    "WindowGlow",
    (1.0, 0.96, 0.88),
    roughness=0.1,
    emission=(1.0, 0.93, 0.80),
    emission_strength=3.2,
)
mat_lamp_glow = make_material(
    "LampGlow",
    (1.0, 0.88, 0.65),
    roughness=0.2,
    emission=(1.0, 0.78, 0.42),
    emission_strength=5.0,
)
mat_laptop = make_material("Laptop", (0.12, 0.12, 0.13), roughness=0.28, metallic=0.75)

# 1. Cutaway Isometric Room Base & Walls
add_beveled_box("FloorSlab", (4.6, 4.6, 0.24), (0, 0, -0.12), mat_oak_dark, 0.04)
add_beveled_box("FloorSurface", (4.42, 4.42, 0.06), (0, 0, 0.03), mat_oak, 0.02)

# Back-left wall (Deep Aubergine feature wall) & Back-right wall (Warm Cream)
add_beveled_box("WallBackLeft", (4.6, 0.22, 2.8), (0, 2.19, 1.4), mat_aubergine, 0.04)
add_beveled_box("WallBackRight", (0.22, 4.6, 2.8), (2.19, 0, 1.4), mat_wall_cream, 0.04)

# Brass baseboard trim
add_beveled_box("TrimLeft", (4.4, 0.04, 0.06), (0, 2.06, 0.09), mat_brass, 0.01)
add_beveled_box("TrimRight", (0.04, 4.4, 0.06), (2.06, 0, 0.09), mat_brass, 0.01)

# 2. Sunlit Window on Right Wall
add_beveled_box("WindowFrame", (0.10, 1.75, 1.55), (2.07, -0.25, 1.52), mat_oak_dark, 0.02)
add_beveled_box("WindowPane", (0.04, 1.58, 1.38), (2.04, -0.25, 1.52), mat_window_glow, 0.01)
add_beveled_box("WindowMullion", (0.06, 0.04, 1.40), (2.02, -0.25, 1.52), mat_oak_dark, 0.008)

# 3. Woven Area Rug
add_beveled_box("AreaRug", (2.6, 2.2, 0.03), (-0.45, 0.15, 0.075), mat_rug, 0.015)

# 4. Modern Platform Bed (against back-left wall)
add_beveled_box("BedFrame", (1.85, 2.25, 0.30), (-1.05, 0.85, 0.21), mat_oak_dark, 0.04)
add_beveled_box("Headboard", (1.92, 0.16, 0.95), (-1.05, 1.98, 0.58), mat_oak, 0.04)
add_beveled_box("Mattress", (1.72, 2.06, 0.28), (-1.05, 0.85, 0.48), mat_linen, 0.06)
add_beveled_box("Duvet", (1.76, 1.38, 0.30), (-1.05, 0.48, 0.50), mat_duvet, 0.08)
add_beveled_box("PillowL", (0.64, 0.42, 0.16), (-1.42, 1.62, 0.68), mat_linen, 0.06, (0.18, 0, 0))
add_beveled_box("PillowR", (0.64, 0.42, 0.16), (-0.68, 1.62, 0.68), mat_linen, 0.06, (0.18, 0, 0))

# 5. Nightstand + Brass Glow Lamp
add_beveled_box("Nightstand", (0.58, 0.52, 0.52), (0.30, 1.72, 0.32), mat_oak, 0.03)
add_beveled_box("DrawerHandle", (0.18, 0.03, 0.03), (0.30, 1.44, 0.40), mat_brass, 0.008)
add_cylinder("LampBase", radius=0.08, depth=0.04, location=(0.30, 1.72, 0.60), mat=mat_brass)
add_cylinder("LampStem", radius=0.018, depth=0.34, location=(0.30, 1.72, 0.78), mat=mat_brass)
add_uv_sphere("LampBulb", radius=0.14, location=(0.30, 1.72, 0.96), mat=mat_lamp_glow)

# 6. Floating Study Desk + Minimal Laptop
add_beveled_box("DeskTop", (0.78, 1.45, 0.07), (1.62, -0.25, 0.80), mat_oak, 0.025)
add_beveled_box("DeskLegF", (0.06, 0.06, 0.74), (1.28, -0.90, 0.42), mat_brass, 0.01)
add_beveled_box("DeskLegB", (0.06, 0.06, 0.74), (1.28, 0.40, 0.42), mat_brass, 0.01)
add_beveled_box("LaptopBase", (0.28, 0.42, 0.02), (1.58, -0.25, 0.85), mat_laptop, 0.006)
add_beveled_box("LaptopLid", (0.02, 0.42, 0.28), (1.72, -0.25, 0.98), mat_laptop, 0.006, (0, -0.22, 0))

# 7. Minimal Stool
add_beveled_box("StoolSeat", (0.42, 0.42, 0.08), (0.98, -0.25, 0.50), mat_duvet, 0.03)
for dx in (-0.14, 0.14):
    for dy in (-0.14, 0.14):
        add_cylinder(
            f"StoolLeg_{dx}_{dy}",
            radius=0.02,
            depth=0.44,
            location=(0.98 + dx, -0.25 + dy, 0.26),
            mat=mat_oak_dark,
        )

# 8. Potted Plant (Corner Accent)
add_cylinder("PlantPot", radius=0.22, depth=0.38, location=(1.55, 1.55, 0.25), mat=mat_pot)
for i, (ox, oy, oz, sc) in enumerate([
    (0.0, 0.0, 0.56, (0.22, 0.22, 0.28)),
    (-0.14, 0.10, 0.62, (0.16, 0.16, 0.24)),
    (0.12, -0.10, 0.64, (0.18, 0.18, 0.25)),
    (0.04, 0.12, 0.72, (0.14, 0.14, 0.20)),
]):
    add_uv_sphere(
        f"PlantCanopy_{i}",
        radius=1.0,
        location=(1.55 + ox, 1.55 + oy, oz),
        mat=mat_leaf,
        scale=sc,
    )

# 9. Framed Wall Art on Aubergine Wall
add_beveled_box("FrameOuter", (1.20, 0.06, 0.84), (-1.05, 2.06, 1.92), mat_brass, 0.015)
add_beveled_box("FrameMat", (1.06, 0.03, 0.70), (-1.05, 2.04, 1.92), mat_wall_cream, 0.01)

# ---------------------------------------------------------------------------
# Camera & Studio Lighting
# ---------------------------------------------------------------------------
cam_data = bpy.data.cameras.new("IsometricCam")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 8.8
cam_obj = bpy.data.objects.new("IsometricCam", cam_data)
scene.collection.objects.link(cam_obj)
cam_obj.location = (-7.5, -7.5, 7.65)
cam_obj.rotation_euler = (math.radians(54.7), 0, math.radians(-45))
scene.camera = cam_obj

# Soft Key Light
key = bpy.data.lights.new("KeyLight", type="AREA")
key.energy = 260
key.size = 5.0
key.color = (1.0, 0.96, 0.90)
key_obj = bpy.data.objects.new("KeyLight", key)
scene.collection.objects.link(key_obj)
key_obj.location = (5.0, -4.5, 6.0)
key_obj.rotation_euler = (math.radians(48), 0, math.radians(45))

# Cool Fill Light
fill = bpy.data.lights.new("FillLight", type="AREA")
fill.energy = 110
fill.size = 6.0
fill.color = (0.86, 0.90, 1.0)
fill_obj = bpy.data.objects.new("FillLight", fill)
scene.collection.objects.link(fill_obj)
fill_obj.location = (-6.0, -3.0, 4.5)
fill_obj.rotation_euler = (math.radians(55), 0, math.radians(-65))

# Warm Nightstand Lamp Point Light
lamp_light = bpy.data.lights.new("NightLamp", type="POINT")
lamp_light.energy = 45
lamp_light.color = (1.0, 0.78, 0.45)
lamp_light.shadow_soft_size = 0.25
lamp_obj = bpy.data.objects.new("NightLamp", lamp_light)
scene.collection.objects.link(lamp_obj)
lamp_obj.location = (0.30, 1.65, 1.05)

# Render settings (transparent PNG ready for app hero / onboarding)
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 64
scene.render.resolution_x = 1200
scene.render.resolution_y = 1200
scene.render.film_transparent = True
if hasattr(scene.render.image_settings, "media_type"):
    scene.render.image_settings.media_type = "IMAGE"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"

out_dir = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "apps", "mobile", "assets", "images")
os.makedirs(out_dir, exist_ok=True)
scene.render.filepath = os.path.join(out_dir, "stayfinder_room_hero.png")

# ---------------------------------------------------------------------------
# Smooth Looping Animations (Frames 1–120 @ 30fps — Press Spacebar in Blender!)
# ---------------------------------------------------------------------------
scene.frame_start = 1
scene.frame_end = 120
scene.render.fps = 30

# Parent all mesh objects to a single Empty so the entire diorama floats & sways smoothly
root = bpy.data.objects.new("RoomRoot", None)
scene.collection.objects.link(root)
root.location = (0, 0, 0)

for obj in list(scene.objects):
    if obj.type == "MESH" and obj.parent is None:
        obj.parent = root

# Seamless hover + gentle turntable sway (frames 1 -> 60 -> 120)
hover_keys = [
    (1, 0.0, math.radians(-4.0)),
    (60, 0.16, math.radians(4.0)),
    (120, 0.0, math.radians(-4.0)),
]
for frame, z_pos, rot_z in hover_keys:
    root.location.z = z_pos
    root.rotation_euler.z = rot_z
    root.keyframe_insert(data_path="location", index=2, frame=frame)
    root.keyframe_insert(data_path="rotation_euler", index=2, frame=frame)

# Cozy lamp breathing glow
for frame, energy in [(1, 40.0), (60, 72.0), (120, 40.0)]:
    lamp_light.energy = energy
    lamp_light.keyframe_insert(data_path="energy", frame=frame)

# Subtle plant canopy breeze sway
for obj in list(scene.objects):
    if obj.name.startswith("PlantCanopy_"):
        for frame, tilt in [(1, -0.04), (60, 0.04), (120, -0.04)]:
            obj.rotation_euler.x = tilt
            obj.keyframe_insert(data_path="rotation_euler", index=0, frame=frame)

# Smooth bezier easing on every keyframe
for anim in (root.animation_data, lamp_light.animation_data):
    if anim and anim.action and hasattr(anim.action, "fcurves"):
        for fc in anim.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"

scene.frame_set(1)

blend_path = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "blender", "stayfinder_room_hero.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)

if bpy.app.background:
    print("Rendering StayFinder isometric room (background mode)...")
    bpy.ops.render.render(write_still=True)
    print("Done! Saved to:", scene.render.filepath)
else:
    print("StayFinder animated room ready! Press Spacebar to play the 3D loop.")
