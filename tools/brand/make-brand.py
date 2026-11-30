"""Builds the Dyce brand assets from the uploaded logo (the dice-in-a-speech-bubble on orange)."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
import json

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "assets" / "brand"
SRC = OUT / "source" / "dyce-logo.webp"  # the supplied artwork (2000x2000)
OUT.mkdir(parents=True, exist_ok=True)

img = Image.open(SRC).convert("RGB")
w, h = img.size

# Background orange: median of the four corner patches.
patches = []
for (x, y) in [(0, 0), (w - 60, 0), (0, h - 60), (w - 60, h - 60)]:
    patches += list(img.crop((x, y, x + 60, y + 60)).get_flattened_data() if hasattr(img, "get_flattened_data") else img.crop((x, y, x + 60, y + 60)).getdata())
patches.sort()
bg = patches[len(patches) // 2]
hex_bg = "#%02X%02X%02X" % bg

# ---- the dice cut out of the orange ---------------------------------------------------------------------------
# White pixels have high green AND blue; the orange field and its shadow have low ones; the pips are black.
r, g, b = img.split()
low = ImageChops.darker(g, b)                      # min(g, b)
white = low.point(lambda v: 255 if v > 110 else 0)   # the dice body (pips are holes in it)

# Fill the pips: flood the outside from a corner, everything not outside is the shape.
outside = white.copy()
ImageDraw.floodfill(outside, (0, 0), 128)
shape = outside.point(lambda v: 0 if v == 128 else 255)   # body + pips
shape = shape.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))  # drop specks
alpha = shape.filter(ImageFilter.GaussianBlur(1.6))        # soft, anti-aliased edge

cutout = img.copy().convert("RGBA")
cutout.putalpha(alpha)
bbox = alpha.point(lambda v: 255 if v > 8 else 0).getbbox()
dice = cutout.crop(bbox)
print("dice bbox", bbox, "background", hex_bg)


def place(canvas_px, dice_fraction, bgcolor=None):
    """The dice centred on a square canvas, its longer side `dice_fraction` of the canvas."""
    scale = canvas_px * dice_fraction / max(dice.size)
    d = dice.resize((round(dice.size[0] * scale), round(dice.size[1] * scale)), Image.LANCZOS)
    canvas = Image.new("RGBA", (canvas_px, canvas_px), (0, 0, 0, 0) if bgcolor is None else bgcolor + (255,))
    canvas.alpha_composite(d, ((canvas_px - d.size[0]) // 2, (canvas_px - d.size[1]) // 2))
    return canvas


# 1) App icon: 1024 square, full bleed on the brand orange, no transparency (App Store / Play).
place(1024, 0.62, bg).convert("RGB").save(OUT / "icon.png")

# 2) Android adaptive icon foreground: transparent, the dice inside the central safe zone (the system draws the
#    background colour behind it and masks the corners to a circle, squircle or square).
place(1024, 0.50).save(OUT / "adaptive-icon.png")

# 3) Splash: the dice alone on transparent; the splash screen paints the brand colour behind it.
place(1024, 0.80).save(OUT / "splash.png")

# 4) Favicon and the in-app mark.
place(96, 0.78, bg).convert("RGB").save(OUT / "favicon.png")
place(512, 0.80).save(OUT / "logo.png")

# 5) Android notification icon: white silhouette (the pips cut out) on transparent; Android only uses the alpha.
body = Image.new("L", img.size, 0)
body.paste(white.filter(ImageFilter.GaussianBlur(1.0)), (0, 0))
body_cut = Image.new("RGBA", img.size, (255, 255, 255, 0))
body_cut.putalpha(ImageChops.multiply(body, shape))
nb = body_cut.crop(bbox)
scale = 96 * 0.86 / max(nb.size)
nb = nb.resize((round(nb.size[0] * scale), round(nb.size[1] * scale)), Image.LANCZOS)
notif = Image.new("RGBA", (96, 96), (255, 255, 255, 0))
white_layer = Image.new("RGBA", nb.size, (255, 255, 255, 255))
white_layer.putalpha(nb.getchannel("A"))
notif.alpha_composite(white_layer, ((96 - nb.size[0]) // 2, (96 - nb.size[1]) // 2))
notif.save(OUT / "notification-icon.png")

json.dump({"background": hex_bg}, open(OUT / "brand.json", "w"))
print("written:", sorted(p.name for p in OUT.iterdir()))
