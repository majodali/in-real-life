"""Turn the landing page's original photographs into the files it serves.

Originals live in src/landing-test/images/ and never deploy; the page
serves the small WebP files this writes to src/landing-test/photos/.
Every photograph is cropped to 3:2, toned to sit with the linen palette,
resized and lightly sharpened, the same way each time it runs. The
sources, credits and terms are in design/landing-red-bag-2026-12.md
section 4.

    python3 infrastructure/scripts/landing-photos.py            # every original present
    python3 infrastructure/scripts/landing-photos.py bag hello  # only these
    python3 infrastructure/scripts/landing-photos.py --from <folder>

Needs Pillow and numpy (pip install pillow numpy). Run by hand when a
photograph changes, and commit what it writes: deploys do not run it.
"""
import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

PAGE = Path(__file__).resolve().parents[2] / 'src' / 'landing-test'
SMALL = (900, 72)   # width in pixels, WebP quality
# The two opening pictures are the largest on the page, so sharp screens
# get a second size. A second size for all eleven would break the 700 KB
# budget (docs/design-spec.md section 9).
WIDE = {'bag': (1400, 60), 'hello': (1400, 60)}

# left, top, right: the crop, as fractions of the original. The height
#   follows from 3:2, and the width narrows if there is not enough of it.
# exposure: multiplies brightness. tint: olive in the shadows, 0 to 1.
# saturation and warmth: 1 and 0 leave the photograph as it is.
#             left top right exposure tint saturation warmth
PHOTOS = {
    'bag':     (0,   0, 1,   1.10, 1.0, .94, 0),
    'hello':   (0,   0, 1,   1.10, 1.0, .94, 0),
    'hikers':  (0,   0, 1,   1.00, 0.6, .93, 0),
    'coffee':  (0,   0, 1,   1.05, 0.4, .94, 0),
    'talk':    (0,   0, 1,   1.12, 1.0, .94, 0),
    'garden':  (0,   0, 1,   1.02, 0.5, .94, 0),
    'dessert': (0,   0, 1,   1.03, 0.6, .95, .006),
    'friends': (.10, 0, .90, 1.04, 0.6, .98, .012),
    'run':     (0,   0, 1,   1.10, 1.0, .94, 0),
    'after':   (0,   0, 1,   1.08, 1.0, .94, 0),
    'table':   (0,   0, 1,   1.12, 1.0, .94, 0),
}


def crop(image, left, top, right):
    width, height = image.size
    w = (right - left) * width
    h = min(w * 2 / 3, height * (1 - top))
    w = h * 3 / 2
    return image.crop((round(left * width), round(top * height),
                       round(left * width + w), round(top * height + h)))


def tone(image, exposure, tint, saturation, warmth):
    a = np.clip(np.asarray(image).astype(np.float32) / 255 * exposure, 0, 1)
    light = (a * [.299, .587, .114]).sum(2, keepdims=True)
    a = light + (a - light) * saturation
    a = (a + (1 - light) ** 3 * tint * np.array([.012, .022, -.012])
         + light ** 3 * np.array([.006, 0, -.022]) + np.array([warmth, 0, -warmth]))
    return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))


def original(folder, name):
    found = [p for p in sorted(folder.glob(f'{name}.*'))
             if p.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff')]
    if len(found) > 1:
        sys.exit(f'{name}: more than one original: {", ".join(p.name for p in found)}')
    return found[0] if found else None


def main():
    parser = argparse.ArgumentParser(description='Crop, tone and resize the landing photographs.')
    parser.add_argument('names', nargs='*', metavar='name', help='only these (default: all)')
    parser.add_argument('--from', dest='folder', type=Path, default=PAGE / 'images')
    args = parser.parse_args()
    unknown = [n for n in args.names if n not in PHOTOS]
    if unknown:
        sys.exit(f'Not a photograph on the page: {", ".join(unknown)}. Known: {", ".join(PHOTOS)}')

    out = PAGE / 'photos'
    out.mkdir(exist_ok=True)
    missing = []
    for name in args.names or PHOTOS:
        source = original(args.folder, name)
        if not source:
            missing.append(name)
            continue
        left, top, right, *look = PHOTOS[name]
        image = crop(ImageOps.exif_transpose(Image.open(source)).convert('RGB'), left, top, right)
        if image.width < SMALL[0]:
            print(f'{name}: only {image.width}px wide after the crop, so it will look soft')
        for width, quality in filter(None, (SMALL, WIDE.get(name))):
            if width != SMALL[0] and image.width < width:
                print(f'{name}: only {image.width}px wide after the crop, so no {width} size')
                continue
            photo = tone(image.resize((width, round(width * 2 / 3)), Image.LANCZOS), *look)
            photo = photo.filter(ImageFilter.UnsharpMask(1.1, 40, 2))
            path = out / f'{name}-{width}.webp'
            photo.save(path, quality=quality, method=6)
            print(f'{path.name}: {path.stat().st_size / 1024:.0f} KB')
    if missing:
        print(f'No original in {args.folder}: {", ".join(missing)}')


if __name__ == '__main__':
    main()
