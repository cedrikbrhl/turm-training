# Turm-Training App-Icon: Verlauf Orange -> Pink, weißer Turm (Klimmzugstange, Dip-Griffe, Rückenpolster).
from PIL import Image, ImageDraw, ImageFilter
import sys, os

S = 1024
def lerp(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
ORANGE, PINK = (247, 112, 18), (234, 44, 116)

def icon(full_bleed=True):
    img = Image.new('RGB', (S, S))
    px = img.load()
    for y in range(S):
        for x in range(S):
            t = min(1, max(0, (x * 0.45 + y * 0.9) / (S * 1.35)))
            px[x, y] = lerp(ORANGE, PINK, t)
    # weicher Lichtfleck oben rechts
    glow = Image.new('L', (S, S), 0)
    ImageDraw.Draw(glow).ellipse((S * 0.45, -S * 0.35, S * 1.35, S * 0.55), fill=45)
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    img = Image.composite(Image.new('RGB', (S, S), (255, 255, 255)), img, glow)

    # Turm (in 1024er-Koordinaten); Schatten zuerst
    def tower(d, fill, dx=0, dy=0):
        w = 64  # Strichstärke
        L, R = 352 + dx, 672 + dx
        top, base = 262 + dy, 800 + dy
        r = w // 2
        def bar(x1, y1, x2, y2):
            d.rounded_rectangle((min(x1, x2) - r, min(y1, y2) - r, max(x1, x2) + r, max(y1, y2) + r), radius=r, fill=fill)
        bar(L, top, L, base)          # linker Pfosten
        bar(R, top, R, base)          # rechter Pfosten
        bar(L - 120, top, R + 120, top)  # Klimmzugstange, ragt über
        bar(L - 110, 470 + dy, L, 470 + dy)  # Dip-Griff links
        bar(R, 470 + dy, R + 110, 470 + dy)  # Dip-Griff rechts
        bar(L - 70, base, L + 70, base)  # Fuß links
        bar(R - 70, base, R + 70, base)  # Fuß rechts
    shadow = Image.new('L', (S, S), 0)
    tower(ImageDraw.Draw(shadow), 90, dx=0, dy=22)
    shadow = shadow.filter(ImageFilter.GaussianBlur(26))
    img = Image.composite(Image.new('RGB', (S, S), (150, 20, 60)), img, shadow)
    d = ImageDraw.Draw(img)
    tower(d, (255, 255, 255))
    # Strichliste im Turm: drei Striche und ein Querstrich in Weiß halbtransparent
    tally = Image.new('L', (S, S), 0)
    td = ImageDraw.Draw(tally)
    for x in (437, 487, 537, 587):
        td.rounded_rectangle((x - 17, 585, x + 17, 745), radius=17, fill=255)
    td.line((404, 720, 620, 604), fill=255, width=34)
    for cx, cy in ((404, 720), (620, 604)):
        td.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill=255)
    tally = tally.point(lambda v: v * 0.9)
    img = Image.composite(Image.new('RGB', (S, S), (255, 255, 255)), img, tally)
    return img

out = sys.argv[1]
img = icon()
for size, name in ((512, 'icon-512.png'), (180, 'icon-180.png'), (64, 'favicon.png')):
    img.resize((size, size), Image.LANCZOS).save(os.path.join(out, name), optimize=True)
img.resize((1024, 1024)).save(os.path.join(out, 'icon-1024-vorschau.png'))
