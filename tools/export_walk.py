"""Pack the Blender V18 film renderer caches for the homepage. Requires NumPy and Pillow."""
import base64
import gzip
import io
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from pack_walk import pack_world

version = Path(sys.argv[1]).resolve()
work = version / 'work'
root = Path(os.environ.get('MARSCONCERT_ROOT', 'D:/marsconcert' if os.name == 'nt' else '/mnt/d/marsconcert'))
models = root / '人物及其他' / 'models'
performers = range(1, 36)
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
    for k in performers:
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
    for path in models.iterdir():
        if path.suffix.lower() in ('.fbx', '.glb'):
            number, name = path.stem.split('-', 1)
            names[int(number)] = name
    zones = []
    for line in (work/'objects.txt').read_text(encoding='utf8').splitlines():
        if '_Zone MARS_Audience' in line:
            x, y, _, u, v, _ = map(float, line.split()[-6:])
            zones.append([x, y, u, v])
    def effect(name):
        source = (version/name).read_text(encoding='utf-8-sig')
        return source.replace('in vec3 base;', 'layout(location=0) in vec3 base;').replace(
            'vp*vec4(p,1.)', 'project(p)').replace('vp*vec4(p,1)', 'project(p)')
    save('names', dict(names=[names[i] for i in performers], zones=zones,
                       screen=effect('eyes.glsl'), ribbon=effect('ribbons.vert'),
                       paper=effect('confetti.vert')), b'')


def gate():
    """Raised copperwork spanning the two central prism faces."""
    metal = (.39,.154,.078,0)
    edge = (.66,.34,.18,0)
    verdigris = (.025,.067,.069,0)
    stone = (.235,.103,.065,0)
    recess = (.045,.026,.026,0)
    panels = []
    for side in (-1,1):
        def quad(a,b,c,d,mat):
            panels.extend((side*x,139-depth,z,*mat) for x,z,depth in (a,b,c,a,c,d))
        def strip(path, width, depth, mat):
            path = np.asarray(path)
            tangent = np.gradient(path, axis=0)
            offset = tangent[:, ::-1]*[-1,1]*width*.5/np.linalg.norm(tangent,axis=1)[:,None]
            for i in range(len(path)-1):
                a,b = path[i:i+2]-offset[i:i+2]
                c,d = path[i:i+2]+offset[i:i+2]
                quad((*a,depth),(*b,depth),(*d,depth),(*c,depth),mat)
                for p,q in ((a,b),(d,c)):
                    quad((*p,depth),(*q,depth),(*q,0),(*p,0),stone)
        def bar(x,z,u,v,width,depth,mat=metal):
            strip([(x,z),(u,v)],width,depth,mat)
        def curve(points):
            a,b,c,d=np.array(points)
            t=np.linspace(0,1,25)[:,None]
            return (1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d
        # Pointed arch, curved shoulders and two separate door leaves.
        outline=np.vstack((curve([(0,35.6),(6.2,32.6),(10.8,26.8),(9.25,21.1)]),
                           curve([(9.25,21.1),(8.4,17.5),(5.4,15.5),(0,15.9)])[1:]))
        def path(scale):
            return (outline-[0,24.3])*scale+[.075,24.3]
        for radius,width,depth,mat in ((.91,1.58,.22,verdigris),(.994,.36,.57,metal),
                                       (.984,.07,.6,edge),(.834,.35,.54,metal),
                                       (.77,.16,.39,edge),(.66,.92,.23,verdigris),
                                       (.70,.29,.48,metal),(.61,.2,.44,edge),
                                       (.31,.66,.27,verdigris),(.35,.18,.55,edge),(.27,.19,.49,metal)):
            strip(path(radius),width,depth,mat)
        for j in range(2,48,3):
            bar(*path(.84)[j],*path(.99)[j],.16,.49,edge)
            bar(*path(.61)[j],*path(.70)[j],.1,.46)
            if j%2:
                bar(*path(.28)[j],*path(.39)[j],.12,.6)
        bar(.23,7.7,.23,35.5,.32,.35)
        bar(11.47,7.7,11.47,35.6,.82,.61,stone)
        bar(.09,8.2,10.8,13.2,.52,.34)
        bar(3,13.4,3,16.7,1.13,.56)
        bar(3,13.7,3,16.5,.31,.58,recess)
        for j in range(7):
            x=7.1+.53*j
            z=18.6-j*.68
            bar(x,9,x,z,.61,.23,stone)
            bar(x-.31,z,x+.31,z,.17,.42,edge)
        for x in (6.1,10.15):
            for z,h in ((9.8,2.1),(30,1.7)):
                arch=curve([(x-1,z),(x-1,z+h),(x-.9,z+h),(x,z+h+1.4)])
                strip(np.vstack((arch,arch[-2::-1]*[-1,1]+[2*x,0])),.29,.48,metal)
                bar(x,z,x,z+h,1.6,.22,recess)
    return np.array(panels,'f')


def stage():
    v = np.load(work / 'venue.npy')
    colors = np.empty((len(v), 4), 'f')
    mechanical = np.zeros(len(v), bool)
    day = [gate()]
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
        if name == 'PH_Satellite_Accurate_Logo_Ribbons':
            logo = p.copy()
            logo -= (p.max(0)+p.min(0))/2
            logo /= np.ptp(p[:,0])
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
            mechanical[n-len(p):n] = True
            # Keep the original folded wings and the four side window reliefs.
            if (name.startswith('PH_Mechanical_') and 'LED' not in name or
                    name.startswith('PH_Relief_') and i not in (3,4)):
                copper = (.44,.207,.107,0)
                if 'Prism' in name:
                    copper = (.165,.072,.05,0) if i in (3,4) else (.065,.051,.052,0)
                if 'Inset' in name:
                    copper = (.012,.025,.031,0)
                day.append(np.column_stack((p,np.tile(copper,(len(p),1)))))
            pivot = [centres[i], 142.5]
            if '_LED_Face_' in name and front(i, p[:, :2]):
                p[:, :2] = extend(i, p[:, :2])
                color[:, 3] = -1
            p[:, :2] = (p[:, :2]-pivot) @ R(i).T + pivot
    assert n == len(v)
    geometry = np.column_stack((v[:, :3], colors))
    return (geometry[802*3:][~mechanical[802*3:]], np.vstack(day), geometry[mechanical],
            np.column_stack((logo,np.zeros((len(logo),4)))))


def trophy():
    # V18 uses prop 36 on the centre lift. Bake the UV texture into the
    # existing vertex palette, with finer position quantization for the cup.
    cup = np.load(version / 'cast/36_lite.npz')
    p = cup['p'][cup['tri'].ravel()] * 2.94 + [0, 43, 5.33]
    uv = cup['uv'].reshape(-1, 2)
    pic = Image.open(version / 'cast/36.jpg').convert('RGB')
    x, y = np.floor(uv * pic.size).astype(int).T
    rgb = np.asarray(pic)[-1-y % pic.height, x % pic.width] / 255.
    return np.column_stack((p, rgb**2, np.full(len(p), .24)))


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
    shared, day, night, logo = stage()
    split(shared, 1)
    split(day, 2)
    split(night, 3)
    pack(logo, 4, 1/16384)
    cup = trophy()
    for start in range(0, len(cup), 63000):
        pack(cup[start:start+63000], 5, 1/2048)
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
    pack_world(dest, dict(batches=batches, flights=list(sky.shape),
                          lights=lights.round(3).tolist()), blob.getvalue())


if __name__ == '__main__':
    if 'catalog' in sys.argv:
        catalog()
    if 'world' in sys.argv or len(sys.argv)==2:
        world()
    if 'cast' in sys.argv or len(sys.argv)==2:
        cast()
