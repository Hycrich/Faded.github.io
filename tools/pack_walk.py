"""Lossless geometry packing for the V18 browser scene."""
import gzip
import json
import struct

import numpy as np


def pack_world(dest, meta, data):
    # Keep the full stage and all long-span surfaces in the first download.
    # Each fine terrain batch is followed by its distant version if it has one.
    parts = {'arrival': [], 'detail': []}
    offset = 0
    deferred = False
    for batch in meta['batches']:
        kind, x, y, z, step, n, count = batch
        points = np.frombuffer(data, '<u2', n*5, offset).reshape(-1, 5)
        indices = np.frombuffer(data, '<u2', count, offset + n*10)
        offset += n*10 + count*2
        if kind == 0:
            deferred = (x*x + (y-77)**2 > 150**2 and
                        np.abs(points[:, :3].view('<i2')).max()*step < 40)
        if kind == -1 and deferred:
            batch = [-2, *batch[1:]]  # temporary collision surface until detail arrives
        key = 'detail' if kind == 0 and deferred else 'arrival'
        # Order vertices by first use without changing any triangle or attribute.
        order = np.unique(indices, return_index=True)[1].argsort()
        assert len(order) == n
        parts[key].append((batch, points[order], order.argsort()[indices].astype('<u2')))

    def lanes(array):
        # Delta + zigzag in uint16 lanes. Separate the high and low bytes for gzip.
        delta = np.diff(array.view('<i2'), axis=0, prepend=np.zeros_like(array[:1], dtype='<i2'))
        encoded = (delta << 1) ^ (delta >> 15)
        return encoded.view('u1').T.tobytes()

    files = {}
    extra = [len(parts['detail']), sum(len(v) for _, v, _ in parts['detail']),
             sum(len(i) for _, _, i in parts['detail'])]
    for key in parts:
        batches, points, indices = zip(*parts[key])
        header = dict(batches=batches)
        if key == 'arrival':
            header.update(flights=meta['flights'], lights=meta['lights'], extra=extra)
        info = json.dumps(header, separators=(',', ':')).encode()
        payload = struct.pack('<I', len(info)) + info
        payload += lanes(np.concatenate(points)) + lanes(np.concatenate(indices)[:, None])
        if key == 'arrival':
            payload += data[offset:]
        payload = gzip.compress(payload, 6, mtime=0)
        (dest / f'{key}.bin').write_bytes(payload)
        files[key] = {'size': len(payload), 'version': payload[-8:-4].hex()}  # gzip CRC
        print(key, len(payload), flush=True)

    # Reuse the film fountains without downloading the separate concert mesh.
    source = (dest.parent / 'park.js').read_text(encoding='utf8')
    venue = json.loads(source[source.index('{'):].strip().rstrip(';'))
    files.update(nozzles=venue['nozzles'], towers=venue['towers'])
    (dest / 'world.js').write_text('window.walkAssets.world=' + json.dumps(files) + ';\n', encoding='utf8', newline='\n')
