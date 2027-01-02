#!/usr/bin/env python3
"""
CHISTO. POWERRANGER v8.1 RECOOK
- Better crops: every plate gets a subject-aligned crop window (no more centered
  letterbox strips, no burned-in labels, TV close-up instead of full strip).
- Better layering: true 3-plane parallax rendered per frame at native 1080x1920.
  BG  = plate blurred + darkened, slow counter-drift (depth floor)
  MID = sharp subject card with feathered mask, opposite drift + push (depth mid)
  FG  = cutouts with baked drop shadow + typography with pop-in (depth top)
Beat map, audio windows and CTA identical to approved v8.
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
from pathlib import Path
import math, random, subprocess, os, sys, json
import numpy as np

SRC   = Path('/home/z/my-project/work/v8/chisto_v8_package/source/assets')
MP3_1 = '/home/z/my-project/upload/_hollywoodmovies_________dekho.mp3'
MP3_2 = '/home/z/my-project/upload/money4nothing.mp3'
OUT   = Path('/home/z/my-project/work/v8/output'); OUT.mkdir(exist_ok=True, parents=True)
W, H, FPS = 1080, 1920, 30
DUR = 23.8; FRAMES = round(DUR * FPS)
LIME = (222, 255, 1); WHITE = (246, 247, 239)
FONT_B = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def load(name):
    im = Image.open(SRC / name).convert('RGBA')
    # flatten onto a dark matte: kills garbage RGB stored under alpha holes
    base = Image.new('RGBA', im.size, (7, 11, 6, 255))
    base.alpha_composite(im)
    return base.convert('RGBA')
A = {n: load(n) for n in os.listdir(SRC) if n.endswith('.png')}

# ---- tight cutouts (trim transparent margins once) --------------------------
def tight(name):
    key = name.replace('.png', '-tight.png')
    if key in A: return A[key]
    im = A[name]
    bbox = im.getchannel('A').point(lambda x: 255 if x > 12 else 0).getbbox()
    t = im.crop(bbox) if bbox else im
    A[key] = t
    return t

# ---- QR (real destination, same as v8) --------------------------------------
import qrcode
qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_H,
                   box_size=12, border=3)
qr.add_data('https://t.me/oneBikePlsBot/desinfection'); qr.make(fit=True)
QR = qr.make_image(fill_color='#07100a', back_color='white').convert('RGBA') \
       .resize((390, 390), Image.Resampling.NEAREST)

# ---- helpers ----------------------------------------------------------------
def ease(x): return x * x * (3 - 2 * x)
def clamp01(x): return max(0.0, min(1.0, x))
def progress(t, a, b): return clamp01((t - a) / (b - a))

def cover(img, w, h):
    iw, ih = img.size
    s = max(w / iw, h / ih)
    im = img.resize((max(1, round(iw * s)), max(1, round(ih * s))), Image.Resampling.LANCZOS)
    x = (im.width - w) // 2; y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

def make_bg(plate, zoom=1.34, dark=0.40, sat=0.85, blur=26):
    """Depth-floor plane: blurred, darkened, oversized for parallax travel."""
    m = 150  # travel margin px per side
    buf = cover(plate, round((W + 2 * m) * zoom / 1.34), round((H + 2 * m) * zoom / 1.34))
    small = buf.resize((buf.width // 2, buf.height // 2), Image.Resampling.BILINEAR)
    small = small.filter(ImageFilter.GaussianBlur(blur))
    buf = small.resize((buf.width, buf.height), Image.Resampling.BILINEAR)
    buf = ImageEnhance.Color(buf).enhance(sat)
    buf = ImageEnhance.Brightness(buf).enhance(dark)
    return buf.convert('RGB'), m

def feather_mask(w, h, radius=52, feather=60, inset=0):
    m = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((inset, inset, w - 1 - inset, h - 1 - inset),
                        radius=radius, fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather))

def make_card(plate, win, card_w, cx, cy, buffer_scale=1.20,
              shadow=True, glow=False, bright=1.0, sat=1.0):
    """Depth-mid plane: sharp subject crop in a feathered card, stored oversized
    so each frame can re-crop with its own push/drift (parallax)."""
    x0, y0, x1, y1 = win
    px0 = round(plate.width * x0); py0 = round(plate.height * y0)
    px1 = round(plate.width * x1); py1 = round(plate.height * y1)
    crop = plate.crop((px0, py0, px1, py1))
    if bright != 1.0 or sat != 1.0:
        crop = ImageEnhance.Color(crop).enhance(sat)
        crop = ImageEnhance.Brightness(crop).enhance(bright)
    ar = crop.height / crop.width
    bw = round(card_w * buffer_scale); bh = round(bw * ar)
    buf = crop.resize((bw, bh), Image.Resampling.LANCZOS).convert('RGBA')
    mask = feather_mask(bw, bh, radius=64, feather=70)
    buf.putalpha(mask)
    if glow:
        g = Image.new('RGBA', (bw + 90, bh + 90), (0, 0, 0, 0))
        gd = ImageDraw.Draw(g)
        gd.rounded_rectangle((45, 45, bw + 44, bh + 44), radius=95, fill=(190, 255, 30, 110))
        g.putalpha(g.getchannel('A').filter(ImageFilter.GaussianBlur(48)))
        base = Image.new('RGBA', (bw + 90, bh + 90), (0, 0, 0, 0))
        base.alpha_composite(g)
        base.alpha_composite(buf, (45, 45))
        buf = base
        card_w = round(card_w * (bw + 90) / bw); ar = buf.height / buf.width
    if shadow:
        sh = Image.new('RGBA', buf.size, (0, 0, 0, 0))
        sh.paste((0, 0, 0, 150), (0, 0, buf.width, buf.height), buf.getchannel('A'))
        sh = sh.filter(ImageFilter.GaussianBlur(34))
        base = Image.new('RGBA', (buf.width, buf.height + 56), (0, 0, 0, 0))
        base.alpha_composite(sh, (0, 34))
        base.alpha_composite(buf, (0, 0))
        buf = base
        ar = buf.height / buf.width
    card_h = round(card_w * ar)
    return {'buf': buf, 'w': card_w, 'h': card_h, 'cx': cx, 'cy': cy,
            'bs': buffer_scale}

def card_frame(card, e, drift_x=0.0, drift_y=0.0):
    """Per-frame re-crop of the card buffer: push 1.00->1.12 + lateral drift."""
    z = 1.0 + 0.12 * e
    bw, bh = card['buf'].size
    cw, ch = round(bw / z), round(bh / z)
    fx = 0.5 + drift_x; fy = 0.5 + drift_y
    x0 = clamp01(fx) * (bw - cw); y0 = clamp01(fy) * (bh - ch)
    win = card['buf'].crop((round(x0), round(y0), round(x0) + cw, round(y0) + ch))
    return win.resize((card['w'], card['h']), Image.Resampling.BICUBIC)

def paste_card(canvas, card, frame):
    canvas.alpha_composite(frame,
        (round(card['cx'] - card['w'] / 2), round(card['cy'] - card['h'] / 2)))
    return canvas

def fit_size(s, size, stroke=6, max_w=980):
    d = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
    while size > 36:
        box = d.textbbox((0, 0), s, font=ImageFont.truetype(FONT_B, size), stroke_width=stroke)
        if box[2] - box[0] <= max_w: break
        size -= 2
    return size

def text_line(s, size, color, x, y, align='left', stroke_pad=14, max_w=None):
    if max_w is None:
        max_w = (W - x - 64) if align == 'left' else (W - 120)
    size = fit_size(s, size, max_w=max_w)
    f = ImageFont.truetype(FONT_B, size)
    tmp = Image.new('RGBA', (10, 10)); d = ImageDraw.Draw(tmp)
    box = d.textbbox((0, 0), s, font=f, stroke_width=6)
    tw, th = box[2] - box[0], box[3] - box[1]
    pad = stroke_pad + 10
    im = Image.new('RGBA', (tw + 2 * pad, th + 2 * pad), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ox, oy = pad - box[0], pad - box[1]
    d.text((ox + 5, oy + 7), s, font=f, fill=(0, 0, 0, 215),
           stroke_width=6, stroke_fill=(0, 0, 0, 190))
    d.text((ox, oy), s, font=f, fill=color, stroke_width=3,
           stroke_fill=(0, 0, 0, 130))
    if align == 'center': x = x - im.width // 2
    elif align == 'right': x = x - im.width
    return {'im': im, 'x': x, 'y': y}

def cutout_layer(im, target_w, shadow_blur=30, dy=26, opacity=90):
    c = im.copy()
    c.thumbnail((target_w, 10000), Image.Resampling.LANCZOS)
    if opacity < 255:
        c.putalpha(c.getchannel('A').point(lambda p: p * opacity // 255))
    sh = Image.new('RGBA', (c.width + 60, c.height + 60 + dy), (0, 0, 0, 0))
    sil = Image.new('RGBA', c.size, (0, 0, 0, 0))
    sil.paste((0, 0, 0, 165), (0, 0, c.width, c.height), c.getchannel('A'))
    sh.alpha_composite(sil.filter(ImageFilter.GaussianBlur(shadow_blur)), (30, 30 + dy))
    sh.alpha_composite(c, (30, 30))
    return sh

def vignette_table(strength=0.46):
    yy, xx = np.mgrid[0:H, 0:W]
    nx = (xx - W / 2) / (W / 2); ny = (yy - H / 2) / (H / 2)
    r = np.sqrt(nx * nx + ny * ny)
    v = np.clip(1 - strength * np.clip((r - .30) / .9, 0, 1) ** 1.55, .40, 1)
    return v.astype(np.float32)[:, :, None]

VIGN = vignette_table()
GRAINS = []
rng0 = np.random.default_rng(117)
for _ in range(10):
    GRAINS.append(rng0.integers(-3, 4, (H, W, 1), dtype=np.int16))

def finish(base_rgb, t, local_flash=0.0, particles=True, seed=117):
    im = base_rgb
    if particles:
        d = ImageDraw.Draw(im, 'RGBA')
        for i in range(30):
            x = (i * 173 + int(t * 42 * (1 + i % 3))) % W
            y = (i * 277 - int(t * 66 * (1 + i % 4))) % H
            r = 1 + (i % 3)
            a = int(18 + 22 * (.5 + .5 * math.sin(t * 2 + i)))
            d.ellipse((x - r, y - r, x + r, y + r), fill=(205, 255, 35, a))
    if local_flash > 0:
        ov = Image.new('RGBA', (W, H), (225, 255, 140, int(180 * local_flash)))
        im = Image.alpha_composite(im.convert('RGBA'), ov)
    arr = np.asarray(im.convert('RGB')).astype(np.int16)
    arr = np.clip(arr * VIGN + GRAINS[int(t * FPS) % 10], 0, 255).astype(np.uint8)
    return Image.fromarray(arr)

# ---- shot design (v8 beat map, v8.1 crops/layering) --------------------------
# win = (x0,y0,x1,y1) fractions of plate -> subject-aligned crop
shots = [
 dict(t0=0.00, t1=3.05, key='family',   l1='ОН УЖЕ',       l2='ДОМА.'),
 dict(t0=3.05, t1=5.75, key='tv',       l1='И У НЕГО',     l2='ЕСТЬ ПЛАНЫ.'),
 dict(t0=5.75, t1=8.35, key='reaction', l1='МЫ НЕ',        l2='ПРИГЛАШАЛИ.'),
 dict(t0=8.35, t1=11.15,key='tenant',   l1='ДВА ТАРАКАНА?',l2='ЭТО УЖЕ КОЛОНИЯ.'),
 dict(t0=11.15,t1=13.95,key='hold',     l1='ПОРА',         l2='МЕНЯТЬ ПРАВИЛА.'),
 dict(t0=13.95,t1=17.05,key='hero',     l1='ЧИСТО.',       l2=''),
 dict(t0=17.05,t1=18.05,key='insects',  l1='НАСЕКОМЫЕ',    l2=''),
 dict(t0=18.05,t1=19.05,key='rodents',  l1='ГРЫЗУНЫ',      l2=''),
 dict(t0=19.05,t1=20.05,key='sanitation',l1='ДЕЗИНФЕКЦИЯ', l2=''),
 dict(t0=20.05,t1=21.20,key='payoff',   l1='ДОМ — ВАШ.',   l2=''),
 dict(t0=21.20,t1=23.80,key='cta',      l1='ОПИШИТЕ',      l2='СИТУАЦИЮ.'),
]

def build_shot(idx):
    s = shots[idx]; k = s['key']; prep = {}
    if k == 'family':
        plate = A['family_sofa.png']
        prep['bg'], prep['m'] = make_bg(plate, 1.36, 0.40)
        prep['card'] = make_card(plate, (0.045, 0.02, 0.640, 0.98), 880, 470, 800, glow=True)
        prep['t1'] = text_line(s['l1'], 118, WHITE, 84, 1290)
        prep['t2'] = text_line(s['l2'], 118, WHITE, 84, 1395)
        prep['dx'] = (+1, -1)
    elif k == 'tv':
        plate = A['tv_broadcast.png']
        prep['bg'], prep['m'] = make_bg(plate, 1.38, 0.36)
        # close-up of the screen itself: roach leader + flags, not the body strip
        prep['card'] = make_card(plate, (0.030, 0.20, 0.600, 1.00), 920, 505, 790, glow=True)
        prep['t1'] = text_line(s['l1'], 104, LIME, 84, 1330)
        prep['t2'] = text_line(s['l2'], 104, LIME, 84, 1425)
        prep['dx'] = (-1, +1)
    elif k == 'reaction':
        plate = A['family_reaction.png']
        prep['bg'], prep['m'] = make_bg(plate, 1.36, 0.40)
        prep['card'] = make_card(plate, (0.060, 0.03, 0.880, 0.92), 950, 540, 780)
        prep['t1'] = text_line(s['l1'], 112, WHITE, 84, 1300)
        prep['t2'] = text_line(s['l2'], 112, WHITE, 84, 1405)
        prep['dx'] = (+1, -1)
    elif k == 'tenant':
        plate = A['tenant-roach-crop.png']   # 3D roach in toxic fog (verified)
        prep['bg'], prep['m'] = make_bg(plate, 1.34, 0.30)
        # full dramatic plate as the mid card, lifted out of the murk
        prep['card'] = make_card(plate, (0.04, 0.05, 0.98, 0.96), 1000, 540, 920,
                                 bright=1.30, sat=1.10)
        prep['t1'] = text_line(s['l1'], 100, LIME, 84, 190)
        prep['t2'] = text_line(s['l2'], 100, LIME, 84, 288)
        prep['dx'] = (-1, +1)
    elif k == 'hold':
        plate = A['family_reaction.png']
        prep['bg'], prep['m'] = make_bg(plate, 1.42, 0.36)
        win = (0.100, 0.03, 0.720, 0.80)   # both screaming faces, skip lime edge artifact
        prep['card'] = make_card(plate, win, 960, 540, 780)
        # targeting ring lands on the bow-roach eye, measured from the plate
        eye_px, eye_py = 0.528, 0.300      # eye position in plate fractions
        rx = (eye_px - win[0]) / (win[2] - win[0])
        ry = (eye_py - win[1]) / (win[3] - win[1])
        cw = prep['card']['w']; ch = prep['card']['h']
        prep['ring'] = (round(prep['card']['cx'] - cw / 2 + rx * cw),
                        round(prep['card']['cy'] - ch / 2 + ry * ch))
        prep['ring_r'] = 160
        prep['t1'] = text_line(s['l1'], 98, WHITE, 84, 1450)
        prep['t2'] = text_line(s['l2'], 92, WHITE, 84, 1545)
        prep['dx'] = (+1, -1)
    elif k == 'hero':
        plate = tight('hero_big.png')
        prep['bg'], prep['m'] = make_bg(A['operator-smoke.png'], 1.40, 0.30, blur=30)
        prep['card'] = make_card(plate, (0.0, 0.0, 1.0, 1.0), W, W // 2, 1010,
                                 buffer_scale=1.18)
        prep['t1'] = text_line(s['l1'], 190, WHITE, 540, 96, align='center')
        prep['t2'] = text_line('ДЕЗИНФЕКЦИЯ И ОБРАБОТКА', 44, (230, 255, 155), 540, 344, align='center')
        prep['dx'] = (-1, +1)
    elif k in ('insects', 'rodents', 'sanitation'):
        plate_map = {'insects': 'insect_macro.png', 'rodents': 'rodent_macro.png',
                     'sanitation': 'operator_spray.png'}
        plate = A[plate_map[k]]
        win_map = {'insects': (0.00, 0.00, 1.00, 0.88),   # roach + reticle, skip label sliver
                   'rodents': (0.10, 0.09, 1.00, 0.70),   # rat head only, skip lime frame line
                   'sanitation': (0.00, 0.02, 0.78, 1.00)}# suit + nozzle, ЧИСТО. badge
        prep['bg'], prep['m'] = make_bg(plate, 1.36, 0.36)
        prep['card'] = make_card(plate, win_map[k], 980, 540, 770, glow=(k == 'insects'))
        prep['t1'] = text_line(s['l1'], 130, LIME, 84, 1400)
        prep['dx'] = (+1, -1)
    elif k == 'payoff':
        plate = A['family_flee.png']
        prep['bg'], prep['m'] = make_bg(plate, 1.34, 0.40)
        prep['card'] = make_card(plate, (0.020, 0.00, 0.620, 1.00), 880, 460, 790)
        prep['t1'] = text_line(s['l1'], 136, WHITE, 84, 1400)
        prep['dx'] = (-1, +1)
    elif k == 'cta':
        plate = A['operator_scene.png']
        prep['bg'], prep['m'] = make_bg(plate, 1.30, 0.26, blur=30)
        glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        gd.ellipse((380, 640, 1300, 1560), fill=(190, 255, 0, 34))
        prep['glow'] = glow.filter(ImageFilter.GaussianBlur(100))
        prep['t0'] = text_line('ЧИСТО.', 156, LIME, 84, 690)
        prep['t1'] = text_line(s['l1'], 136, WHITE, 84, 190)
        prep['t2'] = text_line(s['l2'], 136, WHITE, 84, 306)
        prep['tt1'] = text_line('НАПИШИТЕ НАМ', 44, WHITE, 84, 1240)
        prep['tt2'] = text_line('В TELEGRAM', 44, LIME, 84, 1300)
        prep['tt3'] = text_line('РАЗБЕРЁМСЯ.', 60, WHITE, 84, 1392)
        # white QR tile + shadow
        tile = Image.new('RGBA', (470, 470), (0, 0, 0, 0))
        td = ImageDraw.Draw(tile)
        sh = Image.new('RGBA', (470, 470), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        sd.rounded_rectangle((26, 26, 452, 452), radius=30, fill=(0, 0, 0, 150))
        sh = sh.filter(ImageFilter.GaussianBlur(14))
        tile.alpha_composite(sh, (10, 14))
        t2 = Image.new('RGBA', (420, 420), (255, 255, 255, 255))
        t2.alpha_composite(QR, (15, 15))
        tile.alpha_composite(t2, (25, 25))
        prep['qr'] = tile
        prep['dx'] = (+1, -1)
    return prep

# ---- frame renderer ----------------------------------------------------------
def render_frame(t, idx, prep):
    s = shots[idx]; k = s['key']
    p = progress(t, s['t0'], s['t1']); e = ease(p)
    dirx, diry = prep.get('dx', (1, -1))
    bg, m = prep['bg'], prep.get('m', 150)
    bw, bh = bg.size
    z = 1.0 + 0.09 * e
    cw, ch = round((bw - 2 * m) / z), round((bh - 2 * m) / z)
    ox = m + int(dirx * 38 * e) + int(10 * math.sin(t * 0.8 + idx))
    oy = m + int(diry * 26 * e) + int(8 * math.cos(t * 0.7 + idx * 1.3))
    ox = max(0, min(bw - cw, ox)); oy = max(0, min(bh - ch, oy))
    canvas = bg.crop((ox, oy, ox + cw, oy + ch)).resize((W, H), Image.Resampling.BILINEAR).convert('RGBA')

    if k == 'cta':
        canvas.alpha_composite(prep['glow'])

    if 'card' in prep:
        fr = card_frame(prep['card'], e, dirx * -0.045 * (1 - p if p > .85 else 1),
                        diry * -0.03)
        paste_card(canvas, prep['card'], fr)

    if k == 'hold':
        d = ImageDraw.Draw(canvas, 'RGBA')
        cx, cy = prep['ring']
        rad = int(prep.get('ring_r', 160) + 20 * math.sin(t * 2.2))
        d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), outline=(222, 255, 1, 150), width=4)
        d.ellipse((cx - rad - 42, cy - 2, cx - rad - 6, cy + 2), fill=(222, 255, 1, 200))
        d.ellipse((cx + rad + 6, cy - 2, cx + rad + 42, cy + 2), fill=(222, 255, 1, 200))
        sweep = int((t * 640) % (H + 300)) - 150
        d.line((0, sweep, W, sweep), fill=(222, 255, 1, 14), width=2)

    # text pop-in (staggered lines)
    for key, delay in (('t1', 0.10), ('t2', 0.26), ('tt1', 0.34), ('tt2', 0.42), ('tt3', 0.50)):
        tl = prep.get(key)
        if not tl: continue
        a = ease(clamp01((t - s['t0'] - delay) / 0.20))
        if a <= 0: continue
        im = tl['im']
        if a < 1:
            im = im.copy()
            im.putalpha(im.getchannel('A').point(lambda q: int(q * a)))
        canvas.alpha_composite(im, (tl['x'], tl['y'] + int(26 * (1 - a))))

    if k == 'cta':
        canvas.alpha_composite(prep['qr'], (585, 1150))

    lf = 0.0
    if t >= 13.95:
        local = t - 13.95
        if local < 0.12:
            lf = (0.12 - local) / 0.12 * 0.72      # hero reveal on the hit
        else:
            for q in (0.442, 0.906, 2.253, 5.829, 8.06, 9.404):
                d = abs(local - q)
                if d < 0.075: lf = max(lf, (0.075 - d) / 0.075 * 0.50)
    return finish(canvas, t, lf)

# ---- main ---------------------------------------------------------------------
def main():
    stills = '--stills' in sys.argv
    if stills:
        sd = OUT / 'stills'; sd.mkdir(exist_ok=True)
        preps = [build_shot(i) for i in range(len(shots))]
        for i, s in enumerate(shots):
            tm = (s['t0'] + s['t1']) / 2
            img = render_frame(tm, i, preps[i])
            img.convert('RGB').save(sd / f'still-{i:02d}-{s["key"]}.jpg', quality=92)
        # extra: early+late frames for hold ring + hero reveal + cta
        for label, tt, i in [('hold-late', 13.5, 4), ('hero-early', 14.05, 5),
                             ('cta-late', 23.5, 10)]:
            img = render_frame(tt, i, preps[i])
            img.convert('RGB').save(sd / f'still-x-{label}.jpg', quality=92)
        print('STILLS_DONE'); return

    preps = [build_shot(i) for i in range(len(shots))]
    bounds = [round(s['t0'] * FPS) for s in shots] + [FRAMES]
    video = OUT / 'chisto-v81-rec-ook-video.mp4'
    proc = subprocess.Popen(
        ['ffmpeg', '-y', '-loglevel', 'error',
         '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
         '-i', '-',
         '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
         '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(video)],
        stdin=subprocess.PIPE)
    for f in range(FRAMES):
        t = f / FPS
        idx = next(i for i in range(len(shots))
                   if t >= shots[i]['t0'] and (t < shots[i]['t1'] or i == len(shots) - 1))
        img = render_frame(t, idx, preps[idx])
        proc.stdin.write(img.convert('RGB').tobytes())
        if f % 100 == 0: print(f'frame {f}/{FRAMES}', flush=True)
    proc.stdin.close(); proc.wait()
    print('VIDEO_DONE', video)

if __name__ == '__main__':
    main()
