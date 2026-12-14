"""Make the small product-card copies of the catalogue photos.

client/public/product_images/<productId>_<hash>.webp are 640px wide.
This writes client/public/product_images/thumbs/<same name>.webp, 400px wide, same aspect ratio.

Why 400px: on phones a product card's photo is 128-152 CSS px wide and the screens are
2.6x-3x dense, so the photo needs about 384-426 real pixels. 400px is also what the old
catalogue's `_th` files were, so cards look as sharp as before. At quality 75 the files are
about 20 KB each (the 640px copies are about 52 KB).

Needs Python 3 with Pillow (pip install Pillow). Run from anywhere:
    python client/scripts/make-product-thumbs.py          # make missing or outdated thumbs
    python client/scripts/make-product-thumbs.py --check  # only report; exit 1 if anything is missing
"""
import os
import sys

from PIL import Image

WIDTH = 400
QUALITY = 75
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "public", "product_images")
OUT = os.path.join(SRC, "thumbs")


def main():
    check_only = "--check" in sys.argv[1:]
    os.makedirs(OUT, exist_ok=True)
    sources = sorted(n for n in os.listdir(SRC) if n.endswith(".webp"))
    made = skipped = 0
    missing = []
    for name in sources:
        src = os.path.join(SRC, name)
        dst = os.path.join(OUT, name)
        if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            skipped += 1
            continue
        if check_only:
            missing.append(name)
            continue
        with Image.open(src) as im:
            im = im.convert("RGB")
            if im.width > WIDTH:
                im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
            im.save(dst, "WEBP", quality=QUALITY, method=6)
        made += 1
    orphans = sorted(set(n for n in os.listdir(OUT) if n.endswith(".webp")) - set(sources))
    print(f"photos {len(sources)}, thumbs made {made}, already up to date {skipped}")
    if missing:
        print(f"missing or outdated thumbs: {len(missing)} (first: {', '.join(missing[:5])})")
    if orphans:
        print(f"thumbs with no photo (safe to delete): {len(orphans)} (first: {', '.join(orphans[:5])})")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
