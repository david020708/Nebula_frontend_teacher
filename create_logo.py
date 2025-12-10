#!/usr/bin/env python3
"""
Nebula Logo Generator (text version)
Creates an icns icon resembling the provided Nebula wordmark
with rounded, Mac-style corners and gradient background.
"""

from PIL import Image, ImageDraw, ImageFont
import os
import shutil
import subprocess
import tempfile

PRIMARY_BLUE = "#3498DB"
LIGHT_BLUE = "#87CEEB"
DARK_BLUE = "#2980B9"
TEXT_COLOR = (255, 255, 255, 255)


def hex_to_rgb(color: str):
    color = color.lstrip('#')
    return tuple(int(color[i:i+2], 16) for i in (0, 2, 4))


def draw_gradient_background(size, corner_radius):
    width, height = size
    base = Image.new('RGBA', size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(base)
    top_rgb = hex_to_rgb(LIGHT_BLUE)
    bottom_rgb = hex_to_rgb(PRIMARY_BLUE)
    for y in range(height):
        factor = y / max(height - 1, 1)
        r = int(top_rgb[0] * (1 - factor) + bottom_rgb[0] * factor)
        g = int(top_rgb[1] * (1 - factor) + bottom_rgb[1] * factor)
        b = int(top_rgb[2] * (1 - factor) + bottom_rgb[2] * factor)
        draw.line([(0, y), (width, y)], fill=(r, g, b, 255))
    mask = Image.new('L', size, 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle([(0, 0), (width, height)], radius=corner_radius, fill=255)
    base.putalpha(mask)
    return base


def add_text(base_img):
    width, height = base_img.size
    draw = ImageDraw.Draw(base_img)
    font_size = int(height * 0.45)
    font = None
    font_paths = [
        "/System/Library/Fonts/Supplemental/SF-Pro-Display-Italic.otf",
        "/System/Library/Fonts/Supplemental/SF-Pro-Text-Italic.otf",
        "/System/Library/Fonts/Supplemental/SFNSDisplay.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/Library/Fonts/Arial Italic.ttf",
        "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    ]
    for path in font_paths:
        try:
            font = ImageFont.truetype(path, font_size)
            break
        except Exception:
            continue
    if font is None:
        font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Unicode.ttf", max(font_size, 1))
    text = "Nebula"
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    x = (width - text_width) // 2
    y = (height - text_height) // 2 - bbox[1]
    shadow_offset = max(2, width // 200)
    draw.text((x + shadow_offset, y + shadow_offset), text, fill=(0, 0, 0, 80), font=font)
    draw.text((x, y), text, fill=TEXT_COLOR, font=font)
    return base_img


def create_logo(size):
    corner_radius = int(min(size) * 0.22)
    img = draw_gradient_background(size, corner_radius)
    img = add_text(img)
    # subtle inner shadow for depth
    shadow = Image.new('RGBA', size, (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow)
    shadow_draw.rounded_rectangle(
        [(5, 5), (size[0]-1, size[1]-1)],
        radius=corner_radius,
        outline=(255, 255, 255, 30),
        width=4
    )
    img = Image.alpha_composite(img, shadow)
    return img


def create_iconset(temp_dir, output_icns, master_img):
    iconset = os.path.join(temp_dir, "Nebula.iconset")
    os.makedirs(iconset, exist_ok=True)
    sizes = [
        (16, "icon_16x16.png"),
        (32, "icon_16x16@2x.png"),
        (32, "icon_32x32.png"),
        (64, "icon_32x32@2x.png"),
        (128, "icon_128x128.png"),
        (256, "icon_128x128@2x.png"),
        (256, "icon_256x256.png"),
        (512, "icon_256x256@2x.png"),
        (512, "icon_512x512.png"),
        (1024, "icon_512x512@2x.png"),
        (1024, "icon_1024x1024.png"),
    ]
    print("Generated iconset files:")
    for size, filename in sizes:
        img = master_img.resize((size, size), Image.LANCZOS)
        path = os.path.join(iconset, filename)
        img.save(path, "PNG")
        print(f" - {filename}: {size}x{size}px, {os.path.getsize(path)} bytes")
    subprocess.run(["iconutil", "-c", "icns", iconset, "-o", output_icns], check=True)


def main():
    print("Creating Nebula icon...")
    with tempfile.TemporaryDirectory() as tmp:
        preview = create_logo((1024, 1024))
        preview_path = os.path.join(os.getcwd(), "logo_preview.png")
        preview.resize((512, 512), Image.LANCZOS).save(preview_path, "PNG")
        output_icns = os.path.join(os.getcwd(), "icon.icns")
        create_iconset(tmp, output_icns, preview)
        print(f"Saved preview to {preview_path}")
        print(f"Saved icon to {output_icns}")


if __name__ == "__main__":
    main()
