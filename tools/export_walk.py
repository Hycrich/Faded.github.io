"""Pack the Blender V14 film renderer caches for the homepage. Requires NumPy and Pillow."""
import base64
import gzip
import io
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

version = Path(sys.argv[1]).resolve()
work = version / 'work'
dest = Path(__file__).resolve().parents[1] / 'docs/assets/park/walk'
dest.mkdir(exist_ok=True)
sys.dont_write_bytecode = True
sys.path.insert(0, str(version))
from dance import bones
from ensemble import skeleton
from panels import R, centres, extend, front, unit


def save(key, meta, data):
    # Script transport also supports the repository's direct file:// preview.
    meta['data'] = base64.b64encode(gzip.compress(data, 5, mtime=0)).decode()
    js = f'window.walkAssets[{json.dumps(key)}]=' + json.dumps(meta, separators=(',', ':')) + ';'
    (dest / f'{key}.js').write_text(js, encoding='utf8')
    print(key, len(js), flush=True)


def cast():
    for k in range(1, 32):
        src = version / 'cast' / str(k)
        raw = np.load(src.with_suffix('.npz') if k > 1 else work / 'star.npz')
        v, indices = raw['vertices'], raw['indices']
        rig = skeleton(k) if k > 1 else bones
        # Half floats for position, normal, UV. Keep all four original influences.
        joints = [[parent, *head.tolist()] for _, parent, head, _ in rig]
        ids = v[:, 8:12].astype('u1')
        weights = np.rint(v[:, 12:]*128).astype('u1')
        assert (weights.sum(1) == 128).all() and ids.max() < len(rig)
        packed = np.column_stack((v[:, :8].astype('f2').view('u1'), ids, weights))
        img = Image.open(src.with_suffix('.jpg') if k > 1 else work / 'albedo.jpg')
        img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
        tex = io.BytesIO()
        img.save(tex, 'WEBP', quality=87)
        save(k, dict(joints=joints, count=len(v), size=len(indices),
                     height=float(v[:, 2].max()), bottom=float(v[:, 2].min())),
             packed.tobytes() + indices.astype('u4').tobytes() + tex.getvalue())
    catalog()


def catalog():
    names = {}
    for path in (version.parents[1] / '角色建模').iterdir():
        if path.suffix.lower() in ('.fbx', '.glb'):
            number, name = path.stem.split('-', 1)
            names[int(number)] = name
    save('names', dict(names=[names[i] for i in range(1, 32)],
                       screen=(version/'eyes.glsl').read_text(encoding='utf8')), b'')


def stage():
    v = np.load(work / 'venue.npy')
    colors = np.empty((len(v), 4), 'f')
    n = 0
    for line in (work / 'objects.txt').read_text(encoding='utf8').splitlines():
        row = line.split()
        if len(row) != 10:
            continue
        name, group, material, count = row[:4]
        if any(t in group for t in ('Admission', 'Service', 'Utopia', 'Roads',
                                    'Link_Landscape', 'Inner_Checkpoints')):
            continue
        end = n + 3*int(count)
        p = v[n:end, :3]
        color = colors[n:end]
        n = end
        if not len(p):
            continue
        color[:] = (.09, .094, .13, 0)
        mat = material.removeprefix('MARS_MAT_')
        palette = {'turf_a': (.16,.32,.17), 'turf_b': (.21,.39,.21), 'aisle': (.28,.28,.31),
                   'white': (.82,.8,.77), 'mars': (.72,.06,.04), 'truss': (.28,.28,.32),
                   'fixture_lens': (1,.6,.24), 'speaker': (.018,.018,.023)}
        if mat in palette:
            color[:, :3] = palette[mat]
        if 'Stage_Flank' in name and '_Support_' in name:
            p[:, 1] += .78
        i = unit(name)
        if 'LED' in name or 'Rim' in name or 'Radial_Lights' in name or mat == 'fixture_lens':
            color[:] = (1,.23,.055,1.5)
        if i >= 0:
            pivot = [centres[i], 142.5]
            if '_LED_Face_' in name and front(i, p[:, :2]):
                p[:, :2] = extend(i, p[:, :2])
                color[:, 3] = -1
            p[:, :2] = (p[:, :2]-pivot) @ R(i).T + pivot
    assert n == len(v)
    return np.column_stack((v[802*3:, :3], colors[802*3:]))


def world():
    # Separate nearby detail from distant silhouettes by grid clustering.
    blob = io.BytesIO()
    batches = []
    def pack(a, kind, step):
        points = a[:, :3]
        origin = np.round((points.min(0)+points.max(0))*.5)
        step = max(step, np.max(np.abs(points-origin))/32760)
        xyz = np.rint((points-origin)/step).astype('i2')
        good = np.ones(len(xyz)//3, bool)
        for i in range(3):
            good &= (xyz[i::3] != xyz[(i+1)%3::3]).any(1)
        if not good.any():
            return
        rgb = np.rint(255*np.sqrt(np.clip(a[:, 3:6], 0, 1))).astype('u1')
        light = np.where(a[:, 6] < 0, 255, np.minimum(254, np.rint(a[:, 6]*32))).astype('u1')
        raw = np.column_stack((xyz.view('u1'), rgb, light))
        data = raw.view('V10').reshape(-1, 3)[good]
        vertices, indices = np.unique(data, return_inverse=True)
        blob.write(vertices.tobytes())
        blob.write(indices.astype('u2').tobytes())
        batches.append([kind, *origin.tolist(), float(step), len(vertices), indices.size])

    def split(a, kind=0):
        p = a[:, :3].reshape(-1, 3, 3)
        cell = np.floor(p.mean(1)/24).astype('i')
        code = cell[:, 0]+cell[:, 1]*1024+cell[:, 2]*1048576
        code[np.ptp(p, axis=1).max(1)>24] = -2147483647
        order = code.argsort(kind='stable')
        for group in np.split(order, np.flatnonzero(np.diff(code[order]))+1):
            for start in range(0, len(group), 21000):
                chunk = a.reshape(-1,3,7)[group[start:start+21000]].reshape(-1,7)
                pack(chunk, kind, 1/64 if kind else 1/32)
                if not kind:
                    pack(chunk, -1, .45)

    raw = np.memmap(work/'sorted.bin', mode='r', dtype='3f,4e')
    for start in range(0,len(raw),1500000):
        r = raw[start:start+1500000]
        split(np.column_stack((r['f0'],r['f1'])))
    split(stage(), 1)
    carousel = np.load(work/'carousel.npy')
    for i in np.unique(carousel[:, 7]):
        split(carousel[carousel[:, 7]==i,:7], int(i)+10)
    sky = np.load(work/'sky.npy')
    blob.write(sky.astype('f2').tobytes())
    lights = np.load(work/'lights.npy')
    for y in range(160):
        dx = np.arange(160)[:, None]*5 - 197.5 - lights[:, 0]
        dy = y*5 - 197.5 - lights[:, 1]
        rank = (dx*dx + dy*dy + .18*lights[:, 2]**2 + 4)/lights[:, 6]
        blob.write(np.argpartition(rank, 4, axis=1)[:, :4].astype('u2').tobytes())
    save('world', dict(batches=batches, flights=list(sky.shape),
                       lights=lights.round(3).tolist()), blob.getvalue())


if __name__ == '__main__':
    if 'catalog' in sys.argv:
        catalog()
    if 'world' in sys.argv or len(sys.argv)==2:
        world()
    if 'cast' in sys.argv or len(sys.argv)==2:
        cast()
