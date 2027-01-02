#!/usr/bin/env python3
"""CHISTO. POWERRANGER v9 HYPE-NEWS-DROP.

Scenario: cold open on the Iran breaking-news twist (Jan 2 hype), escalation to
the home-front invasion, drop-aligned ЧИСТО. operator reveal, service flashes,
payoff, QR CTA. Single supplied track (bbno$ - 1-800 ft. ironmouse), 129.2 BPM
beat grid, operator reveal locked to the track's natural drop transient at 14.86s.

v8.1 -> v9 deltas:
- MORE CROPS: 11 parallax BGs + 21 distinct mid crops (split stacks, leader
  macro, eye-macro circle, spotlight circles, polaroids) + 6 whip-punch inserts.
- TYPOGRAPHY: Oswald VF Bold word-tile pop captions with accent cross-fade,
  breaking-news lower third + scrolling tickers, sticker chips, baked polaroid
  captions (text on crops).
- HYPE: whip zoom-punches on onsets, post-hit camera shake, drop flash.
"""
import sys, math, random
sys.path.insert(0, '/home/z/my-project/scripts')
from v9lib import *  # noqa
from PIL import Image, ImageDraw, ImageFilter
import qrcode

OUT.mkdir(exist_ok=True, parents=True)

# ---------------------------------------------------------------- QR (same CTA)
qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_H,
                   box_size=12, border=3)
qr.add_data('https://t.me/oneBikePlsBot/desinfection'); qr.make(fit=True)
QR = qr.make_image(fill_color='#07100a', back_color='white').convert('RGBA') \
       .resize((430, 430), Image.Resampling.NEAREST)

def qr_tile(px=470):
    tile = Image.new('RGBA', (px, px), (0, 0, 0, 0))
    sh = Image.new('RGBA', (px, px), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((26, 26, px - 26, px - 26), radius=30,
                                         fill=(0, 0, 0, 150))
    tile.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)), (8, 12))
    inner = Image.new('RGBA', (px - 56, px - 56), (255, 255, 255, 255))
    # QR 430px includes its own 3-module quiet zone; scale to 360 so it fits
    # the 414px white inner tile with fresh margins on every side
    inner.alpha_composite(QR.resize((360, 360), Image.Resampling.LANCZOS), (27, 27))
    tile.alpha_composite(inner, (28, 28))
    return tile

HEADLINE_HERO = render_tile('ЧИСТО.', oswald(205), 12, WHITE)
HEADLINE_CTA = render_tile('ЧИСТО.', oswald(165), 10, LIME)

def sub_tile(text, size, color):
    f = oswald(size)
    return render_tile(text, f, 5, color)

SUB_HERO = sub_tile('ДЕЗИНФЕКЦИЯ И ОБРАБОТКА', 48, (230, 255, 155))
CTA_LEFT1 = render_tile('НАПИШИТЕ НАМ', oswald(48), 5, WHITE)
CTA_LEFT2 = render_tile('В TELEGRAM', oswald(48), 5, LIME)
CTA_LEFT3 = render_tile('РАЗБЕРЁМСЯ.', oswald(66), 6, WHITE)

# ---------------------------------------------------------------- scene prep
def pop_params(t, t0, delay, dur=0.16):
    return smooth((t - t0 - delay) / dur)

def build(idx):
    s = {'idx': idx, 'name': SCENE_NAMES[idx], 't0': CUTS[idx],
         't1': (CUTS[idx + 1] if idx + 1 < len(CUTS) else DUR)}
    n = s['name']
    s['dx'] = (1, -1)
    s['cards'] = []      # (card, dirflip, delay)
    s['circles'] = []    # (im, cx, cy, delay)
    s['polas'] = []
    s['chips'] = []      # (im, cx, cy, delay, blink)
    s['captions'] = []
    s['punch_src'] = None
    if n == 'breaking':
        p = plate('tv_broadcast.png')
        s['bg'], s['m'] = make_bg(p, 1.38, 0.34)
        c = make_card(p, (0.030, 0.20, 0.600, 1.00), 900, 540, 810, glow=True)
        s['cards'].append((c, False, 0.05)); s['punch_src'] = c
        s['circles'].append((make_circle(p, (0.33, 0.55, 0.63, 0.95), 140), 838, 596, 0.42))
        cap = Caption('ИРАН СНОВА БОМБЯТ.', 540, 170, 106, max_w=960)
        cap.set_reveals(s['t0']); s['captions'].append(cap)
        s['lower'], s['lower_y'] = make_lower_third('СРОЧНО', 'ПОСЛЕ ПРОВАЛА ПЕРЕГОВОРОВ', 1440)
        s['ticker'] = make_ticker('ИРАН ПОД УДАРОМ   ПЕРЕГОВОРЫ ПРОВАЛИЛИСЬ   НОВЫЙ ИНЦИДЕНТ   СМОТРИТЕ ДАЛЬШЕ')
        s['chips'].append((make_chip('LIVE', 46, WHITE, RED, border=None, rot=3), 890, 150, 0.05, True))
    elif n == 'talks':
        p = plate('tv_broadcast.png')
        s['bg'], s['m'] = make_bg(p, 1.40, 0.32)
        c = make_card(p, (0.24, 0.42, 0.72, 1.00), 960, 540, 800, glow=True)
        s['cards'].append((c, False, 0.05)); s['punch_src'] = c
        cap = Caption('ПЕРЕГОВОРЫ ПРОВАЛЕНЫ.', 540, 1330, 100, max_w=960)
        cap.set_reveals(s['t0']); s['captions'].append(cap)
        s['chips'].append((make_chip('ОПЯТЬ?!', 56, DARK, WHITE, rot=-5), 800, 1210, 0.45, False))
        s['dx'] = (-1, 1)
    elif n == 'homefront':
        p = plate('family_reaction.png')
        s['bg'], s['m'] = make_bg(p, 1.36, 0.40)
        cL = make_card(p, (0.06, 0.03, 0.50, 0.70), 500, 300, 790)
        cR = make_card(p, (0.48, 0.30, 0.92, 0.95), 500, 780, 950)
        s['cards'].append((cL, True, 0.05))
        s['cards'].append((cR, False, 0.28)); s['punch_src'] = cL
        cap = Caption('А ДОМА — СВОЯ БИТВА.', 540, 1430, 96, max_w=960)
        cap.set_reveals(s['t0']); s['captions'].append(cap)
        s['chips'].append((make_chip('И У НАС', 52, DARK, LIME, rot=4), 168, 1190, 0.55, False))
    elif n == 'tenant':
        p = plate('tenant-roach-crop.png')
        s['bg'], s['m'] = make_bg(p, 1.34, 0.30)
        c = make_card(p, (0.04, 0.05, 0.98, 0.96), 1000, 540, 960, bright=1.30, sat=1.10)
        s['cards'].append((c, False, 0.05)); s['punch_src'] = c
        cap = Caption('ОН ЗАНЯЛ КУХНЮ.', 540, 130, 96, max_w=960)
        cap.set_reveals(s['t0']); s['captions'].append(cap)
        s['chips'].append((make_chip('ОККУПАЦИЯ', 54, DARK, WHITE, rot=-6), 846, 300, 0.40, False))
        s['circles'].append((make_circle(p, (0.18, 0.22, 0.46, 0.52), 150), 232, 1620, 0.55))
        s['dx'] = (-1, 1)
    elif n == 'hold':
        p = plate('family_reaction.png')
        s['bg'], s['m'] = make_bg(p, 1.42, 0.36)
        win = (0.100, 0.03, 0.720, 0.80)
        c = make_card(p, win, 960, 540, 800)
        s['cards'].append((c, False, 0.05)); s['punch_src'] = c
        eye_px, eye_py = 0.528, 0.300
        rx = (eye_px - win[0]) / (win[2] - win[0]); ry = (eye_py - win[1]) / (win[3] - win[1])
        s['ring'] = (round(540 - c['w'] / 2 + rx * c['w']),
                     round(800 - c['h'] / 2 + ry * c['h']))
        cap = Caption('ХВАТИТ ТЕРПЕТЬ.', 540, 1440, 94, max_w=940)
        cap.set_reveals(s['t0']); s['captions'].append(cap)
    elif n == 'hero':
        s['bg'], s['m'] = make_bg(plate('operator-smoke.png'), 1.40, 0.28, blur=30)
        c = make_card(plate('hero_big-tight.png'), (0.0, 0.0, 1.0, 1.0), W, W // 2, 1030,
                      buffer_scale=1.18)
        s['cards'].append((c, False, 0.0)); s['punch_src'] = c
        s['ticker'] = make_ticker('НАСЕКОМЫЕ   ГРЫЗУНЫ   ДЕЗИНФЕКЦИЯ   КВАРТИРЫ   ОФИСЫ')
        s['dx'] = (-1, 1)
    elif n in ('insects', 'rodents', 'sanitation'):
        pm = {'insects': 'insect_macro.png', 'rodents': 'rodent_macro.png',
              'sanitation': 'operator_spray.png'}
        wm = {'insects': (0.05, 0.05, 0.75, 0.70),
              'rodents': (0.30, 0.10, 0.80, 0.55),
              'sanitation': (0.25, 0.30, 0.75, 0.85)}
        lm = {'insects': 'НАСЕКОМЫЕ', 'rodents': 'ГРЫЗУНЫ', 'sanitation': 'ДЕЗИНФЕКЦИЯ'}
        p = plate(pm[n])
        s['bg'], s['m'] = make_bg(p, 1.36, 0.34)
        circ = make_circle(p, wm[n], 420)
        s['circles'].append((circ, 540, 880, 0.02))
        s['punch_src'] = {'buf': circ}
        s['chips'].append((make_chip(lm[n], 62, DARK, LIME, rot=-2), 540, 1490, 0.30, False))
        s['dx'] = (1, -1) if n != 'rodents' else (-1, 1)
    elif n == 'payoff':
        p = plate('family_flee.png')
        s['bg'], s['m'] = make_bg(p, 1.34, 0.40)
        c = make_card(p, (0.02, 0.00, 0.62, 1.00), 680, 380, 780)
        s['cards'].append((c, True, 0.05)); s['punch_src'] = c
        s['polas'].append((make_polaroid(plate('family_sofa.png'), (0.20, 0.50, 0.62, 0.95),
                                          300, rot=6, caption='ПОПКОРН'), 830, 460, 0.35))
        s['polas'].append((make_polaroid(plate('family_sofa.png'), (0.55, 0.28, 0.98, 0.80),
                                          280, rot=-5, caption='ПАНИКА'), 846, 1230, 0.50))
        cap = Caption('ДОМ СНОВА ВАШ.', 380, 1440, 92, max_w=640)
        cap.set_reveals(s['t0']); s['captions'].append(cap)
        s['chips'].append((make_chip('ГОТОВО.', 54, DARK, LIME, rot=3), 700, 1720, 0.70, False))
        s['dx'] = (-1, 1)
    elif n == 'cta':
        p = plate('operator_scene.png')
        s['bg'], s['m'] = make_bg(p, 1.30, 0.26, blur=30)
        glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(glow).ellipse((380, 640, 1300, 1560), fill=(190, 255, 0, 34))
        s['glow'] = glow.filter(ImageFilter.GaussianBlur(100))
        cap = Caption('ОПИШИТЕ СИТУАЦИЮ.', 400, 160, 104, max_w=860)
        cap.set_reveals(s['t0']); s['captions'].append(cap)
        s['big'] = (HEADLINE_CTA, 400, 600, 0.50)
        s['chips'] += [
            (make_chip('24/7', 56, DARK, LIME, rot=-3), 170, 900, 0.70, False),
            (make_chip('ВЫЕЗД', 56, DARK, WHITE, rot=2), 400, 900, 0.80, False),
            (make_chip('ГАРАНТИЯ', 56, DARK, LIME, rot=-2), 690, 900, 0.90, False)]
        s['left'] = [(CTA_LEFT1, 84, 1180), (CTA_LEFT2, 84, 1262), (CTA_LEFT3, 84, 1350)]
        s['qr'] = (qr_tile(470), 575, 1090)
        s['punch_src'] = {'buf': s['bg'].convert('RGBA')}
        s['ticker'] = make_ticker('ОПИШИТЕ СИТУАЦИЮ В TELEGRAM   ЧИСТО.   НАПИШИТЕ — РАЗБЕРЁМСЯ')
    return s

# ---------------------------------------------------------------- frame render
def render_frame(t, s):
    p = progress(t, s['t0'], s['t1']); e = smooth(p)
    idx = s['idx']; t0 = s['t0']
    dirx, diry = s['dx']
    bg, m = s['bg'], s.get('m', 150)
    bw, bh = bg.size
    z = 1.0 + 0.09 * e
    cw, ch = round((bw - 2 * m) / z), round((bh - 2 * m) / z)
    ox = m + int(dirx * 38 * e) + int(10 * math.sin(t * 0.8 + idx))
    oy = m + int(diry * 26 * e) + int(8 * math.cos(t * 0.7 + idx * 1.3))
    ox = max(0, min(bw - cw, ox)); oy = max(0, min(bh - ch, oy))
    canvas = bg.crop((ox, oy, ox + cw, oy + ch)).resize((W, H),
               Image.Resampling.BILINEAR).convert('RGBA')

    if s.get('glow') is not None:
        canvas.alpha_composite(s['glow'])

    for card, flip, delay in s['cards']:
        a = pop_params(t, t0, delay, 0.22)
        if a <= 0:
            continue
        dxf = dirx * -0.045 if not flip else dirx * 0.05
        fr = card_frame(card, e, dxf, diry * -0.03)
        paste_card(canvas, card, fr, scale=0.94 + 0.06 * a, alpha=a)

    for im, cx, cy, delay in s['circles']:
        a = pop_params(t, t0, delay, 0.16)
        if a <= 0:
            continue
        sc = 0.62 + 0.38 * a
        w2 = max(1, round(im.width * sc)); h2 = max(1, round(im.height * sc))
        fr = im.resize((w2, h2), Image.Resampling.BICUBIC)
        fr.putalpha(fr.getchannel('A').point(lambda q: int(q * a)))
        canvas.alpha_composite(fr, (round(cx - w2 / 2), round(cy - h2 / 2)))

    for im, cx, cy, delay in s['polas']:
        pop_paste(canvas, im, cx, cy, pop_params(t, t0, delay, 0.18))

    for im, cx, cy, delay, blink in s['chips']:
        a = pop_params(t, t0, delay, 0.18)
        if a <= 0:
            continue
        if blink:
            k = 0.55 + 0.45 * (0.5 + 0.5 * math.sin(t * 7.0))
            im2 = im.copy()
            im2.putalpha(im2.getchannel('A').point(lambda q: int(q * k)))
            pop_paste(canvas, im2, cx, cy, a)
        else:
            pop_paste(canvas, im, cx, cy, a)

    if 'lower' in s:
        a = pop_params(t, t0, 0.16, 0.20)
        if a > 0:
            lo = s['lower'].copy()
            lo.putalpha(lo.getchannel('A').point(lambda q: int(q * a)))
            canvas.alpha_composite(lo, (int(-120 * (1 - a)), s['lower_y']))

    if 'ring' in s:
        d = ImageDraw.Draw(canvas, 'RGBA')
        cx, cy = s['ring']
        rad = int(160 + 20 * math.sin(t * 2.2))
        d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), outline=LIME + (150,), width=4)
        d.ellipse((cx - rad - 42, cy - 2, cx - rad - 6, cy + 2), fill=LIME + (200,))
        d.ellipse((cx + rad + 6, cy - 2, cx + rad + 42, cy + 2), fill=LIME + (200,))
        sweep = int((t * 640) % (H + 300)) - 150
        d.line((0, sweep, W, sweep), fill=LIME + (14,), width=2)

    for cap in s['captions']:
        cap.draw(canvas, t)

    if 'big' in s:
        im, cx, cy, delay = s['big']
        a = pop_params(t, t0, delay, 0.20)
        if a > 0:
            sc = 0.72 + 0.28 * a
            fr = tile_scaled(im, sc, a)
            canvas.alpha_composite(fr, (round(cx - fr.width / 2),
                                        round(cy - fr.height / 2)))
    if s['name'] == 'hero':
        a = pop_params(t, t0, 0.05, 0.20)
        if a > 0:
            fr = tile_scaled(HEADLINE_HERO, 0.72 + 0.28 * a, a)
            canvas.alpha_composite(fr, (round(W / 2 - fr.width / 2),
                                        round(90 + 26 * (1 - a))))
            fr2 = tile_scaled(SUB_HERO, 0.8 + 0.2 * a, a)
            canvas.alpha_composite(fr2, (round(W / 2 - fr2.width / 2),
                                         round(400 + 20 * (1 - a))))
    if s['name'] == 'cta':
        for im, x, y in s['left']:
            a = pop_params(t, t0, 0.62, 0.16)
            if a <= 0:
                continue
            fr = im.copy()
            fr.putalpha(fr.getchannel('A').point(lambda q: int(q * a)))
            canvas.alpha_composite(fr, (x, y))
        a = pop_params(t, t0, 0.72, 0.16)
        if a > 0:
            q, x, y = s['qr']
            sc = 0.8 + 0.2 * a
            w2 = round(q.width * sc)
            fr = q.resize((w2, w2), Image.Resampling.BICUBIC)
            fr.putalpha(fr.getchannel('A').point(lambda qq: int(qq * a)))
            canvas.alpha_composite(fr, (round(x + q.width / 2 - w2 / 2),
                                        round(y + q.height / 2 - w2 / 2)))

    if 'ticker' in s:
        draw_ticker(canvas, s['ticker'], t, 1700 if s['name'] != 'cta' else 1740)

    # whip zoom-punch inserts on onsets
    for T in PUNCHES:
        if T <= t < T + 0.07:
            src = s.get('punch_src')
            if src is not None:
                buf = src['buf']
                zw = round(buf.width / 2.35); zh = round(buf.height / 2.35)
                zc = buf.crop(((buf.width - zw) // 2, (buf.height - zh) // 2,
                               (buf.width - zw) // 2 + zw, (buf.height - zh) // 2 + zh))
                canvas.alpha_composite(zc.resize((W, H), Image.Resampling.BICUBIC))
            k = 1.0 - (t - T) / 0.07
            ov = Image.new('RGBA', (W, H), (255, 255, 255, int(120 * k)))
            canvas.alpha_composite(ov)
            break

    dx, dy = shake_offset(t)
    if dx or dy:
        canvas = canvas.crop((max(0, dx), max(0, dy),
                              min(W, W + dx), min(H, H + dy)))
        canvas = canvas.resize((W, H), Image.Resampling.BILINEAR)

    lf = 0.0
    if t >= CUTS[5]:
        for q_ in (15.326, 16.254, 17.137):
            d2 = abs(t - q_)
            if d2 < 0.07:
                lf = max(lf, (0.07 - d2) / 0.07 * 0.40)
    if t >= CUTS[5] and t < CUTS[5] + 0.12:
        lf = max(lf, (0.12 - (t - CUTS[5])) / 0.12 * 0.72)
    return finish(canvas, t, lf)

# ---------------------------------------------------------------- main
def main():
    stills = '--stills' in sys.argv
    preps = [build(i) for i in range(len(SCENE_NAMES))]
    if stills:
        sd = OUT / 'stills'; sd.mkdir(exist_ok=True)
        frames = []
        for i, s in enumerate(preps):
            tm = (s['t0'] + s['t1']) / 2
            frames.append((f'{i:02d}-{s["name"]}', tm, s))
        for label, tt, s in [('x-breaking-early', CUTS[0] + 0.9, preps[0]),
                             ('x-drop-punch', CUTS[5] + 0.03, preps[5]),
                             ('x-hero-pop', CUTS[5] + 0.45, preps[5]),
                             ('x-tenant-circle', CUTS[3] + 1.2, preps[3]),
                             ('x-payoff-polas', CUTS[9] + 0.9, preps[9]),
                             ('x-cta-late', CUTS[10] + 1.6, preps[10])]:
            frames.append((label, tt, s))
        for label, tt, s in frames:
            render_frame(tt, s).convert('RGB').save(sd / f'still-{label}.jpg', quality=90)
        thumbs = sorted(sd.glob('still-*.jpg'))
        cols = 4
        tw = 270; th = round(tw * 1920 / 1080)
        rows = (len(thumbs) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * tw, rows * th), (8, 8, 8))
        for i, tp in enumerate(thumbs):
            im = Image.open(tp).resize((tw, th))
            sheet.paste(im, ((i % cols) * tw, (i // cols) * th))
        sheet.save(sd / 'STILLS-SHEET.jpg', quality=85)
        print('STILLS_DONE', len(thumbs)); return

    import subprocess
    FRAMES = round(DUR * FPS)
    video = OUT / 'chisto-v9-hype-news-drop-video.mp4'
    proc = subprocess.Popen(
        ['ffmpeg', '-y', '-loglevel', 'error',
         '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
         '-i', '-',
         '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
         '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(video)],
        stdin=subprocess.PIPE)
    for f in range(FRAMES):
        t = f / FPS
        idx = max(i for i in range(len(CUTS)) if t >= CUTS[i] - 1e-9)
        img = render_frame(t, preps[idx])
        proc.stdin.write(img.convert('RGB').tobytes())
        if f % 120 == 0:
            print(f'frame {f}/{FRAMES}', flush=True)
    proc.stdin.close(); proc.wait()
    print('VIDEO_DONE', video)

if __name__ == '__main__':
    main()
