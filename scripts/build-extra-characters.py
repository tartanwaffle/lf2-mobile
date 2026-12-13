#!/usr/bin/env python3
"""
Generates 5 new playable Boss & EX characters for LF2 EX Mobile:
  50: Firzen (冰火佬)         - base: firen   (ice-cyan + crimson-violet fusion + hybrid ice/fire moves)
  51: Julian (邪鬼)           - base: louis   (obsidian + neon-violet demon armor + dark chase ball)
  52: LouisEX (魔裝路易斯)    - base: louis   (radiant gold + electric-cyan armor + energy slash wave)
  53: DarkDavis (暗影戴維斯)  - base: davis   (midnight-black + electric-gold trim + enhanced speed)
  54: CrimsonDeep (緋紅劍聖)  - base: deep    (crimson-scarlet + silver hair + flame sword wave)
"""
import colorsys
import os
import re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITE_DIR = os.path.join(ROOT, 'www', 'LF2_19', 'sprite')
DATA_DIR = os.path.join(ROOT, 'www', 'LF2_19', 'data')


def is_skin(h, s, v):
    # Classic LF2 peach/tan skin tones including face shadows + pure white highlights
    if s <= 0.14 and v >= 0.72:
        return True
    return 0.025 <= h <= 0.135 and 0.12 <= s <= 0.72 and v >= 0.28


def transform_firzen(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    if is_skin(h, s, v):
        return r, g, b
    if s > 0.22:
        # Firen reds/oranges -> split into icy cyan (bright) & fiery magenta-crimson (deep)
        if h < 0.08 or h > 0.90:
            nh = 0.54 if v > 0.58 else 0.88
            ns = min(1.0, s * 1.15)
            nv = min(1.0, v * 1.08)
        elif h < 0.18:
            # Firen yellows/gold hair -> bright glacier white-cyan!
            nh = 0.52
            ns = max(0.18, s * 0.45)
            nv = min(1.0, v * 1.12)
        else:
            nh = (h + 0.42) % 1.0
            ns = min(1.0, s * 1.1)
            nv = v
        nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
        return int(nr * 255), int(ng * 255), int(nb * 255)
    # Dark tones -> cool slate-indigo tint
    return int(r * 0.85), int(g * 0.95), min(255, int(b * 1.18 + 14))


def transform_julian(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    if is_skin(h, s, v):
        # Pale spectral Boss skin
        return min(255, int(r * 0.88)), min(255, int(g * 0.84)), min(255, int(b * 0.92))
    if s > 0.16:
        # Turn Louis blues/silvers/reds into deep demon violet & glowing magenta-crimson
        if h < 0.14 or h > 0.86:
            nh = 0.84  # glowing magenta-purple trim
            ns = min(1.0, s * 1.25)
            nv = min(1.0, v * 1.05)
        else:
            nh = 0.76  # dark royal violet armor
            ns = min(1.0, max(0.45, s * 1.2))
            nv = max(0.14, v * 0.62)
        nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
        return int(nr * 255), int(ng * 255), int(nb * 255)
    # Metallic grays -> obsidian purple-black armor!
    return int(r * 0.52), int(g * 0.42), min(255, int(b * 0.72 + 12))


def transform_louisex(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    if is_skin(h, s, v):
        return r, g, b
    if s > 0.15:
        if 0.48 <= h <= 0.72:
            # Blues -> Radiant Golden Armor!
            nh = 0.125
            ns = min(1.0, max(0.55, s * 1.15))
            nv = min(1.0, v * 1.18)
        else:
            # Accents -> Electric Cyan-Blue aura!
            nh = 0.54
            ns = min(1.0, s * 1.2)
            nv = min(1.0, v * 1.12)
        nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
        return int(nr * 255), int(ng * 255), int(nb * 255)
    # Silver armor -> warm champagne-gold metallic!
    if v > 0.35:
        return min(255, int(r * 1.15 + 14)), min(255, int(g * 1.04 + 6)), int(b * 0.72)
    return int(r * 0.9), int(g * 0.82), int(b * 0.65)


def transform_dark_davis(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    if is_skin(h, s, v):
        return r, g, b
    if s > 0.18:
        if 0.50 <= h <= 0.75:
            # Davis blue jacket -> sleek midnight-charcoal with electric blue sheen
            nh = 0.58
            ns = min(1.0, s * 0.75)
            nv = max(0.12, v * 0.40)
        elif h < 0.14 or h > 0.85:
            # Davis red accents -> radiant neon gold!
            nh = 0.12
            ns = 0.92
            nv = min(1.0, v * 1.15)
        else:
            nh = (h + 0.5) % 1.0
            ns = s
            nv = v * 0.75
        nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
        return int(nr * 255), int(ng * 255), int(nb * 255)
    # White pants -> dark graphite with gold highlight
    if v > 0.65:
        return int(r * 0.42), int(g * 0.45), int(b * 0.52)
    return r, g, b


def transform_crimson_deep(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    if is_skin(h, s, v):
        return r, g, b
    if s > 0.18:
        if 0.50 <= h <= 0.75:
            # Deep blue clothes -> vibrant crimson-scarlet!
            nh = 0.98
            ns = min(1.0, max(0.65, s * 1.2))
            nv = min(1.0, v * 1.05)
        elif 0.05 <= h <= 0.16:
            # Brown hair -> silver-white swordmaster hair!
            nh = 0.58
            ns = 0.12
            nv = min(1.0, v * 1.35 + 0.18)
        else:
            nh = 0.04  # fiery orange-red blade glow
            ns = min(1.0, s * 1.2)
            nv = min(1.0, v * 1.1)
        nr, ng, nb = colorsys.hsv_to_rgb(nh, ns, nv)
        return int(nr * 255), int(ng * 255), int(nb * 255)
    # Bright blade grays -> fiery molten silver-orange!
    if v > 0.70:
        return min(255, int(r * 1.05 + 10)), int(g * 0.82), int(b * 0.62)
    return r, g, b


def recolor_png(src_path, dst_path, fn):
    im = Image.open(src_path)
    if im.mode == 'P':
        pal = im.getpalette()
        trans = im.info.get('transparency', None)
        new_pal = list(pal)
        for i in range(0, len(pal), 3):
            idx = i // 3
            if trans is not None and idx == trans:
                continue
            r, g, b = pal[i], pal[i + 1], pal[i + 2]
            # Keep pure black background untouched if used as key
            if r == 0 and g == 0 and b == 0:
                continue
            nr, ng, nb = fn(r, g, b)
            new_pal[i] = max(0, min(255, nr))
            new_pal[i + 1] = max(0, min(255, ng))
            new_pal[i + 2] = max(0, min(255, nb))
        out = im.copy()
        out.putpalette(new_pal)
        save_kwargs = {'optimize': True}
        if trans is not None:
            save_kwargs['transparency'] = trans
        out.save(dst_path, **save_kwargs)
    else:
        rgba = im.convert('RGBA')
        px = rgba.load()
        w, h = rgba.size
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0 or (r == 0 and g == 0 and b == 0):
                    continue
                nr, ng, nb = fn(r, g, b)
                px[x, y] = (nr, ng, nb, a)
        rgba.save(dst_path, optimize=True)


SPECS = [
    {
        'id': 50,
        'key': 'firzen',
        'name': 'Firzen',
        'base': 'firen',
        'fn': transform_firzen,
        'speed_mult': 1.12,
        'oid_swaps': [
            # In frame 267-273 (flame / polar volcano), swap ground flame (211) on alternating frames to ice column (212),
            # and on fireball (210) add iceball (209) variant in second shot!
            ('oid: 211', 'oid: 212', 1),  # first spawn becomes Ice Column!
        ],
        'mp_tweaks': [('mp: 4300', 'mp: 2260')],  # 260 MP + 20 HP for Firzen Disaster!
    },
    {
        'id': 51,
        'key': 'julian',
        'name': 'Julian',
        'base': 'louis',
        'fn': transform_julian,
        'speed_mult': 1.15,
        'oid_swaps': [
            # Swap Louis wind blast (204) -> Dennis homing chase ball (215) = Julian's iconic Soul Bomb!
            ('oid: 204', 'oid: 215', 99),
        ],
        'mp_tweaks': [('mp: 150', 'mp: 100')],
    },
    {
        'id': 52,
        'key': 'louisex',
        'name': 'LouisEX',
        'base': 'louis',
        'fn': transform_louisex,
        'speed_mult': 1.22,
        'oid_swaps': [
            # Swap Louis wind blast (204) -> Deep Energy Slash Wave (203) = Phoenix Palm Wave!
            ('oid: 204', 'oid: 203', 99),
        ],
        'mp_tweaks': [('mp: 150', 'mp: 125')],
    },
    {
        'id': 53,
        'key': 'dark_davis',
        'name': 'DarkDavis',
        'base': 'davis',
        'fn': transform_dark_davis,
        'speed_mult': 1.16,
        'oid_swaps': [],
        'mp_tweaks': [('mp: 225', 'mp: 180')],
    },
    {
        'id': 54,
        'key': 'crimson_deep',
        'name': 'CrimsonDeep',
        'base': 'deep',
        'fn': transform_crimson_deep,
        'speed_mult': 1.14,
        'oid_swaps': [
            # First sword blast shoots Fireball (210), keeping second as Sword Wave (203)!
            ('oid: 203', 'oid: 210', 1),
        ],
        'mp_tweaks': [('mp: 150', 'mp: 125')],
    },
]

for sp in SPECS:
    base = sp['base']
    key = sp['key']
    # 1. Generate recolored sprites: _0, _1, _2, _f, _s
    for suffix in ['_0.png', '_1.png', '_2.png', '_f.png', '_s.png']:
        src = os.path.join(SPRITE_DIR, base + suffix)
        dst = os.path.join(SPRITE_DIR, key + suffix)
        if os.path.exists(src):
            recolor_png(src, dst, sp['fn'])

    # 2. Generate character JS data module
    with open(os.path.join(DATA_DIR, base + '.js'), 'r', encoding='utf-8') as f:
        js = f.read()

    # Replace display name
    js = re.sub(r'name\s*:\s*"[^"]+"', f'name: "{sp["name"]}"', js, count=1)
    # Replace sprite sheet filenames (keep shared effect sprites like firen_exp/firen_grd intact!)
    for suffix in ['_0.png', '_1.png', '_2.png', '_f.png', '_s.png']:
        js = js.replace(f'sprite/{base}{suffix}', f'sprite/{key}{suffix}')

    # Boost movement speeds for EX/Boss responsiveness
    mult = sp['speed_mult']
    def scale_speed(m):
        k_name = m.group(1)
        val = float(m.group(2))
        return f'{k_name}: {round(val * mult, 2)}'
    js = re.sub(r'\b(walking_speed|walking_speedz|running_speed|running_speedz)\s*:\s*([0-9.]+)', scale_speed, js)

    # Apply hybrid projectile oid swaps
    for old, new, count in sp['oid_swaps']:
        js = js.replace(old, new, count)

    # Apply MP balance tweaks
    for old, new in sp['mp_tweaks']:
        js = js.replace(old, new, 1)

    out_js = os.path.join(DATA_DIR, key + '.js')
    with open(out_js, 'w', encoding='utf-8') as f:
        f.write(js)
    print(f'Generated {sp["id"]} {sp["name"]} ({key}.js + 5 sprites)')
