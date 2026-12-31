"""
StayFinder Isometric Room Hero — 24-frame Transparent WebP Loop Renderer
Uses existing stayfinder_room_hero.blend and exports compact RGBA WebP frames
into apps/mobile/assets/hero_room_frames/frame_00.webp .. frame_23.webp
"""

import os
import bpy

blend_path = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "blender", "stayfinder_room_hero.blend")
out_dir = os.path.join("c:", os.sep, "ds", "civic", "stayfinder", "apps", "mobile", "assets", "hero_room_frames")
os.makedirs(out_dir, exist_ok=True)

bpy.ops.wm.open_mainfile(filepath=blend_path)
scene = bpy.context.scene

# Lightweight, crisp Cycles settings for mobile hero (transparent RGBA WebP)
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.render.resolution_x = 400
scene.render.resolution_y = 400
scene.render.resolution_percentage = 100
scene.render.film_transparent = True

img_settings = scene.render.image_settings
if hasattr(img_settings, "media_type"):
    img_settings.media_type = "IMAGE"
img_settings.file_format = "WEBP"
img_settings.color_mode = "RGBA"
img_settings.quality = 78

total_out = 24
f_start = scene.frame_start
f_end = scene.frame_end
step = (f_end - f_start) / float(total_out)

for i in range(total_out):
    frame_num = int(round(f_start + i * step))
    scene.frame_set(frame_num)
    scene.render.filepath = os.path.join(out_dir, f"frame_{i:02d}.webp")
    bpy.ops.render.render(write_still=True)
    print(f"Rendered hero frame {i:02d}/{total_out - 1} (src frame {frame_num})")

print("DONE rendering 24 isometric room hero WebP frames ->", out_dir)
