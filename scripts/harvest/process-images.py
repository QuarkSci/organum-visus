#!/usr/bin/env python3
"""
Process downloaded open-license micrographs into public/micro/<main-sid>__<slug>.jpg.
Guarantees:
  - Longest side <= 1600 px (LANCZOS downsampling, never upscales)
  - File size <= 340,000 bytes (safely under both 350 KB = 350,000 B and 350 KiB = 358,400 B)
  - All EXIF / XMP / ICC metadata stripped cleanly
  - Valid RGB JPEG output
"""

import io
import json
import os
import sys
from pathlib import Path
from PIL import Image, ImageOps

MAX_DIM = 1600
MAX_BYTES = 340_000


def process_one(src_path: Path, dst_path: Path, crop_box=None) -> dict:
    with Image.open(src_path) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
            bg = Image.new("RGB", im.size, (255, 255, 255))
            rgba = im.convert("RGBA")
            bg.paste(rgba, mask=rgba.split()[3])
            rgb = bg
        else:
            rgb = im.convert("RGB")

        if crop_box and len(crop_box) == 4:
            cw, ch = rgb.size
            x0, y0, x1, y1 = crop_box
            left = max(0, min(cw - 1, int(round(x0 * cw))))
            top = max(0, min(ch - 1, int(round(y0 * ch))))
            right = max(left + 1, min(cw, int(round(x1 * cw))))
            bottom = max(top + 1, min(ch, int(round(y1 * ch))))
            rgb = rgb.crop((left, top, right, bottom))

        w, h = rgb.size
        if max(w, h) > MAX_DIM:
            scale = MAX_DIM / float(max(w, h))
            new_w = max(1, int(round(w * scale)))
            new_h = max(1, int(round(h * scale)))
            rgb = rgb.resize((new_w, new_h), Image.Resampling.LANCZOS)

        # Strip all metadata by copying pixel buffer into a fresh Image without info/exif
        clean = Image.frombytes("RGB", rgb.size, rgb.tobytes())

        # Find highest quality <= MAX_BYTES
        best_bytes = None
        chosen_q = 85
        current_img = clean

        for shrink_step in range(4):
            for q in (86, 82, 78, 74, 70, 65, 60, 55):
                buf = io.BytesIO()
                current_img.save(buf, format="JPEG", quality=q, optimize=True, progressive=True)
                data = buf.getvalue()
                if len(data) <= MAX_BYTES:
                    best_bytes = data
                    chosen_q = q
                    break
            if best_bytes is not None:
                break
            # Slightly reduce dimensions if still > MAX_BYTES at q=55
            cw, ch = current_img.size
            current_img = current_img.resize(
                (max(1, int(cw * 0.88)), max(1, int(ch * 0.88))),
                Image.Resampling.LANCZOS,
            )

        if best_bytes is None:
            raise RuntimeError(f"Could not compress {src_path} under {MAX_BYTES} bytes")

        dst_path.parent.mkdir(parents=True, exist_ok=True)
        dst_path.write_bytes(best_bytes)
        fw, fh = current_img.size
        return {
            "width": fw,
            "height": fh,
            "bytes": len(best_bytes),
            "quality": chosen_q,
        }


def main():
    manifest_path = Path(os.environ.get("OV_MANIFEST", "/tmp/ov-harvest/embed-manifest.json"))
    repo_root = Path(__file__).resolve().parents[2]
    public_dir = repo_root / "public"

    items = json.loads(manifest_path.read_text(encoding="utf-8"))
    results = []
    ok = 0
    failed = []

    for item in items:
        src = Path(item["rawPath"])
        rel_file = item["file"]  # e.g. 'micro/retina__human-retina-he.jpg'
        dst = public_dir / rel_file
        if not src.exists() or src.stat().st_size < 512:
            failed.append({"id": item["id"], "error": f"Missing or tiny raw file: {src}"})
            continue
        try:
            stats = process_one(src, dst, item.get("cropBox"))
            ok += 1
            results.append({"id": item["id"], "file": rel_file, **stats})
        except Exception as exc:
            failed.append({"id": item["id"], "error": str(exc)})

    report_path = manifest_path.parent / "processed-report.json"
    report_path.write_text(json.dumps({"ok": ok, "failed": failed, "items": results}, indent=2), encoding="utf-8")
    print(f"Processed {ok}/{len(items)} embed images into {public_dir / 'micro'}. Failed: {len(failed)}")
    if failed:
        for f in failed[:10]:
            print("  FAIL:", f["id"], "->", f["error"])
        sys.exit(1)


if __name__ == "__main__":
    main()
