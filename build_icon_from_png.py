#!/usr/bin/env python3
"""Crop a PNG to a centered square and emit a macOS iconset."""
import argparse
import os
import shutil
from pathlib import Path
from PIL import Image

SIZES = [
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
]

def main():
    parser = argparse.ArgumentParser(description="Generate iconset from PNG")
    parser.add_argument("source", help="Path to PNG image")
    parser.add_argument("--iconset", default="_generated.iconset", help="Output iconset directory")
    args = parser.parse_args()

    src_path = Path(args.source).expanduser().resolve()
    if not src_path.exists():
        raise SystemExit(f"Source image not found: {src_path}")

    base_img = Image.open(src_path).convert("RGBA")
    width, height = base_img.size
    square_size = min(width, height)
    left = (width - square_size) // 2
    top = (height - square_size) // 2
    right = left + square_size
    bottom = top + square_size
    cropped = base_img.crop((left, top, right, bottom))
    master = cropped.resize((1024, 1024), Image.LANCZOS)

    iconset_path = Path(args.iconset)
    if iconset_path.exists():
        shutil.rmtree(iconset_path)
    iconset_path.mkdir(parents=True, exist_ok=True)

    for size, name in SIZES:
        target = master.resize((size, size), Image.LANCZOS)
        target.save(iconset_path / name, "PNG")
        print(f"saved {name} ({size}x{size})")

    print(f"Iconset generated at {iconset_path}")

if __name__ == "__main__":
    main()
