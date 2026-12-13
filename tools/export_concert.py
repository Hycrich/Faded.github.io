"""Run with Blender and the output directory after --. Add --night-stage for park_v24."""
import base64, gzip, json, math, struct, sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

args = sys.argv[sys.argv.index("--")+1:]
out = Path(args[0])
coastal = Path(bpy.data.filepath).stem.startswith("paradise_1_0_")
pieces, triangle_poses, nozzles, towers = [], [], [], []
ring_lamps = []
size = 2048
walls = np.zeros((size,size), dtype=np.uint8)


def night_stage_pose():
    """Reuse the coplanar finale of the Blender show and open its middle on the web."""
    scene = bpy.context.scene
    source = bpy.data.filepath
    controls = {bpy.data.objects[f"PH_Motion_{i:02d}_Control"].name: i for i in range(1, 10)}
    matrices, wings = {}, {}
    try:
        scene.frame_set(scene.frame_end)
        for obj in scene.objects:
            root = obj.parent
            while root and root.name not in controls:
                root = root.parent
            if root is None or obj.type not in {"MESH", "CURVE", "FONT"}:
                continue
            unit = controls[root.name]
            matrix = obj.matrix_world.copy()
            if unit == 9:
                matrix.translation += Vector((0, 143 - root.matrix_world.translation.y, 0))
            else:
                matrix.translation += Vector((-5.25 if unit <= 4 else 5.25, 0, 0))
                if obj.name.startswith(f"PH_Mechanical_{unit:02d}_LED_Face_"):
                    points = [matrix @ v.co for v in obj.data.vertices]
                    if max(p.y for p in points) < root.matrix_world.translation.y:
                        wings[unit] = (obj.name, min(p.x for p in points), max(p.x for p in points), points[0].y)
            matrices[obj.name] = matrix
    finally:
        # Reopen the saved pose so seeking the finale cannot re-evaluate other show rigs in the day export.
        bpy.ops.wm.open_mainfile(filepath=source)
    screens = [wings[i] for i in range(1, 9)]
    assert max(s[3] for s in screens) - min(s[3] for s in screens) < .005, "Screen faces must be coplanar"
    assert all(0 <= b[1] - a[2] < .5 for i, (a, b) in enumerate(zip(screens, screens[1:])) if i != 3), "Check screen seams"
    assert screens[4][1] - screens[3][2] > 7.5, "Leave clearance for the centre column"
    return matrices, {screen[0] for screen in screens}


night_matrices, night_screens = night_stage_pose() if "--night-stage" in args else ({}, set())
scene = bpy.context.scene
deps = bpy.context.evaluated_depsgraph_get()

def clip_height(poly, height, above):
    result = []
    for a,b in zip(poly[-1:] + poly[:-1],poly):
        inside_a = (a[2] >= height) == above
        inside_b = (b[2] >= height) == above
        if inside_a != inside_b:
            t = (height-a[2])/(b[2]-a[2])
            result.append([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),height])
        if inside_b:
            result.append(b)
    return result


def mark_walls(tris):
    """Project only geometry intersecting the walker's body onto half-metre cells."""
    z = tris[:,:,2]
    for poly in tris[(z.max(axis=1) >= .38) & (z.min(axis=1) < 1.98)].tolist():
        poly = clip_height(clip_height(poly,.38,True),1.98,False)
        if not poly:
            continue
        xy = [(x*2+size/2,y*2+size/2) for x,y,_ in poly]
        edges = list(zip(xy[-1:]+xy[:-1],xy))
        for row in range(max(0,math.floor(min(y for x,y in xy))),min(size,math.floor(max(y for x,y in xy))+1)):
            xs = [x for x,y in xy if row<=y<=row+1]
            for (x,y),(u,v) in edges:
                if y==v:
                    continue
                for cut in (row,row+1):
                    if min(y,v)<=cut<=max(y,v):
                        xs.append(x+(u-x)*(cut-y)/(v-y))
            if xs:
                walls[row,max(0,math.floor(min(xs))):min(size,math.floor(max(xs))+1)] = 1

for obj in bpy.context.scene.objects:
    group = obj.users_collection[0].name if obj.users_collection else ""
    if not coastal and (not group.startswith("MARS_") or group in {"MARS_Show_Effects","MARS_Annotations"}):
        continue
    if obj.type not in {"MESH","CURVE","FONT"} or obj.hide_render:
        continue
    if any(word in obj.name for word in ("Rain_Pulse","_Label","Water_Arc","Water_Preview")):
        continue
    if obj.name.endswith("_Muzzle"):
        nozzles.append(list(obj.matrix_world.translation))
    if group=="MARS_Light_Towers" and obj.name.endswith("_Foundation"):
        towers.append(list(obj.matrix_world.translation))
    if any(m.type=="NODES" for m in obj.modifiers):
        continue
    ev = obj.evaluated_get(deps)
    mesh = ev.to_mesh()
    try:
        globe = coastal and obj.name.startswith("Mars scenic globe")
        facade = coastal and obj.name.startswith(("Folded LED blade", "LED return", "Portal projecting lip", "Portal outer jamb"))
        if globe:
            # Refine the temporary export mesh and keep every new point on the sphere.
            import bmesh
            bm = bmesh.new()
            bm.from_mesh(mesh)
            radius = max(v.co.length for v in bm.verts)
            bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=1, use_grid_fill=True)
            for v in bm.verts:
                v.co = v.co.normalized() * radius
            bm.to_mesh(mesh)
            bm.free()
        mesh.calc_loop_triangles()
        count=len(mesh.loop_triangles)
        if not count:
            continue
        coords=np.empty(len(mesh.vertices)*3,np.float32)
        mesh.vertices.foreach_get("co",coords)
        matrices = [(1 if obj.name in night_matrices else 0, ev.matrix_world)]
        if obj.name in night_matrices:
            matrices.append((2, night_matrices[obj.name]))
        matrix = np.asarray(ev.matrix_world)
        points=coords.reshape(-1,3)@matrix[:3,:3].T+matrix[:3,3]
        if coastal and obj.name.startswith(("Orbit downlight", "Ring luminaire")):
            center=(points.min(axis=0)+points.max(axis=0))/2
            group_id=1 if obj.name.startswith("Orbit downlight") else 2
            ring_lamps.append([round(float(center[0]),3),round(float(center[1]),3),
                               round(float(points[:,2].min())-.03,3),group_id])
        ix=np.empty(count*3,np.int32)
        mesh.loop_triangles.foreach_get("vertices",ix)
        colors=[]
        for mat in mesh.materials:
            rgb=np.array(mat.diffuse_color[:3] if mat else [.32,.32,.35])
            lit=mat and any(tag in mat.name.lower() for tag in ("led","screen","emiss","glow","pixel","display","panorama","fixture_lens"))
            colors.append([*(rgb.clip(0,1)**.58),float(bool(lit))])
        slots=np.empty(count,np.int32)
        mesh.loop_triangles.foreach_get("material_index",slots)
        palette=np.asarray(colors or [[.52,.50,.48,0]])
        for pose, world in matrices:
            if pose == 2:
                matrix = np.asarray(world)
                points = coords.reshape(-1,3)@matrix[:3,:3].T+matrix[:3,3]
            tris=points[ix].reshape(-1,3,3)
            if pose != 2:
                mark_walls(tris)
            normals=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0])
            normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-8)
            shade=.62+.38*np.maximum(0,normals@np.array([-.42,-.46,.78]))
            rgba=palette[slots.clip(0,len(palette)-1)]
            # Fourth byte marks globe (85), night wing (128), facade (170), or LED (255).
            if globe or facade:
                rgba[:,3] = 1/3 if globe else 2/3
            if pose == 2 and obj.name in night_screens:
                rgba[:,3] = 128/255
            rgba[:,:3]*=shade[:,None]
            pos=np.rint((tris.reshape(-1,3)*64).clip(-32767,32767)).astype("<i2")
            color=np.repeat(np.rint(rgba*255).astype("u1"),3,axis=0)
            pieces.append(np.column_stack((pos.view("u1").reshape(-1,6),color)))
            triangle_poses.append(np.full(count, pose, dtype=np.uint8))
    finally:
        ev.to_mesh_clear()
corners=np.concatenate(pieces).view("V10").reshape(-1)
verts,indices=np.unique(corners,return_inverse=True)
# Sort triangle batches spatially so the renderer can cull entire blocks.
tri_indices=indices.reshape(-1,3)
xyz=np.frombuffer(verts.tobytes(),dtype=np.dtype([("p","<i2",3),("c","u1",4)]))["p"].astype(np.float32)/64
centers=xyz[tri_indices].mean(axis=1)
cells=np.floor(centers[:,:2]/48).astype(int)
poses=np.concatenate(triangle_poses)
keys=(cells[:,0]*100+cells[:,1])*3+poses
order=np.argsort(keys,kind="stable")
tri_indices=tri_indices[order]
offsets=np.r_[0,np.flatnonzero(np.diff(keys[order]))+1,len(keys)]
batches=[]
for lo,hi in zip(offsets[:-1],offsets[1:]):
    pts=xyz[tri_indices[lo:hi]].reshape(-1,3)
    low,high=pts.min(axis=0),pts.max(axis=0)
    row=[int(lo*3),int((hi-lo)*3),*((low+high)/2).round(2).tolist(),round(float(np.linalg.norm(high-low)/2),2)]
    if poses[order[lo]]:
        row.append(int(poses[order[lo]]))
    batches.append(row)
indices=tri_indices.reshape(-1)
header=struct.pack("<III",len(verts),len(indices),size)
payload=header+verts.tobytes()+indices.astype("<u4").tobytes()+np.packbits(walls,bitorder="little").tobytes()
object_count = sum(1 for pose in triangle_poses if pose[0] != 2)
model=dict(source=Path(bpy.data.filepath).name,objects=object_count,batches=batches,nozzles=nozzles,towers=towers,
           data=base64.b64encode(gzip.compress(payload,compresslevel=7,mtime=0)).decode())
if coastal:
    model["ringLamps"] = ring_lamps
(out/("coastal.js" if coastal else "park.js")).write_text(("window.coastalPark=" if coastal else "window.concertPark=")+json.dumps(model,separators=(",",":"))+";\n",encoding="ascii",newline="\n")
print("Export:",object_count,"objects",len(indices)//3,"triangles",len(model["data"]),"encoded bytes",nozzles[:2],towers)
