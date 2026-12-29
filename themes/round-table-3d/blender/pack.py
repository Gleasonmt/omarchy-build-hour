# pack.py: trims the rendered frames, packs them into sprite sheets and writes img/atlas.json.
# atlas.json: { sheets: [...], frames: { name: [sheet, x, y, w, h, ox, oy] } }, where (ox, oy) is where the
# trimmed piece sat inside its original frame.
import os, glob, json
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, '..', 'img'); os.makedirs(IMG, exist_ok=True)
OUT = os.environ.get('RT3D_OUT', '/tmp/rt3d/out')
frames, sheets, saves = {}, [], []


def trim(im):
    b = im.getchannel('A').point(lambda a: 255 if a > 5 else 0).getbbox() or (0, 0, 1, 1)
    return im.crop(b), b[0], b[1]


def pack(sheet, items, width=2048):
    """Shelf packing, tallest first."""
    items = sorted(items, key=lambda i: -i[1].height)
    x = y = row = 0; place = []
    for name, im, ox, oy in items:
        if x + im.width + 2 > width: x, y, row = 0, y + row + 2, 0
        place.append((name, im, ox, oy, x, y)); x += im.width + 2; row = max(row, im.height)
    page = Image.new('RGBA', (width, y + row))
    for name, im, ox, oy, a, b in place:
        page.paste(im, (a, b)); frames[name] = [len(sheets), a, b, im.width, im.height, ox, oy]
    print(sheet, page.size)
    sheets.append(sheet + '.webp'); saves.append((page, sheet, 88))


def load(pattern): return [(os.path.splitext(os.path.basename(p))[0], Image.open(p).convert('RGBA')) for p in sorted(glob.glob(os.path.join(OUT, pattern)))]


# Sir Rollo: each group that plays together shares a sheet
for sheet, pats in (('kn_run', ['run_*']), ('kn_door', ['ext_*']), ('kn_walk', ['in_*', 'walk_*']), ('kn_sit', ['sit_*']), ('kn_cheer', ['cheer_*'])):
    pack(sheet, [(n, *trim(im)) for p in pats for n, im in load('kn/' + p + '.png')])

# Classmates: the strip is cut into four
cuts = [225, 435, 700, 968, 1175]
for kind in ('idle', 'cheer'):
    it = []
    for n, im in load('mates/%s_*.png' % kind):
        for k in range(4):
            a, b = round((cuts[k] - 225) * 1.5), round((cuts[k + 1] - 225) * 1.5)
            c, ox, oy = trim(im.crop((a, 0, b, im.height))); it.append(('m%d_%s' % (k, n), c, ox + a, oy))
    pack('mates_' + kind, it)

# Small loops
it = [('dragon' + n, *trim(im)) for n, im in load('dragon/*.png')] + [('flag' + n, *trim(im)) for n, im in load('flag/*.png')] + [('flame' + n, *trim(im)) for n, im in load('flame/*.png')]
it += [(n, *trim(im)) for q in ('snail', 'sails', 'stool') for n, im in load(q + '.png')]
pack('bits', it)


def feather(im, r):
    """Fade the crop's edge so it melts into the still background."""
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rectangle((r, r, im.width - r, im.height - r), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(r / 2.2)); im = im.copy()
    im.putalpha(Image.composite(im.getchannel('A'), Image.new('L', im.size, 0), m)); return im


pack('door', [('door' + n, feather(im, 16), 0, 0) for n, im in load('door/*.png')], 2180)
pack('hdoor', [('hdoor' + n, feather(im, 10), 0, 0) for n, im in load('hdoor/*.png')], 1460)

for n in ('ext_scene', 'clouds', 'screen_hot'): saves.append((Image.open(os.path.join(OUT, n + '.png')).convert('RGBA'), n, 90))
for n in ('hall_0', 'hall_1', 'sky', 'screen_off', 'screen_on'): saves.append((Image.open(os.path.join(OUT, n + '.png')).convert('RGB'), n, 91))
with ThreadPoolExecutor(8) as ex:
    list(ex.map(lambda s: s[0].save(os.path.join(IMG, s[1] + '.webp'), quality=s[2], method=4), saves))
json.dump(dict(sheets=sheets, frames=frames), open(os.path.join(IMG, 'atlas.json'), 'w'), separators=(',', ':'))
print(len(frames), 'frames,', round(sum(os.path.getsize(f) for f in glob.glob(IMG + '/*')) / 1e6, 1), 'MB')
