"""Draws the two pictures other apps show for this site:

    assets/share.jpg              1200x630, shown when the link is shared
    assets/apple-touch-icon.png   180x180, shown when it is saved to a Home Screen

    python3 docs/share-image.py      (needs Pillow: pip install pillow)

Everything comes from the page: the portrait, the colours at the top of
style.css and the words in the hero. The page's two fonts are fetched from
Google Fonts while it runs, and aren't kept in the repo.
"""
import io
import re
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parent.parent / "assets"
PORTRAIT = Image.open(ASSETS / "AiProfilePic2Circles.webp").convert("RGBA")

# the light theme in style.css
BG, INK, INK_SOFT, LINE = "#faf9f6", "#12161a", "#5c6663", "#e4e6e1"
ACCENT, ACCENT_WASH = "#0f5d52", "#e9f1ee"


def font(family, weight, size):
    css = "https://fonts.googleapis.com/css2?family=%s:wght@%d" % (family.replace(" ", "+"), weight)
    url = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+\.ttf)\)", fetch(css).decode()).group(1)
    return ImageFont.truetype(io.BytesIO(fetch(url)), size)


def fetch(url):
    with urllib.request.urlopen(url, timeout=30) as reply:
        return reply.read()


def portrait(size):
    """The round picture as the hero shows it: on a disc of the accent wash."""
    big = Image.new("L", (size * 4, size * 4))
    ImageDraw.Draw(big).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    disc = Image.new("RGBA", (size, size), ACCENT_WASH)
    disc.alpha_composite(PORTRAIT.resize((size, size), Image.LANCZOS))
    disc.putalpha(big.resize((size, size), Image.LANCZOS))
    return disc


def spaced(draw, at, text, fnt, fill, gap):
    """One line with letter spacing, which Pillow can't do by itself."""
    x, y = at
    for letter in text:
        draw.text((x, y), letter, font=fnt, fill=fill, anchor="ls")
        x += fnt.getlength(letter) + gap


def share():
    card = Image.new("RGB", (1200, 630), BG)
    draw = ImageDraw.Draw(card)
    draw.rectangle((0, 618, 1200, 630), fill=ACCENT)
    draw.rectangle((84, 212, 132, 215), fill=ACCENT)
    spaced(draw, (152, 223), "HELLO, I'M", font("JetBrains Mono", 500, 25), ACCENT, 4.5)
    draw.text((80, 330), "Kane Tobey", font=font("Manrope", 800, 98), fill=INK, anchor="ls")
    mono = font("JetBrains Mono", 500, 25)
    draw.text((84, 392), "Information Technology Professional", font=mono, fill=INK_SOFT, anchor="ls")
    draw.line((84, 438, 640, 438), fill=LINE, width=2)
    draw.text((84, 482), "kanetobey-portfolio.netlify.app", font=mono, fill=ACCENT, anchor="ls")
    face = portrait(430)
    card.paste(face, (692, 94), face)
    card.save(ASSETS / "share.jpg", quality=88, optimize=True, progressive=True)


def touch_icon():
    icon = Image.new("RGB", (180, 180), ACCENT_WASH)
    face = portrait(180)
    icon.paste(face, (0, 0), face)
    icon.quantize(160, dither=Image.Dither.NONE).save(ASSETS / "apple-touch-icon.png", optimize=True)


share()
touch_icon()
