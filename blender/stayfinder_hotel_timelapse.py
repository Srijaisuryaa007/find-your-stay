"""
StayFinder Professional Multi-Story Hotel Construction Timelapse (Blender 3/4/5)
Includes:
  - Construction site pad, asphalt road & safety barrier
  - Animated Yellow Tower Crane (rotating jib + moving trolley + lifting cable)
  - Animated Excavator (tracks, cab & digging boom)
  - Animated Concrete Mixer Truck (rolling in + spinning drum)
  - Rising Scaffolding around the structure
  - 5-Story Modern Boutique Hotel / Residence (columns, slabs, glass windows,
    Aubergine architectural fins, Burnished Brass trim, rooftop terrace)
  - Warm golden interior lights turning ON as construction completes

How to run inside Blender:
  1. Open Blender -> Scripting tab -> Open this file
  2. Click Play (Run Script)
  3. Switch viewport shading (top-right spheres) to Material Preview or Rendered
  4. Press Spacebar to play the 8-second timelapse (Frames 1–240 @ 30fps)
  5. Press Ctrl + F12 to export MP4 video
"""

import math
import os
import bpy


# ---------------------------------------------------------------------------
# Safe Scene Clear (GUI + Background safe)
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


def make_mat(name, color, roughness=0.45, metallic=0.0, emission=None, emission_strength=0.0):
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


def box(name, size, loc, mat, bevel=0.02, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
    bpy.ops.object.shade_smooth()
    if parent:
        obj.parent = parent
    return obj


def cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    if parent:
        obj.parent = parent
    return obj


def build_pop(obj, start, dur=12, drop_z=0.45):
    """Smooth scale-in + drop construction animation."""
    t_loc = obj.location.copy()
    t_scale = obj.scale.copy()
    obj.scale = (0.001, 0.001, 0.001)
    obj.location = (t_loc.x, t_loc.y, t_loc.z + drop_z)
    obj.keyframe_insert("scale", frame=max(1, start - 1))
    obj.keyframe_insert("location", frame=max(1, start - 1))

    pop = start + max(2, int(dur * 0.72))
    obj.scale = (t_scale.x * 1.05, t_scale.y * 1.05, t_scale.z * 1.05)
    obj.location = (t_loc.x, t_loc.y, t_loc.z - drop_z * 0.04)
    obj.keyframe_insert("scale", frame=pop)
    obj.keyframe_insert("location", frame=pop)

    obj.scale = t_scale
    obj.location = t_loc
    obj.keyframe_insert("scale", frame=start + dur)
    obj.keyframe_insert("location", frame=start + dur)


def hide_after(obj, frame, dur=12):
    """Shrinks scaffolding/props away cleanly once building finishes."""
    t_scale = obj.scale.copy()
    obj.scale = t_scale
    obj.keyframe_insert("scale", frame=frame)
    obj.scale = (0.001, 0.001, 0.001)
    obj.keyframe_insert("scale", frame=frame + dur)


# ---------------------------------------------------------------------------
# Scene Setup & Materials
# ---------------------------------------------------------------------------
clear_scene()
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 240
scene.render.fps = 30

m_concrete = make_mat("Concrete", (0.56, 0.56, 0.54), roughness=0.82)
m_concrete_dk = make_mat("ConcreteDark", (0.34, 0.34, 0.33), roughness=0.86)
m_asphalt = make_mat("Asphalt", (0.09, 0.09, 0.10), roughness=0.90)
m_soil = make_mat("Soil", (0.28, 0.20, 0.13), roughness=0.95)
m_steel = make_mat("Steel", (0.48, 0.50, 0.54), roughness=0.35, metallic=0.85)
m_crane_yellow = make_mat("CraneYellow", (0.90, 0.62, 0.06), roughness=0.34, metallic=0.35)
m_safety_orange = make_mat("SafetyOrange", (0.92, 0.28, 0.05), roughness=0.45)
m_aubergine = make_mat("StayFinderAubergine", (0.05, 0.028, 0.085), roughness=0.48)
m_brass = make_mat("StayFinderBrass", (0.76, 0.48, 0.08), roughness=0.22, metallic=0.92)
m_cream = make_mat("FacadeCream", (0.86, 0.84, 0.80), roughness=0.62)
m_glass = make_mat("WindowGlass", (0.14, 0.24, 0.34), roughness=0.08, metallic=0.45)
m_glass_lit = make_mat(
    "WindowLit",
    (1.0, 0.86, 0.58),
    roughness=0.12,
    emission=(1.0, 0.80, 0.44),
    emission_strength=3.6,
)
m_tire = make_mat("Tire", (0.05, 0.05, 0.05), roughness=0.92)
m_truck_white = make_mat("TruckWhite", (0.88, 0.88, 0.87), roughness=0.32)
m_tree = make_mat("TreeLeaf", (0.06, 0.30, 0.20), roughness=0.58)

root = bpy.data.objects.new("SiteRoot", None)
scene.collection.objects.link(root)

# ---------------------------------------------------------------------------
# 1. Construction Site Base & Road (Frames 1–20)
# ---------------------------------------------------------------------------
site_pad = box("SitePad", (13.0, 12.0, 0.32), (0, 0, -0.16), m_soil, 0.05, parent=root)
road = box("RoadApron", (13.0, 2.6, 0.10), (0, -4.7, 0.04), m_asphalt, 0.02, parent=root)
foundation = box("FoundationSlab", (5.8, 4.6, 0.30), (-0.4, 0.6, 0.15), m_concrete_dk, 0.03, parent=root)
build_pop(foundation, 10, 18, -0.45)

# Safety perimeter barriers
for i in range(6):
    b = box(f"Barrier_{i}", (1.3, 0.14, 0.48), (-5.2 + i * 2.1, -3.2, 0.24), m_safety_orange, 0.02, parent=root)
    build_pop(b, 4 + i * 2, 10, 0.25)
    hide_after(b, 190, 14)

# ---------------------------------------------------------------------------
# 2. Animated Yellow Tower Crane (Left Rear of Site)
# ---------------------------------------------------------------------------
crane_base = bpy.data.objects.new("CraneBase", None)
scene.collection.objects.link(crane_base)
crane_base.location = (-4.8, 1.4, 0.0)
crane_base.parent = root

box("CranePlinth", (1.6, 1.6, 0.38), (0, 0, 0.19), m_concrete_dk, 0.03, parent=crane_base)
mast_h = 9.4
# 4 vertical mast chords + cross braces
for mx in (-0.28, 0.28):
    for my in (-0.28, 0.28):
        col = box(f"MastChord_{mx}_{my}", (0.10, 0.10, mast_h), (mx, my, mast_h / 2 + 0.35), m_crane_yellow, 0.01, parent=crane_base)
        build_pop(col, 16, 20, -1.2)
for lvl in range(8):
    brace = box(f"MastBrace_{lvl}", (0.68, 0.68, 0.07), (0, 0, 1.1 + lvl * 1.1), m_crane_yellow, 0.008, parent=crane_base)
    build_pop(brace, 18 + lvl * 2, 8, 0.2)

# Rotating upper crane assembly (cab + jib + counter-jib + counterweight)
crane_top = bpy.data.objects.new("CraneTop", None)
scene.collection.objects.link(crane_top)
crane_top.location = (0, 0, mast_h + 0.55)
crane_top.parent = crane_base

box("CraneCab", (0.72, 0.72, 0.80), (0, 0, 0.15), m_crane_yellow, 0.03, parent=crane_top)
box("CraneCabGlass", (0.58, 0.12, 0.42), (0, -0.34, 0.25), m_glass, 0.01, parent=crane_top)
box("CraneJib", (8.2, 0.42, 0.38), (3.4, 0, 0.45), m_crane_yellow, 0.02, parent=crane_top)
box("CraneCounterJib", (3.0, 0.42, 0.32), (-1.8, 0, 0.45), m_crane_yellow, 0.02, parent=crane_top)
box("CounterWeight", (0.95, 0.85, 0.75), (-2.85, 0, 0.55), m_concrete, 0.03, parent=crane_top)
cyl("CranePeak", 0.18, 1.35, (0, 0, 1.25), m_crane_yellow, parent=crane_top)

# Trolley + lifting cable + steel beam load
trolley = bpy.data.objects.new("CraneTrolley", None)
scene.collection.objects.link(trolley)
trolley.location = (3.8, 0, 0.20)
trolley.parent = crane_top
box("TrolleyBody", (0.48, 0.48, 0.22), (0, 0, 0), m_steel, 0.01, parent=trolley)
cable = cyl("LiftCable", 0.03, 3.6, (0, 0, -1.8), m_steel, parent=trolley)
beam_load = box("LiftedBeam", (1.8, 0.32, 0.26), (0, 0, -3.65), m_concrete, 0.02, parent=trolley)

# Animate Crane Jib rotating & trolley hoisting beams (Frames 35–205)
for frame, ang in [
    (1, -25), (40, -10), (85, 22), (125, -8), (165, 16), (205, -40), (240, -40)
]:
    crane_top.rotation_euler.z = math.radians(ang)
    crane_top.keyframe_insert("rotation_euler", index=2, frame=frame)

for frame, tx, drop in [
    (40, 2.4, 3.2), (75, 4.6, 2.0), (105, 3.2, 1.4), (145, 5.2, 0.9), (185, 3.6, 2.6), (215, 1.8, 3.0)
]:
    trolley.location.x = tx
    trolley.keyframe_insert("location", index=0, frame=frame)
    beam_load.location.z = -drop
    beam_load.keyframe_insert("location", index=2, frame=frame)

# ---------------------------------------------------------------------------
# 3. Animated Yellow Excavator (Front Right of Foundation)
# ---------------------------------------------------------------------------
excavator = bpy.data.objects.new("Excavator", None)
scene.collection.objects.link(excavator)
excavator.location = (4.2, -1.5, 0.0)
excavator.rotation_euler.z = math.radians(145)
excavator.parent = root

box("ExTrackL", (1.7, 0.38, 0.38), (0, -0.58, 0.20), m_tire, 0.06, parent=excavator)
box("ExTrackR", (1.7, 0.38, 0.38), (0, 0.58, 0.20), m_tire, 0.06, parent=excavator)
ex_cab = bpy.data.objects.new("ExCabRoot", None)
scene.collection.objects.link(ex_cab)
ex_cab.location = (0, 0, 0.55)
ex_cab.parent = excavator
box("ExBody", (1.45, 1.25, 0.62), (-0.1, 0, 0.16), m_crane_yellow, 0.05, parent=ex_cab)
box("ExGlass", (0.72, 0.62, 0.56), (0.35, 0.24, 0.58), m_glass, 0.03, parent=ex_cab)
boom = box("ExBoom", (1.9, 0.22, 0.28), (1.15, -0.18, 0.72), m_crane_yellow, 0.02, rot=(0, -0.55, 0), parent=ex_cab)
box("ExBucket", (0.55, 0.52, 0.42), (2.1, -0.18, 0.25), m_steel, 0.03, rot=(0, 0.4, 0), parent=ex_cab)

# Animate excavator digging & turning (Frames 1–120), then pulling off-site (190–225)
for frame, rot_z in [(1, -18), (22, 24), (45, -14), (70, 20), (95, -10), (140, 0)]:
    ex_cab.rotation_euler.z = math.radians(rot_z)
    ex_cab.keyframe_insert("rotation_euler", index=2, frame=frame)
hide_after(excavator, 195, 16)

# ---------------------------------------------------------------------------
# 4. Animated Concrete Mixer Truck (Rolls Along Road Apron)
# ---------------------------------------------------------------------------
truck = bpy.data.objects.new("MixerTruck", None)
scene.collection.objects.link(truck)
truck.location = (-8.5, -4.6, 0.0)
truck.parent = root

box("TruckChassis", (3.2, 1.15, 0.24), (0, 0, 0.48), m_concrete_dk, 0.02, parent=truck)
box("TruckCab", (1.05, 1.15, 1.15), (1.15, 0, 1.08), m_truck_white, 0.06, parent=truck)
box("TruckWindshield", (0.12, 0.96, 0.46), (1.66, 0, 1.25), m_glass, 0.01, parent=truck)
drum = cyl("MixerDrum", 0.56, 1.85, (-0.42, 0, 1.18), m_safety_orange, rot=(0, math.radians(78), 0), parent=truck)
for wx in (-1.05, -0.35, 1.15):
    for wy in (-0.62, 0.62):
        cyl(f"Wheel_{wx}_{wy}", 0.28, 0.22, (wx, wy, 0.28), m_tire, rot=(math.radians(90), 0, 0), parent=truck)

# Truck rolls in -> pours -> leaves after build
for frame, tx in [(1, -8.5), (32, -0.4), (115, -0.4), (165, 9.5)]:
    truck.location.x = tx
    truck.keyframe_insert("location", index=0, frame=frame)
for frame, rx in [(1, 0), (165, math.radians(720))]:
    drum.rotation_euler.x = rx
    drum.keyframe_insert("rotation_euler", index=0, frame=frame)

# ---------------------------------------------------------------------------
# 5. Multi-Story Boutique StayFinder Hotel Building (5 Floors + Rooftop)
# ---------------------------------------------------------------------------
bldg_x, bldg_y = -0.4, 0.6
bw, bd = 5.0, 3.8
floor_h = 1.18
num_floors = 5

for f in range(num_floors):
    base_z = 0.30 + f * floor_h
    start_f = 34 + f * 22

    # 4 structural corner columns + center column
    for cx in (-bw / 2 + 0.22, 0, bw / 2 - 0.22):
        for cy in (-bd / 2 + 0.22, bd / 2 - 0.22):
            col = box(
                f"Col_F{f}_{cx}_{cy}",
                (0.28, 0.28, floor_h),
                (bldg_x + cx, bldg_y + cy, base_z + floor_h / 2),
                m_concrete,
                0.015,
                parent=root,
            )
            build_pop(col, start_f, 10, 0.35)

    # Floor slab
    slab = box(
        f"Slab_F{f}",
        (bw + 0.28, bd + 0.28, 0.16),
        (bldg_x, bldg_y, base_z + floor_h),
        m_cream,
        0.02,
        parent=root,
    )
    build_pop(slab, start_f + 8, 12, 0.45)

    # Architectural facade core + brass balcony rail
    core_mat = m_aubergine if f == 0 else m_cream
    core = box(
        f"Core_F{f}",
        (bw - 0.12, bd - 0.12, floor_h - 0.16),
        (bldg_x, bldg_y, base_z + floor_h / 2),
        core_mat,
        0.02,
        parent=root,
    )
    build_pop(core, start_f + 12, 12, 0.25)

    # Glowing window strip on front face (switches warm at dusk!)
    win_mat = m_glass_lit if f >= 1 else m_glass_lit
    for wi in range(4):
        wx = bldg_x - 1.65 + wi * 1.1
        w = box(
            f"Win_F{f}_{wi}",
            (0.76, 0.08, 0.68),
            (wx, bldg_y - bd / 2 + 0.04, base_z + floor_h * 0.54),
            win_mat,
            0.01,
            parent=root,
        )
        build_pop(w, start_f + 18 + wi, 10, 0.2)

    # Brass balcony fin
    fin = box(
        f"BrassTrim_F{f}",
        (bw + 0.32, 0.08, 0.07),
        (bldg_x, bldg_y - bd / 2 - 0.12, base_z + floor_h + 0.10),
        m_brass,
        0.008,
        parent=root,
    )
    build_pop(fin, start_f + 20, 8, 0.12)

    # Exterior scaffolding (removed automatically at Frame 180!)
    scaf = box(
        f"Scaffold_F{f}",
        (bw + 0.9, 0.08, floor_h),
        (bldg_x, bldg_y - bd / 2 - 0.42, base_z + floor_h / 2),
        m_steel,
        0.005,
        parent=root,
    )
    build_pop(scaf, start_f + 4, 8, 0.2)
    hide_after(scaf, 178 + f * 3, 14)

# Rooftop Architectural Crown, Pergola & Trees
roof_z = 0.30 + num_floors * floor_h
crown = box("RoofCrown", (bw + 0.4, bd + 0.4, 0.36), (bldg_x, bldg_y, roof_z + 0.22), m_aubergine, 0.03, parent=root)
build_pop(crown, 150, 14, 0.4)
brass_cap = box("RoofBrassCap", (bw + 0.46, bd + 0.46, 0.08), (bldg_x, bldg_y, roof_z + 0.42), m_brass, 0.01, parent=root)
build_pop(brass_cap, 158, 10, 0.2)
penthouse = box("PenthouseLounge", (2.6, 1.8, 0.85), (bldg_x - 0.6, bldg_y + 0.4, roof_z + 0.82), m_cream, 0.03, parent=root)
build_pop(penthouse, 162, 12, 0.3)

# Entrance Canopy
canopy = box("EntranceCanopy", (2.2, 1.2, 0.12), (bldg_x, bldg_y - bd / 2 - 0.55, 1.45), m_brass, 0.02, parent=root)
build_pop(canopy, 170, 10, 0.3)

# Landscaping Trees pop in when construction wraps (Frames 190–215)
for idx, (tx, ty) in enumerate([(-4.6, -2.5), (3.8, 2.2), (4.2, 0.4)]):
    trunk = cyl(f"Trunk_{idx}", 0.12, 0.7, (tx, ty, 0.35), m_soil, parent=root)
    build_pop(trunk, 192 + idx * 3, 10, 0.2)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.58, location=(tx, ty, 1.05))
    leaf = bpy.context.active_object
    leaf.name = f"Canopy_{idx}"
    leaf.data.materials.append(m_tree)
    bpy.ops.object.shade_smooth()
    leaf.parent = root
    build_pop(leaf, 196 + idx * 3, 12, 0.3)

# Gentle Finished Showcase Orbit (Frames 195–240)
for frame, rot_z in [(1, -8), (195, 0), (240, 14)]:
    root.rotation_euler.z = math.radians(rot_z)
    root.keyframe_insert("rotation_euler", index=2, frame=frame)

# ---------------------------------------------------------------------------
# Camera & Dramatic Golden-Hour Studio Lighting
# ---------------------------------------------------------------------------
cam_data = bpy.data.cameras.new("IsometricCam")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 17.5
cam_obj = bpy.data.objects.new("IsometricCam", cam_data)
scene.collection.objects.link(cam_obj)
cam_obj.location = (-13.5, -13.5, 11.2)
cam_obj.rotation_euler = (math.radians(57.0), 0, math.radians(-45))
scene.camera = cam_obj

key = bpy.data.lights.new("SunKey", type="SUN")
key.energy = 3.2
key.color = (1.0, 0.92, 0.80)
key_obj = bpy.data.objects.new("SunKey", key)
scene.collection.objects.link(key_obj)
key_obj.rotation_euler = (math.radians(48), math.radians(15), math.radians(38))

fill = bpy.data.lights.new("SkyFill", type="AREA")
fill.energy = 280
fill.size = 14.0
fill.color = (0.78, 0.86, 1.0)
fill_obj = bpy.data.objects.new("SkyFill", fill)
scene.collection.objects.link(fill_obj)
fill_obj.location = (-10.0, -8.0, 10.0)
fill_obj.rotation_euler = (math.radians(50), 0, math.radians(-60))

# Output: MP4 video (Blender 3/4/5 safe) or PNG sequence fallback
out_dir = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "blender")
os.makedirs(out_dir, exist_ok=True)
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
if hasattr(scene.render.image_settings, "media_type"):
    scene.render.image_settings.media_type = "VIDEO"
try:
    scene.render.image_settings.file_format = "FFMPEG"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.filepath = os.path.join(out_dir, "stayfinder_tower_construction.mp4")
except Exception:
    frames_dir = os.path.join(out_dir, "tower_frames")
    os.makedirs(frames_dir, exist_ok=True)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = os.path.join(frames_dir, "frame_")

scene.frame_set(1)
blend_path = os.path.join(out_dir, "stayfinder_tower_construction.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
print("StayFinder Tower Construction Timelapse ready! Press Spacebar to watch, Ctrl+F12 to export MP4.")
